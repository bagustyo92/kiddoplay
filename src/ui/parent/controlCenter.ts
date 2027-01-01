import { audioManager } from '../../core/audio';
import { PROFILES, getProfileDef } from '../../core/profiles';
import { MINI_GAMES } from '../../core/registry';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getShelves } from '../categories';
import { renderAvatarSvg } from '../icons';
import { PARENT_ICONS, renderGameMark } from '../icons/parent';
import { el, iconEl } from './dom';
import { createGamePanels } from './games';
import { createGamePanel, createGeneralPanel } from './panels';
import type { GameTotals, PanelView } from './types';

const GENERAL = 'general';

export interface ControlCenterOptions {
  childId: ProfileId;
  gameId: string | null;
  totals: GameTotals;
  onClose: () => void;
}

export interface ControlCenter {
  node: HTMLElement;
  destroy: () => void;
}

/**
 * Wide screens show the list and one panel side by side. Narrow screens show one at a time:
 * data-view picks which, and the CSS ignores it when both fit.
 */
export function createControlCenter(options: ControlCenterOptions): ControlCenter {
  const gameDefs = createGamePanels(options.totals);
  const games = new Map(MINI_GAMES.map((game) => [game.id, game]));
  let childId = options.childId;
  let currentId = GENERAL;
  let panel: PanelView | null = null;

  const body = el('div', { class: 'pc-body' });
  const navItems = new Map<string, HTMLButtonElement>();

  const sync = () => {
    const state = appStore.getState();
    panel?.sync({ state, child: getProfileDef(childId), progress: state.profiles[childId] });
  };

  /** Also used to rebuild the open panel, which drops a half-confirmed reset. */
  const mountPanel = (id: string) => {
    panel?.destroy?.();
    const game = games.get(id);
    const def = gameDefs[id];
    panel = game && def ? createGamePanel(game, def) : createGeneralPanel();
    currentId = game && def ? id : GENERAL;
    sync();
    body.replaceChildren(panel.node);
    body.scrollTop = 0;
    navItems.forEach((item, itemId) => {
      if (itemId === currentId) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
  };

  const showPanelView = () => {
    node.dataset.view = 'panel';
    node.dataset.opened = '';
  };

  const openPanel = (id: string) => {
    audioManager.playTap();
    mountPanel(id);
    showPanelView();
    panel?.heading.focus({ preventScroll: true });
  };

  const showIndex = () => {
    audioManager.playTap();
    mountPanel(currentId);
    node.dataset.view = 'index';
    navItems.get(currentId)?.focus();
  };

  const navItem = (id: string, title: string, mark: string) => {
    const button = el(
      'button',
      { type: 'button', class: 'pc-nav-item' },
      iconEl(mark),
      el('span', { class: 'pc-nav-title' }, title),
      iconEl(PARENT_ICONS.open, 'pc-nav-marker')
    );
    button.addEventListener('click', () => openPanel(id));
    navItems.set(id, button);
    return button;
  };

  const nav = el(
    'nav',
    { class: 'pc-nav', 'aria-label': 'Settings' },
    navItem(GENERAL, 'General', PARENT_ICONS.general),
    ...getShelves(MINI_GAMES).map((shelf) => {
      const titleId = `pc-shelf-${shelf.id}`;
      return el(
        'div',
        { class: 'pc-nav-group', role: 'group', 'aria-labelledby': titleId },
        el('h3', { id: titleId, class: 'pc-nav-heading' }, sentenceCase(shelf.label)),
        el(
          'div',
          { class: 'pc-nav-items' },
          ...shelf.games.map((game) => navItem(game.id, game.title, renderGameMark(game.id)))
        )
      );
    })
  );

  const back = el(
    'button',
    { type: 'button', class: 'pc-back' },
    iconEl(PARENT_ICONS.back),
    'All settings'
  );
  back.addEventListener('click', showIndex);

  const close = el(
    'button',
    { type: 'button', class: 'pc-icon-btn', 'aria-label': 'Close settings' },
    iconEl(PARENT_ICONS.close)
  );
  close.addEventListener('click', options.onClose);

  const children = PROFILES.map((child) => {
    const input = el('input', { type: 'radio', name: 'pc-child', value: child.id });
    input.checked = child.id === childId;
    input.addEventListener('change', () => {
      childId = child.id;
      audioManager.playTap();
      sync();
    });
    return el(
      'label',
      { class: 'pc-child' },
      input,
      iconEl(renderAvatarSvg(child.id), 'pc-avatar'),
      el('span', { class: 'pc-child-name' }, child.label),
      iconEl(PARENT_ICONS.check, 'pc-child-check')
    );
  });

  const node = el(
    'div',
    {
      class: 'pc-sheet',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'pc-title',
      tabindex: '-1',
      'data-view': 'index',
    },
    el(
      'header',
      { class: 'pc-header' },
      back,
      el('h2', { id: 'pc-title', class: 'pc-title' }, 'Parent settings'),
      el(
        'div',
        { class: 'pc-children', role: 'radiogroup', 'aria-label': 'Show progress for' },
        ...children
      ),
      close
    ),
    nav,
    body
  );

  mountPanel(options.gameId ?? GENERAL);
  if (currentId !== GENERAL) showPanelView();
  const unsubscribe = appStore.subscribe(sync);

  return {
    node,
    destroy: () => {
      panel?.destroy?.();
      unsubscribe();
    },
  };
}

/** Shelf labels are title case because the hub reads them out as names. */
function sentenceCase(text: string): string {
  return text.charAt(0) + text.slice(1).toLowerCase();
}
