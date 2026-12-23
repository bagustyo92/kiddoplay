import { getUnseenNewGames } from '../core/announcements';
import { audioManager } from '../core/audio';
import { PROFILES } from '../core/profiles';
import { MINI_GAMES } from '../core/registry';
import { appStore } from '../core/storage';
import type { ProfileData, ProfileId } from '../core/types';
import { BRAND_MARK, KIDS_ICONS, renderToySvg } from './icons';
import { getTheme, subscribeTheme, toggleTheme } from './theme';

export interface ProfilePickerOptions {
  container: HTMLElement;
  onSelectProfile: (id: ProfileId) => void;
  onOpenParentGate: () => void;
}

/** Above this many unseen games a "new" mark on each one says nothing. */
export const MAX_NEW_MARKS = 3;

const themeIcon = () => (getTheme() === 'dark' ? KIDS_ICONS.moon : KIDS_ICONS.sun);
const themeLabel = () => (getTheme() === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
const soundIcon = (muted: boolean) => (muted ? KIDS_ICONS.soundOff : KIDS_ICONS.soundOn);
const soundLabel = (muted: boolean) => (muted ? 'Turn sound on' : 'Turn sound off');

/** Theme, sound and parent buttons, shared by the top bar of the picker and the hub. */
export function renderShellControls(): string {
  const { muted } = appStore.getState().audio;
  return `
    <div class="kp-controls">
      <button class="kp-ctl" type="button" data-ctl="theme" aria-label="${themeLabel()}">
        <span class="kp-ctl-icon">${themeIcon()}</span>
      </button>
      <button class="kp-ctl" type="button" data-ctl="sound" aria-label="${soundLabel(muted)}">
        <span class="kp-ctl-icon">${soundIcon(muted)}</span>
      </button>
      <button class="kp-ctl" type="button" data-ctl="parent" aria-label="Parent settings">
        <span class="kp-ctl-icon">${KIDS_ICONS.cog}</span>
      </button>
    </div>
  `;
}

export function bindShellControls(root: HTMLElement, onOpenParentGate: () => void): () => void {
  const themeBtn = root.querySelector<HTMLButtonElement>('[data-ctl="theme"]');
  const soundBtn = root.querySelector<HTMLButtonElement>('[data-ctl="sound"]');
  let shownMuted = appStore.getState().audio.muted;

  const swap = (btn: HTMLButtonElement | null, icon: string, label: string) => {
    if (!btn) return;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = `<span class="kp-ctl-icon is-swapped">${icon}</span>`;
  };

  themeBtn?.addEventListener('click', () => {
    audioManager.unlock();
    toggleTheme();
    audioManager.playTap();
  });

  soundBtn?.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  root.querySelector('[data-ctl="parent"]')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenParentGate();
  });

  const unsubTheme = subscribeTheme(() => swap(themeBtn, themeIcon(), themeLabel()));
  const unsubStore = appStore.subscribe(({ audio }) => {
    if (audio.muted === shownMuted) return;
    shownMuted = audio.muted;
    swap(soundBtn, soundIcon(shownMuted), soundLabel(shownMuted));
  });

  return () => {
    unsubTheme();
    unsubStore();
  };
}

function countStars(profile: ProfileData): number {
  return MINI_GAMES.reduce((sum, game) => sum + game.getStarsSummary(profile).earned, 0);
}

function hasFewNewGames(profile: ProfileData): boolean {
  const unseen = getUnseenNewGames(MINI_GAMES, profile).length;
  return unseen > 0 && unseen <= MAX_NEW_MARKS;
}

export function mountProfilePicker({
  container,
  onSelectProfile,
  onOpenParentGate,
}: ProfilePickerOptions): () => void {
  container.innerHTML = `
    <div class="kp-screen kp-picker">
      <header class="kp-topbar">
        <h1 class="kp-brand">
          <span class="kp-brand-mark">${BRAND_MARK}</span>
          <span>KiddoPlay</span>
        </h1>
        ${renderShellControls()}
      </header>

      <main class="kp-wall">
        <span class="kp-daylight" aria-hidden="true"></span>
        <ul class="kp-toyshelf" role="list">
          ${PROFILES.map(
            (profile) => `
              <li class="kp-toy-spot">
                <button class="kp-toy" type="button" data-profile="${profile.id}">
                  <span class="kp-toy-figure">${renderToySvg(profile.id)}</span>
                  <span class="kp-toy-plate">
                    <span class="kp-star">${KIDS_ICONS.star}</span>
                    <span data-stars></span>
                  </span>
                  <span class="kp-gift" hidden>${KIDS_ICONS.gift}</span>
                </button>
              </li>
            `
          ).join('')}
        </ul>
      </main>
    </div>
  `;

  const toys = container.querySelectorAll<HTMLButtonElement>('.kp-toy');

  const update = () => {
    const { profiles } = appStore.getState();
    toys.forEach((toy) => {
      const profile = PROFILES.find((p) => p.id === toy.dataset.profile);
      if (!profile) return;
      const data = profiles[profile.id];
      const stars = countStars(data);
      const isNew = hasFewNewGames(data);
      toy.querySelector('[data-stars]')!.textContent = String(stars);
      toy.querySelector<HTMLElement>('.kp-gift')!.hidden = !isNew;
      toy.setAttribute('aria-label', `${profile.label}, ${stars} stars${isNew ? ', new game' : ''}`);
    });
  };

  toys.forEach((toy) => {
    toy.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onSelectProfile(toy.dataset.profile as ProfileId);
    });
  });

  update();
  const unbindControls = bindShellControls(container, onOpenParentGate);
  const unsub = appStore.subscribe(update);

  return () => {
    unbindControls();
    unsub();
  };
}
