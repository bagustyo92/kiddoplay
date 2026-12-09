import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { MAGIC_TRACE_CHEST_CADENCE, appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { getStickerThumbDataUrl } from './artwork';
import {
  MAGIC_TRACE_CATEGORIES,
  TOTAL_MAGIC_TRACE_SHEETS,
  getSheetsByCategory,
  pickSurpriseSheetId,
} from './catalog';
import type { MagicTraceCategoryId } from './types';

export interface TraceShelfViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialCategory: MagicTraceCategoryId;
  onSelectCategory: (cat: MagicTraceCategoryId) => void;
  onSelectSheet: (sheetId: string) => void;
  onOpenFreeDraw: () => void;
  onOpenAlbum: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

/**
 * Non-reader Category Shelf & Activity Grid for Magic Trace.
 * All 6 categories and all 114 sheets are open immediately, with star completion badges,
 * Surprise picker, Living Sticker Album, Surprise Chest progress pill, and Free Draw!
 */
export function mountTraceShelfView({
  container,
  profileId,
  initialCategory,
  onSelectCategory,
  onSelectSheet,
  onOpenFreeDraw,
  onOpenAlbum,
  onExitToHub,
  onOpenParentGate,
}: TraceShelfViewOptions): () => void {
  const profileDef = getProfileDef(profileId);
  let activeCategory: MagicTraceCategoryId = initialCategory;

  const render = () => {
    const mt = appStore.getProfile(profileId).magicTrace;
    const completedSet = new Set(mt.completedSheetIds);
    const sheets = getSheetsByCategory(activeCategory);
    const hasUnseen = mt.unseenStickerIds.length > 0;

    container.innerHTML = `
      <div class="screen mt-shelf-screen">
        <header class="mt-top-bar">
          <div class="mt-top-left">
            <button class="icon-btn mt-back-btn" type="button" aria-label="Back to KiddoPlay">
              ${ICONS.back}
            </button>
            <div class="mt-avatar-pill" style="--profile-color: ${profileDef.color}; --profile-bg: ${profileDef.softBg}">
              <span class="mt-avatar-mini">${renderAvatarSvg(profileId)}</span>
              <span class="mt-star-total">⭐ ${mt.completedSheetIds.length}/${TOTAL_MAGIC_TRACE_SHEETS}</span>
            </div>
          </div>

          <div class="mt-top-right">
            <div class="mt-chest-pill" title="Surprise Chest Progress">
              <span aria-hidden="true">🎁</span>
              <span>${mt.chestProgress}/${MAGIC_TRACE_CHEST_CADENCE}</span>
            </div>
            <button class="pill-btn mt-surprise-btn" type="button" aria-label="Surprise Activity">
              🎲
            </button>
            <button class="pill-btn mt-album-btn ${hasUnseen ? 'has-unseen' : ''}" type="button" aria-label="Living Sticker Album">
              📔
              ${hasUnseen ? '<span class="mt-unseen-dot" aria-hidden="true"></span>' : ''}
            </button>
            <button class="icon-btn mt-gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </header>

        <nav class="mt-cat-bar" aria-label="Categories">
          ${MAGIC_TRACE_CATEGORIES.map((cat) => {
            const catSheets = getSheetsByCategory(cat.id);
            const doneCount = catSheets.filter((s) => completedSet.has(s.id)).length;
            const isActive = cat.id === activeCategory;
            return `
              <button
                class="mt-cat-pill ${isActive ? 'is-active' : ''}"
                type="button"
                data-cat="${cat.id}"
                style="--mt-cat-grad: ${cat.gradient}; --mt-cat-accent: ${cat.accent}; --mt-cat-bg: ${cat.softBg}"
              >
                <span class="mt-cat-emoji">${cat.emoji}</span>
                <span class="mt-cat-name">${cat.title}</span>
                <span class="mt-cat-progress">${doneCount}/${catSheets.length}</span>
              </button>
            `;
          }).join('')}

          <button class="mt-cat-pill mt-freedraw-pill" type="button" aria-label="Free Draw">
            <span class="mt-cat-emoji">🖌️</span>
            <span class="mt-cat-name">Free Draw</span>
            <span class="mt-cat-progress">✨</span>
          </button>
        </nav>

        <main class="mt-sheet-grid-wrap">
          <div class="mt-sheet-grid">
            ${sheets
              .map((sheet) => {
                const done = completedSet.has(sheet.id);
                const showArtThumb =
                  sheet.category === 'drawings' ||
                  sheet.category === 'dots' ||
                  sheet.category === 'prewriting';
                const thumbUrl = showArtThumb ? getStickerThumbDataUrl(sheet, true) : '';
                return `
                  <button
                    class="mt-sheet-card ${done ? 'is-done' : ''}"
                    type="button"
                    data-sheet="${sheet.id}"
                    style="--mt-card-accent: ${sheet.accent}"
                    aria-label="${sheet.title}"
                  >
                    ${
                      showArtThumb
                        ? `<img class="mt-sheet-thumb" src="${thumbUrl}" alt="" draggable="false" />`
                        : `<span class="mt-sheet-glyph">${sheet.badge}</span>`
                    }
                    ${
                      sheet.revealMode === 'magic-paint'
                        ? '<span class="mt-paint-chip" aria-hidden="true">🎨</span>'
                        : ''
                    }
                    ${
                      done
                        ? '<span class="mt-done-stamp" aria-hidden="true">⭐</span>'
                        : ''
                    }
                  </button>
                `;
              })
              .join('')}
          </div>
        </main>
      </div>
    `;

    container.querySelector('.mt-back-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('.mt-gear-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelector('.mt-album-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenAlbum();
    });

    container.querySelector('.mt-surprise-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      const randomId = pickSurpriseSheetId(null, mt.completedSheetIds);
      onSelectSheet(randomId);
    });

    container.querySelector('.mt-freedraw-pill')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenFreeDraw();
    });

    container.querySelectorAll<HTMLButtonElement>('.mt-cat-pill[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeCategory = btn.dataset.cat as MagicTraceCategoryId;
        onSelectCategory(activeCategory);
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('.mt-sheet-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        onSelectSheet(btn.dataset.sheet!);
      });
    });
  };

  render();
  const unsub = appStore.subscribe(() => render());

  return () => {
    unsub();
  };
}
