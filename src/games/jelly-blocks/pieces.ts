import type {
  CellCoord,
  JellyBlocksMode,
  JellyColorId,
  JellyPalette,
  MoodBackdrop,
  ShapeTemplate,
  SpeedPreset,
  TimerPreset,
} from './types';

export const FALLING_COLS = 8;
export const FALLING_ROWS = 12;

export const PLACEMENT_COLS = 8;
export const PLACEMENT_ROWS = 8;

export const LINES_PER_SPEED_LEVEL = 4;
export const AUTO_HINT_IDLE_SECONDS = 5.0;
export const FEVER_DURATION_SECONDS = 10.0;
export const SNOW_SLOW_DURATION_SECONDS = 9.0;

export const STAR_THRESHOLDS: Record<JellyBlocksMode, readonly [number, number, number]> = {
  falling: [250, 700, 1400],
  placement: [250, 650, 1250],
};

export function computeStarsForScore(mode: JellyBlocksMode, score: number): number {
  const [s1, s2, s3] = STAR_THRESHOLDS[mode];
  if (score >= s3) return 3;
  if (score >= s2) return 2;
  if (score >= s1) return 1;
  return 0;
}

export const SPEED_PRESET_CONFIG: Record<
  SpeedPreset,
  { baseInterval: number; minInterval: number; stepDrop: number; label: string }
> = {
  slow: { baseInterval: 1.15, minInterval: 0.4, stepDrop: 0.085, label: 'Slow' },
  medium: { baseInterval: 0.82, minInterval: 0.28, stepDrop: 0.07, label: 'Medium' },
  fast: { baseInterval: 0.56, minInterval: 0.2, stepDrop: 0.052, label: 'Fast' },
};

export const TIMER_PRESETS: readonly TimerPreset[] = [60, 120, 180];

export const JELLY_PALETTES: Record<JellyColorId, JellyPalette> = {
  strawberry: {
    id: 'strawberry',
    fill: '#FF6B8B',
    light: '#FFB3C6',
    dark: '#DF4368',
    border: '#C92A54',
    cheek: '#FFD1DC',
  },
  tangerine: {
    id: 'tangerine',
    fill: '#FF9F43',
    light: '#FFD09E',
    dark: '#E17A1D',
    border: '#C8620B',
    cheek: '#FF8FA3',
  },
  lemon: {
    id: 'lemon',
    fill: '#FFD93D',
    light: '#FFF1A8',
    dark: '#E5B210',
    border: '#C69100',
    cheek: '#FF8FA3',
  },
  mint: {
    id: 'mint',
    fill: '#4ED986',
    light: '#A8F5C5',
    dark: '#2BB362',
    border: '#1D8F4B',
    cheek: '#FF99B0',
  },
  sky: {
    id: 'sky',
    fill: '#4FC3F7',
    light: '#B0E7FF',
    dark: '#229AD6',
    border: '#1477AE',
    cheek: '#FF99B0',
  },
  grape: {
    id: 'grape',
    fill: '#B388FF',
    light: '#DFCCFF',
    dark: '#8C5CE6',
    border: '#6C3AC7',
    cheek: '#FF99B8',
  },
  rainbow: {
    id: 'rainbow',
    fill: '#FF7EB6',
    light: '#FFF3B0',
    dark: '#7B61FF',
    border: '#5F3DC4',
    cheek: '#FFFFFF',
  },
};

export const FALLING_SHAPES: readonly ShapeTemplate[] = [
  // Easy kid-friendly 3-block shapes
  {
    id: 'miniL',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'mint',
    tier: 'easy',
  },
  {
    id: 'triI',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
    ],
    colorId: 'tangerine',
    tier: 'easy',
  },
  // Classic Tetrominoes
  {
    id: 'O',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'lemon',
    tier: 'classic',
  },
  {
    id: 'I',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 0, c: 3 },
    ],
    colorId: 'sky',
    tier: 'classic',
  },
  {
    id: 'T',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 1 },
    ],
    colorId: 'grape',
    tier: 'classic',
  },
  {
    id: 'L',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
    ],
    colorId: 'tangerine',
    tier: 'classic',
  },
  {
    id: 'J',
    cells: [
      { r: 0, c: 1 },
      { r: 1, c: 1 },
      { r: 2, c: 1 },
      { r: 2, c: 0 },
    ],
    colorId: 'strawberry',
    tier: 'classic',
  },
  // Tricky classic shapes (introduced sparingly later)
  {
    id: 'S',
    cells: [
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'mint',
    tier: 'tricky',
  },
  {
    id: 'Z',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
    colorId: 'strawberry',
    tier: 'tricky',
  },
];

// Placement mode shapes include both horizontal & vertical variants since tray has no rotation
export const PLACEMENT_SHAPES: readonly ShapeTemplate[] = [
  {
    id: 'p_triH',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
    ],
    colorId: 'tangerine',
    tier: 'easy',
  },
  {
    id: 'p_triV',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
    ],
    colorId: 'tangerine',
    tier: 'easy',
  },
  {
    id: 'p_miniL1',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'mint',
    tier: 'easy',
  },
  {
    id: 'p_miniL2',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
    ],
    colorId: 'mint',
    tier: 'easy',
  },
  {
    id: 'p_miniL3',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 1 },
    ],
    colorId: 'strawberry',
    tier: 'easy',
  },
  {
    id: 'p_O',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'lemon',
    tier: 'classic',
  },
  {
    id: 'p_IH',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 0, c: 3 },
    ],
    colorId: 'sky',
    tier: 'classic',
  },
  {
    id: 'p_IV',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 3, c: 0 },
    ],
    colorId: 'sky',
    tier: 'classic',
  },
  {
    id: 'p_T1',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 1 },
    ],
    colorId: 'grape',
    tier: 'classic',
  },
  {
    id: 'p_T2',
    cells: [
      { r: 0, c: 1 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
      { r: 1, c: 2 },
    ],
    colorId: 'grape',
    tier: 'classic',
  },
  {
    id: 'p_L1',
    cells: [
      { r: 0, c: 0 },
      { r: 1, c: 0 },
      { r: 2, c: 0 },
      { r: 2, c: 1 },
    ],
    colorId: 'tangerine',
    tier: 'classic',
  },
  {
    id: 'p_L2',
    cells: [
      { r: 0, c: 0 },
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 0 },
    ],
    colorId: 'strawberry',
    tier: 'classic',
  },
  {
    id: 'p_S',
    cells: [
      { r: 0, c: 1 },
      { r: 0, c: 2 },
      { r: 1, c: 0 },
      { r: 1, c: 1 },
    ],
    colorId: 'mint',
    tier: 'tricky',
  },
];

export const MOOD_BACKDROPS: readonly MoodBackdrop[] = [
  {
    id: 'morning',
    top: '#D4F5FF',
    mid: '#FFF5D6',
    bottom: '#DDF9E2',
    boardBg: 'rgba(255, 255, 255, 0.86)',
    cellEmpty: '#F1F6FA',
    boardBorder: '#79C9F2',
  },
  {
    id: 'sunset',
    top: '#FFD4B8',
    mid: '#FFE0EC',
    bottom: '#F6DBFF',
    boardBg: 'rgba(255, 252, 254, 0.88)',
    cellEmpty: '#FAF0F5',
    boardBorder: '#FF98B9',
  },
  {
    id: 'starry',
    top: '#2C3E7A',
    mid: '#4C4A9B',
    bottom: '#7E5BB8',
    boardBg: 'rgba(26, 33, 68, 0.84)',
    cellEmpty: 'rgba(255, 255, 255, 0.11)',
    boardBorder: '#9D8DFF',
  },
  {
    id: 'rainbow',
    top: '#FFE2F1',
    mid: '#FFF2B8',
    bottom: '#C9F5FF',
    boardBg: 'rgba(255, 255, 255, 0.9)',
    cellEmpty: '#F5F0FF',
    boardBorder: '#FFB703',
  },
];

export function getMoodForScore(score: number, feverActive: boolean): MoodBackdrop {
  if (feverActive || score >= 1400) return MOOD_BACKDROPS[3];
  if (score >= 850) return MOOD_BACKDROPS[2];
  if (score >= 350) return MOOD_BACKDROPS[1];
  return MOOD_BACKDROPS[0];
}

export function normalizeCells(cells: readonly CellCoord[]): CellCoord[] {
  let minR = Infinity;
  let minC = Infinity;
  for (const cell of cells) {
    if (cell.r < minR) minR = cell.r;
    if (cell.c < minC) minC = cell.c;
  }
  return cells
    .map((cell) => ({ r: cell.r - minR, c: cell.c - minC }))
    .sort((a, b) => (a.r !== b.r ? a.r - b.r : a.c - b.c));
}

export function rotateCellsCW(cells: readonly CellCoord[]): CellCoord[] {
  const maxR = Math.max(...cells.map((p) => p.r));
  const rotated = cells.map((p) => ({ r: p.c, c: maxR - p.r }));
  return normalizeCells(rotated);
}

export function getShapeBounds(cells: readonly CellCoord[]): { rows: number; cols: number } {
  let maxR = 0;
  let maxC = 0;
  for (const cell of cells) {
    if (cell.r > maxR) maxR = cell.r;
    if (cell.c > maxC) maxC = cell.c;
  }
  return { rows: maxR + 1, cols: maxC + 1 };
}

export function cellsSignature(cells: readonly CellCoord[]): string {
  return normalizeCells(cells)
    .map((p) => `${p.r},${p.c}`)
    .join('|');
}
