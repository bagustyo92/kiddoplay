import type { DigitPathDef, Point2D } from './types';

/**
 * Canonical preschool handwriting paths for digits 0–9 in normalized [0..1, 0..1] space.
 * Stroke counts & directions follow early-childhood tracing pedagogy with clean curves.
 */
export const DIGIT_PATHS: Record<number, DigitPathDef> = {
  0: {
    digit: 0,
    strokes: [
      [
        { x: 0.5, y: 0.14 },
        { x: 0.34, y: 0.2 },
        { x: 0.25, y: 0.36 },
        { x: 0.25, y: 0.64 },
        { x: 0.34, y: 0.8 },
        { x: 0.5, y: 0.86 },
        { x: 0.66, y: 0.8 },
        { x: 0.75, y: 0.64 },
        { x: 0.75, y: 0.36 },
        { x: 0.66, y: 0.2 },
        { x: 0.5, y: 0.14 },
      ],
    ],
  },
  1: {
    digit: 1,
    strokes: [
      [
        { x: 0.52, y: 0.16 },
        { x: 0.52, y: 0.86 },
      ],
    ],
  },
  2: {
    digit: 2,
    strokes: [
      [
        { x: 0.28, y: 0.32 },
        { x: 0.38, y: 0.18 },
        { x: 0.56, y: 0.16 },
        { x: 0.72, y: 0.28 },
        { x: 0.68, y: 0.45 },
        { x: 0.46, y: 0.65 },
        { x: 0.26, y: 0.84 },
        { x: 0.76, y: 0.84 },
      ],
    ],
  },
  3: {
    digit: 3,
    strokes: [
      [
        { x: 0.3, y: 0.25 },
        { x: 0.48, y: 0.16 },
        { x: 0.68, y: 0.24 },
        { x: 0.68, y: 0.4 },
        { x: 0.46, y: 0.5 },
        { x: 0.7, y: 0.59 },
        { x: 0.72, y: 0.76 },
        { x: 0.52, y: 0.86 },
        { x: 0.28, y: 0.78 },
      ],
    ],
  },
  4: {
    digit: 4,
    strokes: [
      [
        { x: 0.62, y: 0.16 },
        { x: 0.24, y: 0.6 },
        { x: 0.78, y: 0.6 },
      ],
      [
        { x: 0.62, y: 0.16 },
        { x: 0.62, y: 0.86 },
      ],
    ],
  },
  5: {
    digit: 5,
    strokes: [
      [
        { x: 0.34, y: 0.18 },
        { x: 0.3, y: 0.47 },
        { x: 0.5, y: 0.44 },
        { x: 0.7, y: 0.54 },
        { x: 0.7, y: 0.74 },
        { x: 0.5, y: 0.86 },
        { x: 0.28, y: 0.79 },
      ],
      [
        { x: 0.32, y: 0.18 },
        { x: 0.72, y: 0.18 },
      ],
    ],
  },
  6: {
    digit: 6,
    strokes: [
      [
        { x: 0.66, y: 0.18 },
        { x: 0.44, y: 0.24 },
        { x: 0.28, y: 0.46 },
        { x: 0.28, y: 0.72 },
        { x: 0.46, y: 0.86 },
        { x: 0.68, y: 0.78 },
        { x: 0.72, y: 0.58 },
        { x: 0.52, y: 0.48 },
        { x: 0.3, y: 0.58 },
      ],
    ],
  },
  7: {
    digit: 7,
    strokes: [
      [
        { x: 0.26, y: 0.18 },
        { x: 0.76, y: 0.18 },
        { x: 0.42, y: 0.86 },
      ],
    ],
  },
  8: {
    digit: 8,
    strokes: [
      [
        { x: 0.52, y: 0.16 },
        { x: 0.32, y: 0.26 },
        { x: 0.34, y: 0.42 },
        { x: 0.5, y: 0.5 },
        { x: 0.7, y: 0.6 },
        { x: 0.7, y: 0.78 },
        { x: 0.5, y: 0.86 },
        { x: 0.3, y: 0.78 },
        { x: 0.3, y: 0.6 },
        { x: 0.5, y: 0.5 },
        { x: 0.68, y: 0.4 },
        { x: 0.68, y: 0.24 },
        { x: 0.52, y: 0.16 },
      ],
    ],
  },
  9: {
    digit: 9,
    strokes: [
      [
        { x: 0.68, y: 0.34 },
        { x: 0.52, y: 0.16 },
        { x: 0.3, y: 0.26 },
        { x: 0.3, y: 0.44 },
        { x: 0.5, y: 0.5 },
        { x: 0.68, y: 0.36 },
        { x: 0.64, y: 0.86 },
      ],
    ],
  },
};

export function getDigitPath(digit: number): DigitPathDef {
  return DIGIT_PATHS[digit] ?? DIGIT_PATHS[1];
}

export function splitNumberToDigits(num: number): number[] {
  const safe = Math.max(0, Math.min(10, Math.round(num)));
  if (safe === 10) return [1, 0];
  return [safe];
}

export function dist2D(a: Point2D, b: Point2D): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function polylineLength(pts: readonly Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist2D(pts[i - 1], pts[i]);
  }
  return len;
}

export function resamplePolyline(pts: readonly Point2D[], count: number): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1 || count <= 1) {
    return Array.from({ length: Math.max(1, count) }, () => ({ ...pts[0] }));
  }
  const totalLen = polylineLength(pts);
  if (totalLen < 1e-6) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }

  const step = totalLen / (count - 1);
  const out: Point2D[] = [{ ...pts[0] }];
  let accum = 0;
  let prev = { ...pts[0] };

  for (let i = 1; i < pts.length; i++) {
    const curr = pts[i];
    let segLen = dist2D(prev, curr);
    while (accum + segLen >= step && out.length < count) {
      const t = (step - accum) / Math.max(1e-6, segLen);
      const nextPt = {
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
      };
      out.push(nextPt);
      prev = nextPt;
      segLen = dist2D(prev, curr);
      accum = 0;
    }
    accum += segLen;
    prev = curr;
  }

  while (out.length < count) {
    out.push({ ...pts[pts.length - 1] });
  }
  return out;
}

// ---- Guided Corridor Tracing ----

export interface GuidedTraceState {
  digit: number;
  strokeIndex: number;
  strokesCheckpoints: Point2D[][];
  cursor: number;
  completed: boolean;
}

export const GUIDED_CHECKPOINTS_PER_STROKE = 24;
export const DEFAULT_TRACE_TOLERANCE = 0.175;

export function createGuidedTraceState(digit: number): GuidedTraceState {
  const def = getDigitPath(digit);
  const strokesCheckpoints = def.strokes.map((s) =>
    resamplePolyline(s, GUIDED_CHECKPOINTS_PER_STROKE)
  );
  return {
    digit: def.digit,
    strokeIndex: 0,
    strokesCheckpoints,
    cursor: 0,
    completed: false,
  };
}

export interface GuidedTraceStepResult {
  advanced: boolean;
  strokeCompleted: boolean;
  digitCompleted: boolean;
  overallProgress: number; // 0..1
}

/**
 * Advances guided tracing along the current stroke if `pt` (normalized 0..1)
 * is within the toddler-friendly corridor of upcoming checkpoints.
 * Never resets progress on finger lift or slight wiggle outside the corridor.
 */
export function advanceGuidedTrace(
  state: GuidedTraceState,
  pt: Point2D,
  tolerance = DEFAULT_TRACE_TOLERANCE
): GuidedTraceStepResult {
  if (state.completed) {
    return { advanced: false, strokeCompleted: false, digitCompleted: true, overallProgress: 1 };
  }
  const checkpoints = state.strokesCheckpoints[state.strokeIndex];
  if (!checkpoints || checkpoints.length === 0) {
    state.completed = true;
    return { advanced: false, strokeCompleted: true, digitCompleted: true, overallProgress: 1 };
  }

  // Look ahead up to 6 checkpoints so fast finger swipes advance smoothly
  const lookAheadMax = Math.min(checkpoints.length - 1, state.cursor + 6);
  let bestIdx = -1;
  for (let i = state.cursor; i <= lookAheadMax; i++) {
    if (dist2D(pt, checkpoints[i]) <= tolerance) {
      bestIdx = i;
    }
  }

  let advanced = false;
  let strokeCompleted = false;
  let digitCompleted = false;

  if (bestIdx >= state.cursor) {
    const nextCursor = Math.min(checkpoints.length - 1, Math.max(state.cursor + 1, bestIdx + 1));
    if (nextCursor > state.cursor) {
      state.cursor = nextCursor;
      advanced = true;
    } else if (bestIdx === checkpoints.length - 1 && state.cursor === checkpoints.length - 1) {
      advanced = true;
    }

    // Complete stroke once >= 88% traced
    if (state.cursor >= Math.floor((checkpoints.length - 1) * 0.88)) {
      strokeCompleted = true;
      if (state.strokeIndex + 1 < state.strokesCheckpoints.length) {
        state.strokeIndex += 1;
        state.cursor = 0;
      } else {
        state.completed = true;
        digitCompleted = true;
      }
    }
  }

  const totalStrokes = state.strokesCheckpoints.length;
  const currentFrac = state.completed
    ? 1
    : (state.strokeIndex + state.cursor / Math.max(1, checkpoints.length - 1)) / totalStrokes;

  return {
    advanced,
    strokeCompleted,
    digitCompleted,
    overallProgress: Math.max(0, Math.min(1, currentFrac)),
  };
}

// ---- Tolerant Offline Freehand Digit Recognizer ----

interface DigitTemplate {
  digit: number;
  points: Point2D[];
  aspectHint?: 'narrow' | 'normal';
  closedLoop?: boolean;
}

const RECOGNIZER_SAMPLE_N = 32;

function normalizePointsPreservingNarrow(pts: readonly Point2D[]): {
  normalized: Point2D[];
  width: number;
  height: number;
  aspectRatio: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(1e-4, maxX - minX);
  const height = Math.max(1e-4, maxY - minY);
  const scale = Math.max(width, height);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const normalized = pts.map((p) => ({
    x: (p.x - cx) / scale + 0.5,
    y: (p.y - cy) / scale + 0.5,
  }));
  return { normalized, width, height, aspectRatio: width / height };
}

function flattenStrokes(strokes: readonly Point2D[][]): Point2D[] {
  const flat: Point2D[] = [];
  for (const s of strokes) {
    for (const p of s) {
      flat.push(p);
    }
  }
  return flat;
}

function makeTemplate(
  digit: number,
  strokes: Point2D[][],
  opts: { aspectHint?: 'narrow' | 'normal'; closedLoop?: boolean } = {}
): DigitTemplate {
  const flat = flattenStrokes(strokes);
  const resampled = resamplePolyline(flat, RECOGNIZER_SAMPLE_N);
  const { normalized } = normalizePointsPreservingNarrow(resampled);
  return {
    digit,
    points: normalized,
    aspectHint: opts.aspectHint ?? 'normal',
    closedLoop: opts.closedLoop ?? false,
  };
}

function buildTemplates(): DigitTemplate[] {
  const list: DigitTemplate[] = [];
  for (let d = 0; d <= 9; d++) {
    const base = DIGIT_PATHS[d].strokes;
    list.push(
      makeTemplate(d, base, {
        aspectHint: d === 1 ? 'narrow' : 'normal',
        closedLoop: d === 0 || d === 8,
      })
    );
  }
  // Common toddler alternate stroke variants:
  // Clockwise 0
  list.push(makeTemplate(0, [[...DIGIT_PATHS[0].strokes[0]].reverse()], { closedLoop: true }));
  // Hooked 1 (small flag at top-left then straight down)
  list.push(
    makeTemplate(
      1,
      [
        [
          { x: 0.36, y: 0.28 },
          { x: 0.52, y: 0.16 },
          { x: 0.52, y: 0.86 },
        ],
      ],
      { aspectHint: 'narrow' }
    )
  );
  // Open-top 4 (down, right, then vertical bar)
  list.push(
    makeTemplate(4, [
      [
        { x: 0.3, y: 0.18 },
        { x: 0.3, y: 0.58 },
        { x: 0.74, y: 0.58 },
      ],
      [
        { x: 0.64, y: 0.16 },
        { x: 0.64, y: 0.86 },
      ],
    ])
  );
  // Top-cap-first 5 (right-to-left top bar, down, then belly)
  list.push(
    makeTemplate(5, [
      [
        { x: 0.72, y: 0.18 },
        { x: 0.32, y: 0.18 },
        { x: 0.3, y: 0.47 },
        { x: 0.52, y: 0.44 },
        { x: 0.7, y: 0.56 },
        { x: 0.68, y: 0.76 },
        { x: 0.48, y: 0.86 },
        { x: 0.28, y: 0.78 },
      ],
    ])
  );
  // Reversed 8 (starting going right first)
  list.push(makeTemplate(8, [[...DIGIT_PATHS[8].strokes[0]].reverse()], { closedLoop: true }));
  // Curved-tail 9
  list.push(
    makeTemplate(9, [
      [
        { x: 0.66, y: 0.32 },
        { x: 0.5, y: 0.16 },
        { x: 0.3, y: 0.26 },
        { x: 0.32, y: 0.44 },
        { x: 0.54, y: 0.48 },
        { x: 0.68, y: 0.34 },
        { x: 0.62, y: 0.78 },
        { x: 0.38, y: 0.86 },
      ],
    ])
  );
  return list;
}

const FREEHAND_TEMPLATES = buildTemplates();

function meanPointDistance(a: readonly Point2D[], b: readonly Point2D[]): number {
  let sum = 0;
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    sum += dist2D(a[i], b[i]);
  }
  return sum / Math.max(1, n);
}

export interface FreehandRecognitionResult {
  valid: boolean;
  bestDigit: number | null;
  ranked: Array<{ digit: number; distance: number }>;
  matchesTarget: (targetDigit: number) => boolean;
}

/**
 * Offline toddler-tolerant freehand digit recognizer for 0–9.
 * Accepts normalized [0..1] canvas strokes and compares against canonical & alternate templates.
 */
export function recognizeFreehandDigit(strokes: readonly Point2D[][]): FreehandRecognitionResult {
  const nonEmpty = strokes.filter((s) => s.length >= 2);
  const flat = flattenStrokes(nonEmpty);
  if (flat.length < 2) {
    return {
      valid: false,
      bestDigit: null,
      ranked: [],
      matchesTarget: () => false,
    };
  }

  const totalLen = nonEmpty.reduce((acc, s) => acc + polylineLength(s), 0);
  if (totalLen < 0.18) {
    return {
      valid: false,
      bestDigit: null,
      ranked: [],
      matchesTarget: () => false,
    };
  }

  const resampled = resamplePolyline(flat, RECOGNIZER_SAMPLE_N);
  const { normalized, aspectRatio } = normalizePointsPreservingNarrow(resampled);
  const reversed = [...normalized].reverse();
  const endGap = dist2D(normalized[0], normalized[normalized.length - 1]);
  const isNarrowVertical = aspectRatio < 0.32;
  const isClosed = endGap < 0.24 && aspectRatio > 0.36;

  const bestByDigit = new Map<number, number>();
  for (const tpl of FREEHAND_TEMPLATES) {
    let score = meanPointDistance(normalized, tpl.points);
    // Allow reverse-drawn strokes slightly penalized (helps toddlers who draw bottom-up)
    const revScore = meanPointDistance(reversed, tpl.points) * 1.12;
    score = Math.min(score, revScore);

    // Gentle geometric priors
    if (tpl.aspectHint === 'narrow' && isNarrowVertical) {
      score *= 0.72;
    } else if (tpl.aspectHint === 'narrow' && !isNarrowVertical && aspectRatio > 0.55) {
      score *= 1.35;
    }
    if (tpl.closedLoop && isClosed) {
      score *= 0.86;
    }

    const prev = bestByDigit.get(tpl.digit);
    if (prev === undefined || score < prev) {
      bestByDigit.set(tpl.digit, score);
    }
  }

  const ranked = Array.from(bestByDigit.entries())
    .map(([digit, distance]) => ({ digit, distance }))
    .sort((a, b) => a.distance - b.distance);

  const best = ranked[0] ?? null;

  return {
    valid: Boolean(best && best.distance < 0.42),
    bestDigit: best ? best.digit : null,
    ranked,
    matchesTarget(targetDigit: number): boolean {
      if (!best) return false;
      const targetEntry = ranked.find((r) => r.digit === targetDigit);
      if (!targetEntry) return false;
      // Accept if target is #1 with reasonable shape, or close #2/#3 for forgiving toddler handwriting
      if (best.digit === targetDigit && targetEntry.distance < 0.36) return true;
      const rankIdx = ranked.findIndex((r) => r.digit === targetDigit);
      if (rankIdx <= 1 && targetEntry.distance < 0.28 && targetEntry.distance <= best.distance * 1.24) {
        return true;
      }
      return false;
    },
  };
}
