import { getUnseenNewGames } from '../core/announcements';
import { audioManager } from '../core/audio';
import { PROFILES } from '../core/profiles';
import { pwaUpdater, type PwaUpdateState } from '../core/pwaUpdater';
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

const UPDATE_REFRESH_ICON = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M24.8 11.4 A10 10 0 0 0 7.6 10.6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M25.6 5.4 L26.2 12.6 L19.2 11.4 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M7.2 20.6 A10 10 0 0 0 24.4 21.4" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
  <path d="M6.4 26.6 L5.8 19.4 L12.8 20.6 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
</svg>`;

const UPDATE_DOWNLOAD_ICON = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M16 5 V18.5" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M10.2 14.4 L16 20.8 L21.8 14.4 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M6.5 22.5 V25.2 A2 2 0 0 0 8.5 27.2 H23.5 A2 2 0 0 0 25.5 25.2 V22.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const UPDATE_CHECK_ICON = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M7.5 16.8 L13.4 22.6 L24.8 10.2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const UPDATE_ALERT_ICON = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="11.5" fill="none" stroke="currentColor" stroke-width="3"/>
  <path d="M16 10.4 V17.2" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
  <circle cx="16" cy="21.8" r="1.9" fill="currentColor"/>
</svg>`;

function getUpdateButtonText(status: PwaUpdateState['status']): string {
  switch (status) {
    case 'checking':
      return 'Checking...';
    case 'available':
      return 'Update available';
    case 'updating':
      return 'Updating...';
    default:
      return 'Check for update';
  }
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

      <footer class="kp-update-bar" data-update-bar data-status="idle">
        <button class="kp-update-btn" type="button" data-act="check-update">
          <span class="kp-update-icon" data-update-icon>${UPDATE_REFRESH_ICON}</span>
          <span class="kp-update-label" data-update-label>Check for update</span>
        </button>
        <div class="kp-update-meta" role="status" aria-live="polite" data-update-meta data-status="idle">
          <span class="kp-update-badge-icon" data-update-status-icon hidden></span>
          <span class="kp-update-status" data-update-status></span>
        </div>
      </footer>
    </div>
  `;

  const toys = container.querySelectorAll<HTMLButtonElement>('.kp-toy');
  const updateBar = container.querySelector<HTMLElement>('[data-update-bar]')!;
  const updateBtn = container.querySelector<HTMLButtonElement>('[data-act="check-update"]')!;
  const updateIconEl = container.querySelector<HTMLElement>('[data-update-icon]')!;
  const updateLabelEl = container.querySelector<HTMLElement>('[data-update-label]')!;
  const updateMetaEl = container.querySelector<HTMLElement>('[data-update-meta]')!;
  const updateStatusIconEl = container.querySelector<HTMLElement>('[data-update-status-icon]')!;
  const updateStatusEl = container.querySelector<HTMLElement>('[data-update-status]')!;

  let currentBtnIcon: 'refresh' | 'download' = 'refresh';
  let currentStatusIcon: 'none' | 'check' | 'alert' = 'none';

  const renderUpdateState = (state: PwaUpdateState) => {
    const busy = state.status === 'checking' || state.status === 'updating';
    const nextBtnIcon: 'refresh' | 'download' =
      state.status === 'available' ? 'download' : 'refresh';

    updateBar.dataset.status = state.status;
    updateMetaEl.dataset.status = state.status;
    updateBtn.disabled = busy;
    updateBtn.setAttribute('aria-busy', String(busy));
    updateLabelEl.textContent = getUpdateButtonText(state.status);
    updateIconEl.classList.toggle('is-spinning', busy);

    if (nextBtnIcon !== currentBtnIcon) {
      currentBtnIcon = nextBtnIcon;
      updateIconEl.innerHTML =
        nextBtnIcon === 'download' ? UPDATE_DOWNLOAD_ICON : UPDATE_REFRESH_ICON;
    }

    let nextStatusIcon: 'none' | 'check' | 'alert' = 'none';
    if (state.status === 'updated' || state.status === 'latest') {
      nextStatusIcon = 'check';
    } else if (state.status === 'offline' || state.status === 'error') {
      nextStatusIcon = 'alert';
    }

    if (nextStatusIcon !== currentStatusIcon) {
      currentStatusIcon = nextStatusIcon;
      if (nextStatusIcon === 'check') {
        updateStatusIconEl.innerHTML = UPDATE_CHECK_ICON;
        updateStatusIconEl.hidden = false;
      } else if (nextStatusIcon === 'alert') {
        updateStatusIconEl.innerHTML = UPDATE_ALERT_ICON;
        updateStatusIconEl.hidden = false;
      } else {
        updateStatusIconEl.innerHTML = '';
        updateStatusIconEl.hidden = true;
      }
    }

    updateStatusEl.textContent =
      state.status === 'idle' ? state.versionLabel : state.message;
  };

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

  updateBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    void pwaUpdater.checkForUpdate();
  });

  update();
  renderUpdateState(pwaUpdater.getState());
  const unbindControls = bindShellControls(container, onOpenParentGate);
  const unsub = appStore.subscribe(update);
  const unsubUpdate = pwaUpdater.subscribe(renderUpdateState);

  return () => {
    unbindControls();
    unsub();
    unsubUpdate();
  };
}
