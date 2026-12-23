import type { PetLabelLang, PetStationId } from '../../core/types';
import { formatPetLabel, PET_PALS_FOODS, PET_PALS_TOOLS, STATION_META } from './catalog';
import type { PetPalsEngine } from './engine';
import { CONTROL_ICONS } from './icons';
import { itemSvg, stationSvg } from './itemArt';
import { paintFace } from './portrait';
import type { ActiveToolId, LocalizedLabel, PetPalsState } from './types';

const STATIONS: readonly PetStationId[] = ['bath', 'bento', 'care', 'play'];
const FEED_LABEL: LocalizedLabel = { id: 'Suapi!', en: 'Feed!' };

const activeToolOf = (s: PetPalsState): ActiveToolId =>
  s.station === 'bath' ? s.bathTool : s.station === 'care' ? s.careTool : s.playTool;

const hasBites = (s: PetPalsState): boolean => s.bentoSlots.some((slot) => slot !== null && !slot.eaten);

export interface DockActions {
  onStation(id: PetStationId): void;
  onTool(id: string): void;
  onFood(id: string): void;
  onFeed(): void;
}

export interface Dock {
  /** Brings every button in line with the engine. Nodes stay, so focus and motion are not lost. */
  sync(lang: PetLabelLang, dark: boolean): void;
  /** Cheap check for the frame loop: true when the tray shows an older state. */
  isStale(): boolean;
}

export function mountDock(tray: HTMLElement, tabs: HTMLElement, engine: PetPalsEngine, actions: DockActions): Dock {
  const labelOf = (label: LocalizedLabel, lang: PetLabelLang) => {
    const text = formatPetLabel(label, lang);
    return text ? `<span class="pet-tile-label">${text}</span>` : '';
  };
  const tile = (data: string, name: string, art: string, label: string, kind = '') =>
    `<button type="button" class="pet-tile ${kind}" ${data} aria-label="${name}"><span class="pet-tile-art">${art}</span>${label}</button>`;

  const trayHtml = (station: PetStationId, lang: PetLabelLang) =>
    station === 'bento'
      ? tile('data-feed-bento="1"', 'Feed', '<canvas width="96" height="96"></canvas>', labelOf(FEED_LABEL, lang), 'pet-tile--feed') +
        PET_PALS_FOODS.map((food) => tile(`data-food-id="${food.id}"`, food.label.en, itemSvg(food.id), labelOf(food.label, lang))).join('')
      : PET_PALS_TOOLS.filter((tool) => tool.station === station)
          .map((tool) => tile(`data-tool-id="${tool.id}"`, tool.label.en, itemSvg(tool.id), labelOf(tool.label, lang)))
          .join('');

  let builtLang: PetLabelLang | null = null;
  let shown = '';
  let faceKey = '';
  let seen = '';

  const seenNow = () => {
    const s = engine.state;
    return s.station === 'bento'
      ? `${s.bentoPhase}${hasBites(s)}`
      : `${engine.getSuggestedTool()}${activeToolOf(s)}${s.lampDimmed}`;
  };

  const syncTabs = (lang: PetLabelLang) => {
    if (builtLang !== lang) {
      tabs.innerHTML = STATIONS.map((id) => {
        const { label } = STATION_META[id];
        const text = formatPetLabel(label, lang);
        return `
          <button type="button" class="pet-tab" data-station="${id}" aria-label="${label.en}">
            <span class="pet-tab-art">${stationSvg(id)}</span>
            ${text ? `<span class="pet-tab-label">${text}</span>` : ''}
            <span class="pet-tab-heart">${CONTROL_ICONS.heart}</span>
            <span class="pet-tab-tooth">${itemSvg('tooth')}</span>
          </button>`;
      }).join('');
    }
    const s = engine.state;
    tabs.querySelectorAll<HTMLButtonElement>('[data-station]').forEach((button) => {
      const id = button.dataset.station as PetStationId;
      button.setAttribute('aria-pressed', String(s.station === id));
      button.classList.toggle('is-done', s.completedStationsThisCycle.includes(id));
      button.classList.toggle('is-urgent', id === 'care' && s.stickyTeeth);
    });
  };

  const syncTray = (lang: PetLabelLang, dark: boolean) => {
    const s = engine.state;
    const key = `${s.station} ${lang}`;
    if (shown !== key) {
      tray.dataset.tray = s.station;
      tray.classList.toggle('has-labels', lang !== 'off');
      tray.innerHTML = trayHtml(s.station, lang);
      shown = key;
      faceKey = '';
    }
    seen = seenNow();
    if (s.station === 'bento') {
      const feed = tray.querySelector<HTMLButtonElement>('[data-feed-bento]')!;
      feed.disabled = !hasBites(s);
      feed.classList.toggle('is-next', s.bentoPhase === 'feeding');
      if (faceKey !== `${s.petId}${dark}`) {
        faceKey = `${s.petId}${dark}`;
        paintFace(feed.querySelector('canvas')!, s.petId, dark, 'hungry');
      }
      const wanted = new Set(s.bentoRequest.filter((r) => r.currentCount < r.targetCount).map((r) => r.foodId));
      tray.querySelectorAll<HTMLElement>('[data-food-id]').forEach((button) => {
        button.classList.toggle('is-next', s.bentoPhase === 'packing' && wanted.has(button.dataset.foodId!));
      });
      return;
    }
    const active = activeToolOf(s);
    const suggested = engine.getSuggestedTool();
    tray.querySelectorAll<HTMLElement>('[data-tool-id]').forEach((button) => {
      const id = button.dataset.toolId;
      const pressed = id === 'lamp' ? s.lampDimmed : active === id;
      button.setAttribute('aria-pressed', String(pressed));
      button.classList.toggle('is-next', suggested === id && !pressed);
    });
  };

  tabs.addEventListener('click', (e) => {
    const id = (e.target as Element).closest<HTMLElement>('[data-station]')?.dataset.station;
    if (id) actions.onStation(id as PetStationId);
  });
  tray.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    const { toolId, foodId, feedBento } = button.dataset;
    if (toolId) actions.onTool(toolId);
    else if (foodId) actions.onFood(foodId);
    else if (feedBento) actions.onFeed();
  });

  return {
    sync: (lang, dark) => {
      syncTabs(lang);
      syncTray(lang, dark);
      builtLang = lang;
    },
    isStale: () => seen !== seenNow(),
  };
}
