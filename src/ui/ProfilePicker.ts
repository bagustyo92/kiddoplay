import { getUnseenNewGames } from '../core/announcements';
import { audioManager } from '../core/audio';
import { PROFILES } from '../core/profiles';
import { MINI_GAMES } from '../core/registry';
import { appStore } from '../core/storage';
import type { ProfileId } from '../core/types';
import { ICONS, renderAvatarSvg } from './icons';

export interface ProfilePickerOptions {
  container: HTMLElement;
  onSelectProfile: (id: ProfileId) => void;
  onOpenParentGate: () => void;
}

export function mountProfilePicker({
  container,
  onSelectProfile,
  onOpenParentGate,
}: ProfilePickerOptions): () => void {
  const state = appStore.getState();

  container.innerHTML = `
    <div class="screen profile-screen">
      <div class="top-bar">
        <div class="brand-pill" aria-label="KiddoPlay">
          <span class="brand-dot"></span>
          <span class="brand-title">KiddoPlay</span>
        </div>
        <div class="top-actions">
          <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
            ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
          <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
            ${ICONS.gear}
          </button>
        </div>
      </div>

      <div class="profile-hero">
        <div class="profile-grid">
          ${PROFILES.map((profile) => {
            const pData = state.profiles[profile.id];
            const stars = MINI_GAMES.reduce(
              (sum, game) => sum + game.getStarsSummary(pData).earned,
              0
            );
            const hasNewGame = getUnseenNewGames(MINI_GAMES, pData).length > 0;
            return `
              <button
                class="profile-card"
                type="button"
                data-profile="${profile.id}"
                style="--card-bg: ${profile.softBg}; --card-border: ${profile.borderColor}; --card-accent: ${profile.color};"
                aria-label="${profile.label}"
              >
                <span class="profile-new-pill ${hasNewGame ? '' : 'is-hidden'}" aria-hidden="${hasNewGame ? 'false' : 'true'}">✨ NEW</span>
                <div class="profile-avatar-wrap">
                  ${renderAvatarSvg(profile.id)}
                </div>
                <div class="profile-stars-badge">
                  <span class="inline-star">${ICONS.starFilled}</span>
                  <span>${stars}</span>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn');
  const gearBtn = container.querySelector<HTMLButtonElement>('.gear-btn');

  muteBtn?.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    if (muteBtn) {
      muteBtn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
    }
  });

  gearBtn?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenParentGate();
  });

  const cards = container.querySelectorAll<HTMLButtonElement>('.profile-card');
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      const id = card.dataset.profile as ProfileId;
      if (id) {
        onSelectProfile(id);
      }
    });
  });

  const unsub = appStore.subscribe((next) => {
    if (muteBtn) {
      muteBtn.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
    }
    cards.forEach((card) => {
      const id = card.dataset.profile as ProfileId;
      if (!id) return;
      const pData = next.profiles[id];
      const stars = MINI_GAMES.reduce((sum, game) => sum + game.getStarsSummary(pData).earned, 0);
      const countEl = card.querySelector('.profile-stars-badge span:last-child');
      if (countEl) countEl.textContent = String(stars);
      const newPill = card.querySelector('.profile-new-pill');
      if (newPill) {
        const hasNewGame = getUnseenNewGames(MINI_GAMES, pData).length > 0;
        newPill.classList.toggle('is-hidden', !hasNewGame);
        newPill.setAttribute('aria-hidden', hasNewGame ? 'false' : 'true');
      }
    });
  });

  return () => {
    unsub();
  };
}
