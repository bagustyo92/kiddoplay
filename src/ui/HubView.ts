import { getActiveHubBannerGame, getUnseenNewGames } from '../core/announcements';
import { audioManager } from '../core/audio';
import { getProfileDef } from '../core/profiles';
import { appStore } from '../core/storage';
import type { MiniGameDefinition, ProfileId } from '../core/types';
import { ICONS, renderAvatarSvg } from './icons';

export interface HubViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  games: readonly MiniGameDefinition[];
  onLaunchGame: (game: MiniGameDefinition) => void;
  onSwitchProfile: () => void;
  onOpenParentGate: () => void;
}

export function mountHubView({
  container,
  profileId,
  games,
  onLaunchGame,
  onSwitchProfile,
  onOpenParentGate,
}: HubViewOptions): () => void {
  let launchTimer: number | null = null;
  let isRedirecting = false;

  const clearLaunchTimer = () => {
    if (launchTimer !== null) {
      window.clearTimeout(launchTimer);
      launchTimer = null;
    }
    isRedirecting = false;
  };

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const profileData = state.profiles[profileId];
    const unseenIds = new Set(getUnseenNewGames(games, profileData).map((g) => g.id));
    const bannerGame = getActiveHubBannerGame(games, profileData);

    container.innerHTML = `
      <div class="screen hub-screen">
        <div class="top-bar">
          <button
            class="avatar-pill"
            type="button"
            aria-label="Switch Player"
            style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};"
          >
            <span class="avatar-pill-icon">${renderAvatarSvg(profileId)}</span>
          </button>

          <div class="top-actions">
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="hub-body">
          ${
            bannerGame
              ? `
                <div class="new-game-banner" style="--banner-accent: ${bannerGame.accentColor};">
                  <button
                    class="new-game-banner-main"
                    type="button"
                    data-announce-game-id="${bannerGame.id}"
                    aria-label="New game: ${bannerGame.title}"
                  >
                    <div class="new-game-thumb">${bannerGame.renderCardArtSvg()}</div>
                    <div class="new-game-info">
                      <span class="new-game-kicker">✨ NEW</span>
                      <strong class="new-game-title">${bannerGame.title}</strong>
                    </div>
                    <span class="new-game-go">${ICONS.play}</span>
                  </button>
                  <button
                    class="new-game-dismiss"
                    type="button"
                    data-dismiss-game-id="${bannerGame.id}"
                    aria-label="Dismiss new game banner"
                  >✕</button>
                </div>
              `
              : ''
          }
          <div class="game-shelf ${games.length === 1 ? 'single-game' : ''}">
            ${games
              .map((game) => {
                const { earned, total } = game.getStarsSummary(profileData);
                const isNew = unseenIds.has(game.id);
                return `
                  <button
                    class="game-card ${isNew ? 'is-new-game' : ''}"
                    type="button"
                    data-game-id="${game.id}"
                    style="--game-accent: ${game.accentColor}; --game-grad: ${game.cardGradient};"
                    aria-label="${game.title}"
                  >
                    ${isNew ? `<span class="game-new-pill">✨ NEW</span>` : ''}
                    <div class="game-card-art">
                      ${game.renderCardArtSvg()}
                    </div>
                    <div class="game-card-footer">
                      <div class="game-stars-pill">
                        <span class="inline-star">${ICONS.starFilled}</span>
                        <span>${earned} / ${total}</span>
                      </div>
                      <div class="game-play-circle">
                        ${ICONS.play}
                      </div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    const avatarBtn = container.querySelector<HTMLButtonElement>('.avatar-pill');
    const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn');
    const gearBtn = container.querySelector<HTMLButtonElement>('.gear-btn');

    avatarBtn?.addEventListener('click', () => {
      clearLaunchTimer();
      audioManager.unlock();
      audioManager.playTap();
      onSwitchProfile();
    });

    muteBtn?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
    });

    gearBtn?.addEventListener('click', () => {
      clearLaunchTimer();
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    const bannerMainBtn = container.querySelector<HTMLButtonElement>('.new-game-banner-main');
    bannerMainBtn?.addEventListener('click', () => {
      if (isRedirecting) return;
      const targetId = bannerMainBtn.dataset.announceGameId;
      const found = games.find((g) => g.id === targetId);
      if (!found) return;

      audioManager.unlock();
      audioManager.playPowerUp();

      const targetCard = container.querySelector<HTMLButtonElement>(
        `.game-card[data-game-id="${found.id}"]`
      );
      if (targetCard) {
        isRedirecting = true;
        bannerMainBtn.classList.add('is-activating');
        targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetCard.classList.add('is-announce-spotlight');
        launchTimer = window.setTimeout(() => {
          launchTimer = null;
          isRedirecting = false;
          onLaunchGame(found);
        }, 680);
      } else {
        onLaunchGame(found);
      }
    });

    const dismissBtn = container.querySelector<HTMLButtonElement>('.new-game-dismiss');
    dismissBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetId = dismissBtn.dataset.dismissGameId;
      if (!targetId) return;
      audioManager.unlock();
      audioManager.playTap();
      appStore.dismissGameAnnouncement(profileId, targetId);
    });

    const gameCards = container.querySelectorAll<HTMLButtonElement>('.game-card');
    gameCards.forEach((card) => {
      card.addEventListener('click', () => {
        clearLaunchTimer();
        audioManager.unlock();
        audioManager.playTap();
        const found = games.find((g) => g.id === card.dataset.gameId);
        if (found) onLaunchGame(found);
      });
    });
  };

  render();
  const unsub = appStore.subscribe(() => render());
  return () => {
    clearLaunchTimer();
    unsub();
  };
}
