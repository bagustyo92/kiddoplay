/**
 * Pixel Pals — data contracts.
 *
 * Pictures are hand-authored ASCII pixel maps:
 *  - every row string has the same length (= grid width)
 *  - '.' is an empty (transparent, non-paintable) cell
 *  - any other char is a key into `palette` (char -> hex color)
 */

export type WorldId = 1 | 2 | 3 | 4 | 5 | 6;

export type TwistId = 'classic' | 'sparkle' | 'mystery' | 'mirror' | 'layer' | 'gradient';

/** Whole-picture motion used when the finished picture "comes alive". */
export type AliveMotion =
  | 'bounce' // hop up & down
  | 'wiggle' // rotate side to side
  | 'float' // gentle up/down drift
  | 'swim' // side-to-side glide with slight tilt
  | 'launch' // shake then zoom upward and come back
  | 'pulse' // breathe / scale in & out
  | 'sway' // pendulum sway from the bottom
  | 'spin'; // slow 360 turn (planets, gifts)

export interface PictureDef {
  /** Unique id, e.g. 'farm-apple' */
  id: string;
  /** Friendly display name (only shown to parents / aria labels) */
  name: string;
  /** char -> '#RRGGBB'. Order matters: it defines palette numbering (1..N) and gradient shade order. */
  palette: Record<string, string>;
  /** Base pixel map rows (stage 1). */
  rows: readonly string[];
  /**
   * Layer Reveal only: overlay rows (same size as `rows`). Non-'.' chars are stage-2 cells that are
   * painted on top of the finished stage-1 picture (e.g. a character appearing over a background).
   */
  layer?: readonly string[];
  alive: {
    motion: AliveMotion;
    /**
     * Optional overlay frames applied on top of the final picture, cycled during the alive animation
     * (e.g. eyes closed, tail moved). '.' = keep the cell, '_' = clear the cell, other chars = palette color.
     */
    frames?: readonly (readonly string[])[];
  };
}

export interface WorldTheme {
  id: WorldId;
  title: string;
  emoji: string;
  /** Card / gallery gradient */
  gradient: string;
  accent: string;
  /** Canvas backdrop colors */
  bgTop: string;
  bgBottom: string;
}

export interface LevelDef {
  /** 1..36 */
  levelId: number;
  worldId: WorldId;
  /** 1..6 within the world (6 = boss) */
  index: number;
  pictureId: string;
  twists: readonly TwistId[];
  isBoss: boolean;
  /** Number of hidden sparkle cells when the 'sparkle' twist is active */
  sparkleCount: number;
}

export type PowerUpKind = 'bucket' | 'row' | 'bomb' | 'rainbow';

export interface PaletteEntry {
  /** 0-based index into the level palette */
  index: number;
  /** Displayed number (index + 1) */
  number: number;
  char: string;
  hex: string;
}

export type GamePhase = 'playing' | 'complete';

export interface PixelGameState {
  level: LevelDef;
  picture: PictureDef;
  cols: number;
  rows: number;
  palette: PaletteEntry[];
  /** Final composite target color index per cell (-1 = empty). Used for the finished picture. */
  finalTarget: Int16Array;
  /** Current-stage target color index per cell (-1 = empty / not part of this stage). */
  target: Int16Array;
  /** 1 = painted for the current stage target (or locked-in from stage 1). */
  painted: Uint8Array;
  /** Stage-1 color shown under unpainted stage-2 cells (layer twist). -1 when n/a. */
  underColor: Int16Array;
  /** Sparkle cell indices (hidden until painted) */
  sparkleCells: Set<number>;
  sparkleFound: Set<number>;
  stage: 1 | 2;
  hasLayer: boolean;
  mirror: boolean;
  mystery: boolean;
  mysteryRevealed: boolean;
  selectedColor: number;
  /** Remaining unpainted cells per palette index for the current stage */
  remaining: number[];
  /** Colors present in the current stage (palette indices) */
  stageColors: number[];
  // ---- scoring ----
  streak: number;
  bestStreak: number;
  cellPoints: number;
  colorClearPoints: number;
  sparklePoints: number;
  mistakes: number;
  magnifierUses: number;
  /** Total cells painted (all stages) */
  paintedCount: number;
  /** Total paintable cells across all stages */
  totalCells: number;
  /** Cells the player must actually act on (mirror halves) across all stages; used for par time */
  actionCells: number;
  // ---- power-ups ----
  comboMeter: number;
  powerUps: PowerUpKind[];
  armedPowerUp: number | null;
  // ---- timers ----
  elapsed: number;
  idleTime: number;
  magnifierTime: number;
  phase: GamePhase;
  rngState: number;
}

export type PixelEvent =
  | { type: 'paint'; cells: number[]; colorIndex: number; source: 'tap' | 'drag' | 'power' | 'mirror' }
  | { type: 'wrong'; cell: number }
  | { type: 'color_clear'; colorIndex: number }
  | { type: 'sparkle'; cell: number; found: number; total: number }
  | { type: 'combo_tier'; multiplier: number }
  | { type: 'powerup_gain'; kind: PowerUpKind }
  | { type: 'powerup_armed'; kind: PowerUpKind | null }
  | { type: 'powerup_use'; kind: PowerUpKind; cells: number[] }
  | { type: 'mystery_reveal' }
  | { type: 'stage_complete'; stage: 1 }
  | { type: 'complete' };

export interface PixelSnapshot {
  levelId: number;
  /** '0'/'1' per cell for stage-1 painted (or full painted when stage 2) */
  painted: string;
  stage: 1 | 2;
  selectedColor: number;
  streak: number;
  bestStreak: number;
  cellPoints: number;
  colorClearPoints: number;
  sparklePoints: number;
  sparkleFound: number[];
  mistakes: number;
  magnifierUses: number;
  comboMeter: number;
  powerUps: PowerUpKind[];
  elapsed: number;
  mysteryRevealed: boolean;
  rngState: number;
}

export interface PixelResult {
  cellPoints: number;
  colorClearPoints: number;
  sparklePoints: number;
  timeBonus: number;
  accuracyBonus: number;
  total: number;
  maxScore: number;
  stars: 1 | 2 | 3;
  elapsed: number;
  parTime: number;
  mistakes: number;
  bestStreak: number;
}
