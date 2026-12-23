import { audioManager } from '../../core/audio';
import { chalkLine, createChalk, DUST_COLORS, endRing, ruleLines, sandTrack, smoothStroke, trackMarks, type ChalkSet } from './chalk';
import { CONTROL_ICONS } from './icons';
import {
  advanceGuidedTrace,
  createGuidedTraceState,
  getDigitPath,
  recognizeFreehandDigit,
  splitNumberToDigits,
  type GuidedTraceState,
} from './tracing';
import type { Point2D, TracingGuidance } from './types';

export interface TracingBoardOptions {
  container: HTMLElement;
  targetNumber: number; // 0..10
  guidance: TracingGuidance;
  /** Set when a picked answer is written down: the board then shows the number to write. */
  isBonusPickTrace?: boolean;
  onComplete: () => void;
  onFreehandMiss?: () => void;
}

interface DustSpeck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface DigitPad {
  setActive: (active: boolean) => void;
  revealDottedGuide: () => void;
  clear: () => void;
  checkFreehandNow: () => void;
  destroy: () => void;
}

/** Drawn points per guide checkpoint. */
const FINE = 4;

function mountSingleDigitPad(params: {
  slotEl: HTMLElement;
  digit: number;
  initialGuidance: TracingGuidance;
  active: boolean;
  onDigitDone: () => void;
  onMiss?: () => void;
}): DigitPad {
  const { slotEl, digit, initialGuidance, onDigitDone, onMiss } = params;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = params.active;
  let effectiveGuidance: TracingGuidance = initialGuidance;
  let guidedState: GuidedTraceState = createGuidedTraceState(digit);
  let drawnStrokes: Point2D[][] = [];
  let activeStroke: Point2D[] | null = null;
  let isPointerDown = false;
  let pointer: Point2D | null = null;
  let done = false;
  let destroyed = false;
  let freehandMisses = 0;
  let autoCheckTimer: number | null = null;
  let rafId: number | null = null;
  let lastSparkleStep = -1;
  let animTime = 0;
  const dust: DustSpeck[] = [];

  // Three layers: the ruled slate with its track, the chalk that only ever grows, and what moves.
  slotEl.innerHTML = `
    <canvas class="mp-slate-layer" aria-hidden="true"></canvas>
    <canvas class="mp-slate-layer" aria-hidden="true"></canvas>
    <canvas class="mp-slate-layer mp-trace-canvas" role="img" aria-label="Trace number ${digit}"></canvas>`;
  const layers = Array.from(slotEl.querySelectorAll('canvas'));
  const [slate, ink, fx] = layers.map((c) => c.getContext('2d')!);
  const canvas = layers[2];

  const checkpoints = guidedState.strokesCheckpoints;
  const smoothStrokes = getDigitPath(digit).strokes.map((s, i) => smoothStroke(s, (checkpoints[i].length - 1) * FINE + 1));

  let boardSize = 0;
  let size = 0; // canvas pixels
  let strokeW = 0;
  let chalk: ChalkSet | null = null;
  /** How much of the guided number is already on the ink layer, in drawn points. */
  let inked = { stroke: 0, cursor: 0 };

  const guided = () => effectiveGuidance !== 'freehand' || done;

  const paintSlate = () => {
    if (!chalk) return;
    slate.clearRect(0, 0, size, size);
    ruleLines(slate, size);
    if (!guided()) return;
    smoothStrokes.forEach((stroke, idx) => {
      const past = done || idx < guidedState.strokeIndex;
      const current = !done && idx === guidedState.strokeIndex;
      sandTrack(slate, chalk!, stroke, size, strokeW * 1.45, effectiveGuidance === 'light-guide' && !past);
      if (past) return;
      if (effectiveGuidance === 'full-guide') {
        trackMarks(slate, stroke, size, strokeW, current);
      } else if (current) {
        endRing(slate, stroke[stroke.length - 1], size, strokeW);
      }
    });
  };

  const inkGuided = () => {
    if (!chalk) return;
    const last = done ? smoothStrokes.length : guidedState.strokeIndex;
    while (inked.stroke < last && smoothStrokes[inked.stroke]) {
      const path = smoothStrokes[inked.stroke];
      chalkLine(ink, chalk, path, inked.cursor, path.length - 1, size, strokeW);
      inked = { stroke: inked.stroke + 1, cursor: 0 };
    }
    const path = smoothStrokes[inked.stroke];
    const to = Math.min((path?.length ?? 0) - 1, guidedState.cursor * FINE);
    if (to <= inked.cursor) return;
    chalkLine(ink, chalk, path, inked.cursor, to, size, strokeW);
    inked.cursor = to;
  };

  const repaintInk = () => {
    ink.clearRect(0, 0, size, size);
    inked = { stroke: 0, cursor: 0 };
    if (guided()) {
      inkGuided();
    } else if (chalk) {
      for (const stroke of drawnStrokes) chalkLine(ink, chalk, stroke, 0, stroke.length - 1, size, strokeW * 0.9);
    }
  };

  const repaint = () => {
    paintSlate();
    repaintInk();
    wake();
  };

  const resize = () => {
    const next = Math.max(150, Math.floor(Math.min(slotEl.clientWidth || 240, slotEl.clientHeight || 240)));
    if (next === boardSize) return;
    boardSize = next;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    size = Math.round(boardSize * dpr);
    strokeW = Math.max(16, boardSize * 0.095) * dpr;
    for (const layer of layers) {
      layer.width = layer.height = size;
      layer.style.width = layer.style.height = `${boardSize}px`;
    }
    chalk?.release();
    chalk = createChalk(ink, size, strokeW);
    repaint();
  };

  const fromPointer = (e: PointerEvent): Point2D => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const spawnDust = (pt: Point2D, count = 6) => {
    if (calm.matches) return;
    const px = size / boardSize;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.7 + Math.random() * 2) * px;
      dust.push({
        x: pt.x * size,
        y: pt.y * size,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.5 * px,
        life: 1,
        color: DUST_COLORS[Math.floor(Math.random() * DUST_COLORS.length)],
        size: (2.4 + Math.random() * 3.6) * px,
      });
    }
    wake();
  };

  const triggerDigitComplete = () => {
    if (done) return;
    done = true;
    pointer = null;
    slotEl.classList.add('is-digit-done');
    if (effectiveGuidance === 'freehand') repaintInk();
    else inkGuided();
    paintSlate();
    spawnDust({ x: 0.5, y: 0.5 }, 22);
    wake();
    audioManager.playCorrectPop();
    onDigitDone();
  };

  const cancelAutoCheck = () => {
    if (autoCheckTimer !== null) {
      window.clearTimeout(autoCheckTimer);
      autoCheckTimer = null;
    }
  };

  const evaluateFreehand = (isManual: boolean) => {
    cancelAutoCheck();
    if (done || effectiveGuidance !== 'freehand') return;
    const res = recognizeFreehandDigit(drawnStrokes);
    if (res.valid && res.matchesTarget(digit)) {
      triggerDigitComplete();
      return;
    }
    if (!isManual) return;
    freehandMisses += 1;
    audioManager.playWrongTetot();
    slotEl.classList.remove('is-wobbling');
    void slotEl.offsetWidth;
    slotEl.classList.add('is-wobbling');
    onMiss?.();
    // The second miss brings in the track to follow; the first one just wipes the slate.
    if (freehandMisses >= 2) {
      revealDottedGuide();
    } else {
      window.setTimeout(() => {
        if (destroyed || done || effectiveGuidance !== 'freehand') return;
        drawnStrokes = [];
        repaintInk();
      }, 420);
    }
  };

  const revealDottedGuide = () => {
    if (done) return;
    cancelAutoCheck();
    effectiveGuidance = 'full-guide';
    guidedState = createGuidedTraceState(digit);
    drawnStrokes = [];
    activeStroke = null;
    lastSparkleStep = -1;
    repaint();
    audioManager.playTap();
  };

  const clear = () => {
    if (done) return;
    cancelAutoCheck();
    drawnStrokes = [];
    activeStroke = null;
    guidedState = createGuidedTraceState(digit);
    lastSparkleStep = -1;
    repaint();
  };

  /** Moves the guided trace on and brings slate and ink up to date with it. */
  const advance = (pt: Point2D) => {
    const strokeBefore = guidedState.strokeIndex;
    const res = advanceGuidedTrace(guidedState, pt);
    if (res.advanced) inkGuided();
    if (guidedState.strokeIndex !== strokeBefore && !res.digitCompleted) paintSlate();
    return res;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!active || done) return;
    e.preventDefault();
    cancelAutoCheck();
    canvas.setPointerCapture?.(e.pointerId);
    isPointerDown = true;
    const pt = fromPointer(e);
    pointer = pt;
    wake();

    if (effectiveGuidance === 'freehand') {
      activeStroke = [pt];
      drawnStrokes.push(activeStroke);
      if (chalk) chalkLine(ink, chalk, activeStroke, 0, 0, size, strokeW * 0.9);
    } else {
      const res = advance(pt);
      if (res.advanced) spawnDust(pt, 3);
      if (res.digitCompleted) triggerDigitComplete();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isPointerDown || !active || done) return;
    e.preventDefault();
    const pt = fromPointer(e);
    pointer = pt;
    wake();

    if (effectiveGuidance === 'freehand') {
      if (activeStroke) {
        const last = activeStroke[activeStroke.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.012) {
          activeStroke.push(pt);
          const end = activeStroke.length - 1;
          if (chalk) chalkLine(ink, chalk, activeStroke, end - 1, end, size, strokeW * 0.9);
          if (Math.random() < 0.35) spawnDust(pt, 1);
        }
      }
      return;
    }

    const res = advance(pt);
    if (res.advanced) {
      spawnDust(pt, 2);
      const stepBucket = Math.floor(res.overallProgress * 8);
      if (stepBucket > lastSparkleStep) {
        lastSparkleStep = stepBucket;
        audioManager.playTraceSparkle(res.overallProgress);
      }
    }
    if (res.strokeCompleted && !res.digitCompleted) {
      spawnDust(pt, 10);
      audioManager.playCountNote(guidedState.strokeIndex + 3);
    }
    if (res.digitCompleted) triggerDigitComplete();
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    activeStroke = null;
    pointer = null;
    wake();
    try {
      canvas.releasePointerCapture?.(e.pointerId);
    } catch {
      // The capture is already gone when the pointer left with a cancel.
    }
    if (effectiveGuidance === 'freehand' && !done && drawnStrokes.length > 0) {
      cancelAutoCheck();
      autoCheckTimer = window.setTimeout(() => {
        evaluateFreehand(false);
      }, 850);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  const placeStick = (pt: Point2D, stick: HTMLCanvasElement) =>
    fx.drawImage(stick, pt.x * size - stick.width * 0.06, pt.y * size - stick.height * 0.94);

  /** Draws the moving layer. Returns true while something still has to move. */
  const drawFx = (): boolean => {
    fx.clearRect(0, 0, size, size);
    if (!chalk) return false;
    let moving = false;

    const path = smoothStrokes[guidedState.strokeIndex];
    if (active && !done && effectiveGuidance !== 'freehand' && path) {
      const from = Math.min(guidedState.cursor * FINE, path.length - 1);
      const target = path[from];
      const d = chalk.startDot.width * (calm.matches ? 1 : 1 + Math.sin(animTime * 6) * 0.14);
      fx.drawImage(chalk.startDot, target.x * size - d / 2, target.y * size - d / 2, d, d);
      moving = !calm.matches;

      // While nobody draws, a stick of chalk shows which way to go.
      if (effectiveGuidance === 'full-guide' && !pointer && !calm.matches) {
        const ahead = ((animTime * 0.65) % 1) * (path.length - 1 - from);
        placeStick(path[from + Math.round(ahead)], chalk.stick);
      }
    }

    if (pointer) placeStick(pointer, chalk.stick);

    for (let i = dust.length - 1; i >= 0; i--) {
      const p = dust[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.07 * (size / boardSize);
      p.life -= 0.032;
      if (p.life <= 0) {
        dust.splice(i, 1);
        continue;
      }
      fx.globalAlpha = p.life;
      fx.fillStyle = p.color;
      fx.fillRect(p.x, p.y, p.size, p.size);
    }
    fx.globalAlpha = 1;
    return moving || dust.length > 0;
  };

  const step = () => {
    rafId = null;
    animTime += 0.016;
    if (drawFx()) wake();
  };

  /** The loop runs only while something moves: an empty slate costs nothing. */
  function wake() {
    if (rafId === null && !destroyed) rafId = window.requestAnimationFrame(step);
  }

  resize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
  ro?.observe(slotEl);

  return {
    setActive(nextActive: boolean) {
      active = nextActive;
      slotEl.classList.toggle('is-active-box', nextActive && !done);
      wake();
    },
    revealDottedGuide,
    clear,
    checkFreehandNow() {
      evaluateFreehand(true);
    },
    destroy() {
      destroyed = true;
      cancelAutoCheck();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      chalk?.release();
      for (const layer of layers) layer.width = layer.height = 0;
    },
  };
}

/** Writing slate for one digit (0 to 9), or two slates in turn for 10. */
export function mountTracingBoard(options: TracingBoardOptions): () => void {
  const { container, targetNumber, guidance, isBonusPickTrace, onComplete, onFreehandMiss } = options;
  const digits = splitNumberToDigits(targetNumber);
  let activeBoxIdx = 0;
  let completeTimer = 0;

  const tool = (name: string, label: string, icon: string) =>
    `<button type="button" class="mp-btn" data-tool="${name}" aria-label="${label}">${icon}</button>`;

  container.innerHTML = `
    <div class="mp-slates ${digits.length === 2 ? 'is-pair' : ''}">
      ${digits
        .map(
          (d, idx) =>
            `<div class="mp-slate"><div class="mp-trace-box ${idx === 0 ? 'is-active-box' : ''}" data-box-idx="${idx}" data-digit="${d}"></div></div>`
        )
        .join('')}
    </div>
    <div class="mp-tools">
      ${isBonusPickTrace ? `<span class="mp-tile mp-tile-still"><b class="mp-num">${targetNumber}</b></span>` : ''}
      ${tool('clear', 'Clear board', CONTROL_ICONS.wipe)}
      ${guidance !== 'full-guide' ? tool('hint', 'Show dotted guide', CONTROL_ICONS.bulb) : ''}
      ${guidance === 'freehand' ? tool('check', 'Check writing', CONTROL_ICONS.check) : ''}
    </div>
  `;

  const pads: DigitPad[] = Array.from(container.querySelectorAll<HTMLElement>('.mp-trace-box')).map((el, idx) =>
    mountSingleDigitPad({
      slotEl: el,
      digit: digits[idx],
      initialGuidance: guidance,
      active: idx === 0,
      onMiss: onFreehandMiss,
      onDigitDone: () => {
        if (idx + 1 < pads.length) {
          activeBoxIdx = idx + 1;
          pads[idx].setActive(false);
          pads[activeBoxIdx].setActive(true);
        } else {
          completeTimer = window.setTimeout(onComplete, 260);
        }
      },
    })
  );

  const onTool = (name: string, action: (pad: DigitPad) => void) =>
    container.querySelector(`[data-tool="${name}"]`)?.addEventListener('click', () => action(pads[activeBoxIdx]));
  onTool('clear', (pad) => {
    audioManager.playTap();
    pad.clear();
  });
  onTool('hint', (pad) => pad.revealDottedGuide());
  onTool('check', (pad) => pad.checkFreehandNow());

  return () => {
    window.clearTimeout(completeTimer);
    for (const pad of pads) pad.destroy();
  };
}
