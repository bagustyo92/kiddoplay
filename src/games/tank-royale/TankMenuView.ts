import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId, TankRoyaleId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import {
  TANK_CHASSIS,
  getTankChassis,
  getTankSkin,
  hasAffordableGarageAction,
  pickRandomSkinId,
} from './catalog';
import { CAMPAIGN_STAGES, CHAPTER_BIOMES, TOTAL_TANK_ROYALE_STAGES, getBiomeDef } from './chapters';
import { tankRoyaleMusic } from './music';
import { renderTankPreviewSvg } from './renderer';
import type { BattleAllianceMode, BattleStartConfig, ChapterBiomeId } from './types';

export interface TankMenuOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onStartBattle: (config: BattleStartConfig) => void;
  onStartTutorial: () => void;
  onOpenGarage: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

type MenuTab = 'chapters' | 'expedition' | 'rumble' | 'passplay';

const STAGE_POSITIONS = ['pos-left', 'pos-right', 'pos-left', 'pos-center'] as const;

const WORLD_CARD_THEMES: Record<
  ChapterBiomeId,
  { bg: string; border: string; ink: string; dark?: boolean }
> = {
  valley: {
    bg: 'linear-gradient(180deg, #D9F7BE 0%, #95E06C 100%)',
    border: '#52B788',
    ink: '#1E4620',
  },
  desert: {
    bg: 'linear-gradient(180deg, #FFF1B8 0%, #FFC069 100%)',
    border: '#FA8C16',
    ink: '#613400',
  },
  frost: {
    bg: 'linear-gradient(180deg, #E6F7FF 0%, #91D5FF 100%)',
    border: '#1890FF',
    ink: '#003A8C',
  },
  volcano: {
    bg: 'linear-gradient(180deg, #FFD8BF 0%, #FF7A45 100%)',
    border: '#D4380D',
    ink: '#5C1100',
  },
  moon: {
    bg: 'linear-gradient(180deg, #2D2266 0%, #171238 100%)',
    border: '#9254DE',
    ink: '#FFFFFF',
    dark: true,
  },
};

export function mountTankMenuView(opts: TankMenuOptions): () => void {
  const {
    container,
    profileId,
    onStartBattle,
    onStartTutorial,
    onOpenGarage,
    onExitToHub,
    onOpenParentGate,
  } = opts;

  let activeTab: MenuTab = 'chapters';
  let rumbleBiome: ChapterBiomeId = 'valley';
  let rumbleTotalTanks = 6;
  let rumbleAlliance: BattleAllianceMode = 'ffa';

  let p2Biome: ChapterBiomeId = 'valley';
  let p2TankId: TankRoyaleId = 'blazer';
  let p2SkinId: string = 'crimson';
  let didInitialScroll = false;

  tankRoyaleMusic.start('menu');

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const progress = state.profiles[profileId].tankRoyale;
    const easyAim = state.tankRoyaleSettings.easyAim;
    const totalStars = Object.values(progress.starsByStage).reduce((a, b) => a + b, 0);
    const maxStars = TOTAL_TANK_ROYALE_STAGES * 3;
    const affordable = hasAffordableGarageAction(progress);
    const selectedChassis = getTankChassis(progress.selectedTankId);
    const selectedSkin = getTankSkin(progress.selectedSkinId);

    const prevScroll = container.querySelector<HTMLElement>('.tr-map-scroll')?.scrollTop ?? 0;

    container.innerHTML = `
      <div class="screen journey-screen tr-map-screen">
        <div class="journey-topbar tt-map-topbar tr-map-topbar">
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
              class="tt-stat-pill tt-coins-pill ${affordable ? 'can-buy' : ''}"
              type="button"
              data-action="garage"
              aria-label="${progress.pointBank} points, open Garage"
            >
              <span>🪙</span>
              <span>${progress.pointBank}</span>
            </button>
          </div>

          <div class="top-actions tt-topbar-right">
            <button
              class="icon-btn tt-garage-btn ${affordable ? 'has-affordable' : ''}"
              type="button"
              data-action="garage"
              aria-label="Tank Garage"
            >
              <span class="tt-garage-emoji" aria-hidden="true">🚜</span>
              ${affordable ? `<span class="tt-afford-dot" aria-hidden="true"></span>` : ''}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="journey-scroll tr-map-scroll">
          ${
            activeTab === 'chapters'
              ? renderChaptersJourney(
                  progress.highestUnlockedStage,
                  progress.starsByStage,
                  progress.cameraTutorialSeen
                )
              : activeTab === 'expedition'
                ? renderExpeditionCard(progress.bestExpeditionWave, selectedChassis, selectedSkin.id)
                : activeTab === 'rumble'
                  ? renderRumbleCard(rumbleBiome, rumbleTotalTanks, rumbleAlliance)
                  : renderPassPlayCard(
                      p2Biome,
                      selectedChassis.id,
                      progress.selectedSkinId,
                      p2TankId,
                      p2SkinId
                    )
          }
        </div>

        <!-- Clean Bottom 4-Mode Nav Bar (zero overlap with Topbar!) -->
        <nav class="tr-bottom-nav" role="tablist" aria-label="Game Modes">
          <button type="button" class="tr-mode-pill ${activeTab === 'chapters' ? 'is-active' : ''}" data-tab="chapters" aria-label="Chapters">
            <span>🗺️</span><small>Map</small>
          </button>
          <button type="button" class="tr-mode-pill ${activeTab === 'expedition' ? 'is-active' : ''}" data-tab="expedition" aria-label="Expedition">
            <span>🔥</span><small>Run</small>
          </button>
          <button type="button" class="tr-mode-pill ${activeTab === 'rumble' ? 'is-active' : ''}" data-tab="rumble" aria-label="Quick Rumble">
            <span>💥</span><small>8P</small>
          </button>
          <button type="button" class="tr-mode-pill ${activeTab === 'passplay' ? 'is-active' : ''}" data-tab="passplay" aria-label="2P Duel">
            <span>👥</span><small>2P</small>
          </button>
        </nav>
      </div>
    `;

    const scrollEl = container.querySelector<HTMLElement>('.tr-map-scroll');
    if (scrollEl) {
      if (didInitialScroll) {
        scrollEl.scrollTop = prevScroll;
      } else {
        didInitialScroll = true;
        const currentNode = container.querySelector<HTMLElement>('.level-node.current');
        if (currentNode) {
          requestAnimationFrame(() =>
            currentNode.scrollIntoView({ behavior: 'auto', block: 'center' })
          );
        }
      }
    }

    // Wire topbar actions (exact KiddoPlay pattern)
    container.querySelector('.home-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-action="garage"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        onOpenGarage();
      });
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      tankRoyaleMusic.sync();
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeTab = btn.dataset.tab as MenuTab;
        render();
      });
    });

    // Tutorial node on Chapter 1
    container.querySelector('[data-action="play-tutorial"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onStartTutorial();
    });

    // Stage nodes (1..20)
    container.querySelectorAll<HTMLButtonElement>('[data-stage-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = Number(btn.dataset.stageId);
        if (sid > progress.highestUnlockedStage) return;
        const stage = CAMPAIGN_STAGES.find((s) => s.id === sid);
        if (!stage) return;
        audioManager.unlock();
        audioManager.playTap();
        onStartBattle({
          mode: 'campaign',
          biomeId: stage.biomeId,
          alliance: stage.alliance,
          stageId: stage.id,
          stageName: `${stage.id} · ${stage.name}`,
          enemyCount: stage.enemyCount,
          enemyTier: stage.enemyTier,
          aiAccuracy: stage.aiAccuracy,
          bossTankId: stage.bossTankId,
          seed: stage.seed + Math.floor(Math.random() * 17),
          progress,
          easyAim,
        });
      });
    });

    // Expedition start
    container.querySelector('[data-action="start-expedition"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onStartBattle({
        mode: 'expedition',
        biomeId: 'valley',
        alliance: 'ffa',
        stageId: null,
        stageName: 'Wave 1',
        enemyCount: 2,
        enemyTier: 0,
        aiAccuracy: 0.46,
        seed: 700 + Math.floor(Math.random() * 9000),
        progress,
        easyAim,
        expeditionBuffs: {
          wave: 1,
          carriedHpRatio: 1,
          bonusDamageMult: 1,
          bonusMaxHp: 0,
          bonusPointsMult: 1,
          bonusFuel: 0,
          accumulatedPoints: 0,
          accumulatedKos: 0,
        },
      });
    });

    // Rumble selectors
    container.querySelectorAll<HTMLButtonElement>('[data-rumble-biome]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        rumbleBiome = btn.dataset.rumbleBiome as ChapterBiomeId;
        render();
      });
    });
    container.querySelectorAll<HTMLButtonElement>('[data-rumble-count]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        rumbleTotalTanks = Number(btn.dataset.rumbleCount);
        render();
      });
    });
    container.querySelectorAll<HTMLButtonElement>('[data-rumble-alliance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        rumbleAlliance = btn.dataset.rumbleAlliance as BattleAllianceMode;
        render();
      });
    });
    container.querySelector('[data-action="start-rumble"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      const b = getBiomeDef(rumbleBiome);
      onStartBattle({
        mode: 'rumble',
        biomeId: rumbleBiome,
        alliance: rumbleAlliance,
        stageId: null,
        stageName: `${b.icon} ${rumbleTotalTanks}P`,
        enemyCount: rumbleTotalTanks - 1,
        enemyTier: Math.max(0, b.chapterNumber - 1),
        aiAccuracy: 0.45 + b.chapterNumber * 0.08,
        bossTankId: rumbleTotalTanks >= 6 ? TANK_CHASSIS[b.chapterNumber].id : undefined,
        seed: Math.floor(Math.random() * 99999) + 1,
        progress,
        easyAim,
      });
    });

    // 2P Duel selectors
    container.querySelectorAll<HTMLButtonElement>('[data-p2-biome]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        p2Biome = btn.dataset.p2Biome as ChapterBiomeId;
        render();
      });
    });
    container.querySelectorAll<HTMLButtonElement>('[data-p2-tank]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        p2TankId = btn.dataset.p2Tank as TankRoyaleId;
        render();
      });
    });
    container.querySelector('[data-action="p2-rand-skin"]')?.addEventListener('click', () => {
      audioManager.playTap();
      p2SkinId = pickRandomSkinId([progress.selectedSkinId, p2SkinId]);
      render();
    });
    container.querySelector('[data-action="start-passplay"]')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      const b = getBiomeDef(p2Biome);
      const safeP2Skin =
        p2SkinId === progress.selectedSkinId
          ? pickRandomSkinId([progress.selectedSkinId])
          : p2SkinId;
      onStartBattle({
        mode: 'passplay',
        biomeId: p2Biome,
        alliance: 'duel',
        stageId: null,
        stageName: `2P · ${b.icon}`,
        enemyCount: 1,
        enemyTier: 0,
        aiAccuracy: 0.5,
        seed: Math.floor(Math.random() * 99999) + 1,
        progress,
        easyAim,
        player2TankId: p2TankId,
        player2SkinId: safeP2Skin,
      });
    });
  };

  const unsub = appStore.subscribe(() => {
    tankRoyaleMusic.sync();
    render();
  });

  render();

  return () => {
    unsub();
    tankRoyaleMusic.stop();
  };
}

function renderChaptersJourney(
  highestUnlocked: number,
  starsByStage: Record<number, number>,
  tutorialDone: boolean
): string {
  return `
    <div class="journey-worlds tt-worlds-list">
      <!-- Interactive Playable Tutorial Starter Node -->
      <div class="tr-tut-starter-wrap">
        <button type="button" class="tr-tut-starter-btn ${tutorialDone ? 'is-done' : 'is-new'}" data-action="play-tutorial">
          <span class="tr-tut-starter-ico">🎓</span>
          <span class="tr-tut-starter-main">
            <strong>Tutorial</strong>
            <small>${tutorialDone ? '✓ Main lagi' : '🪙 +100 Bonus Koin!'}</small>
          </span>
          <span class="tr-tut-starter-play">▶</span>
        </button>
      </div>

      ${CHAPTER_BIOMES.map((biome) => {
        const theme = WORLD_CARD_THEMES[biome.id];
        const stages = CAMPAIGN_STAGES.filter((s) => s.chapterNumber === biome.chapterNumber);
        const worldStars = stages.reduce((sum, s) => sum + (starsByStage[s.id] ?? 0), 0);
        const isDark = Boolean(theme.dark);

        return `
          <section
            class="world-banner tt-world-card ${isDark ? 'tt-world-dark' : ''}"
            style="--world-bg: ${theme.bg}; --world-border: ${theme.border}; --world-ink: ${theme.ink};"
          >
            <div class="world-header tt-world-header">
              <div class="world-badge tt-world-badge">
                <span class="tt-world-emoji" aria-hidden="true">${biome.icon}</span>
                <span>${biome.chapterNumber}. ${biome.name}</span>
              </div>
              <div class="world-badge tt-world-badge tt-world-stars-badge">
                <span class="inline-star">${ICONS.starFilled}</span>
                <span>${worldStars} / ${stages.length * 3}</span>
              </div>
            </div>

            <div class="world-path four-stage tt-world-path">
              <svg class="world-path-svg" viewBox="0 0 400 440" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M 105 56 C 195 95, 225 115, 295 156 C 240 208, 165 220, 105 270 C 135 326, 170 348, 200 384"
                  fill="none"
                  stroke="${isDark ? 'rgba(110, 242, 255, 0.34)' : 'rgba(40, 48, 66, 0.22)'}"
                  stroke-width="34"
                  stroke-linecap="round"
                />
                <path
                  d="M 105 56 C 195 95, 225 115, 295 156 C 240 208, 165 220, 105 270 C 135 326, 170 348, 200 384"
                  fill="none"
                  stroke="${isDark ? '#6CF2FF' : 'rgba(255, 255, 255, 0.92)'}"
                  stroke-width="8"
                  stroke-linecap="round"
                  stroke-dasharray="10 18"
                />
              </svg>

              ${stages
                .map((stage, idx) => {
                  const unlocked = stage.id <= highestUnlocked;
                  const isCurrent = stage.id === highestUnlocked;
                  const stars = starsByStage[stage.id] ?? 0;
                  const totalTanks = stage.enemyCount + 1;
                  const posClass = STAGE_POSITIONS[idx % STAGE_POSITIONS.length];

                  return `
                    <div class="level-row ${posClass}">
                      <div class="stage-node-wrap tt-stage-wrap">
                        <button
                          class="level-node tt-stage-node ${unlocked ? 'unlocked' : 'locked'} ${
                            isCurrent ? 'current' : ''
                          } ${stage.isBossStage ? 'boss' : ''}"
                          type="button"
                          data-stage-id="${stage.id}"
                          ${unlocked ? '' : 'disabled'}
                          aria-label="Stage ${stage.id}"
                        >
                          ${stage.isBossStage ? `<span class="tt-boss-crown" aria-hidden="true">👑</span>` : ''}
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
                          unlocked
                            ? `<div class="stage-best-pill tr-tank-count-pill">${
                                stage.alliance === 'ffa' ? `⚔️ ${totalTanks}` : `🎯 1v${stage.enemyCount}`
                              }</div>`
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
  `;
}

function renderExpeditionCard(
  bestWave: number,
  chassis: ReturnType<typeof getTankChassis>,
  skinId: string
): string {
  return `
    <div class="tr-kiddo-card">
      <div class="tr-kiddo-card-hero">
        <div class="tr-kiddo-tank-box">${renderTankPreviewSvg(chassis.id, skinId)}</div>
        <div class="tr-kiddo-hero-badges">
          <div class="tr-kiddo-title">🔥 Expedition</div>
          <div class="tr-kiddo-pill-row">
            <span class="tr-kpill gold">🏆 Wave ${bestWave}</span>
            <span class="tr-kpill blue">🃏 3 Cards</span>
            <span class="tr-kpill green">⚔️ Up to 8</span>
          </div>
        </div>
      </div>
      <div class="tr-kiddo-cta-row">
        <button class="tr-kiddo-play-btn" type="button" data-action="start-expedition">
          ${ICONS.play}
        </button>
      </div>
    </div>
  `;
}

function renderRumbleCard(
  selectedBiome: ChapterBiomeId,
  totalTanks: number,
  alliance: BattleAllianceMode
): string {
  return `
    <div class="tr-kiddo-card">
      <div class="tr-kiddo-title">💥 Rumble</div>

      <div class="tr-kiddo-picker-row">
        ${CHAPTER_BIOMES.map(
          (b) => `
          <button type="button" class="tr-emoji-pick ${b.id === selectedBiome ? 'is-selected' : ''}" data-rumble-biome="${b.id}" aria-label="${b.name}">
            <span>${b.icon}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="tr-kiddo-picker-row">
        ${[2, 3, 4, 5, 6, 7, 8]
          .map(
            (n) => `
          <button type="button" class="tr-num-pick ${n === totalTanks ? 'is-selected' : ''}" data-rumble-count="${n}">
            ${n}
          </button>
        `
          )
          .join('')}
      </div>

      <div class="tr-kiddo-picker-row">
        <button type="button" class="tr-mode-toggle-pick ${alliance === 'ffa' ? 'is-selected' : ''}" data-rumble-alliance="ffa">
          ⚔️ FFA
        </button>
        <button type="button" class="tr-mode-toggle-pick ${alliance === 'duel' ? 'is-selected' : ''}" data-rumble-alliance="duel">
          🎯 1 vs All
        </button>
      </div>

      <div class="tr-kiddo-cta-row">
        <button class="tr-kiddo-play-btn" type="button" data-action="start-rumble">
          ${ICONS.play}
        </button>
      </div>
    </div>
  `;
}

function renderPassPlayCard(
  selectedBiome: ChapterBiomeId,
  p1TankId: TankRoyaleId,
  p1SkinId: string,
  p2TankId: TankRoyaleId,
  p2SkinId: string
): string {
  return `
    <div class="tr-kiddo-card">
      <div class="tr-kiddo-title">👥 2P Duel</div>

      <div class="tr-p2-visual-row">
        <div class="tr-p2-slot">
          <span class="tr-p2-badge">P1</span>
          ${renderTankPreviewSvg(p1TankId, p1SkinId)}
        </div>
        <span class="tr-vs-big">⚔️</span>
        <div class="tr-p2-slot">
          <span class="tr-p2-badge p2">P2</span>
          ${renderTankPreviewSvg(p2TankId, p2SkinId)}
          <button class="tr-rand-mini" type="button" data-action="p2-rand-skin">🎲</button>
        </div>
      </div>

      <div class="tr-kiddo-picker-row">
        ${TANK_CHASSIS.map(
          (t) => `
          <button type="button" class="tr-emoji-pick ${t.id === p2TankId ? 'is-selected' : ''}" data-p2-tank="${t.id}" aria-label="${t.name}">
            <span>${t.icon}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="tr-kiddo-picker-row">
        ${CHAPTER_BIOMES.map(
          (b) => `
          <button type="button" class="tr-emoji-pick ${b.id === selectedBiome ? 'is-selected' : ''}" data-p2-biome="${b.id}" aria-label="${b.name}">
            <span>${b.icon}</span>
          </button>
        `
        ).join('')}
      </div>

      <div class="tr-kiddo-cta-row">
        <button class="tr-kiddo-play-btn" type="button" data-action="start-passplay">
          ${ICONS.play}
        </button>
      </div>
    </div>
  `;
}
