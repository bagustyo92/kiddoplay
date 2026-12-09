import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { STAR_POP_LEVELS, STAR_POP_WORLDS } from './levels';

export interface StarPopMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenHangar: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const NODE_POSITIONS = ['pos-left', 'pos-right', 'pos-left', 'pos-right'] as const;

export function mountStarPopMap({
  container,
  profileId,
  onSelectLevel,
  onOpenHangar,
  onExitToHub,
  onOpenParentGate,
}: StarPopMapOptions): () => void {
  let didInitialScroll = false;

  const render = () => {
    const state = appStore.getState();
    const prog = state.profiles[profileId].starPop;
    const unlockedMax = Math.min(STAR_POP_LEVELS.length, prog.highestUnlockedLevel);

    const prevScroll = container.querySelector<HTMLElement>('.journey-scroll')?.scrollTop ?? 0;

    container.innerHTML = `
      <div class="screen journey-screen starpop-map-screen">
        <div class="journey-topbar">
          <button class="icon-btn home-btn" type="button" aria-label="Back to Games">
            ${ICONS.home}
          </button>
          <div class="top-actions">
            <button class="icon-btn hangar-btn" type="button" aria-label="Ship Hangar">
              ${ICONS.hangar}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="journey-scroll">
          <div class="journey-worlds">
            ${STAR_POP_WORLDS.map((world) => {
              const worldStages = STAR_POP_LEVELS.filter((l) => l.worldId === world.id);
              const worldStars = worldStages.reduce(
                (sum, l) => sum + (prog.starsByLevel[l.id] ?? 0),
                0
              );

              return `
                <section
                  class="world-banner"
                  style="--world-bg: ${world.cardBg}; --world-border: ${world.cardBorder}; --world-ink: ${world.cardInk};"
                >
                  <div class="world-header">
                    <div class="world-badge">
                      <span>${world.worldNumber}</span>
                      <span>${world.name}</span>
                    </div>
                    <div class="world-badge">
                      <span class="inline-star">${ICONS.starFilled}</span>
                      <span>${worldStars} / ${worldStages.length * 3}</span>
                    </div>
                  </div>

                  <div class="world-path four-stage">
                    <svg class="world-path-svg" viewBox="0 0 400 440" preserveAspectRatio="none" aria-hidden="true">
                      <path
                        d="M 105 54 C 195 92, 225 112, 295 160 C 225 210, 175 230, 105 276 C 175 322, 225 342, 295 386"
                        fill="none"
                        stroke="rgba(255, 255, 255, 0.78)"
                        stroke-width="14"
                        stroke-linecap="round"
                        stroke-dasharray="4 24"
                      />
                    </svg>
                    ${worldStages
                      .map((stage, idx) => {
                        const unlocked = stage.id <= unlockedMax;
                        const isCurrent = stage.id === unlockedMax;
                        const isBossStage = stage.boss.isGiant;
                        const stars = prog.starsByLevel[stage.id] ?? 0;
                        const best = prog.highScoresByLevel[stage.id] ?? 0;
                        const posClass = NODE_POSITIONS[idx % NODE_POSITIONS.length];

                        return `
                          <div class="level-row ${posClass}">
                            <div class="stage-node-wrap">
                              <button
                                class="level-node ${unlocked ? 'unlocked' : 'locked'} ${isCurrent ? 'current' : ''} ${isBossStage ? 'boss-node' : ''}"
                                type="button"
                                data-level-id="${stage.id}"
                                ${unlocked ? '' : 'disabled'}
                                aria-label="Stage ${stage.id}: ${stage.name}"
                              >
                                ${isBossStage ? `<span class="boss-node-crown">${ICONS.crown}</span>` : ''}
                                <span class="level-num">${stage.id}</span>
                                ${unlocked ? '' : `<span class="level-lock-icon">${ICONS.lock}</span>`}
                                ${
                                  unlocked
                                    ? `<div class="level-stars-row">
                                        ${[1, 2, 3]
                                          .map(
                                            (n) =>
                                              `<span class="level-star">${
                                                stars >= n ? ICONS.starFilled : ICONS.starEmpty
                                              }</span>`
                                          )
                                          .join('')}
                                      </div>`
                                    : ''
                                }
                              </button>
                              ${
                                unlocked && best > 0
                                  ? `<div class="stage-best-pill">🏆 ${best}</div>`
                                  : ''
                              }
                            </div>
                          </div>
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

    container.querySelector('.home-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('.hangar-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenHangar();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelectorAll<HTMLButtonElement>('.level-node.unlocked').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const levelId = Number(btn.dataset.levelId);
        if (levelId >= 1) onSelectLevel(levelId);
      });
    });

    const scrollEl = container.querySelector<HTMLElement>('.journey-scroll');
    if (scrollEl) {
      if (!didInitialScroll) {
        didInitialScroll = true;
        const currentNode = scrollEl.querySelector<HTMLElement>('.level-node.current');
        if (currentNode) {
          requestAnimationFrame(() => {
            currentNode.scrollIntoView({ behavior: 'auto', block: 'center' });
          });
        }
      } else {
        scrollEl.scrollTop = prevScroll;
      }
    }
  };

  render();
  const unsub = appStore.subscribe(() => render());
  return () => unsub();
}
