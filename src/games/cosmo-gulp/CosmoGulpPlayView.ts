import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CosmoGulpAudio } from './audio';
import {
  COSMO_GULP_CHAPTER_BY_ID,
  getPartByLevelId,
  PROP_SPECS,
} from './catalog';
import { CosmoGulpControls } from './controls';
import { CosmoGulpEngine } from './engine';
import { holdDialogFocus, openHangarModal } from './HangarModal';
import { CG_ICONS, getChapterEmblemSvg, renderPilotPortraitSvg } from './icons';
import { CosmoGulpMusic } from './music';
import { CosmoGulpRenderer } from './renderer';
import {
  FIXED_STEP_SEC,
  MAX_HOLE_LEVEL,
  TOTAL_COSMO_GULP_LEVELS,
  type AlienRingEntity,
  type CosmoGulpBurstId,
  type CosmoGulpEvent,
  type CosmoGulpMatchConfig,
  type CosmoGulpPilotId,
  type CosmoGulpRingId,
  type CosmoGulpTrailId,
  type CosmoGulpVortexId,
  type MidStageEventKind,
  type PropArchetypeId,
  type RadarTargetKind,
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
    level: number;
    xp: number;
    radius: number;
    x: number;
    z: number;
    score: number;
    combo: number;
    surgeCharge: number;
    swallowedProps: number;
    rivalsEaten: number;
    relicsFound: number;
    timeRemaining: number;
    goalProgress: number;
    ranking: number[];
    rivals: Array<{
      id: number;
      level: number;
      x: number;
      z: number;
      respawnTimer: number;
      eliminated: boolean;
    }>;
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

const LEVEL_RING_CIRC = 2 * Math.PI * 26;
const SURGE_RING_CIRC = 2 * Math.PI * 36;
const DIAL_CIRC = 2 * Math.PI * 34;
const GAUGE_CIRC = 2 * Math.PI * 19;
const MAX_STEPS_PER_FRAME = 5;
const DANGER_SHOW_MS = 1400;
const BOARD_ROWS = 4;
const RADAR_POOL_SIZE = 4;

interface RadarSlotDom {
  root: HTMLElement;
  ptr: HTMLElement;
  ico: HTMLElement;
  tag: HTMLElement;
  visible: boolean;
  kind: RadarTargetKind | '';
  iconKey: string;
  label: string;
  x: number;
  y: number;
  angleDeg: number;
  ptrDist: number;
}

const TUTORIAL_CAR = `<svg viewBox="0 0 32 32" aria-hidden="true">
  <path d="M3 19 L8 17 L11 9 H21 L25 17 L29 19 V24 H3 Z" fill="#E4513F" stroke="#142D30" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M12.5 11.5 H19.5 L22 17 H10.5 Z" fill="#CFEFF8"/>
  <circle cx="9.5" cy="24" r="4" fill="#22363A"/>
  <circle cx="22.5" cy="24" r="4" fill="#22363A"/>
</svg>`;

const EVENT_LABELS: Record<MidStageEventKind, string> = {
  'pinata-rain': 'Pinata Drop!',
  'rolling-convoy': 'Toy Convoy!',
  'star-shower': 'Star Shower!',
  'crystal-surge': 'Crystal Surge!',
};

const TOY_ICONS: Partial<Record<PropArchetypeId, string>> = {
  'toy-block': CG_ICONS.toyBlock,
  'toy-ball': CG_ICONS.toyBall,
  duck: CG_ICONS.duck,
  cupcake: CG_ICONS.cupcake,
  'gift-box': CG_ICONS.giftBox,
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

/** Steps of 1/200 so an arc is rewritten only when the change is visible. */
function quantize(value: number): number {
  return Math.round(Math.max(0, Math.min(1, value)) * 200) / 200;
}

function toHex(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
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

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

function renderStat(icon: string, value: string, label: string, extra = ''): string {
  return `<span class="cg-stat-pill ${extra}" role="img" aria-label="${label}">
    <span class="cg-ico-sm">${icon}</span>
    <strong>${value}</strong>
  </span>`;
}

export function mountCosmoGulpPlayView(opts: CosmoGulpPlayOptions): CosmoGulpPlayHandle {
  const { container, profileId, onBackToMenu, onStartMatch } = opts;
  const config: CosmoGulpMatchConfig = { ...opts.config };
  const isTutorial = config.mode === 'tutorial';
  const isFreeSweep = config.mode === 'free-sweep';
  const isRivalScramble = config.mode === 'rival-scramble';
  const showManualSurge = config.difficulty !== 'cozy' || isTutorial;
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
  let accumulator = 0;
  let alpha = 1;
  let dangerRingId = -1;
  let dangerUntil = 0;
  let viewWidth = 1;
  let viewHeight = 1;
  let magnetMax = 1;
  let turboMax = 1;
  let toastText = '';
  let toastTone: 'gold' | 'primary' = 'primary';
  let toastUntil = 0;
  const hudCache = new Map<string, string | number | boolean>();
  hudCache.set('combo:fever', false);
  /** True when the value differs from what the page shows, so DOM writes happen only on change. */
  const changed = (key: string, value: string | number | boolean): boolean => {
    if (hudCache.get(key) === value) return false;
    hudCache.set(key, value);
    return true;
  };
  const showToast = (text: string, tone: 'gold' | 'primary', durationMs = 2600) => {
    toastText = text;
    toastTone = tone;
    toastUntil = performance.now() + durationMs;
  };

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

    <div class="cg-radar-layer" data-el="radar-layer" aria-hidden="true">
      ${Array.from(
        { length: RADAR_POOL_SIZE },
        () => `<div class="cg-radar-arrow" hidden>
          <span class="cg-radar-ptr">${CG_ICONS.radarChevron}</span>
          <span class="cg-radar-badge">
            <span class="cg-radar-ico"></span>
            <span class="cg-radar-tag" hidden></span>
          </span>
        </div>`
      ).join('')}
    </div>

    <header class="cg-hud">
      <div class="cg-hud-left">
        <div class="cg-level-porthole" data-el="level-porthole" role="img" aria-label="Level 1">
          <svg class="cg-level-ring-svg" viewBox="0 0 60 60" aria-hidden="true">
            <circle class="cg-ring-track" cx="30" cy="30" r="26" />
            <circle class="cg-ring-fill" data-el="level-arc" cx="30" cy="30" r="26"
              stroke-dasharray="${LEVEL_RING_CIRC.toFixed(2)}" stroke-dashoffset="${LEVEL_RING_CIRC.toFixed(2)}" />
          </svg>
          <span class="cg-level-tag" aria-hidden="true">LV</span>
          <span class="cg-level-num" data-el="level-num">1</span>
        </div>

        <div class="cg-hud-pill" data-el="score-pill" role="img" aria-label="Score 0">
          <span data-el="score-num">0</span>
        </div>

        ${
          config.mode === 'campaign'
            ? `<div class="cg-hud-pill cg-relic-pill" data-el="relic-pill" role="img" aria-label="0 of 3 relics"></div>`
            : ''
        }

        <div class="cg-gauge" data-el="magnet" role="img" aria-label="Magnet active" hidden>
          <svg class="cg-gauge-svg" viewBox="0 0 44 44" aria-hidden="true">
            <circle class="cg-ring-track" cx="22" cy="22" r="19" />
            <circle class="cg-ring-fill" data-el="magnet-arc" cx="22" cy="22" r="19" stroke-dasharray="${GAUGE_CIRC.toFixed(2)}" />
          </svg>
          <span class="cg-gauge-icon">${CG_ICONS.magnet}</span>
        </div>
        <div class="cg-gauge" data-el="turbo" role="img" aria-label="Turbo active" hidden>
          <svg class="cg-gauge-svg" viewBox="0 0 44 44" aria-hidden="true">
            <circle class="cg-ring-track" cx="22" cy="22" r="19" />
            <circle class="cg-ring-fill" data-el="turbo-arc" cx="22" cy="22" r="19" stroke-dasharray="${GAUGE_CIRC.toFixed(2)}" />
          </svg>
          <span class="cg-gauge-icon">${CG_ICONS.turbo}</span>
        </div>
      </div>

      <div class="cg-hud-center">
        <div class="cg-goal" data-el="goal" role="img" aria-label="Stage goal" hidden>
          <span class="cg-goal-icon" data-el="goal-icon"></span>
          <span class="cg-goal-text" data-el="goal-text"></span>
          <span class="cg-goal-bar" aria-hidden="true"><span data-el="goal-fill"></span></span>
        </div>

        <div class="cg-hud-pill cg-timer-pill" data-el="timer-pill" hidden>
          <span class="cg-ico-xs">${CG_ICONS.timer}</span>
          <span data-el="timer-num">0:00</span>
        </div>

        <div class="cg-hud-pill cg-combo-pill" data-el="combo-pill" hidden>
          <span data-el="combo-num">x2</span>
        </div>

        <div aria-live="polite">
          <div class="cg-phase-banner" data-el="mega-banner" hidden>MEGA SWEEP!</div>
          <div class="cg-event-banner" data-el="event-banner" hidden></div>
        </div>
      </div>

      <div class="cg-hud-right">
        <div class="cg-hud-actions">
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

        <ol class="cg-board" data-el="board" aria-label="Leaderboard" hidden>
          ${Array.from(
            { length: BOARD_ROWS },
            () => `<li class="cg-row" hidden>
              <span class="cg-row-rank"></span>
              <span class="cg-row-face"></span>
              <span class="cg-row-level"></span>
              <span class="cg-row-mark" aria-hidden="true"></span>
            </li>`
          ).join('')}
        </ol>
      </div>
    </header>

    <div class="cg-danger" data-el="danger" aria-hidden="true" hidden>${CG_ICONS.threat}</div>

    <div class="cg-respawn" data-el="respawn" role="status" hidden>
      <div class="cg-respawn-dial">
        <svg viewBox="0 0 76 76" aria-hidden="true">
          <circle class="cg-ring-track" cx="38" cy="38" r="34" />
          <circle class="cg-ring-fill" data-el="respawn-arc" cx="38" cy="38" r="34" stroke-dasharray="${DIAL_CIRC.toFixed(2)}" />
        </svg>
        <span class="cg-respawn-face">${renderPilotPortraitSvg(config.pilotId)}</span>
      </div>
      <span class="cg-respawn-num" data-el="respawn-num" aria-hidden="true">3</span>
    </div>

    <button
      type="button"
      class="cg-surge-btn"
      data-action="surge"
      aria-label="Magnet Surge charging"
      disabled
      ${showManualSurge ? '' : 'hidden'}
    >
      <svg class="cg-surge-arc" viewBox="0 0 80 80" aria-hidden="true">
        <circle class="cg-surge-track" cx="40" cy="40" r="36" />
        <circle
          class="cg-surge-fill"
          data-el="surge-arc"
          cx="40"
          cy="40"
          r="36"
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
  const el = <T extends Element = HTMLElement>(name: string): T =>
    root.querySelector<Element>(`[data-el="${name}"]`) as T;
  const levelPorthole = el('level-porthole');
  const levelArc = el<SVGCircleElement>('level-arc');
  const levelNum = el('level-num');
  const scorePill = el('score-pill');
  const scoreNum = el('score-num');
  const comboPill = el('combo-pill');
  const comboNum = el('combo-num');
  const relicPill = root.querySelector<HTMLElement>('[data-el="relic-pill"]');
  const magnetEl = el('magnet');
  const magnetArc = el<SVGCircleElement>('magnet-arc');
  const turboEl = el('turbo');
  const turboArc = el<SVGCircleElement>('turbo-arc');
  const goalEl = el('goal');
  const goalIcon = el('goal-icon');
  const goalText = el('goal-text');
  const goalFill = el('goal-fill');
  const timerPill = el('timer-pill');
  const timerNum = el('timer-num');
  const boardEl = el('board');
  const boardRows = Array.from(boardEl.querySelectorAll<HTMLLIElement>('.cg-row'));
  const radarLayer = el('radar-layer');
  const radarPool: RadarSlotDom[] = Array.from(
    radarLayer.querySelectorAll<HTMLElement>('.cg-radar-arrow')
  ).map((node) => ({
    root: node,
    ptr: node.querySelector<HTMLElement>('.cg-radar-ptr')!,
    ico: node.querySelector<HTMLElement>('.cg-radar-ico')!,
    tag: node.querySelector<HTMLElement>('.cg-radar-tag')!,
    visible: false,
    kind: '',
    iconKey: '',
    label: '',
    x: -9999,
    y: -9999,
    angleDeg: -9999,
    ptrDist: -1,
  }));
  const dangerEl = el('danger');
  const respawnEl = el('respawn');
  const respawnArc = el<SVGCircleElement>('respawn-arc');
  const respawnNum = el('respawn-num');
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
    viewWidth = Math.max(1, rect.width);
    viewHeight = Math.max(1, rect.height);
    renderer.resize(viewWidth, viewHeight);
  } catch (error) {
    console.error('Cosmo Gulp: 3D renderer failed to start', error);
    renderer = null;
    canvas.hidden = true;
    fallbackEl.hidden = false;
  }

  const withSelectedCosmetics = (base: CosmoGulpMatchConfig): CosmoGulpMatchConfig => {
    const prog = appStore.getProfile(profileId).cosmoGulp;
    return {
      ...base,
      pilotId: prog.selectedPilotId as CosmoGulpPilotId,
      ringId: prog.selectedRingId as CosmoGulpRingId,
      trailId: prog.selectedTrailId as CosmoGulpTrailId,
      vortexId: prog.selectedVortexId as CosmoGulpVortexId,
      burstId: prog.selectedBurstId as CosmoGulpBurstId,
    };
  };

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
      vortexId: prog.selectedVortexId as CosmoGulpVortexId,
      burstId: prog.selectedBurstId as CosmoGulpBurstId,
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
    aim: (clientX, clientY) => {
      const rect = root.getBoundingClientRect();
      return renderer?.aim(clientX - rect.left, clientY - rect.top) ?? null;
    },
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
    audio.setPaused(true);
    music.setPaused(true);
    audio.playUiTap();
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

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
      audio.setPaused(false);
      music.setPaused(false);
      lastFrameMs = performance.now();
      clearModal();
      (opener && opener !== document.body && opener.isConnected ? opener : pauseBtn).focus();
      syncHud();
    };

    releaseModalFocus = holdDialogFocus(dialog, resume);
    syncHud();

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
      audio.setPaused(false);
      music.setPaused(false);
      onStartMatch(withSelectedCosmetics(config));
    });
    backdrop.querySelector('[data-modal="map"]')?.addEventListener('click', () => {
      audio.playUiTap();
      audio.setPaused(false);
      music.setPaused(false);
      onBackToMenu();
    });
  };

  const openSummaryModal = () => {
    if (summaryVisible || unmounted) return;
    summaryVisible = true;
    controls?.reset();
    audio.setFever(false);
    music.setFever(false);
    clearModal();

    const s = engine.state;
    const player = engine.getPlayerRing();
    const rewardCoins = isTutorial && alreadySawTutorial ? 0 : s.coinsEarned;
    const isCampaignLevel = config.mode === 'campaign' && config.levelId > 0;
    const prevBestScore = isCampaignLevel
      ? (appStore.getProfile(profileId).cosmoGulp.highScoresByLevel[config.levelId] ?? 0)
      : 0;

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

    const isNewBest = isCampaignLevel && player.score > prevBestScore && player.score > 0;
    const displayBestScore = isCampaignLevel ? Math.max(prevBestScore, player.score) : 0;

    const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
    const titleText = isTutorial
      ? 'Ready to Gulp!'
      : isFreeSweep
        ? 'Free Sweep!'
        : s.won
          ? s.landmarkSwallowed
            ? 'MEGA CLEAR!'
            : 'Victory!'
          : isRivalScramble
            ? 'Good Try!'
            : 'Time Up!';

    const rankIndex = s.ranking.indexOf(player.id);
    const finalRank =
      rankIndex >= 0 ? rankIndex + 1 : 1 + s.rings.filter((ring) => ring.score > player.score).length;
    const showRank = !isTutorial && s.rings.length > 1;

    const canNextPart =
      config.mode === 'campaign' && s.won && config.levelId >= 1 && config.levelId < TOTAL_COSMO_GULP_LEVELS;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop cg-root cg-modal-backdrop';
    backdrop.innerHTML = `
      <div class="cg-dialog cg-summary-dialog" role="dialog" aria-modal="true" aria-labelledby="cg-sum-title" tabindex="-1">
        <h2 id="cg-sum-title" class="cg-dialog-title">${titleText}</h2>

        ${
          isNewBest
            ? `<div class="cg-new-best-ribbon" role="status">
                <span class="cg-ico-xs">${CG_ICONS.trophy}</span>
                <span>NEW BEST!</span>
              </div>`
            : ''
        }

        ${
          isTutorial
            ? ''
            : isFreeSweep
              ? `<div class="cg-summary-stars"><span class="cg-summary-star">${CG_ICONS.freeSweep}</span></div>`
              : `<div class="cg-summary-stars" role="img" aria-label="${s.earnedStars} of 3 stars">${renderSummaryStars(s.earnedStars)}</div>`
        }

        <div class="cg-summary-stats">
          ${showRank ? renderStat(finalRank === 1 ? CG_ICONS.crown : CG_ICONS.podium, `#${finalRank}`, `Final rank ${finalRank}`) : ''}
          ${isTutorial ? '' : renderStat(CG_ICONS.edible, player.score.toLocaleString(), `Score ${player.score.toLocaleString()}`)}
          ${displayBestScore > 0 ? renderStat(CG_ICONS.trophy, displayBestScore.toLocaleString(), `Best score ${displayBestScore.toLocaleString()}`, isNewBest ? 'cg-best-pill is-new' : 'cg-best-pill') : ''}
          ${showRank ? renderStat(CG_ICONS.alien, String(player.rivalsEaten), `${player.rivalsEaten} rivals eaten`) : ''}
          ${renderStat(CG_ICONS.coin, `+${rewardCoins}`, `${rewardCoins} Cosmic Coins earned`, 'cg-coin-pill')}
          ${
            config.mode === 'campaign'
              ? renderStat(CG_ICONS.relic, `${s.relicsFound}/${s.relicsTotal}`, `${s.relicsFound} of ${s.relicsTotal} relics found`)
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
        vortexId: prog.selectedVortexId as CosmoGulpVortexId,
        burstId: prog.selectedBurstId as CosmoGulpBurstId,
        kidsAssist: settings.kidsAssist,
      });
    });

    backdrop.querySelector('[data-modal="replay"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onStartMatch(withSelectedCosmetics(config));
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

  const setArc = (key: string, arc: SVGCircleElement, circ: number, fraction: number) => {
    const q = quantize(fraction);
    if (changed(key, q)) arc.style.strokeDashoffset = (circ * (1 - q)).toFixed(2);
  };

  const show = (key: string, node: HTMLElement, visible: boolean) => {
    if (changed(`show:${key}`, visible)) node.hidden = !visible;
  };

  const syncGoal = (player: AlienRingEntity) => {
    const s = engine.state;
    const goal = s.goal;
    const visible = !isTutorial && !isFreeSweep;
    show('goal', goalEl, visible);
    if (!visible) return;

    let icon: string;
    let text: string;
    let label: string;
    let progress = s.goalProgress;

    if (isRivalScramble) {
      const left = s.rings.filter((ring) => !ring.eliminated).length;
      icon = CG_ICONS.lastStanding;
      text = String(left);
      label = `Be the last one standing, ${left} left`;
      progress = s.rings.length > 1 ? (s.rings.length - left) / (s.rings.length - 1) : 0;
    } else if (goal.kind === 'level') {
      icon = CG_ICONS.goalLevel;
      text = `LV ${goal.target}`;
      label = `Reach level ${goal.target}, now level ${player.level}`;
    } else if (goal.kind === 'collect') {
      const got = Math.round(progress * goal.target);
      icon = TOY_ICONS[goal.archetype] ?? CG_ICONS.giftBox;
      text = `${got}/${goal.target}`;
      label = `Collect toys, ${got} of ${goal.target}`;
    } else if (goal.kind === 'lead') {
      const rank = Math.max(1, s.ranking.indexOf(player.id) + 1);
      icon = CG_ICONS.crown;
      // Once in front, what is still missing is size.
      text = rank === 1 && player.level < goal.target ? `LV ${goal.target}` : `#${rank}`;
      label = `Be number 1 at level ${goal.target}, now number ${rank}`;
    } else {
      const landmark = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
      const need = PROP_SPECS.landmark.level;
      icon = getChapterEmblemSvg(landmark.index);
      text = player.level >= need ? 'GO!' : `LV ${need}`;
      label = `Eat the ${landmark.landmarkName} at level ${need}`;
    }

    if (changed('goal:icon', icon)) goalIcon.innerHTML = icon;
    if (changed('goal:text', text)) goalText.textContent = text;
    if (changed('goal:label', label)) goalEl.setAttribute('aria-label', label);
    const q = quantize(progress);
    if (changed('goal:fill', q)) goalFill.style.transform = `scaleX(${q})`;
  };

  const syncBoard = (player: AlienRingEntity) => {
    const s = engine.state;
    const visible = !isTutorial && s.rings.length > 1;
    show('board', boardEl, visible);
    if (!visible) return;

    const ranked = s.ranking.length ? s.ranking : s.rings.map((ring) => ring.id);
    const ids = ranked.slice(0, 3);
    if (!ids.includes(player.id)) ids.push(player.id);
    else if (ranked.length > 3 && ranked[3] !== undefined && ranked.indexOf(player.id) === 3) ids.push(player.id);

    boardRows.forEach((row, i) => {
      const ring = s.rings.find((candidate) => candidate.id === ids[i]);
      const rank = ring ? ranked.indexOf(ring.id) + 1 : 0;
      const mark =
        !ring || ring.isPlayer || ring.eliminated || ring.level === player.level
          ? ''
          : ring.level < player.level
            ? 'edible'
            : 'threat';
      const away = !!ring && (ring.eliminated || ring.respawnTimer > 0);
      const key = ring ? `${rank}|${ring.id}|${ring.level}|${mark}|${away}` : 'empty';
      if (!changed(`row:${i}`, key)) return;
      row.hidden = !ring;
      if (!ring) return;

      row.classList.toggle('is-player', ring.isPlayer);
      row.classList.toggle('is-away', away);
      row.querySelector('.cg-row-rank')!.textContent = String(rank);
      const face = row.querySelector<HTMLElement>('.cg-row-face')!;
      face.style.borderColor = toHex(ring.colorHex);
      face.innerHTML = renderPilotPortraitSvg(ring.pilotId);
      row.querySelector('.cg-row-level')!.textContent = `LV${ring.level}`;
      const markEl = row.querySelector<HTMLElement>('.cg-row-mark')!;
      markEl.className = `cg-row-mark ${mark ? `is-${mark}` : ''}`;
      markEl.innerHTML = mark === 'edible' ? CG_ICONS.edible : mark === 'threat' ? CG_ICONS.threat : '';
      const who = ring.isPlayer ? 'You' : ring.name;
      const note = mark === 'edible' ? ', you can eat it' : mark === 'threat' ? ', it can eat you' : '';
      row.setAttribute('aria-label', `Number ${rank}, ${who}, level ${ring.level}${note}`);
    });
  };

  const syncGauge = (key: string, node: HTMLElement, arc: SVGCircleElement, timer: number, max: number) => {
    show(key, node, timer > 0);
    if (timer > 0) setArc(`arc:${key}`, arc, GAUGE_CIRC, timer / max);
  };

  const hideRadarPool = () => {
    for (let i = 0; i < radarPool.length; i++) {
      const slot = radarPool[i];
      if (slot.visible) {
        slot.visible = false;
        slot.root.hidden = true;
      }
    }
  };

  const resolveRadarIcon = (kind: RadarTargetKind, label: string): { key: string; svg: string } => {
    if (kind === 'edible') return { key: 'edible', svg: CG_ICONS.edibleSpark };
    if (kind === 'crown') return { key: 'crown', svg: CG_ICONS.crownSmall };
    if (kind === 'danger') return { key: 'danger', svg: CG_ICONS.dangerTriangle };
    const upper = label.toUpperCase();
    if (upper.includes('GOAL') || upper.includes('LAND')) return { key: 'landmark', svg: CG_ICONS.landmark };
    if (upper.includes('RELIC')) return { key: 'relic', svg: CG_ICONS.relic };
    if (upper.includes('GOLD')) return { key: 'goldTruck', svg: CG_ICONS.goldTruck };
    return { key: 'ufo', svg: CG_ICONS.ufo };
  };

  /** Projects off-screen points of interest onto a safe viewport edge margin with zero allocations. */
  const syncRadar = () => {
    const s = engine.state;
    const player = engine.getPlayerRing();
    if (
      !renderer ||
      paused ||
      summaryVisible ||
      s.finished ||
      isTutorial ||
      player.respawnTimer > 0 ||
      viewWidth < 80 ||
      viewHeight < 80
    ) {
      hideRadarPool();
      return;
    }

    const targets = s.radarTargets;
    if (!targets || targets.length === 0) {
      hideRadarPool();
      return;
    }

    const isLandscapeShort = viewHeight <= 500 && viewWidth > viewHeight;
    const padX = isLandscapeShort ? 50 : 54;
    const padTop = isLandscapeShort ? 74 : 124;
    const padBottom = isLandscapeShort ? 42 : 48;
    const minX = padX;
    const maxX = Math.max(minX + 12, viewWidth - padX);
    const minY = padTop;
    const maxY = Math.max(minY + 12, viewHeight - padBottom);
    const boxCx = (minX + maxX) * 0.5;
    const boxCy = (minY + maxY) * 0.5;
    const halfW = (maxX - minX) * 0.5;
    const halfH = (maxY - minY) * 0.5;
    const screenCx = viewWidth * 0.5;
    const screenCy = viewHeight * 0.5;
    const hasBoard = s.rings.length > 1;

    const placedX: number[] = [];
    const placedY: number[] = [];
    let slotIdx = 0;

    for (let i = 0; i < targets.length && slotIdx < RADAR_POOL_SIZE; i++) {
      const target = targets[i];
      const proj = renderer.projectToScreen(target.x, target.z);
      if (proj.inView) continue;

      let dx = proj.x - screenCx;
      let dy = proj.y - screenCy;
      const worldDx = target.x - player.x;
      const worldDz = target.z - player.z;
      if (
        !Number.isFinite(dx) ||
        !Number.isFinite(dy) ||
        Math.hypot(dx, dy) < 1 ||
        dx * worldDx + dy * worldDz < 0
      ) {
        dx = worldDx;
        dy = worldDz;
      }
      if (Math.hypot(dx, dy) < 0.0001) continue;

      const scale = Math.min(
        Math.abs(dx) > 0.0001 ? halfW / Math.abs(dx) : Infinity,
        Math.abs(dy) > 0.0001 ? halfH / Math.abs(dy) : Infinity
      );
      let sx = clamp(boxCx + dx * scale, minX, maxX);
      let sy = clamp(boxCy + dy * scale, minY, maxY);

      // Keep clear of the bottom-right manual Surge porthole button
      if (showManualSurge && sx > viewWidth - 116 && sy > viewHeight - 116) {
        if (Math.abs(dx) >= Math.abs(dy)) {
          sy = Math.min(sy, Math.max(minY, viewHeight - 118));
        } else {
          sx = Math.min(sx, Math.max(minX, viewWidth - 118));
        }
      }

      // Keep clear of the top-right leaderboard stack in portrait view
      if (!isLandscapeShort && hasBoard && sx > viewWidth - 118 && sy < 194) {
        if (Math.abs(dx) >= Math.abs(dy)) {
          sy = Math.min(maxY, 196);
        } else {
          sx = Math.max(minX, viewWidth - 122);
        }
      }

      // Prevent arrows from stacking on the exact same edge pixel
      for (let p = 0; p < placedX.length; p++) {
        if (Math.hypot(sx - placedX[p], sy - placedY[p]) < 46) {
          const onVertEdge = Math.abs(sx - minX) < 6 || Math.abs(sx - maxX) < 6;
          if (onVertEdge) {
            sy = clamp(sy + (sy < boxCy ? 50 : -50), minY, maxY);
          } else {
            sx = clamp(sx + (sx < boxCx ? 56 : -56), minX, maxX);
          }
        }
      }
      placedX.push(sx);
      placedY.push(sy);

      const slot = radarPool[slotIdx++];
      const label = target.label ?? (target.kind === 'crown' ? '#1' : '');
      const iconInfo = resolveRadarIcon(target.kind, label);
      const rad = Math.atan2(dy, dx);
      const angleDeg = Math.round((rad * 180) / Math.PI);
      const rx = label ? 27 : 18;
      const ry = 17;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const ptrDist = Math.round(1 / Math.hypot(cosA / rx, sinA / ry) + 6);
      const qx = Math.round(sx);
      const qy = Math.round(sy);

      if (!slot.visible) {
        slot.visible = true;
        slot.root.hidden = false;
      }
      if (slot.kind !== target.kind) {
        slot.kind = target.kind;
        slot.root.className = `cg-radar-arrow is-${target.kind}`;
      }
      if (slot.iconKey !== iconInfo.key) {
        slot.iconKey = iconInfo.key;
        slot.ico.innerHTML = iconInfo.svg;
      }
      if (slot.label !== label) {
        slot.label = label;
        slot.tag.hidden = !label;
        if (label) slot.tag.textContent = label;
      }
      if (Math.abs(qx - slot.x) >= 2 || Math.abs(qy - slot.y) >= 2) {
        slot.x = qx;
        slot.y = qy;
        slot.root.style.transform = `translate3d(${qx}px, ${qy}px, 0)`;
      }
      if (Math.abs(angleDeg - slot.angleDeg) >= 3 || Math.abs(ptrDist - slot.ptrDist) >= 2) {
        slot.angleDeg = angleDeg;
        slot.ptrDist = ptrDist;
        slot.ptr.style.transform = `rotate(${angleDeg}deg) translateX(${ptrDist}px)`;
      }
    }

    for (let i = slotIdx; i < radarPool.length; i++) {
      const slot = radarPool[i];
      if (slot.visible) {
        slot.visible = false;
        slot.root.hidden = true;
      }
    }
  };

  /** The marker sits where the line towards the threat leaves the screen. */
  const syncDanger = () => {
    const s = engine.state;
    const player = engine.getPlayerRing();
    const threat = s.rings.find((ring) => ring.id === dangerRingId);
    const radarHasDanger = s.radarTargets.some((t) => t.kind === 'danger');
    const visible =
      !!threat &&
      !radarHasDanger &&
      performance.now() < dangerUntil &&
      !paused &&
      !s.finished &&
      player.respawnTimer <= 0 &&
      threat.respawnTimer <= 0 &&
      !threat.eliminated &&
      threat.level > player.level;
    show('danger', dangerEl, visible);
    if (!visible || !threat) return;

    const dx = threat.x - player.x;
    const dz = threat.z - player.z;
    const halfW = viewWidth / 2 - 30;
    const halfH = viewHeight / 2 - 30;
    const reach = Math.min(halfW / Math.max(0.001, Math.abs(dx)), halfH / Math.max(0.001, Math.abs(dz)));
    // The hole leaves the middle of the screen near the city edge, so the line starts at the hole.
    const hole = renderer?.holeOnScreen() ?? { x: viewWidth / 2, y: viewHeight / 2 };
    const x = Math.round(clamp(hole.x + dx * reach, 30, viewWidth - 30) / 4) * 4;
    const y = Math.round(clamp(hole.y + dz * reach, 30, viewHeight - 30) / 4) * 4;
    if (changed('danger:pos', `${x},${y}`)) {
      dangerEl.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    }
  };

  /** What the lesson wants the player to go for: a car, then the small rival. */
  const tutorialTarget = (step: number): { x: number; z: number } | null => {
    const s = engine.state;
    if (step === 3) return s.rings[1] ?? null;
    if (step !== 1) return null;
    const { x, z } = engine.getPlayerRing();
    let best: { x: number; z: number } | null = null;
    let near = Infinity;
    for (const p of s.props) {
      if (p.behavior !== 'vehicle' || p.state === 'swallowed') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < near) {
        near = d;
        best = p;
      }
    }
    return best;
  };

  /** Keeps the ghost hand on the hole and turns it towards the lesson's target. */
  const placeGhost = (step: number) => {
    const cue = ghostStage?.querySelector<HTMLElement>('.is-drag, .is-aim');
    const hole = renderer?.holeOnScreen();
    if (!cue || !hole) return;
    const x = Math.round(hole.x / 2) * 2;
    const y = Math.round(hole.y / 2) * 2;
    if (changed('tut:at', `${step}:${x},${y}`)) cue.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const target = tutorialTarget(step);
    if (!target) return;
    const player = engine.getPlayerRing();
    const turn = Math.round((Math.atan2(target.z - player.z, target.x - player.x) * 180) / Math.PI / 5) * 5;
    if (!changed('tut:turn', `${step}:${turn}`)) return;
    const rad = (turn * Math.PI) / 180;
    cue.style.setProperty('--turn', `${turn}deg`);
    cue.style.setProperty('--hx', `${Math.round(Math.cos(rad) * 78)}px`);
    cue.style.setProperty('--hy', `${Math.round(Math.sin(rad) * 78)}px`);
  };

  const syncHud = () => {
    const s = engine.state;
    const player = engine.getPlayerRing();

    setArc('arc:level', levelArc, LEVEL_RING_CIRC, player.levelProgress);
    if (changed('level', player.level)) {
      levelNum.textContent = String(player.level);
      levelPorthole.setAttribute('aria-label', `Level ${player.level}`);
      levelPorthole.classList.toggle('is-max', player.level >= MAX_HOLE_LEVEL);
    }

    if (changed('score', player.score)) {
      scoreNum.textContent = String(player.score);
      scorePill.setAttribute('aria-label', `Score ${player.score}`);
    }

    const fever = Boolean(player.feverActive);
    const showCombo = player.combo >= 2 || fever;
    show('combo', comboPill, showCombo);
    if (showCombo) {
      const comboText = fever ? `FEVER x${player.combo}` : `x${player.combo}`;
      if (changed('combo:text', comboText)) comboNum.textContent = comboText;
      if (changed('combo:fever', fever)) {
        comboPill.classList.toggle('is-fever', fever);
        audio.setFever(fever);
        music.setFever(fever);
      }
    } else if (changed('combo:fever', false)) {
      comboPill.classList.remove('is-fever');
      audio.setFever(false);
      music.setFever(false);
    }

    if (relicPill && changed('relics', `${s.relicsFound}/${s.relicsTotal}`)) {
      relicPill.innerHTML = renderRelicPips(s.relicsFound, s.relicsTotal);
      relicPill.setAttribute('aria-label', `${s.relicsFound} of ${s.relicsTotal} relics`);
    }

    show('timer', timerPill, s.timeRemaining >= 0);
    if (s.timeRemaining >= 0) {
      const clockText = formatClock(s.timeRemaining);
      if (changed('clock', clockText)) timerNum.textContent = clockText;
      const urgent = s.timeRemaining <= 15;
      if (changed('urgent', urgent)) timerPill.classList.toggle('is-urgent', urgent);
    }

    syncGoal(player);
    syncBoard(player);

    // The engine does not report a power-up's full length, so the first reading is taken as full.
    magnetMax = player.magnetTimer > 0 ? Math.max(magnetMax, player.magnetTimer) : 1;
    turboMax = player.turboTimer > 0 ? Math.max(turboMax, player.turboTimer) : 1;
    syncGauge('magnet', magnetEl, magnetArc, player.magnetTimer, magnetMax);
    syncGauge('turbo', turboEl, turboArc, player.turboTimer, turboMax);

    const waiting = player.respawnTimer > 0 && !player.eliminated && !s.finished;
    show('respawn', respawnEl, waiting);
    if (waiting) {
      const seconds = Math.ceil(player.respawnTimer);
      if (changed('respawn:num', seconds)) {
        respawnNum.textContent = String(seconds);
        respawnEl.setAttribute('aria-label', `Back in ${seconds}`);
      }
      setArc('arc:respawn', respawnArc, DIAL_CIRC, player.respawnTimer % 1 || 1);
    }

    syncRadar();
    syncDanger();

    show('mega', megaBanner, s.phase === 4);
    const nowMs = performance.now();
    const toastOn = nowMs < toastUntil && toastText.length > 0 && s.phase !== 4;
    const midBannerOn = !toastOn && s.midEventBannerTimer > 0 && s.phase !== 4;
    const bannerOn = toastOn || midBannerOn;
    show('event', eventBanner, bannerOn);
    if (bannerOn) {
      const nextText = toastOn ? toastText : EVENT_LABELS[s.midEventKind];
      const nextTone = toastOn ? toastTone : 'primary';
      if (changed('event:text', nextText)) eventBanner.textContent = nextText;
      if (changed('event:tone', nextTone)) {
        eventBanner.classList.toggle('is-gold', nextTone === 'gold');
      }
    }

    if (showManualSurge) {
      const active = player.surgeTimer > 0;
      const ready = player.surgeCharge >= 100 && !active;
      const percent = active ? 100 : Math.floor(Math.max(0, Math.min(100, player.surgeCharge)));
      setArc('arc:surge', surgeArc, SURGE_RING_CIRC, percent / 100);
      if (changed('surge:state', active ? 'active' : ready ? 'ready' : 'charging')) {
        surgeBtn.classList.toggle('is-ready', ready);
        surgeBtn.classList.toggle('is-active', active);
        surgeBtn.disabled = !ready;
        surgeBtn.setAttribute(
          'aria-label',
          active ? 'Magnet Surge active' : ready ? 'Trigger Magnet Surge' : 'Magnet Surge charging'
        );
      }
    }

    // Zero-text tutorial: progress dots plus a ghost hand with a picture of what to do.
    if (isTutorial && spotLayer && ghostStage && spotDots) {
      const hideSpot = paused || summaryVisible || s.finished;
      show('spot', spotLayer, !hideSpot);
      if (hideSpot) return;
      const step = s.tutorialStep;
      if (changed('tut:step', step)) {
        spotDots.querySelectorAll('span').forEach((dot, idx) => {
          dot.classList.toggle('is-done', idx < step);
          dot.classList.toggle('is-active', idx === step);
        });
      }

      const surgeReady = step === 2 && player.surgeCharge >= 100 && player.surgeTimer <= 0;
      const pose = step === 0 ? 'is-drag' : surgeReady ? 'is-surge' : step === 2 ? 'is-rest' : 'is-aim';
      if (changed('tut:pose', `${step}:${pose}`)) {
        const picture =
          step === 1 ? TUTORIAL_CAR : step === 2 ? CG_ICONS.surge : step === 3 ? CG_ICONS.edible : '';
        ghostStage.innerHTML = pose === 'is-rest' ? '' : `
          <div class="cg-ghost-cue ${pose}">
            ${picture ? `<div class="cg-ghost-picture">${picture}</div>` : ''}
            ${pose === 'is-surge' ? '' : `<div class="cg-ghost-arrows">${CG_ICONS.dragArrows}</div>`}
            <div class="cg-ghost-hand">${CG_ICONS.ghostHand}</div>
          </div>
        `;
      }
      placeGhost(step);
    }
  };

  const handleEvents = (events: CosmoGulpEvent[]) => {
    if (events.length === 0) return;
    audio.handleEvents(events);
    for (const ev of events) {
      if (ev.type === 'level-up' && ev.byPlayer) {
        music.duck(750);
      } else if (ev.type === 'landmark-gulp') {
        music.duck(1100);
      } else if (ev.type === 'stage-complete') {
        music.duck(1200);
      } else if (ev.type === 'danger-near') {
        dangerRingId = ev.ringId;
        dangerUntil = performance.now() + DANGER_SHOW_MS;
      } else if (ev.type === 'crown-bounty') {
        if (ev.eaterId === 0) {
          music.duck(850);
          showToast(`Crown Bounty! +${ev.bonusCoins}`, 'gold', 2800);
        }
      } else if (ev.type === 'convoy-spawn') {
        showToast(ev.kind === 'golden-ufo' ? 'Golden UFO!' : 'Golden Convoy!', 'gold', 2800);
      } else if (ev.type === 'convoy-gulp') {
        if (ev.byPlayer) {
          music.duck(850);
          showToast(`Jackpot! +${ev.bonusCoins}`, 'gold', 2400);
        }
      }
    }
  };

  const onResize = () => {
    if (!renderer || unmounted) return;
    const rect = root.getBoundingClientRect();
    viewWidth = Math.max(1, rect.width);
    viewHeight = Math.max(1, rect.height);
    renderer.resize(viewWidth, viewHeight);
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
    if (!document.hidden) {
      // Time spent in the background is not played back.
      lastFrameMs = performance.now();
    } else if (!paused && !summaryVisible && !engine.state.finished) {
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

  const pressSurge = () => {
    if (paused || summaryVisible || surgeBtn.disabled) return;
    audio.playUiTap();
    controls?.requestSurge();
  };
  // A second finger never produces a click, so touch and mouse fire on pointerdown.
  surgeBtn.addEventListener('pointerdown', pressSurge);
  surgeBtn.addEventListener('click', (e) => {
    if (e.detail === 0) pressSurge();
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
        level: p.level,
        xp: p.xp,
        radius: Number(p.radius.toFixed(3)),
        x: Number(p.x.toFixed(2)),
        z: Number(p.z.toFixed(2)),
        score: p.score,
        combo: p.combo,
        surgeCharge: Math.round(p.surgeCharge),
        swallowedProps: s.swallowedProps,
        rivalsEaten: p.rivalsEaten,
        relicsFound: s.relicsFound,
        timeRemaining: s.timeRemaining,
        goalProgress: s.goalProgress,
        ranking: [...s.ranking],
        rivals: s.rings
          .filter((ring) => !ring.isPlayer)
          .map((ring) => ({
            id: ring.id,
            level: ring.level,
            x: Number(ring.x.toFixed(2)),
            z: Number(ring.z.toFixed(2)),
            respawnTimer: Number(ring.respawnTimer.toFixed(2)),
            eliminated: ring.eliminated,
          })),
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
    const elapsed = Math.max(0, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;

    let events: CosmoGulpEvent[] = [];
    if (!paused) {
      if (!summaryVisible && !engine.state.finished) {
        accumulator += elapsed;
        let steps = 0;
        const viewBounds = renderer?.getViewBounds();
        while (accumulator >= FIXED_STEP_SEC && steps < MAX_STEPS_PER_FRAME && !engine.state.finished) {
          const sampled = controls ? controls.sample() : { moveX: 0, moveZ: 0, triggerSurge: false };
          engine.step(viewBounds ? { ...sampled, viewBounds } : sampled);
          accumulator -= FIXED_STEP_SEC;
          steps += 1;
        }
        // A frame too slow to catch up drops the excess instead of running in slow motion later.
        if (accumulator >= FIXED_STEP_SEC) accumulator %= FIXED_STEP_SEC;
        alpha = accumulator / FIXED_STEP_SEC;

        const p = engine.getPlayerRing();
        music.setIntensity(p.level, p.combo, p.surgeTimer > 0, engine.state.phase === 4);
      }
      events = engine.drainEvents();
      handleEvents(events);
    }

    renderer?.render(engine.state, alpha, paused ? 0 : Math.min(0.1, elapsed), events);
    engine.clearDirtyProps();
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
