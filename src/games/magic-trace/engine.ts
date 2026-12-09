import type {
  CelebrationBalloon,
  MagicTraceEngineConfig,
  MagicTraceSheet,
  MagicTraceTrackWidth,
  Point2D,
  TracePhase,
} from './types';

export const IDLE_HINT_DELAY_SEC = 3.0;
export const MAGIC_REVEAL_GRID_SIZE = 10;
export const MAGIC_REVEAL_THRESHOLD = 0.72;
export const MAGIC_REVEAL_BRUSH_RADIUS = 0.155;

const BALLOON_COLORS = ['#FF595E', '#FFCA3A', '#8AC926', '#38BDF8', '#A855F7', '#EC4899'];

export function dist2D(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function polylineLength(pts: readonly Point2D[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += dist2D(pts[i - 1], pts[i]);
  }
  return len;
}

/**
 * Resamples a polyline into `count` uniformly spaced points along its arc length.
 */
export function resamplePolyline(pts: readonly Point2D[], count: number): Point2D[] {
  if (pts.length === 0) return [];
  if (pts.length === 1 || count <= 1) return [{ ...pts[0] }];
  const totalLen = polylineLength(pts);
  if (totalLen < 1e-6) {
    return Array.from({ length: count }, () => ({ ...pts[0] }));
  }

  const step = totalLen / (count - 1);
  const out: Point2D[] = [{ ...pts[0] }];
  let accum = 0;
  let prev = pts[0];

  for (let i = 1; i < pts.length && out.length < count; i++) {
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

export function getTrackTolerance(trackWidth: MagicTraceTrackWidth): number {
  return trackWidth === 'standard' ? 0.105 : 0.165;
}

export function getDotHitRadius(trackWidth: MagicTraceTrackWidth): number {
  return trackWidth === 'standard' ? 0.098 : 0.145;
}

export interface PointerStepEvent {
  advanced: boolean;
  snappedPoint: Point2D | null;
  strokeCompleted: boolean;
  dotConnected: boolean;
  dotPoint: Point2D | null;
  scrubCellsAdded: number;
  enteredMagicReveal: boolean;
  sheetCompleted: boolean;
  balloonPopped: { id: number; x: number; y: number; color: string } | null;
}

export interface MagicTraceEngineState {
  sheet: MagicTraceSheet;
  trackWidth: MagicTraceTrackWidth;
  phase: TracePhase;
  /** Resampled checkpoints per stroke (for 'trace' mode) */
  strokesCheckpoints: Point2D[][];
  /** Active spotlight stroke index */
  strokeIndex: number;
  /** Checkpoint index reached along active stroke */
  cursor: number;
  /** Connected dot count in 'dots' mode (0 .. dots.length) */
  connectedDots: number;
  /** Active drag pointer in 'dots' mode for live rubber-band visual */
  activePointer: Point2D | null;
  isPointerDown: boolean;
  /** Idle seconds since last successful interaction */
  idleSeconds: number;
  /** 0..1 phase for animated demo hand/sparkle when idle >= IDLE_HINT_DELAY_SEC */
  demoPhase: number;
  /** Magic Paint Reveal grid mask (10x10) */
  revealMask: boolean[];
  /** Indices of cells inside the sheet's artwork region that count toward reveal threshold */
  revealTargetIndices: number[];
  /** Reveal brush strokes for smooth canvas mask compositing */
  revealBrushPoints: Point2D[];
  revealProgress: number;
  /** Note counter for ascending melodic marimba SFX */
  noteStep: number;
  /** Elapsed time inside celebration phase */
  celebrateTime: number;
  /** Interactive floating balloons/stars during celebration */
  balloons: CelebrationBalloon[];
}

function computeRevealTargets(sheet: MagicTraceSheet): number[] {
  const allPts: Point2D[] = [];
  if (sheet.mode === 'dots' && sheet.dots) {
    allPts.push(...sheet.dots);
  } else {
    for (const s of sheet.strokes) {
      allPts.push(...s);
    }
  }

  let minX = 0.18;
  let maxX = 0.82;
  let minY = 0.18;
  let maxY = 0.82;
  if (allPts.length > 0) {
    minX = Math.max(0.08, Math.min(...allPts.map((p) => p.x)) - 0.06);
    maxX = Math.min(0.92, Math.max(...allPts.map((p) => p.x)) + 0.06);
    minY = Math.max(0.08, Math.min(...allPts.map((p) => p.y)) - 0.06);
    maxY = Math.min(0.92, Math.max(...allPts.map((p) => p.y)) + 0.06);
  }

  const targets: number[] = [];
  for (let row = 0; row < MAGIC_REVEAL_GRID_SIZE; row++) {
    const cy = (row + 0.5) / MAGIC_REVEAL_GRID_SIZE;
    for (let col = 0; col < MAGIC_REVEAL_GRID_SIZE; col++) {
      const cx = (col + 0.5) / MAGIC_REVEAL_GRID_SIZE;
      if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY) {
        targets.push(row * MAGIC_REVEAL_GRID_SIZE + col);
      }
    }
  }
  if (targets.length === 0) {
    // Fallback center box
    for (let r = 2; r < 8; r++) {
      for (let c = 2; c < 8; c++) targets.push(r * MAGIC_REVEAL_GRID_SIZE + c);
    }
  }
  return targets;
}

function createCelebrationBalloons(): CelebrationBalloon[] {
  const xs = [0.16, 0.34, 0.52, 0.7, 0.85];
  return xs.map((x, idx) => ({
    id: idx,
    x,
    y: 0.94 + (idx % 3) * 0.1,
    vy: 0.14 + (idx % 3) * 0.032,
    wobblePhase: idx * 1.35,
    color: BALLOON_COLORS[idx % BALLOON_COLORS.length],
    shape: idx % 2 === 0 ? 'balloon' : 'star',
    popped: false,
    popAnim: 0,
  }));
}

export function createMagicTraceEngine(config: MagicTraceEngineConfig): MagicTraceEngineState {
  const { sheet, trackWidth } = config;
  const strokesCheckpoints = sheet.strokes.map((stroke) => {
    const len = polylineLength(stroke);
    const count = Math.max(18, Math.min(44, Math.round(len * 42)));
    return resamplePolyline(stroke, count);
  });

  return {
    sheet,
    trackWidth,
    phase: 'tracing',
    strokesCheckpoints,
    strokeIndex: 0,
    cursor: 0,
    connectedDots: 0,
    activePointer: null,
    isPointerDown: false,
    idleSeconds: 0,
    demoPhase: 0,
    revealMask: new Array<boolean>(MAGIC_REVEAL_GRID_SIZE * MAGIC_REVEAL_GRID_SIZE).fill(false),
    revealTargetIndices: computeRevealTargets(sheet),
    revealBrushPoints: [],
    revealProgress: 0,
    noteStep: 0,
    celebrateTime: 0,
    balloons: [],
  };
}

function emptyEvent(): PointerStepEvent {
  return {
    advanced: false,
    snappedPoint: null,
    strokeCompleted: false,
    dotConnected: false,
    dotPoint: null,
    scrubCellsAdded: 0,
    enteredMagicReveal: false,
    sheetCompleted: false,
    balloonPopped: null,
  };
}

function finishTracingStage(state: MagicTraceEngineState, ev: PointerStepEvent): void {
  state.idleSeconds = 0;
  state.demoPhase = 0;
  if (state.sheet.revealMode === 'magic-paint') {
    state.phase = 'magic-reveal';
    ev.enteredMagicReveal = true;
  } else {
    state.phase = 'celebrating';
    state.celebrateTime = 0;
    state.balloons = createCelebrationBalloons();
    ev.sheetCompleted = true;
  }
}

function stepGuidedTrace(state: MagicTraceEngineState, pt: Point2D, ev: PointerStepEvent): void {
  const checkpoints = state.strokesCheckpoints[state.strokeIndex];
  if (!checkpoints || checkpoints.length === 0) {
    finishTracingStage(state, ev);
    return;
  }

  const tolerance = getTrackTolerance(state.trackWidth);
  // Find the CLOSEST upcoming checkpoint within a forward lookahead window so the
  // guide stays physically locked 1:1 with the child's finger (never racing ahead on tap
  // and never short-circuiting across self-intersecting curves like 8 or S).
  const lookAheadMax = Math.min(checkpoints.length - 1, state.cursor + 5);
  let closestIdx = -1;
  let closestDist = Infinity;
  for (let i = state.cursor; i <= lookAheadMax; i++) {
    const d = dist2D(pt, checkpoints[i]);
    if (d <= tolerance && d < closestDist) {
      closestDist = d;
      closestIdx = i;
    }
  }

  if (closestIdx >= 0) {
    // On the very first touch at cursor === 0, nudge cursor to 1 so the start immediately responds
    const targetCursor =
      state.cursor === 0 && closestIdx === 0 && checkpoints.length > 1 ? 1 : closestIdx;

    if (targetCursor > state.cursor) {
      state.cursor = targetCursor;
      state.idleSeconds = 0;
      state.demoPhase = 0;
      state.noteStep += 1;
      ev.advanced = true;
      ev.snappedPoint = checkpoints[state.cursor];
    }

    // Complete stroke cleanly at >= 90% reached so kids never snag on the last pixel
    if (state.cursor >= Math.floor((checkpoints.length - 1) * 0.9)) {
      state.cursor = checkpoints.length - 1;
      ev.strokeCompleted = true;
      ev.snappedPoint = checkpoints[checkpoints.length - 1];
      if (state.strokeIndex + 1 < state.strokesCheckpoints.length) {
        state.strokeIndex += 1;
        state.cursor = 0;
      } else {
        finishTracingStage(state, ev);
      }
    }
  }
}

function stepConnectDots(state: MagicTraceEngineState, pt: Point2D, ev: PointerStepEvent): void {
  const dots = state.sheet.dots;
  if (!dots || dots.length === 0) {
    finishTracingStage(state, ev);
    return;
  }

  const hitRadius = getDotHitRadius(state.trackWidth);
  const nextIdx = state.connectedDots;
  if (nextIdx >= dots.length) return;

  const targetDot = dots[nextIdx];
  if (dist2D(pt, targetDot) <= hitRadius) {
    state.connectedDots = nextIdx + 1;
    state.idleSeconds = 0;
    state.demoPhase = 0;
    state.noteStep += 1;
    ev.advanced = true;
    ev.dotConnected = true;
    ev.dotPoint = targetDot;
    ev.snappedPoint = targetDot;

    if (state.connectedDots >= dots.length) {
      ev.strokeCompleted = true;
      finishTracingStage(state, ev);
    }
  }
}

function stepMagicReveal(state: MagicTraceEngineState, pt: Point2D, ev: PointerStepEvent): void {
  const prevPt = state.revealBrushPoints[state.revealBrushPoints.length - 1];
  if (!prevPt || dist2D(prevPt, pt) >= 0.015) {
    state.revealBrushPoints.push({ x: pt.x, y: pt.y });
  }

  let added = 0;
  for (let row = 0; row < MAGIC_REVEAL_GRID_SIZE; row++) {
    const cy = (row + 0.5) / MAGIC_REVEAL_GRID_SIZE;
    for (let col = 0; col < MAGIC_REVEAL_GRID_SIZE; col++) {
      const idx = row * MAGIC_REVEAL_GRID_SIZE + col;
      if (state.revealMask[idx]) continue;
      const cx = (col + 0.5) / MAGIC_REVEAL_GRID_SIZE;
      if (Math.hypot(pt.x - cx, pt.y - cy) <= MAGIC_REVEAL_BRUSH_RADIUS) {
        state.revealMask[idx] = true;
        added += 1;
      }
    }
  }

  if (added > 0) {
    state.idleSeconds = 0;
    state.demoPhase = 0;
    state.noteStep += 1;
    ev.scrubCellsAdded = added;
    ev.advanced = true;
    ev.snappedPoint = pt;

    let hitCount = 0;
    for (const idx of state.revealTargetIndices) {
      if (state.revealMask[idx]) hitCount += 1;
    }
    state.revealProgress = hitCount / Math.max(1, state.revealTargetIndices.length);

    if (state.revealProgress >= MAGIC_REVEAL_THRESHOLD) {
      state.revealMask.fill(true);
      state.revealProgress = 1;
      state.phase = 'celebrating';
      state.celebrateTime = 0;
      state.balloons = createCelebrationBalloons();
      ev.sheetCompleted = true;
    }
  }
}

function tryPopBalloon(state: MagicTraceEngineState, pt: Point2D, ev: PointerStepEvent): void {
  for (const b of state.balloons) {
    if (b.popped) continue;
    const bx = b.x + Math.sin(state.celebrateTime * 2.2 + b.wobblePhase) * 0.03;
    if (Math.hypot(pt.x - bx, pt.y - b.y) <= 0.11) {
      b.popped = true;
      b.popAnim = 0.01;
      ev.balloonPopped = { id: b.id, x: bx, y: b.y, color: b.color };
      return;
    }
  }
}

export function handleEnginePointerDown(
  state: MagicTraceEngineState,
  pt: Point2D
): PointerStepEvent {
  const ev = emptyEvent();
  state.isPointerDown = true;
  state.activePointer = pt;

  if (state.phase === 'tracing') {
    if (state.sheet.mode === 'dots') {
      stepConnectDots(state, pt, ev);
    } else {
      stepGuidedTrace(state, pt, ev);
    }
  } else if (state.phase === 'magic-reveal') {
    stepMagicReveal(state, pt, ev);
  } else {
    tryPopBalloon(state, pt, ev);
  }

  return ev;
}

export function handleEnginePointerMove(
  state: MagicTraceEngineState,
  pt: Point2D
): PointerStepEvent {
  const ev = emptyEvent();
  if (!state.isPointerDown) return ev;
  state.activePointer = pt;

  if (state.phase === 'tracing') {
    if (state.sheet.mode === 'dots') {
      stepConnectDots(state, pt, ev);
    } else {
      stepGuidedTrace(state, pt, ev);
    }
  } else if (state.phase === 'magic-reveal') {
    stepMagicReveal(state, pt, ev);
  }

  return ev;
}

export function handleEnginePointerUp(state: MagicTraceEngineState): void {
  state.isPointerDown = false;
  state.activePointer = null;
}

/**
 * Advances timers for idle demo hand/sparkle and celebration balloons.
 */
export function tickMagicTraceEngine(state: MagicTraceEngineState, dt: number): void {
  const safeDt = Math.max(0, Math.min(0.1, dt));

  if (state.phase === 'tracing' || state.phase === 'magic-reveal') {
    if (!state.isPointerDown) {
      state.idleSeconds += safeDt;
      if (state.idleSeconds >= IDLE_HINT_DELAY_SEC) {
        state.demoPhase = (state.demoPhase + safeDt * 0.58) % 1;
      }
    }
    return;
  }

  // Celebration balloon float & pop animation
  state.celebrateTime += safeDt;
  for (const b of state.balloons) {
    if (b.popped) {
      if (b.popAnim < 1) {
        b.popAnim = Math.min(1, b.popAnim + safeDt * 2.8);
      }
    } else {
      b.y -= b.vy * safeDt;
      if (b.y < -0.14) {
        b.y = 1.12;
      }
    }
  }
}

/**
 * Returns overall progress (0..1) across the tracing phase.
 */
export function getTracingProgress(state: MagicTraceEngineState): number {
  if (state.phase !== 'tracing') return 1;
  if (state.sheet.mode === 'dots') {
    const total = state.sheet.dots?.length ?? 1;
    return Math.max(0, Math.min(1, state.connectedDots / Math.max(1, total)));
  }
  const totalStrokes = state.strokesCheckpoints.length;
  if (totalStrokes === 0) return 1;
  const active = state.strokesCheckpoints[state.strokeIndex];
  const strokeFrac = active && active.length > 1 ? state.cursor / (active.length - 1) : 0;
  return Math.max(0, Math.min(1, (state.strokeIndex + strokeFrac) / totalStrokes));
}

/**
 * Returns current Character Guide position and facing angle (radians) during tracing.
 */
export function getGuidePose(state: MagicTraceEngineState): { x: number; y: number; angle: number } | null {
  if (state.phase !== 'tracing') return null;

  if (state.sheet.mode === 'dots') {
    const dots = state.sheet.dots;
    if (!dots || dots.length === 0) return null;
    const targetIdx = Math.min(dots.length - 1, state.connectedDots);
    const cur = state.connectedDots > 0 ? dots[state.connectedDots - 1] : dots[0];
    const nxt = dots[targetIdx];
    const angle = Math.atan2(nxt.y - cur.y, nxt.x - cur.x);
    return { x: nxt.x, y: nxt.y, angle };
  }

  const checkpoints = state.strokesCheckpoints[state.strokeIndex];
  if (!checkpoints || checkpoints.length === 0) return null;
  const idx = Math.min(checkpoints.length - 1, state.cursor);
  const p = checkpoints[idx];
  const nextP = checkpoints[Math.min(checkpoints.length - 1, idx + 1)];
  const prevP = checkpoints[Math.max(0, idx - 1)];
  const dx = nextP.x - prevP.x;
  const dy = nextP.y - prevP.y;
  const angle = Math.hypot(dx, dy) > 1e-4 ? Math.atan2(dy, dx) : 0;
  return { x: p.x, y: p.y, angle };
}

/**
 * Returns current idle demo sparkle/hand coordinate when idle >= IDLE_HINT_DELAY_SEC.
 */
export function getIdleDemoPoint(state: MagicTraceEngineState): Point2D | null {
  if (state.idleSeconds < IDLE_HINT_DELAY_SEC) return null;

  if (state.phase === 'tracing') {
    if (state.sheet.mode === 'dots') {
      const dots = state.sheet.dots;
      if (!dots || dots.length === 0) return null;
      const targetIdx = Math.min(dots.length - 1, state.connectedDots);
      if (state.connectedDots === 0) return dots[0];
      const from = dots[state.connectedDots - 1];
      const to = dots[targetIdx];
      return {
        x: from.x + (to.x - from.x) * state.demoPhase,
        y: from.y + (to.y - from.y) * state.demoPhase,
      };
    }

    const checkpoints = state.strokesCheckpoints[state.strokeIndex];
    if (!checkpoints || checkpoints.length === 0) return null;
    const startIdx = Math.min(checkpoints.length - 1, state.cursor);
    const span = Math.max(0, checkpoints.length - 1 - startIdx);
    const idx = Math.min(checkpoints.length - 1, Math.round(startIdx + span * state.demoPhase));
    return checkpoints[idx];
  }

  if (state.phase === 'magic-reveal') {
    // Gentle figure-8 wiping gesture across center of canvas!
    const t = state.demoPhase * Math.PI * 2;
    return {
      x: 0.5 + Math.sin(t) * 0.24,
      y: 0.5 + Math.sin(t * 2) * 0.14,
    };
  }

  return null;
}
