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
  TOTAL_SEGMENTS,
  type BossBlueprint,
  type BrickKind,
  type BumperDef,
  type FluxLaneDef,
  type LevelAmbienceStep,
  type LevelBlueprint,
  type LevelDensityClass,
  type LevelTwistKind,
  type PortalPairDef,
  type ShutterDef,
  type SplitGateDef,
  type VortexDef,
  type WedgeDef,
} from './types';

// ============================================================================
// Brick Blitz Campaign Blueprints (8 Segments x 10 Handcrafted Levels = 80)
// ============================================================================

type ColorSlot = 0 | 1 | 2 | 3;
type ColorFn = ColorSlot | ((c: number, r: number) => ColorSlot);

interface CellSpec {
  kind: BrickKind;
  hp?: number;
  color?: ColorSlot;
}

interface LevelFeatureSet {
  descendStepSec?: number;
  splitGates?: SplitGateDef[];
  bumpers?: BumperDef[];
  wedges?: WedgeDef[];
  shutters?: ShutterDef[];
  portals?: PortalPairDef[];
  vortexes?: VortexDef[];
  fluxLanes?: FluxLaneDef[];
  boss?: BossBlueprint | null;
}

interface LevelSpec {
  segmentIndex: number;
  levelInSegment: number;
  title: string;
  twistTag: string;
  twistKind: LevelTwistKind;
  moodLabel: string;
  baseBallSpeed: number;
  parTimeSec: number;
  starSwarmTarget: number;
  features?: LevelFeatureSet;
  build: (g: GridBuilder) => void;
}

function isDestructibleKind(kind: number): boolean {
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

function defaultHpForKind(kind: BrickKind): number {
  switch (kind) {
    case BRICK_EMPTY:
    case BRICK_STEEL:
    case BRICK_LOCKED_STEEL:
      return 0;
    case BRICK_ARMOR:
    case BRICK_REGEN:
      return 2;
    case BRICK_CORE_SHIELD:
      return 3;
    default:
      return 1;
  }
}

function cellCenterX(c: number): number {
  return GRID_OFFSET_X + (c + 0.5) * CELL_W;
}

function cellCenterY(r: number): number {
  return GRID_OFFSET_Y + (r + 0.5) * CELL_H;
}

function bandColor(r: number, step = 3): ColorSlot {
  return ((Math.floor(r / step) % 4) as ColorSlot);
}

function checkerColor(c: number, r: number): ColorSlot {
  return (((c + r) & 1) === 0 ? 0 : 1);
}

function diagColor(c: number, r: number, step = 2): ColorSlot {
  return ((Math.floor((c + r) / step) % 4) as ColorSlot);
}

function radialColor(cx: number, cy: number): (c: number, r: number) => ColorSlot {
  return (c, r) => {
    const d = Math.hypot(c - cx, r - cy);
    return ((Math.floor(d / 2.6) % 4) as ColorSlot);
  };
}

class GridBuilder {
  readonly cells = new Uint8Array(GRID_CELL_COUNT);
  readonly hp = new Uint8Array(GRID_CELL_COUNT);
  readonly colorIdx = new Uint8Array(GRID_CELL_COUNT);

  private resolveColor(fn: ColorFn | undefined, c: number, r: number): ColorSlot {
    if (fn === undefined) return 0;
    return typeof fn === 'function' ? fn(c, r) : fn;
  }

  set(c: number, r: number, kind: BrickKind, hp?: number, color?: ColorFn): void {
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return;
    const idx = r * GRID_COLS + c;
    this.cells[idx] = kind;
    this.hp[idx] = kind === BRICK_EMPTY || kind === BRICK_STEEL || kind === BRICK_LOCKED_STEEL
      ? 0
      : (hp ?? defaultHpForKind(kind));
    this.colorIdx[idx] = kind === BRICK_EMPTY ? 0 : this.resolveColor(color, c, r);
  }

  get(c: number, r: number): BrickKind {
    if (c < 0 || c >= GRID_COLS || r < 0 || r >= GRID_ROWS) return BRICK_EMPTY;
    return this.cells[r * GRID_COLS + c] as BrickKind;
  }

  clear(c: number, r: number): void {
    this.set(c, r, BRICK_EMPTY, 0, 0);
  }

  setSym(c: number, r: number, kind: BrickKind, hp?: number, color?: ColorFn): void {
    this.set(c, r, kind, hp, color);
    this.set(GRID_COLS - 1 - c, r, kind, hp, color);
  }

  rect(
    c1: number,
    r1: number,
    c2: number,
    r2: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    const minC = Math.max(0, Math.min(c1, c2));
    const maxC = Math.min(GRID_COLS - 1, Math.max(c1, c2));
    const minR = Math.max(0, Math.min(r1, r2));
    const maxR = Math.min(GRID_ROWS - 1, Math.max(r1, r2));
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        this.set(c, r, kind, hp, color);
      }
    }
  }

  clearRect(c1: number, r1: number, c2: number, r2: number): void {
    this.rect(c1, r1, c2, r2, BRICK_EMPTY, 0, 0);
  }

  hline(c1: number, c2: number, r: number, kind: BrickKind, hp?: number, color?: ColorFn): void {
    this.rect(c1, r, c2, r, kind, hp, color);
  }

  vline(c: number, r1: number, r2: number, kind: BrickKind, hp?: number, color?: ColorFn): void {
    this.rect(c, r1, c, r2, kind, hp, color);
  }

  frame(
    c1: number,
    r1: number,
    c2: number,
    r2: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    this.hline(c1, c2, r1, kind, hp, color);
    this.hline(c1, c2, r2, kind, hp, color);
    this.vline(c1, r1, r2, kind, hp, color);
    this.vline(c2, r1, r2, kind, hp, color);
  }

  disc(
    cx: number,
    cy: number,
    radius: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    const r2 = radius * radius;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const dx = c - cx;
        const dy = r - cy;
        if (dx * dx + dy * dy <= r2) {
          this.set(c, r, kind, hp, color);
        }
      }
    }
  }

  ring(
    cx: number,
    cy: number,
    innerR: number,
    outerR: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    const in2 = innerR * innerR;
    const out2 = outerR * outerR;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const dx = c - cx;
        const dy = r - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= in2 && d2 <= out2) {
          this.set(c, r, kind, hp, color);
        }
      }
    }
  }

  diamond(
    cx: number,
    cy: number,
    radius: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (Math.abs(c - cx) + Math.abs(r - cy) <= radius) {
          this.set(c, r, kind, hp, color);
        }
      }
    }
  }

  diamondRing(
    cx: number,
    cy: number,
    innerR: number,
    outerR: number,
    kind: BrickKind,
    hp?: number,
    color?: ColorFn,
  ): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const d = Math.abs(c - cx) + Math.abs(r - cy);
        if (d >= innerR && d <= outerR) {
          this.set(c, r, kind, hp, color);
        }
      }
    }
  }

  mirrorX(): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS / 2; c++) {
        const src = r * GRID_COLS + c;
        const dst = r * GRID_COLS + (GRID_COLS - 1 - c);
        this.cells[dst] = this.cells[src];
        this.hp[dst] = this.hp[src];
        this.colorIdx[dst] = this.colorIdx[src];
      }
    }
  }

  pattern(startCol: number, startRow: number, rows: readonly string[], legend: Record<string, CellSpec>): void {
    for (let dr = 0; dr < rows.length; dr++) {
      const line = rows[dr];
      for (let dc = 0; dc < line.length; dc++) {
        const ch = line[dc];
        if (ch === ' ') continue;
        if (ch === '.') {
          this.clear(startCol + dc, startRow + dr);
          continue;
        }
        const spec = legend[ch];
        if (spec) {
          this.set(startCol + dc, startRow + dr, spec.kind, spec.hp, spec.color ?? 0);
        }
      }
    }
  }

  clearWorldCircle(wx: number, wy: number, radiusPx: number): void {
    for (let r = 0; r < GRID_ROWS; r++) {
      const cy = cellCenterY(r);
      for (let c = 0; c < GRID_COLS; c++) {
        const cx = cellCenterX(c);
        const dist = Math.hypot(cx - wx, cy - wy);
        if (dist <= radiusPx + 5) {
          this.clear(c, r);
        }
      }
    }
  }

  clearWorldRect(x: number, y: number, w: number, h: number, pad = 2): void {
    const x1 = x - pad;
    const y1 = y - pad;
    const x2 = x + w + pad;
    const y2 = y + h + pad;
    for (let r = 0; r < GRID_ROWS; r++) {
      const cy1 = GRID_OFFSET_Y + r * CELL_H;
      const cy2 = cy1 + CELL_H;
      if (cy2 <= y1 || cy1 >= y2) continue;
      for (let c = 0; c < GRID_COLS; c++) {
        const cx1 = GRID_OFFSET_X + c * CELL_W;
        const cx2 = cx1 + CELL_W;
        if (cx2 <= x1 || cx1 >= x2) continue;
        this.clear(c, r);
      }
    }
  }

  clearFeatureFootprints(features: LevelFeatureSet | undefined): void {
    if (!features) return;

    if (features.boss) {
      const b = features.boss;
      this.clearWorldCircle(b.x, b.y, b.radius + b.orbitRadius + 6);
      if (b.portalAnchors) {
        for (const anchor of b.portalAnchors) {
          this.clearWorldCircle(anchor.x, anchor.y, b.radius + 12);
        }
      }
    }
    if (features.splitGates) {
      for (const sg of features.splitGates) {
        this.clearWorldRect(sg.x, sg.y, sg.width, sg.height, 2);
      }
    }
    if (features.bumpers) {
      for (const bp of features.bumpers) {
        this.clearWorldCircle(bp.x, bp.y, bp.radius + 3);
      }
    }
    if (features.wedges) {
      for (const wg of features.wedges) {
        this.clearWorldRect(wg.x, wg.y, wg.size, wg.size, 1);
      }
    }
    if (features.shutters) {
      for (const sh of features.shutters) {
        const rx = sh.slideAxis === 'x' ? sh.slideRange : 0;
        const ry = sh.slideAxis === 'y' ? sh.slideRange : 0;
        this.clearWorldRect(sh.x - rx, sh.y - ry, sh.width + rx * 2, sh.height + ry * 2, 2);
      }
    }
    if (features.portals) {
      for (const pt of features.portals) {
        this.clearWorldCircle(pt.ax, pt.ay, pt.radius + 1);
        this.clearWorldCircle(pt.bx, pt.by, pt.radius + 1);
      }
    }
    if (features.vortexes) {
      for (const vx of features.vortexes) {
        this.clearWorldCircle(vx.x, vx.y, Math.min(14, vx.radius * 0.42));
      }
    }
  }
}

function buildAmbience(segmentIndex: number, levelInSegment: number, moodLabel: string): LevelAmbienceStep {
  const t = levelInSegment / (LEVELS_PER_SEGMENT - 1);
  const hueBase = -10 + (segmentIndex % 3) * 2;
  const hueTop = 18 + (segmentIndex % 3) * 2;
  return {
    stepIndex: levelInSegment,
    hueShiftDeg: Math.round(hueBase + (hueTop - hueBase) * t),
    ambientEnergy: Number((0.58 + 0.74 * t).toFixed(2)),
    motionScale: Number((0.78 + 0.82 * t).toFixed(2)),
    particleDensity: Number((0.52 + 0.86 * t).toFixed(2)),
    musicIntensity: levelInSegment + 1,
    moodLabel,
  };
}

function compileLevel(spec: LevelSpec): LevelBlueprint {
  const g = new GridBuilder();
  spec.build(g);
  g.clearFeatureFootprints(spec.features);

  // Enforce clean bottom launch clearance on rows 26..29 across all 80 levels.
  g.clearRect(0, 26, GRID_COLS - 1, GRID_ROWS - 1);

  let destructibleCount = 0;
  let effectiveHp = 0;
  for (let i = 0; i < GRID_CELL_COUNT; i++) {
    const kind = g.cells[i];
    if (isDestructibleKind(kind)) {
      destructibleCount++;
      const cellHp = Math.max(1, g.hp[i]);
      g.hp[i] = cellHp;
      if (kind === BRICK_REGEN) {
        effectiveHp += cellHp * 1.3;
      } else if (kind === BRICK_CORE_SHIELD) {
        effectiveHp += cellHp * 1.5;
      } else {
        effectiveHp += cellHp;
      }
    } else {
      g.hp[i] = 0;
    }
  }

  const isBoss = spec.levelInSegment === LEVELS_PER_SEGMENT - 1;
  const densityClass: LevelDensityClass = isBoss
    ? 'boss_arena'
    : destructibleCount < 180
      ? 'puzzle_armor'
      : destructibleCount < 400
        ? 'mid_tactical'
        : 'dense_vault';

  const id = spec.segmentIndex * LEVELS_PER_SEGMENT + spec.levelInSegment + 1;
  const features = spec.features ?? {};

  return {
    id,
    segmentIndex: spec.segmentIndex,
    levelInSegment: spec.levelInSegment,
    title: spec.title,
    twistTag: spec.twistTag,
    twistKind: spec.twistKind,
    isBoss,
    cols: GRID_COLS,
    rows: GRID_ROWS,
    cells: g.cells,
    hp: g.hp,
    colorIdx: g.colorIdx,
    destructibleCount,
    totalEffectiveHp: Math.round(effectiveHp),
    densityClass,
    baseBallSpeed: spec.baseBallSpeed,
    parTimeSec: spec.parTimeSec,
    starSwarmTarget: spec.starSwarmTarget,
    ...(features.descendStepSec !== undefined ? { descendStepSec: features.descendStepSec } : {}),
    splitGates: features.splitGates ?? [],
    bumpers: features.bumpers ?? [],
    wedges: features.wedges ?? [],
    shutters: features.shutters ?? [],
    portals: features.portals ?? [],
    vortexes: features.vortexes ?? [],
    fluxLanes: features.fluxLanes ?? [],
    boss: features.boss ?? null,
    ambience: buildAmbience(spec.segmentIndex, spec.levelInSegment, spec.moodLabel),
  };
}

// ============================================================================
// SEGMENT 1 (index 0): Classic Vaults (Many Bricks Breaker Tribute)
// ============================================================================

function buildSegment1Specs(): LevelSpec[] {
  const seg = 0;
  return [
    // Level 1: Iconic Many Bricks Breaker Twin T-Vault
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Twin T-Vault',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Vault Entry',
      baseBallSpeed: 245,
      parTimeSec: 65,
      starSwarmTarget: 70,
      build: (g) => {
        // Dense 26x24 emerald brick grid framed by outer indestructible steel walls.
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => ((c + Math.floor(r / 2)) % 2 === 0 ? 0 : 1));

        // 2-cell central vertical entry corridor (cols 13..14, width = 24px).
        g.clearRect(13, 11, 14, 25);
        g.vline(12, 11, 25, BRICK_STEEL, 0, 2);
        g.vline(15, 11, 25, BRICK_STEEL, 0, 2);

        // Horizontal T-junction crossbar (rows 9..10, cols 7..20) framed top/bottom by steel.
        g.clearRect(7, 9, 20, 10);
        g.hline(7, 20, 8, BRICK_STEEL, 0, 2);
        g.hline(7, 12, 11, BRICK_STEEL, 0, 2);
        g.hline(15, 20, 11, BRICK_STEEL, 0, 2);

        // Yellow KEY_BOMB trigger blocks capping both horizontal tips of the T.
        g.rect(6, 9, 6, 10, BRICK_KEY_BOMB, 1, 3);
        g.rect(21, 9, 21, 10, BRICK_KEY_BOMB, 1, 3);
      },
    },
    // Level 2: Emerald Y-Fork
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Emerald Y-Fork',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Twin Branches',
      baseBallSpeed: 248,
      parTimeSec: 68,
      starSwarmTarget: 75,
      build: (g) => {
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => bandColor(r + (c % 2), 3));

        // Central vertical entry shaft (cols 13..14, rows 15..25).
        g.clearRect(13, 15, 14, 25);
        g.vline(12, 16, 25, BRICK_STEEL, 0, 2);
        g.vline(15, 16, 25, BRICK_STEEL, 0, 2);

        // Stepped Y-fork diagonal branches heading up-left and up-right (2-cell wide channels).
        for (let step = 0; step < 6; step++) {
          const r = 14 - step;
          const lc = 12 - step;
          const rc = 15 + step;
          g.clearRect(lc, r, lc + 1, r + 1);
          g.clearRect(rc - 1, r, rc, r + 1);
          g.set(lc - 1, r + 1, BRICK_STEEL, 0, 2);
          g.set(rc + 1, r + 1, BRICK_STEEL, 0, 2);
          if (step >= 1) {
            g.set(lc + 2, r, BRICK_STEEL, 0, 2);
            g.set(rc - 2, r, BRICK_STEEL, 0, 2);
          }
        }
        // Central steel triangle between the two Y arms.
        g.hline(12, 15, 11, BRICK_STEEL, 0, 2);
        g.hline(13, 14, 12, BRICK_STEEL, 0, 2);

        // Key bomb triggers at both upper fork tips + crown keystone.
        g.rect(6, 8, 7, 8, BRICK_KEY_BOMB, 1, 3);
        g.rect(20, 8, 21, 8, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 9, 14, 10, BRICK_KEY_BOMB, 1, 3);
      },
    },
    // Level 3: Vault Spiral
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Vault Spiral',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Coiled Steel',
      baseBallSpeed: 252,
      parTimeSec: 72,
      starSwarmTarget: 80,
      build: (g) => {
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, radialColor(13.5, 12.5));

        // Open bottom-left 3-cell entrance into an inward steel spiral.
        g.clearRect(1, 22, 3, 25);

        // Spiral steel baffles with generous 3-cell passages.
        g.vline(4, 5, 25, BRICK_STEEL, 0, 2);
        g.hline(4, 22, 5, BRICK_STEEL, 0, 2);
        g.vline(22, 5, 20, BRICK_STEEL, 0, 2);
        g.hline(9, 22, 20, BRICK_STEEL, 0, 2);
        g.vline(9, 10, 20, BRICK_STEEL, 0, 2);
        g.hline(9, 17, 10, BRICK_STEEL, 0, 2);

        // Clear outer spiral runway smoothly so balls zip along the coil.
        g.clearRect(2, 17, 3, 24);
        g.clearRect(2, 2, 3, 4);

        // Key bombs embedded as shortcut valves along spiral elbows.
        g.rect(4, 13, 4, 14, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 5, 14, 5, BRICK_KEY_BOMB, 1, 3);
        g.rect(22, 12, 22, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 14, 14, 15, BRICK_KEY_BOMB, 1, 3);
      },
    },
    // Level 4: Twin Chambers
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Twin Chambers',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Split Vault',
      baseBallSpeed: 255,
      parTimeSec: 70,
      starSwarmTarget: 85,
      build: (g) => {
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => (c < 14 ? (r % 2 === 0 ? 0 : 1) : (r % 2 === 0 ? 1 : 2)));

        // Central double steel spine dividing left and right vaults.
        g.rect(13, 1, 14, 25, BRICK_STEEL, 0, 2);

        // Key bomb transfer lintel connecting the two chambers near the top and mid.
        g.rect(13, 5, 14, 6, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 14, 14, 15, BRICK_KEY_BOMB, 1, 3);

        // Twin 2-cell entry chutes (left cols 6..7, right cols 20..21).
        g.clearRect(6, 17, 7, 25);
        g.vline(5, 17, 25, BRICK_STEEL, 0, 2);
        g.vline(8, 17, 25, BRICK_STEEL, 0, 2);
        g.rect(6, 15, 7, 16, BRICK_KEY_BOMB, 1, 3);

        g.clearRect(20, 17, 21, 25);
        g.vline(19, 17, 25, BRICK_STEEL, 0, 2);
        g.vline(22, 17, 25, BRICK_STEEL, 0, 2);
        g.rect(20, 15, 21, 16, BRICK_KEY_BOMB, 1, 3);

        // Armored inner crown accents.
        g.rect(3, 3, 10, 4, BRICK_ARMOR, 2, 2);
        g.rect(17, 3, 24, 4, BRICK_ARMOR, 2, 2);
      },
    },
    // Level 5: Cross Lock
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Cross Lock',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Four Quadrants',
      baseBallSpeed: 258,
      parTimeSec: 74,
      starSwarmTarget: 90,
      build: (g) => {
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, checkerColor);

        // Plus-shaped cross corridors meeting at central hub (cols 12..15, rows 11..14).
        g.clearRect(13, 11, 14, 25);
        g.vline(12, 15, 25, BRICK_STEEL, 0, 2);
        g.vline(15, 15, 25, BRICK_STEEL, 0, 2);
        g.vline(12, 1, 10, BRICK_STEEL, 0, 2);
        g.vline(15, 1, 10, BRICK_STEEL, 0, 2);
        g.clearRect(13, 4, 14, 10);

        g.hline(1, 12, 11, BRICK_STEEL, 0, 2);
        g.hline(15, 26, 11, BRICK_STEEL, 0, 2);
        g.hline(1, 12, 14, BRICK_STEEL, 0, 2);
        g.hline(15, 26, 14, BRICK_STEEL, 0, 2);
        g.clearRect(4, 12, 23, 13);

        // Key bombs in all 4 arm exits + hub elbows to breach all 4 quadrants.
        g.rect(3, 12, 3, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(24, 12, 24, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 3, 14, 3, BRICK_KEY_BOMB, 1, 3);

        // Quadrant interior portals (2-cell unlocked gaps via key bombs at elbows).
        g.rect(6, 11, 7, 11, BRICK_KEY_BOMB, 1, 3);
        g.rect(20, 11, 21, 11, BRICK_KEY_BOMB, 1, 3);
        g.rect(6, 14, 7, 14, BRICK_LOCKED_STEEL, 0, 3);
        g.rect(20, 14, 21, 14, BRICK_LOCKED_STEEL, 0, 3);

        // Locked bottom vents that swing open once any key bomb pops.
        g.rect(5, 25, 7, 25, BRICK_LOCKED_STEEL, 0, 3);
        g.rect(20, 25, 22, 25, BRICK_LOCKED_STEEL, 0, 3);
      },
    },
    // Level 6: Key Labyrinth
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Key Labyrinth',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Baffle Maze',
      baseBallSpeed: 262,
      parTimeSec: 75,
      starSwarmTarget: 95,
      build: (g) => {
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 4));
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);

        // Alternating horizontal steel baffle shelves with 4-cell alternating gateways.
        g.hline(1, 22, 6, BRICK_STEEL, 0, 2);
        g.hline(5, 26, 12, BRICK_STEEL, 0, 2);
        g.hline(1, 22, 18, BRICK_STEEL, 0, 2);

        // Wide 4-cell bottom-right launch gate + clear entry pocket.
        g.clearRect(22, 23, 25, 25);
        g.clearRect(23, 19, 25, 22);

        // Key bomb charges built into each shelf spine to blow vertical shortcuts.
        g.rect(10, 18, 11, 18, BRICK_KEY_BOMB, 1, 3);
        g.rect(16, 12, 17, 12, BRICK_KEY_BOMB, 1, 3);
        g.rect(10, 6, 11, 6, BRICK_KEY_BOMB, 1, 3);

        // Armored studs lining each corridor turn.
        g.rect(2, 13, 4, 17, BRICK_ARMOR, 2, 2);
        g.rect(23, 7, 25, 11, BRICK_ARMOR, 2, 2);
      },
    },
    // Level 7: Emerald Hourglass
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Emerald Hourglass',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Pinch Point',
      baseBallSpeed: 265,
      parTimeSec: 70,
      starSwarmTarget: 95,
      build: (g) => {
        // Hourglass silhouette framed by stepped diagonal steel walls pinching at row 12..13.
        for (let r = 1; r <= 24; r++) {
          const distFromWaist = Math.abs(r - 12.5);
          const halfW = Math.min(12, Math.floor(3 + distFromWaist * 0.85));
          const left = 13 - halfW;
          const right = 14 + halfW;
          g.rect(left + 1, r, right - 1, r, BRICK_NORMAL, 1, (c, row) => diagColor(c, row, 3));
          g.set(left, r, BRICK_STEEL, 0, 2);
          g.set(right, r, BRICK_STEEL, 0, 2);
        }
        g.hline(1, 26, 0, BRICK_STEEL, 0, 2);
        g.hline(1, 26, 25, BRICK_STEEL, 0, 2);

        // Open 4-cell bottom mouth into the hourglass.
        g.clearRect(12, 23, 15, 25);

        // Waist throat key bombs + upper sand reservoir armor.
        g.rect(12, 12, 15, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(10, 3, 17, 4, BRICK_ARMOR, 2, 2);

        // Outer sand pockets flanking the waist (accessible freely from below).
        g.rect(1, 10, 3, 16, BRICK_NORMAL, 1, 1);
        g.rect(24, 10, 26, 16, BRICK_NORMAL, 1, 1);
        g.set(2, 13, BRICK_KEY_BOMB, 1, 3);
        g.set(25, 13, BRICK_KEY_BOMB, 1, 3);
      },
    },
    // Level 8: Citadel Bastion
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Citadel Bastion',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Steel Rampart',
      baseBallSpeed: 268,
      parTimeSec: 76,
      starSwarmTarget: 100,
      build: (g) => {
        // Castle keep architecture with crenellated towers and central portcullis gate.
        for (let c = 1; c <= 26; c += 3) {
          g.rect(c, 1, c + 1, 2, BRICK_ARMOR, 2, 2);
        }
        g.rect(1, 3, 26, 23, BRICK_NORMAL, 1, (c, r) => ((r < 10) ? 0 : (c % 2 === 0 ? 1 : 2)));

        // Twin flanking rampart steel walls with open tops and key-bomb side breaches.
        g.vline(0, 3, 24, BRICK_STEEL, 0, 2);
        g.vline(27, 3, 24, BRICK_STEEL, 0, 2);
        g.vline(8, 6, 24, BRICK_STEEL, 0, 2);
        g.vline(19, 6, 24, BRICK_STEEL, 0, 2);

        // Portcullis south wall with wide 4-cell drawbridge entrance.
        g.hline(0, 11, 24, BRICK_STEEL, 0, 2);
        g.hline(16, 27, 24, BRICK_STEEL, 0, 2);
        g.clearRect(12, 21, 15, 25);

        // Side breach key bombs through tower dividers + central keep armor ring.
        g.rect(8, 12, 8, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(19, 12, 19, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 19, 14, 19, BRICK_KEY_BOMB, 1, 3);
        g.frame(10, 8, 17, 15, BRICK_ARMOR, 2, 2);
        g.rect(13, 11, 14, 12, BRICK_KEY_BOMB, 1, 3);

        // Outer moat vents unlocked once keys detonate.
        g.rect(3, 24, 5, 24, BRICK_LOCKED_STEEL, 0, 3);
        g.rect(22, 24, 24, 24, BRICK_LOCKED_STEEL, 0, 3);
      },
    },
    // Level 9: Mega Emerald Grid
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Mega Emerald Grid',
      twistTag: 'KEY VAULT',
      twistKind: 'key_vault',
      moodLabel: 'Full Capacity',
      baseBallSpeed: 272,
      parTimeSec: 82,
      starSwarmTarget: 130,
      build: (g) => {
        // Maximum-density Segment 1 emerald monolith (~600+ bricks) with 3 steel launch slots.
        g.frame(0, 0, 27, 25, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => ((Math.floor(c / 2) + Math.floor(r / 2)) % 2 === 0 ? 0 : 1));

        // 3 slim 2-cell vertical launch slots along the bottom steel floor.
        for (const startC of [5, 13, 21]) {
          g.clearRect(startC, 21, startC + 1, 25);
          g.vline(startC - 1, 21, 25, BRICK_STEEL, 0, 2);
          g.vline(startC + 2, 21, 25, BRICK_STEEL, 0, 2);
          g.rect(startC, 19, startC + 1, 20, BRICK_KEY_BOMB, 1, 3);
        }

        // Embedded diamond chain of key bombs deep in the emerald ocean.
        g.rect(13, 5, 14, 6, BRICK_KEY_BOMB, 1, 3);
        g.rect(7, 11, 8, 12, BRICK_KEY_BOMB, 1, 3);
        g.rect(19, 11, 20, 12, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 12, 14, 13, BRICK_ARMOR, 2, 2);
      },
    },
    // Level 10: Boss - The Vault Lock
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'The Vault Lock',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Vault Breach',
      baseBallSpeed: 275,
      parTimeSec: 90,
      starSwarmTarget: 90,
      features: {
        boss: {
          archetype: 'vault-lock',
          name: 'The Vault Lock',
          x: 180,
          y: 120,
          radius: 26,
          maxHp: 60,
          shieldCount: 4,
          orbitRadius: 44,
          attackIntervalSec: 4.5,
        },
      },
      build: (g) => {
        // Outer vault frame with wide 8-cell central breach doorway.
        g.frame(0, 0, 27, 24, BRICK_STEEL, 0, 2);
        g.clearRect(10, 24, 17, 25);

        // 4 armored corner vault latches packed with shield cells and key bombs.
        g.rect(1, 1, 6, 6, BRICK_NORMAL, 1, 0);
        g.rect(21, 1, 26, 6, BRICK_NORMAL, 1, 0);
        g.rect(1, 18, 8, 23, BRICK_NORMAL, 1, 1);
        g.rect(19, 18, 26, 23, BRICK_NORMAL, 1, 1);

        // Core shield inner bastion pillars framing the Vault Lock boss.
        g.rect(5, 3, 7, 6, BRICK_CORE_SHIELD, 2, 2);
        g.rect(20, 3, 22, 6, BRICK_CORE_SHIELD, 2, 2);
        g.rect(6, 17, 9, 19, BRICK_CORE_SHIELD, 2, 2);
        g.rect(18, 17, 21, 19, BRICK_CORE_SHIELD, 2, 2);

        // Side ammunition magazines with yellow key bombs.
        g.rect(1, 9, 4, 15, BRICK_ARMOR, 2, 1);
        g.rect(23, 9, 26, 15, BRICK_ARMOR, 2, 1);
        g.rect(4, 11, 4, 13, BRICK_KEY_BOMB, 1, 3);
        g.rect(23, 11, 23, 13, BRICK_KEY_BOMB, 1, 3);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 2 (index 1): Neon Splitters (Split Gates + Layered Prism Armor)
// ============================================================================

function buildSegment2Specs(): LevelSpec[] {
  const seg = 1;
  return [
    // Level 11: Prism Gate
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Prism Gate',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'First Beam',
      baseBallSpeed: 255,
      parTimeSec: 60,
      starSwarmTarget: 75,
      features: {
        splitGates: [
          { id: 's2l1-g1', x: 148, y: 316, width: 64, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Layered diamond prism: 1-HP cyan outer facets, 2-HP coral inner core.
        g.diamond(13.5, 11, 10, BRICK_NORMAL, 1, diagColor);
        g.diamond(13.5, 11, 6, BRICK_ARMOR, 2, 2);
        g.diamond(13.5, 11, 3, BRICK_NORMAL, 1, 3);
        // Side wing accents.
        g.rect(1, 3, 3, 14, BRICK_NORMAL, 1, 0);
        g.rect(24, 3, 26, 14, BRICK_NORMAL, 1, 0);
      },
    },
    // Level 12: Twin Refractors
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Twin Refractors',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Dual Focus',
      baseBallSpeed: 258,
      parTimeSec: 64,
      starSwarmTarget: 85,
      features: {
        splitGates: [
          { id: 's2l2-g1', x: 112, y: 158, width: 10, height: 58, multiplier: 2, orientation: 'vertical' },
          { id: 's2l2-g2', x: 238, y: 158, width: 10, height: 58, multiplier: 2, orientation: 'vertical' },
        ],
      },
      build: (g) => {
        // Two tall armored prism obelisks flanking a central light gallery.
        g.rect(2, 2, 7, 22, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 3));
        g.rect(4, 5, 6, 19, BRICK_ARMOR, 2, 2);
        g.rect(20, 2, 25, 22, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 3));
        g.rect(21, 5, 23, 19, BRICK_ARMOR, 2, 2);

        // Central floating crystal bar.
        g.rect(11, 3, 16, 11, BRICK_NORMAL, 1, 1);
        g.rect(12, 6, 15, 8, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 13: Chevron Cascade
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Chevron Cascade',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Light Funnel',
      baseBallSpeed: 262,
      parTimeSec: 66,
      starSwarmTarget: 90,
      features: {
        splitGates: [
          { id: 's2l3-g1', x: 152, y: 100, width: 56, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l3-g2', x: 152, y: 326, width: 56, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Nested V-shaped cyan and coral prism chevrons.
        for (let r = 2; r <= 23; r++) {
          for (let c = 1; c <= 26; c++) {
            const dist = Math.abs(c - 13.5);
            const band = Math.floor(r - dist * 0.75);
            if (band >= 0 && band <= 16 && band % 3 !== 2) {
              const isArmor = band % 6 === 3;
              g.set(c, r, isArmor ? BRICK_ARMOR : BRICK_NORMAL, isArmor ? 2 : 1, isArmor ? 2 : ((band % 2) as ColorSlot));
            }
          }
        }
      },
    },
    // Level 14: Prism Corridor
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Prism Corridor',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Beam Chute',
      baseBallSpeed: 266,
      parTimeSec: 70,
      starSwarmTarget: 110,
      features: {
        splitGates: [
          { id: 's2l4-g1', x: 154, y: 274, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l4-g2', x: 154, y: 204, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Dense upper prism canopy fed by a central steel laser chute holding two x2 gates.
        g.rect(1, 1, 26, 13, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 2));
        g.rect(2, 12, 25, 13, BRICK_ARMOR, 2, 2);
        g.clearRect(11, 12, 16, 13);

        // Chute walls + dense side prism wings below.
        g.vline(10, 14, 24, BRICK_STEEL, 0, 2);
        g.vline(17, 14, 24, BRICK_STEEL, 0, 2);
        g.rect(1, 16, 9, 23, BRICK_NORMAL, 1, checkerColor);
        g.rect(18, 16, 26, 23, BRICK_NORMAL, 1, checkerColor);
        g.rect(3, 18, 7, 21, BRICK_ARMOR, 2, 3);
        g.rect(20, 18, 24, 21, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 15: Diamond Array
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Diamond Array',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Crystal Grid',
      baseBallSpeed: 270,
      parTimeSec: 68,
      starSwarmTarget: 110,
      features: {
        splitGates: [
          { id: 's2l5-g1', x: 175, y: 138, width: 10, height: 64, multiplier: 3, orientation: 'vertical' },
        ],
      },
      build: (g) => {
        // 2x2 array of crystal prism diamonds around a central x3 vertical gate.
        const centers: Array<[number, number]> = [
          [7, 7],
          [20, 7],
          [7, 18],
          [20, 18],
        ];
        for (const [cx, cy] of centers) {
          g.diamond(cx, cy, 5, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 2));
          g.diamond(cx, cy, 2, BRICK_ARMOR, 3, 2);
          g.set(cx, cy, BRICK_NORMAL, 1, 3);
        }
      },
    },
    // Level 16: Armored Lenses
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Armored Lenses',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Hard Focus',
      baseBallSpeed: 272,
      parTimeSec: 72,
      starSwarmTarget: 95,
      features: {
        splitGates: [
          { id: 's2l6-g1', x: 34, y: 242, width: 42, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l6-g2', x: 284, y: 242, width: 42, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Three stacked concave lens arcs with heavy 3-HP coral front plating.
        for (const baseR of [5, 12, 19]) {
          for (let c = 4; c <= 23; c++) {
            const curve = Math.round(Math.pow((c - 13.5) / 5.5, 2));
            const r = baseR - curve;
            if (r >= 1 && r <= 23) {
              g.set(c, r, BRICK_NORMAL, 1, 0);
              g.set(c, r + 1, BRICK_NORMAL, 1, 1);
              g.set(c, r + 2, BRICK_ARMOR, 3, 2);
            }
          }
        }
      },
    },
    // Level 17: Tri-Beam Hall
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Tri-Beam Hall',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Triple Split',
      baseBallSpeed: 276,
      parTimeSec: 72,
      starSwarmTarget: 115,
      features: {
        splitGates: [
          { id: 's2l7-g1', x: 104, y: 230, width: 38, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l7-g2', x: 218, y: 230, width: 38, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l7-g3', x: 150, y: 66, width: 60, height: 10, multiplier: 3, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Three tall layered prism pillars separated by two gate channels + attic prism beam.
        g.rect(1, 7, 6, 23, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
        g.rect(11, 7, 16, 23, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 2));
        g.rect(21, 7, 26, 23, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));

        // 2-HP armor caps on top and bottom of each column.
        for (const [c1, c2] of [[1, 6], [11, 16], [21, 26]]) {
          g.rect(c1, 7, c2, 8, BRICK_ARMOR, 2, 2);
          g.rect(c1, 22, c2, 23, BRICK_ARMOR, 2, 2);
        }
        // Upper roof strip above the x3 gate.
        g.rect(1, 1, 26, 2, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 18: Refraction Matrix
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Refraction Matrix',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Grid Matrix',
      baseBallSpeed: 280,
      parTimeSec: 78,
      starSwarmTarget: 130,
      features: {
        splitGates: [
          { id: 's2l8-g1', x: 64, y: 326, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l8-g2', x: 244, y: 326, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l8-g3', x: 175, y: 112, width: 10, height: 64, multiplier: 3, orientation: 'vertical' },
        ],
      },
      build: (g) => {
        // Dense alternating cyan/coral refraction grid split by a central glowing shaft.
        for (let r = 1; r <= 23; r++) {
          for (let c = 1; c <= 26; c++) {
            if (c >= 12 && c <= 15 && r >= 6 && r <= 18) continue;
            const armored = (c + r) % 3 === 0;
            g.set(c, r, armored ? BRICK_ARMOR : BRICK_NORMAL, armored ? 2 : 1, armored ? 2 : ((c % 2) as ColorSlot));
          }
        }
        g.rect(12, 1, 15, 4, BRICK_ARMOR, 3, 3);
      },
    },
    // Level 19: Supernova Lens
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Supernova Lens',
      twistTag: 'SPLIT GATE',
      twistKind: 'split_gate',
      moodLabel: 'Peak Lumens',
      baseBallSpeed: 284,
      parTimeSec: 80,
      starSwarmTarget: 140,
      features: {
        splitGates: [
          { id: 's2l9-g1', x: 152, y: 156, width: 56, height: 10, multiplier: 3, orientation: 'horizontal' },
          { id: 's2l9-g2', x: 64, y: 326, width: 48, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2l9-g3', x: 248, y: 326, width: 48, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Giant circular multi-ring prism sun with open center holding an x3 Split Gate.
        g.ring(13.5, 12.5, 4.5, 11.5, BRICK_NORMAL, 1, radialColor(13.5, 12.5));
        g.ring(13.5, 12.5, 6.8, 8.2, BRICK_ARMOR, 3, 2);
        // Radiating sunbeam flares in corners.
        g.rect(1, 1, 4, 4, BRICK_ARMOR, 2, 3);
        g.rect(23, 1, 26, 4, BRICK_ARMOR, 2, 3);
        g.rect(1, 20, 4, 23, BRICK_ARMOR, 2, 3);
        g.rect(23, 20, 26, 23, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 20: Boss - Prism Monolith
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Prism Monolith',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Prism Apex',
      baseBallSpeed: 288,
      parTimeSec: 92,
      starSwarmTarget: 120,
      features: {
        splitGates: [
          { id: 's2b-g1', x: 40, y: 244, width: 46, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2b-g2', x: 274, y: 244, width: 46, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's2b-g3', x: 152, y: 326, width: 56, height: 10, multiplier: 3, orientation: 'horizontal' },
        ],
        boss: {
          archetype: 'prism-monolith',
          name: 'Prism Monolith',
          x: 180,
          y: 124,
          radius: 26,
          maxHp: 75,
          shieldCount: 5,
          orbitRadius: 45,
          attackIntervalSec: 4.0,
        },
      },
      build: (g) => {
        // Hexagonal prism flank bastions framing the rotating Prism Monolith.
        g.rect(1, 2, 5, 18, BRICK_NORMAL, 1, 0);
        g.rect(22, 2, 26, 18, BRICK_NORMAL, 1, 0);
        g.rect(5, 4, 6, 16, BRICK_CORE_SHIELD, 3, 2);
        g.rect(21, 4, 22, 16, BRICK_CORE_SHIELD, 3, 2);

        // Upper prism crown & lower angled refraction shields.
        g.rect(8, 1, 19, 2, BRICK_ARMOR, 2, 3);
        g.rect(9, 20, 18, 22, BRICK_CORE_SHIELD, 2, 2);
        g.clearRect(12, 20, 15, 22);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 3 (index 2): Blast Factory (TNT Veins, Glass Skylights, Regen Ribs)
// ============================================================================

function buildSegment3Specs(): LevelSpec[] {
  const seg = 2;
  return [
    // Level 21: Powder Kegs
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Powder Kegs',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'First Spark',
      baseBallSpeed: 260,
      parTimeSec: 58,
      starSwarmTarget: 75,
      build: (g) => {
        // 6 industrial crates arranged 3x2, each holding a TNT core behind glass panes.
        const cols = [2, 11, 20];
        const rows = [2, 14];
        for (const sc of cols) {
          for (const sr of rows) {
            g.rect(sc, sr, sc + 5, sr + 8, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 3));
            g.rect(sc + 2, sr + 3, sc + 3, sr + 5, BRICK_TNT, 1, 3);
            g.hline(sc + 1, sc + 4, sr + 8, BRICK_GLASS, 1, 2);
          }
        }
      },
    },
    // Level 22: Glass Kiln
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Glass Kiln',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Hot Glass',
      baseBallSpeed: 264,
      parTimeSec: 60,
      starSwarmTarget: 80,
      build: (g) => {
        // Tall furnace chimney laced with diagonal pierceable glass skylights and TNT seams.
        g.rect(3, 1, 24, 23, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 3));
        for (let r = 1; r <= 23; r++) {
          for (let c = 3; c <= 24; c++) {
            if ((c + r) % 5 === 0) {
              g.set(c, r, BRICK_GLASS, 1, 2);
            } else if ((c - r + 40) % 9 === 0 && r >= 4 && r <= 20) {
              g.set(c, r, BRICK_TNT, 1, 3);
            }
          }
        }
        // Taper the top chimney stack cleanly.
        g.clearRect(3, 1, 6, 4);
        g.clearRect(21, 1, 24, 4);
      },
    },
    // Level 23: Fuse Network
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Fuse Network',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Live Fuse',
      baseBallSpeed: 268,
      parTimeSec: 62,
      starSwarmTarget: 95,
      build: (g) => {
        // Dense foundry slab with symmetrical snaking TNT circuit fuses.
        g.rect(1, 2, 26, 23, BRICK_NORMAL, 1, checkerColor);
        g.hline(3, 24, 5, BRICK_TNT, 1, 3);
        g.hline(3, 24, 13, BRICK_TNT, 1, 3);
        g.hline(3, 24, 21, BRICK_TNT, 1, 3);
        g.vline(5, 5, 21, BRICK_TNT, 1, 3);
        g.vline(22, 5, 21, BRICK_TNT, 1, 3);
        g.vline(13, 5, 13, BRICK_GLASS, 1, 2);
        g.vline(14, 5, 13, BRICK_GLASS, 1, 2);
        // Armored circuit junctions.
        g.rect(9, 8, 11, 10, BRICK_ARMOR, 2, 1);
        g.rect(16, 8, 18, 10, BRICK_ARMOR, 2, 1);
        g.rect(9, 16, 11, 18, BRICK_ARMOR, 2, 1);
        g.rect(16, 16, 18, 18, BRICK_ARMOR, 2, 1);
      },
    },
    // Level 24: Smelter Ribs
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Smelter Ribs',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Molten Core',
      baseBallSpeed: 272,
      parTimeSec: 68,
      starSwarmTarget: 85,
      build: (g) => {
        // Ribcage furnace made of regenerating brass ribs shielding volatile TNT hearts.
        for (let r = 3; r <= 21; r += 3) {
          g.hline(2, 10, r, BRICK_REGEN, 2, 1);
          g.hline(17, 25, r, BRICK_REGEN, 2, 1);
          g.hline(3, 10, r + 1, BRICK_NORMAL, 1, 0);
          g.hline(17, 24, r + 1, BRICK_NORMAL, 1, 0);
        }
        // Central glass sternum and molten TNT spine.
        g.rect(11, 3, 16, 22, BRICK_GLASS, 1, 2);
        for (let r = 4; r <= 20; r += 4) {
          g.rect(13, r, 14, r + 1, BRICK_TNT, 1, 3);
        }
        // Flank TNT detonators tucked behind ribs.
        g.setSym(6, 7, BRICK_TNT, 1, 3);
        g.setSym(6, 16, BRICK_TNT, 1, 3);
      },
    },
    // Level 25: Domino Crucible
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Domino Crucible',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Blast Chain',
      baseBallSpeed: 275,
      parTimeSec: 68,
      starSwarmTarget: 100,
      build: (g) => {
        // Circular crucible with concentric rings of normal, glass, and a spiral TNT fuse.
        g.disc(13.5, 12.5, 11.5, BRICK_NORMAL, 1, radialColor(13.5, 12.5));
        g.ring(13.5, 12.5, 7.2, 8.4, BRICK_GLASS, 1, 2);
        g.ring(13.5, 12.5, 3.2, 4.2, BRICK_REGEN, 2, 1);
        g.disc(13.5, 12.5, 2.2, BRICK_TNT, 1, 3);

        // Spiral TNT fuse winding from bottom rim straight into the heart.
        for (let i = 0; i < 20; i++) {
          const angle = Math.PI * 0.5 + i * 0.42;
          const rad = 10.5 - i * 0.44;
          const c = Math.round(13.5 + Math.cos(angle) * rad);
          const r = Math.round(12.5 + Math.sin(angle) * rad);
          g.set(c, r, BRICK_TNT, 1, 3);
        }
      },
    },
    // Level 26: Anvil Chambers
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Anvil Chambers',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Heavy Forge',
      baseBallSpeed: 278,
      parTimeSec: 72,
      starSwarmTarget: 95,
      build: (g) => {
        // Twin steel-framed smelter chambers with 4-cell open mouths and TNT magazines.
        g.frame(1, 2, 12, 23, BRICK_STEEL, 0, 2);
        g.frame(15, 2, 26, 23, BRICK_STEEL, 0, 2);
        g.rect(2, 3, 11, 22, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
        g.rect(16, 3, 25, 22, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));

        // Wide 4-cell open mouths at the bottom of each chamber.
        g.clearRect(5, 22, 8, 23);
        g.clearRect(19, 22, 22, 23);

        // Armored + regen anvil brows guarding twin TNT magazines inside each chamber.
        g.hline(3, 10, 18, BRICK_REGEN, 2, 1);
        g.hline(17, 24, 18, BRICK_REGEN, 2, 1);
        g.rect(5, 19, 8, 20, BRICK_GLASS, 1, 2);
        g.rect(19, 19, 22, 20, BRICK_GLASS, 1, 2);

        g.rect(5, 8, 8, 9, BRICK_TNT, 1, 3);
        g.rect(5, 14, 8, 15, BRICK_TNT, 1, 3);
        g.rect(19, 8, 22, 9, BRICK_TNT, 1, 3);
        g.rect(19, 14, 22, 15, BRICK_TNT, 1, 3);
      },
    },
    // Level 27: Shatter Foundry
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Shatter Foundry',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Glass Storm',
      baseBallSpeed: 282,
      parTimeSec: 65,
      starSwarmTarget: 115,
      build: (g) => {
        // High-speed glass diamond panes interwoven with TNT crosshairs and armor pillars.
        g.rect(1, 2, 26, 23, BRICK_GLASS, 1, 2);
        g.diamondRing(13.5, 12.5, 4, 6, BRICK_NORMAL, 1, 0);
        g.diamondRing(13.5, 12.5, 9, 11, BRICK_NORMAL, 1, 1);
        g.hline(2, 25, 12, BRICK_TNT, 1, 3);
        g.vline(13, 3, 22, BRICK_TNT, 1, 3);
        g.vline(14, 3, 22, BRICK_TNT, 1, 3);
        // Corner armor anchors.
        g.rect(1, 2, 4, 5, BRICK_ARMOR, 2, 1);
        g.rect(23, 2, 26, 5, BRICK_ARMOR, 2, 1);
        g.rect(1, 20, 4, 23, BRICK_ARMOR, 2, 1);
        g.rect(23, 20, 26, 23, BRICK_ARMOR, 2, 1);
      },
    },
    // Level 28: Regen Boiler
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Regen Boiler',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'High Pressure',
      baseBallSpeed: 286,
      parTimeSec: 74,
      starSwarmTarget: 105,
      build: (g) => {
        // Three horizontal boiler drums wrapped in regenerating jackets with glass windows.
        for (const topR of [2, 10, 18]) {
          g.rect(2, topR, 25, topR + 5, BRICK_NORMAL, 1, 0);
          g.frame(2, topR, 25, topR + 5, BRICK_REGEN, 2, 1);
          // Glass sight-glasses on front and sides leading straight to TNT cores.
          g.rect(7, topR + 5, 9, topR + 5, BRICK_GLASS, 1, 2);
          g.rect(18, topR + 5, 20, topR + 5, BRICK_GLASS, 1, 2);
          g.rect(7, topR + 2, 9, topR + 3, BRICK_TNT, 1, 3);
          g.rect(18, topR + 2, 20, topR + 3, BRICK_TNT, 1, 3);
          g.rect(13, topR + 2, 14, topR + 3, BRICK_TNT, 1, 3);
        }
      },
    },
    // Level 29: Detonator Grid
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Detonator Grid',
      twistTag: 'CHAIN TNT',
      twistKind: 'chain_tnt',
      moodLabel: 'Critical Heat',
      baseBallSpeed: 290,
      parTimeSec: 76,
      starSwarmTarget: 130,
      build: (g) => {
        // Massive 500-brick foundry grid with a 3x3 array of TNT blast cells and glass tunnels.
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => ((Math.floor(c / 3) + Math.floor(r / 3)) % 2 === 0 ? 0 : 1));
        for (const r of [4, 12, 20]) {
          for (const c of [4, 13, 22]) {
            g.rect(c, r, c + 1, r + 1, BRICK_TNT, 1, 3);
          }
        }
        // Glass cross-tunnels linking all 9 blast cells.
        g.hline(4, 23, 5, BRICK_GLASS, 1, 2);
        g.hline(4, 23, 13, BRICK_GLASS, 1, 2);
        g.hline(4, 23, 21, BRICK_GLASS, 1, 2);
        g.vline(5, 4, 21, BRICK_GLASS, 1, 2);
        g.vline(22, 4, 21, BRICK_GLASS, 1, 2);

        // Perimeter regen braces.
        g.hline(1, 26, 1, BRICK_REGEN, 2, 1);
        g.hline(1, 26, 24, BRICK_REGEN, 2, 1);
        g.clearRect(12, 24, 15, 24);
      },
    },
    // Level 30: Boss - Furnace Reactor
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Furnace Reactor',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Meltdown Peak',
      baseBallSpeed: 295,
      parTimeSec: 94,
      starSwarmTarget: 110,
      features: {
        boss: {
          archetype: 'furnace-reactor',
          name: 'Furnace Reactor',
          x: 180,
          y: 126,
          radius: 27,
          maxHp: 90,
          shieldCount: 6,
          orbitRadius: 46,
          attackIntervalSec: 3.6,
        },
      },
      build: (g) => {
        // Flanking TNT fuel silos behind pierceable glass windows.
        g.rect(1, 3, 5, 21, BRICK_NORMAL, 1, 0);
        g.rect(22, 3, 26, 21, BRICK_NORMAL, 1, 0);
        g.rect(2, 6, 3, 18, BRICK_TNT, 1, 3);
        g.rect(24, 6, 25, 18, BRICK_TNT, 1, 3);
        g.vline(5, 5, 19, BRICK_GLASS, 1, 2);
        g.vline(22, 5, 19, BRICK_GLASS, 1, 2);

        // Regen & core-shield blast baffles framing the Furnace Reactor.
        g.rect(7, 1, 20, 2, BRICK_REGEN, 2, 1);
        g.rect(7, 20, 11, 22, BRICK_CORE_SHIELD, 3, 2);
        g.rect(16, 20, 20, 22, BRICK_CORE_SHIELD, 3, 2);
        g.rect(12, 21, 15, 21, BRICK_GLASS, 1, 2);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 4 (index 3): Pinball Arcade (Bumpers, 45-Deg Wedges, Star Switches)
// ============================================================================

function buildSegment4Specs(): LevelSpec[] {
  const seg = 3;
  return [
    // Level 31: Tri-Bumper Table
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Tri-Bumper Table',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Coin Drop',
      baseBallSpeed: 268,
      parTimeSec: 62,
      starSwarmTarget: 85,
      features: {
        wedges: [
          { id: 's4l1-w1', x: 26, y: 46, size: 28, corner: 'tl' },
          { id: 's4l1-w2', x: 306, y: 46, size: 28, corner: 'tr' },
        ],
        bumpers: [
          { id: 's4l1-b1', x: 180, y: 158, radius: 15, hitsToSpawnBall: 4, scoreBonus: 250 },
          { id: 's4l1-b2', x: 112, y: 222, radius: 15, hitsToSpawnBall: 4, scoreBonus: 250 },
          { id: 's4l1-b3', x: 248, y: 222, radius: 15, hitsToSpawnBall: 4, scoreBonus: 250 },
        ],
      },
      build: (g) => {
        // Classic pinball upper grandstand arch + side rollover lanes.
        g.rect(5, 1, 22, 8, BRICK_NORMAL, 1, (c, r) => bandColor(r + Math.floor(c / 2), 2));
        g.rect(1, 7, 4, 21, BRICK_NORMAL, 1, 1);
        g.rect(23, 7, 26, 21, BRICK_NORMAL, 1, 1);
        g.rect(9, 21, 18, 23, BRICK_ARMOR, 2, 2);
        g.clearRect(12, 21, 15, 23);
      },
    },
    // Level 32: Star Lock Gate
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Star Lock Gate',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Star Switch',
      baseBallSpeed: 272,
      parTimeSec: 66,
      starSwarmTarget: 90,
      features: {
        wedges: [
          { id: 's4l2-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's4l2-w2', x: 308, y: 46, size: 26, corner: 'tr' },
        ],
        bumpers: [
          { id: 's4l2-b1', x: 108, y: 276, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l2-b2', x: 252, y: 276, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
        ],
      },
      build: (g) => {
        // Upper jackpot vault sealed across row 13 by steel + LOCKED_STEEL gate.
        g.rect(1, 2, 26, 12, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 2));
        g.hline(0, 27, 13, BRICK_STEEL, 0, 2);
        g.hline(9, 18, 13, BRICK_LOCKED_STEEL, 0, 3);

        // Lower arcade lanes with 4 prominent Star Switches unlocking the upper vault.
        g.rect(2, 16, 7, 20, BRICK_NORMAL, 1, 0);
        g.rect(20, 16, 25, 20, BRICK_NORMAL, 1, 0);
        g.rect(11, 16, 16, 19, BRICK_ARMOR, 2, 1);

        g.rect(4, 21, 5, 21, BRICK_SWITCH, 1, 3);
        g.rect(22, 21, 23, 21, BRICK_SWITCH, 1, 3);
        g.rect(13, 20, 14, 20, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 33: Ricochet Diamond
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Ricochet Diamond',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Bank Shot',
      baseBallSpeed: 275,
      parTimeSec: 64,
      starSwarmTarget: 95,
      features: {
        wedges: [
          { id: 's4l3-w1', x: 26, y: 46, size: 28, corner: 'tl' },
          { id: 's4l3-w2', x: 306, y: 46, size: 28, corner: 'tr' },
          { id: 's4l3-w3', x: 26, y: 334, size: 28, corner: 'bl' },
          { id: 's4l3-w4', x: 306, y: 334, size: 28, corner: 'br' },
        ],
        bumpers: [
          { id: 's4l3-b1', x: 86, y: 120, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l3-b2', x: 274, y: 120, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l3-b3', x: 86, y: 248, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l3-b4', x: 274, y: 248, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
        ],
      },
      build: (g) => {
        // Compact pinball diamond surrounded by 4 corner bumpers and 4 angled corner wedges.
        g.diamond(13.5, 13, 8, BRICK_NORMAL, 1, radialColor(13.5, 13));
        g.diamondRing(13.5, 13, 4, 5, BRICK_ARMOR, 3, 2);
        g.diamond(13.5, 13, 2, BRICK_ARMOR, 2, 3);
        // Side rail studs.
        g.rect(1, 11, 2, 15, BRICK_ARMOR, 2, 1);
        g.rect(25, 11, 26, 15, BRICK_ARMOR, 2, 1);
      },
    },
    // Level 34: Flipper Alley
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Flipper Alley',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Side Lane',
      baseBallSpeed: 278,
      parTimeSec: 68,
      starSwarmTarget: 100,
      features: {
        wedges: [
          { id: 's4l4-w1', x: 26, y: 330, size: 32, corner: 'bl' },
          { id: 's4l4-w2', x: 302, y: 330, size: 32, corner: 'br' },
        ],
        bumpers: [
          { id: 's4l4-b1', x: 142, y: 128, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l4-b2', x: 218, y: 128, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l4-b3', x: 142, y: 196, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
          { id: 's4l4-b4', x: 218, y: 196, radius: 14, hitsToSpawnBall: 4, scoreBonus: 300 },
        ],
      },
      build: (g) => {
        // Grand U-shaped brick grandstand framing a 4-bumper upper pinball bowl.
        g.rect(1, 1, 26, 6, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 2));
        g.rect(1, 7, 7, 23, BRICK_NORMAL, 1, checkerColor);
        g.rect(20, 7, 26, 23, BRICK_NORMAL, 1, checkerColor);
        g.vline(8, 13, 23, BRICK_STEEL, 0, 2);
        g.vline(19, 13, 23, BRICK_STEEL, 0, 2);
        g.rect(11, 21, 16, 23, BRICK_ARMOR, 2, 2);
      },
    },
    // Level 35: Jackpot Vault
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Jackpot Vault',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Bonus Lit',
      baseBallSpeed: 282,
      parTimeSec: 72,
      starSwarmTarget: 105,
      features: {
        wedges: [
          { id: 's4l5-w1', x: 26, y: 46, size: 24, corner: 'tl' },
          { id: 's4l5-w2', x: 310, y: 46, size: 24, corner: 'tr' },
        ],
        bumpers: [
          { id: 's4l5-b1', x: 96, y: 276, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l5-b2', x: 180, y: 294, radius: 15, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l5-b3', x: 264, y: 276, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
        ],
      },
      build: (g) => {
        // Upper marquee jackpot header above 3 locked prize vaults with 2-cell alleys between them.
        g.rect(5, 1, 22, 3, BRICK_NORMAL, 1, 1);
        for (const startC of [0, 10, 20]) {
          g.frame(startC, 5, startC + 7, 15, BRICK_STEEL, 0, 2);
          g.rect(startC + 1, 6, startC + 6, 14, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
          g.hline(startC + 2, startC + 5, 15, BRICK_LOCKED_STEEL, 0, 3);
        }
        // Lower brick ribbon with exposed Star Switches unlocking all 3 prize vaults.
        g.rect(2, 17, 25, 19, BRICK_NORMAL, 1, 0);
        g.rect(3, 19, 4, 19, BRICK_SWITCH, 1, 3);
        g.rect(13, 19, 14, 19, BRICK_SWITCH, 1, 3);
        g.rect(23, 19, 24, 19, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 36: Bumper Crown
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Bumper Crown',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'High Score',
      baseBallSpeed: 285,
      parTimeSec: 70,
      starSwarmTarget: 110,
      features: {
        wedges: [
          { id: 's4l6-w1', x: 26, y: 332, size: 28, corner: 'bl' },
          { id: 's4l6-w2', x: 306, y: 332, size: 28, corner: 'br' },
        ],
        bumpers: [
          { id: 's4l6-b1', x: 74, y: 262, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l6-b2', x: 126, y: 234, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l6-b3', x: 180, y: 224, radius: 15, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's4l6-b4', x: 234, y: 234, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l6-b5', x: 286, y: 262, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
        ],
      },
      build: (g) => {
        // Pixel-art imperial arcade crown above a 5-bumper arc.
        const crownRows = [
          '..##......####......##..',
          '..###....######....###..',
          '..####..########..####..',
          '..####################..',
          '..###AA####AA####AA###..',
          '..###AA####AA####AA###..',
          '..####################..',
          '..GGGGGGGGGGGGGGGGGGGG..',
          '..####################..',
          '..####################..',
          '..####AA########AA####..',
          '..####################..',
        ];
        g.pattern(2, 2, crownRows, {
          '#': { kind: BRICK_NORMAL, hp: 1, color: 0 },
          'A': { kind: BRICK_ARMOR, hp: 2, color: 2 },
          'G': { kind: BRICK_ARMOR, hp: 3, color: 3 },
        });
      },
    },
    // Level 37: Tilt Labyrinth
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Tilt Labyrinth',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Fast Tilt',
      baseBallSpeed: 290,
      parTimeSec: 74,
      starSwarmTarget: 115,
      features: {
        wedges: [
          { id: 's4l7-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's4l7-w2', x: 308, y: 46, size: 26, corner: 'tr' },
          { id: 's4l7-w3', x: 26, y: 334, size: 26, corner: 'bl' },
          { id: 's4l7-w4', x: 308, y: 334, size: 26, corner: 'br' },
        ],
        bumpers: [
          { id: 's4l7-b1', x: 136, y: 120, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l7-b2', x: 224, y: 168, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l7-b3', x: 136, y: 216, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l7-b4', x: 224, y: 264, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
        ],
      },
      build: (g) => {
        // Two dense side pockets behind LOCKED_STEEL doors + central pinball zig-zag gallery.
        g.frame(0, 5, 8, 22, BRICK_STEEL, 0, 2);
        g.frame(19, 5, 27, 22, BRICK_STEEL, 0, 2);
        g.rect(1, 6, 7, 21, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
        g.rect(20, 6, 26, 21, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
        g.vline(8, 10, 17, BRICK_LOCKED_STEEL, 0, 3);
        g.vline(19, 10, 17, BRICK_LOCKED_STEEL, 0, 3);

        // Top marquee block + exposed Star Switches in the center lane.
        g.rect(5, 1, 22, 4, BRICK_NORMAL, 1, 1);
        g.rect(13, 3, 14, 4, BRICK_SWITCH, 1, 3);
        g.rect(12, 23, 15, 24, BRICK_ARMOR, 2, 2);
        g.setSym(11, 24, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 38: Multiball Marquee
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Multiball Marquee',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Multiball Lit',
      baseBallSpeed: 294,
      parTimeSec: 76,
      starSwarmTarget: 135,
      features: {
        bumpers: [
          { id: 's4l8-b1', x: 146, y: 136, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's4l8-b2', x: 214, y: 136, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's4l8-b3', x: 146, y: 196, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's4l8-b4', x: 214, y: 196, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
        ],
      },
      build: (g) => {
        // Dense arcade marquee wall surrounding an open 4-bumper multiball frenzy pit!
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 3));
        g.clearRect(8, 7, 19, 18);
        g.frame(8, 7, 19, 18, BRICK_ARMOR, 2, 2);
        // Wide 4-cell mouth at bottom of the bumper pit.
        g.clearRect(12, 18, 15, 23);
      },
    },
    // Level 39: Cabinet Grand Finale
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Cabinet Grand Finale',
      twistTag: 'BUMPER LOCK',
      twistKind: 'bumper_lock',
      moodLabel: 'Extra Ball',
      baseBallSpeed: 298,
      parTimeSec: 80,
      starSwarmTarget: 140,
      features: {
        wedges: [
          { id: 's4l9-w1', x: 26, y: 46, size: 28, corner: 'tl' },
          { id: 's4l9-w2', x: 306, y: 46, size: 28, corner: 'tr' },
          { id: 's4l9-w3', x: 26, y: 334, size: 28, corner: 'bl' },
          { id: 's4l9-w4', x: 306, y: 334, size: 28, corner: 'br' },
        ],
        bumpers: [
          { id: 's4l9-b1', x: 180, y: 148, radius: 16, hitsToSpawnBall: 3, scoreBonus: 450 },
          { id: 's4l9-b2', x: 108, y: 198, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l9-b3', x: 252, y: 198, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l9-b4', x: 132, y: 274, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's4l9-b5', x: 228, y: 274, radius: 13, hitsToSpawnBall: 4, scoreBonus: 350 },
        ],
      },
      build: (g) => {
        // Full-table pinball spectacle with upper twin locked towers + side rail banks.
        g.rect(1, 2, 26, 23, BRICK_NORMAL, 1, checkerColor);
        g.clearRect(6, 9, 21, 23);
        g.hline(1, 26, 9, BRICK_STEEL, 0, 2);
        g.hline(10, 17, 9, BRICK_LOCKED_STEEL, 0, 3);
        g.rect(1, 9, 5, 21, BRICK_ARMOR, 2, 1);
        g.rect(22, 9, 26, 21, BRICK_ARMOR, 2, 1);
        g.setSym(6, 15, BRICK_SWITCH, 1, 3);
        g.setSym(6, 21, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 40: Boss - Tilt Kingpin
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Tilt Kingpin',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Jackpot Rush',
      baseBallSpeed: 302,
      parTimeSec: 94,
      starSwarmTarget: 120,
      features: {
        wedges: [
          { id: 's4b-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's4b-w2', x: 308, y: 46, size: 26, corner: 'tr' },
          { id: 's4b-w3', x: 26, y: 334, size: 26, corner: 'bl' },
          { id: 's4b-w4', x: 308, y: 334, size: 26, corner: 'br' },
        ],
        bumpers: [
          { id: 's4b-b1', x: 102, y: 236, radius: 15, hitsToSpawnBall: 3, scoreBonus: 450 },
          { id: 's4b-b2', x: 258, y: 236, radius: 15, hitsToSpawnBall: 3, scoreBonus: 450 },
          { id: 's4b-b3', x: 180, y: 274, radius: 15, hitsToSpawnBall: 3, scoreBonus: 450 },
        ],
        boss: {
          archetype: 'tilt-kingpin',
          name: 'Tilt Kingpin',
          x: 180,
          y: 122,
          radius: 26,
          maxHp: 105,
          shieldCount: 6,
          orbitRadius: 46,
          attackIntervalSec: 3.4,
        },
      },
      build: (g) => {
        // Side jackpot wings behind LOCKED_STEEL rails + core shield bumper alcoves.
        g.rect(1, 6, 5, 20, BRICK_NORMAL, 1, 0);
        g.rect(22, 6, 26, 20, BRICK_NORMAL, 1, 0);
        g.vline(6, 7, 19, BRICK_LOCKED_STEEL, 0, 3);
        g.vline(21, 7, 19, BRICK_LOCKED_STEEL, 0, 3);
        g.rect(8, 1, 19, 2, BRICK_CORE_SHIELD, 3, 2);
        g.rect(6, 21, 8, 22, BRICK_SWITCH, 1, 3);
        g.rect(19, 21, 21, 22, BRICK_SWITCH, 1, 3);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 5 (index 4): Cyber Fortress (Motorized Shutters + Heavy 3-4 HP Armor)
// ============================================================================

function buildSegment5Specs(): LevelSpec[] {
  const seg = 4;
  return [
    // Level 41: Blast Door Alpha
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Blast Door Alpha',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Gate Patrol',
      baseBallSpeed: 274,
      parTimeSec: 66,
      starSwarmTarget: 80,
      features: {
        shutters: [
          {
            id: 's5l1-s1',
            x: 146,
            y: 294,
            width: 68,
            height: 11,
            slideAxis: 'x',
            slideRange: 54,
            periodSec: 3.8,
            phase: 0,
          },
        ],
      },
      build: (g) => {
        // Fortified steel bunker with wide central doorway guarded by 1 horizontal shutter.
        g.frame(1, 1, 26, 22, BRICK_STEEL, 0, 2);
        g.clearRect(9, 22, 18, 22);
        g.rect(2, 2, 25, 21, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 3));
        g.rect(4, 16, 23, 18, BRICK_ARMOR, 3, 2);
        g.rect(8, 5, 19, 8, BRICK_ARMOR, 3, 3);
      },
    },
    // Level 42: Twin Airlocks
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Twin Airlocks',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Dual Seal',
      baseBallSpeed: 278,
      parTimeSec: 70,
      starSwarmTarget: 90,
      features: {
        shutters: [
          {
            id: 's5l2-s1',
            x: 78,
            y: 296,
            width: 56,
            height: 11,
            slideAxis: 'x',
            slideRange: 38,
            periodSec: 3.4,
            phase: 0,
          },
          {
            id: 's5l2-s2',
            x: 226,
            y: 296,
            width: 56,
            height: 11,
            slideAxis: 'x',
            slideRange: 38,
            periodSec: 3.4,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // Two armored bunker towers guarded by counter-phased horizontal shutters.
        g.frame(1, 2, 12, 22, BRICK_STEEL, 0, 2);
        g.frame(15, 2, 26, 22, BRICK_STEEL, 0, 2);
        g.clearRect(4, 22, 9, 22);
        g.clearRect(18, 22, 23, 22);
        g.rect(2, 3, 11, 21, BRICK_NORMAL, 1, 0);
        g.rect(16, 3, 25, 21, BRICK_NORMAL, 1, 1);
        g.rect(3, 14, 10, 16, BRICK_ARMOR, 3, 2);
        g.rect(17, 14, 24, 16, BRICK_ARMOR, 3, 2);
        g.rect(4, 5, 9, 7, BRICK_ARMOR, 4, 3);
        g.rect(18, 5, 23, 7, BRICK_ARMOR, 4, 3);
      },
    },
    // Level 43: Titanium Bastion
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Titanium Bastion',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Heavy Armor',
      baseBallSpeed: 280,
      parTimeSec: 72,
      starSwarmTarget: 75,
      features: {
        shutters: [
          {
            id: 's5l3-s1',
            x: 42,
            y: 164,
            width: 12,
            height: 54,
            slideAxis: 'y',
            slideRange: 44,
            periodSec: 3.6,
            phase: 0,
          },
          {
            id: 's5l3-s2',
            x: 306,
            y: 164,
            width: 12,
            height: 54,
            slideAxis: 'y',
            slideRange: 44,
            periodSec: 3.6,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // Compact heavy-HP tactical fortress (puzzle_armor) with 3-4 HP titanium ramparts.
        g.rect(8, 4, 19, 17, BRICK_ARMOR, 3, 2);
        g.rect(10, 6, 17, 14, BRICK_NORMAL, 1, 0);
        g.rect(11, 7, 16, 13, BRICK_ARMOR, 4, 3);
        g.rect(12, 9, 15, 11, BRICK_NORMAL, 1, 1);
        // Carve clean central firing slot into the core.
        g.clearRect(13, 14, 14, 17);
      },
    },
    // Level 44: Laser Firing Range
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Laser Firing Range',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Target Lock',
      baseBallSpeed: 284,
      parTimeSec: 72,
      starSwarmTarget: 95,
      features: {
        shutters: [
          {
            id: 's5l4-s1',
            x: 112,
            y: 234,
            width: 56,
            height: 10,
            slideAxis: 'x',
            slideRange: 64,
            periodSec: 3.2,
            phase: 0,
          },
          {
            id: 's5l4-s2',
            x: 192,
            y: 302,
            width: 56,
            height: 10,
            slideAxis: 'x',
            slideRange: 64,
            periodSec: 3.2,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // Vertical titanium bunker lanes ideal for Twin Laser sweeps.
        for (let lane = 0; lane < 5; lane++) {
          const sc = 2 + lane * 5;
          g.rect(sc, 2, sc + 3, 18, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
          g.rect(sc, 16, sc + 3, 18, BRICK_ARMOR, 3, 2);
          g.rect(sc + 1, 2, sc + 2, 4, BRICK_ARMOR, 4, 3);
        }
      },
    },
    // Level 45: Piston Sluice
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Piston Sluice',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Sync Pistons',
      baseBallSpeed: 288,
      parTimeSec: 75,
      starSwarmTarget: 100,
      features: {
        shutters: [
          {
            id: 's5l5-s1',
            x: 56,
            y: 286,
            width: 48,
            height: 11,
            slideAxis: 'x',
            slideRange: 26,
            periodSec: 3.0,
            phase: 0,
          },
          {
            id: 's5l5-s2',
            x: 156,
            y: 286,
            width: 48,
            height: 11,
            slideAxis: 'x',
            slideRange: 26,
            periodSec: 3.0,
            phase: 2.1,
          },
          {
            id: 's5l5-s3',
            x: 256,
            y: 286,
            width: 48,
            height: 11,
            slideAxis: 'x',
            slideRange: 26,
            periodSec: 3.0,
            phase: 4.2,
          },
        ],
      },
      build: (g) => {
        // Three vertical sluice bays separated by steel bulkheads with 3 phased shutters.
        g.rect(1, 2, 26, 21, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 3));
        g.vline(9, 6, 22, BRICK_STEEL, 0, 2);
        g.vline(18, 6, 22, BRICK_STEEL, 0, 2);
        // Armor caps inside each bay.
        g.rect(2, 18, 8, 20, BRICK_ARMOR, 3, 2);
        g.rect(10, 18, 17, 20, BRICK_ARMOR, 3, 2);
        g.rect(19, 18, 25, 20, BRICK_ARMOR, 3, 2);
        g.rect(2, 2, 25, 4, BRICK_ARMOR, 4, 3);
      },
    },
    // Level 46: Radar Citadel
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Radar Citadel',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Sweep Active',
      baseBallSpeed: 292,
      parTimeSec: 76,
      starSwarmTarget: 105,
      features: {
        shutters: [
          {
            id: 's5l6-s1',
            x: 112,
            y: 274,
            width: 52,
            height: 11,
            slideAxis: 'x',
            slideRange: 44,
            periodSec: 3.2,
            phase: 0,
          },
          {
            id: 's5l6-s2',
            x: 196,
            y: 274,
            width: 52,
            height: 11,
            slideAxis: 'x',
            slideRange: 44,
            periodSec: 3.2,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // Octagonal radar dish ring with 3-HP titanium shell and soft data core.
        g.disc(13.5, 11.5, 10.5, BRICK_ARMOR, 3, 2);
        g.disc(13.5, 11.5, 7.6, BRICK_NORMAL, 1, radialColor(13.5, 11.5));
        g.ring(13.5, 11.5, 2.5, 3.8, BRICK_ARMOR, 4, 3);
        g.clearRect(12, 17, 15, 21);
      },
    },
    // Level 47: Bulkhead Trench
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Bulkhead Trench',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Deep Bunker',
      baseBallSpeed: 296,
      parTimeSec: 78,
      starSwarmTarget: 110,
      features: {
        shutters: [
          {
            id: 's5l7-s1',
            x: 34,
            y: 146,
            width: 12,
            height: 58,
            slideAxis: 'y',
            slideRange: 48,
            periodSec: 3.1,
            phase: 0,
          },
          {
            id: 's5l7-s2',
            x: 314,
            y: 146,
            width: 12,
            height: 58,
            slideAxis: 'y',
            slideRange: 48,
            periodSec: 3.1,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // 4 horizontal fortified trench tiers with 3-HP fronts and cyan data banks behind.
        for (const topR of [2, 8, 14, 20]) {
          g.rect(4, topR, 23, topR + 2, BRICK_NORMAL, 1, 0);
          g.hline(4, 23, topR + 3, BRICK_ARMOR, 3, 2);
        }
        // Central steel shield nibs adding dramatic bank angles.
        g.rect(12, 11, 15, 11, BRICK_STEEL, 0, 2);
        g.rect(12, 17, 15, 17, BRICK_STEEL, 0, 2);
      },
    },
    // Level 48: Aegis Lattice
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Aegis Lattice',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Grid Shield',
      baseBallSpeed: 300,
      parTimeSec: 78,
      starSwarmTarget: 115,
      features: {
        shutters: [
          {
            id: 's5l8-s1',
            x: 132,
            y: 170,
            width: 64,
            height: 10,
            slideAxis: 'x',
            slideRange: 80,
            periodSec: 2.9,
            phase: 0,
          },
          {
            id: 's5l8-s2',
            x: 164,
            y: 302,
            width: 64,
            height: 10,
            slideAxis: 'x',
            slideRange: 80,
            periodSec: 2.9,
            phase: Math.PI,
          },
        ],
      },
      build: (g) => {
        // Cross-hatched titanium lattice with 4-HP nodes at intersections.
        for (let r = 2; r <= 22; r++) {
          for (let c = 2; c <= 25; c++) {
            const onRow = (r - 2) % 4 === 0;
            const onCol = (c - 2) % 4 === 0;
            if (onRow && onCol) {
              g.set(c, r, BRICK_ARMOR, 4, 3);
            } else if (onRow || onCol) {
              g.set(c, r, BRICK_ARMOR, 2, 2);
            } else {
              g.set(c, r, BRICK_NORMAL, 1, 0);
            }
          }
        }
      },
    },
    // Level 49: Command Fortress
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Command Fortress',
      twistTag: 'SLIDING GATE',
      twistKind: 'sliding_gate',
      moodLabel: 'Red Alert',
      baseBallSpeed: 304,
      parTimeSec: 84,
      starSwarmTarget: 125,
      features: {
        shutters: [
          {
            id: 's5l9-s1',
            x: 78,
            y: 288,
            width: 52,
            height: 11,
            slideAxis: 'x',
            slideRange: 34,
            periodSec: 2.8,
            phase: 0,
          },
          {
            id: 's5l9-s2',
            x: 230,
            y: 288,
            width: 52,
            height: 11,
            slideAxis: 'x',
            slideRange: 34,
            periodSec: 2.8,
            phase: Math.PI,
          },
          {
            id: 's5l9-s3',
            x: 148,
            y: 212,
            width: 64,
            height: 10,
            slideAxis: 'x',
            slideRange: 48,
            periodSec: 2.6,
            phase: 1.5,
          },
        ],
      },
      build: (g) => {
        // Grand cyber command fortress: twin wings + central 4-HP reactor tower + switches.
        g.rect(1, 3, 8, 22, BRICK_NORMAL, 1, 0);
        g.rect(19, 3, 26, 22, BRICK_NORMAL, 1, 0);
        g.rect(2, 18, 7, 21, BRICK_ARMOR, 3, 2);
        g.rect(20, 18, 25, 21, BRICK_ARMOR, 3, 2);

        // Central armored reactor tower with locked top cap unlocked by side switches.
        g.rect(10, 1, 17, 14, BRICK_ARMOR, 4, 3);
        g.rect(12, 3, 15, 12, BRICK_NORMAL, 1, 1);
        g.hline(10, 17, 15, BRICK_LOCKED_STEEL, 0, 3);
        g.setSym(8, 21, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 50: Boss - Aegis Gatekeeper
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Aegis Gatekeeper',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Core Breach',
      baseBallSpeed: 308,
      parTimeSec: 96,
      starSwarmTarget: 115,
      features: {
        shutters: [
          {
            id: 's5b-s1',
            x: 92,
            y: 236,
            width: 72,
            height: 12,
            slideAxis: 'x',
            slideRange: 44,
            periodSec: 3.4,
            phase: 0,
          },
          {
            id: 's5b-s2',
            x: 196,
            y: 236,
            width: 72,
            height: 12,
            slideAxis: 'x',
            slideRange: 44,
            periodSec: 3.4,
            phase: Math.PI,
          },
        ],
        boss: {
          archetype: 'aegis-gatekeeper',
          name: 'Aegis Gatekeeper',
          x: 180,
          y: 118,
          radius: 27,
          maxHp: 120,
          shieldCount: 6,
          orbitRadius: 46,
          attackIntervalSec: 3.2,
        },
      },
      build: (g) => {
        // Armored twin blast-door bunkers flanking the Aegis Gatekeeper.
        g.rect(1, 2, 5, 16, BRICK_ARMOR, 3, 2);
        g.rect(22, 2, 26, 16, BRICK_ARMOR, 3, 2);
        g.rect(2, 4, 4, 14, BRICK_CORE_SHIELD, 3, 3);
        g.rect(23, 4, 25, 14, BRICK_CORE_SHIELD, 3, 3);

        // Upper ceiling shield & lower firing bays.
        g.rect(7, 1, 20, 2, BRICK_CORE_SHIELD, 3, 2);
        g.rect(1, 22, 7, 24, BRICK_NORMAL, 1, 0);
        g.rect(20, 22, 26, 24, BRICK_NORMAL, 1, 0);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 6 (index 5): Portal Lab (Duplicating Portals + Magnetic Flux Lanes)
// ============================================================================

function buildSegment6Specs(): LevelSpec[] {
  const seg = 5;
  return [
    // Level 51: Wormhole 101
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Wormhole 101',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'First Warp',
      baseBallSpeed: 276,
      parTimeSec: 62,
      starSwarmTarget: 95,
      features: {
        portals: [
          {
            id: 's6l1-p1',
            ax: 180,
            ay: 318,
            bx: 180,
            by: 134,
            radius: 13,
            duplicate: true,
            colorSlot: 0,
          },
        ],
      },
      build: (g) => {
        // Sealed upper steel laboratory tank entered directly via the duplicating wormhole!
        g.frame(1, 1, 26, 20, BRICK_STEEL, 0, 2);
        g.rect(2, 2, 25, 19, BRICK_NORMAL, 1, radialColor(13.5, 10.5));
        g.rect(4, 3, 23, 5, BRICK_ARMOR, 2, 2);
        // Open chamber pocket inside for Portal B.
        g.clearRect(11, 8, 16, 12);
        // Welcoming lower brick fins flanking Portal A.
        g.rect(2, 22, 9, 24, BRICK_NORMAL, 1, 1);
        g.rect(18, 22, 25, 24, BRICK_NORMAL, 1, 1);
      },
    },
    // Level 52: Twin Pods
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Twin Pods',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Paired Cells',
      baseBallSpeed: 280,
      parTimeSec: 66,
      starSwarmTarget: 105,
      features: {
        portals: [
          {
            id: 's6l2-p1',
            ax: 78,
            ay: 320,
            bx: 270,
            by: 128,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6l2-p2',
            ax: 282,
            ay: 320,
            bx: 90,
            by: 128,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
      },
      build: (g) => {
        // Two sealed steel laboratory pods (left & right), cross-fed by lower entry portals.
        g.frame(1, 2, 11, 19, BRICK_STEEL, 0, 2);
        g.frame(16, 2, 26, 19, BRICK_STEEL, 0, 2);
        g.rect(2, 3, 10, 18, BRICK_NORMAL, 1, 0);
        g.rect(17, 3, 25, 18, BRICK_NORMAL, 1, 1);
        g.clearRect(4, 8, 8, 11);
        g.clearRect(19, 8, 23, 11);

        // Open central experiment column.
        g.rect(12, 2, 15, 22, BRICK_NORMAL, 1, 2);
        g.rect(13, 8, 14, 15, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 53: Ion Drift
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Ion Drift',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Flux Stream',
      baseBallSpeed: 284,
      parTimeSec: 68,
      starSwarmTarget: 100,
      features: {
        fluxLanes: [
          { id: 's6l3-f1', x: 30, y: 120, width: 32, height: 180, forceX: 65, forceY: -120 },
          { id: 's6l3-f2', x: 298, y: 120, width: 32, height: 180, forceX: -65, forceY: -120 },
        ],
        portals: [
          {
            id: 's6l3-p1',
            ax: 180,
            ay: 264,
            bx: 180,
            by: 82,
            radius: 13,
            duplicate: true,
            colorSlot: 0,
          },
        ],
      },
      build: (g) => {
        // Compact horseshoe laboratory arch steered by twin side ion updraft lanes.
        g.rect(6, 3, 21, 17, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 3));
        g.clearRect(10, 8, 17, 17);
        g.rect(10, 10, 17, 12, BRICK_ARMOR, 3, 2);
        g.clearRect(12, 4, 15, 7);
      },
    },
    // Level 54: Figure Eight
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Figure Eight',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Phase Loop',
      baseBallSpeed: 288,
      parTimeSec: 70,
      starSwarmTarget: 110,
      features: {
        portals: [
          {
            id: 's6l4-p1',
            ax: 180,
            ay: 222,
            bx: 180,
            by: 101,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
        ],
        fluxLanes: [
          { id: 's6l4-f1', x: 96, y: 146, width: 56, height: 28, forceX: 110, forceY: -40 },
          { id: 's6l4-f2', x: 208, y: 146, width: 56, height: 28, forceX: -110, forceY: -40 },
        ],
      },
      build: (g) => {
        // Two stacked orbital rings forming a bold Figure 8 linked by a duplicating portal.
        g.ring(13.5, 7, 2.8, 6.2, BRICK_NORMAL, 1, 0);
        g.ring(13.5, 18, 2.8, 6.2, BRICK_NORMAL, 1, 1);
        g.ring(13.5, 7, 5.2, 6.2, BRICK_ARMOR, 2, 2);
        g.ring(13.5, 18, 5.2, 6.2, BRICK_ARMOR, 2, 2);
        // Side capacitor blocks.
        g.rect(1, 5, 4, 19, BRICK_NORMAL, 1, 3);
        g.rect(23, 5, 26, 19, BRICK_NORMAL, 1, 3);
      },
    },
    // Level 55: Backdoor Vault
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Backdoor Vault',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Rear Entry',
      baseBallSpeed: 292,
      parTimeSec: 74,
      starSwarmTarget: 115,
      features: {
        portals: [
          {
            id: 's6l5-p1',
            ax: 54,
            ay: 292,
            bx: 180,
            by: 78,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6l5-p2',
            ax: 306,
            ay: 292,
            bx: 180,
            by: 146,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
        fluxLanes: [
          { id: 's6l5-f1', x: 100, y: 312, width: 160, height: 28, forceX: 0, forceY: -110 },
        ],
      },
      build: (g) => {
        // Thick 3-HP armored front wall protecting a rich 1-HP core easily raided via portals.
        g.rect(2, 2, 25, 18, BRICK_NORMAL, 1, checkerColor);
        g.rect(2, 19, 25, 21, BRICK_ARMOR, 3, 2);
        g.clearRect(12, 3, 15, 6);
        g.clearRect(12, 10, 15, 12);
      },
    },
    // Level 56: Cross-Warp Lab
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Cross-Warp Lab',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Cross Link',
      baseBallSpeed: 296,
      parTimeSec: 76,
      starSwarmTarget: 125,
      features: {
        portals: [
          {
            id: 's6l6-p1',
            ax: 90,
            ay: 244,
            bx: 270,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6l6-p2',
            ax: 270,
            ay: 244,
            bx: 90,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
      },
      build: (g) => {
        // Four quadrant labs divided by a steel cross; lower portals cross-warp to upper quadrants!
        g.frame(0, 0, 27, 24, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, (c, r) => ((c < 14 ? 0 : 1) + (r < 12 ? 0 : 2)) as ColorSlot);
        g.vline(13, 1, 23, BRICK_STEEL, 0, 2);
        g.vline(14, 1, 23, BRICK_STEEL, 0, 2);
        g.hline(1, 26, 12, BRICK_STEEL, 0, 2);

        // Wide 4-cell open doorways into bottom-left and bottom-right labs.
        g.clearRect(4, 24, 9, 24);
        g.clearRect(18, 24, 23, 24);

        // Open warp pads in all 4 quadrant interiors.
        g.clearRect(5, 5, 8, 8);
        g.clearRect(19, 5, 22, 8);
        g.clearRect(5, 18, 8, 22);
        g.clearRect(19, 18, 22, 22);
      },
    },
    // Level 57: Magnetic Sluice
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Magnetic Sluice',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Magnet Pull',
      baseBallSpeed: 300,
      parTimeSec: 74,
      starSwarmTarget: 115,
      features: {
        fluxLanes: [
          { id: 's6l7-f1', x: 28, y: 100, width: 34, height: 220, forceX: 40, forceY: -150 },
          { id: 's6l7-f2', x: 298, y: 100, width: 34, height: 220, forceX: -40, forceY: -150 },
          { id: 's6l7-f3', x: 100, y: 52, width: 160, height: 28, forceX: 140, forceY: 20 },
        ],
        portals: [
          {
            id: 's6l7-p1',
            ax: 90,
            ay: 314,
            bx: 270,
            by: 82,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
        ],
      },
      build: (g) => {
        // Sleek terraced pyramid lab shaped around strong side magnetic updrafts.
        for (let r = 5; r <= 22; r++) {
          const margin = Math.max(4, Math.floor(11 - (r - 5) * 0.45));
          g.rect(margin, r, 27 - margin, r, BRICK_NORMAL, 1, (c, row) => bandColor(row + c, 3));
        }
        g.rect(10, 10, 17, 13, BRICK_ARMOR, 3, 2);
        g.rect(8, 19, 19, 20, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 58: Quantum Honeycomb
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Quantum Honeycomb',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Hex Lattice',
      baseBallSpeed: 304,
      parTimeSec: 78,
      starSwarmTarget: 125,
      features: {
        portals: [
          {
            id: 's6l8-p1',
            ax: 114,
            ay: 296,
            bx: 114,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6l8-p2',
            ax: 246,
            ay: 296,
            bx: 246,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
        fluxLanes: [
          { id: 's6l8-f1', x: 162, y: 110, width: 36, height: 190, forceX: 0, forceY: -135 },
        ],
      },
      build: (g) => {
        // Honeycomb hexagonal cluster grid with recessed warp pockets.
        for (let r = 1; r <= 23; r++) {
          for (let c = 1; c <= 26; c++) {
            const hx = (c + (Math.floor(r / 3) % 2) * 3) % 6;
            const hy = r % 4;
            if (hx === 0 || hy === 0) {
              g.set(c, r, BRICK_ARMOR, 2, 2);
            } else if (hx === 3 && hy === 2) {
              g.clear(c, r);
            } else {
              g.set(c, r, BRICK_NORMAL, 1, ((c + r) % 2) as ColorSlot);
            }
          }
        }
      },
    },
    // Level 59: Event Horizon
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Event Horizon',
      twistTag: 'PORTAL LOOP',
      twistKind: 'portal_loop',
      moodLabel: 'Warp Surge',
      baseBallSpeed: 308,
      parTimeSec: 82,
      starSwarmTarget: 140,
      features: {
        portals: [
          {
            id: 's6l9-p1',
            ax: 66,
            ay: 314,
            bx: 180,
            by: 132,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6l9-p2',
            ax: 294,
            ay: 314,
            bx: 180,
            by: 66,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
        fluxLanes: [
          { id: 's6l9-f1', x: 30, y: 110, width: 30, height: 170, forceX: 70, forceY: -120 },
          { id: 's6l9-f2', x: 300, y: 110, width: 30, height: 170, forceX: -70, forceY: -120 },
        ],
      },
      build: (g) => {
        // Massive concentric lab monolith with inner steel containment ring bypassed by portals.
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, radialColor(13.5, 11.5));
        g.frame(8, 6, 19, 15, BRICK_STEEL, 0, 2);
        g.rect(9, 7, 18, 14, BRICK_ARMOR, 2, 3);
        g.clearRect(12, 8, 15, 12);
        // Open top portal pad.
        g.clearRect(12, 2, 15, 5);
      },
    },
    // Level 60: Boss - Chrono Singularity
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Chrono Singularity',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Time Rift',
      baseBallSpeed: 312,
      parTimeSec: 98,
      starSwarmTarget: 125,
      features: {
        portals: [
          {
            id: 's6b-p1',
            ax: 78,
            ay: 320,
            bx: 78,
            by: 78,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's6b-p2',
            ax: 282,
            ay: 320,
            bx: 282,
            by: 78,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
        fluxLanes: [
          { id: 's6b-f1', x: 132, y: 284, width: 96, height: 28, forceX: 0, forceY: -120 },
        ],
        boss: {
          archetype: 'chrono-singularity',
          name: 'Chrono Singularity',
          x: 180,
          y: 118,
          radius: 25,
          maxHp: 135,
          shieldCount: 6,
          orbitRadius: 44,
          attackIntervalSec: 3.1,
          portalAnchors: [
            { x: 180, y: 118 },
            { x: 102, y: 162 },
            { x: 258, y: 162 },
          ],
        },
      },
      build: (g) => {
        // Clean chamber around all 3 teleport anchors, framed by core shield arcs & lab banks.
        g.rect(1, 1, 26, 2, BRICK_CORE_SHIELD, 3, 2);
        g.rect(1, 10, 3, 23, BRICK_NORMAL, 1, 0);
        g.rect(24, 10, 26, 23, BRICK_NORMAL, 1, 0);
        g.rect(10, 20, 17, 22, BRICK_CORE_SHIELD, 3, 3);
        g.rect(4, 21, 9, 23, BRICK_ARMOR, 2, 1);
        g.rect(18, 21, 23, 23, BRICK_ARMOR, 2, 1);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 7 (index 6): Gravity Foundry (Gravity Vortexes + Marching Walls)
// ============================================================================

function buildSegment7Specs(): LevelSpec[] {
  const seg = 6;
  return [
    // Level 61: Orbit Well
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Orbit Well',
      twistTag: 'VORTEX CORE',
      twistKind: 'vortex_core',
      moodLabel: 'First Pull',
      baseBallSpeed: 280,
      parTimeSec: 66,
      starSwarmTarget: 95,
      features: {
        vortexes: [
          { id: 's7l1-v1', x: 180, y: 196, radius: 58, pullStrength: 130, swirlStrength: 95 },
        ],
      },
      build: (g) => {
        // Crisp concentric orbital rings around a central gravity well.
        g.ring(13.5, 15.5, 3.8, 5.2, BRICK_NORMAL, 1, 0);
        g.ring(13.5, 15.5, 7.2, 9.0, BRICK_ARMOR, 2, 2);
        // Carve 4 clean cardinal orbital channels.
        g.clearRect(12, 1, 15, 25);
        g.clearRect(1, 14, 26, 16);
        // Top crown arc.
        g.rect(7, 2, 20, 3, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 62: Marching Phalanx (Marching Wall - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Marching Phalanx',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Slow March',
      baseBallSpeed: 284,
      parTimeSec: 64,
      starSwarmTarget: 100,
      features: {
        descendStepSec: 16,
      },
      build: (g) => {
        // Crisp marching phalanx rows (rows 1..15) with armored vanguard shields.
        g.rect(2, 1, 25, 13, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 3));
        g.rect(2, 14, 25, 15, BRICK_ARMOR, 2, 2);
        // Carve tactical breach notches along the vanguard.
        g.clearRect(7, 14, 8, 15);
        g.clearRect(19, 14, 20, 15);
        // Embedded TNT charges in the upper ranks.
        g.rect(7, 6, 8, 7, BRICK_TNT, 1, 3);
        g.rect(19, 6, 20, 7, BRICK_TNT, 1, 3);
      },
    },
    // Level 63: Binary Stars
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Binary Stars',
      twistTag: 'VORTEX CORE',
      twistKind: 'vortex_core',
      moodLabel: 'Twin Orbit',
      baseBallSpeed: 288,
      parTimeSec: 70,
      starSwarmTarget: 110,
      features: {
        vortexes: [
          { id: 's7l3-v1', x: 114, y: 184, radius: 52, pullStrength: 120, swirlStrength: 110 },
          { id: 's7l3-v2', x: 246, y: 184, radius: 52, pullStrength: 120, swirlStrength: -110 },
        ],
      },
      build: (g) => {
        // Dual counter-spinning orbital nebulae around binary gravity wells.
        g.ring(8, 14.5, 3.0, 7.2, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 2));
        g.ring(19, 14.5, 3.0, 7.2, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 2));
        g.rect(2, 1, 25, 5, BRICK_ARMOR, 2, 2);
        g.rect(12, 7, 15, 21, BRICK_NORMAL, 1, 3);
      },
    },
    // Level 64: Iron Tide (Marching Wall + Vortex - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Iron Tide',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Wave Front',
      baseBallSpeed: 292,
      parTimeSec: 68,
      starSwarmTarget: 110,
      features: {
        descendStepSec: 15,
        vortexes: [
          { id: 's7l4-v1', x: 180, y: 292, radius: 52, pullStrength: 115, swirlStrength: 85 },
        ],
      },
      build: (g) => {
        // Marching chevron wave fronts (rows 1..16) above a curving lower gravity well.
        for (let r = 1; r <= 16; r++) {
          for (let c = 1; c <= 26; c++) {
            const wave = Math.round(Math.sin(c * 0.48) * 2.2);
            if (r + wave >= 1 && r + wave <= 15) {
              const front = r + wave >= 14;
              g.set(c, r, front ? BRICK_ARMOR : BRICK_NORMAL, front ? 2 : 1, front ? 2 : bandColor(r, 3));
            }
          }
        }
        g.rect(13, 5, 14, 6, BRICK_TNT, 1, 3);
      },
    },
    // Level 65: Gravity Spiral
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Gravity Spiral',
      twistTag: 'VORTEX CORE',
      twistKind: 'vortex_core',
      moodLabel: 'Swirl Ring',
      baseBallSpeed: 296,
      parTimeSec: 74,
      starSwarmTarget: 120,
      features: {
        vortexes: [
          { id: 's7l5-v1', x: 180, y: 178, radius: 66, pullStrength: 145, swirlStrength: 125 },
        ],
      },
      build: (g) => {
        // Galaxy spiral arms rotating around a deep central vortex with radial steel ribs.
        for (let r = 1; r <= 24; r++) {
          for (let c = 1; c <= 26; c++) {
            const dx = c - 13.5;
            const dy = r - 13.5;
            const dist = Math.hypot(dx, dy);
            if (dist < 2.8 || dist > 12.2) continue;
            const angle = Math.atan2(dy, dx);
            const arm = Math.sin(angle * 3 - dist * 0.55);
            if (arm > -0.25) {
              const heavy = arm > 0.72;
              g.set(c, r, heavy ? BRICK_ARMOR : BRICK_NORMAL, heavy ? 3 : 1, heavy ? 2 : bandColor(Math.floor(dist), 2));
            }
          }
        }
        // Short radial steel baffles on outer corners.
        g.hline(1, 5, 13, BRICK_STEEL, 0, 2);
        g.hline(22, 26, 13, BRICK_STEEL, 0, 2);
      },
    },
    // Level 66: Crusher Columns (Marching Wall - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Crusher Columns',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Heavy Drop',
      baseBallSpeed: 300,
      parTimeSec: 70,
      starSwarmTarget: 115,
      features: {
        descendStepSec: 14,
      },
      build: (g) => {
        // 5 heavy descending pillars laced with TNT fracture joints halfway up each column.
        for (let i = 0; i < 5; i++) {
          const sc = 2 + i * 5;
          g.rect(sc, 1, sc + 3, 16, BRICK_NORMAL, 1, (_c, r) => bandColor(r + i, 3));
          g.rect(sc, 15, sc + 3, 16, BRICK_ARMOR, 3, 2);
          g.rect(sc + 1, 8, sc + 2, 9, BRICK_TNT, 1, 3);
          g.rect(sc, 1, sc + 3, 2, BRICK_ARMOR, 2, 1);
        }
      },
    },
    // Level 67: Slingshot Wells
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Slingshot Wells',
      twistTag: 'VORTEX CORE',
      twistKind: 'vortex_core',
      moodLabel: 'Orbital Arc',
      baseBallSpeed: 304,
      parTimeSec: 76,
      starSwarmTarget: 130,
      features: {
        vortexes: [
          { id: 's7l7-v1', x: 112, y: 274, radius: 52, pullStrength: 135, swirlStrength: 120 },
          { id: 's7l7-v2', x: 248, y: 214, radius: 52, pullStrength: 135, swirlStrength: -120 },
        ],
      },
      build: (g) => {
        // Fortified steel-trimmed upper foundry dome packed with dense bricks above twin wells.
        g.rect(1, 1, 26, 17, BRICK_NORMAL, 1, (c, r) => ((c + r) % 3 === 0 ? 1 : 0));
        g.rect(1, 15, 10, 17, BRICK_ARMOR, 3, 2);
        g.rect(17, 15, 26, 17, BRICK_ARMOR, 3, 2);
        g.hline(1, 8, 18, BRICK_STEEL, 0, 2);
        g.hline(19, 26, 18, BRICK_STEEL, 0, 2);
        g.rect(11, 5, 16, 8, BRICK_ARMOR, 3, 3);
      },
    },
    // Level 68: Meteor Wall (Marching Wall + Dual Vortex - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Meteor Wall',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Falling Mass',
      baseBallSpeed: 308,
      parTimeSec: 72,
      starSwarmTarget: 125,
      features: {
        descendStepSec: 13,
        vortexes: [
          { id: 's7l8-v1', x: 96, y: 288, radius: 48, pullStrength: 125, swirlStrength: 105 },
          { id: 's7l8-v2', x: 264, y: 288, radius: 48, pullStrength: 125, swirlStrength: -105 },
        ],
      },
      build: (g) => {
        // Descending asteroid-cluster formation: 3-HP armored boulders + soft 1-HP meteor tails.
        g.rect(1, 1, 26, 14, BRICK_NORMAL, 1, checkerColor);
        const boulders: Array<[number, number]> = [
          [5, 12],
          [13, 14],
          [22, 12],
          [9, 5],
          [18, 5],
        ];
        for (const [cx, cy] of boulders) {
          g.disc(cx, cy, 2.6, BRICK_ARMOR, 3, 2);
          g.set(cx, cy, BRICK_TNT, 1, 3);
        }
      },
    },
    // Level 69: Singularity Press (High-Density Marching Wall - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Singularity Press',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Max Gravity',
      baseBallSpeed: 312,
      parTimeSec: 78,
      starSwarmTarget: 145,
      features: {
        descendStepSec: 13,
        vortexes: [
          { id: 's7l9-v1', x: 180, y: 274, radius: 56, pullStrength: 145, swirlStrength: 115 },
        ],
      },
      build: (g) => {
        // Dense marching foundry slab (rows 0..17, ~420+ bricks) with TNT fault lines!
        g.rect(1, 0, 26, 17, BRICK_NORMAL, 1, (_c, r) => bandColor(r, 2));
        g.hline(1, 26, 16, BRICK_ARMOR, 3, 2);
        g.hline(1, 26, 17, BRICK_ARMOR, 2, 2);
        g.clearRect(12, 16, 15, 17);
        // Vertical & horizontal TNT fault lines for chain collapses.
        g.hline(3, 24, 8, BRICK_TNT, 1, 3);
        g.vline(7, 2, 15, BRICK_GLASS, 1, 1);
        g.vline(20, 2, 15, BRICK_GLASS, 1, 1);
        g.rect(13, 12, 14, 13, BRICK_TNT, 1, 3);
      },
    },
    // Level 70: Boss - Titan Press
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'Titan Press',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Crusher Peak',
      baseBallSpeed: 318,
      parTimeSec: 100,
      starSwarmTarget: 130,
      features: {
        vortexes: [
          { id: 's7b-v1', x: 86, y: 256, radius: 50, pullStrength: 130, swirlStrength: 100 },
          { id: 's7b-v2', x: 274, y: 256, radius: 50, pullStrength: 130, swirlStrength: -100 },
        ],
        boss: {
          archetype: 'titan-press',
          name: 'Titan Press',
          x: 180,
          y: 112,
          radius: 28,
          maxHp: 155,
          shieldCount: 6,
          orbitRadius: 48,
          attackIntervalSec: 3.0,
          descendSpeed: 2.2,
        },
      },
      build: (g) => {
        // Flanking heavy press jaws with core-shield teeth and TNT stress joints.
        g.rect(1, 2, 5, 19, BRICK_ARMOR, 3, 2);
        g.rect(22, 2, 26, 19, BRICK_ARMOR, 3, 2);
        g.rect(4, 4, 6, 16, BRICK_CORE_SHIELD, 3, 3);
        g.rect(21, 4, 23, 16, BRICK_CORE_SHIELD, 3, 3);
        g.setSym(3, 10, BRICK_TNT, 1, 3);
        // Lower press anvil blocks flanking central boss lane.
        g.rect(7, 19, 10, 21, BRICK_NORMAL, 1, 0);
        g.rect(17, 19, 20, 21, BRICK_NORMAL, 1, 0);
      },
    },
  ];
}

// ============================================================================
// SEGMENT 8 (index 7): Chaos Citadel (Mega Mashup & Final Boss Siege)
// ============================================================================

function buildSegment8Specs(): LevelSpec[] {
  const seg = 7;
  return [
    // Level 71: Prism Vault (Seg 1 + Seg 2 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 0,
      title: 'Prism Vault',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Citadel Gate',
      baseBallSpeed: 288,
      parTimeSec: 74,
      starSwarmTarget: 130,
      features: {
        splitGates: [
          { id: 's8l1-g1', x: 154, y: 316, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's8l1-g2', x: 56, y: 126, width: 40, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's8l1-g3', x: 264, y: 126, width: 40, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Grand imperial steel vault with central T-corridor, key bombs, and wing split gates!
        g.frame(0, 0, 27, 24, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 2));
        g.clearRect(12, 10, 15, 24);
        g.vline(11, 11, 24, BRICK_STEEL, 0, 2);
        g.vline(16, 11, 24, BRICK_STEEL, 0, 2);
        g.hline(7, 20, 8, BRICK_STEEL, 0, 2);
        g.clearRect(8, 9, 19, 10);
        g.rect(7, 9, 7, 10, BRICK_KEY_BOMB, 1, 3);
        g.rect(20, 9, 20, 10, BRICK_KEY_BOMB, 1, 3);
        g.rect(2, 2, 25, 4, BRICK_ARMOR, 2, 2);
      },
    },
    // Level 72: Blast Pinball (Seg 3 + Seg 4 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 1,
      title: 'Blast Pinball',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Spark Table',
      baseBallSpeed: 292,
      parTimeSec: 72,
      starSwarmTarget: 130,
      features: {
        wedges: [
          { id: 's8l2-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's8l2-w2', x: 308, y: 46, size: 26, corner: 'tr' },
          { id: 's8l2-w3', x: 26, y: 334, size: 26, corner: 'bl' },
          { id: 's8l2-w4', x: 308, y: 334, size: 26, corner: 'br' },
        ],
        bumpers: [
          { id: 's8l2-b1', x: 180, y: 158, radius: 15, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's8l2-b2', x: 112, y: 236, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
          { id: 's8l2-b3', x: 248, y: 236, radius: 14, hitsToSpawnBall: 4, scoreBonus: 350 },
        ],
      },
      build: (g) => {
        // High-density blast table laced with glass skylights and crisscrossing TNT veins.
        g.rect(1, 2, 26, 23, BRICK_NORMAL, 1, checkerColor);
        g.hline(2, 25, 6, BRICK_TNT, 1, 3);
        g.hline(2, 25, 18, BRICK_TNT, 1, 3);
        g.vline(6, 3, 22, BRICK_GLASS, 1, 2);
        g.vline(21, 3, 22, BRICK_GLASS, 1, 2);
        g.rect(10, 8, 17, 10, BRICK_REGEN, 2, 1);
      },
    },
    // Level 73: Warp Fortress (Seg 5 + Seg 6 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 2,
      title: 'Warp Fortress',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Phase Siege',
      baseBallSpeed: 296,
      parTimeSec: 78,
      starSwarmTarget: 135,
      features: {
        shutters: [
          {
            id: 's8l3-s1',
            x: 146,
            y: 276,
            width: 68,
            height: 11,
            slideAxis: 'x',
            slideRange: 54,
            periodSec: 3.1,
            phase: 0,
          },
        ],
        portals: [
          {
            id: 's8l3-p1',
            ax: 56,
            ay: 318,
            bx: 114,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's8l3-p2',
            ax: 304,
            ay: 318,
            bx: 246,
            by: 96,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
        fluxLanes: [
          { id: 's8l3-f1', x: 152, y: 132, width: 56, height: 120, forceX: 0, forceY: -120 },
        ],
      },
      build: (g) => {
        // Armored fortress keep guarded by a sliding blast door and flanked by warp portals.
        g.rect(1, 1, 26, 21, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 3));
        g.rect(1, 19, 26, 21, BRICK_ARMOR, 3, 2);
        g.clearRect(11, 19, 16, 21);
        g.frame(1, 1, 26, 18, BRICK_ARMOR, 2, 2);
        g.clearRect(7, 5, 10, 8);
        g.clearRect(17, 5, 20, 8);
      },
    },
    // Level 74: Vortex Splitters (Seg 2 + Seg 7 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 3,
      title: 'Vortex Splitters',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Gravity Beam',
      baseBallSpeed: 300,
      parTimeSec: 76,
      starSwarmTarget: 145,
      features: {
        vortexes: [
          { id: 's8l4-v1', x: 180, y: 180, radius: 60, pullStrength: 140, swirlStrength: 115 },
        ],
        splitGates: [
          { id: 's8l4-g1', x: 50, y: 176, width: 44, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's8l4-g2', x: 266, y: 176, width: 44, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's8l4-g3', x: 152, y: 72, width: 56, height: 10, multiplier: 3, orientation: 'horizontal' },
        ],
      },
      build: (g) => {
        // Sweeping imperial halo brick grid wrapping a central gravity well & 3 split gates.
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, radialColor(13.5, 13.5));
        g.disc(13.5, 13.5, 4.2, BRICK_EMPTY, 0, 0);
        g.ring(13.5, 13.5, 4.5, 6.2, BRICK_ARMOR, 3, 2);
        g.rect(10, 1, 17, 3, BRICK_ARMOR, 2, 3);
      },
    },
    // Level 75: Switch Detonator (Seg 1 + Seg 3 + Seg 4 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 4,
      title: 'Switch Detonator',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Chain Lock',
      baseBallSpeed: 304,
      parTimeSec: 76,
      starSwarmTarget: 135,
      features: {
        bumpers: [
          { id: 's8l5-b1', x: 108, y: 274, radius: 14, hitsToSpawnBall: 4, scoreBonus: 400 },
          { id: 's8l5-b2', x: 252, y: 274, radius: 14, hitsToSpawnBall: 4, scoreBonus: 400 },
        ],
      },
      build: (g) => {
        // Twin powder chambers sealed by LOCKED_STEEL blast doors unlocked by bumper-flanked switches.
        g.frame(0, 1, 13, 18, BRICK_STEEL, 0, 2);
        g.frame(14, 1, 27, 18, BRICK_STEEL, 0, 2);
        g.rect(1, 2, 12, 17, BRICK_NORMAL, 1, 0);
        g.rect(15, 2, 26, 17, BRICK_NORMAL, 1, 1);
        g.hline(4, 9, 18, BRICK_LOCKED_STEEL, 0, 3);
        g.hline(18, 23, 18, BRICK_LOCKED_STEEL, 0, 3);

        // Volatile TNT & Key Bomb payloads waiting inside both locked chambers.
        g.rect(5, 6, 8, 8, BRICK_TNT, 1, 3);
        g.rect(19, 6, 22, 8, BRICK_TNT, 1, 3);
        g.rect(6, 13, 7, 14, BRICK_KEY_BOMB, 1, 3);
        g.rect(20, 13, 21, 14, BRICK_KEY_BOMB, 1, 3);

        // Exposed central detonator bar with Star Switches and glass shields.
        g.rect(11, 20, 16, 23, BRICK_GLASS, 1, 2);
        g.rect(13, 21, 14, 22, BRICK_SWITCH, 1, 3);
      },
    },
    // Level 76: Portal Pinball (Seg 4 + Seg 6 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 5,
      title: 'Portal Pinball',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Warp Tilt',
      baseBallSpeed: 308,
      parTimeSec: 78,
      starSwarmTarget: 140,
      features: {
        wedges: [
          { id: 's8l6-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's8l6-w2', x: 308, y: 46, size: 26, corner: 'tr' },
        ],
        bumpers: [
          { id: 's8l6-b1', x: 120, y: 120, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's8l6-b2', x: 240, y: 120, radius: 14, hitsToSpawnBall: 3, scoreBonus: 400 },
          { id: 's8l6-b3', x: 180, y: 168, radius: 15, hitsToSpawnBall: 3, scoreBonus: 450 },
        ],
        portals: [
          {
            id: 's8l6-p1',
            ax: 60,
            ay: 318,
            bx: 180,
            by: 82,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
          {
            id: 's8l6-p2',
            ax: 300,
            ay: 318,
            bx: 180,
            by: 230,
            radius: 12,
            duplicate: true,
            colorSlot: 1,
          },
        ],
      },
      build: (g) => {
        // Dense arcade brick fortress wrapping an upper bumper penthouse fed by gutter portals.
        g.rect(1, 1, 26, 23, BRICK_NORMAL, 1, (c, r) => bandColor(r + c, 2));
        g.clearRect(7, 4, 20, 15);
        g.rect(9, 17, 18, 22, BRICK_ARMOR, 3, 2);
        g.clearRect(12, 17, 15, 22);
      },
    },
    // Level 77: Marching Citadel (Seg 2 + Seg 3 + Seg 7 Mashup - ZERO permanent steel!)
    {
      segmentIndex: seg,
      levelInSegment: 6,
      title: 'Marching Citadel',
      twistTag: 'DESCEND WALL',
      twistKind: 'descend_wall',
      moodLabel: 'Iron March',
      baseBallSpeed: 312,
      parTimeSec: 76,
      starSwarmTarget: 150,
      features: {
        descendStepSec: 15,
        splitGates: [
          { id: 's8l7-g1', x: 64, y: 318, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
          { id: 's8l7-g2', x: 244, y: 318, width: 52, height: 10, multiplier: 2, orientation: 'horizontal' },
        ],
        vortexes: [
          { id: 's8l7-v1', x: 180, y: 274, radius: 52, pullStrength: 130, swirlStrength: 100 },
        ],
      },
      build: (g) => {
        // Massive descending imperial wall (rows 0..17, ZERO steel!) laced with TNT & Glass!
        g.rect(1, 0, 26, 17, BRICK_NORMAL, 1, checkerColor);
        g.hline(1, 26, 16, BRICK_ARMOR, 3, 2);
        g.hline(1, 26, 17, BRICK_REGEN, 2, 1);
        g.clearRect(12, 16, 15, 17);
        // Glass breach shafts up to TNT magazines.
        g.rect(6, 4, 7, 15, BRICK_GLASS, 1, 2);
        g.rect(20, 4, 21, 15, BRICK_GLASS, 1, 2);
        g.rect(6, 6, 7, 7, BRICK_TNT, 1, 3);
        g.rect(20, 6, 21, 7, BRICK_TNT, 1, 3);
        g.rect(13, 10, 14, 11, BRICK_TNT, 1, 3);
      },
    },
    // Level 78: Imperial Labyrinth (Seg 1 + Seg 5 + Seg 6 Mashup)
    {
      segmentIndex: seg,
      levelInSegment: 7,
      title: 'Imperial Labyrinth',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Crown Maze',
      baseBallSpeed: 316,
      parTimeSec: 84,
      starSwarmTarget: 155,
      features: {
        shutters: [
          {
            id: 's8l8-s1',
            x: 84,
            y: 300,
            width: 54,
            height: 11,
            slideAxis: 'x',
            slideRange: 34,
            periodSec: 3.0,
            phase: 0,
          },
          {
            id: 's8l8-s2',
            x: 222,
            y: 300,
            width: 54,
            height: 11,
            slideAxis: 'x',
            slideRange: 34,
            periodSec: 3.0,
            phase: Math.PI,
          },
        ],
        portals: [
          {
            id: 's8l8-p1',
            ax: 180,
            ay: 318,
            bx: 180,
            by: 112,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
        ],
      },
      build: (g) => {
        // Grand symmetrical citadel maze (~500 bricks) with steel corridors, shutters, and core warp.
        g.frame(0, 0, 27, 23, BRICK_STEEL, 0, 2);
        g.rect(1, 1, 26, 22, BRICK_NORMAL, 1, (c, r) => diagColor(c, r, 3));
        // Twin entry lanes below shutters.
        g.clearRect(4, 23, 8, 23);
        g.clearRect(19, 23, 23, 23);
        // Inner sanctum steel frame bypassed directly by Portal B.
        g.frame(9, 4, 18, 12, BRICK_STEEL, 0, 2);
        g.rect(10, 5, 17, 11, BRICK_ARMOR, 2, 3);
        g.clearRect(12, 6, 15, 10);
        // Key bombs on outer flank corridors.
        g.rect(9, 10, 9, 11, BRICK_KEY_BOMB, 1, 3);
        g.rect(18, 10, 18, 11, BRICK_KEY_BOMB, 1, 3);
        g.rect(13, 17, 14, 18, BRICK_TNT, 1, 3);
      },
    },
    // Level 79: Grand Overdrive (Maximum-Density Pre-Finale Climax)
    {
      segmentIndex: seg,
      levelInSegment: 8,
      title: 'Grand Overdrive',
      twistTag: 'CHAOS MASHUP',
      twistKind: 'chaos_mashup',
      moodLabel: 'Full Storm',
      baseBallSpeed: 320,
      parTimeSec: 88,
      starSwarmTarget: 175,
      features: {
        wedges: [
          { id: 's8l9-w1', x: 26, y: 46, size: 24, corner: 'tl' },
          { id: 's8l9-w2', x: 310, y: 46, size: 24, corner: 'tr' },
        ],
        splitGates: [
          { id: 's8l9-g1', x: 152, y: 318, width: 56, height: 10, multiplier: 3, orientation: 'horizontal' },
        ],
        bumpers: [
          { id: 's8l9-b1', x: 96, y: 204, radius: 14, hitsToSpawnBall: 3, scoreBonus: 450 },
          { id: 's8l9-b2', x: 264, y: 204, radius: 14, hitsToSpawnBall: 3, scoreBonus: 450 },
        ],
        portals: [
          {
            id: 's8l9-p1',
            ax: 60,
            ay: 322,
            bx: 180,
            by: 112,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
        ],
      },
      build: (g) => {
        // Maximum-density imperial overdrive monolith (~550+ bricks!) combining TNT, Glass, Keys, Armor.
        g.rect(1, 1, 26, 24, BRICK_NORMAL, 1, (c, r) => ((Math.floor(c / 2) + r) % 2 === 0 ? 0 : 1));
        // Glass cross-lanes feeding into embedded TNT & Key Bomb cores.
        g.hline(2, 25, 11, BRICK_GLASS, 1, 2);
        g.vline(13, 2, 23, BRICK_GLASS, 1, 2);
        g.vline(14, 2, 23, BRICK_GLASS, 1, 2);
        g.rect(5, 5, 6, 6, BRICK_TNT, 1, 3);
        g.rect(21, 5, 22, 6, BRICK_TNT, 1, 3);
        g.rect(5, 18, 6, 19, BRICK_KEY_BOMB, 1, 3);
        g.rect(21, 18, 22, 19, BRICK_KEY_BOMB, 1, 3);
        // Imperial armor chevron along the top.
        g.rect(6, 1, 21, 3, BRICK_ARMOR, 3, 2);
        g.clearRect(12, 7, 15, 10);
      },
    },
    // Level 80: Final Boss - The Omni-Core
    {
      segmentIndex: seg,
      levelInSegment: 9,
      title: 'The Omni-Core',
      twistTag: 'BOSS CORE',
      twistKind: 'boss_core',
      moodLabel: 'Final Crown',
      baseBallSpeed: 326,
      parTimeSec: 115,
      starSwarmTarget: 160,
      features: {
        wedges: [
          { id: 's8b-w1', x: 26, y: 46, size: 26, corner: 'tl' },
          { id: 's8b-w2', x: 308, y: 46, size: 26, corner: 'tr' },
        ],
        splitGates: [
          { id: 's8b-g1', x: 152, y: 324, width: 56, height: 10, multiplier: 3, orientation: 'horizontal' },
        ],
        bumpers: [
          { id: 's8b-b1', x: 84, y: 266, radius: 14, hitsToSpawnBall: 3, scoreBonus: 500 },
          { id: 's8b-b2', x: 276, y: 266, radius: 14, hitsToSpawnBall: 3, scoreBonus: 500 },
        ],
        portals: [
          {
            id: 's8b-p1',
            ax: 56,
            ay: 322,
            bx: 304,
            by: 322,
            radius: 12,
            duplicate: true,
            colorSlot: 0,
          },
        ],
        fluxLanes: [
          { id: 's8b-f1', x: 28, y: 124, width: 28, height: 112, forceX: 40, forceY: -110 },
          { id: 's8b-f2', x: 304, y: 124, width: 28, height: 112, forceX: -40, forceY: -110 },
        ],
        boss: {
          archetype: 'omni-core',
          name: 'The Omni-Core',
          x: 180,
          y: 120,
          radius: 30,
          maxHp: 210,
          shieldCount: 8,
          orbitRadius: 50,
          attackIntervalSec: 2.7,
          portalAnchors: [
            { x: 180, y: 120 },
            { x: 108, y: 148 },
            { x: 252, y: 148 },
          ],
        },
      },
      build: (g) => {
        // Grand coronation citadel bastions framing the 3-phase Omni-Core!
        g.rect(5, 1, 22, 2, BRICK_CORE_SHIELD, 4, 3);
        g.rect(1, 8, 4, 21, BRICK_NORMAL, 1, 0);
        g.rect(23, 8, 26, 21, BRICK_NORMAL, 1, 0);
        g.rect(3, 10, 5, 19, BRICK_CORE_SHIELD, 3, 2);
        g.rect(22, 10, 24, 19, BRICK_CORE_SHIELD, 3, 2);

        // Twin lower imperial shield spurs with TNT & Armor crowns.
        g.rect(7, 20, 11, 23, BRICK_ARMOR, 3, 2);
        g.rect(16, 20, 20, 23, BRICK_ARMOR, 3, 2);
        g.setSym(1, 14, BRICK_TNT, 1, 3);
        g.setSym(1, 19, BRICK_TNT, 1, 3);
        g.rect(12, 21, 15, 22, BRICK_GLASS, 1, 1);
      },
    },
  ];
}

// ============================================================================
// Compiled 80-Level Campaign Table & Lookup Helpers
// ============================================================================

const ALL_SPECS: readonly LevelSpec[] = [
  ...buildSegment1Specs(),
  ...buildSegment2Specs(),
  ...buildSegment3Specs(),
  ...buildSegment4Specs(),
  ...buildSegment5Specs(),
  ...buildSegment6Specs(),
  ...buildSegment7Specs(),
  ...buildSegment8Specs(),
];

export const BRICK_BLITZ_LEVELS: readonly LevelBlueprint[] = ALL_SPECS.map(compileLevel);

export function getLevelBlueprint(levelId: number): LevelBlueprint {
  const clamped = Math.max(1, Math.min(BRICK_BLITZ_LEVELS.length, Math.floor(levelId)));
  return BRICK_BLITZ_LEVELS[clamped - 1];
}

export function getLevelBySegment(segmentIndex: number, levelInSegment: number): LevelBlueprint {
  const seg = Math.max(0, Math.min(TOTAL_SEGMENTS - 1, Math.floor(segmentIndex)));
  const lvl = Math.max(0, Math.min(LEVELS_PER_SEGMENT - 1, Math.floor(levelInSegment)));
  return BRICK_BLITZ_LEVELS[seg * LEVELS_PER_SEGMENT + lvl];
}

export function getSegmentLevels(segmentIndex: number): readonly LevelBlueprint[] {
  const seg = Math.max(0, Math.min(TOTAL_SEGMENTS - 1, Math.floor(segmentIndex)));
  const start = seg * LEVELS_PER_SEGMENT;
  return BRICK_BLITZ_LEVELS.slice(start, start + LEVELS_PER_SEGMENT);
}
