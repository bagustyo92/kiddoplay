import { describe, expect, it } from 'vitest';
import {
  computeEconomyProfile,
  computeOverchargeTier,
  createEconomyBag,
} from './economy';
import { BrickBlitzEngine } from './engine';
import {
  BRICK_ARMOR,
  BRICK_EMPTY,
  BRICK_GLASS,
  BRICK_KEY_BOMB,
  BRICK_LOCKED_STEEL,
  BRICK_NORMAL,
  BRICK_REGEN,
  BRICK_STEEL,
  BRICK_SWITCH,
  BRICK_TNT,
  CELL_H,
  CELL_W,
  DANGER_LINE_Y,
  GRID_CELL_COUNT,
  GRID_COLS,
  GRID_OFFSET_X,
  GRID_OFFSET_Y,
  GRID_ROWS,
  isDebuffOrb,
  MAX_BALLS,
  ORB_KIND_TO_CODE,
  PADDLE_Y,
  type BossBlueprint,
  type LevelBlueprint,
  type OrbKind,
} from './types';

function makeSeededRng(seed = 1337): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeBlueprint(overrides: Partial<LevelBlueprint> = {}): LevelBlueprint {
  const cols = overrides.cols ?? GRID_COLS;
  const rows = overrides.rows ?? GRID_ROWS;
  const cells = overrides.cells ?? new Uint8Array(cols * rows);
  const hp = overrides.hp ?? new Uint8Array(cols * rows);
  const colorIdx = overrides.colorIdx ?? new Uint8Array(cols * rows);

  let destructibleCount = 0;
  let totalEffectiveHp = 0;
  for (let i = 0; i < cells.length; i++) {
    const k = cells[i];
    if (k !== BRICK_EMPTY && k !== BRICK_STEEL && k !== BRICK_LOCKED_STEEL) {
      destructibleCount += 1;
      const cellHp = hp[i] > 0 ? hp[i] : 1;
      totalEffectiveHp += k === BRICK_REGEN ? Math.ceil(cellHp * 1.3) : cellHp;
    }
  }

  return {
    id: overrides.id ?? 1,
    segmentIndex: overrides.segmentIndex ?? 0,
    levelInSegment: overrides.levelInSegment ?? 0,
    title: overrides.title ?? 'Test Stage',
    twistTag: overrides.twistTag ?? 'TEST',
    twistKind: overrides.twistKind ?? 'key_vault',
    isBoss: overrides.isBoss ?? false,
    cols,
    rows,
    cells,
    hp,
    colorIdx,
    destructibleCount: overrides.destructibleCount ?? destructibleCount,
    totalEffectiveHp: overrides.totalEffectiveHp ?? Math.max(destructibleCount, totalEffectiveHp),
    densityClass: overrides.densityClass ?? 'mid_tactical',
    baseBallSpeed: overrides.baseBallSpeed ?? 240,
    parTimeSec: overrides.parTimeSec ?? 90,
    starSwarmTarget: overrides.starSwarmTarget ?? 40,
    descendStepSec: overrides.descendStepSec,
    splitGates: overrides.splitGates ?? [],
    bumpers: overrides.bumpers ?? [],
    wedges: overrides.wedges ?? [],
    shutters: overrides.shutters ?? [],
    portals: overrides.portals ?? [],
    vortexes: overrides.vortexes ?? [],
    fluxLanes: overrides.fluxLanes ?? [],
    boss: overrides.boss ?? null,
    ambience: overrides.ambience ?? {
      stepIndex: 0,
      hueShiftDeg: 0,
      ambientEnergy: 1,
      motionScale: 1,
      particleDensity: 1,
      musicIntensity: 1,
      moodLabel: 'VAULT CALM',
    },
  };
}

function setCell(
  cells: Uint8Array,
  hp: Uint8Array,
  col: number,
  row: number,
  kind: number,
  cellHp = 1
): void {
  const idx = row * GRID_COLS + col;
  cells[idx] = kind;
  hp[idx] = cellHp;
}

function cellCenter(col: number, row: number): { x: number; y: number } {
  return {
    x: GRID_OFFSET_X + (col + 0.5) * CELL_W,
    y: GRID_OFFSET_Y + (row + 0.5) * CELL_H,
  };
}

function spawnTestOrb(engine: BrickBlitzEngine, kind: OrbKind, x: number, y: number): void {
  const snap = engine.getSnapshot();
  const o = snap.orbs;
  const idx = o.count++;
  o.x[idx] = x;
  o.y[idx] = y;
  o.vy[idx] = 100;
  o.kindCode[idx] = ORB_KIND_TO_CODE[kind];
  o.age[idx] = 0;
}

function setSingleBall(
  engine: BrickBlitzEngine,
  x: number,
  y: number,
  vx: number,
  vy: number
): void {
  engine.launch();
  const snap = engine.getSnapshot();
  snap.balls.count = 1;
  snap.balls.x[0] = x;
  snap.balls.y[0] = y;
  snap.balls.vx[0] = vx;
  snap.balls.vy[0] = vy;
  snap.balls.portalCd[0] = 0;
  snap.balls.gateCd[0] = 0;
  snap.balls.noHitBounces[0] = 0;
}

describe('Brick Blitz Economy', () => {
  it('calibrates dense vaults toward swarm orbs and compact puzzle levels toward piercing orbs', () => {
    const denseLevel = makeBlueprint({
      segmentIndex: 0,
      destructibleCount: 540,
      totalEffectiveHp: 620,
      densityClass: 'dense_vault',
    });
    const puzzleLevel = makeBlueprint({
      segmentIndex: 4,
      destructibleCount: 110,
      totalEffectiveHp: 220,
      densityClass: 'puzzle_armor',
    });

    const denseProfile = computeEconomyProfile(denseLevel, false);
    const puzzleProfile = computeEconomyProfile(puzzleLevel, false);

    expect(denseProfile.swarmWeight).toBeGreaterThan(puzzleProfile.swarmWeight);
    expect(puzzleProfile.pierceWeight).toBeGreaterThan(denseProfile.pierceWeight);
    expect(denseProfile.targetDrops).toBeGreaterThan(puzzleProfile.targetDrops);

    const sampleBag = (level: LevelBlueprint) => {
      const bag = createEconomyBag(level, false, makeSeededRng(42));
      let swarmCount = 0;
      let pierceCount = 0;
      for (let i = 0; i < 60; i++) {
        const orb = bag.shouldDropOrb(30, 20, 0, 3, 3, true);
        if (!orb) continue;
        if (orb === 'plus3' || orb === 'mul3' || orb === 'mul5') swarmCount++;
        if (orb === 'fire' || orb === 'laser' || orb === 'mega' || orb === 'wide') pierceCount++;
      }
      return { swarmCount, pierceCount };
    };

    const denseStats = sampleBag(denseLevel);
    const puzzleStats = sampleBag(puzzleLevel);
    expect(denseStats.swarmCount).toBeGreaterThan(puzzleStats.swarmCount);
    expect(puzzleStats.pierceCount).toBeGreaterThan(denseStats.pierceCount);
  });

  it('guarantees an early +3 orb within the first 6-10 broken bricks when activeBalls <= 3', () => {
    const level = makeBlueprint({
      destructibleCount: 300,
      totalEffectiveHp: 350,
      densityClass: 'mid_tactical',
    });
    const bag = createEconomyBag(level, false, makeSeededRng(99));

    let droppedAt = -1;
    let droppedKind: OrbKind | null = null;
    for (let broken = 1; broken <= 10; broken++) {
      const orb = bag.shouldDropOrb(broken, 1, 0, 3, 3, true);
      if (orb) {
        droppedAt = broken;
        droppedKind = orb;
        break;
      }
    }

    expect(droppedAt).toBeGreaterThanOrEqual(6);
    expect(droppedAt).toBeLessThanOrEqual(10);
    expect(droppedKind).toBe('plus3');
  });

  it('includes all 3 debuffs in Normal mode and drops zero debuffs in Kids Assist', () => {
    const level = makeBlueprint({
      destructibleCount: 450,
      totalEffectiveHp: 500,
      densityClass: 'dense_vault',
    });

    const normalBag = createEconomyBag(level, false, makeSeededRng(7));
    const seenNormal = new Set<OrbKind>();
    for (let i = 0; i < 120; i++) {
      const activeBalls = i % 2 === 0 ? 30 : 150;
      const orb = normalBag.shouldDropOrb(40, activeBalls, 0, 3, 3, true);
      if (orb) seenNormal.add(orb);
    }
    expect(seenNormal.has('shrink')).toBe(true);
    expect(seenNormal.has('fast')).toBe(true);
    expect(seenNormal.has('halve')).toBe(true);

    const kidsBag = createEconomyBag(level, true, makeSeededRng(7));
    for (let i = 0; i < 200; i++) {
      const activeBalls = i % 3 === 0 ? 2 : i % 3 === 1 ? 45 : 180;
      const orb = kidsBag.shouldDropOrb(40, activeBalls, 0, 3, 3, true);
      if (orb) {
        expect(isDebuffOrb(orb)).toBe(false);
      }
    }
  });

  it('computes Overcharge tiers 0, 1, 2, 3 with exact damage and score multipliers', () => {
    const t0 = computeOverchargeTier(0);
    expect(t0.tier).toBe(0);
    expect(t0.damageMultiplier).toBe(1);
    expect(t0.scoreMultiplier).toBe(1);

    const t1 = computeOverchargeTier(60);
    expect(t1.tier).toBe(1);
    expect(t1.damageMultiplier).toBe(2);
    expect(t1.scoreMultiplier).toBe(2);
    expect(t1.progress).toBeGreaterThan(0);
    expect(t1.progress).toBeLessThan(1);

    const t2 = computeOverchargeTier(220);
    expect(t2.tier).toBe(2);
    expect(t2.damageMultiplier).toBe(3);
    expect(t2.scoreMultiplier).toBe(4);

    const t3 = computeOverchargeTier(500);
    expect(t3.tier).toBe(3);
    expect(t3.damageMultiplier).toBe(5);
    expect(t3.scoreMultiplier).toBe(8);
    expect(t3.progress).toBe(1);
  });
});

describe('Brick Blitz Engine Core Mechanics', () => {
  it('enforces Smart Swarm Cap (300 balls) and upgrades Overcharge tiers with Tier 3 splash', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 10, BRICK_ARMOR, 6);
    setCell(cells, hp, 13, 10, BRICK_NORMAL, 2);
    setCell(cells, hp, 15, 10, BRICK_NORMAL, 2);
    const level = makeBlueprint({ cells, hp });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 11,
    });

    engine.forceSpawnBallsForTest(300);
    expect(engine.getSnapshot().balls.count).toBe(MAX_BALLS);

    // Catch a mul3 orb at 300 balls -> 600 overflow balls -> Tier 3 Nova Overcharge!
    const snap = engine.getSnapshot();
    spawnTestOrb(engine, 'mul3', snap.paddleX, PADDLE_Y - 4);
    const events = engine.step(1 / 60);

    const after = engine.getSnapshot();
    expect(after.balls.count).toBeLessThanOrEqual(MAX_BALLS);
    expect(after.overchargeTier).toBe(3);
    expect(after.scoreMultiplier).toBe(8);
    expect(events.some((e) => e.type === 'overcharge_up' && e.tier === 3)).toBe(true);

    // Place 1 ball right below the armored brick at (14,10) moving up to test Tier 3 Nova splash
    after.balls.count = 1;
    const center = cellCenter(14, 10);
    after.balls.x[0] = center.x;
    after.balls.y[0] = center.y + CELL_H;
    after.balls.vx[0] = 0;
    after.balls.vy[0] = -240;

    for (let f = 0; f < 5; f++) {
      engine.step(1 / 60);
    }

    const postSplash = engine.getSnapshot();
    // Neighbor bricks at (13,10) and (15,10) took 2 splash damage and shattered!
    expect(postSplash.brickKind[10 * GRID_COLS + 13]).toBe(BRICK_EMPTY);
    expect(postSplash.brickKind[10 * GRID_COLS + 15]).toBe(BRICK_EMPTY);
  });

  it('prevents fast ball tunneling through 1-tile steel walls via sub-stepping, while Mega Ball crushes steel', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    for (let c = 0; c < GRID_COLS; c++) {
      setCell(cells, hp, c, 12, BRICK_STEEL, 0);
    }
    setCell(cells, hp, 14, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({ cells, hp, baseBallSpeed: 900 });
    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 12,
    });

    const steelRowBottom = GRID_OFFSET_Y + 13 * CELL_H;
    setSingleBall(engine, 180, steelRowBottom + 10, 0, -900);

    let clinked = false;
    for (let f = 0; f < 6; f++) {
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'steel_clink')) clinked = true;
    }

    const snap = engine.getSnapshot();
    expect(clinked).toBe(true);
    // Ball must have bounced back below the steel wall, never tunneled above row 12
    expect(snap.balls.y[0]).toBeGreaterThanOrEqual(steelRowBottom);
    expect(snap.balls.vy[0]).toBeGreaterThan(0);

    // Now catch Mega Ball and smash straight through steel!
    spawnTestOrb(engine, 'mega', snap.paddleX, PADDLE_Y - 4);
    engine.step(1 / 60);
    snap.balls.x[0] = cellCenter(14, 12).x;
    snap.balls.y[0] = steelRowBottom + 10;
    snap.balls.vx[0] = 0;
    snap.balls.vy[0] = -400;
    for (let f = 0; f < 5; f++) {
      engine.step(1 / 60);
    }
    expect(engine.getSnapshot().brickKind[12 * GRID_COLS + 14]).toBe(BRICK_EMPTY);
  });

  it('triggers Key-Bomb diamond blast (2.8 cells) and unlocks BRICK_LOCKED_STEEL', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 12, BRICK_KEY_BOMB, 1);
    setCell(cells, hp, 16, 12, BRICK_NORMAL, 1); // dist 2.0 <= 2.8 -> blasted
    setCell(cells, hp, 14, 10, BRICK_NORMAL, 1); // dist 2.0 <= 2.8 -> blasted
    setCell(cells, hp, 18, 12, BRICK_NORMAL, 1); // dist 4.0 > 2.8 -> survives
    setCell(cells, hp, 10, 8, BRICK_LOCKED_STEEL, 0);
    setCell(cells, hp, 11, 8, BRICK_LOCKED_STEEL, 0);

    const level = makeBlueprint({ cells, hp });
    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 13,
    });

    const c = cellCenter(14, 12);
    setSingleBall(engine, c.x, c.y + CELL_H, 0, -240);

    let sawUnlock = false;
    for (let f = 0; f < 6; f++) {
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'key_unlock')) sawUnlock = true;
    }

    const snap = engine.getSnapshot();
    expect(sawUnlock).toBe(true);
    expect(snap.brickKind[12 * GRID_COLS + 14]).toBe(BRICK_EMPTY);
    expect(snap.brickKind[12 * GRID_COLS + 16]).toBe(BRICK_EMPTY);
    expect(snap.brickKind[10 * GRID_COLS + 14]).toBe(BRICK_EMPTY);
    expect(snap.brickKind[12 * GRID_COLS + 18]).toBe(BRICK_NORMAL);
    expect(snap.brickKind[8 * GRID_COLS + 10]).toBe(BRICK_EMPTY);
    expect(snap.brickKind[8 * GRID_COLS + 11]).toBe(BRICK_EMPTY);
    expect(snap.dirtyBrickCount).toBeGreaterThan(0);
    engine.clearDirtyBricks();
    expect(engine.getSnapshot().dirtyBrickCount).toBe(0);
  });

  it('unlocks BRICK_LOCKED_STEEL when all BRICK_SWITCH cells are cleared', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 14, BRICK_SWITCH, 1);
    setCell(cells, hp, 8, 6, BRICK_LOCKED_STEEL, 0);
    setCell(cells, hp, 20, 6, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 14,
    });

    const c = cellCenter(14, 14);
    setSingleBall(engine, c.x, c.y + CELL_H, 0, -240);
    for (let f = 0; f < 6; f++) {
      engine.step(1 / 60);
    }

    expect(engine.getSnapshot().brickKind[6 * GRID_COLS + 8]).toBe(BRICK_EMPTY);
  });

  it('chains TNT explosions and drops a bonus orb on >= 10-brick chain', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    // 4x4 block with 2 chained TNT bricks (bottom row TNT exposed to ball)
    for (let r = 8; r <= 11; r++) {
      for (let c = 12; c <= 15; c++) {
        const isTnt = (r === 11 && c === 13) || (r === 9 && c === 14);
        setCell(cells, hp, c, r, isTnt ? BRICK_TNT : BRICK_NORMAL, 1);
      }
    }
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 15,
    });

    const c = cellCenter(13, 11);
    setSingleBall(engine, c.x, c.y + CELL_H, 0, -240);

    let maxChain = 0;
    for (let f = 0; f < 10; f++) {
      const ev = engine.step(1 / 60);
      for (const e of ev) {
        if (e.type === 'tnt_explode' && e.chainSize > maxChain) {
          maxChain = e.chainSize;
        }
      }
    }

    expect(maxChain).toBeGreaterThanOrEqual(10);
    expect(engine.getSnapshot().orbs.count).toBeGreaterThanOrEqual(1);
  });

  it('pierces BRICK_GLASS cleanly without bouncing', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 12, BRICK_GLASS, 1);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 16,
    });

    const c = cellCenter(14, 12);
    setSingleBall(engine, c.x, c.y + CELL_H, 0, -240);

    let sawGlassBreak = false;
    for (let f = 0; f < 8; f++) {
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'brick_break' && e.isGlass)) sawGlassBreak = true;
    }

    const snap = engine.getSnapshot();
    expect(sawGlassBreak).toBe(true);
    expect(snap.brickKind[12 * GRID_COLS + 14]).toBe(BRICK_EMPTY);
    // Ball kept moving upward straight through the glass cell!
    expect(snap.balls.vy[0]).toBeLessThan(0);
    expect(snap.balls.y[0]).toBeLessThan(c.y);
  });

  it('heals damaged BRICK_REGEN by +1 HP after 6 seconds', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 12, BRICK_REGEN, 3);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 17,
    });

    const c = cellCenter(14, 12);
    setSingleBall(engine, c.x, c.y + CELL_H, 0, -240);
    for (let f = 0; f < 6; f++) {
      engine.step(1 / 60);
    }

    const idx = 12 * GRID_COLS + 14;
    expect(engine.getSnapshot().brickHp[idx]).toBe(2);
    engine.clearDirtyBricks();

    // Move ball out of the way and advance 6.1 seconds
    const snap = engine.getSnapshot();
    snap.balls.x[0] = 300;
    snap.balls.y[0] = 400;
    snap.balls.vx[0] = 0;
    snap.balls.vy[0] = -10;
    for (let f = 0; f < 370; f++) {
      snap.balls.y[0] = 400; // keep ball suspended safely
      engine.step(1 / 60);
    }

    expect(engine.getSnapshot().brickHp[idx]).toBe(3);
    expect(engine.getSnapshot().dirtyBrickCount).toBeGreaterThan(0);
  });
});

describe('Brick Blitz Arena Features', () => {
  it('multiplies balls through Split Gates with per-ball cooldown', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({
      cells,
      hp,
      splitGates: [
        {
          id: 'g1',
          x: 150,
          y: 260,
          width: 60,
          height: 12,
          multiplier: 3,
          orientation: 'horizontal',
        },
      ],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 21,
    });

    setSingleBall(engine, 180, 290, 0, -240);
    let gateEvents = 0;
    for (let f = 0; f < 12; f++) {
      const ev = engine.step(1 / 60);
      gateEvents += ev.filter((e) => e.type === 'split_gate').length;
    }

    // Triggered once (cooldown prevents re-trigger while crossing gate) -> 1 ball becomes 3!
    expect(gateEvents).toBe(1);
    expect(engine.getSnapshot().balls.count).toBe(3);
  });

  it('rebounds off Bumpers and spawns a bonus ball every hitsToSpawnBall hits', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({
      cells,
      hp,
      bumpers: [
        { id: 'b1', x: 180, y: 260, radius: 14, hitsToSpawnBall: 2, scoreBonus: 100 },
      ],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 22,
    });

    setSingleBall(engine, 180, 290, 0, -240);
    let spawned = false;
    for (let hit = 0; hit < 2; hit++) {
      const snap = engine.getSnapshot();
      snap.balls.x[0] = 180;
      snap.balls.y[0] = 285;
      snap.balls.vx[0] = 0;
      snap.balls.vy[0] = -240;
      for (let f = 0; f < 6; f++) {
        const ev = engine.step(1 / 60);
        if (ev.some((e) => e.type === 'bumper_hit' && e.spawnedBall)) spawned = true;
      }
    }

    expect(spawned).toBe(true);
    expect(engine.getSnapshot().balls.count).toBe(2);
    expect(engine.getSnapshot().score).toBeGreaterThanOrEqual(200);
  });

  it('deflects a vertical ball cleanly at 45 degrees off a Wedge hypotenuse', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({
      cells,
      hp,
      wedges: [{ id: 'w1', x: 160, y: 240, size: 32, corner: 'bl' }],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 23,
    });

    // Aim straight down onto the hypotenuse of the bottom-left wedge (outward normal +0.707, -0.707)
    setSingleBall(engine, 176, 240, 0, 240);
    for (let f = 0; f < 8; f++) {
      engine.step(1 / 60);
    }

    const snap = engine.getSnapshot();
    expect(snap.balls.vx[0]).toBeGreaterThan(200);
    expect(Math.abs(snap.balls.vy[0])).toBeLessThan(35);
  });

  it('oscillates Shutters and bounces balls off them', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({
      cells,
      hp,
      shutters: [
        {
          id: 's1',
          x: 150,
          y: 260,
          width: 60,
          height: 10,
          slideAxis: 'x',
          slideRange: 40,
          periodSec: 2,
          phase: 0,
        },
      ],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 24,
    });

    setSingleBall(engine, 180, 285, 0, -240);
    const xBefore = engine.getSnapshot().shutters[0].currentX;

    let clinked = false;
    for (let f = 0; f < 15; f++) {
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'steel_clink')) clinked = true;
    }

    const xAfter = engine.getSnapshot().shutters[0].currentX;
    expect(xAfter).not.toBeCloseTo(xBefore, 1);
    expect(clinked).toBe(true);
    expect(engine.getSnapshot().balls.vy[0]).toBeGreaterThan(0);
  });

  it('warps and duplicates balls through linked Portals with cooldown', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const level = makeBlueprint({
      cells,
      hp,
      portals: [
        {
          id: 'p1',
          ax: 100,
          ay: 280,
          bx: 260,
          by: 160,
          radius: 12,
          duplicate: true,
          colorSlot: 0,
        },
      ],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 25,
    });

    setSingleBall(engine, 100, 305, 0, -240);
    let warped = false;
    for (let f = 0; f < 12; f++) {
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'portal_warp' && e.duplicated)) warped = true;
    }

    const snap = engine.getSnapshot();
    expect(warped).toBe(true);
    expect(snap.balls.count).toBe(2);
    expect(snap.balls.x[0]).toBeGreaterThan(220);
  });

  it('applies Vortex pull/swirl and Flux Lane directional acceleration', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 2, 2, BRICK_NORMAL, 1);

    const vortexEngine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({
        cells,
        hp,
        vortexes: [{ id: 'v1', x: 180, y: 240, radius: 90, pullStrength: 220, swirlStrength: 180 }],
      }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 26,
    });

    setSingleBall(vortexEngine, 130, 260, 0, -240);
    for (let f = 0; f < 15; f++) {
      vortexEngine.step(1 / 60);
    }
    expect(Math.abs(vortexEngine.getSnapshot().balls.vx[0])).toBeGreaterThan(20);

    const fluxEngine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({
        cells,
        hp,
        fluxLanes: [{ id: 'f1', x: 100, y: 200, width: 160, height: 120, forceX: 480, forceY: 0 }],
      }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 27,
    });

    setSingleBall(fluxEngine, 140, 290, 0, -240);
    for (let f = 0; f < 10; f++) {
      fluxEngine.step(1 / 60);
    }
    expect(fluxEngine.getSnapshot().balls.vx[0]).toBeGreaterThan(40);
  });

  it('marches Descending Walls and triggers wall_breached game over at DANGER_LINE_Y', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    // Place destructible brick near bottom of grid (row 29 -> bottom at 24 + 30*11 = 354, gap = 68px)
    setCell(cells, hp, 14, 29, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp, descendStepSec: 1.0 }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 28,
    });

    setSingleBall(engine, 40, 400, 0, -40);
    // Advance 1 second -> brickOffsetY should advance smoothly by ~CELL_H
    for (let f = 0; f < 60; f++) {
      engine.getSnapshot().balls.y[0] = 400;
      engine.step(1 / 60);
    }
    expect(engine.getSnapshot().brickOffsetY).toBeCloseTo(CELL_H, 0);

    // Continue marching until brick crosses DANGER_LINE_Y
    let breached = false;
    for (let f = 0; f < 450; f++) {
      const snap = engine.getSnapshot();
      if (snap.phase === 'game_over') break;
      snap.balls.y[0] = 400;
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'game_over' && e.summary.reason === 'wall_breached')) {
        breached = true;
        break;
      }
    }

    expect(breached).toBe(true);
    expect(engine.getSnapshot().phase).toBe('game_over');
    expect(engine.getSnapshot().lastGameOverSummary?.reason).toBe('wall_breached');
    expect(DANGER_LINE_Y).toBe(422);
  });
});

describe('Brick Blitz Bosses, QoL, Modes & Carry-Over', () => {
  it('runs Boss shields, phases, Titan Press push-back, and Boss defeat dramatic clear', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 4, 4, BRICK_NORMAL, 1);
    setCell(cells, hp, 22, 4, BRICK_NORMAL, 1);

    const bossBp: BossBlueprint = {
      archetype: 'titan-press',
      name: 'Titan Press',
      x: 180,
      y: 150,
      radius: 26,
      maxHp: 12,
      shieldCount: 2,
      orbitRadius: 42,
      attackIntervalSec: 1.5,
      descendSpeed: 6,
    };

    const level = makeBlueprint({
      segmentIndex: 6,
      levelInSegment: 9,
      isBoss: true,
      densityClass: 'boss_arena',
      cells,
      hp,
      boss: bossBp,
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 31,
    });

    setSingleBall(engine, 180, 350, 0, -240);

    // Step 1 second so Titan Press descends slightly
    for (let f = 0; f < 60; f++) {
      engine.getSnapshot().balls.y[0] = 350;
      engine.step(1 / 60);
    }
    const descendedY = engine.getSnapshot().boss!.y;
    expect(descendedY).toBeGreaterThan(150);

    // Hit orbiting shield 0 directly until it breaks
    const snap = engine.getSnapshot();
    const initialMask = snap.boss!.shieldMask;
    for (let attempt = 0; attempt < 6; attempt++) {
      const b = snap.boss!;
      if ((b.shieldMask & 1) === 0) break;
      const sx = b.x + Math.cos(b.shieldAngle) * b.blueprint.orbitRadius;
      const sy = b.y + Math.sin(b.shieldAngle) * b.blueprint.orbitRadius;
      snap.balls.x[0] = sx;
      snap.balls.y[0] = sy + 12;
      snap.balls.vx[0] = 0;
      snap.balls.vy[0] = -240;
      engine.step(1 / 60);
    }
    expect(engine.getSnapshot().boss!.shieldMask).not.toBe(initialMask);

    // Hammer Boss Core until defeated (observing push-up, phase shifts, and boss_defeat clear)
    let sawPhase2 = false;
    let sawPhase3 = false;
    let sawDefeat = false;
    let sawClear = false;
    const yBeforeCoreHit = engine.getSnapshot().boss!.y;

    for (let hit = 0; hit < 140; hit++) {
      const s = engine.getSnapshot();
      if (s.phase !== 'playing') break;
      if (s.boss!.invulnSec > 0) {
        s.balls.y[0] = 400;
        engine.step(1 / 60);
        continue;
      }
      s.balls.x[0] = s.boss!.x;
      s.balls.y[0] = s.boss!.y + s.boss!.blueprint.radius + 3;
      s.balls.vx[0] = 0;
      s.balls.vy[0] = -260;
      const ev = engine.step(1 / 60);
      if (hit === 0) {
        expect(s.boss!.y).toBeLessThan(yBeforeCoreHit);
      }
      for (const e of ev) {
        if (e.type === 'boss_phase' && e.phase === 2) sawPhase2 = true;
        if (e.type === 'boss_phase' && e.phase === 3) sawPhase3 = true;
        if (e.type === 'boss_defeat') sawDefeat = true;
        if (e.type === 'level_clear') sawClear = true;
      }
    }

    const endSnap = engine.getSnapshot();
    expect(sawPhase2).toBe(true);
    expect(sawPhase3).toBe(true);
    expect(sawDefeat).toBe(true);
    expect(sawClear).toBe(true);
    expect(endSnap.phase).toBe('segment_victory');
    expect(endSnap.bricksRemaining).toBe(0);
    expect(endSnap.lastClearSummary?.segmentCompleted).toBe(true);
  });

  it('teleports Chrono Singularity across portalAnchors and applies/blocks Boss shot shrink by Kids Assist', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 4, 4, BRICK_NORMAL, 1);

    const chronoBp: BossBlueprint = {
      archetype: 'chrono-singularity',
      name: 'Chrono Singularity',
      x: 110,
      y: 140,
      radius: 24,
      maxHp: 30,
      shieldCount: 2,
      orbitRadius: 40,
      attackIntervalSec: 0.4,
      portalAnchors: [
        { x: 110, y: 140 },
        { x: 250, y: 140 },
        { x: 180, y: 190 },
      ],
    };

    const level = makeBlueprint({
      segmentIndex: 5,
      levelInSegment: 9,
      isBoss: true,
      densityClass: 'boss_arena',
      cells,
      hp,
      boss: chronoBp,
    });

    const normalEngine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 35,
    });
    setSingleBall(normalEngine, 40, 380, 0, -20);

    let teleported = false;
    let shotShrunk = false;
    for (let f = 0; f < 220; f++) {
      const s = normalEngine.getSnapshot();
      s.balls.y[0] = 380;
      if (s.bossShots.count > 0) {
        normalEngine.setPaddleTargetX(s.bossShots.x[0]);
      }
      const ev = normalEngine.step(1 / 60);
      if (ev.some((e) => e.type === 'portal_warp')) teleported = true;
      if (normalEngine.getSnapshot().shrinkSec > 0) shotShrunk = true;
    }
    expect(teleported).toBe(true);
    expect(shotShrunk).toBe(true);

    // Same boss attack in Kids Assist must NEVER shrink the paddle
    const kidsEngine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: true, bgmEnabled: false },
      seed: 35,
    });
    setSingleBall(kidsEngine, 40, 380, 0, -20);
    for (let f = 0; f < 220; f++) {
      const s = kidsEngine.getSnapshot();
      s.balls.y[0] = 380;
      if (s.bossShots.count > 0) {
        kidsEngine.setPaddleTargetX(s.bossShots.x[0]);
      }
      kidsEngine.step(1 / 60);
      expect(kidsEngine.getSnapshot().shrinkSec).toBe(0);
    }
  });

  it('activates suggestFastForward below 10% bricks and fires Twin Lasers', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    // 10 bricks in reachable row 18 + 1 brick in col 1 (outside laser sweep) => 1/11 = 9.1% < 10%
    for (let c = 0; c < 10; c++) {
      setCell(cells, hp, c + 9, 18, BRICK_NORMAL, 1);
    }
    setCell(cells, hp, 1, 2, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 36,
    });

    setSingleBall(engine, 320, 400, 0, -10);
    engine.setPaddleTargetX(cellCenter(14, 18).x);
    spawnTestOrb(engine, 'laser', engine.getSnapshot().paddleX, PADDLE_Y - 4);
    engine.step(1 / 60);

    let laserFired = false;
    let sawFastForwardHint = false;
    for (let f = 0; f < 360; f++) {
      const cur = engine.getSnapshot();
      if (cur.phase !== 'playing') break;
      cur.balls.x[0] = 320;
      cur.balls.y[0] = 400;
      // Aim left laser bolt directly at each remaining brick in row 18
      let targetCol = 14;
      for (let c = 9; c < 19; c++) {
        if (cur.brickKind[18 * GRID_COLS + c] !== BRICK_EMPTY) {
          targetCol = c;
          break;
        }
      }
      engine.setPaddleTargetX(cellCenter(targetCol, 18).x + cur.paddleWidth * 0.36);
      const ev = engine.step(1 / 60);
      if (ev.some((e) => e.type === 'laser_fire')) laserFired = true;
      if (engine.getSnapshot().suggestFastForward) {
        sawFastForwardHint = true;
        break;
      }
    }

    expect(laserFired).toBe(true);
    expect(sawFastForwardHint).toBe(true);
  });

  it('triggers Auto-Angle Nudge after 6 wall bounces and activates Smart Homing after 8s idle with <=3 bricks', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 4, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp, baseBallSpeed: 360 }),
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 32,
    });

    // Launch ball almost perfectly horizontally between left and right walls
    setSingleBall(engine, 180, 350, 360, 0);
    let nudged = false;
    for (let f = 0; f < 400; f++) {
      engine.step(1 / 60);
      if (Math.abs(engine.getSnapshot().balls.vy[0]) > 60) {
        nudged = true;
        break;
      }
    }
    expect(nudged).toBe(true);

    // Keep ball safely hovering in lower playfield for >8s with 1 brick left -> Smart Homing activates
    const snap = engine.getSnapshot();
    for (let f = 0; f < 520; f++) {
      if (snap.phase !== 'playing') break;
      snap.balls.x[0] = 60;
      snap.balls.y[0] = 400;
      snap.balls.vx[0] = 0;
      snap.balls.vy[0] = -200;
      engine.step(1 / 60);
      if (engine.getSnapshot().homingActive) break;
    }

    expect(engine.getSnapshot().homingActive).toBe(true);
    // Step a couple frames freely and confirm velocity steers toward brick at col 14 (x ~ 186)
    const vxBefore = engine.getSnapshot().balls.vx[0];
    engine.step(1 / 60);
    engine.step(1 / 60);
    expect(engine.getSnapshot().balls.vx[0]).toBeGreaterThan(vxBefore);
  });

  it('enforces Campaign 3-heart survival vs Ironman 1-heart sudden death and Swarm Clear Bonus carry-over', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 10, BRICK_NORMAL, 1);
    const level = makeBlueprint({ cells, hp, parTimeSec: 60, starSwarmTarget: 20 });

    // Campaign: 3 hearts -> dropping ball leaves 2 hearts and returns to aiming
    const camp = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 41,
    });
    expect(camp.getSnapshot().hearts).toBe(3);

    setSingleBall(camp, 50, 515, 0, 260);
    camp.setPaddleTargetX(300);
    for (let f = 0; f < 5; f++) {
      camp.step(1 / 60);
    }
    expect(camp.getSnapshot().hearts).toBe(2);
    expect(camp.getSnapshot().phase).toBe('aiming');

    // Ironman: 1 heart -> immediate game over on first ball drop
    const iron = new BrickBlitzEngine({
      mode: 'ironman',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 42,
    });
    expect(iron.getSnapshot().hearts).toBe(1);
    setSingleBall(iron, 50, 515, 0, 260);
    iron.setPaddleTargetX(300);
    for (let f = 0; f < 5; f++) {
      iron.step(1 / 60);
    }
    expect(iron.getSnapshot().phase).toBe('game_over');
    expect(iron.getSnapshot().lastGameOverSummary?.reason).toBe('balls_lost');

    // Swarm Clear Bonus (>= 100 balls on clear -> swarmClearBonus: true, nextLaunchBalls: 2, 3 stars)
    const swarmEngine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 43,
    });
    swarmEngine.forceSpawnBallsForTest(120);
    const s = swarmEngine.getSnapshot();
    const target = cellCenter(14, 10);
    s.balls.x[0] = target.x;
    s.balls.y[0] = target.y + CELL_H;
    s.balls.vx[0] = 0;
    s.balls.vy[0] = -260;

    for (let f = 0; f < 6; f++) {
      if (swarmEngine.getSnapshot().phase === 'level_clear') break;
      swarmEngine.step(1 / 60);
    }

    const cleared = swarmEngine.getSnapshot();
    expect(cleared.phase).toBe('level_clear');
    expect(cleared.lastClearSummary?.swarmClearBonus).toBe(true);
    expect(cleared.lastClearSummary?.starsEarned).toBe(3);
    const ckpt = swarmEngine.getCheckpointState();
    expect(ckpt.nextLaunchBalls).toBe(2);
    expect(ckpt.levelInSegment).toBe(1);
  });

  it('supports Fast-Forward 2x stepping and Aim Preview reflections', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    setCell(cells, hp, 14, 2, BRICK_NORMAL, 1);

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level: makeBlueprint({ cells, hp }),
      settings: { kidsAssist: true, bgmEnabled: false },
      seed: 44,
    });

    engine.setAimAngle(-Math.PI * 0.25);
    const preview = engine.getAimPreviewPoints();
    expect(preview.length).toBeGreaterThan(4);

    engine.launch();
    engine.step(1 / 60);
    const tNormal = engine.getSnapshot().elapsedSec;

    expect(engine.toggleFastForward()).toBe(true);
    engine.step(1 / 60);
    const tFast = engine.getSnapshot().elapsedSec;
    expect(tFast - tNormal).toBeCloseTo(2 / 60, 4);
  });
});

describe('Brick Blitz 300-Ball Performance Stress Benchmark', () => {
  it('simulates 60 frames at 300 active balls against 600+ bricks well under 3ms/frame', () => {
    const cells = new Uint8Array(GRID_CELL_COUNT);
    const hp = new Uint8Array(GRID_CELL_COUNT);
    for (let r = 0; r < 22; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const kind = r % 5 === 0 ? BRICK_ARMOR : BRICK_NORMAL;
        setCell(cells, hp, c, r, kind, kind === BRICK_ARMOR ? 3 : 1);
      }
    }

    const level = makeBlueprint({
      cells,
      hp,
      densityClass: 'dense_vault',
      splitGates: [
        { id: 'sg', x: 140, y: 310, width: 80, height: 10, multiplier: 2, orientation: 'horizontal' },
      ],
      bumpers: [{ id: 'bm', x: 180, y: 340, radius: 12, hitsToSpawnBall: 4, scoreBonus: 50 }],
      vortexes: [{ id: 'vx', x: 90, y: 330, radius: 60, pullStrength: 100, swirlStrength: 80 }],
    });

    const engine = new BrickBlitzEngine({
      mode: 'campaign',
      level,
      settings: { kidsAssist: false, bgmEnabled: false },
      seed: 777,
    });

    engine.forceSpawnBallsForTest(300);

    // Warm up JIT for 15 frames
    for (let f = 0; f < 15; f++) {
      engine.step(1 / 60);
      engine.clearDirtyBricks();
      if (engine.getSnapshot().balls.count < 280) {
        engine.forceSpawnBallsForTest(300);
      }
    }

    // Measure 60 frames with 300 balls continuously active
    engine.forceSpawnBallsForTest(300);
    const frames = 60;
    const t0 = performance.now();
    for (let f = 0; f < frames; f++) {
      engine.step(1 / 60);
      engine.clearDirtyBricks();
    }
    const elapsedMs = performance.now() - t0;
    const avgMs = elapsedMs / frames;

    console.info(
      `[BrickBlitz 300-ball benchmark] total=${elapsedMs.toFixed(2)}ms avg=${avgMs.toFixed(3)}ms/frame ballsEnd=${engine.getSnapshot().balls.count}`
    );

    expect(avgMs).toBeLessThan(3.0);
  });
});
