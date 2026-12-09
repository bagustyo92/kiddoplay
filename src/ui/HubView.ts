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
  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const profileData = state.profiles[profileId];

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
          <div class="game-shelf ${games.length === 1 ? 'single-game' : ''}">
            ${games
              .map((game) => {
                const { earned, total } = game.getStarsSummary(profileData);
                return `
                  <button
                    class="game-card"
                    type="button"
                    data-game-id="${game.id}"
                    style="--game-accent: ${game.accentColor}; --game-grad: ${game.cardGradient};"
                    aria-label="${game.title}"
                  >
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
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    const gameCards = container.querySelectorAll<HTMLButtonElement>('.game-card');
    gameCards.forEach((card) => {
      card.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const found = games.find((g) => g.id === card.dataset.gameId);
        if (found) onLaunchGame(found);
      });
    });
  };

  render();
  const unsub = appStore.subscribe(() => render());
  return () => unsub();
}
