import { describe, expect, it } from 'vitest';
import {
  BRICK_ARMOR,
  BRICK_CORE_SHIELD,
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
  GRID_CELL_COUNT,
  GRID_COLS,
  GRID_OFFSET_X,
  GRID_OFFSET_Y,
  GRID_ROWS,
  LEVELS_PER_SEGMENT,
  PADDLE_Y,
  TOTAL_BRICK_BLITZ_LEVELS,
  TOTAL_SEGMENTS,
  type LevelBlueprint,
} from './types';
import { SEGMENTS, getSegmentDef } from './segments';
import {
  BRICK_BLITZ_LEVELS,
  getLevelBlueprint,
  getLevelBySegment,
  getSegmentLevels,
} from './levels';

function isDestructible(kind: number): boolean {
  return (
    kind === BRICK_NORMAL ||
    kind === BRICK_ARMOR ||
    kind === BRICK_KEY_BOMB ||
    kind === BRICK_TNT ||
    kind === BRICK_GLASS ||
    kind === BRICK_REGEN ||
    kind === BRICK_SWITCH ||
    kind === BRICK_CORE_SHIELD
  );
}

function worldToGridCell(wx: number, wy: number): { col: number; row: number } {
  const col = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((wx - GRID_OFFSET_X) / CELL_W)));
  const row = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((wy - GRID_OFFSET_Y) / CELL_H)));
  return { col, row };
}

function hashLevelLayout(level: LevelBlueprint): string {
  const parts: string[] = [];
  for (let i = 0; i < level.cells.length; i++) {
    parts.push(`${level.cells[i]}:${level.hp[i]}`);
  }
  const featureSig = JSON.stringify({
    d: level.descendStepSec ?? 0,
    sg: level.splitGates.map((g) => [g.x, g.y, g.multiplier]),
    bp: level.bumpers.map((b) => [b.x, b.y]),
    wg: level.wedges.map((w) => [w.x, w.y, w.corner]),
    sh: level.shutters.map((s) => [s.x, s.y, s.slideAxis]),
    pt: level.portals.map((p) => [p.ax, p.ay, p.bx, p.by]),
    vx: level.vortexes.map((v) => [v.x, v.y]),
    fl: level.fluxLanes.map((f) => [f.x, f.y]),
    bs: level.boss?.archetype ?? null,
  });
  return `${parts.join(',')}|${featureSig}`;
}

/**
 * Automated orthogonal flood-fill solvability checker.
 * Starts from the open bottom launch row (row = GRID_ROWS - 1),
 * traverses empty cells and destructible bricks, unlocks BRICK_LOCKED_STEEL
 * once any BRICK_SWITCH or BRICK_KEY_BOMB is reached, and jumps across linked portals.
 */
function checkFloodFillReachability(level: LevelBlueprint): {
  totalDestructible: number;
  reachableDestructible: number;
  unreachableCoords: Array<{ col: number; row: number; kind: number }>;
} {
  const visited = new Uint8Array(GRID_CELL_COUNT);
  const queue: number[] = [];
  let locksOpened = false;

  // Match engine unlock semantics: all BRICK_SWITCHes (or all BRICK_KEY_BOMBs if no switches)
  // must be reachable BEFORE BRICK_LOCKED_STEEL opens!
  let totalSwitches = 0;
  let totalKeyBombs = 0;
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    if (level.cells[i] === BRICK_SWITCH) totalSwitches++;
    else if (level.cells[i] === BRICK_KEY_BOMB) totalKeyBombs++;
  }
  let visitedSwitches = 0;
  let visitedKeyBombs = 0;

  const enqueue = (col: number, row: number): void => {
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return;
    const idx = row * GRID_COLS + col;
    if (visited[idx]) return;
    const kind = level.cells[idx];
    if (kind === BRICK_STEEL) return;
    if (kind === BRICK_LOCKED_STEEL && !locksOpened) return;
    visited[idx] = 1;
    queue.push(idx);
  };

  // Seed entire bottom launch row (row 29).
  for (let c = 0; c < GRID_COLS; c++) {
    enqueue(c, GRID_ROWS - 1);
  }

  // Also seed any portal endpoint that lies inside or below the open bottom launch zone (row >= 26).
  for (const portal of level.portals) {
    const aCell = worldToGridCell(portal.ax, portal.ay);
    const bCell = worldToGridCell(portal.bx, portal.by);
    if (portal.ay >= GRID_OFFSET_Y + 26 * CELL_H) {
      enqueue(aCell.col, aCell.row);
    }
    if (portal.by >= GRID_OFFSET_Y + 26 * CELL_H) {
      enqueue(bCell.col, bCell.row);
    }
  }

  const portalLinks = level.portals.map((p) => {
    const a = worldToGridCell(p.ax, p.ay);
    const b = worldToGridCell(p.bx, p.by);
    return {
      aIdx: a.row * GRID_COLS + a.col,
      bIdx: b.row * GRID_COLS + b.col,
      aCol: a.col,
      aRow: a.row,
      bCol: b.col,
      bRow: b.row,
    };
  });

  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const;

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const row = Math.floor(idx / GRID_COLS);
    const col = idx % GRID_COLS;
    const kind = level.cells[idx];

    if (kind === BRICK_SWITCH) visitedSwitches++;
    else if (kind === BRICK_KEY_BOMB) visitedKeyBombs++;

    const unlockConditionMet =
      (totalSwitches > 0 && visitedSwitches >= totalSwitches) ||
      (totalSwitches === 0 && totalKeyBombs > 0 && visitedKeyBombs >= totalKeyBombs);

    if (!locksOpened && unlockConditionMet) {
      locksOpened = true;
      for (let i = 0; i < GRID_CELL_COUNT; i++) {
        if (level.cells[i] !== BRICK_LOCKED_STEEL) continue;
        const lr = Math.floor(i / GRID_COLS);
        const lc = i % GRID_COLS;
        for (const [dc, dr] of dirs) {
          const nc = lc + dc;
          const nr = lr + dr;
          if (nc >= 0 && nc < GRID_COLS && nr >= 0 && nr < GRID_ROWS) {
            if (visited[nr * GRID_COLS + nc]) {
              enqueue(lc, lr);
              break;
            }
          }
        }
      }
    }

    // Traverse orthogonal neighbors.
    for (const [dc, dr] of dirs) {
      enqueue(col + dc, row + dr);
    }

    // Traverse linked wormhole portals in both directions.
    for (const link of portalLinks) {
      if (idx === link.aIdx) {
        enqueue(link.bCol, link.bRow);
      } else if (idx === link.bIdx) {
        enqueue(link.aCol, link.aRow);
      }
    }
  }

  let totalDestructible = 0;
  let reachableDestructible = 0;
  const unreachableCoords: Array<{ col: number; row: number; kind: number }> = [];

  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    const kind = level.cells[i];
    if (isDestructible(kind)) {
      totalDestructible++;
      if (visited[i]) {
        reachableDestructible++;
      } else {
        unreachableCoords.push({
          col: i % GRID_COLS,
          row: Math.floor(i / GRID_COLS),
          kind,
        });
      }
    }
  }

  return { totalDestructible, reachableDestructible, unreachableCoords };
}

const EMOJI_PATTERN = /\p{Extended_Pictographic}/u;

describe('Brick Blitz Segments', () => {
  it('defines exactly 8 distinct segments matching the campaign plan', () => {
    expect(SEGMENTS).toHaveLength(TOTAL_SEGMENTS);
    const ids = new Set(SEGMENTS.map((s) => s.id));
    const names = new Set(SEGMENTS.map((s) => s.name));
    const bosses = new Set(SEGMENTS.map((s) => s.bossName));
    const paddles = new Set(SEGMENTS.map((s) => s.rewardPaddleId));
    const trails = new Set(SEGMENTS.map((s) => s.rewardTrailId));

    expect(ids.size).toBe(TOTAL_SEGMENTS);
    expect(names.size).toBe(TOTAL_SEGMENTS);
    expect(bosses.size).toBe(TOTAL_SEGMENTS);
    expect(paddles.size).toBe(TOTAL_SEGMENTS);
    expect(trails.size).toBe(TOTAL_SEGMENTS);

    SEGMENTS.forEach((seg, idx) => {
      expect(seg.index).toBe(idx);
      expect(seg.number).toBe(idx + 1);
      expect(getSegmentDef(idx)).toBe(seg);
      // Zero em dashes and zero emojis in metadata.
      for (const field of [seg.name, seg.subtitle, seg.inspiration, seg.signatureMechanic, seg.bossName]) {
        expect(field).not.toContain('\u2014');
        expect(EMOJI_PATTERN.test(field)).toBe(false);
      }
    });
  });

  it('clamps out-of-range getSegmentDef calls safely', () => {
    expect(getSegmentDef(-3)).toBe(SEGMENTS[0]);
    expect(getSegmentDef(99)).toBe(SEGMENTS[TOTAL_SEGMENTS - 1]);
  });
});

describe('Brick Blitz 80-Level Campaign Blueprints', () => {
  it('contains exactly 80 unique levels ordered 1..80 across 8 segments', () => {
    expect(BRICK_BLITZ_LEVELS).toHaveLength(TOTAL_BRICK_BLITZ_LEVELS);

    const ids = new Set<number>();
    const titles = new Set<string>();
    const moods = new Set<string>();
    const layoutHashes = new Set<string>();

    for (let i = 0; i < BRICK_BLITZ_LEVELS.length; i++) {
      const level = BRICK_BLITZ_LEVELS[i];
      const expectedSeg = Math.floor(i / LEVELS_PER_SEGMENT);
      const expectedInSeg = i % LEVELS_PER_SEGMENT;

      expect(level.id).toBe(i + 1);
      expect(level.segmentIndex).toBe(expectedSeg);
      expect(level.levelInSegment).toBe(expectedInSeg);
      expect(getLevelBlueprint(level.id)).toBe(level);
      expect(getLevelBySegment(expectedSeg, expectedInSeg)).toBe(level);

      ids.add(level.id);
      titles.add(level.title);
      moods.add(level.ambience.moodLabel);
      layoutHashes.add(hashLevelLayout(level));

      // Zero em dashes or Unicode emojis in titles, tags, or mood labels.
      for (const text of [level.title, level.twistTag, level.ambience.moodLabel, level.boss?.name ?? '']) {
        expect(text).not.toContain('\u2014');
        expect(EMOJI_PATTERN.test(text)).toBe(false);
      }
    }

    expect(ids.size).toBe(TOTAL_BRICK_BLITZ_LEVELS);
    expect(titles.size).toBe(TOTAL_BRICK_BLITZ_LEVELS);
    expect(moods.size).toBe(TOTAL_BRICK_BLITZ_LEVELS);
    expect(layoutHashes.size).toBe(TOTAL_BRICK_BLITZ_LEVELS);

    for (let s = 0; s < TOTAL_SEGMENTS; s++) {
      const segLevels = getSegmentLevels(s);
      expect(segLevels).toHaveLength(LEVELS_PER_SEGMENT);
      expect(segLevels[0].id).toBe(s * LEVELS_PER_SEGMENT + 1);
      expect(segLevels[9].id).toBe((s + 1) * LEVELS_PER_SEGMENT);
    }
  });

  it('implements Level 1 (Twin T-Vault) as the iconic Many Bricks Breaker T-corridor vault', () => {
    const lv1 = getLevelBlueprint(1);
    expect(lv1.title).toBe('Twin T-Vault');
    expect(lv1.segmentIndex).toBe(0);
    expect(lv1.levelInSegment).toBe(0);
    expect(lv1.densityClass).toBe('dense_vault');
    expect(lv1.destructibleCount).toBeGreaterThanOrEqual(450);

    // Outer steel frame on cols 0 & 27 and rows 0 & 25 (with 2-cell central entrance cols 13..14).
    for (let c = 0; c < GRID_COLS; c++) {
      expect(lv1.cells[0 * GRID_COLS + c]).toBe(BRICK_STEEL);
    }
    for (let r = 0; r <= 25; r++) {
      expect(lv1.cells[r * GRID_COLS + 0]).toBe(BRICK_STEEL);
      expect(lv1.cells[r * GRID_COLS + 27]).toBe(BRICK_STEEL);
    }

    // 2-cell central vertical entry corridor (cols 13..14) is cleanly open from row 11..25.
    for (let r = 11; r <= 25; r++) {
      expect(lv1.cells[r * GRID_COLS + 12]).toBe(BRICK_STEEL);
      expect(lv1.cells[r * GRID_COLS + 13]).toBe(BRICK_EMPTY);
      expect(lv1.cells[r * GRID_COLS + 14]).toBe(BRICK_EMPTY);
      expect(lv1.cells[r * GRID_COLS + 15]).toBe(BRICK_STEEL);
    }

    // Both horizontal T-tips capped with yellow KEY_BOMB triggers.
    expect(lv1.cells[9 * GRID_COLS + 6]).toBe(BRICK_KEY_BOMB);
    expect(lv1.cells[10 * GRID_COLS + 6]).toBe(BRICK_KEY_BOMB);
    expect(lv1.cells[9 * GRID_COLS + 21]).toBe(BRICK_KEY_BOMB);
    expect(lv1.cells[10 * GRID_COLS + 21]).toBe(BRICK_KEY_BOMB);
  });

  it('places bosses exclusively on levelInSegment === 9 with valid boss configs', () => {
    for (const level of BRICK_BLITZ_LEVELS) {
      if (level.levelInSegment === 9) {
        expect(level.isBoss).toBe(true);
        expect(level.boss).not.toBeNull();
        expect(level.densityClass).toBe('boss_arena');
        expect(level.boss!.name).toBe(getSegmentDef(level.segmentIndex).bossName);
        expect(level.boss!.maxHp).toBeGreaterThanOrEqual(60);
        expect(level.boss!.shieldCount).toBeGreaterThanOrEqual(4);
      } else {
        expect(level.isBoss).toBe(false);
        expect(level.boss).toBeNull();
      }
    }

    // Segment 6 boss (Chrono Singularity) must carry 3 portalAnchors.
    const chrono = getLevelBlueprint(60);
    expect(chrono.boss?.archetype).toBe('chrono-singularity');
    expect(chrono.boss?.portalAnchors).toHaveLength(3);

    // Segment 7 boss (Titan Press) must carry gentle descendSpeed.
    const titan = getLevelBlueprint(70);
    expect(titan.boss?.archetype).toBe('titan-press');
    expect(titan.boss?.descendSpeed).toBeGreaterThan(0);
  });

  it('has valid grid sizes, accurate brick/HP math, clean bottom clearance, and ambience progression 1..10', () => {
    for (const level of BRICK_BLITZ_LEVELS) {
      expect(level.cols).toBe(GRID_COLS);
      expect(level.rows).toBe(GRID_ROWS);
      expect(level.cells.length).toBe(GRID_CELL_COUNT);
      expect(level.hp.length).toBe(GRID_CELL_COUNT);
      expect(level.colorIdx.length).toBe(GRID_CELL_COUNT);

      // Clean bottom launch clearance: rows 26..29 empty.
      for (let r = 26; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          expect(level.cells[r * GRID_COLS + c]).toBe(BRICK_EMPTY);
        }
      }

      // Recompute destructibleCount and totalEffectiveHp to verify exact match.
      let expectedDestructible = 0;
      let expectedEffectiveHp = 0;
      for (let i = 0; i < GRID_CELL_COUNT; i++) {
        const k = level.cells[i];
        if (isDestructible(k)) {
          expectedDestructible++;
          expect(level.hp[i]).toBeGreaterThanOrEqual(1);
          const weight = k === BRICK_REGEN ? 1.3 : k === BRICK_CORE_SHIELD ? 1.5 : 1.0;
          expectedEffectiveHp += level.hp[i] * weight;
        } else {
          expect(level.hp[i]).toBe(0);
        }
      }

      expect(level.destructibleCount).toBe(expectedDestructible);
      expect(level.totalEffectiveHp).toBe(Math.round(expectedEffectiveHp));
      expect(level.destructibleCount).toBeGreaterThanOrEqual(40);
      expect(level.totalEffectiveHp).toBeGreaterThanOrEqual(level.destructibleCount);

      // Ambience step invariants.
      expect(level.ambience.stepIndex).toBe(level.levelInSegment);
      expect(level.ambience.musicIntensity).toBe(level.levelInSegment + 1);
      expect(level.ambience.hueShiftDeg).toBeGreaterThanOrEqual(-16);
      expect(level.ambience.hueShiftDeg).toBeLessThanOrEqual(24);
      expect(level.ambience.ambientEnergy).toBeGreaterThanOrEqual(0.55);
      expect(level.ambience.ambientEnergy).toBeLessThanOrEqual(1.35);
      expect(level.ambience.motionScale).toBeGreaterThanOrEqual(0.75);
      expect(level.ambience.motionScale).toBeLessThanOrEqual(1.65);
      expect(level.ambience.particleDensity).toBeGreaterThanOrEqual(0.5);
      expect(level.ambience.particleDensity).toBeLessThanOrEqual(1.4);
      expect(level.ambience.moodLabel.trim().split(/\s+/).length).toBeLessThanOrEqual(2);
    }

    // Verify monotonic ambientEnergy and musicIntensity climb within every segment.
    for (let s = 0; s < TOTAL_SEGMENTS; s++) {
      const segLevels = getSegmentLevels(s);
      for (let i = 1; i < segLevels.length; i++) {
        expect(segLevels[i].ambience.musicIntensity).toBeGreaterThan(segLevels[i - 1].ambience.musicIntensity);
        expect(segLevels[i].ambience.ambientEnergy).toBeGreaterThan(segLevels[i - 1].ambience.ambientEnergy);
      }
    }
  });

  it('showcases each segment signature mechanics and avoids steel on descending levels', () => {
    // Seg 1 (Classic Vaults): dense vaults (360-680 bricks on non-boss levels) + Key Bombs.
    for (const lv of getSegmentLevels(0).slice(0, 9)) {
      expect(lv.destructibleCount).toBeGreaterThanOrEqual(360);
      expect(lv.destructibleCount).toBeLessThanOrEqual(680);
      expect(Array.from(lv.cells).includes(BRICK_KEY_BOMB)).toBe(true);
    }

    // Seg 2 (Neon Splitters): splitGates on every level + armored bricks.
    for (const lv of getSegmentLevels(1)) {
      expect(lv.splitGates.length).toBeGreaterThanOrEqual(1);
      expect(Array.from(lv.cells).includes(BRICK_ARMOR)).toBe(true);
    }

    // Seg 3 (Blast Factory): TNT on every level, plus Glass and Regen showcased across the segment.
    const seg3 = getSegmentLevels(2);
    for (const lv of seg3) {
      expect(Array.from(lv.cells).includes(BRICK_TNT)).toBe(true);
    }
    expect(seg3.filter((lv) => Array.from(lv.cells).includes(BRICK_GLASS)).length).toBeGreaterThanOrEqual(6);
    expect(seg3.filter((lv) => Array.from(lv.cells).includes(BRICK_REGEN)).length).toBeGreaterThanOrEqual(5);

    // Seg 4 (Pinball Arcade): bumpers on every level + wedges and switches across the segment.
    const seg4 = getSegmentLevels(3);
    for (const lv of seg4) {
      expect(lv.bumpers.length).toBeGreaterThanOrEqual(2);
    }
    expect(seg4.filter((lv) => lv.wedges.length >= 2).length).toBeGreaterThanOrEqual(8);
    expect(seg4.filter((lv) => Array.from(lv.cells).includes(BRICK_SWITCH)).length).toBeGreaterThanOrEqual(4);

    // Seg 5 (Cyber Fortress): motorized shutters on every level + heavy armor.
    for (const lv of getSegmentLevels(4)) {
      expect(lv.shutters.length).toBeGreaterThanOrEqual(1);
      expect(Array.from(lv.cells).includes(BRICK_ARMOR)).toBe(true);
    }

    // Seg 6 (Portal Lab): linked duplicating portals on every level + fluxLanes across segment.
    const seg6 = getSegmentLevels(5);
    for (const lv of seg6) {
      expect(lv.portals.length).toBeGreaterThanOrEqual(1);
      expect(lv.portals.some((p) => p.duplicate)).toBe(true);
    }
    expect(seg6.filter((lv) => lv.fluxLanes.length >= 1).length).toBeGreaterThanOrEqual(6);

    // Seg 7 (Gravity Foundry): vortexes + multiple descending levels.
    const seg7 = getSegmentLevels(6);
    expect(seg7.filter((lv) => lv.vortexes.length >= 1).length).toBeGreaterThanOrEqual(7);
    expect(seg7.filter((lv) => (lv.descendStepSec ?? 0) > 0).length).toBeGreaterThanOrEqual(4);

    // Seg 8 (Chaos Citadel): dense hybrid non-boss levels (350-720 bricks).
    for (const lv of getSegmentLevels(7).slice(0, 9)) {
      expect(lv.destructibleCount).toBeGreaterThanOrEqual(350);
      expect(lv.destructibleCount).toBeLessThanOrEqual(720);
    }

    // Safety rule: NO level with descendStepSec should contain permanent BRICK_STEEL.
    for (const lv of BRICK_BLITZ_LEVELS) {
      if (lv.descendStepSec !== undefined) {
        expect(Array.from(lv.cells).includes(BRICK_STEEL)).toBe(false);
      }
    }
  });

  it('passes automated flood-fill solvability for 100% of destructible bricks across all 80 levels', () => {
    for (const level of BRICK_BLITZ_LEVELS) {
      const result = checkFloodFillReachability(level);
      expect(result.totalDestructible).toBe(level.destructibleCount);
      expect(
        result.unreachableCoords,
        `Level ${level.id} (${level.title}) has ${result.unreachableCoords.length} unreachable destructible bricks`,
      ).toHaveLength(0);
    }
  });

  it('keeps all downward-facing steel corridor entrances at least 2 cells wide', () => {
    for (const level of BRICK_BLITZ_LEVELS) {
      // Find lowest row containing any BRICK_STEEL and verify no 1-cell steel pinch gap.
      for (let r = 0; r < 26; r++) {
        for (let c = 1; c < GRID_COLS - 1; c++) {
          const isGap = level.cells[r * GRID_COLS + c] === BRICK_EMPTY;
          if (!isGap) continue;
          const leftSteel = level.cells[r * GRID_COLS + (c - 1)] === BRICK_STEEL;
          const rightSteel = level.cells[r * GRID_COLS + (c + 1)] === BRICK_STEEL;
          // No 1-cell wide steel corridor slots anywhere!
          expect(
            leftSteel && rightSteel,
            `Level ${level.id} (${level.title}) has a 1-cell steel slot at col=${c}, row=${r}`,
          ).toBe(false);
        }
      }
    }
  });

  it('keeps all arena feature coordinates strictly within playable bounds and clear of the paddle', () => {
    const MIN_X = 24;
    const MAX_X = 336;
    const MIN_Y = 44;
    const MAX_Y = 400;

    for (const level of BRICK_BLITZ_LEVELS) {
      for (const sg of level.splitGates) {
        expect(sg.x, `${level.title} ${sg.id} x`).toBeGreaterThanOrEqual(MIN_X);
        expect(sg.x + sg.width, `${level.title} ${sg.id} x+w`).toBeLessThanOrEqual(MAX_X);
        expect(sg.y, `${level.title} ${sg.id} y`).toBeGreaterThanOrEqual(MIN_Y);
        expect(sg.y + sg.height, `${level.title} ${sg.id} y+h`).toBeLessThanOrEqual(MAX_Y);
        expect(sg.y + sg.height).toBeLessThan(PADDLE_Y - 40);
      }

      for (const bp of level.bumpers) {
        expect(bp.x - bp.radius, `${level.title} ${bp.id} left`).toBeGreaterThanOrEqual(MIN_X);
        expect(bp.x + bp.radius, `${level.title} ${bp.id} right`).toBeLessThanOrEqual(MAX_X);
        expect(bp.y - bp.radius, `${level.title} ${bp.id} top`).toBeGreaterThanOrEqual(MIN_Y);
        expect(bp.y + bp.radius, `${level.title} ${bp.id} bottom`).toBeLessThanOrEqual(MAX_Y);
      }

      for (const wg of level.wedges) {
        expect(wg.x, `${level.title} ${wg.id} x`).toBeGreaterThanOrEqual(MIN_X);
        expect(wg.x + wg.size, `${level.title} ${wg.id} x+size`).toBeLessThanOrEqual(MAX_X);
        expect(wg.y, `${level.title} ${wg.id} y`).toBeGreaterThanOrEqual(MIN_Y);
        expect(wg.y + wg.size, `${level.title} ${wg.id} y+size`).toBeLessThanOrEqual(MAX_Y);
      }

      for (const sh of level.shutters) {
        const rx = sh.slideAxis === 'x' ? sh.slideRange : 0;
        const ry = sh.slideAxis === 'y' ? sh.slideRange : 0;
        expect(sh.x - rx, `${level.title} ${sh.id} minX`).toBeGreaterThanOrEqual(MIN_X);
        expect(sh.x + sh.width + rx, `${level.title} ${sh.id} maxX`).toBeLessThanOrEqual(MAX_X);
        expect(sh.y - ry, `${level.title} ${sh.id} minY`).toBeGreaterThanOrEqual(MIN_Y);
        expect(sh.y + sh.height + ry, `${level.title} ${sh.id} maxY`).toBeLessThanOrEqual(MAX_Y);
      }

      for (const pt of level.portals) {
        expect(pt.ax - pt.radius, `${level.title} ${pt.id} ax-r`).toBeGreaterThanOrEqual(MIN_X);
        expect(pt.ax + pt.radius, `${level.title} ${pt.id} ax+r`).toBeLessThanOrEqual(MAX_X);
        expect(pt.ay - pt.radius, `${level.title} ${pt.id} ay-r`).toBeGreaterThanOrEqual(MIN_Y);
        expect(pt.ay + pt.radius, `${level.title} ${pt.id} ay+r`).toBeLessThanOrEqual(MAX_Y);
        expect(pt.bx - pt.radius, `${level.title} ${pt.id} bx-r`).toBeGreaterThanOrEqual(MIN_X);
        expect(pt.bx + pt.radius, `${level.title} ${pt.id} bx+r`).toBeLessThanOrEqual(MAX_X);
        expect(pt.by - pt.radius, `${level.title} ${pt.id} by-r`).toBeGreaterThanOrEqual(MIN_Y);
        expect(pt.by + pt.radius, `${level.title} ${pt.id} by+r`).toBeLessThanOrEqual(MAX_Y);
        expect(Math.hypot(pt.ax - pt.bx, pt.ay - pt.by)).toBeGreaterThanOrEqual(60);
      }

      for (const vx of level.vortexes) {
        expect(vx.x - vx.radius, `${level.title} ${vx.id} left`).toBeGreaterThanOrEqual(MIN_X);
        expect(vx.x + vx.radius, `${level.title} ${vx.id} right`).toBeLessThanOrEqual(MAX_X);
        expect(vx.y - vx.radius, `${level.title} ${vx.id} top`).toBeGreaterThanOrEqual(MIN_Y);
        expect(vx.y + vx.radius, `${level.title} ${vx.id} bottom`).toBeLessThanOrEqual(MAX_Y);
      }

      for (const fl of level.fluxLanes) {
        expect(fl.x, `${level.title} ${fl.id} x`).toBeGreaterThanOrEqual(MIN_X);
        expect(fl.x + fl.width, `${level.title} ${fl.id} x+w`).toBeLessThanOrEqual(MAX_X);
        expect(fl.y, `${level.title} ${fl.id} y`).toBeGreaterThanOrEqual(MIN_Y);
        expect(fl.y + fl.height, `${level.title} ${fl.id} y+h`).toBeLessThanOrEqual(MAX_Y);
      }

      if (level.boss) {
        const b = level.boss;
        expect(b.x - b.radius, `${level.title} boss left`).toBeGreaterThanOrEqual(MIN_X);
        expect(b.x + b.radius, `${level.title} boss right`).toBeLessThanOrEqual(MAX_X);
        expect(b.y - b.radius, `${level.title} boss top`).toBeGreaterThanOrEqual(MIN_Y);
        expect(b.y + b.radius, `${level.title} boss bottom`).toBeLessThanOrEqual(MAX_Y);
        if (b.portalAnchors) {
          for (const a of b.portalAnchors) {
            expect(a.x - b.radius).toBeGreaterThanOrEqual(MIN_X);
            expect(a.x + b.radius).toBeLessThanOrEqual(MAX_X);
            expect(a.y - b.radius).toBeGreaterThanOrEqual(MIN_Y);
            expect(a.y + b.radius).toBeLessThanOrEqual(MAX_Y);
          }
        }
      }
    }
  });
});
