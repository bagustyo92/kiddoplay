import { audioManager } from '../../core/audio';
import {
  advanceGuidedTrace,
  createGuidedTraceState,
  getDigitPath,
  recognizeFreehandDigit,
  resamplePolyline,
  splitNumberToDigits,
  type GuidedTraceState,
} from './tracing';
import type { Point2D, TracingGuidance } from './types';

export interface TracingBoardOptions {
  container: HTMLElement;
  targetNumber: number; // 0..10
  guidance: TracingGuidance;
  /** Compact header label when used as Pick & Trace bonus card */
  isBonusPickTrace?: boolean;
  onComplete: () => void;
  onFreehandMiss?: () => void;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const RAINBOW_COLORS = ['#FF595E', '#FF9F1C', '#FFD93D', '#2FB36D', '#38BDF8', '#A855F7', '#EC4899'];

function mountSingleDigitPad(params: {
  slotEl: HTMLElement;
  digit: number;
  initialGuidance: TracingGuidance;
  active: boolean;
  onDigitDone: () => void;
  onMiss?: () => void;
}): {
  setActive: (active: boolean) => void;
  revealDottedGuide: () => void;
  clear: () => void;
  checkFreehandNow: () => void;
  destroy: () => void;
} {
  const { slotEl, digit, initialGuidance, onDigitDone, onMiss } = params;
  let active = params.active;
  let effectiveGuidance: TracingGuidance = initialGuidance;
  let guidedState: GuidedTraceState = createGuidedTraceState(digit);
  let drawnStrokes: Point2D[][] = [];
  let activeStroke: Point2D[] | null = null;
  let isPointerDown = false;
  let done = false;
  let freehandMisses = 0;
  let autoCheckTimer: number | null = null;
  let rafId: number | null = null;
  let lastSparkleStep = -1;
  let animTime = 0;
  const particles: SparkleParticle[] = [];

  slotEl.innerHTML = `<canvas class="mp-trace-canvas" aria-label="Trace number ${digit}"></canvas>`;
  const canvas = slotEl.querySelector<HTMLCanvasElement>('.mp-trace-canvas')!;
  const ctx = canvas.getContext('2d')!;

  const digitDef = getDigitPath(digit);
  const smoothStrokes = digitDef.strokes.map((s) => resamplePolyline(s, 36));

  let boardSize = 240;
  const resize = () => {
    const rect = slotEl.getBoundingClientRect();
    boardSize = Math.max(150, Math.floor(Math.min(rect.width || 240, rect.height || 240)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(boardSize * dpr);
    canvas.height = Math.round(boardSize * dpr);
    canvas.style.width = `${boardSize}px`;
    canvas.style.height = `${boardSize}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  ro?.observe(slotEl);

  const toCanvas = (p: Point2D): Point2D => ({
    x: p.x * boardSize,
    y: p.y * boardSize,
  });

  const fromPointer = (e: PointerEvent): Point2D => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const spawnSparkles = (pt: Point2D, count = 6) => {
    const c = toCanvas(pt);
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.8;
      particles.push({
        x: c.x,
        y: c.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        life: 1,
        color: RAINBOW_COLORS[Math.floor(Math.random() * RAINBOW_COLORS.length)],
        size: 3.5 + Math.random() * 4.5,
      });
    }
  };

  const triggerDigitComplete = () => {
    if (done) return;
    done = true;
    slotEl.classList.add('is-digit-done');
    spawnSparkles({ x: 0.5, y: 0.5 }, 22);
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
    if (isManual) {
      freehandMisses += 1;
      audioManager.playWrongTetot();
      slotEl.classList.remove('mp-wobble');
      void slotEl.offsetWidth;
      slotEl.classList.add('mp-wobble');
      onMiss?.();
      // After 2 misses (if stage still active), automatically reveal friendly dotted tracing guide
      if (freehandMisses >= 2) {
        revealDottedGuide();
      } else {
        // Clear stray strokes after brief wobble so kid can try cleanly
        window.setTimeout(() => {
          if (!done && effectiveGuidance === 'freehand') {
            drawnStrokes = [];
          }
        }, 420);
      }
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
    audioManager.playTap();
  };

  const clear = () => {
    if (done) return;
    cancelAutoCheck();
    drawnStrokes = [];
    activeStroke = null;
    guidedState = createGuidedTraceState(digit);
    lastSparkleStep = -1;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (!active || done) return;
    e.preventDefault();
    cancelAutoCheck();
    canvas.setPointerCapture?.(e.pointerId);
    isPointerDown = true;
    const pt = fromPointer(e);

    if (effectiveGuidance === 'freehand') {
      activeStroke = [pt];
      drawnStrokes.push(activeStroke);
    } else {
      const res = advanceGuidedTrace(guidedState, pt);
      if (res.advanced) {
        spawnSparkles(pt, 3);
      }
      if (res.digitCompleted) {
        triggerDigitComplete();
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!isPointerDown || !active || done) return;
    e.preventDefault();
    const pt = fromPointer(e);

    if (effectiveGuidance === 'freehand') {
      if (activeStroke) {
        const last = activeStroke[activeStroke.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.012) {
          activeStroke.push(pt);
          if (Math.random() < 0.35) spawnSparkles(pt, 1);
        }
      }
      return;
    }

    const res = advanceGuidedTrace(guidedState, pt);
    if (res.advanced) {
      spawnSparkles(pt, 2);
      const stepBucket = Math.floor(res.overallProgress * 8);
      if (stepBucket > lastSparkleStep) {
        lastSparkleStep = stepBucket;
        audioManager.playTraceSparkle(res.overallProgress);
      }
    }
    if (res.strokeCompleted && !res.digitCompleted) {
      spawnSparkles(pt, 10);
      audioManager.playCountNote(guidedState.strokeIndex + 3);
    }
    if (res.digitCompleted) {
      triggerDigitComplete();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    activeStroke = null;
    try {
      canvas.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }
    if (effectiveGuidance === 'freehand' && !done && drawnStrokes.length > 0) {
      // Auto-check gracefully after a short pause if the drawn strokes already match!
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

  const drawStrokePolyline = (pts: readonly Point2D[]) => {
    if (pts.length < 2) return;
    ctx.beginPath();
    const p0 = toCanvas(pts[0]);
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < pts.length; i++) {
      const p = toCanvas(pts[i]);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  };

  const drawLoop = () => {
    animTime += 0.016;
    ctx.clearRect(0, 0, boardSize, boardSize);

    // Notebook helper lines
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(14, boardSize * 0.16);
    ctx.lineTo(boardSize - 14, boardSize * 0.16);
    ctx.moveTo(14, boardSize * 0.5);
    ctx.lineTo(boardSize - 14, boardSize * 0.5);
    ctx.moveTo(14, boardSize * 0.86);
    ctx.lineTo(boardSize - 14, boardSize * 0.86);
    ctx.stroke();
    ctx.restore();

    const strokeW = Math.max(16, boardSize * 0.095);

    if (effectiveGuidance !== 'freehand' || done) {
      // Draw full background silhouette/track for all strokes
      for (let sIdx = 0; sIdx < smoothStrokes.length; sIdx++) {
        const stroke = smoothStrokes[sIdx];
        const isCurrent = sIdx === guidedState.strokeIndex && !done;
        const isPast = sIdx < guidedState.strokeIndex || done;

        // Soft outer corridor halo
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeW * 1.45;
        ctx.strokeStyle =
          effectiveGuidance === 'light-guide' && !isPast
            ? 'rgba(203, 213, 225, 0.26)'
            : 'rgba(236, 72, 153, 0.12)';
        drawStrokePolyline(stroke);
        ctx.restore();

        // Dotted guideline
        if (effectiveGuidance === 'full-guide' && !isPast) {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = Math.max(4, strokeW * 0.28);
          ctx.strokeStyle = isCurrent ? '#EC4899' : '#CBD5E1';
          ctx.setLineDash([2, 12]);
          drawStrokePolyline(stroke);
          ctx.restore();
        } else if (effectiveGuidance === 'light-guide' && !isPast && isCurrent) {
          // Subtle start & end dots for light-guide
          const startPt = toCanvas(stroke[0]);
          const endPt = toCanvas(stroke[stroke.length - 1]);
          ctx.save();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.arc(startPt.x, startPt.y, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(endPt.x, endPt.y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Completed portion rendered as glossy rainbow paint!
        if (isPast || (isCurrent && guidedState.cursor > 0)) {
          const cp = guidedState.strokesCheckpoints[sIdx];
          const endIdx = isPast ? cp.length : Math.min(cp.length, guidedState.cursor + 1);
          const tracedPts = cp.slice(0, endIdx);
          if (tracedPts.length >= 2) {
            const grad = ctx.createLinearGradient(0, 0, boardSize, boardSize);
            grad.addColorStop(0, '#FF595E');
            grad.addColorStop(0.35, '#FF9F1C');
            grad.addColorStop(0.65, '#38BDF8');
            grad.addColorStop(1, '#A855F7');
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = strokeW;
            ctx.strokeStyle = grad;
            drawStrokePolyline(tracedPts);
            ctx.restore();
          }
        }
      }

      // Pulsing green start badge + gliding guiding star along current stroke
      if (active && !done) {
        const currentCp = guidedState.strokesCheckpoints[guidedState.strokeIndex];
        if (currentCp && currentCp.length > 0) {
          const targetPt = toCanvas(currentCp[Math.min(guidedState.cursor, currentCp.length - 1)]);
          const pulse = 1 + Math.sin(animTime * 6) * 0.18;

          // Animated moving star showing direction ahead of cursor
          if (effectiveGuidance === 'full-guide') {
            const span = Math.max(1, currentCp.length - 1 - guidedState.cursor);
            const glideT = (animTime * 0.65) % 1;
            const glideIdx = Math.min(
              currentCp.length - 1,
              guidedState.cursor + Math.floor(glideT * span)
            );
            const gPt = toCanvas(currentCp[glideIdx]);
            ctx.save();
            ctx.fillStyle = 'rgba(255, 217, 61, 0.85)';
            ctx.strokeStyle = '#D97706';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(gPt.x, gPt.y, 9, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Pulsing target ring where toddler should put their finger next
          ctx.save();
          ctx.fillStyle = '#22C55E';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(targetPt.x, targetPt.y, 12 * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    } else {
      // Freehand mode: draw user's rainbow ink strokes
      for (let i = 0; i < drawnStrokes.length; i++) {
        const s = drawnStrokes[i];
        if (s.length < 2) continue;
        const grad = ctx.createLinearGradient(0, 0, boardSize, boardSize);
        grad.addColorStop(0, '#FF595E');
        grad.addColorStop(0.5, '#38BDF8');
        grad.addColorStop(1, '#A855F7');
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = strokeW * 0.9;
        ctx.strokeStyle = grad;
        drawStrokePolyline(s);
        ctx.restore();
      }
    }

    // Update & render sparkles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= 0.032;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    rafId = window.requestAnimationFrame(drawLoop);
  };
  rafId = window.requestAnimationFrame(drawLoop);

  return {
    setActive(nextActive: boolean) {
      active = nextActive;
      slotEl.classList.toggle('is-active-box', nextActive && !done);
    },
    revealDottedGuide,
    clear,
    checkFreehandNow() {
      evaluateFreehand(true);
    },
    destroy() {
      cancelAutoCheck();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
    },
  };
}

/**
 * Mounts an interactive TracingBoard supporting single digits (0–9)
 * and 2-box sequential tracing for 10 ([1][0]).
 */
export function mountTracingBoard(options: TracingBoardOptions): () => void {
  const { container, targetNumber, guidance, isBonusPickTrace, onComplete, onFreehandMiss } =
    options;
  const digits = splitNumberToDigits(targetNumber);
  const isTwoDigit = digits.length === 2;
  let activeBoxIdx = 0;

  container.innerHTML = `
    <div class="mp-tracing-shell ${isTwoDigit ? 'is-two-digit' : ''} ${isBonusPickTrace ? 'is-bonus-card' : ''}">
      ${
        isBonusPickTrace
          ? `<div class="mp-bonus-trace-header">
               <span class="mp-bonus-pencil">✏️</span>
               <span class="mp-bonus-num">${targetNumber}</span>
             </div>`
          : ''
      }
      <div class="mp-tracing-boxes">
        ${digits
          .map(
            (d, idx) =>
              `<div class="mp-trace-box ${idx === 0 ? 'is-active-box' : ''}" data-box-idx="${idx}" data-digit="${d}"></div>`
          )
          .join('')}
      </div>
      <div class="mp-tracing-tools">
        <button type="button" class="mp-tool-btn mp-tool-clear" aria-label="Clear board">↺</button>
        ${
          guidance !== 'full-guide'
            ? `<button type="button" class="mp-tool-btn mp-tool-hint" aria-label="Show dotted guide">💡</button>`
            : ''
        }
        ${
          guidance === 'freehand'
            ? `<button type="button" class="mp-tool-btn mp-tool-check" aria-label="Check writing">✓</button>`
            : ''
        }
      </div>
    </div>
  `;

  const boxEls = Array.from(container.querySelectorAll<HTMLElement>('.mp-trace-box'));
  const pads = boxEls.map((el, idx) =>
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
          window.setTimeout(() => onComplete(), 260);
        }
      },
    })
  );

  container.querySelector('.mp-tool-clear')?.addEventListener('click', () => {
    audioManager.playTap();
    pads[activeBoxIdx]?.clear();
  });

  container.querySelector('.mp-tool-hint')?.addEventListener('click', () => {
    pads[activeBoxIdx]?.revealDottedGuide();
  });

  container.querySelector('.mp-tool-check')?.addEventListener('click', () => {
    pads[activeBoxIdx]?.checkFreehandNow();
  });

  return () => {
    for (const pad of pads) pad.destroy();
  };
}
