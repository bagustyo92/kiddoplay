import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MathPlayBackdropId, MathPlayStickerPlacement, ProfileId } from '../../core/types';
import { holdFocus } from './dialog';
import { CONTROL_ICONS, OBJECT_ICONS } from './icons';
import { getMathSticker, MATH_STICKERS, renderBackdropSvg, renderStickerShape } from './stickers';

export interface StickerWorldModalOptions {
  profileId: ProfileId;
  initialBackdrop?: MathPlayBackdropId;
  highlightStickerId?: string | null;
  onClose: () => void;
}

const BACKDROPS: ReadonlyArray<{ id: MathPlayBackdropId; label: string; sticker: string }> = [
  { id: 'meadow', label: 'Meadow', sticker: 'meadow-flower' },
  { id: 'ocean', label: 'Ocean', sticker: 'ocean-fish' },
  { id: 'space', label: 'Space', sticker: 'space-rocket' },
];

const NUDGE: Record<string, readonly [number, number]> = {
  ArrowLeft: [-4, 0],
  ArrowRight: [4, 0],
  ArrowUp: [0, -5],
  ArrowDown: [0, 5],
};

const clampX = (x: number) => Math.max(8, Math.min(92, x));
const clampY = (y: number) => Math.max(12, Math.min(88, y));

export function openStickerWorldModal({
  profileId,
  initialBackdrop,
  highlightStickerId = null,
  onClose,
}: StickerWorldModalOptions): () => void {
  appStore.markMathStickersSeen(profileId);

  const highlightDef = highlightStickerId ? getMathSticker(highlightStickerId) : null;
  let activeBackdrop: MathPlayBackdropId = initialBackdrop ?? highlightDef?.theme ?? 'meadow';
  const owned = new Set(appStore.getProfile(profileId).mathPlay.unlockedStickerIds);
  const opener = document.activeElement as HTMLElement | null;

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mp-root mp-veil';
  overlay.innerHTML = `
    <section class="mp-pinboard" role="dialog" aria-modal="true" aria-label="Sticker World" tabindex="-1">
      <header class="mp-pin-top">
        <div class="mp-tabs">
          ${BACKDROPS.map(
            (b) =>
              `<button type="button" class="mp-tab" data-backdrop="${b.id}" aria-label="${b.label}">${getMathSticker(b.sticker).renderSvg()}</button>`
          ).join('')}
        </div>
        <span class="mp-pin-count" role="img" aria-label="${owned.size} of ${MATH_STICKERS.length} stickers"><span class="mp-star">${OBJECT_ICONS.star}</span>${owned.size}/${MATH_STICKERS.length}</span>
        <button type="button" class="mp-btn" data-act="clear" aria-label="Clear scene">${CONTROL_ICONS.wipe}</button>
        <button type="button" class="mp-btn" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </header>
      <div class="mp-diorama">
        <div class="mp-diorama-scene">
          <div class="mp-diorama-bg"></div>
          <div class="mp-diorama-layer"></div>
        </div>
      </div>
      <div class="mp-tray"></div>
    </section>
  `;
  const find = <T extends HTMLElement>(selector: string): T => overlay.querySelector<T>(selector)!;
  const dialog = find('.mp-pinboard');
  const sceneEl = find('.mp-diorama-scene');
  const bgEl = find('.mp-diorama-bg');
  const layerEl = find('.mp-diorama-layer');
  const trayEl = find('.mp-tray');
  const clearBtn = find<HTMLButtonElement>('[data-act="clear"]');

  let releaseFocus = () => {};
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    overlay.remove();
    onClose();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };

  const placedHere = () =>
    appStore.getProfile(profileId).mathPlay.stickerPlacements.filter((p) => p.backdropId === activeBackdrop);

  const moveTo = (el: HTMLElement, x: number, y: number) => {
    el.style.left = `${x}%`;
    el.style.top = `${y}%`;
  };

  const save = (p: MathPlayStickerPlacement, xPct: number, yPct: number) =>
    appStore.placeMathSticker(profileId, {
      instanceId: p.instanceId,
      stickerId: p.stickerId,
      backdropId: activeBackdrop,
      xPct,
      yPct,
    });

  /** A sticker on the scene: tap it and it dances, drag it (or use the arrow keys) to move it. */
  const createPlaced = (p: MathPlayStickerPlacement): HTMLButtonElement => {
    const def = getMathSticker(p.stickerId);
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'mp-placed';
    el.dataset.instanceId = p.instanceId;
    el.setAttribute('aria-label', def.label);
    el.innerHTML = `<span>${def.renderSvg()}</span>`;
    moveTo(el, p.xPct, p.yPct);

    const dance = () => {
      audioManager.playStickerBoop(def.boopVariant);
      el.classList.remove('is-dancing');
      void el.offsetWidth;
      el.classList.add('is-dancing');
    };

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    const under = (e: PointerEvent): [number, number] => {
      const rect = sceneEl.getBoundingClientRect();
      return [
        clampX(((e.clientX - rect.left) / Math.max(1, rect.width)) * 100),
        clampY(((e.clientY - rect.top) / Math.max(1, rect.height)) * 100),
      ];
    };

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      el.classList.add('is-dragging');
    });
    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) moved = true;
      if (moved) moveTo(el, ...under(e));
    });
    const drop = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove('is-dragging');
      if (moved) {
        const [x, y] = under(e);
        audioManager.playTap();
        save(p, x, y);
      } else {
        dance();
      }
    };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);

    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dance();
        return;
      }
      const step = NUDGE[e.key];
      if (!step) return;
      e.preventDefault();
      const x = clampX(parseFloat(el.style.left) + step[0]);
      const y = clampY(parseFloat(el.style.top) + step[1]);
      moveTo(el, x, y);
      save(p, x, y);
    });
    return el;
  };

  /** Brings the scene in line with the store, touching only the stickers that came or went. */
  const showPlaced = () => {
    const placements = placedHere();
    const wanted = new Set(placements.map((p) => p.instanceId));
    const shown = new Set<string>();
    for (const el of Array.from(layerEl.children) as HTMLElement[]) {
      if (wanted.has(el.dataset.instanceId!)) shown.add(el.dataset.instanceId!);
      else el.remove();
    }
    for (const p of placements) if (!shown.has(p.instanceId)) layerEl.appendChild(createPlaced(p));
    clearBtn.disabled = placements.length === 0;
  };

  const showBackdrop = () => {
    bgEl.innerHTML = renderBackdropSvg(activeBackdrop);
    overlay.querySelectorAll<HTMLElement>('.mp-tab').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.backdrop === activeBackdrop));
    });

    // Found stickers first, and those that belong to this scene before the others.
    const rank = (id: string, theme: string) => (owned.has(id) ? 0 : 2) + (theme === activeBackdrop ? 0 : 1);
    trayEl.innerHTML = [...MATH_STICKERS]
      .sort((a, b) => rank(a.id, a.theme) - rank(b.id, b.theme))
      .map((s) =>
        owned.has(s.id)
          ? `<button type="button" class="mp-pick ${highlightStickerId === s.id ? 'is-new' : ''}" data-tray-sticker="${s.id}" aria-label="${s.label}">${s.renderSvg()}${highlightStickerId === s.id ? `<span class="mp-fresh">${OBJECT_ICONS.star}</span>` : ''}</button>`
          : `<button type="button" class="mp-pick is-locked" disabled aria-label="Locked sticker">${renderStickerShape(s.id)}</button>`
      )
      .join('');
    trayEl.scrollTop = 0;
    layerEl.replaceChildren();
    showPlaced();
  };

  find('[data-act="close"]').addEventListener('click', () => {
    audioManager.playTap();
    close();
  });

  clearBtn.addEventListener('click', () => {
    audioManager.playGentleBoing();
    appStore.clearMathStickersOnBackdrop(profileId, activeBackdrop);
    showPlaced();
    dialog.focus({ preventScroll: true });
  });

  overlay.querySelectorAll<HTMLButtonElement>('.mp-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      audioManager.playTap();
      activeBackdrop = tab.dataset.backdrop as MathPlayBackdropId;
      showBackdrop();
    });
  });

  trayEl.addEventListener('click', (e) => {
    const stickerId = (e.target as Element).closest<HTMLButtonElement>('.mp-pick:not(:disabled)')?.dataset.traySticker;
    if (!stickerId) return;
    audioManager.playStickerBoop(getMathSticker(stickerId).boopVariant);
    const xPct = 18 + Math.random() * 64;
    const yPct = 22 + Math.random() * 56;
    appStore.placeMathSticker(profileId, {
      instanceId: `st-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      stickerId,
      backdropId: activeBackdrop,
      xPct,
      yPct,
    });
    showPlaced();
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  showBackdrop();
  document.body.appendChild(overlay);
  releaseFocus = holdFocus(dialog, close);
  return close;
}
