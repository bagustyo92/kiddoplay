import type { JellyBlocksMode } from '../../core/types';

export type { JellyBlocksMode };

export type SpeedPreset = 'slow' | 'medium' | 'fast';
export type TimerPreset = 60 | 120 | 180;

export type JellyColorId =
  | 'strawberry'
  | 'tangerine'
  | 'lemon'
  | 'mint'
  | 'sky'
  | 'grape'
  | 'rainbow';

export type SpecialBlockKind = 'none' | 'star' | 'bomb' | 'snow' | 'wildcard';

export interface CellCoord {
  r: number;
  c: number;
}

export interface JellyPalette {
  id: JellyColorId;
  fill: string;
  light: string;
  dark: string;
  border: string;
  cheek: string;
}

export interface BoardCell {
  colorId: JellyColorId;
  special: SpecialBlockKind;
  faceSeed: number;
  spawnBounce: number; // 0..1 decays to 0
  moodJump: number; // 0..1 happy jump timer
}

export interface ShapeTemplate {
  id: string;
  cells: readonly CellCoord[];
  colorId: JellyColorId;
  tier: 'easy' | 'classic' | 'tricky';
}

export interface ActiveFallingPiece {
  shapeId: string;
  cells: CellCoord[]; // normalized relative coords (min r=0, min c=0)
  row: number;
  col: number;
  colorId: JellyColorId;
  special: SpecialBlockKind;
  specialCellIdx: number; // index in cells carrying the special icon, or -1
  faceSeed: number;
}

export interface NextFallingPreview {
  shapeId: string;
  cells: CellCoord[];
  colorId: JellyColorId;
  special: SpecialBlockKind;
  specialCellIdx: number;
}

export interface TrayPiece {
  uid: number;
  shapeId: string;
  cells: CellCoord[];
  rows: number;
  cols: number;
  colorId: JellyColorId;
  special: SpecialBlockKind;
  specialCellIdx: number;
  faceSeed: number;
}

export interface FallingHint {
  mode: 'falling';
  cells: CellCoord[]; // rotated relative cells
  targetRow: number;
  targetCol: number;
  rotationsNeeded: number;
}

export interface PlacementHint {
  mode: 'placement';
  trayIndex: number;
  targetRow: number;
  targetCol: number;
  cells: CellCoord[];
}

export type ActiveHint = FallingHint | PlacementHint;

export interface FlyingPlacementAssist {
  trayIndex: number;
  piece: TrayPiece;
  targetRow: number;
  targetCol: number;
  progress: number; // 0..1
  duration: number;
}

export interface FallingAssistAnim {
  targetCells: CellCoord[];
  targetRow: number;
  targetCol: number;
  stepTimer: number;
}

export interface JellyParticle {
  x: number; // in grid cell units
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'confetti' | 'star' | 'sparkle' | 'snow';
  rotation: number;
  vRot: number;
}

export interface ClearBeam {
  kind: 'row' | 'col' | 'bomb' | 'rescue';
  index: number; // row or col index; for bomb, row*100 + col
  color: string;
  life: number;
  maxLife: number;
}

export interface FloatingBanner {
  x: number; // normalized 0..1 on board
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface JellyBlocksConfig {
  mode: JellyBlocksMode;
  speedPreset?: SpeedPreset;
  timerPreset?: TimerPreset;
  randomFn?: () => number;
}

export interface JellyBlocksEvents {
  onMove?: () => void;
  onRotate?: () => void;
  onPlace?: () => void;
  onLineClear?: (linesCleared: number, combo: number) => void;
  onFeverStart?: () => void;
  onBombPop?: () => void;
  onSnowSlow?: () => void;
  onHintShown?: (auto: boolean) => void;
  onHintAssist?: () => void;
  onAutoRescue?: () => void;
  onTimerTick?: (secondsLeft: number) => void;
  onGameOver?: (summary: JellyRunSummary) => void;
}

export interface JellyRunSummary {
  mode: JellyBlocksMode;
  score: number;
  linesCleared: number;
  starsEarned: number;
  bestCombo: number;
  speedLevel: number;
  endedBy: 'top_out' | 'time_up';
}

export interface MoodBackdrop {
  id: 'morning' | 'sunset' | 'starry' | 'rainbow';
  top: string;
  mid: string;
  bottom: string;
  boardBg: string;
  cellEmpty: string;
  boardBorder: string;
}
