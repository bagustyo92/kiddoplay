import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme } from '../../ui/theme';
import { MAGIC_TRACE_CATEGORIES, TOTAL_MAGIC_TRACE_SHEETS, getSheetsByCategory } from './catalog';
import { holdFocus } from './dialog';
import { CATEGORY_ICONS, MGC_ICONS } from './icons';
import { pencilImage, stickerImage } from './stage';
import type { MagicTraceCategoryId } from './types';

export interface StickerAlbumModalOptions {
  profileId: ProfileId;
  initialCategory?: MagicTraceCategoryId;
  onJumpToSheet: (sheetId: string) => void;
  onClose: () => void;
}

const STICKER_PX = 96;
/** Pencil and page of an empty place: dark on cream, or chalk on slate. */
const OUTLINE = { light: ['#7a81a6', '#fffaeb'], dark: ['#a3a8cc', '#32364f'] } as const;

/** Sticker book. A sticker you have dances when touched; a pencil outline opens its sheet. */
export function openStickerAlbumModal({
  profileId,
  initialCategory = 'prewriting',
  onJumpToSheet,
  onClose,
}: StickerAlbumModalOptions): () => void {
  appStore.markMagicTraceStickersSeen(profileId);
  const done = new Set(appStore.getProfile(profileId).magicTrace.completedSheetIds);

  const veil = document.createElement('div');
  veil.className = 'modal-backdrop mgc-root mgc-veil';
  veil.innerHTML = `
    <div class="mgc-album" role="dialog" aria-modal="true" aria-label="Stickers" tabindex="-1">
      <header class="mgc-album-head">
        <h2>Stickers</h2>
        <span class="mgc-star">${MGC_ICONS.star}</span>
        <span class="mgc-total">${done.size}/${TOTAL_MAGIC_TRACE_SHEETS}</span>
        <span class="mgc-gap"></span>
        <button class="mgc-btn" type="button" data-do="close" aria-label="Close">${MGC_ICONS.close}</button>
      </header>
      <nav class="mgc-tabs" aria-label="Pages">
        ${MAGIC_TRACE_CATEGORIES.map((cat) => {
          const sheets = getSheetsByCategory(cat.id);
          const count = sheets.filter((s) => done.has(s.id)).length;
          return `
            <button class="mgc-tab" type="button" data-cat="${cat.id}" style="--mgc-cat: ${cat.accent}" aria-label="${cat.title}, ${count} of ${sheets.length}">
              <span class="mgc-tab-icon">${CATEGORY_ICONS[cat.id]}</span>
              <span class="mgc-tab-count">${count}/${sheets.length}</span>
            </button>`;
        }).join('')}
      </nav>
      <div class="mgc-album-page"><div class="mgc-stickers"></div></div>
    </div>
  `;
  const dialog = veil.querySelector<HTMLElement>('.mgc-album')!;
  const page = veil.querySelector<HTMLElement>('.mgc-album-page')!;
  const grid = veil.querySelector<HTMLElement>('.mgc-stickers')!;

  const show = (category: MagicTraceCategoryId) => {
    veil.querySelectorAll<HTMLElement>('.mgc-tab').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.cat === category));
    });
    const px = Math.round(STICKER_PX * Math.min(2, window.devicePixelRatio || 1));
    const [pencil, leaf] = OUTLINE[getTheme()];
    const written = category === 'uppercase' || category === 'lowercase' || category === 'numbers';
    grid.replaceChildren(
      ...getSheetsByCategory(category).map((sheet) => {
        const mine = done.has(sheet.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mgc-sticker${mine ? ' is-mine' : ''}`;
        btn.dataset.sheet = sheet.id;
        btn.dataset.sfx = String(sheet.sfxVariant);
        btn.setAttribute('aria-label', mine ? sheet.title : `${sheet.title}, trace it`);
        btn.append(
          mine ? stickerImage(sheet.artworkId, px) : pencilImage(sheet.artworkId, px, pencil, leaf)
        );
        if (written) btn.insertAdjacentHTML('beforeend', `<span class="mgc-sticker-name">${sheet.badge}</span>`);
        if (!mine) btn.insertAdjacentHTML('beforeend', `<span class="mgc-sticker-go">${MGC_ICONS.pencil}</span>`);
        return btn;
      })
    );
    page.scrollTop = 0;
  };

  let release = () => {};
  const close = () => {
    if (!veil.isConnected) return;
    veil.remove();
    release();
    onClose();
  };

  veil.addEventListener('click', (e) => {
    if (e.target === veil) {
      close();
      return;
    }
    const btn = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!btn) return;
    if (btn.dataset.sheet && btn.classList.contains('is-mine')) {
      audioManager.playMagicStickerBoop(Number(btn.dataset.sfx) || 0);
      btn.classList.remove('is-dancing');
      void btn.offsetWidth;
      btn.classList.add('is-dancing');
      return;
    }
    audioManager.playTap();
    if (btn.dataset.sheet) {
      const { sheet } = btn.dataset;
      close();
      onJumpToSheet(sheet);
    } else if (btn.dataset.cat) {
      show(btn.dataset.cat as MagicTraceCategoryId);
    } else if (btn.dataset.do === 'close') {
      close();
    }
  });

  show(initialCategory);
  document.body.append(veil);
  release = holdFocus(dialog, close);
  return close;
}
