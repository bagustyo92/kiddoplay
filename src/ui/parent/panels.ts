import { audioManager } from '../../core/audio';
import { pwaUpdater, type PwaUpdateState } from '../../core/pwaUpdater';
import { appStore } from '../../core/storage';
import type { MiniGameDefinition, ProfileId } from '../../core/types';
import { PARENT_ICONS } from '../icons/parent';
import { factList, section, settingRow, skillReport, unlockGroup } from './controls';
import type { Part } from './controls';
import { el, iconEl, setText } from './dom';
import type { GamePanelDef, PanelView } from './types';

function panel(title: string, ...parts: Part[]): PanelView {
  const heading = el('h3', { class: 'pc-panel-title', tabindex: '-1' }, title);
  return {
    node: el('div', { class: 'pc-panel' }, heading, ...parts.map((part) => part.node)),
    heading,
    sync: (ctx) => parts.forEach((part) => part.sync(ctx)),
  };
}

const staticPart = (node: HTMLElement): Part => ({ node, sync: () => undefined });

export function createGamePanel(game: MiniGameDefinition, def: GamePanelDef): PanelView {
  const stars = {
    label: def.starsLabel ?? 'Stars',
    read: (progress: Parameters<typeof game.getStarsSummary>[0]) => {
      const { earned, total } = game.getStarsSummary(progress);
      return `${earned} of ${total}`;
    },
  };
  const settings =
    def.settings.length > 0
      ? section('Settings for every child', ...def.settings.map(settingRow))
      : staticPart(el('p', { class: 'pc-hint' }, 'No settings for this game.'));
  const parts: Part[] = [
    settings,
    section((child) => `${child}'s progress`, factList([stars, ...def.facts])),
  ];
  if (def.report) {
    parts.push(section('Right on the first try', skillReport(def.report)));
  }
  if (def.unlocks.length > 0) {
    parts.push(section((child) => `Unlock for ${child}`, unlockGroup(def.unlocks)));
  }
  return panel(game.title, ...parts);
}

export function createGeneralPanel(): PanelView {
  const appUpdate = appUpdateControl();
  const view = panel(
    'General',
    section('Sound for every child', ...soundRows()),
    section('App version', appUpdate.part),
    section('Install on iPad or iPhone', staticPart(installSteps())),
    section(
      'Keep your child in the app',
      staticPart(
        el(
          'ol',
          { class: 'pc-steps' },
          el('li', {}, 'Turn on Guided Access in Settings, under Accessibility.'),
          el('li', {}, 'Open KiddoPlay and triple-click the side, top or Home button.')
        )
      )
    ),
    section((child) => `Reset ${child}`, resetControl())
  );
  return { ...view, destroy: appUpdate.destroy };
}

function appUpdateControl(): { part: Part; destroy: () => void } {
  const status = el('p', { class: 'pc-hint', role: 'status' });
  const btn = el('button', { type: 'button', class: 'pc-btn' });

  const render = (state: PwaUpdateState) => {
    const busy = state.status === 'checking' || state.status === 'updating';
    btn.disabled = busy;
    btn.setAttribute('aria-busy', String(busy));
    setText(
      btn,
      state.status === 'checking'
        ? 'Checking...'
        : state.status === 'available'
          ? 'Update available'
          : state.status === 'updating'
            ? 'Updating...'
            : 'Check for update'
    );
    setText(status, state.status === 'idle' ? `Installed: ${state.versionLabel}` : state.message);
  };

  btn.addEventListener('click', () => {
    audioManager.playTap();
    void pwaUpdater.checkForUpdate();
  });

  render(pwaUpdater.getState());
  const unsubscribe = pwaUpdater.subscribe(render);

  return {
    part: staticPart(el('div', {}, status, el('div', { class: 'pc-actions' }, btn))),
    destroy: unsubscribe,
  };
}

function soundRows(): Part[] {
  const muted = el(
    'p',
    { class: 'pc-hint' },
    'All sound is muted right now. Changing a switch here turns it back on.'
  );
  return [
    { node: muted, sync: ({ state }) => void (muted.hidden = !state.audio.muted) },
    settingRow({
      kind: 'switch',
      id: 'sfx',
      label: 'Sound effects',
      read: (state) => state.audio.sfxEnabled,
      write: (on) => {
        appStore.updateAudio({ sfxEnabled: on, muted: false });
        audioManager.applySettings(appStore.getState().audio);
      },
    }),
    settingRow({
      kind: 'switch',
      id: 'music',
      label: 'Gentle melody',
      hint: 'A quiet music box tune. Games with their own music replace it.',
      read: (state) => state.audio.musicEnabled,
      write: (on) => {
        appStore.updateAudio({ musicEnabled: on, muted: false });
        audioManager.applySettings(appStore.getState().audio);
      },
    }),
  ];
}

function installSteps(): HTMLElement {
  return el(
    'ol',
    { class: 'pc-steps' },
    el('li', {}, 'Open KiddoPlay in Safari.'),
    el('li', {}, 'Tap Share', iconEl(PARENT_ICONS.share, 'pc-icon-inline'), ', then Add to Home Screen.'),
    el('li', {}, 'Open it from the Home Screen to play full screen and offline.')
  );
}

const DOUBLE_TAP_MS = 600;

/** Cancel fills the first button's space and confirm wakes up late, so a double tap erases nothing. */
function resetControl(): Part {
  const hint = el('p', { class: 'pc-hint', role: 'status' });
  const start = el('button', { type: 'button', class: 'pc-btn pc-btn-danger' });
  const cancel = el('button', { type: 'button', class: 'pc-btn' }, 'Cancel');
  const confirm = el('button', { type: 'button', class: 'pc-btn pc-btn-danger-solid' });
  let childId: ProfileId | null = null;
  let childName = '';
  let armedAt = 0;

  const describe = () =>
    `Erases ${childName}'s stars, unlocks and photos in every game. Settings stay as they are.`;
  const setArmed = (armed: boolean) => {
    start.hidden = armed;
    cancel.hidden = !armed;
    confirm.hidden = !armed;
  };
  setArmed(false);

  start.addEventListener('click', () => {
    setArmed(true);
    armedAt = performance.now();
    setText(hint, `This erases all of ${childName}'s progress and cannot be undone.`);
    audioManager.playTap();
    cancel.focus();
    confirm.scrollIntoView({ block: 'nearest' });
  });
  cancel.addEventListener('click', () => {
    setArmed(false);
    setText(hint, describe());
    audioManager.playTap();
    start.focus();
  });
  confirm.addEventListener('click', () => {
    if (!childId || performance.now() - armedAt < DOUBLE_TAP_MS) return;
    appStore.resetProfile(childId);
    audioManager.playBump();
    setArmed(false);
    setText(hint, `${childName}'s progress was reset.`);
    start.focus();
  });

  return {
    node: el(
      'div',
      { class: 'pc-reset' },
      hint,
      el('div', { class: 'pc-actions' }, el('div', { class: 'pc-swap' }, start, cancel), confirm)
    ),
    sync: ({ child }) => {
      if (child.id === childId) return;
      childId = child.id;
      childName = child.label;
      setArmed(false);
      setText(hint, describe());
      setText(start, `Reset ${childName}'s progress`);
      setText(confirm, `Yes, reset ${childName}`);
    },
  };
}
