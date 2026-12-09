import type { PixelGameState, PixelResult } from './types';

export const CELL_BASE_POINTS = 10;
export const COLOR_CLEAR_BONUS = 50;
export const SPARKLE_BONUS = 100;
export const TIME_BONUS_PER_SEC = 5;
export const ACCURACY_BASE = 300;
export const MISTAKE_PENALTY = 30;
export const MAGNIFIER_PENALTY = 50;

export const COMBO_TIER_2 = 10;
export const COMBO_TIER_3 = 25;

export const COMBO_METER_TARGET = 30;
export const MAX_HELD_POWERUPS = 2;

export const PERFECT_PAR_RATIO = 0.4;
export const STAR_2_RATIO = 0.55;
export const STAR_3_RATIO = 0.8;

/** Returns combo multiplier (1, 2, or 3) for the given streak count. */
export function comboMultiplier(streak: number): 1 | 2 | 3 {
  if (streak >= COMBO_TIER_3) return 3;
  if (streak >= COMBO_TIER_2) return 2;
  return 1;
}

/** Par time in seconds based on action cells and palette color count. */
export function computeParTime(actionCells: number, colorCount: number): number {
  return Math.round(actionCells * 0.5 + colorCount * 3);
}

/** Points earned for painting `count` consecutive cells starting from streak 0 (unbroken run). */
export function computePerfectCellPoints(totalCells: number): number {
  let pts = 0;
  for (let s = 1; s <= totalCells; s++) {
    pts += CELL_BASE_POINTS * comboMultiplier(s);
  }
  return pts;
}

export function computeTimeBonus(elapsedSec: number, parTimeSec: number): number {
  const remaining = Math.max(0, parTimeSec - elapsedSec);
  return Math.floor(remaining) * TIME_BONUS_PER_SEC;
}

export function computeAccuracyBonus(mistakes: number, magnifierUses: number): number {
  return Math.max(0, ACCURACY_BASE - mistakes * MISTAKE_PENALTY - magnifierUses * MAGNIFIER_PENALTY);
}

/**
 * Theoretical max score: unbroken streak over all cells, all color clears & sparkles,
 * 0 mistakes / 0 magnifiers, finishing at ~40% of par time.
 */
export function computeMaxScore(params: {
  totalCells: number;
  actionCells: number;
  colorClearsTotal: number;
  paletteCount: number;
  sparkleCount: number;
}): number {
  const parTime = computeParTime(params.actionCells, params.paletteCount);
  const perfectElapsed = parTime * PERFECT_PAR_RATIO;
  return (
    computePerfectCellPoints(params.totalCells) +
    params.colorClearsTotal * COLOR_CLEAR_BONUS +
    params.sparkleCount * SPARKLE_BONUS +
    computeTimeBonus(perfectElapsed, parTime) +
    ACCURACY_BASE
  );
}

export function computeStars(totalScore: number, maxScore: number): 1 | 2 | 3 {
  if (maxScore <= 0) return 3;
  const ratio = totalScore / maxScore;
  if (ratio >= STAR_3_RATIO) return 3;
  if (ratio >= STAR_2_RATIO) return 2;
  return 1;
}

/** Counts total color-clear bonuses achievable in a picture across stages. */
export function countStageColorClears(
  base: Int16Array,
  overlay: Int16Array,
  hasLayer: boolean
): number {
  const s1 = new Set<number>();
  for (let i = 0; i < base.length; i++) {
    if (base[i] >= 0) s1.add(base[i]);
  }
  if (!hasLayer) return s1.size;
  const s2 = new Set<number>();
  for (let i = 0; i < overlay.length; i++) {
    if (overlay[i] >= 0) s2.add(overlay[i]);
  }
  return s1.size + s2.size;
}

export function liveScore(state: PixelGameState): number {
  return state.cellPoints + state.colorClearPoints + state.sparklePoints;
}

export function buildResult(
  state: PixelGameState,
  colorClearsTotal: number
): PixelResult {
  const parTime = computeParTime(state.actionCells, state.palette.length);
  const timeBonus = computeTimeBonus(state.elapsed, parTime);
  const accuracyBonus = computeAccuracyBonus(state.mistakes, state.magnifierUses);
  const total =
    state.cellPoints +
    state.colorClearPoints +
    state.sparklePoints +
    timeBonus +
    accuracyBonus;
  const maxScore = computeMaxScore({
    totalCells: state.totalCells,
    actionCells: state.actionCells,
    colorClearsTotal,
    paletteCount: state.palette.length,
    sparkleCount: state.sparkleCells.size,
  });
  const stars = computeStars(total, maxScore);
  return {
    cellPoints: state.cellPoints,
    colorClearPoints: state.colorClearPoints,
    sparklePoints: state.sparklePoints,
    timeBonus,
    accuracyBonus,
    total,
    maxScore,
    stars,
    elapsed: state.elapsed,
    parTime,
    mistakes: state.mistakes,
    bestStreak: state.bestStreak,
  };
}
