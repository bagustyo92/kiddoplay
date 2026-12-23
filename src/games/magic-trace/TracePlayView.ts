import { audioManager } from '../../core/audio';
import { MAGIC_TRACE_CHEST_CADENCE, appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { openChestModal } from './ChestModal';
import { getMagicTraceSheet, getNextSheetId, pickSurpriseSheetId } from './catalog';
import { CHARACTER_GUIDES, CHEST_UNLOCK_ORDER, MAGIC_BRUSHES } from './cosmetics';
import {
  createMagicTraceEngine,
  handleEnginePointerDown,
  handleEnginePointerMove,
  handleEnginePointerUp,
  tickMagicTraceEngine,
  type PointerStepEvent,
} from './engine';
import { MGC_ICONS, boxArt, paintBrushArt } from './icons';
import { MagicTraceRenderer } from './renderer';
import { stickerImage } from './stage';
import { toolButton, trayCrayon, trayGuide } from './tools';
import type { CharacterGuideId, MagicBrushId, Point2D } from './types';

export interface TracePlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  sheetId: string;
  onBackToShelf: () => void;
  onSelectSheet: (sheetId: string) => void;
}

/** One sheet of paper on the desk: trace it, join its dots, or rub its colours free. */
export function mountTracePlayView({
  container,
  profileId,
  sheetId,
  onBackToShelf,
  onSelectSheet,
}: TracePlayViewOptions): () => void {
  const sheet = getMagicTraceSheet(sheetId);
  const written = sheet.category === 'uppercase' || sheet.category === 'lowercase' || sheet.category === 'numbers';

  let engine = createMagicTraceEngine({
    sheet,
    trackWidth: appStore.getState().magicTraceTrackWidth,
  });
  const renderer = new MagicTraceRenderer(
    getTheme() === 'dark',
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  let completionRecorded = false;
  let rafId: number | null = null;
  let chestTimer: number | null = null;
  let closeChest: (() => void) | null = null;
  let lastFrameMs = performance.now();
  let lastNoteMs = 0;
  let lastScrubMs = 0;
  let balloonPopCount = 0;

  container.innerHTML = `
    <div class="mgc-root mgc-desk mgc-play">
      <header class="mgc-bar">
        <button class="mgc-btn" type="button" data-do="back" aria-label="Back to sheets">${MGC_ICONS.back}</button>
        <div class="mgc-label">${written ? sheet.badge : ''}</div>
        <span class="mgc-gap"></span>
        <div class="mgc-chest" role="img">
          <span class="mgc-chest-art">${boxArt()}</span>
          ${'<i class="mgc-pip"></i>'.repeat(MAGIC_TRACE_CHEST_CADENCE)}
        </div>
        <button class="mgc-btn" type="button" data-do="replay" aria-label="Start again">${MGC_ICONS.replay}</button>
        <button class="mgc-btn" type="button" data-do="surprise" aria-label="Surprise sheet">${MGC_ICONS.dice}</button>
      </header>
      <main class="mgc-work">
        <div class="mgc-board">
          <div class="mgc-sheet">
            <canvas role="img" aria-label="${sheet.title}"></canvas>
            <div class="mgc-rub" hidden>${paintBrushArt()}</div>
          </div>
        </div>
        <div class="mgc-after" hidden>
          <button class="mgc-btn mgc-btn--big" type="button" data-do="replay" aria-label="Play again">${MGC_ICONS.replay}</button>
          <button class="mgc-btn mgc-btn--big mgc-btn--main" type="button" data-do="next" aria-label="Next sheet">${MGC_ICONS.next}</button>
          <button class="mgc-btn mgc-btn--big" type="button" data-do="surprise" aria-label="Another surprise">${MGC_ICONS.dice}</button>
        </div>
        <aside class="mgc-tray mgc-tray--play">
          <div class="mgc-tools mgc-tools--brush" role="group" aria-label="Brushes"></div>
          <div class="mgc-tools mgc-tools--guide" role="group" aria-label="Friends"></div>
        </aside>
      </main>
    </div>
  `;

  const root = container.querySelector<HTMLElement>('.mgc-play')!;
  const board = root.querySelector<HTMLElement>('.mgc-board')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.mgc-sheet canvas')!;
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const rubHint = root.querySelector<HTMLElement>('.mgc-rub')!;
  const after = root.querySelector<HTMLElement>('.mgc-after')!;
  const chest = root.querySelector<HTMLElement>('.mgc-chest')!;
  if (!written) root.querySelector('.mgc-label')!.append(stickerImage(sheet.artworkId, 88));

  const progress = () => appStore.getProfile(profileId).magicTrace;

  const brushes = MAGIC_BRUSHES.map((b) =>
    toolButton(root.querySelector('.mgc-tools--brush')!, {
      id: b.id,
      kind: 'brush',
      label: b.label,
      image: () => trayCrayon(b.id),
      onPick: () => {
        const unlocked = progress().unlockedBrushIds.includes(b.id);
        if (unlocked) {
          audioManager.playTap();
          appStore.setMagicTraceBrush(profileId, b.id);
        } else {
          audioManager.playWrongBoop();
        }
        return unlocked;
      },
    })
  );
  const guides = CHARACTER_GUIDES.map((g) =>
    toolButton(root.querySelector('.mgc-tools--guide')!, {
      id: g.id,
      kind: 'guide',
      label: g.label,
      image: () => trayGuide(g.id),
      onPick: () => {
        const unlocked = progress().unlockedGuideIds.includes(g.id);
        if (unlocked) {
          audioManager.playTap();
          appStore.setMagicTraceGuide(profileId, g.id);
        } else {
          audioManager.playWrongBoop();
        }
        return unlocked;
      },
    })
  );

  const syncTools = () => {
    const mt = progress();
    // The parent settings can change the track width while a sheet is open.
    engine.trackWidth = appStore.getState().magicTraceTrackWidth;
    chest.setAttribute('aria-label', `Surprise box, ${mt.chestProgress} of ${MAGIC_TRACE_CHEST_CADENCE}`);
    chest.querySelectorAll('.mgc-pip').forEach((pip, i) => pip.classList.toggle('is-on', i < mt.chestProgress));
    for (const b of brushes) b.sync(mt.unlockedBrushIds.includes(b.id), mt.selectedBrushId === b.id);
    for (const g of guides) g.sync(mt.unlockedGuideIds.includes(g.id), mt.selectedGuideId === g.id);
  };

  const syncPhase = () => {
    rubHint.hidden = engine.phase !== 'magic-reveal' || engine.isPointerDown;
    after.hidden = engine.phase !== 'celebrating';
  };

  const resize = () => {
    const raw = Math.floor(Math.min(board.clientWidth || 340, board.clientHeight || 340));
    const size = Math.max(220, Math.min(680, raw));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderer.resize(size, dpr);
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
      renderer.spawnPopBurst(ev.balloonPopped, ev.balloonPopped.color);
      return;
    }

    if (ev.dotConnected && ev.dotPoint) {
      audioManager.playTraceStrokeDone(engine.connectedDots);
      renderer.spawnSparkles(ev.dotPoint, 10, sheet.accent);
    } else if (ev.strokeCompleted && ev.snappedPoint) {
      audioManager.playTraceStrokeDone(engine.strokeIndex);
      renderer.spawnSparkles(ev.snappedPoint, 14, sheet.accent);
    } else if (ev.advanced && ev.snappedPoint && ev.scrubCellsAdded === 0) {
      if (now - lastNoteMs >= 72) {
        lastNoteMs = now;
        audioManager.playTraceNote(engine.noteStep);
        renderer.spawnSparkles(ev.snappedPoint, 3);
      }
    }

    if (ev.scrubCellsAdded > 0 && ev.snappedPoint) {
      if (now - lastScrubMs >= 80) {
        lastScrubMs = now;
        audioManager.playMagicScrub(engine.noteStep);
        renderer.spawnSparkles(ev.snappedPoint, 4);
      }
    }

    if (ev.enteredMagicReveal) {
      audioManager.playRevealWhoosh();
      renderer.spawnConfetti(20);
      syncPhase();
    }

    if (ev.sheetCompleted && !completionRecorded) {
      completionRecorded = true;
      audioManager.playTraceCelebrate();
      renderer.spawnConfetti(56);
      syncPhase();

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
    const hadFocus = after.contains(document.activeElement);
    syncPhase();
    if (hadFocus) root.querySelector<HTMLElement>('.mgc-bar [data-do="replay"]')?.focus({ preventScroll: true });
  };

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer
    }
    processEvent(handleEnginePointerDown(engine, toNormalized(e)));
    syncPhase();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!engine.isPointerDown) return;
    e.preventDefault();
    processEvent(handleEnginePointerMove(engine, toNormalized(e)));
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!engine.isPointerDown) return;
    e.preventDefault();
    handleEnginePointerUp(engine);
    syncPhase();
  };

  const onClick = (e: MouseEvent) => {
    const action = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do;
    if (!action) return;
    audioManager.playTap();
    if (action === 'back') onBackToShelf();
    else if (action === 'replay') resetSheet();
    else if (action === 'next') onSelectSheet(getNextSheetId(sheet.id));
    else if (action === 'surprise') onSelectSheet(pickSurpriseSheetId(sheet.id, progress().completedSheetIds));
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  root.addEventListener('click', onClick);

  syncTools();
  syncPhase();
  resize();

  const observer = new ResizeObserver(resize);
  observer.observe(board);
  const unsubStore = appStore.subscribe(syncTools);
  const unsubTheme = subscribeTheme((mode) => renderer.setDark(mode === 'dark'));

  const frame = (now: number) => {
    const elapsed = Math.min(0.06, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    tickMagicTraceEngine(engine, elapsed);
    const mt = progress();
    renderer.render(ctx, engine, mt.selectedBrushId as MagicBrushId, mt.selectedGuideId as CharacterGuideId, elapsed);
    rafId = window.requestAnimationFrame(frame);
  };
  rafId = window.requestAnimationFrame(frame);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    if (chestTimer !== null) window.clearTimeout(chestTimer);
    closeChest?.();
    observer.disconnect();
    unsubStore();
    unsubTheme();
    renderer.release();
    canvas.width = 0;
    canvas.height = 0;
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    root.removeEventListener('click', onClick);
  };
}
