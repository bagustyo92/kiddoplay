import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CosmoGulpAudio } from './audio';
import {
  COSMO_GULP_CHAPTER_BY_ID,
  getPartByLevelId,
  TIER_RADIUS_THRESHOLDS,
} from './catalog';
import { CosmoGulpControls } from './controls';
import { CosmoGulpEngine } from './engine';
import { holdDialogFocus, openHangarModal } from './HangarModal';
import { CG_ICONS, renderPilotPortraitSvg } from './icons';
import { CosmoGulpMusic } from './music';
import { CosmoGulpRenderer } from './renderer';
import {
  TOTAL_COSMO_GULP_LEVELS,
  type AlienRingEntity,
  type CosmoGulpEvent,
  type CosmoGulpMatchConfig,
  type CosmoGulpPilotId,
  type CosmoGulpRingId,
  type CosmoGulpTrailId,
  type MidStageEventKind,
} from './types';

export interface CosmoGulpPlayOptions {
  container: HTMLElement;
  profileId: ProfileId;
  config: CosmoGulpMatchConfig;
  onBackToMenu: () => void;
  onStartMatch: (config: CosmoGulpMatchConfig) => void;
}

export interface CosmoGulpPlayHandle {
  unmount: () => void;
  refresh: () => void;
}

interface CosmoGulpDebugHook {
  getStats: () => ReturnType<CosmoGulpRenderer['getStats']> | null;
  getState: () => {
    mode: CosmoGulpMatchConfig['mode'];
    chapterId: CosmoGulpMatchConfig['chapterId'];
    levelId: number;
    phase: number;
    tier: number;
    radius: number;
    score: number;
    combo: number;
    surgeCharge: number;
    swallowedProps: number;
    totalSwallowableProps: number;
    relicsFound: number;
    timeRemaining: number;
    tutorialStep: number;
    finished: boolean;
    won: boolean;
    earnedStars: number;
  };
}

declare global {
  interface Window {
    __COSMO_GULP_DEBUG__?: CosmoGulpDebugHook;
  }
}

const TIER_RING_RADIUS = 26;
const TIER_RING_CIRC = 2 * Math.PI * TIER_RING_RADIUS;
const SURGE_RING_RADIUS = 36;
const SURGE_RING_CIRC = 2 * Math.PI * SURGE_RING_RADIUS;

const EVENT_LABELS: Record<MidStageEventKind, string> = {
  'pinata-rain': 'Pinata Drop!',
  'rolling-convoy': 'Toy Convoy!',
  'star-shower': 'Star Shower!',
  'crystal-surge': 'Crystal Surge!',
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function getTierFraction(ring: AlienRingEntity): number {
  const tier = ring.tier;
  if (tier === 5) return 1;
  const lo = TIER_RADIUS_THRESHOLDS[tier - 1];
  const hi = TIER_RADIUS_THRESHOLDS[tier];
  return Math.max(0, Math.min(1, (ring.radius - lo) / Math.max(0.01, hi - lo)));
}

function getPlayerRank(rings: readonly AlienRingEntity[]): number {
  const player = rings[0];
  if (!player) return 1;
  let ahead = 0;
  for (let i = 1; i < rings.length; i++) {
    if (rings[i].score > player.score) ahead += 1;
  }
  return ahead + 1;
}

function renderRelicPips(found: number, total: number): string {
  let html = '';
  for (let i = 0; i < total; i++) {
    html += `<span class="cg-relic-pip">${i < found ? CG_ICONS.relic : CG_ICONS.relicHollow}</span>`;
  }
  return html;
}

function renderSummaryStars(earned: number): string {
  let html = '';
  for (let i = 1; i <= 3; i++) {
    html += `<span class="cg-summary-star">${i <= earned ? CG_ICONS.star : CG_ICONS.starHollow}</span>`;
  }
  return html;
}

export function mountCosmoGulpPlayView(opts: CosmoGulpPlayOptions): CosmoGulpPlayHandle {
  const { container, profileId, onBackToMenu, onStartMatch } = opts;
  const config: CosmoGulpMatchConfig = { ...opts.config };
  const isTutorial = config.mode === 'tutorial';
  const isFreeSweep = config.mode === 'free-sweep';
  const isRivalScramble = config.mode === 'rival-scramble';
  const showManualSurge = (config.difficulty !== 'cozy' && !config.kidsAssist) || isTutorial;
  const alreadySawTutorial = appStore.getProfile(profileId).cosmoGulp.tutorialSeen;

  const engine = new CosmoGulpEngine(config);
  const audio = new CosmoGulpAudio();
  const music = new CosmoGulpMusic();

  let unmounted = false;
  let paused = false;
  let summaryRecorded = false;
  let summaryVisible = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let releaseModalFocus: (() => void) | null = null;
  let closeHangar: (() => void) | null = null;
  let renderer: CosmoGulpRenderer | null = null;
  let controls: CosmoGulpControls | null = null;
  let lastTutorialPose = '';
  let lastRelicKey = '';
  let lastTier = -1;
  let lastCombo = -1;
  let lastScore = -1;
  let lastClockText = '';
  let lastRank = -1;

  const reducedMotionMq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = reducedMotionMq?.matches ?? false;

  const root = document.createElement('div');
  root.className = `cg-root cg-play ${isTutorial ? 'is-tutorial' : ''}`;
  root.innerHTML = `
    <canvas class="cg-canvas" aria-label="Cosmo Gulp playfield"></canvas>

    <div class="cg-webgl-fallback" data-el="fallback" hidden>
      <p>3D display could not start on this device.</p>
      <button type="button" class="cg-btn cg-btn-primary" data-action="fallback-back">Back to Map</button>
    </div>

    <header class="cg-hud">
      <div class="cg-hud-left">
        <div class="cg-tier-porthole" data-el="tier-porthole" role="img" aria-label="Size Tier 1">
          <svg class="cg-tier-ring-svg" viewBox="0 0 60 60" aria-hidden="true">
            <circle class="cg-ring-track" cx="30" cy="30" r="${TIER_RING_RADIUS}" />
            <circle
              class="cg-ring-fill"
              data-el="tier-arc"
              cx="30"
              cy="30"
              r="${TIER_RING_RADIUS}"
              stroke-dasharray="${TIER_RING_CIRC.toFixed(2)}"
              stroke-dashoffset="${TIER_RING_CIRC.toFixed(2)}"
            />
          </svg>
          <span class="cg-tier-num" data-el="tier-num">1</span>
        </div>

        <div class="cg-hud-pill" data-el="score-pill" role="img" aria-label="Score 0">
          <span data-el="score-num">0</span>
        </div>

        <div class="cg-hud-pill cg-combo-pill" data-el="combo-pill" hidden>
          <span data-el="combo-num">x2</span>
        </div>

        ${
          config.mode === 'campaign'
            ? `<div class="cg-hud-pill cg-relic-pill" data-el="relic-pill" role="img" aria-label="0 of 3 relics"></div>`
            : ''
        }
      </div>

      <div class="cg-hud-center" aria-live="polite">
        <div class="cg-hud-pill cg-timer-pill" data-el="timer-pill" hidden>
          <span class="cg-ico-xs">${CG_ICONS.timer}</span>
          <span data-el="timer-num">0:00</span>
        </div>

        ${
          isRivalScramble
            ? `<div class="cg-hud-pill cg-rank-pill" data-el="rank-pill">
                <span class="cg-ico-xs" data-el="rank-ico">${CG_ICONS.rivalScramble}</span>
                <span data-el="rank-num">#1</span>
              </div>`
            : ''
        }

        <div class="cg-phase-banner" data-el="mega-banner" hidden>MEGA SWEEP!</div>
        <div class="cg-event-banner" data-el="event-banner" hidden></div>
      </div>

      <div class="cg-hud-right">
        ${
          isFreeSweep
            ? `<button type="button" class="cg-btn cg-btn-accent cg-done-btn" data-action="finish-free" aria-label="Finish Free Sweep">
                <span class="cg-ico-sm">${CG_ICONS.check}</span>
                <span>Done</span>
              </button>`
            : ''
        }

        <button type="button" class="cg-btn cg-hud-btn" data-action="sound" aria-label="Toggle sound" aria-pressed="true"></button>

        <button type="button" class="cg-btn cg-hud-btn" data-action="pause" aria-label="Pause game">
          ${CG_ICONS.pause}
        </button>
      </div>
    </header>

    <button
      type="button"
      class="cg-surge-btn"
      data-action="surge"
      aria-label="Magnet Surge charging"
      disabled
      ${showManualSurge ? '' : 'hidden'}
    >
      <svg class="cg-surge-arc" viewBox="0 0 80 80" aria-hidden="true">
        <circle class="cg-surge-track" cx="40" cy="40" r="${SURGE_RING_RADIUS}" />
        <circle
          class="cg-surge-fill"
          data-el="surge-arc"
          cx="40"
          cy="40"
          r="${SURGE_RING_RADIUS}"
          stroke-dasharray="${SURGE_RING_CIRC.toFixed(2)}"
          stroke-dashoffset="${SURGE_RING_CIRC.toFixed(2)}"
        />
      </svg>
      <span class="cg-surge-icon">${CG_ICONS.surge}</span>
    </button>

    ${
      isTutorial
        ? `<div class="cg-spot-layer" data-el="spot-layer">
            <div class="cg-ghost-stage" data-el="ghost-stage" aria-hidden="true"></div>
            <div class="cg-spot-bar">
              <div class="cg-spot-dots" data-el="spot-dots" aria-hidden="true">
                <span class="is-active"></span>
                <span></span>
                <span></span>
              </div>
              <button type="button" class="cg-btn cg-btn-primary cg-spot-btn" data-action="tut-next" aria-label="Next step">
                ${CG_ICONS.next}
              </button>
              <button type="button" class="cg-btn cg-spot-btn" data-action="tut-skip" aria-label="Skip tutorial">
                ${CG_ICONS.skip}
              </button>
            </div>
          </div>`
        : ''
    }

    <div data-el="modal-slot"></div>
  `;

  container.innerHTML = '';
  container.appendChild(root);

  const canvas = root.querySelector<HTMLCanvasElement>('.cg-canvas')!;
  const fallbackEl = root.querySelector<HTMLElement>('[data-el="fallback"]')!;
  const tierPorthole = root.querySelector<HTMLElement>('[data-el="tier-porthole"]')!;
  const tierArc = root.querySelector<SVGCircleElement>('[data-el="tier-arc"]')!;
  const tierNum = root.querySelector<HTMLElement>('[data-el="tier-num"]')!;
  const scorePill = root.querySelector<HTMLElement>('[data-el="score-pill"]')!;
  const scoreNum = root.querySelector<HTMLElement>('[data-el="score-num"]')!;
  const comboPill = root.querySelector<HTMLElement>('[data-el="combo-pill"]')!;
  const comboNum = root.querySelector<HTMLElement>('[data-el="combo-num"]')!;
  const relicPill = root.querySelector<HTMLElement>('[data-el="relic-pill"]');
  const timerPill = root.querySelector<HTMLElement>('[data-el="timer-pill"]')!;
  const timerNum = root.querySelector<HTMLElement>('[data-el="timer-num"]')!;
  const rankIco = root.querySelector<HTMLElement>('[data-el="rank-ico"]');
  const rankNum = root.querySelector<HTMLElement>('[data-el="rank-num"]');
  const megaBanner = root.querySelector<HTMLElement>('[data-el="mega-banner"]')!;
  const eventBanner = root.querySelector<HTMLElement>('[data-el="event-banner"]')!;
  const soundBtn = root.querySelector<HTMLButtonElement>('[data-action="sound"]')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-action="pause"]')!;
  const surgeBtn = root.querySelector<HTMLButtonElement>('[data-action="surge"]')!;
  const surgeArc = root.querySelector<SVGCircleElement>('[data-el="surge-arc"]')!;
  const spotLayer = root.querySelector<HTMLElement>('[data-el="spot-layer"]');
  const ghostStage = root.querySelector<HTMLElement>('[data-el="ghost-stage"]');
  const spotDots = root.querySelector<HTMLElement>('[data-el="spot-dots"]');
  const modalSlot = root.querySelector<HTMLElement>('[data-el="modal-slot"]')!;

  const syncMusicEnabled = () => {
    const audioState = appStore.getState().audio;
    const cgSettings = appStore.getState().cosmoGulpSettings;
    music.setEnabled(!audioState.muted && cgSettings.bgmEnabled);
  };

  const syncSoundButton = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CG_ICONS.soundOff : CG_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
    soundBtn.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    syncMusicEnabled();
  };
  syncSoundButton();

  try {
    renderer = new CosmoGulpRenderer(canvas, engine.state, {
      isDark: getTheme() === 'dark',
      reducedMotion,
    });
    const rect = root.getBoundingClientRect();
    renderer.resize(Math.max(1, rect.width), Math.max(1, rect.height));
  } catch {
    renderer = null;
    canvas.hidden = true;
    fallbackEl.hidden = false;
  }

  const launchChapter1Part1 = () => {
    const part1 = getPartByLevelId(1);
    const prog = appStore.getProfile(profileId).cosmoGulp;
    const settings = appStore.getState().cosmoGulpSettings;
    onStartMatch({
      mode: 'campaign',
      chapterId: 'sunny-toytown',
      partIndex: 1,
      levelId: 1,
      difficulty: prog.selectedDifficulty,
      seed: part1.seed,
      pilotId: prog.selectedPilotId as CosmoGulpPilotId,
      ringId: prog.selectedRingId as CosmoGulpRingId,
      trailId: prog.selectedTrailId as CosmoGulpTrailId,
      kidsAssist: settings.kidsAssist,
    });
  };

  const startMusicOnFirstInteract = () => {
    audioManager.unlock();
    syncMusicEnabled();
    music.start(config.chapterId);
  };

  controls = new CosmoGulpControls(root, {
    onFirstInteract: startMusicOnFirstInteract,
  });

  // Also kick music immediately if audio context is already unlocked
  syncMusicEnabled();
  music.start(config.chapterId);

  const clearModal = () => {
    closeHangar?.();
    closeHangar = null;
    releaseModalFocus?.();
    releaseModalFocus = null;
    modalSlot.innerHTML = '';
  };

  const openPauseModal = () => {
    if (paused || summaryVisible || unmounted) return;
    paused = true;
    controls?.reset();
    audio.playUiTap();

    clearModal();
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop cg-root cg-modal-backdrop';
    backdrop.innerHTML = `
      <div class="cg-dialog cg-summary-dialog" role="dialog" aria-modal="true" aria-labelledby="cg-pause-title" tabindex="-1">
        <div class="cg-dialog-head">
          <span class="cg-head-emblem" aria-hidden="true">${CG_ICONS.pause}</span>
          <h2 id="cg-pause-title" class="cg-dialog-title">Paused</h2>
        </div>

        <div class="cg-modal-actions">
          <button type="button" class="cg-btn cg-btn-primary cg-btn-span" data-modal="resume">
            <span class="cg-ico-sm">${CG_ICONS.play}</span>
            <span>Resume</span>
          </button>
          <button type="button" class="cg-btn" data-modal="restart">
            <span class="cg-ico-sm">${CG_ICONS.replay}</span>
            <span>Restart</span>
          </button>
          <button type="button" class="cg-btn" data-modal="map">
            <span class="cg-ico-sm">${CG_ICONS.back}</span>
            <span>Map</span>
          </button>
        </div>
      </div>
    `;
    modalSlot.appendChild(backdrop);

    const dialog = backdrop.querySelector<HTMLElement>('.cg-dialog')!;
    const resume = () => {
      if (!paused || summaryVisible) return;
      paused = false;
      lastFrameMs = performance.now();
      clearModal();
      pauseBtn.focus();
    };

    releaseModalFocus = holdDialogFocus(dialog, resume);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        audio.playUiTap();
        resume();
      }
    });
    backdrop.querySelector('[data-modal="resume"]')?.addEventListener('click', () => {
      audio.playUiTap();
      resume();
    });
    backdrop.querySelector('[data-modal="restart"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onStartMatch({ ...config });
    });
    backdrop.querySelector('[data-modal="map"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onBackToMenu();
    });
  };

  const openSummaryModal = () => {
    if (summaryVisible || unmounted) return;
    summaryVisible = true;
    controls?.reset();
    clearModal();

    const s = engine.state;
    const player = engine.getPlayerRing();
    const rewardCoins = isTutorial && alreadySawTutorial ? 0 : s.coinsEarned;

    let unlockedNewPilot: string | null = null;
    if (!summaryRecorded) {
      summaryRecorded = true;
      const result = appStore.recordCosmoGulpRun(profileId, {
        mode: config.mode,
        chapterId: config.chapterId,
        levelId: config.levelId > 0 ? config.levelId : undefined,
        stars: s.earnedStars,
        score: player.score,
        coinsEarned: rewardCoins,
        relicsFound: s.relicsFound,
        swallowedCount: player.swallowedCount,
        bestCombo: player.bestCombo,
        won: s.won,
      });
      unlockedNewPilot = result.unlockedNewPilot;
    }

    const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
    const titleText = isTutorial
      ? 'Ready to Gulp!'
      : isFreeSweep
        ? 'Free Sweep!'
        : s.won
          ? s.landmarkSwallowed
            ? 'MEGA CLEAR!'
            : 'Victory!'
          : 'Time Up!';

    const canNextPart =
      config.mode === 'campaign' && s.won && config.levelId >= 1 && config.levelId < TOTAL_COSMO_GULP_LEVELS;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop cg-root cg-modal-backdrop';
    backdrop.innerHTML = `
      <div class="cg-dialog cg-summary-dialog" role="dialog" aria-modal="true" aria-labelledby="cg-sum-title" tabindex="-1">
        <h2 id="cg-sum-title" class="cg-dialog-title">${titleText}</h2>

        ${
          isTutorial
            ? ''
            : isFreeSweep
              ? `<div class="cg-summary-stars"><span class="cg-summary-star">${CG_ICONS.freeSweep}</span></div>`
              : `<div class="cg-summary-stars" role="img" aria-label="${s.earnedStars} of 3 stars">${renderSummaryStars(s.earnedStars)}</div>`
        }

        <div class="cg-summary-stats">
          ${
            isTutorial
              ? ''
              : `<span class="cg-stat-pill" role="img" aria-label="Score ${player.score}">
                  <span>${player.score}</span>
                </span>`
          }
          <span class="cg-stat-pill cg-coin-pill" role="img" aria-label="${rewardCoins} Cosmic Coins earned">
            <span class="cg-ico-sm">${CG_ICONS.coin}</span>
            <strong>+${rewardCoins}</strong>
          </span>
          ${
            config.mode === 'campaign'
              ? `<span class="cg-stat-pill" role="img" aria-label="${s.relicsFound} of ${s.relicsTotal} relics found">
                  <span class="cg-ico-sm">${CG_ICONS.relic}</span>
                  <strong>${s.relicsFound}/${s.relicsTotal}</strong>
                </span>`
              : ''
          }
        </div>

        ${
          unlockedNewPilot === 'nova'
            ? `<div class="cg-unlock-banner">
                <span class="cg-unlock-art">${renderPilotPortraitSvg('nova')}</span>
                <span>Nova Unlocked!</span>
              </div>`
            : ''
        }

        <div class="cg-modal-actions">
          ${
            isTutorial
              ? `<button type="button" class="cg-btn cg-btn-accent cg-btn-span" data-modal="play-ch1">
                  <span class="cg-ico-sm">${CG_ICONS.play}</span>
                  <span>Play ${chapter.shortName}!</span>
                </button>`
              : canNextPart
                ? `<button type="button" class="cg-btn cg-btn-accent cg-btn-span" data-modal="next-part">
                    <span class="cg-ico-sm">${CG_ICONS.next}</span>
                    <span>Next Part</span>
                  </button>`
                : ''
          }
          <button type="button" class="cg-btn cg-btn-primary" data-modal="replay">
            <span class="cg-ico-sm">${CG_ICONS.replay}</span>
            <span>Replay</span>
          </button>
          <button type="button" class="cg-btn" data-modal="hangar">
            <span class="cg-ico-sm">${CG_ICONS.hangar}</span>
            <span>Hangar</span>
          </button>
          <button type="button" class="cg-btn cg-btn-span" data-modal="map">
            <span class="cg-ico-sm">${CG_ICONS.back}</span>
            <span>Map</span>
          </button>
        </div>
      </div>
    `;
    modalSlot.appendChild(backdrop);

    const dialog = backdrop.querySelector<HTMLElement>('.cg-dialog')!;
    const goMap = () => {
      audio.playUiTap();
      onBackToMenu();
    };
    releaseModalFocus = holdDialogFocus(dialog, goMap);

    backdrop.querySelector('[data-modal="play-ch1"]')?.addEventListener('click', () => {
      audio.playUiTap();
      launchChapter1Part1();
    });

    backdrop.querySelector('[data-modal="next-part"]')?.addEventListener('click', () => {
      audio.playUiTap();
      const nextPart = getPartByLevelId(config.levelId + 1);
      const prog = appStore.getProfile(profileId).cosmoGulp;
      const settings = appStore.getState().cosmoGulpSettings;
      onStartMatch({
        mode: 'campaign',
        chapterId: nextPart.chapterId,
        partIndex: nextPart.partIndex,
        levelId: nextPart.levelId,
        difficulty: prog.selectedDifficulty,
        seed: nextPart.seed,
        pilotId: prog.selectedPilotId as CosmoGulpPilotId,
        ringId: prog.selectedRingId as CosmoGulpRingId,
        trailId: prog.selectedTrailId as CosmoGulpTrailId,
        kidsAssist: settings.kidsAssist,
      });
    });

    backdrop.querySelector('[data-modal="replay"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onStartMatch({ ...config });
    });

    backdrop.querySelector('[data-modal="hangar"]')?.addEventListener('click', () => {
      audio.playUiTap();
      closeHangar?.();
      closeHangar = openHangarModal({
        profileId,
        onClose: () => {
          closeHangar = null;
        },
        onTap: () => audio.playUiTap(),
        onPurchase: () => audio.playPurchase(),
      });
    });

    backdrop.querySelector('[data-modal="map"]')?.addEventListener('click', goMap);
  };

  const syncHud = () => {
    const s = engine.state;
    const player = engine.getPlayerRing();

    const tierFrac = getTierFraction(player);
    tierArc.style.strokeDashoffset = (TIER_RING_CIRC * (1 - tierFrac)).toFixed(2);
    tierPorthole.classList.toggle('is-max', player.tier >= 5);
    if (player.tier !== lastTier) {
      lastTier = player.tier;
      tierNum.textContent = String(player.tier);
      tierPorthole.setAttribute('aria-label', `Size Tier ${player.tier}`);
    }

    if (player.score !== lastScore) {
      lastScore = player.score;
      scoreNum.textContent = String(player.score);
      scorePill.setAttribute('aria-label', `Score ${player.score}`);
    }

    const showCombo = player.combo >= 2;
    comboPill.hidden = !showCombo;
    if (showCombo && player.combo !== lastCombo) {
      lastCombo = player.combo;
      comboNum.textContent = `x${player.combo}`;
    } else if (!showCombo) {
      lastCombo = 1;
    }

    if (relicPill) {
      const relicKey = `${s.relicsFound}/${s.relicsTotal}`;
      if (relicKey !== lastRelicKey) {
        lastRelicKey = relicKey;
        relicPill.innerHTML = renderRelicPips(s.relicsFound, s.relicsTotal);
        relicPill.setAttribute('aria-label', `${s.relicsFound} of ${s.relicsTotal} relics`);
      }
    }

    if (s.timeRemaining >= 0) {
      timerPill.hidden = false;
      const clockText = formatClock(s.timeRemaining);
      if (clockText !== lastClockText) {
        lastClockText = clockText;
        timerNum.textContent = clockText;
      }
      timerPill.classList.toggle('is-urgent', s.timeRemaining <= 15);
    } else {
      timerPill.hidden = true;
    }

    if (isRivalScramble && rankNum && rankIco) {
      const rank = getPlayerRank(s.rings);
      if (rank !== lastRank) {
        lastRank = rank;
        rankNum.textContent = `#${rank}`;
        rankIco.innerHTML = rank === 1 ? CG_ICONS.crown : CG_ICONS.rivalScramble;
      }
    }

    megaBanner.hidden = s.phase !== 4;
    if (s.midEventBannerTimer > 0 && s.phase !== 4) {
      eventBanner.hidden = false;
      eventBanner.textContent = EVENT_LABELS[s.midEventKind] ?? 'Bonus Event!';
    } else {
      eventBanner.hidden = true;
    }

    if (showManualSurge) {
      const surgeFrac = player.surgeTimer > 0 ? 1 : Math.max(0, Math.min(1, player.surgeCharge / 100));
      const ready = player.surgeCharge >= 100 && player.surgeTimer <= 0;
      const active = player.surgeTimer > 0;
      surgeArc.style.strokeDashoffset = (SURGE_RING_CIRC * (1 - surgeFrac)).toFixed(2);
      surgeBtn.classList.toggle('is-ready', ready);
      surgeBtn.classList.toggle('is-active', active);
      surgeBtn.disabled = !ready;
      surgeBtn.setAttribute(
        'aria-label',
        active
          ? 'Magnet Surge active'
          : ready
            ? 'Trigger Magnet Surge'
            : `Magnet Surge ${Math.round(surgeFrac * 100)} percent`
      );
    }

    // Zero-text interactive tutorial spotlight dots + animated ghost hand
    if (isTutorial && spotLayer && ghostStage && spotDots) {
      const hideSpot = paused || summaryVisible || s.finished;
      spotLayer.hidden = hideSpot;
      if (!hideSpot) {
        const dots = spotDots.querySelectorAll('span');
        dots.forEach((dot, idx) => {
          dot.classList.toggle('is-done', idx < s.tutorialStep);
          dot.classList.toggle('is-active', idx === s.tutorialStep);
        });

        const surgeReady = s.tutorialStep === 2 && player.surgeCharge >= 100 && player.surgeTimer <= 0;
        const pose = s.tutorialStep === 0 ? 'is-drag' : surgeReady ? 'is-surge' : 'is-up';
        if (pose !== lastTutorialPose) {
          lastTutorialPose = pose;
          ghostStage.innerHTML = `
            <div class="cg-ghost-cue ${pose}">
              ${pose === 'is-surge' ? '' : `<div class="cg-ghost-arrows">${CG_ICONS.dragArrows}</div>`}
              <div class="cg-ghost-hand">${CG_ICONS.ghostHand}</div>
            </div>
          `;
        }
      }
    }
  };

  const handleEvents = (events: CosmoGulpEvent[]) => {
    if (events.length === 0) return;
    audio.handleEvents(events);
    for (const ev of events) {
      if (ev.type === 'size-up' && ev.byPlayer) {
        music.duck(750);
      } else if (ev.type === 'landmark-gulp') {
        music.duck(1100);
      } else if (ev.type === 'stage-complete') {
        music.duck(1200);
      }
    }
  };

  const onResize = () => {
    if (!renderer || unmounted) return;
    const rect = root.getBoundingClientRect();
    renderer.resize(Math.max(1, rect.width), Math.max(1, rect.height));
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(root);

  const unsubTheme = subscribeTheme((mode) => {
    renderer?.setDark(mode === 'dark');
  });

  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    renderer?.setReducedMotion(reducedMotion);
  };
  reducedMotionMq?.addEventListener('change', onMotionChange);

  const onGlobalKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.modal-backdrop')) return;
    e.preventDefault();
    openPauseModal();
  };
  document.addEventListener('keydown', onGlobalKeyDown);

  const onVisibilityChange = () => {
    if (document.hidden && !paused && !summaryVisible && !engine.state.finished) {
      openPauseModal();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    syncSoundButton();
    if (!muted) audio.playUiTap();
  });

  pauseBtn.addEventListener('click', () => openPauseModal());

  surgeBtn.addEventListener('click', () => {
    if (paused || summaryVisible || surgeBtn.disabled) return;
    audio.playUiTap();
    controls?.requestSurge();
  });

  root.querySelector('[data-action="finish-free"]')?.addEventListener('click', () => {
    if (paused || summaryVisible) return;
    audio.playUiTap();
    engine.forceFinishFreeSweep();
  });

  root.querySelector('[data-action="fallback-back"]')?.addEventListener('click', () => {
    audio.playUiTap();
    onBackToMenu();
  });

  if (isTutorial) {
    root.querySelector('[data-action="tut-next"]')?.addEventListener('click', () => {
      audio.playUiTap();
      engine.advanceTutorialStepManual();
      syncHud();
    });
    root.querySelector('[data-action="tut-skip"]')?.addEventListener('click', () => {
      audio.playUiTap();
      appStore.markCosmoGulpTutorialSeen(profileId);
      launchChapter1Part1();
    });
  }

  window.__COSMO_GULP_DEBUG__ = {
    getStats: () => renderer?.getStats() ?? null,
    getState: () => {
      const s = engine.state;
      const p = engine.getPlayerRing();
      return {
        mode: s.config.mode,
        chapterId: s.config.chapterId,
        levelId: s.config.levelId,
        phase: s.phase,
        tier: p.tier,
        radius: Number(p.radius.toFixed(3)),
        score: p.score,
        combo: p.combo,
        surgeCharge: Math.round(p.surgeCharge),
        swallowedProps: s.swallowedProps,
        totalSwallowableProps: s.totalSwallowableProps,
        relicsFound: s.relicsFound,
        timeRemaining: s.timeRemaining,
        tutorialStep: s.tutorialStep,
        finished: s.finished,
        won: s.won,
        earnedStars: s.earnedStars,
      };
    },
  };

  lastFrameMs = performance.now();
  const loop = (nowMs: number) => {
    if (unmounted) return;
    const rawDt = Math.max(0, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;
    const dt = Math.min(0.05, rawDt);

    let frameEvents: CosmoGulpEvent[] = [];
    if (!paused && !summaryVisible && !engine.state.finished) {
      const input = controls ? controls.sample() : { moveX: 0, moveZ: 0, triggerSurge: false };
      frameEvents = engine.step(dt, input);
      handleEvents(frameEvents);

      const p = engine.getPlayerRing();
      music.setIntensity(p.tier, p.combo, p.surgeTimer > 0, engine.state.phase === 4);
    }

    renderer?.render(engine.state, paused ? 0 : dt, frameEvents);
    syncHud();

    if (engine.state.finished && !summaryVisible) {
      openSummaryModal();
    }

    rafId = requestAnimationFrame(loop);
  };

  syncHud();
  rafId = requestAnimationFrame(loop);

  return {
    unmount() {
      unmounted = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      unsubTheme();
      reducedMotionMq?.removeEventListener('change', onMotionChange);
      document.removeEventListener('keydown', onGlobalKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearModal();
      controls?.dispose();
      controls = null;
      renderer?.dispose();
      renderer = null;
      audio.dispose();
      music.stop();
      music.dispose();
      if (window.__COSMO_GULP_DEBUG__) {
        delete window.__COSMO_GULP_DEBUG__;
      }
    },
    refresh() {
      syncSoundButton();
      syncHud();
    },
  };
}
