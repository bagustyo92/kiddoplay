import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { JellyBlocksEngine } from './engine';
import { CONTROL_ICONS, OBJECT_ICONS, resultSceneSvg, speedSvg, timerSvg } from './icons';
import { getMoodForScore } from './pieces';
import { JellyRenderer, type PlacementDragRenderState } from './renderer';
import { mountStudio } from './studio';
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
  const pad = (act: string, label: string, icon: string): string =>
    `<button class="jb-pad jb-pad-${act}" type="button" aria-label="${label}">${icon}</button>`;

  container.innerHTML = `
    <div class="jb-root jb-play jb-play-${mode}" data-mood="morning">
      <div class="jb-mood jb-mood-sunset"></div>
      <div class="jb-mood jb-mood-starry"></div>
      <div class="jb-mood jb-mood-rainbow"></div>
      <canvas class="jb-studio" aria-hidden="true"></canvas>
      <header class="jb-hud">
        <button class="jb-btn" type="button" data-act="back" aria-label="Back to modes">${CONTROL_ICONS.back}</button>
        <div class="jb-plate">
          <div class="jb-count" role="group" aria-label="Score">
            <span class="jb-count-icon">${OBJECT_ICONS.star}</span><b class="jb-score">0</b>
          </div>
          ${
            mode === 'placement'
              ? `<div class="jb-count jb-clock" role="group" aria-label="Time left">
                  <span class="jb-count-icon">${timerSvg(1)}</span><b>${formatClock(timerPreset)}</b>
                </div>`
              : `<div class="jb-count jb-speed" role="group" aria-label="Speed">
                  <span class="jb-count-icon jb-speed-animal">${speedSvg(speedPreset)}</span>
                  <span class="jb-count-icon jb-speed-snow">${OBJECT_ICONS.snow}</span><b>1</b>
                </div>`
          }
          <div class="jb-fever" role="img" aria-label="Rainbow meter">
            <span class="jb-fever-track"><span class="jb-fever-fill"></span></span>
            <span class="jb-fever-icon">${OBJECT_ICONS.rainbow}</span>
          </div>
        </div>
        <button class="jb-btn jb-hint" type="button" data-act="hint" aria-label="Hint">${OBJECT_ICONS.hand}</button>
        <button class="jb-btn" type="button" data-act="sound" aria-label="Sound"></button>
      </header>
      <div class="jb-stage">
        <canvas class="jb-canvas" role="img" aria-label="${mode === 'falling' ? 'Falling jelly' : 'Jelly tray'}"></canvas>
      </div>
      ${
        mode === 'falling'
          ? `<div class="jb-pads jb-pads-start">
              ${pad('left', 'Move left', CONTROL_ICONS.left)}${pad('rotate', 'Turn', CONTROL_ICONS.rotate)}
            </div>
            <div class="jb-pads jb-pads-end">
              ${pad('drop', 'Drop', CONTROL_ICONS.drop)}${pad('right', 'Move right', CONTROL_ICONS.right)}
            </div>`
          : ''
      }
      <div class="jb-end-layer"></div>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const rootEl = find<HTMLElement>('.jb-play');
  const stageEl = find<HTMLElement>('.jb-stage');
  const canvas = find<HTMLCanvasElement>('.jb-canvas');
  const scoreEl = find<HTMLElement>('.jb-score');
  const clockEl = container.querySelector<HTMLElement>('.jb-clock');
  const speedEl = container.querySelector<HTMLElement>('.jb-speed');
  const feverEl = find<HTMLElement>('.jb-fever');
  const feverFillEl = find<HTMLElement>('.jb-fever-fill');
  const hintBtn = find<HTMLButtonElement>('[data-act="hint"]');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const endLayerEl = find<HTMLElement>('.jb-end-layer');

  let destroyed = false;
  let dragState: PlacementDragRenderState | null = null;
  let activePointerId: number | null = null;
  let releaseFocus: (() => void) | null = null;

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

  const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new JellyRenderer(canvas, engine, getTheme() === 'dark', calmQuery.matches);

  const resizeCanvas = () => {
    const rect = stageEl.getBoundingClientRect();
    renderer.resize(Math.max(240, Math.floor(rect.width)), Math.max(240, Math.floor(rect.height)));
    renderer.render(dragState);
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

    const stars = [1, 2, 3]
      .map((n) =>
        n <= summary.starsEarned
          ? `<span class="jb-end-star is-earned" style="animation-delay: ${0.15 + n * 0.14}s">${OBJECT_ICONS.star}</span>`
          : `<span class="jb-end-star">${OBJECT_ICONS.starHollow}</span>`
      )
      .join('');

    endLayerEl.innerHTML = `
      <div class="modal-backdrop jb-veil">
        <div class="jb-dialog" role="dialog" aria-modal="true" aria-label="Game complete" tabindex="-1">
          <div class="jb-end-scene">${resultSceneSvg(summary.endedBy === 'time_up')}</div>
          <div class="jb-end-stars" role="img" aria-label="${summary.starsEarned} of 3 stars">${stars}</div>
          <div class="jb-end-score" role="group" aria-label="Score">${summary.score}</div>
          <div class="jb-end-best${isNewHighScore ? ' is-new' : ''}" role="group" aria-label="${isNewHighScore ? 'New best' : 'Best'}">
            <span class="jb-best-icon">${OBJECT_ICONS.crown}</span><b>${bestScore}</b>
          </div>
          <div class="jb-end-actions">
            <button class="jb-btn jb-btn-big" type="button" data-act="modes" aria-label="Choose a game">${CONTROL_ICONS.back}</button>
            <button class="jb-btn jb-btn-big jb-btn-main" type="button" data-act="replay" aria-label="Play again">${CONTROL_ICONS.replay}</button>
          </div>
        </div>
      </div>
    `;

    const leave = (action: () => void) => () => {
      audioManager.playTap();
      action();
    };
    find('[data-act="modes"]').addEventListener('click', leave(onBackToPicker));
    find('[data-act="replay"]').addEventListener('click', leave(onReplay));
    releaseFocus = holdFocus(find<HTMLElement>('.jb-dialog'), leave(onBackToPicker));
  };

  find('[data-act="back"]').addEventListener('click', () => {
    audioManager.playTap();
    onBackToPicker();
  });

  const syncSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  hintBtn.addEventListener('click', () => {
    audioManager.unlock();
    engine.triggerHintAction();
  });

  // A tapped button must not keep the focus, or the next Space would press it again instead of dropping the jelly.
  rootEl.addEventListener('mousedown', (e) => {
    if ((e.target as Element).closest('button')) e.preventDefault();
  });

  // Falling mode big tactile buttons with hold-to-repeat
  const holdTimers: number[] = [];
  const bindHoldButton = (selector: string, action: () => void, repeatMs: number | null) => {
    const btn = find<HTMLButtonElement>(selector);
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

    // Fingers and mice act on pointerdown; a click without a pointer comes from the keyboard.
    btn.addEventListener('click', (e) => {
      if (e.detail === 0) action();
    });
    btn.addEventListener('pointerup', stopHold);
    btn.addEventListener('pointercancel', stopHold);
    btn.addEventListener('pointerleave', stopHold);
  };

  if (mode === 'falling') {
    bindHoldButton('.jb-pad-left', () => engine.moveLeft(), 105);
    bindHoldButton('.jb-pad-right', () => engine.moveRight(), 105);
    bindHoldButton('.jb-pad-drop', () => engine.softDrop(), 75);
    bindHoldButton('.jb-pad-rotate', () => engine.rotate(), null);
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
    const { board, cellSize } = renderer.layout;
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
      const { traySlots } = renderer.layout;
      for (let i = 0; i < traySlots.length; i++) {
        const slot = traySlots[i];
        const piece = engine.tray[i];
        if (!piece) continue;
        // Generous hit padding around tray slot for tiny fingers
        const reach = 8;
        if (
          pt.x >= slot.x - reach &&
          pt.x <= slot.x + slot.w + reach &&
          pt.y >= slot.y - reach &&
          pt.y <= slot.y + slot.h + reach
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
    const b = renderer.layout.board;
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
      const colDelta = Math.trunc(dx / Math.max(22, renderer.layout.cellSize * 0.85));

      if (colDelta !== 0) {
        const targetCol = boardGestureStart.startCol + colDelta;
        if (engine.moveToCol(targetCol)) {
          boardGestureStart.movedCols = true;
        }
      }

      if (!boardGestureStart.swipedDown && dy > Math.max(56, renderer.layout.cellSize * 1.9) && Math.abs(dy) > Math.abs(dx) * 1.4) {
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
    if ((e.key === ' ' || e.key === 'Enter') && (e.target as Element).closest?.('button')) return;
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

  const onCalmChange = () => renderer.setCalm(calmQuery.matches);
  calmQuery.addEventListener('change', onCalmChange);
  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(stageEl);
  const unsubStore = appStore.subscribe(syncSound);
  const unsubTheme = subscribeTheme(() => {
    renderer.setTheme(getTheme() === 'dark');
    renderer.render(dragState);
  });

  const closeStudio = mountStudio(find<HTMLCanvasElement>('.jb-studio'), rootEl);

  syncSound();
  resizeCanvas();

  const seen = { score: 0, clock: '', dial: 12, level: 1, slow: false, urgent: false, fever: -1, feverOn: false, hint: false };
  let mood = 'morning';

  /** Touches the page only where a value changed since the last frame. */
  const syncHud = () => {
    if (engine.score !== seen.score) {
      seen.score = engine.score;
      scoreEl.textContent = String(engine.score);
    }
    if (clockEl) {
      const clock = formatClock(engine.timeRemaining);
      if (clock !== seen.clock) {
        seen.clock = clock;
        clockEl.lastElementChild!.textContent = clock;
      }
      const dial = Math.max(0, Math.ceil((engine.timeRemaining / timerPreset) * 12));
      if (dial !== seen.dial) {
        seen.dial = dial;
        clockEl.firstElementChild!.innerHTML = timerSvg(dial / 12);
      }
      const urgent = engine.timeRemaining <= 10 && engine.timeRemaining > 0;
      if (urgent !== seen.urgent) clockEl.classList.toggle('is-urgent', (seen.urgent = urgent));
    }
    if (speedEl) {
      if (engine.speedLevel !== seen.level) {
        seen.level = engine.speedLevel;
        speedEl.lastElementChild!.textContent = String(engine.speedLevel);
      }
      if (engine.isSnowSlowActive !== seen.slow) speedEl.classList.toggle('is-slow', (seen.slow = engine.isSnowSlowActive));
    }
    const fever = engine.isFeverActive ? Math.max(0, engine.feverRemaining / 10) : engine.feverCharge / 100;
    if (fever !== seen.fever) {
      seen.fever = fever;
      feverFillEl.style.transform = `translateX(${((fever - 1) * 100).toFixed(1)}%)`;
    }
    if (engine.isFeverActive !== seen.feverOn) feverEl.classList.toggle('is-on', (seen.feverOn = engine.isFeverActive));
    const hint = engine.activeHint !== null;
    if (hint !== seen.hint) hintBtn.classList.toggle('is-ready', (seen.hint = hint));
    const nextMood = getMoodForScore(engine.score, engine.isFeverActive).id;
    if (nextMood !== mood) rootEl.dataset.mood = mood = nextMood;
  };

  /** Seconds that the last crumbs still fall behind the result card. Then the loop stops. */
  let afterglow = 2.5;
  let rafId = 0;
  let lastTs = performance.now();

  const tick = (now: number) => {
    if (destroyed) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;

    engine.step(dt);
    syncHud();
    if (engine.gameOver) {
      dragState = null;
      afterglow -= dt;
      if (afterglow <= 0) {
        renderer.setCalm(true);
        renderer.render(null);
        return;
      }
    }
    renderer.render(dragState);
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
    calmQuery.removeEventListener('change', onCalmChange);
    resizeObserver.disconnect();
    unsubStore();
    unsubTheme();
    releaseFocus?.();
    renderer.destroy();
    closeStudio();
  };
}
