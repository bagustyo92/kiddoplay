import { audioManager } from '../../core/audio';
import { MAGIC_TRACE_CHEST_CADENCE, appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { openChestModal } from './ChestModal';
import {
  getCategoryDef,
  getMagicTraceSheet,
  getNextSheetId,
  pickSurpriseSheetId,
} from './catalog';
import {
  CHARACTER_GUIDES,
  CHEST_UNLOCK_ORDER,
  MAGIC_BRUSHES,
} from './cosmetics';
import {
  createMagicTraceEngine,
  handleEnginePointerDown,
  handleEnginePointerMove,
  handleEnginePointerUp,
  tickMagicTraceEngine,
  type PointerStepEvent,
} from './engine';
import { MagicTraceRenderer } from './renderer';
import type { CharacterGuideId, MagicBrushId, Point2D } from './types';

export interface TracePlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  sheetId: string;
  onBackToShelf: () => void;
  onSelectSheet: (sheetId: string) => void;
}

/**
 * Interactive Guided Tracing, Connect-the-Dots & Magic Paint Reveal Gameplay View.
 */
export function mountTracePlayView({
  container,
  profileId,
  sheetId,
  onBackToShelf,
  onSelectSheet,
}: TracePlayViewOptions): () => void {
  const sheet = getMagicTraceSheet(sheetId);
  const catDef = getCategoryDef(sheet.category);

  let engine = createMagicTraceEngine({
    sheet,
    trackWidth: appStore.getState().magicTraceTrackWidth,
  });
  const renderer = new MagicTraceRenderer();

  let completionRecorded = false;
  let rafId: number | null = null;
  let chestTimer: number | null = null;
  let closeChest: (() => void) | null = null;
  let lastFrameMs = performance.now();
  let lastNoteMs = 0;
  let lastScrubMs = 0;
  let boardSize = 360;
  let balloonPopCount = 0;

  container.innerHTML = `
    <div class="screen mt-play-screen" style="--mt-accent: ${sheet.accent}; --mt-cat-bg: ${catDef.softBg}">
      <header class="mt-play-top-bar">
        <div class="mt-top-left">
          <button class="icon-btn mt-back-btn" type="button" aria-label="Back to Activities">
            ${ICONS.back}
          </button>
          <div class="mt-sheet-pill">
            <span class="mt-sheet-pill-badge">${sheet.badge}</span>
            <span class="mt-sheet-pill-cat">${catDef.emoji}</span>
          </div>
        </div>

        <div class="mt-top-right">
          <div class="mt-chest-pill mt-play-chest-pill" title="Surprise Chest">
            <span aria-hidden="true">🎁</span>
            <span class="mt-chest-count">0/${MAGIC_TRACE_CHEST_CADENCE}</span>
          </div>
          <button class="icon-btn mt-replay-top-btn" type="button" aria-label="Restart Sheet">
            🔄
          </button>
          <button class="pill-btn mt-surprise-top-btn" type="button" aria-label="Surprise Sheet">
            🎲
          </button>
        </div>
      </header>

      <div class="mt-play-body">
        <div class="mt-stage-column">
          <div class="mt-canvas-frame">
            <canvas class="mt-canvas" aria-label="${sheet.title}"></canvas>
            <div class="mt-reveal-hint-pill" hidden>
              <span class="mt-reveal-hand" aria-hidden="true">🖌️✨</span>
            </div>
          </div>

          <div class="mt-celebrate-bar" hidden>
            <button class="pill-btn mt-celeb-replay" type="button" aria-label="Play Again">
              🔄
            </button>
            <button class="pill-btn mt-celeb-next" type="button" aria-label="Next Activity">
              <span>Next</span>
              <span aria-hidden="true">➡️</span>
            </button>
            <button class="pill-btn mt-celeb-surprise" type="button" aria-label="Surprise Activity">
              🎲
            </button>
          </div>
        </div>

        <aside class="mt-tool-dock" aria-label="Magic Brushes and Guides">
          <div class="mt-dock-group">
            <div class="mt-dock-label" aria-hidden="true">🖌️</div>
            <div class="mt-dock-items mt-brush-list"></div>
          </div>
          <div class="mt-dock-divider" aria-hidden="true"></div>
          <div class="mt-dock-group">
            <div class="mt-dock-label" aria-hidden="true">⭐</div>
            <div class="mt-dock-items mt-guide-list"></div>
          </div>
        </aside>
      </div>
    </div>
  `;

  const canvasFrame = container.querySelector<HTMLElement>('.mt-canvas-frame')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.mt-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const revealHintPill = container.querySelector<HTMLElement>('.mt-reveal-hint-pill')!;
  const celebrateBar = container.querySelector<HTMLElement>('.mt-celebrate-bar')!;
  const chestCountEl = container.querySelector<HTMLElement>('.mt-chest-count')!;
  const brushListEl = container.querySelector<HTMLElement>('.mt-brush-list')!;
  const guideListEl = container.querySelector<HTMLElement>('.mt-guide-list')!;

  const syncDockAndHeader = () => {
    const state = appStore.getState();
    const mt = state.profiles[profileId].magicTrace;

    // Keep track width live if Parent Gate updated it
    engine.trackWidth = state.magicTraceTrackWidth;

    chestCountEl.textContent = `${mt.chestProgress}/${MAGIC_TRACE_CHEST_CADENCE}`;

    brushListEl.innerHTML = MAGIC_BRUSHES.map((b) => {
      const unlocked = mt.unlockedBrushIds.includes(b.id);
      const selected = mt.selectedBrushId === b.id;
      return `
        <button
          class="mt-tool-btn ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}"
          type="button"
          data-brush="${b.id}"
          style="background: ${unlocked ? b.swatchGradient : '#E2E8F0'}"
          aria-label="${b.label}${unlocked ? '' : ' (Locked)'}"
          title="${b.label}"
        >
          <span>${unlocked ? b.emoji : '🎁'}</span>
        </button>
      `;
    }).join('');

    guideListEl.innerHTML = CHARACTER_GUIDES.map((g) => {
      const unlocked = mt.unlockedGuideIds.includes(g.id);
      const selected = mt.selectedGuideId === g.id;
      return `
        <button
          class="mt-tool-btn ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}"
          type="button"
          data-guide="${g.id}"
          style="background: ${unlocked ? g.softBg : '#E2E8F0'}; border-color: ${selected ? g.accent : 'transparent'}"
          aria-label="${g.label}${unlocked ? '' : ' (Locked)'}"
          title="${g.label}"
        >
          <span>${unlocked ? g.emoji : '🎁'}</span>
        </button>
      `;
    }).join('');

    brushListEl.querySelectorAll<HTMLButtonElement>('.mt-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.brush!;
        const unlocked = appStore.getProfile(profileId).magicTrace.unlockedBrushIds.includes(id);
        if (unlocked) {
          audioManager.playTap();
          appStore.setMagicTraceBrush(profileId, id);
        } else {
          audioManager.playWrongBoop();
          btn.classList.remove('is-wiggle');
          void btn.offsetWidth;
          btn.classList.add('is-wiggle');
        }
      });
    });

    guideListEl.querySelectorAll<HTMLButtonElement>('.mt-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.guide!;
        const unlocked = appStore.getProfile(profileId).magicTrace.unlockedGuideIds.includes(id);
        if (unlocked) {
          audioManager.playTap();
          appStore.setMagicTraceGuide(profileId, id);
        } else {
          audioManager.playWrongBoop();
          btn.classList.remove('is-wiggle');
          void btn.offsetWidth;
          btn.classList.add('is-wiggle');
        }
      });
    });
  };

  const syncPhaseUi = () => {
    revealHintPill.hidden = engine.phase !== 'magic-reveal';
    celebrateBar.hidden = engine.phase !== 'celebrating';
  };

  const resize = () => {
    const rect = canvasFrame.getBoundingClientRect();
    const raw = Math.floor(Math.min(rect.width || 340, rect.height || 340));
    boardSize = Math.max(220, Math.min(680, raw));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(boardSize * dpr);
    canvas.height = Math.round(boardSize * dpr);
    canvas.style.width = `${boardSize}px`;
    canvas.style.height = `${boardSize}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const toNormalized = (e: PointerEvent): Point2D => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const processEvent = (ev: PointerStepEvent) => {
    const now = performance.now();

    if (ev.balloonPopped) {
      balloonPopCount += 1;
      audioManager.playBalloonPop(balloonPopCount);
      renderer.spawnPopBurst(
        { x: ev.balloonPopped.x, y: ev.balloonPopped.y },
        boardSize,
        ev.balloonPopped.color
      );
      return;
    }

    if (ev.dotConnected && ev.dotPoint) {
      audioManager.playTraceStrokeDone(engine.connectedDots);
      renderer.spawnSparkles(ev.dotPoint, boardSize, 10, sheet.accent);
    } else if (ev.strokeCompleted && ev.snappedPoint) {
      audioManager.playTraceStrokeDone(engine.strokeIndex);
      renderer.spawnSparkles(ev.snappedPoint, boardSize, 14, sheet.accent);
    } else if (ev.advanced && ev.snappedPoint && ev.scrubCellsAdded === 0) {
      if (now - lastNoteMs >= 72) {
        lastNoteMs = now;
        audioManager.playTraceNote(engine.noteStep);
        renderer.spawnSparkles(ev.snappedPoint, boardSize, 3);
      }
    }

    if (ev.scrubCellsAdded > 0 && ev.snappedPoint) {
      if (now - lastScrubMs >= 80) {
        lastScrubMs = now;
        audioManager.playMagicScrub(engine.noteStep);
        renderer.spawnSparkles(ev.snappedPoint, boardSize, 4);
      }
    }

    if (ev.enteredMagicReveal) {
      audioManager.playRevealWhoosh();
      renderer.spawnConfetti(boardSize, 20);
      syncPhaseUi();
    }

    if (ev.sheetCompleted && !completionRecorded) {
      completionRecorded = true;
      audioManager.playTraceCelebrate();
      renderer.spawnConfetti(boardSize, 56);
      syncPhaseUi();

      const result = appStore.recordMagicTraceCompletion(profileId, sheet.id, CHEST_UNLOCK_ORDER);
      if (result.chestTriggered) {
        chestTimer = window.setTimeout(() => {
          chestTimer = null;
          closeChest = openChestModal({
            profileId,
            unlockedReward: result.unlockedReward,
            onClose: () => {
              closeChest = null;
            },
          });
        }, 1050);
      }
    }
  };

  const resetSheet = () => {
    audioManager.playTap();
    if (chestTimer !== null) {
      window.clearTimeout(chestTimer);
      chestTimer = null;
    }
    completionRecorded = false;
    balloonPopCount = 0;
    engine = createMagicTraceEngine({
      sheet,
      trackWidth: appStore.getState().magicTraceTrackWidth,
    });
    renderer.resetEffects();
    syncPhaseUi();
  };

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer
    }
    const ev = handleEnginePointerDown(engine, toNormalized(e));
    processEvent(ev);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!engine.isPointerDown) return;
    e.preventDefault();
    const ev = handleEnginePointerMove(engine, toNormalized(e));
    processEvent(ev);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!engine.isPointerDown) return;
    e.preventDefault();
    handleEnginePointerUp(engine);
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  container.querySelector('.mt-back-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToShelf();
  });

  container.querySelector('.mt-replay-top-btn')?.addEventListener('click', resetSheet);
  container.querySelector('.mt-celeb-replay')?.addEventListener('click', resetSheet);

  const launchSurprise = () => {
    audioManager.playTap();
    const done = appStore.getProfile(profileId).magicTrace.completedSheetIds;
    onSelectSheet(pickSurpriseSheetId(sheet.id, done));
  };

  container.querySelector('.mt-surprise-top-btn')?.addEventListener('click', launchSurprise);
  container.querySelector('.mt-celeb-surprise')?.addEventListener('click', launchSurprise);

  container.querySelector('.mt-celeb-next')?.addEventListener('click', () => {
    audioManager.playTap();
    onSelectSheet(getNextSheetId(sheet.id));
  });

  syncDockAndHeader();
  syncPhaseUi();
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  ro?.observe(canvasFrame);

  const unsub = appStore.subscribe(() => syncDockAndHeader());

  const frame = (now: number) => {
    const dt = Math.min(0.06, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    tickMagicTraceEngine(engine, dt);
    renderer.stepEffects(dt);

    const mt = appStore.getProfile(profileId).magicTrace;
    renderer.render(
      ctx,
      boardSize,
      engine,
      mt.selectedBrushId as MagicBrushId,
      mt.selectedGuideId as CharacterGuideId
    );

    rafId = window.requestAnimationFrame(frame);
  };
  rafId = window.requestAnimationFrame(frame);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (chestTimer !== null) window.clearTimeout(chestTimer);
    closeChest?.();
    ro?.disconnect();
    unsub();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
  };
}
