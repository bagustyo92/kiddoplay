import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { JellyBlocksEngine } from './engine';
import { getMoodForScore } from './pieces';
import {
  computeJellyLayout,
  renderJellyCanvas,
  type JellyCanvasLayout,
  type PlacementDragRenderState,
} from './renderer';
import type { JellyBlocksMode, JellyRunSummary, SpeedPreset, TimerPreset } from './types';

export interface JellyPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  mode: JellyBlocksMode;
  speedPreset: SpeedPreset;
  timerPreset: TimerPreset;
  onBackToPicker: () => void;
  onReplay: () => void;
}

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function mountJellyPlayView({
  container,
  profileId,
  mode,
  speedPreset,
  timerPreset,
  onBackToPicker,
  onReplay,
}: JellyPlayViewOptions): () => void {
  const initialAudio = appStore.getState().audio;

  container.innerHTML = `
    <div class="screen jb-play-screen jb-mood-morning">
      <div class="top-bar jb-hud-bar">
        <div class="jb-hud-left">
          <button class="icon-btn jb-back-btn" type="button" aria-label="Back to Modes">
            ${ICONS.back}
          </button>
          <div class="jb-score-pill" aria-label="Score">
            <span class="jb-score-star">${ICONS.starFilled}</span>
            <span class="jb-score-val">0</span>
          </div>
          ${
            mode === 'placement'
              ? `<div class="jb-clock-pill" aria-label="Time Remaining">
                  <span class="jb-clock-icon">⏱</span>
                  <span class="jb-clock-val">${formatClock(timerPreset)}</span>
                </div>`
              : `<div class="jb-speed-pill" aria-label="Speed Level">
                  <span class="jb-speed-icon">⚡</span>
                  <span class="jb-speed-val">1</span>
                </div>`
          }
        </div>

        <div class="jb-fever-wrap" aria-label="Rainbow Fever">
          <span class="jb-fever-icon">🌈</span>
          <div class="jb-fever-track">
            <div class="jb-fever-fill" style="width: 0%;"></div>
          </div>
        </div>

        <div class="jb-hud-right">
          <button class="jb-hint-btn" type="button" aria-label="Hint">
            <span class="jb-hint-bulb">💡</span>
          </button>
          <button class="icon-btn jb-mute-btn" type="button" aria-label="Toggle Sound">
            ${initialAudio.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
        </div>
      </div>

      <div class="jb-stage-wrap">
        <canvas class="jb-canvas"></canvas>
      </div>

      ${
        mode === 'falling'
          ? `
        <div class="jb-controls-bar" role="group" aria-label="Block Controls">
          <button class="jb-ctrl-btn jb-ctrl-left" type="button" aria-label="Move Left">◀</button>
          <button class="jb-ctrl-btn jb-ctrl-rotate" type="button" aria-label="Rotate">↻</button>
          <button class="jb-ctrl-btn jb-ctrl-drop" type="button" aria-label="Drop">▼</button>
          <button class="jb-ctrl-btn jb-ctrl-right" type="button" aria-label="Move Right">▶</button>
        </div>
      `
          : ''
      }

      <div class="jb-end-layer"></div>
    </div>
  `;

  const screenEl = container.querySelector<HTMLElement>('.jb-play-screen')!;
  const stageEl = container.querySelector<HTMLElement>('.jb-stage-wrap')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.jb-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const scoreValEl = container.querySelector<HTMLElement>('.jb-score-val')!;
  const clockPillEl = container.querySelector<HTMLElement>('.jb-clock-pill');
  const clockValEl = container.querySelector<HTMLElement>('.jb-clock-val');
  const speedValEl = container.querySelector<HTMLElement>('.jb-speed-val');
  const feverFillEl = container.querySelector<HTMLElement>('.jb-fever-fill')!;
  const feverWrapEl = container.querySelector<HTMLElement>('.jb-fever-wrap')!;
  const hintBtnEl = container.querySelector<HTMLButtonElement>('.jb-hint-btn')!;
  const muteBtnEl = container.querySelector<HTMLButtonElement>('.jb-mute-btn')!;
  const endLayerEl = container.querySelector<HTMLElement>('.jb-end-layer')!;

  let destroyed = false;
  let layout: JellyCanvasLayout = computeJellyLayout(360, 480, mode, mode === 'falling' ? 12 : 8, 8);
  let dragState: PlacementDragRenderState | null = null;
  let activePointerId: number | null = null;

  // Falling gesture tracking
  let boardGestureStart: { x: number; y: number; startCol: number; movedCols: boolean; swipedDown: boolean } | null =
    null;

  const engine = new JellyBlocksEngine(
    { mode, speedPreset, timerPreset },
    {
      onMove: () => audioManager.playBlockMove(),
      onRotate: () => audioManager.playBlockRotate(),
      onPlace: () => audioManager.playBlockPlace(),
      onLineClear: (lines, combo) => audioManager.playLineClear(lines, combo),
      onFeverStart: () => audioManager.playFeverStart(),
      onBombPop: () => audioManager.playBombPop(),
      onSnowSlow: () => audioManager.playSnowSlow(),
      onHintShown: () => audioManager.playHintSparkle(),
      onHintAssist: () => audioManager.playPowerUp(),
      onAutoRescue: () => audioManager.playRescueMagic(),
      onTimerTick: () => audioManager.playTimerTick(),
      onGameOver: (summary) => handleGameOver(summary),
    }
  );

  const resizeCanvas = () => {
    const rect = stageEl.getBoundingClientRect();
    const cssW = Math.max(240, Math.floor(rect.width));
    const cssH = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout = computeJellyLayout(cssW, cssH, mode, engine.rows, engine.cols);
  };

  const handleGameOver = (summary: JellyRunSummary) => {
    const { isNewHighScore } = appStore.recordJellyBlocksRun(
      profileId,
      summary.mode,
      summary.score,
      summary.starsEarned
    );
    const bestScore =
      summary.mode === 'falling'
        ? appStore.getProfile(profileId).jellyBlocks.bestScoreFalling
        : appStore.getProfile(profileId).jellyBlocks.bestScorePlacement;

    if (summary.starsEarned >= 1 || isNewHighScore) {
      audioManager.playVictory();
    } else {
      audioManager.playStar(0);
    }

    const starsMarkup = [1, 2, 3]
      .map(
        (n) =>
          `<div class="jb-end-star ${n <= summary.starsEarned ? 'earned' : ''}" style="animation-delay: ${(n - 1) * 0.14}s">
            ${n <= summary.starsEarned ? ICONS.starFilled : ICONS.starEmpty}
          </div>`
      )
      .join('');

    endLayerEl.innerHTML = `
      <div class="modal-backdrop jb-end-backdrop">
        <div class="modal-card jb-end-card" role="dialog" aria-modal="true" aria-label="Game Complete">
          <div class="jb-end-emoji">${summary.endedBy === 'time_up' ? '⏰🎉' : '🌟🎉'}</div>
          <div class="jb-end-stars">${starsMarkup}</div>
          <div class="jb-end-score-row">
            <div class="jb-end-score-box">
              <span class="jb-end-score-num">${summary.score}</span>
            </div>
            <div class="jb-end-best-box ${isNewHighScore ? 'new-record' : ''}">
              <span class="jb-crown-icon">${ICONS.crown}</span>
              <span>${bestScore}</span>
            </div>
          </div>
          <div class="jb-end-actions">
            <button class="jb-big-action jb-action-modes" type="button" aria-label="Choose Mode">
              ${ICONS.home}
            </button>
            <button class="jb-big-action jb-action-replay" type="button" aria-label="Play Again">
              ${ICONS.replay}
            </button>
          </div>
        </div>
      </div>
    `;

    endLayerEl.querySelector('.jb-action-modes')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToPicker();
    });
    endLayerEl.querySelector('.jb-action-replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
  };

  // Top bar buttons
  container.querySelector('.jb-back-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToPicker();
  });

  muteBtnEl.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    muteBtnEl.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
  });

  hintBtnEl.addEventListener('click', () => {
    audioManager.unlock();
    engine.triggerHintAction();
  });

  // Falling mode big tactile buttons with hold-to-repeat
  const holdTimers: number[] = [];
  const bindHoldButton = (selector: string, action: () => void, repeatMs: number | null) => {
    const btn = container.querySelector<HTMLButtonElement>(selector);
    if (!btn) return;
    let intervalId: number | null = null;
    let timeoutId: number | null = null;

    const stopHold = () => {
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audioManager.unlock();
      action();
      if (repeatMs !== null) {
        stopHold();
        timeoutId = window.setTimeout(() => {
          intervalId = window.setInterval(() => {
            if (!destroyed) action();
          }, repeatMs);
          holdTimers.push(intervalId);
        }, 210);
        holdTimers.push(timeoutId);
      }
    });

    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointercancel', stopHold);
    btn.addEventListener('pointerleave', stopHold);
  };

  if (mode === 'falling') {
    bindHoldButton('.jb-ctrl-left', () => engine.moveLeft(), 105);
    bindHoldButton('.jb-ctrl-right', () => engine.moveRight(), 105);
    bindHoldButton('.jb-ctrl-drop', () => engine.softDrop(), 75);
    bindHoldButton('.jb-ctrl-rotate', () => engine.rotate(), null);
  }

  // Pointer helpers
  const getCanvasPoint = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const updatePlacementDragHover = (ptX: number, ptY: number) => {
    if (!dragState) return;
    dragState.pointerX = ptX;
    dragState.pointerY = ptY;

    const liftedY = ptY - dragState.liftY;
    const { board, cellSize } = layout;
    const piece = dragState.piece;

    const topLeftX = ptX - (piece.cols * cellSize) / 2;
    const topLeftY = liftedY - (piece.rows * cellSize) / 2;

    const candidateCol = Math.round((topLeftX - board.x) / cellSize);
    const candidateRow = Math.round((topLeftY - board.y) / cellSize);

    const inBoundsRange =
      candidateRow >= -1 &&
      candidateRow <= engine.rows &&
      candidateCol >= -1 &&
      candidateCol <= engine.cols;

    if (!inBoundsRange) {
      dragState.hoverRow = null;
      dragState.hoverCol = null;
      dragState.hoverValid = false;
      return;
    }

    // Small forgiving magnetic search (exact spot first, then 1-cell nudge if close)
    const offsets: Array<[number, number]> = [
      [0, 0],
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ];
    for (const [dr, dc] of offsets) {
      const r = candidateRow + dr;
      const c = candidateCol + dc;
      if (dr !== 0 || dc !== 0) {
        // Only magnetically snap if pointer center is within 0.62 cells of that neighbor
        const targetCenterX = board.x + (c + piece.cols / 2) * cellSize;
        const targetCenterY = board.y + (r + piece.rows / 2) * cellSize;
        const dist = Math.hypot(ptX - targetCenterX, liftedY - targetCenterY);
        if (dist > cellSize * 0.62) continue;
      }
      if (engine.canPlaceTrayPiece(dragState.trayIndex, r, c)) {
        dragState.hoverRow = r;
        dragState.hoverCol = c;
        dragState.hoverValid = true;
        return;
      }
    }

    dragState.hoverRow = candidateRow;
    dragState.hoverCol = candidateCol;
    dragState.hoverValid = false;
  };

  const onPointerDown = (e: PointerEvent) => {
    if (engine.gameOver) return;
    audioManager.unlock();
    const pt = getCanvasPoint(e);

    if (mode === 'placement') {
      if (engine.flyingAssist) return;
      for (let i = 0; i < layout.traySlots.length; i++) {
        const slot = layout.traySlots[i];
        const piece = engine.tray[i];
        if (!piece) continue;
        // Generous hit padding around tray slot for tiny fingers
        const pad = 8;
        if (
          pt.x >= slot.x - pad &&
          pt.x <= slot.x + slot.w + pad &&
          pt.y >= slot.y - pad &&
          pt.y <= slot.y + slot.h + pad
        ) {
          activePointerId = e.pointerId;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {
            // ignore synthetic events
          }
          const liftY = e.pointerType === 'mouse' ? 18 : 66;
          dragState = {
            trayIndex: i,
            piece,
            pointerX: pt.x,
            pointerY: pt.y,
            liftY,
            hoverRow: null,
            hoverCol: null,
            hoverValid: false,
          };
          updatePlacementDragHover(pt.x, pt.y);
          audioManager.playTap();
          return;
        }
      }
      return;
    }

    // Falling mode board gestures: drag left/right, tap rotate, deliberate swipe down
    const b = layout.board;
    if (pt.x >= b.x - 16 && pt.x <= b.x + b.w + 16 && pt.y >= b.y - 16 && pt.y <= b.y + b.h + 16) {
      if (!engine.activePiece) return;
      activePointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      boardGestureStart = {
        x: pt.x,
        y: pt.y,
        startCol: engine.activePiece.col,
        movedCols: false,
        swipedDown: false,
      };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;
    const pt = getCanvasPoint(e);

    if (mode === 'placement' && dragState) {
      updatePlacementDragHover(pt.x, pt.y);
      return;
    }

    if (mode === 'falling' && boardGestureStart && engine.activePiece) {
      const dx = pt.x - boardGestureStart.x;
      const dy = pt.y - boardGestureStart.y;
      const colDelta = Math.trunc(dx / Math.max(22, layout.cellSize * 0.85));

      if (colDelta !== 0) {
        const targetCol = boardGestureStart.startCol + colDelta;
        if (engine.moveToCol(targetCol)) {
          boardGestureStart.movedCols = true;
        }
      }

      if (!boardGestureStart.swipedDown && dy > Math.max(56, layout.cellSize * 1.9) && Math.abs(dy) > Math.abs(dx) * 1.4) {
        boardGestureStart.swipedDown = true;
        engine.hardDrop();
      }
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (activePointerId !== null && e.pointerId !== activePointerId) return;

    if (mode === 'placement' && dragState) {
      if (dragState.hoverValid && dragState.hoverRow !== null && dragState.hoverCol !== null) {
        engine.placeTrayPiece(dragState.trayIndex, dragState.hoverRow, dragState.hoverCol);
      } else {
        audioManager.playBlockMove();
      }
      dragState = null;
      activePointerId = null;
      return;
    }

    if (mode === 'falling' && boardGestureStart) {
      const pt = getCanvasPoint(e);
      const dist = Math.hypot(pt.x - boardGestureStart.x, pt.y - boardGestureStart.y);
      if (!boardGestureStart.movedCols && !boardGestureStart.swipedDown && dist < 18) {
        engine.rotate();
      }
      boardGestureStart = null;
      activePointerId = null;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (engine.gameOver) return;
    if (e.key === 'h' || e.key === 'H') {
      e.preventDefault();
      engine.triggerHintAction();
      return;
    }
    if (mode !== 'falling') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      engine.moveLeft();
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      engine.moveRight();
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'x' || e.key === 'X') {
      e.preventDefault();
      engine.rotate();
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      engine.softDrop();
    } else if (e.key === ' ') {
      e.preventDefault();
      engine.hardDrop();
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', resizeCanvas);

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => resizeCanvas())
      : null;
  resizeObserver?.observe(stageEl);

  const unsubStore = appStore.subscribe((next) => {
    muteBtnEl.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
  });

  resizeCanvas();

  // Main 60fps loop
  let rafId = 0;
  let lastTs = performance.now();
  let lastMoodId = 'morning';

  const tick = (now: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    engine.step(dt);

    // Sync HUD values
    scoreValEl.textContent = String(engine.score);

    if (clockValEl && clockPillEl) {
      clockValEl.textContent = formatClock(engine.timeRemaining);
      clockPillEl.classList.toggle('urgent', engine.timeRemaining <= 10 && engine.timeRemaining > 0);
    }
    if (speedValEl) {
      speedValEl.textContent = engine.isSnowSlowActive ? `${engine.speedLevel}❄️` : String(engine.speedLevel);
    }

    const feverPct = engine.isFeverActive
      ? Math.max(0, (engine.feverRemaining / 10) * 100)
      : engine.feverCharge;
    feverFillEl.style.width = `${feverPct.toFixed(1)}%`;
    feverWrapEl.classList.toggle('active', engine.isFeverActive);

    hintBtnEl.classList.toggle('hint-ready', engine.activeHint !== null);

    // Smooth background sky mood switch
    const mood = getMoodForScore(engine.score, engine.isFeverActive);
    if (mood.id !== lastMoodId) {
      screenEl.classList.remove(`jb-mood-${lastMoodId}`);
      screenEl.classList.add(`jb-mood-${mood.id}`);
      lastMoodId = mood.id;
    }

    renderJellyCanvas(ctx, engine, layout, dragState);
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    destroyed = true;
    window.cancelAnimationFrame(rafId);
    for (const id of holdTimers) {
      window.clearTimeout(id);
      window.clearInterval(id);
    }
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', resizeCanvas);
    resizeObserver?.disconnect();
    unsubStore();
  };
}
