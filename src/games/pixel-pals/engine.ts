import { parsePicture } from './parser';
import {
  CELL_BASE_POINTS,
  COLOR_CLEAR_BONUS,
  COMBO_METER_TARGET,
  MAX_HELD_POWERUPS,
  SPARKLE_BONUS,
  buildResult,
  comboMultiplier,
  countStageColorClears,
} from './scoring';
import type {
  LevelDef,
  PictureDef,
  PixelEvent,
  PixelGameState,
  PixelResult,
  PixelSnapshot,
  PowerUpKind,
} from './types';

export const IDLE_HINT_DELAY = 8;
export const MAGNIFIER_DURATION = 5;

/** Deterministic Mulberry32 PRNG step. */
function nextRng(state: PixelGameState): number {
  let t = (state.rngState += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function hashSeed(levelId: number): number {
  return (levelId * 2654435761 + 0x9e3779b9) >>> 0;
}

function pickPowerUp(state: PixelGameState): PowerUpKind {
  const r = nextRng(state);
  if (r < 0.35) return 'bucket';
  if (r < 0.65) return 'row';
  if (r < 0.90) return 'bomb';
  return 'rainbow';
}

function isLeftHalf(x: number, cols: number): boolean {
  return x < Math.ceil(cols / 2);
}

export function mirrorCellIndex(cell: number, cols: number): number {
  const y = Math.floor(cell / cols);
  const x = cell % cols;
  const mx = cols - 1 - x;
  return y * cols + mx;
}

function countPaintable(
  grid: Int16Array,
  cols: number,
  mirror: boolean
): { total: number; action: number } {
  let total = 0;
  let action = 0;
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] < 0) continue;
    total++;
    const x = i % cols;
    if (!mirror || isLeftHalf(x, cols)) action++;
  }
  return { total, action };
}

function computeStageCounts(target: Int16Array, painted: Uint8Array, paletteLen: number): {
  remaining: number[];
  stageColors: number[];
} {
  const remaining = new Array<number>(paletteLen).fill(0);
  const present = new Set<number>();
  for (let i = 0; i < target.length; i++) {
    const c = target[i];
    if (c < 0) continue;
    present.add(c);
    if (!painted[i]) remaining[c]++;
  }
  const stageColors = Array.from(present).sort((a, b) => a - b);
  return { remaining, stageColors };
}

/** Deterministically picks hidden sparkle cells across stage-1 paintable cells (left half if mirror). */
function pickSparkleCells(
  base: Int16Array,
  cols: number,
  mirror: boolean,
  count: number,
  levelId: number
): Set<number> {
  const result = new Set<number>();
  if (count <= 0) return result;
  const candidates: number[] = [];
  for (let i = 0; i < base.length; i++) {
    if (base[i] < 0) continue;
    const x = i % cols;
    if (mirror && !isLeftHalf(x, cols)) continue;
    candidates.push(i);
  }
  // Deterministic Fisher-Yates shuffle using a local seed
  let s = hashSeed(levelId * 97 + 13);
  const rand = () => {
    let t = (s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  const limit = Math.min(count, candidates.length);
  for (let i = 0; i < limit; i++) {
    result.add(candidates[i]);
  }
  return result;
}

export function createPixelGame(
  level: LevelDef,
  picture: PictureDef,
  snapshot?: PixelSnapshot | null
): PixelGameState {
  const parsed = parsePicture(picture);
  const size = parsed.cols * parsed.rows;
  const hasLayer = level.twists.includes('layer') && Boolean(picture.layer);
  const mirror = level.twists.includes('mirror');
  const mystery = level.twists.includes('mystery');

  const s1Counts = countPaintable(parsed.base, parsed.cols, mirror);
  const s2Counts = hasLayer ? countPaintable(parsed.overlay, parsed.cols, mirror) : { total: 0, action: 0 };

  const sparkleCells = pickSparkleCells(
    parsed.base,
    parsed.cols,
    mirror,
    level.sparkleCount,
    level.levelId
  );

  const stage: 1 | 2 = snapshot && snapshot.levelId === level.levelId && hasLayer && snapshot.stage === 2 ? 2 : 1;

  const target = new Int16Array(stage === 2 ? parsed.overlay : parsed.base);
  const underColor = new Int16Array(size).fill(-1);
  if (stage === 2) {
    for (let i = 0; i < size; i++) {
      underColor[i] = parsed.base[i];
    }
  }

  const painted = new Uint8Array(size);
  if (snapshot && snapshot.levelId === level.levelId && snapshot.painted.length === size) {
    for (let i = 0; i < size; i++) {
      if (snapshot.painted[i] === '1') {
        if (stage === 1 && target[i] >= 0) painted[i] = 1;
        else if (stage === 2) painted[i] = 1;
      }
    }
  } else if (stage === 2) {
    // Stage 2 fresh: non-overlay cells from base stay marked painted
    for (let i = 0; i < size; i++) {
      if (parsed.overlay[i] < 0 && parsed.base[i] >= 0) painted[i] = 1;
    }
  }

  const { remaining, stageColors } = computeStageCounts(target, painted, parsed.palette.length);

  // Compute paintedCount from restored state
  let paintedCount = 0;
  if (stage === 2) {
    paintedCount += s1Counts.total;
    for (let i = 0; i < size; i++) {
      if (parsed.overlay[i] >= 0 && painted[i]) paintedCount++;
    }
  } else {
    for (let i = 0; i < size; i++) {
      if (parsed.base[i] >= 0 && painted[i]) paintedCount++;
    }
  }

  const firstRemainingColor =
    stageColors.find((c) => remaining[c] > 0) ?? stageColors[0] ?? 0;

  const useSnap = Boolean(snapshot && snapshot.levelId === level.levelId);
  const selectedColor =
    useSnap &&
    snapshot &&
    stageColors.includes(snapshot.selectedColor) &&
    remaining[snapshot.selectedColor] > 0
      ? snapshot.selectedColor
      : firstRemainingColor;

  const totalCells = s1Counts.total + s2Counts.total;
  const sparkleFound = new Set<number>(
    useSnap && snapshot
      ? snapshot.sparkleFound.filter((idx) => sparkleCells.has(idx))
      : []
  );

  const state: PixelGameState = {
    level,
    picture,
    cols: parsed.cols,
    rows: parsed.rows,
    palette: parsed.palette,
    finalTarget: parsed.composite,
    target,
    painted,
    underColor,
    sparkleCells,
    sparkleFound,
    stage,
    hasLayer,
    mirror,
    mystery,
    mysteryRevealed:
      !mystery ||
      Boolean(useSnap && snapshot?.mysteryRevealed) ||
      paintedCount >= Math.ceil(totalCells * 0.5),
    selectedColor,
    remaining,
    stageColors,
    streak: useSnap && snapshot ? snapshot.streak : 0,
    bestStreak: useSnap && snapshot ? snapshot.bestStreak : 0,
    cellPoints: useSnap && snapshot ? snapshot.cellPoints : 0,
    colorClearPoints: useSnap && snapshot ? snapshot.colorClearPoints : 0,
    sparklePoints: useSnap && snapshot ? snapshot.sparklePoints : 0,
    mistakes: useSnap && snapshot ? snapshot.mistakes : 0,
    magnifierUses: useSnap && snapshot ? snapshot.magnifierUses : 0,
    paintedCount,
    totalCells,
    actionCells: s1Counts.action + s2Counts.action,
    comboMeter: useSnap && snapshot ? snapshot.comboMeter : 0,
    powerUps: useSnap && snapshot ? snapshot.powerUps.slice(0, MAX_HELD_POWERUPS) : [],
    armedPowerUp: null,
    elapsed: useSnap && snapshot ? snapshot.elapsed : 0,
    idleTime: 0,
    magnifierTime: 0,
    phase: paintedCount >= totalCells ? 'complete' : 'playing',
    rngState: useSnap && snapshot && snapshot.rngState ? snapshot.rngState : hashSeed(level.levelId),
  };

  return state;
}

export function exportSnapshot(state: PixelGameState): PixelSnapshot {
  let bits = '';
  for (let i = 0; i < state.painted.length; i++) {
    bits += state.painted[i] ? '1' : '0';
  }
  return {
    levelId: state.level.levelId,
    painted: bits,
    stage: state.stage,
    selectedColor: state.selectedColor,
    streak: state.streak,
    bestStreak: state.bestStreak,
    cellPoints: state.cellPoints,
    colorClearPoints: state.colorClearPoints,
    sparklePoints: state.sparklePoints,
    sparkleFound: Array.from(state.sparkleFound),
    mistakes: state.mistakes,
    magnifierUses: state.magnifierUses,
    comboMeter: state.comboMeter,
    powerUps: [...state.powerUps],
    elapsed: Math.round(state.elapsed * 10) / 10,
    mysteryRevealed: state.mysteryRevealed,
    rngState: state.rngState,
  };
}

export function selectColor(state: PixelGameState, colorIndex: number): boolean {
  if (state.phase !== 'playing') return false;
  if (!state.stageColors.includes(colorIndex)) return false;
  state.selectedColor = colorIndex;
  state.armedPowerUp = null;
  state.idleTime = 0;
  return true;
}

/** Returns the first color index that still has unpainted cells, or null. */
export function nextAvailableColor(state: PixelGameState): number | null {
  for (const c of state.stageColors) {
    if (state.remaining[c] > 0) return c;
  }
  return null;
}

/** Triggers the 🔍 Magnifier hint (highlights remaining cells of selected color). */
export function triggerMagnifier(state: PixelGameState): boolean {
  if (state.phase !== 'playing') return false;
  // If selected color is done, auto-switch to next available color first!
  if ((state.remaining[state.selectedColor] ?? 0) <= 0) {
    const next = nextAvailableColor(state);
    if (next !== null) state.selectedColor = next;
  }
  state.magnifierUses += 1;
  state.magnifierTime = MAGNIFIER_DURATION;
  state.idleTime = 0;
  return true;
}

export function isHintActive(state: PixelGameState, autoHintEnabled: boolean): boolean {
  if (state.phase !== 'playing') return false;
  if (state.magnifierTime > 0) return true;
  return autoHintEnabled && state.idleTime >= IDLE_HINT_DELAY;
}

export function stepGame(state: PixelGameState, dt: number): void {
  if (state.phase !== 'playing') return;
  const clamped = Math.max(0, Math.min(0.25, dt));
  state.elapsed += clamped;
  state.idleTime += clamped;
  if (state.magnifierTime > 0) {
    state.magnifierTime = Math.max(0, state.magnifierTime - clamped);
  }
}

/** Internal: paints a batch of unpainted target cells and updates scoring, sparkles, power-ups, mystery, stages. */
function applyPaintBatch(
  state: PixelGameState,
  rawCells: number[],
  source: 'tap' | 'drag' | 'power',
  events: PixelEvent[]
): number[] {
  // Deduplicate and expand mirrors
  const ordered: number[] = [];
  const mirroredExtras: number[] = [];
  const seen = new Set<number>();

  for (const cell of rawCells) {
    if (cell < 0 || cell >= state.target.length) continue;
    if (state.target[cell] < 0 || state.painted[cell]) continue;
    if (!seen.has(cell)) {
      seen.add(cell);
      ordered.push(cell);
    }
    if (state.mirror) {
      const m = mirrorCellIndex(cell, state.cols);
      if (m !== cell && state.target[m] >= 0 && !state.painted[m] && !seen.has(m)) {
        seen.add(m);
        mirroredExtras.push(m);
      }
    }
  }

  const all = [...ordered, ...mirroredExtras];
  if (all.length === 0) return [];

  state.idleTime = 0;
  const clearedColors = new Set<number>();

  for (const cell of all) {
    const colorIdx = state.target[cell];
    state.painted[cell] = 1;
    state.paintedCount += 1;
    state.remaining[colorIdx] = Math.max(0, state.remaining[colorIdx] - 1);

    const prevMult = comboMultiplier(state.streak);
    state.streak += 1;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    const newMult = comboMultiplier(state.streak);
    if (newMult > prevMult) {
      events.push({ type: 'combo_tier', multiplier: newMult });
    }
    state.cellPoints += CELL_BASE_POINTS * newMult;

    // Power-up combo meter
    if (state.comboMeter < COMBO_METER_TARGET) {
      state.comboMeter += 1;
    }
    if (state.comboMeter >= COMBO_METER_TARGET && state.powerUps.length < MAX_HELD_POWERUPS) {
      state.comboMeter -= COMBO_METER_TARGET;
      const kind = pickPowerUp(state);
      state.powerUps.push(kind);
      events.push({ type: 'powerup_gain', kind });
    }

    // Sparkle check (check both cell and its mirror source)
    if (state.sparkleCells.has(cell) && !state.sparkleFound.has(cell)) {
      state.sparkleFound.add(cell);
      state.sparklePoints += SPARKLE_BONUS;
      events.push({
        type: 'sparkle',
        cell,
        found: state.sparkleFound.size,
        total: state.sparkleCells.size,
      });
    }

    if (state.remaining[colorIdx] === 0) {
      clearedColors.add(colorIdx);
    }
  }

  // Emit paint event(s)
  if (ordered.length > 0) {
    events.push({
      type: 'paint',
      cells: ordered,
      colorIndex: state.target[ordered[0]],
      source,
    });
  }
  if (mirroredExtras.length > 0) {
    events.push({
      type: 'paint',
      cells: mirroredExtras,
      colorIndex: state.target[mirroredExtras[0]],
      source: 'mirror',
    });
  }

  for (const colorIdx of clearedColors) {
    state.colorClearPoints += COLOR_CLEAR_BONUS;
    events.push({ type: 'color_clear', colorIndex: colorIdx });
  }

  // Mystery reveal at 50%
  if (
    state.mystery &&
    !state.mysteryRevealed &&
    state.paintedCount >= Math.ceil(state.totalCells * 0.5)
  ) {
    state.mysteryRevealed = true;
    events.push({ type: 'mystery_reveal' });
  }

  // Check stage / level completion
  const stageRemaining = state.remaining.reduce((sum, n) => sum + n, 0);
  if (stageRemaining === 0) {
    if (state.hasLayer && state.stage === 1 && state.picture.layer) {
      advanceToStage2(state);
      events.push({ type: 'stage_complete', stage: 1 });
    } else {
      state.phase = 'complete';
      state.armedPowerUp = null;
      events.push({ type: 'complete' });
    }
  }

  return all;
}

function advanceToStage2(state: PixelGameState): void {
  const parsed = parsePicture(state.picture);
  const size = state.cols * state.rows;
  state.stage = 2;
  for (let i = 0; i < size; i++) {
    state.underColor[i] = parsed.base[i];
    state.target[i] = parsed.overlay[i];
    if (parsed.overlay[i] >= 0) {
      state.painted[i] = 0;
    } else {
      state.painted[i] = parsed.base[i] >= 0 ? 1 : 0;
    }
  }
  const { remaining, stageColors } = computeStageCounts(
    state.target,
    state.painted,
    state.palette.length
  );
  state.remaining = remaining;
  state.stageColors = stageColors;
  state.selectedColor = nextAvailableColor(state) ?? stageColors[0] ?? 0;
  state.armedPowerUp = null;
  state.idleTime = 0;
}

/**
 * Attempts to paint cell `(x, y)` via tap or drag.
 * - If a targeted power-up is armed, fires it on tap.
 * - On Mirror levels, touching the right half is silently ignored (no mistake).
 * - Wrong color on tap -> wiggle + reset streak + mistake++. On drag -> silently skipped.
 */
export function interactCell(
  state: PixelGameState,
  x: number,
  y: number,
  mode: 'tap' | 'drag'
): PixelEvent[] {
  const events: PixelEvent[] = [];
  if (state.phase !== 'playing') return events;
  if (x < 0 || y < 0 || x >= state.cols || y >= state.rows) return events;

  const cell = y * state.cols + x;

  // Handle armed power-up on tap
  if (mode === 'tap' && state.armedPowerUp !== null) {
    return fireArmedPowerUpAt(state, x, y);
  }

  // On mirror levels, only the left half (incl. center column) is directly paintable
  if (state.mirror && !isLeftHalf(x, state.cols)) {
    return events;
  }

  const targetColor = state.target[cell];
  if (targetColor < 0 || state.painted[cell]) {
    return events;
  }

  if (targetColor === state.selectedColor) {
    applyPaintBatch(state, [cell], mode, events);
    return events;
  }

  // Wrong color
  if (mode === 'tap') {
    state.mistakes += 1;
    state.streak = 0;
    state.idleTime = 0;
    events.push({ type: 'wrong', cell });
  }
  return events;
}

/**
 * Tap a held power-up slot (0 or 1).
 * - Rainbow activates immediately!
 * - Other power-ups toggle armed state.
 */
export function tapPowerUpSlot(state: PixelGameState, slotIndex: number): PixelEvent[] {
  const events: PixelEvent[] = [];
  if (state.phase !== 'playing') return events;
  const kind = state.powerUps[slotIndex];
  if (!kind) return events;

  if (kind === 'rainbow') {
    const availColors = state.stageColors.filter((c) => state.remaining[c] > 0);
    if (availColors.length === 0) return events;
    const chosenColor = availColors[Math.floor(nextRng(state) * availColors.length)];
    const cells: number[] = [];
    for (let i = 0; i < state.target.length; i++) {
      if (state.target[i] === chosenColor && !state.painted[i]) {
        if (!state.mirror || isLeftHalf(i % state.cols, state.cols)) {
          cells.push(i);
        }
      }
    }
    state.powerUps.splice(slotIndex, 1);
    state.armedPowerUp = null;
    const painted = applyPaintBatch(state, cells, 'power', events);
    events.unshift({ type: 'powerup_use', kind: 'rainbow', cells: painted });
    return events;
  }

  if (state.armedPowerUp === slotIndex) {
    state.armedPowerUp = null;
    events.push({ type: 'powerup_armed', kind: null });
  } else {
    state.armedPowerUp = slotIndex;
    events.push({ type: 'powerup_armed', kind });
  }
  return events;
}

function fireArmedPowerUpAt(state: PixelGameState, rawX: number, rawY: number): PixelEvent[] {
  const events: PixelEvent[] = [];
  const slot = state.armedPowerUp;
  if (slot === null) return events;
  const kind = state.powerUps[slot];
  if (!kind) {
    state.armedPowerUp = null;
    return events;
  }

  // On mirror levels, map taps on the right half onto the left half so power-ups feel effortless
  const x = state.mirror && !isLeftHalf(rawX, state.cols) ? state.cols - 1 - rawX : rawX;
  const y = rawY;
  const origin = y * state.cols + x;
  let cells: number[] = [];

  if (kind === 'bucket') {
    const colorIdx = state.target[origin];
    if (colorIdx < 0 || state.painted[origin]) return events; // don't waste
    const visited = new Set<number>([origin]);
    const queue = [origin];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      cells.push(cur);
      const cx = cur % state.cols;
      const cy = Math.floor(cur / state.cols);
      const neighbors = [
        [cx - 1, cy],
        [cx + 1, cy],
        [cx, cy - 1],
        [cx, cy + 1],
      ];
      for (const [nx, ny] of neighbors) {
        if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) continue;
        if (state.mirror && !isLeftHalf(nx, state.cols)) continue;
        const ni = ny * state.cols + nx;
        if (visited.has(ni)) continue;
        if (state.target[ni] === colorIdx && !state.painted[ni]) {
          visited.add(ni);
          queue.push(ni);
        }
      }
    }
  } else if (kind === 'row') {
    const maxX = state.mirror ? Math.ceil(state.cols / 2) : state.cols;
    // Prefer matching selectedColor in this row; if none, match tapped cell's color so tap isn't wasted
    const matchingSelected: number[] = [];
    for (let cx = 0; cx < maxX; cx++) {
      const i = y * state.cols + cx;
      if (state.target[i] === state.selectedColor && !state.painted[i]) {
        matchingSelected.push(i);
      }
    }
    if (matchingSelected.length > 0) {
      cells = matchingSelected;
    } else if (state.target[origin] >= 0 && !state.painted[origin]) {
      const fallbackColor = state.target[origin];
      for (let cx = 0; cx < maxX; cx++) {
        const i = y * state.cols + cx;
        if (state.target[i] === fallbackColor && !state.painted[i]) {
          cells.push(i);
        }
      }
    }
    if (cells.length === 0) return events; // don't waste
  } else if (kind === 'bomb') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= state.cols || ny >= state.rows) continue;
        const ni = ny * state.cols + nx;
        if (state.target[ni] >= 0 && !state.painted[ni]) {
          cells.push(ni);
        }
      }
    }
    if (cells.length === 0) return events; // don't waste
  }

  state.powerUps.splice(slot, 1);
  state.armedPowerUp = null;
  const painted = applyPaintBatch(state, cells, 'power', events);
  events.unshift({ type: 'powerup_use', kind, cells: painted });
  return events;
}

export function getGameResult(state: PixelGameState): PixelResult {
  const parsed = parsePicture(state.picture);
  const colorClearsTotal = countStageColorClears(parsed.base, parsed.overlay, state.hasLayer);
  return buildResult(state, colorClearsTotal);
}
