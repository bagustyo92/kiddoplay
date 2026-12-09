import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId, TinyTurboDifficulty } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { getAffordableTurboCar } from './garage';
import {
  getTurboLevel,
  getTurboWorldStageIds,
  TOTAL_TURBO_LEVELS,
  TURBO_WORLDS,
} from './levels';

export interface TurboMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenGarage: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STAGE_POSITIONS = ['pos-left', 'pos-right', 'pos-left', 'pos-center'] as const;

const TURBO_DIFFICULTIES: ReadonlyArray<{
  id: TinyTurboDifficulty;
  icon: string;
  label: string;
}> = [
  { id: 'toddler', icon: '🍼', label: 'Toddler' },
  { id: 'arcade', icon: '🏁', label: 'Arcade' },
  { id: 'pro', icon: '🔥', label: 'Pro' },
];

export function mountTurboMap({
  container,
  profileId,
  onSelectLevel,
  onOpenGarage,
  onExitToHub,
  onOpenParentGate,
}: TurboMapOptions): () => void {
  let didInitialScroll = false;

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const prog = state.profiles[profileId].turbo;
    const unlockedMax = Math.min(TOTAL_TURBO_LEVELS, Math.max(1, prog.highestUnlockedLevel));
    const totalStars = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    const maxStars = TOTAL_TURBO_LEVELS * 3;
    const hasAffordableCar = getAffordableTurboCar(prog.unlockedCarIds, prog.coinBank) !== null;
    const difficulty = state.tinyTurboDifficulty;

    const prevScroll = container.querySelector<HTMLElement>('.tt-map-scroll')?.scrollTop ?? 0;

    container.innerHTML = `
      <div class="screen journey-screen tt-map-screen">
        <div class="journey-topbar tt-map-topbar">
          <div class="tt-topbar-left">
            <button class="icon-btn home-btn" type="button" aria-label="Back to Games">
              ${ICONS.home}
            </button>
            <div
              class="tt-map-avatar"
              style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};"
              aria-label="${profileDef.label}"
            >
              ${renderAvatarSvg(profileId)}
            </div>
          </div>

          <div class="tt-topbar-stats">
            <div class="tt-stat-pill tt-stars-pill" aria-label="${totalStars} of ${maxStars} stars">
              <span class="inline-star">${ICONS.starFilled}</span>
              <span>${totalStars}/${maxStars}</span>
            </div>
            <button
              class="tt-stat-pill tt-coins-pill ${hasAffordableCar ? 'can-buy' : ''}"
              type="button"
              aria-label="${prog.coinBank} coins, open Garage"
            >
              <span>🪙</span>
              <span>${prog.coinBank}</span>
            </button>
            <div class="tt-diff-pill" role="group" aria-label="Race Difficulty">
              ${TURBO_DIFFICULTIES.map(
                (d) => `
                  <button
                    class="tt-diff-btn tt-diff-${d.id} ${difficulty === d.id ? 'active' : ''}"
                    type="button"
                    data-turbo-diff="${d.id}"
                    aria-label="${d.label}"
                    aria-pressed="${difficulty === d.id ? 'true' : 'false'}"
                    title="${d.label}"
                  >
                    <span aria-hidden="true">${d.icon}</span>
                  </button>
                `
              ).join('')}
            </div>
          </div>

          <div class="top-actions tt-topbar-right">
            <button
              class="icon-btn tt-garage-btn ${hasAffordableCar ? 'has-affordable' : ''}"
              type="button"
              aria-label="Garage"
            >
              <span class="tt-garage-emoji" aria-hidden="true">🚗</span>
              ${hasAffordableCar ? `<span class="tt-afford-dot" aria-hidden="true"></span>` : ''}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="journey-scroll tt-map-scroll">
          <div class="journey-worlds tt-worlds-list">
            ${TURBO_WORLDS.map((world) => {
              const stageIds = getTurboWorldStageIds(world.worldNumber);
              const worldStars = stageIds.reduce((sum, id) => sum + (prog.starsByLevel[id] ?? 0), 0);
              const isDarkWorld = world.id === 'neon';

              return `
                <section
                  class="world-banner tt-world-card ${isDarkWorld ? 'tt-world-dark' : ''}"
                  data-world-id="${world.id}"
                  style="--world-bg: ${world.cardBg}; --world-border: ${world.cardBorder}; --world-ink: ${world.cardInk};"
                >
                  <div class="world-header tt-world-header">
                    <div class="world-badge tt-world-badge">
                      <span class="tt-world-emoji" aria-hidden="true">${world.emoji}</span>
                      <span>${world.worldNumber}. ${world.name}</span>
                    </div>
                    <div class="world-badge tt-world-badge tt-world-stars-badge">
                      <span class="inline-star">${ICONS.starFilled}</span>
                      <span>${worldStars} / ${stageIds.length * 3}</span>
                    </div>
                  </div>

                  <div class="world-path four-stage tt-world-path">
                    <svg class="world-path-svg" viewBox="0 0 400 440" preserveAspectRatio="none" aria-hidden="true">
                      <path
                        d="M 105 56 C 195 95, 225 115, 295 156 C 240 208, 165 220, 105 270 C 135 326, 170 348, 200 384"
                        fill="none"
                        stroke="${isDarkWorld ? 'rgba(92, 242, 255, 0.32)' : 'rgba(40, 48, 66, 0.24)'}"
                        stroke-width="34"
                        stroke-linecap="round"
                      />
                      <path
                        d="M 105 56 C 195 95, 225 115, 295 156 C 240 208, 165 220, 105 270 C 135 326, 170 348, 200 384"
                        fill="none"
                        stroke="${isDarkWorld ? '#5CF2FF' : 'rgba(255, 255, 255, 0.9)'}"
                        stroke-width="8"
                        stroke-linecap="round"
                        stroke-dasharray="10 18"
                      />
                    </svg>

                    ${stageIds
                      .map((stageId, idx) => {
                        const stage = getTurboLevel(stageId);
                        const unlocked = stageId <= unlockedMax;
                        const isCurrent = stageId === unlockedMax;
                        const stars = prog.starsByLevel[stageId] ?? 0;
                        const best = prog.highScoresByLevel[stageId] ?? 0;
                        const posClass = STAGE_POSITIONS[idx % STAGE_POSITIONS.length];

                        return `
                          <div class="level-row ${posClass}">
                            <div class="stage-node-wrap tt-stage-wrap">
                              <button
                                class="level-node tt-stage-node ${unlocked ? 'unlocked' : 'locked'} ${
                                  isCurrent ? 'current' : ''
                                } ${stage.isBoss ? 'boss' : ''}"
                                type="button"
                                data-level-id="${stageId}"
                                ${unlocked ? '' : 'disabled'}
                                aria-label="Stage ${stageId}${stage.isBoss ? ' Boss' : ''}: ${stage.name}"
                              >
                                ${
                                  stage.isBoss
                                    ? `<span class="tt-boss-crown" aria-hidden="true">👑</span>`
                                    : ''
                                }
                                <span class="level-num">${stageId}</span>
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
                                  ? `<div class="stage-best-pill tt-best-pill">🪙 ${best}</div>`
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

    container.querySelector('.tt-garage-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenGarage();
    });

    container.querySelector('.tt-coins-pill')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenGarage();
    });

    container.querySelectorAll<HTMLButtonElement>('.tt-diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const diff = btn.dataset.turboDiff as TinyTurboDifficulty | undefined;
        if (diff === 'toddler' || diff === 'arcade' || diff === 'pro') {
          appStore.setTinyTurboDifficulty(diff);
        }
      });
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

    container.querySelectorAll<HTMLButtonElement>('.tt-stage-node.unlocked').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const levelId = Number(btn.dataset.levelId);
        if (levelId >= 1) onSelectLevel(levelId);
      });
    });

    const scrollEl = container.querySelector<HTMLElement>('.tt-map-scroll');
    if (scrollEl) {
      if (!didInitialScroll) {
        didInitialScroll = true;
        const currentNode = scrollEl.querySelector<HTMLElement>('.tt-stage-node.current');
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
