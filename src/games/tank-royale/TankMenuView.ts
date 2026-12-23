import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, TankRoyaleId } from '../../core/types';
import {
  TANK_CHASSIS,
  getTankChassis,
  getTankSkin,
  hasAffordableGarageAction,
  pickRandomSkinId,
} from './catalog';
import { CAMPAIGN_STAGES, CHAPTER_BIOMES, TOTAL_TANK_ROYALE_STAGES, getBiomeDef } from './chapters';
import { BIOME_ICONS, CHASSIS_ICONS, CONTROL_ICONS, OBJECT_ICONS } from './icons';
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

type MenuTab = 'chapters' | 'expedition' | 'rumble' | 'passplay' | 'tutorial';

const STARS = [1, 2, 3] as const;

const MODE_TABS: ReadonlyArray<{ id: MenuTab; label: string; aria: string; icon: string }> = [
  { id: 'chapters', label: 'Map', aria: 'Campaign map', icon: OBJECT_ICONS.campaign },
  { id: 'expedition', label: 'Run', aria: 'Endless run', icon: OBJECT_ICONS.expedition },
  { id: 'rumble', label: '8P', aria: '8P skirmish', icon: OBJECT_ICONS.skirmish },
  { id: 'passplay', label: '2P', aria: '2P duel', icon: OBJECT_ICONS.duel },
  { id: 'tutorial', label: 'Tutorial', aria: 'Tutorial', icon: OBJECT_ICONS.tutorial },
];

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
  let p2SkinId = 'crimson';
  let didInitialScroll = false;

  tankRoyaleMusic.start('menu');

  container.innerHTML = `
    <div class="tr-root tr-menu">
      <header class="tr-topbar">
        <button class="tr-btn" type="button" data-act="home" aria-label="All games">
          ${CONTROL_ICONS.home}
        </button>
        <h1 class="tr-title">Tank Royale</h1>
        <div class="tr-topbar-stats">
          <span class="tr-stat-readout" role="img" data-el="stars-total">
            <span class="tr-ico-sm">${OBJECT_ICONS.star}</span>
            <span data-el="stars-num"></span>
          </span>
          <button class="tr-coin-btn" type="button" data-action="garage" data-el="coins-btn">
            <span class="tr-ico-sm">${OBJECT_ICONS.coin}</span>
            <span data-el="coins-num"></span>
          </button>
        </div>
        <div class="tr-topbar-actions">
          <button class="tr-btn tr-garage-btn" type="button" data-action="garage" aria-label="Garage">
            ${OBJECT_ICONS.tank}
          </button>
          <button class="tr-btn" type="button" data-act="sound" aria-label="Sound"></button>
          <button class="tr-btn" type="button" data-act="parent" aria-label="Parent settings">
            ${CONTROL_ICONS.gear}
          </button>
        </div>
      </header>

      <main class="tr-menu-scroll" data-el="panel" role="tabpanel"></main>

      <nav class="tr-mode-bar" role="tablist" aria-label="Game modes">
        ${MODE_TABS.map(
          (tab) => `
            <button
              type="button"
              role="tab"
              class="tr-mode-tab"
              data-tab="${tab.id}"
              aria-label="${tab.aria}"
              aria-selected="false"
            >
              <span class="tr-tab-ico">${tab.icon}</span>
              <span class="tr-tab-label">${tab.label}</span>
            </button>
          `
        ).join('')}
      </nav>
    </div>
  `;

  const find = <T extends Element>(sel: string): T => container.querySelector<T>(sel)!;
  const panelEl = find<HTMLElement>('[data-el="panel"]');
  const starsTotalEl = find<HTMLElement>('[data-el="stars-total"]');
  const starsNumEl = find<HTMLElement>('[data-el="stars-num"]');
  const coinsBtn = find<HTMLButtonElement>('[data-el="coins-btn"]');
  const coinsNumEl = find<HTMLElement>('[data-el="coins-num"]');
  const garageBtn = find<HTMLButtonElement>('.tr-garage-btn');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const modeBar = find<HTMLElement>('.tr-mode-bar');

  const syncTopbar = () => {
    const state = appStore.getState();
    const progress = state.profiles[profileId].tankRoyale;
    const totalStars = Object.values(progress.starsByStage).reduce((a, b) => a + b, 0);
    const maxStars = TOTAL_TANK_ROYALE_STAGES * 3;
    const affordable = hasAffordableGarageAction(progress);

    starsNumEl.textContent = `${totalStars}/${maxStars}`;
    starsTotalEl.setAttribute('aria-label', `${totalStars} of ${maxStars} stars`);

    coinsNumEl.textContent = String(progress.pointBank);
    coinsBtn.setAttribute('aria-label', `${progress.pointBank} coins, open garage`);
    coinsBtn.classList.toggle('is-affordable', affordable);
    garageBtn.classList.toggle('is-affordable', affordable);

    const { muted } = state.audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const syncTabs = () => {
    modeBar.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      const selected = btn.dataset.tab === activeTab;
      btn.setAttribute('aria-selected', String(selected));
      btn.classList.toggle('is-active', selected);
    });
  };

  const renderPanel = () => {
    const state = appStore.getState();
    const progress = state.profiles[profileId].tankRoyale;
    const selectedChassis = getTankChassis(progress.selectedTankId);
    const selectedSkin = getTankSkin(progress.selectedSkinId);

    const prevScroll = panelEl.scrollTop;

    if (activeTab === 'chapters') {
      panelEl.innerHTML = renderCampaignMap(progress.highestUnlockedStage, progress.starsByStage);
      if (didInitialScroll) {
        panelEl.scrollTop = prevScroll;
      } else {
        didInitialScroll = true;
        const currentNode = panelEl.querySelector<HTMLElement>('.tr-stage-btn.is-current');
        if (currentNode) {
          requestAnimationFrame(() =>
            currentNode.scrollIntoView({ behavior: 'auto', block: 'center' })
          );
        }
      }
    } else if (activeTab === 'expedition') {
      panelEl.innerHTML = renderExpeditionPanel(
        progress.bestExpeditionWave,
        selectedChassis.id,
        selectedSkin.id
      );
      panelEl.scrollTop = 0;
    } else if (activeTab === 'rumble') {
      panelEl.innerHTML = renderRumblePanel(rumbleBiome, rumbleTotalTanks, rumbleAlliance);
      panelEl.scrollTop = 0;
    } else if (activeTab === 'passplay') {
      panelEl.innerHTML = renderPassPlayPanel(
        p2Biome,
        selectedChassis.id,
        progress.selectedSkinId,
        p2TankId,
        p2SkinId
      );
      panelEl.scrollTop = 0;
    } else {
      panelEl.innerHTML = renderTutorialPanel(
        selectedChassis.id,
        selectedSkin.id,
        progress.cameraTutorialSeen
      );
      panelEl.scrollTop = 0;
    }
  };

  const renderAll = () => {
    syncTopbar();
    syncTabs();
    renderPanel();
  };

  // Topbar bindings
  find('[data-act="home"]').addEventListener('click', () => {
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

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    tankRoyaleMusic.sync();
    if (!muted) audioManager.playTap();
  });

  find('[data-act="parent"]').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenParentGate();
  });

  // Mode tab clicks
  modeBar.addEventListener('click', (e) => {
    const tabBtn = (e.target as Element).closest<HTMLButtonElement>('[data-tab]');
    if (!tabBtn) return;
    const next = tabBtn.dataset.tab as MenuTab;
    if (next === activeTab) return;
    audioManager.unlock();
    audioManager.playTap();
    activeTab = next;
    syncTabs();
    renderPanel();
  });

  // Panel delegated interactions
  panelEl.addEventListener('click', (e) => {
    const target = e.target as Element;
    const state = appStore.getState();
    const progress = state.profiles[profileId].tankRoyale;
    const easyAim = state.tankRoyaleSettings.easyAim;

    const stageBtn = target.closest<HTMLButtonElement>('[data-stage-id]:not(:disabled)');
    if (stageBtn) {
      const sid = Number(stageBtn.dataset.stageId);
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
      return;
    }

    if (target.closest('[data-action="play-tutorial"]')) {
      audioManager.unlock();
      audioManager.playTap();
      onStartTutorial();
      return;
    }

    if (target.closest('[data-action="start-expedition"]')) {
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
      return;
    }

    const rBiome = target.closest<HTMLButtonElement>('[data-rumble-biome]');
    if (rBiome && rBiome.dataset.rumbleBiome) {
      audioManager.playTap();
      rumbleBiome = rBiome.dataset.rumbleBiome as ChapterBiomeId;
      renderPanel();
      return;
    }

    const rCount = target.closest<HTMLButtonElement>('[data-rumble-count]');
    if (rCount && rCount.dataset.rumbleCount) {
      audioManager.playTap();
      rumbleTotalTanks = Number(rCount.dataset.rumbleCount);
      renderPanel();
      return;
    }

    const rAlliance = target.closest<HTMLButtonElement>('[data-rumble-alliance]');
    if (rAlliance && rAlliance.dataset.rumbleAlliance) {
      audioManager.playTap();
      rumbleAlliance = rAlliance.dataset.rumbleAlliance as BattleAllianceMode;
      renderPanel();
      return;
    }

    if (target.closest('[data-action="start-rumble"]')) {
      audioManager.unlock();
      audioManager.playTap();
      const b = getBiomeDef(rumbleBiome);
      onStartBattle({
        mode: 'rumble',
        biomeId: rumbleBiome,
        alliance: rumbleAlliance,
        stageId: null,
        stageName: `${b.name} ${rumbleTotalTanks}P`,
        enemyCount: rumbleTotalTanks - 1,
        enemyTier: Math.max(0, b.chapterNumber - 1),
        aiAccuracy: 0.45 + b.chapterNumber * 0.08,
        bossTankId: rumbleTotalTanks >= 6 ? TANK_CHASSIS[b.chapterNumber].id : undefined,
        seed: Math.floor(Math.random() * 99999) + 1,
        progress,
        easyAim,
      });
      return;
    }

    const p2BiomeBtn = target.closest<HTMLButtonElement>('[data-p2-biome]');
    if (p2BiomeBtn && p2BiomeBtn.dataset.p2Biome) {
      audioManager.playTap();
      p2Biome = p2BiomeBtn.dataset.p2Biome as ChapterBiomeId;
      renderPanel();
      return;
    }

    const p2TankBtn = target.closest<HTMLButtonElement>('[data-p2-tank]');
    if (p2TankBtn && p2TankBtn.dataset.p2Tank) {
      audioManager.playTap();
      p2TankId = p2TankBtn.dataset.p2Tank as TankRoyaleId;
      renderPanel();
      return;
    }

    if (target.closest('[data-action="p2-rand-skin"]')) {
      audioManager.playTap();
      p2SkinId = pickRandomSkinId([progress.selectedSkinId, p2SkinId]);
      renderPanel();
      return;
    }

    if (target.closest('[data-action="start-passplay"]')) {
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
        stageName: `2P ${b.name}`,
        enemyCount: 1,
        enemyTier: 0,
        aiAccuracy: 0.5,
        seed: Math.floor(Math.random() * 99999) + 1,
        progress,
        easyAim,
        player2TankId: p2TankId,
        player2SkinId: safeP2Skin,
      });
    }
  });

  const unsub = appStore.subscribe(() => {
    tankRoyaleMusic.sync();
    renderAll();
  });

  renderAll();

  return () => {
    unsub();
    tankRoyaleMusic.stop();
  };
}

function renderCampaignMap(
  highestUnlocked: number,
  starsByStage: Record<number, number>
): string {
  return `
    <div class="tr-campaign-list">
      ${CHAPTER_BIOMES.map((biome) => {
        const stages = CAMPAIGN_STAGES.filter((s) => s.chapterNumber === biome.chapterNumber);
        const earned = stages.reduce((sum, s) => sum + (starsByStage[s.id] ?? 0), 0);
        const max = stages.length * 3;
        return `
          <section class="tr-biome-plate" data-biome="${biome.id}" aria-labelledby="tr-biome-${biome.id}">
            <div class="tr-biome-head">
              <span class="tr-biome-emblem">${BIOME_ICONS[biome.id]}</span>
              <h2 class="tr-biome-title" id="tr-biome-${biome.id}">${biome.chapterNumber}. ${biome.name}</h2>
              <span class="tr-biome-stars" role="img" aria-label="${earned} of ${max} stars">
                <span class="tr-ico-xs">${OBJECT_ICONS.star}</span>
                <span>${earned}/${max}</span>
              </span>
            </div>
            <div class="tr-stage-track">
              ${stages
                .map((stage) => {
                  const unlocked = stage.id <= highestUnlocked;
                  const isCurrent = stage.id === highestUnlocked;
                  const stars = starsByStage[stage.id] ?? 0;
                  const totalTanks = stage.enemyCount + 1;
                  const stateClass = !unlocked
                    ? 'is-locked'
                    : isCurrent
                      ? 'is-current'
                      : 'is-open';
                  const aria = !unlocked
                    ? `Stage ${stage.id}, locked`
                    : `Stage ${stage.id}, ${stage.name}, ${stars} of 3 stars`;
                  return `
                    <button
                      type="button"
                      class="tr-stage-btn ${stateClass} ${stage.isBossStage ? 'is-boss' : ''}"
                      data-stage-id="${stage.id}"
                      aria-label="${aria}"
                      ${unlocked ? '' : 'disabled'}
                      ${isCurrent ? 'aria-current="step"' : ''}
                    >
                      ${stage.isBossStage ? `<span class="tr-stage-crown">${OBJECT_ICONS.crown}</span>` : ''}
                      <span class="tr-stage-top">
                        <span class="tr-stage-num">${stage.id}</span>
                        ${
                          !unlocked
                            ? `<span class="tr-stage-lock">${CONTROL_ICONS.lock}</span>`
                            : isCurrent
                              ? `<span class="tr-stage-play">${CONTROL_ICONS.play}</span>`
                              : ''
                        }
                      </span>
                      ${
                        unlocked
                          ? `<span class="tr-stage-stars" aria-hidden="true">
                              ${STARS.map(
                                (n) =>
                                  `<span class="tr-star-pip">${stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
                              ).join('')}
                            </span>
                            <span class="tr-stage-meta">
                              <span class="tr-ico-tiny">${stage.alliance === 'ffa' ? OBJECT_ICONS.skirmish : OBJECT_ICONS.target}</span>
                              <span>${stage.alliance === 'ffa' ? `${totalTanks}P` : `1v${stage.enemyCount}`}</span>
                            </span>`
                          : `<span class="tr-stage-meta is-muted">${stage.name}</span>`
                      }
                    </button>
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

function renderExpeditionPanel(
  bestWave: number,
  chassisId: TankRoyaleId,
  skinId: string
): string {
  return `
    <section class="tr-mode-plate" aria-labelledby="tr-mode-run-title">
      <div class="tr-mode-head">
        <span class="tr-ico-lg">${OBJECT_ICONS.expedition}</span>
        <h2 id="tr-mode-run-title">Endless Run</h2>
      </div>
      <div class="tr-mode-hero">
        <div class="tr-mode-tank">${renderTankPreviewSvg(chassisId, skinId)}</div>
        <div class="tr-mode-facts">
          <span class="tr-fact-pill">
            <span class="tr-ico-xs">${OBJECT_ICONS.trophy}</span>
            <span>Wave ${bestWave}</span>
          </span>
          <span class="tr-fact-pill">
            <span class="tr-ico-xs">${OBJECT_ICONS.cards}</span>
            <span>3 Cards</span>
          </span>
          <span class="tr-fact-pill">
            <span class="tr-ico-xs">${OBJECT_ICONS.skirmish}</span>
            <span>Up to 8</span>
          </span>
        </div>
      </div>
      <button class="tr-launch-btn" type="button" data-action="start-expedition" aria-label="Start Endless Run">
        ${CONTROL_ICONS.play}
      </button>
    </section>
  `;
}

function renderRumblePanel(
  selectedBiome: ChapterBiomeId,
  totalTanks: number,
  alliance: BattleAllianceMode
): string {
  return `
    <section class="tr-mode-plate" aria-labelledby="tr-mode-rumble-title">
      <div class="tr-mode-head">
        <span class="tr-ico-lg">${OBJECT_ICONS.skirmish}</span>
        <h2 id="tr-mode-rumble-title">8P Skirmish</h2>
      </div>

      <div class="tr-picker-row" role="group" aria-label="Arena biome">
        ${CHAPTER_BIOMES.map(
          (b) => `
            <button
              type="button"
              class="tr-pick-btn ${b.id === selectedBiome ? 'is-selected' : ''}"
              data-rumble-biome="${b.id}"
              aria-label="${b.name}"
              aria-pressed="${b.id === selectedBiome}"
            >
              <span class="tr-pick-art">${BIOME_ICONS[b.id]}</span>
            </button>
          `
        ).join('')}
      </div>

      <div class="tr-picker-row" role="group" aria-label="Tank count">
        ${[2, 3, 4, 5, 6, 7, 8]
          .map(
            (n) => `
              <button
                type="button"
                class="tr-num-btn ${n === totalTanks ? 'is-selected' : ''}"
                data-rumble-count="${n}"
                aria-label="${n} tanks"
                aria-pressed="${n === totalTanks}"
              >${n}</button>
            `
          )
          .join('')}
      </div>

      <div class="tr-picker-row" role="group" aria-label="Battle rules">
        <button
          type="button"
          class="tr-toggle-btn ${alliance === 'ffa' ? 'is-selected' : ''}"
          data-rumble-alliance="ffa"
          aria-pressed="${alliance === 'ffa'}"
        >
          <span class="tr-ico-xs">${OBJECT_ICONS.skirmish}</span>
          <span>FFA</span>
        </button>
        <button
          type="button"
          class="tr-toggle-btn ${alliance === 'duel' ? 'is-selected' : ''}"
          data-rumble-alliance="duel"
          aria-pressed="${alliance === 'duel'}"
        >
          <span class="tr-ico-xs">${OBJECT_ICONS.target}</span>
          <span>1 vs All</span>
        </button>
      </div>

      <button class="tr-launch-btn" type="button" data-action="start-rumble" aria-label="Start Skirmish">
        ${CONTROL_ICONS.play}
      </button>
    </section>
  `;
}

function renderPassPlayPanel(
  selectedBiome: ChapterBiomeId,
  p1TankId: TankRoyaleId,
  p1SkinId: string,
  p2TankId: TankRoyaleId,
  p2SkinId: string
): string {
  return `
    <section class="tr-mode-plate" aria-labelledby="tr-mode-p2-title">
      <div class="tr-mode-head">
        <span class="tr-ico-lg">${OBJECT_ICONS.duel}</span>
        <h2 id="tr-mode-p2-title">2P Duel</h2>
      </div>

      <div class="tr-duel-row">
        <div class="tr-duel-bay">
          <span class="tr-player-tag is-p1">P1</span>
          <div class="tr-duel-tank">${renderTankPreviewSvg(p1TankId, p1SkinId)}</div>
        </div>
        <span class="tr-ico-lg">${OBJECT_ICONS.duel}</span>
        <div class="tr-duel-bay">
          <span class="tr-player-tag is-p2">P2</span>
          <div class="tr-duel-tank">${renderTankPreviewSvg(p2TankId, p2SkinId)}</div>
          <button class="tr-btn tr-btn-sm" type="button" data-action="p2-rand-skin" aria-label="Random Player 2 paint">
            ${OBJECT_ICONS.paintRoller}
          </button>
        </div>
      </div>

      <div class="tr-picker-row" role="group" aria-label="Player 2 tank">
        ${TANK_CHASSIS.map(
          (t) => `
            <button
              type="button"
              class="tr-pick-btn ${t.id === p2TankId ? 'is-selected' : ''}"
              data-p2-tank="${t.id}"
              aria-label="${t.name}"
              aria-pressed="${t.id === p2TankId}"
            >
              <span class="tr-pick-art">${CHASSIS_ICONS[t.id]}</span>
            </button>
          `
        ).join('')}
      </div>

      <div class="tr-picker-row" role="group" aria-label="Arena biome">
        ${CHAPTER_BIOMES.map(
          (b) => `
            <button
              type="button"
              class="tr-pick-btn ${b.id === selectedBiome ? 'is-selected' : ''}"
              data-p2-biome="${b.id}"
              aria-label="${b.name}"
              aria-pressed="${b.id === selectedBiome}"
            >
              <span class="tr-pick-art">${BIOME_ICONS[b.id]}</span>
            </button>
          `
        ).join('')}
      </div>

      <button class="tr-launch-btn" type="button" data-action="start-passplay" aria-label="Start 2P Duel">
        ${CONTROL_ICONS.play}
      </button>
    </section>
  `;
}

function renderTutorialPanel(
  chassisId: TankRoyaleId,
  skinId: string,
  tutorialDone: boolean
): string {
  return `
    <section class="tr-mode-plate" aria-labelledby="tr-mode-tut-title">
      <div class="tr-mode-head">
        <span class="tr-ico-lg">${OBJECT_ICONS.tutorial}</span>
        <h2 id="tr-mode-tut-title">Tutorial</h2>
      </div>
      <div class="tr-duel-row">
        <div class="tr-mode-tank">${renderTankPreviewSvg(chassisId, skinId)}</div>
        <span class="tr-ico-xl">${OBJECT_ICONS.target}</span>
      </div>
      <div class="tr-mode-facts">
        <span class="tr-fact-pill ${tutorialDone ? '' : 'is-accent'}">
          <span class="tr-ico-xs">${tutorialDone ? CONTROL_ICONS.check : OBJECT_ICONS.coin}</span>
          <span>${tutorialDone ? 'Done' : '+100'}</span>
        </span>
      </div>
      <button class="tr-launch-btn" type="button" data-action="play-tutorial" aria-label="Start Tutorial">
        ${CONTROL_ICONS.play}
      </button>
    </section>
  `;
}
