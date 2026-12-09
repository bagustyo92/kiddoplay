import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MathPlayBackdropId, ProfileId } from '../../core/types';
import { getMathSticker, MATH_STICKERS, renderBackdropSvg } from './stickers';

export interface StickerWorldModalOptions {
  profileId: ProfileId;
  initialBackdrop?: MathPlayBackdropId;
  highlightStickerId?: string | null;
  onClose: () => void;
}

const BACKDROPS: Array<{ id: MathPlayBackdropId; icon: string }> = [
  { id: 'meadow', icon: '🌻' },
  { id: 'ocean', icon: '🐠' },
  { id: 'space', icon: '🚀' },
];

export function openStickerWorldModal({
  profileId,
  initialBackdrop,
  highlightStickerId = null,
  onClose,
}: StickerWorldModalOptions): () => void {
  appStore.markMathStickersSeen(profileId);

  const highlightDef = highlightStickerId ? getMathSticker(highlightStickerId) : null;
  let activeBackdrop: MathPlayBackdropId = initialBackdrop ?? highlightDef?.theme ?? 'meadow';

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mp-sticker-backdrop';

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    onClose();
  };

  const render = () => {
    const progress = appStore.getProfile(profileId).mathPlay;
    const ownedSet = new Set(progress.unlockedStickerIds);
    const placements = progress.stickerPlacements.filter((p) => p.backdropId === activeBackdrop);

    // Show unlocked stickers first (active theme first), then locked silhouettes
    const sortedStickers = [...MATH_STICKERS].sort((a, b) => {
      const aOwned = ownedSet.has(a.id) ? 0 : 1;
      const bOwned = ownedSet.has(b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const aMatch = a.theme === activeBackdrop ? 0 : 1;
      const bMatch = b.theme === activeBackdrop ? 0 : 1;
      return aMatch - bMatch;
    });

    overlay.innerHTML = `
      <div class="mp-sticker-modal" role="dialog" aria-modal="true" aria-label="Sticker World">
        <div class="mp-sticker-top">
          <div class="mp-backdrop-tabs">
            ${BACKDROPS.map(
              (b) => `
                <button
                  type="button"
                  class="mp-backdrop-tab ${activeBackdrop === b.id ? 'is-active' : ''}"
                  data-backdrop="${b.id}"
                  aria-label="${b.id}"
                >${b.icon}</button>
              `
            ).join('')}
          </div>
          <div class="mp-sticker-count-pill">⭐ ${progress.unlockedStickerIds.length} / ${MATH_STICKERS.length}</div>
          <div class="mp-sticker-top-actions">
            ${
              placements.length > 0
                ? `<button type="button" class="mp-mini-circle-btn mp-clear-scene-btn" aria-label="Clear scene">🧹</button>`
                : ''
            }
            <button type="button" class="modal-close-btn mp-sticker-close" aria-label="Close">✕</button>
          </div>
        </div>

        <div class="mp-diorama-stage" data-backdrop="${activeBackdrop}">
          <div class="mp-diorama-bg">${renderBackdropSvg(activeBackdrop)}</div>
          <div class="mp-diorama-layer">
            ${placements
              .map((p) => {
                const def = getMathSticker(p.stickerId);
                return `
                  <button
                    type="button"
                    class="mp-placed-sticker"
                    data-instance-id="${p.instanceId}"
                    data-sticker-id="${p.stickerId}"
                    style="left: ${p.xPct}%; top: ${p.yPct}%;"
                    aria-label="${def.label}"
                  >
                    ${def.renderSvg()}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="mp-sticker-tray">
          ${sortedStickers
            .map((s) => {
              const unlocked = ownedSet.has(s.id);
              const isNew = highlightStickerId === s.id;
              return `
                <button
                  type="button"
                  class="mp-tray-sticker ${unlocked ? 'is-unlocked' : 'is-locked'} ${isNew ? 'is-new-glow' : ''}"
                  data-tray-sticker="${s.id}"
                  ${unlocked ? '' : 'disabled'}
                  aria-label="${unlocked ? s.label : 'Locked sticker'}"
                >
                  ${s.renderSvg()}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.mp-sticker-close')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelector('.mp-clear-scene-btn')?.addEventListener('click', () => {
      audioManager.playGentleBoing();
      appStore.clearMathStickersOnBackdrop(profileId, activeBackdrop);
      render();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-backdrop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeBackdrop = btn.dataset.backdrop as MathPlayBackdropId;
        render();
      });
    });

    const stageEl = overlay.querySelector<HTMLElement>('.mp-diorama-stage')!;

    // Tap tray sticker -> pop onto the diorama with playful bounce!
    overlay.querySelectorAll<HTMLButtonElement>('[data-tray-sticker]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stickerId = btn.dataset.traySticker;
        if (!stickerId) return;
        const def = getMathSticker(stickerId);
        audioManager.playStickerBoop(def.boopVariant);
        const xPct = 18 + Math.random() * 64;
        const yPct = 22 + Math.random() * 56;
        appStore.placeMathSticker(profileId, {
          instanceId: `st-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          stickerId,
          backdropId: activeBackdrop,
          xPct,
          yPct,
        });
        render();
      });
    });

    // Placed stickers: tap to dance + boop, or drag freely to reposition!
    overlay.querySelectorAll<HTMLButtonElement>('.mp-placed-sticker').forEach((el) => {
      let dragging = false;
      let moved = false;
      let startX = 0;
      let startY = 0;
      const instanceId = el.dataset.instanceId!;
      const stickerId = el.dataset.stickerId!;
      const def = getMathSticker(stickerId);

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
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (!moved) return;
        const rect = stageEl.getBoundingClientRect();
        const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
        const yPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
        el.style.left = `${xPct}%`;
        el.style.top = `${yPct}%`;
      });

      const finishPointer = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        el.classList.remove('is-dragging');
        try {
          el.releasePointerCapture?.(e.pointerId);
        } catch {
          // ignore
        }

        if (moved) {
          const rect = stageEl.getBoundingClientRect();
          const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
          const yPct = Math.max(12, Math.min(88, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
          audioManager.playTap();
          appStore.placeMathSticker(profileId, {
            instanceId,
            stickerId,
            backdropId: activeBackdrop,
            xPct,
            yPct,
          });
        } else {
          // Joyful tap-to-dance!
          audioManager.playStickerBoop(def.boopVariant);
          el.classList.remove('mp-sticker-dance');
          void el.offsetWidth;
          el.classList.add('mp-sticker-dance');
        }
      };

      el.addEventListener('pointerup', finishPointer);
      el.addEventListener('pointercancel', finishPointer);
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();
  return close;
}
