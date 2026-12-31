import { analytics } from '../core/analytics';
import { appStore } from '../core/storage';
import type { ProfileId } from '../core/types';
import { createControlCenter } from './parent/controlCenter';
import { el, trapTab } from './parent/dom';
import { createGate } from './parent/gate';
import type { GameTotals } from './parent/types';

export interface ParentGateOptions extends Partial<GameTotals> {
  profileId: ProfileId | null;
  activeGameId?: string | null;
  totalSnakeLevels: number;
  onClose: () => void;
}

const DEFAULT_TOTALS: Omit<GameTotals, 'totalSnakeLevels'> = {
  totalStarPopLevels: 20,
  totalRollLevels: 24,
  allRollSkinIds: [],
  totalTurboLevels: 16,
  allTurboCarIds: [],
  allMathStickerIds: [],
  allMazeHatIds: [],
  totalPixelLevels: 36,
  allPixelEffectIds: [],
  totalMagicTraceSheets: 114,
  allMagicTraceBrushIds: [],
  allMagicTraceGuideIds: [],
  totalLogicLandStages: 90,
  allLogicLandToyIds: [],
  allPetAccessoryIds: [],
  totalTankRoyaleStages: 20,
  allDiscoveryStarIds: [],
  allDiscoveryCosmeticIds: [],
};

/** Opens the parent question, then the control center. Returns a function that closes either. */
export function openParentGateModal(options: ParentGateOptions): () => void {
  const opener = document.activeElement;
  let destroyCenter: (() => void) | null = null;
  let closed = false;

  // Brick Blitz pauses while an element with the class modal-backdrop is in the page.
  const overlay = el('div', { class: 'modal-backdrop pc-overlay' });

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKeyDown, true);
    destroyCenter?.();
    overlay.remove();
    options.onClose();
    restoreFocus(opener);
  };

  // Capture phase, so a game underneath never reacts to Escape, Space or arrows meant for us.
  const onKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      trapTab(event, overlay);
    }
  };

  const show = (dialog: HTMLElement) => {
    overlay.replaceChildren(dialog);
    dialog.focus({ preventScroll: true });
  };

  const openCenter = () => {
    analytics.trackParentGate('unlocked', options.activeGameId ?? null);
    const center = createControlCenter({
      childId: options.profileId ?? appStore.getState().activeProfileId ?? 'dino',
      gameId: options.activeGameId ?? null,
      totals: { ...DEFAULT_TOTALS, ...options },
      onClose: close,
    });
    destroyCenter = center.destroy;
    show(center.node);
  };

  const onFailGate = () => {
    analytics.trackParentGate('failed', options.activeGameId ?? null);
    close();
  };

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });
  window.addEventListener('keydown', onKeyDown, true);
  document.body.appendChild(overlay);
  show(createGate(openCenter, close, onFailGate));

  return close;
}

/** onClose may re-render the running game, so look for the opener's replacement as well. */
function restoreFocus(opener: Element | null): void {
  if (!(opener instanceof HTMLElement) || opener === document.body) return;
  if (opener.isConnected) {
    opener.focus();
    return;
  }
  const name = opener.getAttribute('aria-label') ?? opener.textContent;
  const twin = [...document.querySelectorAll<HTMLButtonElement>('#app button')].find(
    (button) => (button.getAttribute('aria-label') ?? button.textContent) === name
  );
  twin?.focus();
}
