import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { MAGIC_TRACE_CHEST_CADENCE, appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { BrushBox } from './brushes';
import { sheetImage } from './cards';
import {
  MAGIC_TRACE_CATEGORIES,
  TOTAL_MAGIC_TRACE_SHEETS,
  getSheetsByCategory,
  pickSurpriseSheetId,
} from './catalog';
import { runChores } from './chores';
import { CATEGORY_ICONS, MGC_ICONS, boxArt } from './icons';
import { PAPER } from './paper';
import { trayChores, trayCrayon } from './tools';
import type { MagicBrushId, MagicTraceCategoryId } from './types';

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

const TRAY_CRAYONS: MagicBrushId[] = ['rainbow', 'crayon', 'bubbles'];
const CARD_PX = 124;

/** The craft desk: an exercise book with one tab per kind of sheet, and the crayon tray for free drawing. */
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
  const profile = getProfileDef(profileId);
  let category = initialCategory;
  let drawn = '';
  let stopChores = () => {};

  container.innerHTML = `
    <div class="mgc-root mgc-desk mgc-shelf">
      <header class="mgc-bar">
        <button class="mgc-btn" type="button" data-do="back" aria-label="Back to KiddoPlay">${MGC_ICONS.back}</button>
        <div class="mgc-name" style="--mgc-me: ${profile.color}">
          <span class="mgc-face">${renderAvatarSvg(profileId)}</span>
          <span class="mgc-star">${MGC_ICONS.star}</span>
          <span class="mgc-total"></span>
        </div>
        <span class="mgc-gap"></span>
        <button class="mgc-btn" type="button" data-do="surprise" aria-label="Surprise sheet">${MGC_ICONS.dice}</button>
        <button class="mgc-btn mgc-btn--album" type="button" data-do="album" aria-label="Stickers">${MGC_ICONS.album}</button>
        <button class="mgc-btn" type="button" data-do="parent" aria-label="Parent settings">${MGC_ICONS.gear}</button>
      </header>
      <main class="mgc-book">
        <nav class="mgc-tabs" aria-label="Sheets">
          ${MAGIC_TRACE_CATEGORIES.map(
            (cat) => `
              <button class="mgc-tab" type="button" data-cat="${cat.id}" style="--mgc-cat: ${cat.accent}">
                <span class="mgc-tab-icon">${CATEGORY_ICONS[cat.id]}</span>
                <span class="mgc-tab-count"></span>
              </button>`
          ).join('')}
        </nav>
        <div class="mgc-page"><div class="mgc-grid"></div></div>
      </main>
      <footer class="mgc-tray mgc-tray--shelf">
        <button class="mgc-free" type="button" data-do="free">
          <span class="mgc-free-art" aria-hidden="true"></span>
          <span>Free Draw</span>
        </button>
        <div class="mgc-chest" role="img">
          <span class="mgc-chest-art">${boxArt()}</span>
          ${'<i class="mgc-pip"></i>'.repeat(MAGIC_TRACE_CHEST_CADENCE)}
        </div>
      </footer>
    </div>
  `;

  const root = container.querySelector<HTMLElement>('.mgc-shelf')!;
  const page = root.querySelector<HTMLElement>('.mgc-page')!;
  const grid = root.querySelector<HTMLElement>('.mgc-grid')!;
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.mgc-tab'));
  root.querySelector('.mgc-free-art')!.append(...TRAY_CRAYONS.map((id) => trayCrayon(id)));

  const drawGrid = () => {
    const done = new Set(appStore.getProfile(profileId).magicTrace.completedSheetIds);
    const sheets = getSheetsByCategory(category);
    const key = [getTheme(), category, ...sheets.filter((s) => done.has(s.id)).map((s) => s.id)].join();
    if (key === drawn) return;
    drawn = key;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const box = new BrushBox((CARD_PX * dpr) / 100);
    const held = (document.activeElement as HTMLElement | null)?.dataset.sheet;
    const chores: (() => void)[] = [];
    grid.replaceChildren(
      ...sheets.map((sheet) => {
        const finished = done.has(sheet.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'mgc-card';
        card.dataset.sheet = sheet.id;
        card.setAttribute('aria-label', finished ? `${sheet.title}, done` : sheet.title);
        chores.push(() => card.append(sheetImage(sheet, finished, Math.round(CARD_PX * dpr), PAPER[getTheme()], box)));
        return card;
      })
    );
    stopChores();
    stopChores = runChores([...chores, () => box.release(), ...trayChores()]);
    if (held) grid.querySelector<HTMLElement>(`[data-sheet="${held}"]`)?.focus({ preventScroll: true });
  };

  const sync = () => {
    const mt = appStore.getProfile(profileId).magicTrace;
    const done = new Set(mt.completedSheetIds);
    root.querySelector('.mgc-total')!.textContent = `${mt.completedSheetIds.length}/${TOTAL_MAGIC_TRACE_SHEETS}`;
    root.querySelector('.mgc-btn--album')!.classList.toggle('is-new', mt.unseenStickerIds.length > 0);
    const chest = root.querySelector('.mgc-chest')!;
    chest.setAttribute('aria-label', `Surprise box, ${mt.chestProgress} of ${MAGIC_TRACE_CHEST_CADENCE}`);
    chest.querySelectorAll('.mgc-pip').forEach((pip, i) => pip.classList.toggle('is-on', i < mt.chestProgress));
    for (const tab of tabs) {
      const id = tab.dataset.cat as MagicTraceCategoryId;
      const sheets = getSheetsByCategory(id);
      const count = sheets.filter((s) => done.has(s.id)).length;
      const title = MAGIC_TRACE_CATEGORIES.find((c) => c.id === id)!.title;
      tab.querySelector('.mgc-tab-count')!.textContent = `${count}/${sheets.length}`;
      tab.setAttribute('aria-label', `${title}, ${count} of ${sheets.length}`);
      tab.setAttribute('aria-pressed', String(id === category));
    }
    drawGrid();
  };

  const onClick = (e: MouseEvent) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!btn || !root.contains(btn)) return;
    audioManager.playTap();
    if (btn.dataset.sheet) {
      onSelectSheet(btn.dataset.sheet);
    } else if (btn.dataset.cat) {
      category = btn.dataset.cat as MagicTraceCategoryId;
      onSelectCategory(category);
      page.scrollTop = 0;
      sync();
    } else if (btn.dataset.do === 'back') {
      onExitToHub();
    } else if (btn.dataset.do === 'parent') {
      onOpenParentGate();
    } else if (btn.dataset.do === 'album') {
      onOpenAlbum();
    } else if (btn.dataset.do === 'surprise') {
      onSelectSheet(pickSurpriseSheetId(null, appStore.getProfile(profileId).magicTrace.completedSheetIds));
    } else if (btn.dataset.do === 'free') {
      onOpenFreeDraw();
    }
  };

  root.addEventListener('click', onClick);
  sync();
  const unsubStore = appStore.subscribe(sync);
  const unsubTheme = subscribeTheme(sync);

  return () => {
    stopChores();
    unsubStore();
    unsubTheme();
    root.removeEventListener('click', onClick);
  };
}
