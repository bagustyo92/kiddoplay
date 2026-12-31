import { describe, expect, it } from 'vitest';
import { COSMO_GULP_PARTS, TIER_RADIUS_THRESHOLDS } from './catalog';
import { CosmoGulpEngine, computeRadiusForMass } from './engine';
import { buildLevelLayout, createSeededRng } from './levels';
import { SpatialHash2D } from './spatialHash';
import {
  MAX_ACTIVE_PHYSICS_PROPS,
  TUTORIAL_REWARD_COINS,
  type CosmoGulpEvent,
  type CosmoGulpInput,
  type CosmoGulpMatchConfig,
} from './types';

const IDLE_INPUT: CosmoGulpInput = { moveX: 0, moveZ: 0, triggerSurge: false };

function makeConfig(overrides: Partial<CosmoGulpMatchConfig> = {}): CosmoGulpMatchConfig {
  return {
    mode: 'campaign',
    chapterId: 'sunny-toytown',
    partIndex: 1,
    levelId: 1,
    difficulty: 'arcade',
    seed: 1601,
    pilotId: 'zib',
    ringId: 'brass-obs',
    trailId: 'teal-ripple',
    kidsAssist: false,
    ...overrides,
  };
}

function collectEvents(
  engine: CosmoGulpEngine,
  steps: number,
  dt: number,
  inputFn: (stepIdx: number) => CosmoGulpInput
): CosmoGulpEvent[] {
  const all: CosmoGulpEvent[] = [];
  for (let i = 0; i < steps; i++) {
    all.push(...engine.step(dt, inputFn(i)));
    if (engine.state.finished) break;
  }
  return all;
}

describe('SpatialHash2D', () => {
  it('inserts, queries circles accurately, and deduplicates multi-cell entries', () => {
    const grid = new SpatialHash2D(5);
    const out: number[] = [];

    // Large radius overlapping multiple 5x5 cells around origin
    grid.insert(0, 0, 0, 8);
    grid.insert(1, 3, 2, 1);
    grid.insert(2, 20, 20, 1);

    const count = grid.queryCircle(0, 0, 4, out);
    expect(count).toBe(2);
    expect(out.sort((a, b) => a - b)).toEqual([0, 1]);

    // Verify re-insert of existing ID updates instead of duplicating
    grid.insert(0, 1, 1, 8);
    const countAfterReinsert = grid.queryCircle(0, 0, 4, out);
    expect(countAfterReinsert).toBe(2);
    expect(out.sort((a, b) => a - b)).toEqual([0, 1]);
  });

  it('updates positions across cell boundaries and removes items cleanly', () => {
    const grid = new SpatialHash2D(5);
    const out: number[] = [];

    grid.insert(4, 1, 1, 1);
    expect(grid.queryCircle(1, 1, 1, out)).toBe(1);

    // Move across cell boundary to (18, -12)
    grid.update(4, 18, -12, 1);
    expect(grid.queryCircle(1, 1, 2, out)).toBe(0);
    expect(grid.queryCircle(18, -12, 1, out)).toBe(1);
    expect(out[0]).toBe(4);

    // Remove and verify gone
    grid.remove(4);
    expect(grid.queryCircle(18, -12, 5, out)).toBe(0);
  });

  it('supports high IDs via capacity growth, negative coords, and clear()', () => {
    const grid = new SpatialHash2D(5);
    const out: number[] = [];

    grid.insert(700, -14, -18, 1.5);
    grid.insert(900, -13, -17, 1.5);
    expect(grid.queryCircle(-14, -18, 2, out)).toBe(2);
    expect(out.sort((a, b) => a - b)).toEqual([700, 900]);

    grid.clear();
    expect(grid.queryCircle(-14, -18, 10, out)).toBe(0);
  });

  it('reuses caller array without accumulating stale entries across queries', () => {
    const grid = new SpatialHash2D(5);
    const out: number[] = [99, 100];
    grid.insert(1, 2, 2, 1);
    grid.insert(2, 40, 40, 1);

    expect(grid.queryCircle(2, 2, 2, out)).toBe(1);
    expect(out).toEqual([1]);
    expect(grid.queryCircle(40, 40, 2, out)).toBe(1);
    expect(out).toEqual([2]);
  });
});

describe('Level Layout & Seeded Determinism', () => {
  it('createSeededRng produces repeatable sequences in [0, 1)', () => {
    const rngA = createSeededRng(4242);
    const rngB = createSeededRng(4242);
    const seqA = Array.from({ length: 12 }, () => rngA());
    const seqB = Array.from({ length: 12 }, () => rngB());

    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('generates valid deterministic layouts across all 20 Campaign Parts', () => {
    for (const part of COSMO_GULP_PARTS) {
      const cfg = makeConfig({
        chapterId: part.chapterId,
        partIndex: part.partIndex,
        levelId: part.levelId,
        seed: part.seed,
      });
      const layoutA = buildLevelLayout(cfg);
      const layoutB = buildLevelLayout(cfg);

      // Identical determinism
      expect(layoutA.props.length).toBe(layoutB.props.length);
      expect(layoutA.props[0].x).toBe(layoutB.props[0].x);
      expect(layoutA.props[layoutA.props.length - 1].colorHex).toBe(
        layoutB.props[layoutB.props.length - 1].colorHex
      );

      // Rich prop count budget (220..360)
      expect(layoutA.props.length).toBeGreaterThanOrEqual(220);
      expect(layoutA.props.length).toBeLessThanOrEqual(360);

      // Every Campaign Part has exactly 3 Golden Relics and zero NaN coords
      const relics = layoutA.props.filter((p) => p.behavior === 'relic');
      expect(relics).toHaveLength(3);
      for (const p of layoutA.props) {
        expect(Number.isFinite(p.x)).toBe(true);
        expect(Number.isFinite(p.z)).toBe(true);
        expect(Number.isFinite(p.scale)).toBe(true);
      }

      // Gate 1 always present; Gate 2 present on Part 2..4
      expect(layoutA.gates.some((g) => g.zoneToUnlock === 2 && g.requiredTier === 2)).toBe(true);
      expect(layoutA.gates.some((g) => g.zoneToUnlock === 3 && g.requiredTier === 4)).toBe(
        part.partIndex >= 2
      );

      // Landmark on Part 4 placed at (0, -45)
      const landmarks = layoutA.props.filter((p) => p.behavior === 'landmark');
      if (part.hasLandmark) {
        expect(landmarks).toHaveLength(1);
        expect(landmarks[0].x).toBe(0);
        expect(landmarks[0].z).toBe(-45);
        expect(landmarks[0].tier).toBe(5);
      } else {
        expect(landmarks).toHaveLength(0);
      }

      // Rival count matches part blueprint
      expect(layoutA.rings.length).toBe(1 + part.rivalCount);
    }
  });

  it('applies Cozy, KidsAssist, Arcade, Turbo, Free Sweep, and Rival Scramble timing rules', () => {
    const part = COSMO_GULP_PARTS[0];
    expect(buildLevelLayout(makeConfig({ difficulty: 'cozy' })).timeLimitSec).toBe(-1);
    expect(
      buildLevelLayout(makeConfig({ difficulty: 'arcade', kidsAssist: true })).timeLimitSec
    ).toBe(-1);
    expect(buildLevelLayout(makeConfig({ difficulty: 'arcade' })).timeLimitSec).toBe(
      part.targetTimeSec
    );
    expect(buildLevelLayout(makeConfig({ difficulty: 'turbo' })).timeLimitSec).toBe(
      Math.round(part.targetTimeSec * 0.82)
    );

    const freeSweep = buildLevelLayout(makeConfig({ mode: 'free-sweep' }));
    expect(freeSweep.timeLimitSec).toBe(-1);
    expect(freeSweep.gates).toHaveLength(0);
    expect(freeSweep.rings).toHaveLength(1);

    const scramble = buildLevelLayout(makeConfig({ mode: 'rival-scramble' }));
    expect(scramble.timeLimitSec).toBe(180);
    expect(scramble.gates).toHaveLength(0);
    expect(scramble.rings).toHaveLength(6); // player + 5 AI rivals
  });

  it('builds a curated 28-prop tutorial arena with cars (2.0) and cottage (2.55)', () => {
    const layout = buildLevelLayout(makeConfig({ mode: 'tutorial' }));
    expect(layout.worldRadius).toBe(22);
    expect(layout.gates).toHaveLength(0);
    expect(layout.rings).toHaveLength(1);
    expect(layout.props).toHaveLength(28);

    const cars = layout.props.filter((p) => p.archetype === 'car');
    const cottages = layout.props.filter((p) => p.archetype === 'cottage');
    expect(cars).toHaveLength(2);
    expect(cars[0].footprint).toBe(2.0);
    expect(cottages).toHaveLength(1);
    expect(cottages[0].footprint).toBe(2.55);
  });
});

describe('CosmoGulpEngine Movement, Boundaries & Unfolding Gates', () => {
  it('steers smoothly with tap-drag vectors and clamps inside Gate 1 boundary', () => {
    const engine = new CosmoGulpEngine(makeConfig({ partIndex: 1, levelId: 1 }));
    const player = engine.getPlayerRing();

    // Push straight east for several seconds
    collectEvents(engine, 260, 1 / 60, () => ({ moveX: 1, moveZ: 0, triggerSurge: false }));

    expect(player.x).toBeGreaterThan(10);
    const dist = Math.hypot(player.x, player.z);
    expect(dist).toBeLessThanOrEqual(18.5 - player.radius * 0.5 + 0.05);
  });

  it('unlocks Gate 1 at Tier 2 and Gate 2 at Tier 4 with phase transitions', () => {
    const engine = new CosmoGulpEngine(
      makeConfig({ partIndex: 2, levelId: 2, chapterId: 'sunny-toytown' })
    );
    const player = engine.getPlayerRing();

    expect(engine.state.phase).toBe(1);
    expect(engine.state.gates[0].opened).toBe(false);
    expect(engine.state.gates[1].opened).toBe(false);

    // Push mass across Tier 2 threshold (28)
    player.mass = 30;
    player.targetRadius = computeRadiusForMass(player.mass);
    const events1 = engine.step(1 / 60, IDLE_INPUT);

    expect(player.tier).toBe(2);
    expect(engine.state.phase).toBe(2);
    expect(engine.state.gates[0].opened).toBe(true);
    expect(events1.some((e) => e.type === 'gate-open' && e.zone === 2)).toBe(true);

    // Push mass across Tier 4 threshold (320)
    player.mass = 330;
    player.targetRadius = computeRadiusForMass(player.mass);
    const events2 = engine.step(1 / 60, IDLE_INPUT);

    expect(player.tier).toBe(4);
    expect(engine.state.phase).toBe(3);
    expect(engine.state.gates[1].opened).toBe(true);
    expect(events2.some((e) => e.type === 'gate-open' && e.zone === 3)).toBe(true);

    // Animate gate openAnim over 1s
    collectEvents(engine, 60, 1 / 60, () => IDLE_INPUT);
    expect(engine.state.gates[0].openAnim).toBe(1);
    expect(engine.state.gates[1].openAnim).toBe(1);
  });
});

describe('Active-Zone Lite Physics & Special Props', () => {
  it('wobbles, tips, spirals in, and swallows fitting props within slot cap', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    const player = engine.getPlayerRing();
    const target = engine.state.props.find((p) => p.tier === 1 && p.behavior === 'static')!;

    // Place player right beside target so it approaches and gets swallowed
    player.x = target.x + 1.6;
    player.z = target.z;
    const beforeScore = player.score;
    const events = collectEvents(engine, 50, 1 / 60, () => ({
      moveX: -1,
      moveZ: 0,
      triggerSurge: false,
    }));

    expect(target.state).toBe('swallowed');
    expect(player.score).toBeGreaterThan(beforeScore);
    expect(engine.state.swallowedProps).toBeGreaterThanOrEqual(1);
    expect(engine.state.activePropIds.length).toBeLessThanOrEqual(MAX_ACTIVE_PHYSICS_PROPS);
    expect(events.some((e) => e.type === 'prop-gulp' && e.byPlayer)).toBe(true);
  });

  it('deflects oversized props with rubbery boing wobble and rate-limited events', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    const player = engine.getPlayerRing();
    const bigBuilding = engine.state.props.find((p) => p.tier === 4)!;

    // Position player touching building center-east and drive directly west into it
    player.x = bigBuilding.x + player.radius + bigBuilding.footprint * 0.45;
    player.z = bigBuilding.z;

    const events = collectEvents(engine, 15, 1 / 60, () => ({
      moveX: -1,
      moveZ: 0,
      triggerSurge: false,
    }));

    expect(bigBuilding.state).not.toBe('swallowed');
    expect(bigBuilding.boingTimer).toBeGreaterThan(0);
    expect(player.boingFlashTimer).toBeGreaterThan(0);
    const boings = events.filter((e) => e.type === 'prop-boing' && e.byPlayer);
    expect(boings.length).toBeGreaterThanOrEqual(1);
    expect(boings.length).toBeLessThanOrEqual(2);
  });

  it('nudges neighboring dominoes when swallowing a domino piece', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    const player = engine.getPlayerRing();
    const dominoes = engine.state.props.filter((p) => p.behavior === 'domino');
    expect(dominoes.length).toBeGreaterThanOrEqual(2);

    const first = dominoes[0];
    player.x = first.x;
    player.z = first.z;
    const events = engine.step(1 / 60, IDLE_INPUT);

    expect(first.state).toBe('swallowing');
    expect(events.some((e) => e.type === 'domino-hit')).toBe(true);

    // At least one neighboring domino should have received velocity/tilt nudge
    const nudgedNeighbor = dominoes.some(
      (d) =>
        d.id !== first.id &&
        (Math.abs(d.vx) > 0.01 || Math.abs(d.vz) > 0.01 || Math.abs(d.tiltVx) > 0.01)
    );
    expect(nudgedNeighbor).toBe(true);
  });

  it('bursts piñata crates into 8 bonus props, grants speed-pad boost, and collects relics', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    const player = engine.getPlayerRing();
    // Grow enough to swallow piñata (footprint 1.85)
    player.mass = 60;
    player.targetRadius = computeRadiusForMass(player.mass);
    player.radius = player.targetRadius;

    const pinata = engine.state.props.find((p) => p.behavior === 'pinata')!;
    const speedPad = engine.state.props.find((p) => p.behavior === 'speed-pad')!;
    const relic = engine.state.props.find((p) => p.behavior === 'relic')!;
    const initialTotal = engine.state.totalSwallowableProps;

    // 1. Trigger piñata burst
    player.x = pinata.x;
    player.z = pinata.z;
    const pinataEvents = collectEvents(engine, 40, 1 / 60, () => IDLE_INPUT);
    expect(pinata.state).toBe('swallowed');
    expect(pinataEvents.some((e) => e.type === 'pinata-burst')).toBe(true);
    expect(engine.state.totalSwallowableProps).toBeGreaterThanOrEqual(initialTotal + 8);

    // 2. Glide across speed pad
    player.x = speedPad.x;
    player.z = speedPad.z;
    const padEvents = engine.step(1 / 60, IDLE_INPUT);
    expect(player.boostTimer).toBeGreaterThan(2.5);
    expect(speedPad.state).not.toBe('swallowed');
    expect(padEvents.some((e) => e.type === 'speed-pad')).toBe(true);

    // 3. Collect Golden Relic
    player.x = relic.x;
    player.z = relic.z;
    const relicEvents = collectEvents(engine, 30, 1 / 60, () => IDLE_INPUT);
    expect(relic.state).toBe('swallowed');
    expect(engine.state.relicsFound).toBe(1);
    expect(relicEvents.some((e) => e.type === 'relic-found')).toBe(true);
  });

  it('triggers the Mid-Stage Event halfway through Phase 2', () => {
    const engine = new CosmoGulpEngine(makeConfig({ partIndex: 2, levelId: 2 }));
    const player = engine.getPlayerRing();
    const initialCount = engine.state.props.length;

    // Advance to Phase 2 and near goal threshold
    engine.state.phase = 2;
    engine.state.swallowedProps = Math.floor(engine.state.goalPropCount * 0.45);
    const events = engine.step(1 / 60, IDLE_INPUT);

    expect(engine.state.midEventTriggered).toBe(true);
    expect(engine.state.midEventBannerTimer).toBeGreaterThan(0);
    expect(engine.state.props.length).toBe(initialCount + 12);
    expect(events.some((e) => e.type === 'mid-event')).toBe(true);
    expect(player.id).toBe(0);
  });
});

describe('Combo Ramp & Magnet Surge Modes', () => {
  it('ramps combo multiplier up to x5 on chained swallows', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    const player = engine.getPlayerRing();
    const micros = engine.state.props.filter((p) => p.tier === 1 && p.behavior === 'static');
    expect(micros.length).toBeGreaterThanOrEqual(10);

    // Pack 10 micro props right at player center sequentially
    for (let i = 0; i < 10; i++) {
      micros[i].x = player.x;
      micros[i].z = player.z;
      micros[i].state = 'swallowing';
      micros[i].swallowedBy = player.id;
      micros[i].swallowProgress = 0.99;
      micros[i].activeSlot = -1;
      engine.state.activePropIds.push(micros[i].id);
      engine.step(1 / 60, IDLE_INPUT);
    }

    expect(player.comboCount).toBeGreaterThanOrEqual(9);
    expect(player.combo).toBe(5);
    expect(player.bestCombo).toBe(5);
  });

  it('auto-triggers Magnet Surge in Cozy mode and waits for manual trigger in Arcade', () => {
    const cozyEngine = new CosmoGulpEngine(makeConfig({ difficulty: 'cozy' }));
    cozyEngine.getPlayerRing().surgeCharge = 100;
    const cozyEvents = cozyEngine.step(1 / 60, { moveX: 0, moveZ: 0, triggerSurge: false });
    expect(cozyEngine.getPlayerRing().surgeTimer).toBeGreaterThan(4);
    expect(cozyEvents.some((e) => e.type === 'surge-start' && e.byPlayer)).toBe(true);

    const arcadeEngine = new CosmoGulpEngine(makeConfig({ difficulty: 'arcade' }));
    arcadeEngine.getPlayerRing().surgeCharge = 100;
    const arcadeIdleEvents = arcadeEngine.step(1 / 60, {
      moveX: 0,
      moveZ: 0,
      triggerSurge: false,
    });
    expect(arcadeEngine.getPlayerRing().surgeTimer).toBe(0);
    expect(arcadeIdleEvents.some((e) => e.type === 'surge-start')).toBe(false);

    const arcadeManualEvents = arcadeEngine.step(1 / 60, {
      moveX: 0,
      moveZ: 0,
      triggerSurge: true,
    });
    expect(arcadeEngine.getPlayerRing().surgeTimer).toBeGreaterThan(4);
    expect(arcadeManualEvents.some((e) => e.type === 'surge-start' && e.byPlayer)).toBe(true);
  });
});

describe('Landmark Finale, Mega Sweep & Star/Coin Scoring', () => {
  it('swallows the Chapter Landmark, triggers Phase 4 Mega Sweep, and awards 3 stars & coins', () => {
    const engine = new CosmoGulpEngine(
      makeConfig({ chapterId: 'sunny-toytown', partIndex: 4, levelId: 4 })
    );
    const player = engine.getPlayerRing();
    const landmark = engine.state.props.find((p) => p.behavior === 'landmark')!;

    // Grow to Tier 5 via natural engine progression (opens Gate 1 & Gate 2)
    player.mass = 650;
    player.targetRadius = computeRadiusForMass(player.mass);
    player.radius = player.targetRadius;
    const unlockEvents = engine.step(1 / 60, IDLE_INPUT);
    expect(player.tier).toBe(5);
    expect(unlockEvents.some((e) => e.type === 'gate-open' && e.zone === 2)).toBe(true);
    expect(unlockEvents.some((e) => e.type === 'gate-open' && e.zone === 3)).toBe(true);

    player.score = engine.state.star3Score + 100;
    engine.state.relicsFound = 2;
    player.x = landmark.x;
    player.z = landmark.z;

    const events = collectEvents(engine, 60, 1 / 60, () => IDLE_INPUT);
    expect(engine.state.landmarkSwallowed).toBe(true);
    expect(engine.state.phase).toBe(4);
    expect(engine.state.megaSweepTimer).toBeGreaterThan(14);
    expect(events.some((e) => e.type === 'landmark-gulp')).toBe(true);
    expect(events.some((e) => e.type === 'mega-sweep-start')).toBe(true);

    // Run Mega Sweep clock out cleanly to stage completion
    const finishEvents = collectEvents(engine, 1100, 1 / 60, () => IDLE_INPUT);
    expect(engine.state.finished).toBe(true);
    expect(engine.state.won).toBe(true);
    expect(engine.state.earnedStars).toBe(3);
    expect(engine.state.coinsEarned).toBe(25 + 3 * 15 + 2 * 10);
    expect(finishEvents.some((e) => e.type === 'stage-complete' && e.won)).toBe(true);
  });

  it('awards 3 stars when all 3 relics are found at star2Score', () => {
    const engine = new CosmoGulpEngine(makeConfig({ partIndex: 1, levelId: 1 }));
    const player = engine.getPlayerRing();
    player.score = engine.state.star2Score;
    engine.state.relicsFound = 3;
    engine.state.swallowedProps = engine.state.goalPropCount;

    engine.step(1 / 60, IDLE_INPUT);
    expect(engine.state.phase).toBe(4);
    collectEvents(engine, 1000, 1 / 60, () => IDLE_INPUT);

    expect(engine.state.finished).toBe(true);
    expect(engine.state.won).toBe(true);
    expect(engine.state.earnedStars).toBe(3);
  });
});

describe('Friendly Smart AI Rivals & Rival Scramble', () => {
  it('lets a bigger player gulp a smaller rival and respawn in Rival Scramble', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble' }));
    const player = engine.getPlayerRing();
    const rival = engine.state.rings[1];

    player.radius = 2.8;
    player.targetRadius = 2.8;
    player.mass = 90;
    rival.radius = 1.25;
    rival.targetRadius = 1.25;
    player.x = rival.x;
    player.z = rival.z;

    const events = engine.step(1 / 60, IDLE_INPUT);
    expect(events.some((e) => e.type === 'rival-gulp' && e.byPlayer)).toBe(true);
    expect(rival.respawnTimer).toBeGreaterThan(3.5);
    expect(player.score).toBeGreaterThanOrEqual(250);

    // Advance past 4s respawn timer
    collectEvents(engine, 260, 1 / 60, () => IDLE_INPUT);
    expect(rival.respawnTimer).toBe(0);
  });

  it('handles larger rival bump non-lethally with dizzy timer and 3 bonus drops', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble' }));
    const player = engine.getPlayerRing();
    const rival = engine.state.rings[1];
    const initialTotal = engine.state.totalSwallowableProps;

    player.radius = 1.25;
    player.targetRadius = 1.25;
    rival.radius = 2.6;
    rival.targetRadius = 2.6;
    player.x = rival.x + 0.4;
    player.z = rival.z;

    const events = engine.step(1 / 60, IDLE_INPUT);
    expect(engine.state.finished).toBe(false);
    expect(player.dizzyTimer).toBeGreaterThan(0.7);
    expect(engine.state.totalSwallowableProps).toBe(initialTotal + 3);
    expect(
      events.some((e) => e.type === 'rival-bump' && e.playerWasSmaller === true)
    ).toBe(true);
  });

  it('computes Rival Scramble win/loss when the 180s timer hits zero', () => {
    const winEngine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble' }));
    winEngine.getPlayerRing().score = 5000;
    winEngine.state.timeRemaining = 0.01;
    winEngine.step(1 / 60, IDLE_INPUT);
    expect(winEngine.state.finished).toBe(true);
    expect(winEngine.state.won).toBe(true);
    expect(winEngine.state.earnedStars).toBeGreaterThanOrEqual(2);

    const loseEngine = new CosmoGulpEngine(makeConfig({ mode: 'rival-scramble' }));
    loseEngine.getPlayerRing().score = 10;
    loseEngine.state.rings[1].score = 999;
    loseEngine.state.timeRemaining = 0.01;
    loseEngine.step(1 / 60, IDLE_INPUT);
    expect(loseEngine.state.finished).toBe(true);
    expect(loseEngine.state.won).toBe(false);
  });
});

describe('Interactive 3-Step Tutorial & Free Sweep Finish', () => {
  it('progresses tutorial 0 -> 1 -> 2 -> complete with 100 coins reward', () => {
    const engine = new CosmoGulpEngine(makeConfig({ mode: 'tutorial' }));
    const player = engine.getPlayerRing();
    expect(engine.state.tutorialStep).toBe(0);
    expect(engine.getProgressPercent()).toBe(0);

    // Step 0 -> 1: swallow 4 starter cones/balls
    const starters = engine.state.props.filter((p) => p.archetype === 'cone' || p.archetype === 'toy-ball');
    for (let i = 0; i < 4; i++) {
      starters[i].x = player.x;
      starters[i].z = player.z;
      starters[i].state = 'swallowing';
      starters[i].swallowedBy = player.id;
      starters[i].swallowProgress = 0.99;
      engine.state.activePropIds.push(starters[i].id);
      engine.step(1 / 60, IDLE_INPUT);
    }
    expect(engine.state.tutorialStep).toBe(1);
    expect(player.targetRadius).toBeGreaterThanOrEqual(TIER_RADIUS_THRESHOLDS[1]);
    expect(engine.getProgressPercent()).toBe(33);

    // Step 1 -> 2: swallow a toy car
    const car = engine.state.props.find((p) => p.archetype === 'car')!;
    car.x = player.x;
    car.z = player.z;
    car.state = 'swallowing';
    car.swallowedBy = player.id;
    car.swallowProgress = 0.99;
    engine.state.activePropIds.push(car.id);
    engine.step(1 / 60, IDLE_INPUT);

    expect(engine.state.tutorialStep).toBe(2);
    expect(player.surgeCharge).toBe(100);
    expect(player.targetRadius).toBeGreaterThanOrEqual(2.55);
    expect(engine.getProgressPercent()).toBe(67);

    // Step 2 -> Complete: swallow the mini cottage
    const cottage = engine.state.props.find((p) => p.archetype === 'cottage')!;
    cottage.x = player.x;
    cottage.z = player.z;
    cottage.state = 'swallowing';
    cottage.swallowedBy = player.id;
    cottage.swallowProgress = 0.99;
    engine.state.activePropIds.push(cottage.id);
    const doneEvents = engine.step(1 / 60, IDLE_INPUT);

    expect(engine.state.finished).toBe(true);
    expect(engine.state.won).toBe(true);
    expect(engine.state.earnedStars).toBe(3);
    expect(engine.state.coinsEarned).toBe(TUTORIAL_REWARD_COINS);
    expect(engine.getProgressPercent()).toBe(100);
    expect(
      doneEvents.some(
        (e) => e.type === 'stage-complete' && e.coinsEarned === TUTORIAL_REWARD_COINS
      )
    ).toBe(true);
  });

  it('supports manual tutorial step advance and forceFinishFreeSweep()', () => {
    const tut = new CosmoGulpEngine(makeConfig({ mode: 'tutorial' }));
    tut.advanceTutorialStepManual();
    expect(tut.state.tutorialStep).toBe(1);
    tut.advanceTutorialStepManual();
    expect(tut.state.tutorialStep).toBe(2);
    expect(tut.getPlayerRing().surgeCharge).toBe(100);

    const sweep = new CosmoGulpEngine(makeConfig({ mode: 'free-sweep' }));
    sweep.getPlayerRing().swallowedCount = 20;
    sweep.getPlayerRing().score = sweep.state.star2Score;
    sweep.forceFinishFreeSweep();
    expect(sweep.state.finished).toBe(true);
    expect(sweep.state.won).toBe(true);
    expect(sweep.state.earnedStars).toBe(2);
    expect(sweep.state.coinsEarned).toBeGreaterThan(0);
    expect(sweep.state.events[0]?.type).toBe('stage-complete');
  });
});
