import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { MATH_WORLDS, TOTAL_MATH_STARS } from './levels';
import { renderWorldIconSvg } from './scenes';
import { MATH_STICKERS } from './stickers';

export interface MathMapViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectStage: (stageId: number | null) => void; // null = Surprise Mix
  onOpenStickerWorld: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export function mountMathMapView({
  container,
  profileId,
  onSelectStage,
  onOpenStickerWorld,
  onExitToHub,
  onOpenParentGate,
}: MathMapViewOptions): () => void {
  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const mp = state.profiles[profileId].mathPlay;
    const earnedStars = Object.values(mp.starsByStage).reduce((sum, s) => sum + s, 0);
    const hasUnseenStickers = mp.unseenStickerIds.length > 0;

    container.innerHTML = `
      <div class="screen mp-map-screen">
        <div class="top-bar">
          <div class="top-left-group">
            <button class="icon-btn back-hub-btn" type="button" aria-label="Back to Games">
              ${ICONS.home}
            </button>
            <div class="mini-profile-chip" style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};">
              <span class="mini-avatar">${renderAvatarSvg(profileId)}</span>
              <span class="mini-stars">
                <span class="inline-star">${ICONS.starFilled}</span>
                <span>${earnedStars} / ${TOTAL_MATH_STARS}</span>
              </span>
            </div>
          </div>

          <div class="top-actions">
            <button
              class="mp-sticker-pill-btn ${hasUnseenStickers ? 'has-new' : ''}"
              type="button"
              aria-label="Sticker World"
            >
              <span class="mp-sticker-pill-icon">🎨</span>
              <span>${mp.unlockedStickerIds.length}/${MATH_STICKERS.length}</span>
              ${hasUnseenStickers ? '<span class="mp-new-dot"></span>' : ''}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="mp-map-body">
          <div class="mp-map-hero-row">
            <button type="button" class="mp-surprise-btn" aria-label="Surprise Mix">
              <span class="mp-surprise-dice">🎲</span>
              <span class="mp-surprise-icons">🍎 ➕ 🐟 ✏️</span>
              <span class="mp-surprise-play">${ICONS.play}</span>
            </button>
          </div>

          <div class="mp-worlds-grid">
            ${MATH_WORLDS.map((world) => {
              const unlockedInWorld = mp.unlockedStageByWorld[world.id] ?? 1;
              const worldStars = world.stages.reduce(
                (sum, st) => sum + (mp.starsByStage[st.stageId] ?? 0),
                0
              );
              return `
                <section
                  class="mp-world-card"
                  style="--mp-accent: ${world.accent}; --mp-grad: ${world.gradient};"
                >
                  <div class="mp-world-head">
                    <div class="mp-world-icon">${renderWorldIconSvg(world.id)}</div>
                    <div class="mp-world-stars">
                      <span class="inline-star">${ICONS.starFilled}</span>
                      <span>${worldStars}/15</span>
                    </div>
                  </div>
                  <div class="mp-stage-row">
                    ${world.stages
                      .map((st) => {
                        const unlocked = st.stageInWorld <= unlockedInWorld;
                        const stars = mp.starsByStage[st.stageId] ?? 0;
                        const isNext = st.stageInWorld === unlockedInWorld && stars === 0;
                        return `
                          <button
                            type="button"
                            class="mp-stage-dot ${unlocked ? 'is-unlocked' : 'is-locked'} ${isNext ? 'is-next' : ''} ${stars >= 3 ? 'is-perfect' : ''}"
                            data-stage-id="${st.stageId}"
                            ${unlocked ? '' : 'disabled'}
                            aria-label="${world.title} Stage ${st.stageInWorld}"
                          >
                            <span class="mp-stage-num">
                              ${unlocked ? st.stageInWorld : `<span class="mp-lock-svg">${ICONS.lock}</span>`}
                            </span>
                            <span class="mp-stage-mini-stars">
                              ${
                                unlocked
                                  ? [1, 2, 3]
                                      .map((k) =>
                                        k <= stars
                                          ? `<i class="is-lit">★</i>`
                                          : `<i>★</i>`
                                      )
                                      .join('')
                                  : ''
                              }
                            </span>
                          </button>
                        `;
                      })
                      .join('')}
                  </div>
                </section>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelector('.back-hub-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('.mp-sticker-pill-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenStickerWorld();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelector('.mp-surprise-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playCorrectPop();
      onSelectStage(null);
    });

    container.querySelectorAll<HTMLButtonElement>('[data-stage-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.stageId);
        if (!Number.isFinite(id)) return;
        audioManager.unlock();
        audioManager.playTap();
        onSelectStage(id);
      });
    });
  };

  render();
  const unsub = appStore.subscribe(() => render());
  return () => unsub();
}
