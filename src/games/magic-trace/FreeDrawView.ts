import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { getStickerThumbDataUrl, renderProceduralArtwork } from './artwork';
import { MAGIC_TRACE_SHEETS, getMagicTraceSheet } from './catalog';
import {
  MAGIC_BRUSHES,
  getBrushDef,
  renderMagicBrushStroke,
} from './cosmetics';
import type { MagicBrushId, Point2D } from './types';

export interface FreeDrawViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onBackToShelf: () => void;
}

interface FreeStroke {
  brushId: MagicBrushId;
  color: string;
  sizeNorm: number;
  points: Point2D[];
}

interface PlacedSticker {
  id: number;
  artworkId: string;
  sfxVariant: number;
  x: number; // 0..1
  y: number; // 0..1
  boopAnim: number; // 0..1 bounce pulse on tap
}

type DrawHistoryItem =
  | { kind: 'stroke' }
  | { kind: 'sticker' };

const FREE_COLORS = [
  '#EF4444',
  '#FB923C',
  '#FACC15',
  '#22C55E',
  '#38BDF8',
  '#6366F1',
  '#EC4899',
  '#334155',
];

const STARTER_FREE_STICKER_SHEET_IDS = ['shape-star', 'shape-heart', 'draw-rainbow'];

/**
 * Bonus Creative Sandbox: doodle freely with all unlocked Magic Brushes
 * and stamp interactive Living Stickers that bounce & play cute SFX on tap!
 */
export function mountFreeDrawView({
  container,
  profileId,
  onBackToShelf,
}: FreeDrawViewOptions): () => void {
  const strokes: FreeStroke[] = [];
  const stickers: PlacedSticker[] = [];
  const history: DrawHistoryItem[] = [];

  let activeStroke: FreeStroke | null = null;
  let activeColor = FREE_COLORS[0];
  let chunkyBrush = false;
  let selectedStampSheetId: string | null = null;
  let stickerDrawerOpen = false;
  let nextStickerId = 1;
  let canvasW = 480;
  let canvasH = 380;
  let animTime = 0;
  let lastFrameMs = performance.now();
  let lastNoteMs = 0;
  let noteStep = 0;
  let rafId: number | null = null;

  container.innerHTML = `
    <div class="screen mt-freedraw-screen">
      <header class="mt-play-top-bar">
        <div class="mt-top-left">
          <button class="icon-btn mt-back-btn" type="button" aria-label="Back to Activities">
            ${ICONS.back}
          </button>
          <div class="mt-sheet-pill">
            <span class="mt-sheet-pill-badge">🖌️</span>
            <span class="mt-freedraw-title">Free Draw</span>
          </div>
        </div>

        <div class="mt-top-right">
          <button class="pill-btn mt-size-btn" type="button" aria-label="Brush Size">
            ●
          </button>
          <button class="pill-btn mt-stamp-toggle-btn" type="button" aria-label="Sticker Stamps">
            📔
          </button>
          <button class="icon-btn mt-undo-btn" type="button" aria-label="Undo">
            ↩️
          </button>
          <button class="icon-btn mt-clear-btn" type="button" aria-label="Clear Canvas">
            🗑️
          </button>
        </div>
      </header>

      <div class="mt-freedraw-body">
        <div class="mt-freedraw-canvas-wrap">
          <canvas class="mt-freedraw-canvas" aria-label="Free Draw Canvas"></canvas>
          <div class="mt-stamp-tray" hidden></div>
        </div>

        <div class="mt-freedraw-dock">
          <div class="mt-freedraw-brushes"></div>
          <div class="mt-freedraw-colors"></div>
        </div>
      </div>
    </div>
  `;

  const canvasWrap = container.querySelector<HTMLElement>('.mt-freedraw-canvas-wrap')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.mt-freedraw-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const stampTrayEl = container.querySelector<HTMLElement>('.mt-stamp-tray')!;
  const brushesEl = container.querySelector<HTMLElement>('.mt-freedraw-brushes')!;
  const colorsEl = container.querySelector<HTMLElement>('.mt-freedraw-colors')!;
  const sizeBtn = container.querySelector<HTMLButtonElement>('.mt-size-btn')!;
  const stampToggleBtn = container.querySelector<HTMLButtonElement>('.mt-stamp-toggle-btn')!;

  const syncToolbar = () => {
    const mt = appStore.getProfile(profileId).magicTrace;
    const brushDef = getBrushDef(mt.selectedBrushId);

    sizeBtn.textContent = chunkyBrush ? '⬤' : '●';
    stampToggleBtn.classList.toggle('is-active', stickerDrawerOpen || selectedStampSheetId !== null);
    stampTrayEl.hidden = !stickerDrawerOpen;

    brushesEl.innerHTML = MAGIC_BRUSHES.map((b) => {
      const unlocked = mt.unlockedBrushIds.includes(b.id);
      const selected = selectedStampSheetId === null && mt.selectedBrushId === b.id;
      return `
        <button
          class="mt-tool-btn ${selected ? 'is-selected' : ''} ${unlocked ? '' : 'is-locked'}"
          type="button"
          data-brush="${b.id}"
          style="background: ${unlocked ? b.swatchGradient : '#E2E8F0'}"
          aria-label="${b.label}"
          title="${b.label}"
        >
          <span>${unlocked ? b.emoji : '🎁'}</span>
        </button>
      `;
    }).join('');

    colorsEl.hidden = !brushDef.tintable || selectedStampSheetId !== null;
    colorsEl.innerHTML = FREE_COLORS.map((col) => {
      const active = activeColor === col;
      return `
        <button
          class="mt-color-dot ${active ? 'is-selected' : ''}"
          type="button"
          data-color="${col}"
          style="background: ${col}"
          aria-label="Color ${col}"
        ></button>
      `;
    }).join('');

    brushesEl.querySelectorAll<HTMLButtonElement>('.mt-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.brush!;
        const unlocked = appStore.getProfile(profileId).magicTrace.unlockedBrushIds.includes(id);
        if (unlocked) {
          audioManager.playTap();
          selectedStampSheetId = null;
          stickerDrawerOpen = false;
          appStore.setMagicTraceBrush(profileId, id);
          syncToolbar();
        } else {
          audioManager.playWrongBoop();
          btn.classList.remove('is-wiggle');
          void btn.offsetWidth;
          btn.classList.add('is-wiggle');
        }
      });
    });

    colorsEl.querySelectorAll<HTMLButtonElement>('.mt-color-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeColor = btn.dataset.color!;
        syncToolbar();
      });
    });

    // Populate available stamps (3 cute starter stamps + all unique completed stickers!)
    const stickerIds = Array.from(
      new Set([...STARTER_FREE_STICKER_SHEET_IDS, ...mt.completedSheetIds])
    );
    const seenArt = new Set<string>();
    const stampSheets = stickerIds
      .map((id) => getMagicTraceSheet(id))
      .filter((s) => {
        if (seenArt.has(s.artworkId)) return false;
        seenArt.add(s.artworkId);
        return true;
      });
    if (stampSheets.length === 0) {
      stampSheets.push(MAGIC_TRACE_SHEETS[0]);
    }

    stampTrayEl.innerHTML = stampSheets
      .map((s) => {
        const thumb = getStickerThumbDataUrl(s, true);
        const active = selectedStampSheetId === s.id;
        return `
          <button
            class="mt-stamp-item ${active ? 'is-selected' : ''}"
            type="button"
            data-sheet="${s.id}"
            aria-label="Stamp ${s.title}"
          >
            <img src="${thumb}" alt="" draggable="false" />
          </button>
        `;
      })
      .join('');

    stampTrayEl.querySelectorAll<HTMLButtonElement>('.mt-stamp-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.sheet!;
        const sheet = getMagicTraceSheet(sid);
        audioManager.playMagicStickerBoop(sheet.sfxVariant);
        selectedStampSheetId = selectedStampSheetId === sid ? null : sid;
        stickerDrawerOpen = false;
        syncToolbar();
      });
    });
  };

  const resize = () => {
    const rect = canvasWrap.getBoundingClientRect();
    canvasW = Math.max(260, Math.floor(rect.width || 480));
    canvasH = Math.max(220, Math.floor(rect.height || 360));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    canvas.style.width = `${canvasW}px`;
    canvas.style.height = `${canvasH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const toNormalized = (e: PointerEvent): Point2D => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    };
  };

  const findTappedSticker = (pt: Point2D): PlacedSticker | null => {
    const hitR = 0.085;
    for (let i = stickers.length - 1; i >= 0; i--) {
      const st = stickers[i];
      if (Math.hypot(pt.x - st.x, pt.y - st.y) <= hitR) {
        return st;
      }
    }
    return null;
  };

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    const pt = toNormalized(e);

    if (stickerDrawerOpen) {
      stickerDrawerOpen = false;
      syncToolbar();
    }

    if (selectedStampSheetId) {
      const sheet = getMagicTraceSheet(selectedStampSheetId);
      stickers.push({
        id: nextStickerId++,
        artworkId: sheet.artworkId,
        sfxVariant: sheet.sfxVariant,
        x: pt.x,
        y: pt.y,
        boopAnim: 1,
      });
      history.push({ kind: 'sticker' });
      audioManager.playMagicStickerBoop(sheet.sfxVariant);
      return;
    }

    // Check if child tapped directly on an existing Living Sticker to make it bounce!
    const existing = findTappedSticker(pt);
    if (existing) {
      existing.boopAnim = 1;
      audioManager.playMagicStickerBoop(existing.sfxVariant);
    }

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }

    const mt = appStore.getProfile(profileId).magicTrace;
    activeStroke = {
      brushId: mt.selectedBrushId as MagicBrushId,
      color: activeColor,
      sizeNorm: chunkyBrush ? 0.068 : 0.04,
      points: [pt],
    };
    strokes.push(activeStroke);
    history.push({ kind: 'stroke' });
    audioManager.playTraceNote(noteStep++);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activeStroke) return;
    e.preventDefault();
    const pt = toNormalized(e);
    const prev = activeStroke.points[activeStroke.points.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 0.008) {
      activeStroke.points.push(pt);
      const now = performance.now();
      if (now - lastNoteMs >= 110) {
        lastNoteMs = now;
        audioManager.playTraceNote(noteStep++);
      }
    }
  };

  const onPointerUp = () => {
    activeStroke = null;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  container.querySelector('.mt-back-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToShelf();
  });

  sizeBtn.addEventListener('click', () => {
    audioManager.playTap();
    chunkyBrush = !chunkyBrush;
    syncToolbar();
  });

  stampToggleBtn.addEventListener('click', () => {
    audioManager.playTap();
    if (selectedStampSheetId && !stickerDrawerOpen) {
      selectedStampSheetId = null;
      stickerDrawerOpen = false;
    } else {
      stickerDrawerOpen = !stickerDrawerOpen;
    }
    syncToolbar();
  });

  container.querySelector('.mt-undo-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    const last = history.pop();
    if (last?.kind === 'stroke') strokes.pop();
    else if (last?.kind === 'sticker') stickers.pop();
  });

  container.querySelector('.mt-clear-btn')?.addEventListener('click', () => {
    audioManager.playRevealWhoosh();
    strokes.length = 0;
    stickers.length = 0;
    history.length = 0;
  });

  syncToolbar();
  resize();

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  ro?.observe(canvasWrap);
  const unsub = appStore.subscribe(() => syncToolbar());

  const frame = (now: number) => {
    const dt = Math.min(0.06, Math.max(0.001, (now - lastFrameMs) / 1000));
    lastFrameMs = now;
    animTime += dt;

    // Warm paper backdrop
    ctx.clearRect(0, 0, canvasW, canvasH);
    const bg = ctx.createLinearGradient(0, 0, 0, canvasH);
    bg.addColorStop(0, '#FFFDF7');
    bg.addColorStop(1, '#FFF7EA');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvasW, canvasH);

    const minDim = Math.min(canvasW, canvasH);

    // Draw all Magic Brush strokes
    for (const st of strokes) {
      const pxPts = st.points.map((p) => ({ x: p.x * canvasW, y: p.y * canvasH }));
      renderMagicBrushStroke(ctx, pxPts, st.brushId, Math.max(10, st.sizeNorm * minDim), animTime, st.color);
    }

    // Draw stamped Living Stickers
    const stickerSize = Math.max(66, Math.min(112, minDim * 0.22));
    for (const st of stickers) {
      if (st.boopAnim > 0) {
        st.boopAnim = Math.max(0, st.boopAnim - dt * 2.4);
      }
      const bounce = st.boopAnim > 0 ? 1 + Math.sin(st.boopAnim * Math.PI) * 0.28 : 1;
      ctx.save();
      ctx.translate(st.x * canvasW, st.y * canvasH);
      ctx.scale(bounce, bounce);
      ctx.translate(-stickerSize * 0.5, -stickerSize * 0.5);
      renderProceduralArtwork(ctx, st.artworkId, stickerSize, animTime + st.id, { animate: true });
      ctx.restore();
    }

    rafId = window.requestAnimationFrame(frame);
  };
  rafId = window.requestAnimationFrame(frame);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    ro?.disconnect();
    unsub();
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
  };
}
