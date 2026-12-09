import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getStickerThumbDataUrl } from './artwork';
import {
  MAGIC_TRACE_CATEGORIES,
  TOTAL_MAGIC_TRACE_SHEETS,
  getSheetsByCategory,
} from './catalog';
import type { MagicTraceCategoryId } from './types';

export interface StickerAlbumModalOptions {
  profileId: ProfileId;
  initialCategory?: MagicTraceCategoryId;
  onJumpToSheet: (sheetId: string) => void;
  onClose: () => void;
}

/**
 * Living Sticker Album: displays all 114 collectible stickers across 6 categories.
 * - Tapping a collected sticker makes it bounce/dance + plays its cute procedural SFX!
 * - Tapping an uncollected silhouette jumps straight to tracing that sheet!
 */
export function openStickerAlbumModal({
  profileId,
  initialCategory = 'prewriting',
  onJumpToSheet,
  onClose,
}: StickerAlbumModalOptions): () => void {
  appStore.markMagicTraceStickersSeen(profileId);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mt-album-backdrop';
  let activeCategory: MagicTraceCategoryId = initialCategory;

  const close = () => {
    overlay.remove();
    onClose();
  };

  const render = () => {
    const progress = appStore.getProfile(profileId).magicTrace;
    const completedSet = new Set(progress.completedSheetIds);
    const sheets = getSheetsByCategory(activeCategory);

    overlay.innerHTML = `
      <div class="modal-card mt-album-card" role="dialog" aria-modal="true" aria-label="Living Sticker Album">
        <div class="modal-header mt-album-header">
          <div class="mt-album-title-wrap">
            <h2>📔 Stickers</h2>
            <span class="mt-album-count">⭐ ${progress.completedSheetIds.length} / ${TOTAL_MAGIC_TRACE_SHEETS}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="mt-album-tabs" role="tablist">
          ${MAGIC_TRACE_CATEGORIES.map((cat) => {
            const catSheets = getSheetsByCategory(cat.id);
            const doneCount = catSheets.filter((s) => completedSet.has(s.id)).length;
            const isActive = cat.id === activeCategory;
            return `
              <button
                class="mt-album-tab ${isActive ? 'is-active' : ''}"
                type="button"
                data-cat="${cat.id}"
                style="--mt-cat-accent: ${cat.accent}; --mt-cat-bg: ${cat.softBg}"
              >
                <span>${cat.emoji}</span>
                <span class="mt-album-tab-count">${doneCount}/${catSheets.length}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="mt-album-grid">
          ${sheets
            .map((sheet) => {
              const collected = completedSet.has(sheet.id);
              const thumb = getStickerThumbDataUrl(sheet, collected);
              return `
                <button
                  class="mt-sticker-tile ${collected ? 'is-collected' : 'is-locked'}"
                  type="button"
                  data-sheet="${sheet.id}"
                  data-collected="${collected ? '1' : '0'}"
                  data-sfx="${sheet.sfxVariant}"
                  style="--mt-tile-accent: ${sheet.accent}"
                  aria-label="${sheet.title}"
                >
                  <span class="mt-sticker-badge">${sheet.badge}</span>
                  <img class="mt-sticker-img" src="${thumb}" alt="" draggable="false" />
                  ${collected ? '<span class="mt-sticker-star" aria-hidden="true">⭐</span>' : '<span class="mt-sticker-go" aria-hidden="true">✏️</span>'}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.mt-album-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeCategory = btn.dataset.cat as MagicTraceCategoryId;
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('.mt-sticker-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sheetId = btn.dataset.sheet!;
        const collected = btn.dataset.collected === '1';
        if (collected) {
          const sfx = Number(btn.dataset.sfx) || 0;
          audioManager.playMagicStickerBoop(sfx);
          btn.classList.remove('is-booping');
          void btn.offsetWidth;
          btn.classList.add('is-booping');
        } else {
          audioManager.playTap();
          close();
          onJumpToSheet(sheetId);
        }
      });
    });
  };

  render();
  document.body.appendChild(overlay);
  return close;
}
