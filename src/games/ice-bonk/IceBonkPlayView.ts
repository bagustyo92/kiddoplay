import { audioManager } from '../../core/audio';
import { appStore, TOTAL_ICE_BONK_CUP_ROUNDS } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { IceBonkAudio } from './audio';
import { getCupRoundDef, getGoalieDef, getSkaterDef } from './catalog';
import { IceBonkControls } from './controls';
import { computeAiInput, createEmptyInput, createInitialState, stepIceBonk } from './engine';
import {
  iconBack,
  iconGoalieAvatar,
  iconPause,
  iconPlay,
  iconPowerKind,
  iconRestart,
  iconShieldPip,
  iconSkaterAvatar,
  iconSoundOff,
  iconSoundOn,
  iconStar,
  iconTrophy,
} from './icons';
import { IceBonkMusic } from './music';
import { IceBonkRenderer } from './renderer';
import type {
  IceBonkEvent,
  IceBonkGoalieId,
  IceBonkMatchConfig,
  IceBonkPowerUpKind,
  IceBonkSkaterId,
  IceBonkState,
} from './types';

export interface IceBonkPlayOptions {
  container: HTMLElement;
  profileId: ProfileId;
  config: IceBonkMatchConfig;
  onBackToMenu: () => void;
  onStartMatch: (config: IceBonkMatchConfig) => void;
}

export interface IceBonkPlayHandle {
  unmount: () => void;
  refresh: () => void;
}

const FIXED_DT = 1 / 60;
const MILESTONE_LABELS: Readonly<Record<string, string>> = {
  'first-bonk-win': 'Bonk Champ',
  'hat-trick': 'Hat Trick',
  'cup-champion': 'Cup Winner',
  'two-player-match': 'Face-Off Pal',
};

const POWERUP_LABELS: Readonly<Record<IceBonkPowerUpKind, string>> = {
  rocket: 'Rocket!',
  jumbo: 'Jumbo!',
  freeze: 'Freeze!',
  turbo: 'Turbo!',
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function renderShieldBar(shields: number, maxShields: number): string {
  let out = '';
  for (let i = 0; i < maxShields; i++) {
    out += `<span class="ib-hud-shield${i < shields ? ' is-full' : ''}">${iconShieldPip(i < shields)}</span>`;
  }
  return out;
}

export function mountIceBonkPlayView(opts: IceBonkPlayOptions): IceBonkPlayHandle {
  const { container, profileId, onBackToMenu, onStartMatch } = opts;
  const config: IceBonkMatchConfig = { ...opts.config };

  let unmounted = false;
  let paused = false;
  let matchRecorded = false;
  let rafId = 0;
  let lastFrameMs = 0;
  let calloutTimer = 0;
  let activeCalloutText = '';
  let activePowerBadgeTimer = 0;
  let bgmEnabled = appStore.getState().iceBonkSettings.bgmEnabled;

  let prevScore0 = -1;
  let prevScore1 = -1;
  let prevClockText = '';
  let prevOvertime = false;
  let prevShields0 = -1;
  let prevShields1 = -1;
  let prevStars0 = -1;
  let prevStars1 = -1;
  let prevPortrait = false;
  let prevRotated1P = false;

  const reducedMotionMq =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = reducedMotionMq?.matches ?? false;

  let state: IceBonkState = createInitialState(config);

  const audio = new IceBonkAudio();
  const music = new IceBonkMusic();

  container.innerHTML = `
    <div class="ib-root ib-play" data-role="play-root">
      <div class="ib-canvas-host" data-role="canvas-host"></div>
      <div class="ib-controls-layer" data-role="controls-layer"></div>

      <header class="ib-hud">
        <button type="button" class="ib-hud-btn" data-action="pause" aria-label="Pause game">
          ${iconPause()}
        </button>

        <div class="ib-scoreboard" aria-live="polite">
          <div class="ib-sb-team ib-sb-team--blue">
            <span class="ib-sb-lamp ib-sb-lamp--blue" aria-hidden="true"></span>
            <div class="ib-sb-meta">
              <span class="ib-sb-score" data-role="score-0">0</span>
              ${
                config.rule === 'bonk-battle'
                  ? `<div class="ib-sb-shields" data-role="shields-0" aria-label="Blue shields"></div>`
                  : `<span class="ib-sb-label">Blue</span>`
              }
            </div>
          </div>

          <div class="ib-sb-center">
            <span class="ib-sb-clock" data-role="clock">${formatClock(config.durationSec)}</span>
            ${
              config.rule === 'bonk-battle'
                ? `<span class="ib-sb-stars" data-role="bonk-stars" aria-label="Bonk battle stars">0 - 0</span>`
                : config.cupRound
                  ? `<span class="ib-sb-tag">R${config.cupRound}</span>`
                  : ''
            }
          </div>

          <div class="ib-sb-team ib-sb-team--red">
            <div class="ib-sb-meta ib-sb-meta--right">
              <span class="ib-sb-score" data-role="score-1">0</span>
              ${
                config.rule === 'bonk-battle'
                  ? `<div class="ib-sb-shields" data-role="shields-1" aria-label="Red shields"></div>`
                  : `<span class="ib-sb-label">Red</span>`
              }
            </div>
            <span class="ib-sb-lamp ib-sb-lamp--red" aria-hidden="true"></span>
          </div>
        </div>

        <button type="button" class="ib-hud-btn" data-action="bgm"
          aria-label="Toggle arena music" aria-pressed="${bgmEnabled}">
          ${bgmEnabled ? iconSoundOn() : iconSoundOff()}
        </button>
      </header>

      <div class="ib-power-banner" data-role="power-banner" aria-live="polite"></div>
      <div class="ib-callout" data-role="callout" aria-live="polite">
        <span class="ib-callout-main" data-role="callout-main"></span>
        <span class="ib-callout-sub" data-role="callout-sub"></span>
      </div>

      <div class="ib-modal-slot" data-role="modal-slot"></div>
    </div>
  `;

  const rootEl = container.querySelector<HTMLElement>('[data-role="play-root"]')!;
  const canvasHost = container.querySelector<HTMLElement>('[data-role="canvas-host"]')!;
  const controlsLayer = container.querySelector<HTMLElement>('[data-role="controls-layer"]')!;
  const pauseBtn = container.querySelector<HTMLButtonElement>('[data-action="pause"]')!;
  const bgmBtn = container.querySelector<HTMLButtonElement>('[data-action="bgm"]')!;
  const score0El = container.querySelector<HTMLElement>('[data-role="score-0"]')!;
  const score1El = container.querySelector<HTMLElement>('[data-role="score-1"]')!;
  const clockEl = container.querySelector<HTMLElement>('[data-role="clock"]')!;
  const shields0El = container.querySelector<HTMLElement>('[data-role="shields-0"]');
  const shields1El = container.querySelector<HTMLElement>('[data-role="shields-1"]');
  const bonkStarsEl = container.querySelector<HTMLElement>('[data-role="bonk-stars"]');
  const scoreboardEl = container.querySelector<HTMLElement>('.ib-scoreboard')!;
  const calloutEl = container.querySelector<HTMLElement>('[data-role="callout"]')!;
  const calloutMainEl = container.querySelector<HTMLElement>('[data-role="callout-main"]')!;
  const calloutSubEl = container.querySelector<HTMLElement>('[data-role="callout-sub"]')!;
  const powerBannerEl = container.querySelector<HTMLElement>('[data-role="power-banner"]')!;
  const modalSlot = container.querySelector<HTMLElement>('[data-role="modal-slot"]')!;

  const isDemo = config.mode === 'cpu-demo';
  const isSinglePov = config.mode !== 'versus-2p';
  let renderer: IceBonkRenderer | null = null;
  let controls: IceBonkControls | null = null;
  let webglError = false;
  let orientTimerId = 0;

  if (isDemo) {
    controlsLayer.style.display = 'none';
  }

  const getViewportSize = (): { vw: number; vh: number } => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    return {
      vw: Math.round(vv?.width || window.innerWidth),
      vh: Math.round(vv?.height || window.innerHeight),
    };
  };

  const showFallbackError = () => {
    webglError = true;
    controlsLayer.innerHTML = '';
    canvasHost.innerHTML = `
      <div class="ib-fallback-card" role="alert">
        <h2 class="ib-fallback-title">3D Rink Unavailable</h2>
        <p class="ib-fallback-text">This browser could not start the 3D hockey rink.</p>
        <button type="button" class="ib-btn ib-btn--primary" data-fallback-back>Back to Menu</button>
      </div>
    `;
    canvasHost.querySelector('[data-fallback-back]')?.addEventListener('click', () => {
      audio.playUiTap();
      onBackToMenu();
    });
  };

  const applyOrientationLayout = () => {
    const { vw, vh } = getViewportSize();
    const rotated1P = isSinglePov && vh > vw;

    if (rotated1P) {
      rootEl.classList.add('ib-play--1p-rotated');
      rootEl.style.width = `${vh}px`;
      rootEl.style.height = `${vw}px`;
    } else {
      rootEl.classList.remove('ib-play--1p-rotated');
      rootEl.style.width = '';
      rootEl.style.height = '';
    }

    const rotatedChanged = rotated1P !== prevRotated1P;
    prevRotated1P = rotated1P;

    if (!renderer) return;

    renderer.setRotated1P(rotated1P);
    const w = rotated1P ? vh : canvasHost.clientWidth || vw;
    const h = rotated1P ? vw : canvasHost.clientHeight || vh;
    renderer.resize(w, h);

    const portrait = renderer.isPortrait2P();
    if (portrait !== prevPortrait || rotatedChanged) {
      prevPortrait = portrait;
      rootEl.classList.toggle('ib-play--2p-portrait', portrait);
      controls?.setLayout(config.mode, portrait, isDemo ? false : config.kidsAssist, rotated1P);
      controls?.resetPositions();
    }
  };

  // Request native landscape lock on 1P where supported (Android/PWA); CSS-rotate seamlessly on iOS Portrait Lock.
  if (isSinglePov) {
    const orient =
      typeof screen !== 'undefined'
        ? (screen.orientation as { lock?: (o: string) => Promise<void> } | undefined)
        : undefined;
    orient?.lock?.('landscape').catch(() => {});
  }

  applyOrientationLayout();

  try {
    const { vw, vh } = getViewportSize();
    renderer = new IceBonkRenderer(canvasHost, config);
    renderer.setThemeMode(getTheme());
    renderer.setReducedMotion(reducedMotion);
    renderer.setRotated1P(prevRotated1P);
    renderer.resize(
      prevRotated1P ? vh : canvasHost.clientWidth || vw,
      prevRotated1P ? vw : canvasHost.clientHeight || vh
    );

    controls = new IceBonkControls(controlsLayer, {
      screenToRink: (x, y) => renderer?.screenToRink(x, y) ?? null,
    });
    prevPortrait = renderer.isPortrait2P();
    rootEl.classList.toggle('ib-play--2p-portrait', prevPortrait);
    controls.setLayout(config.mode, prevPortrait, isDemo ? false : config.kidsAssist, prevRotated1P);
    if (isDemo) {
      controls.setEnabled(false);
    }
  } catch {
    showFallbackError();
  }

  audioManager.unlock();
  music.setEnabled(bgmEnabled);
  music.start(config.arenaId, config.ambienceId);

  const showCallout = (text: string, durationSec: number, tone = '', sub = '') => {
    activeCalloutText = text;
    calloutTimer = durationSec;
    calloutMainEl.textContent = text;
    calloutSubEl.textContent = sub;
    calloutSubEl.style.display = sub ? 'inline-block' : 'none';
    calloutEl.className = `ib-callout is-visible${tone ? ` ib-callout--${tone}` : ''}`;
  };

  const clearCallout = () => {
    activeCalloutText = '';
    calloutTimer = 0;
    calloutEl.className = 'ib-callout';
  };

  const showPowerBadge = (kind: IceBonkPowerUpKind, team: 0 | 1) => {
    activePowerBadgeTimer = 1.65;
    powerBannerEl.innerHTML = `<span class="ib-power-ico">${iconPowerKind(kind)}</span><span>${POWERUP_LABELS[kind]}</span>`;
    powerBannerEl.className = `ib-power-banner is-visible ${team === 0 ? 'is-blue' : 'is-red'}`;
  };

  const syncHud = () => {
    const s0 = state.scores[0];
    const s1 = state.scores[1];
    if (s0 !== prevScore0) {
      prevScore0 = s0;
      score0El.textContent = String(s0);
    }
    if (s1 !== prevScore1) {
      prevScore1 = s1;
      score1El.textContent = String(s1);
    }

    const clockText = state.isOvertime ? 'OT!' : formatClock(state.timeRemaining);
    if (clockText !== prevClockText) {
      prevClockText = clockText;
      clockEl.textContent = clockText;
    }
    if (state.isOvertime !== prevOvertime) {
      prevOvertime = state.isOvertime;
      scoreboardEl.classList.toggle('is-overtime', state.isOvertime);
    }

    if (config.rule === 'bonk-battle') {
      const sh0 = state.skaters[0].shields;
      const sh1 = state.skaters[1].shields;
      if (sh0 !== prevShields0 && shields0El) {
        prevShields0 = sh0;
        shields0El.innerHTML = renderShieldBar(sh0, state.skaters[0].maxShields);
      }
      if (sh1 !== prevShields1 && shields1El) {
        prevShields1 = sh1;
        shields1El.innerHTML = renderShieldBar(sh1, state.skaters[1].maxShields);
      }
      const st0 = state.bonkStars[0];
      const st1 = state.bonkStars[1];
      if ((st0 !== prevStars0 || st1 !== prevStars1) && bonkStarsEl) {
        prevStars0 = st0;
        prevStars1 = st1;
        bonkStarsEl.textContent = `${st0} - ${st1}`;
      }
    }

    const anyFire = state.skaters[0].onFire || state.skaters[1].onFire;
    scoreboardEl.classList.toggle('is-fire', anyFire);
  };

  const closeModal = (restoreFocusToPause = true) => {
    modalSlot.innerHTML = '';
    if (restoreFocusToPause && state.phase !== 'finished') {
      pauseBtn.focus();
    }
  };

  const openPauseModal = () => {
    if (state.phase === 'finished' || paused) return;
    paused = true;
    controls?.setEnabled(false);
    audio.updateChargeHum(0, false);

    modalSlot.innerHTML = `
      <div class="modal-backdrop ib-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ib-pause-title">
        <div class="ib-modal">
          <h2 id="ib-pause-title" class="ib-modal-title">Paused</h2>
          <div class="ib-modal-actions">
            <button type="button" class="ib-btn ib-btn--primary" data-modal="resume">
              <span class="ib-btn-ico">${iconPlay()}</span>
              <span>Resume</span>
            </button>
            <button type="button" class="ib-btn" data-modal="restart">
              <span class="ib-btn-ico">${iconRestart()}</span>
              <span>Restart</span>
            </button>
            <button type="button" class="ib-btn" data-modal="menu">
              <span class="ib-btn-ico">${iconBack()}</span>
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>
    `;

    modalSlot.querySelector<HTMLButtonElement>('[data-modal="resume"]')?.addEventListener('click', () => {
      audio.playUiTap();
      resumeGame();
    });
    modalSlot.querySelector<HTMLButtonElement>('[data-modal="restart"]')?.addEventListener('click', () => {
      audio.playUiTap();
      restartMatch();
    });
    modalSlot.querySelector<HTMLButtonElement>('[data-modal="menu"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onBackToMenu();
    });

    modalSlot.querySelector<HTMLButtonElement>('[data-modal="resume"]')?.focus();
  };

  const resumeGame = () => {
    if (!paused) return;
    paused = false;
    closeModal(true);
    if (!isDemo) controls?.setEnabled(true);
    lastFrameMs = performance.now();
  };

  const restartMatch = () => {
    paused = false;
    matchRecorded = false;
    clearCallout();
    powerBannerEl.className = 'ib-power-banner';
    activePowerBadgeTimer = 0;
    closeModal(false);
    audio.stopAll();
    state = createInitialState(config);
    prevScore0 = -1;
    prevScore1 = -1;
    prevClockText = '';
    prevShields0 = -1;
    prevShields1 = -1;
    prevStars0 = -1;
    prevStars1 = -1;
    syncHud();
    controls?.resetInputs();
    if (!isDemo) controls?.setEnabled(true);
    lastFrameMs = performance.now();
  };

  const openFinishModal = () => {
    if (matchRecorded) return;
    matchRecorded = true;
    controls?.setEnabled(false);
    audio.updateChargeHum(0, false);

    const winner = state.winner ?? (state.scores[0] >= state.scores[1] ? 0 : 1);
    const p1Won = winner === 0;
    audio.playVictoryFanfare(isDemo ? true : p1Won);

    const result = isDemo
      ? {
          cupStarsEarned: 0,
          newlyUnlockedSkaters: [] as string[],
          newlyUnlockedGoalies: [] as string[],
          newlyEarnedMilestones: [] as string[],
        }
      : appStore.recordIceBonkMatch(profileId, {
          mode: config.mode,
          rule: config.rule,
          arenaId: config.arenaId,
          cupRound: config.cupRound,
          p1Won,
          p1Goals: state.scores[0],
          p2Goals: state.scores[1],
          p1Bonks: state.stats.bonksP1,
        });

    const isCup = config.mode === 'cup-1p' && typeof config.cupRound === 'number';
    const hasNextCupRound = isCup && p1Won && (config.cupRound ?? 0) < TOTAL_ICE_BONK_CUP_ROUNDS;

    let title = p1Won ? 'Victory!' : 'Nice Try!';
    if (config.mode === 'versus-2p' || isDemo) {
      title = p1Won ? 'Blue Wins!' : 'Red Wins!';
    }

    const cupStarsHtml = isCup && p1Won
      ? `<div class="ib-finish-stars" aria-label="${result.cupStarsEarned} of 3 cup stars">
          ${[1, 2, 3]
            .map(
              (idx) => `<span class="ib-finish-star${idx <= result.cupStarsEarned ? ' is-lit' : ''}" style="animation-delay:${(idx - 1) * 140}ms">${iconStar(idx <= result.cupStarsEarned)}</span>`
            )
            .join('')}
        </div>`
      : '';

    const unlocks: string[] = [];
    for (const sId of result.newlyUnlockedSkaters) {
      const def = getSkaterDef(sId as IceBonkSkaterId);
      unlocks.push(
        `<div class="ib-unlock-badge"><span class="ib-unlock-av">${iconSkaterAvatar(def.id)}</span><span>${def.name}</span></div>`
      );
    }
    for (const gId of result.newlyUnlockedGoalies) {
      const def = getGoalieDef(gId as IceBonkGoalieId);
      unlocks.push(
        `<div class="ib-unlock-badge"><span class="ib-unlock-av">${iconGoalieAvatar(def.id)}</span><span>${def.name}</span></div>`
      );
    }
    for (const mId of result.newlyEarnedMilestones) {
      unlocks.push(
        `<div class="ib-unlock-badge"><span class="ib-unlock-av">${iconStar(true)}</span><span>${MILESTONE_LABELS[mId] ?? 'Star'}</span></div>`
      );
    }

    const unlocksHtml =
      unlocks.length > 0
        ? `<div class="ib-unlock-row" aria-label="New unlocks">${unlocks.join('')}</div>`
        : '';

    const primaryActionHtml = hasNextCupRound
      ? `<button type="button" class="ib-btn ib-btn--accent" data-modal="next-round">
          <span class="ib-btn-ico">${iconPlay()}</span>
          <span>Next Round</span>
        </button>`
      : isCup && !p1Won
        ? `<button type="button" class="ib-btn ib-btn--accent" data-modal="restart">
            <span class="ib-btn-ico">${iconRestart()}</span>
            <span>Retry</span>
          </button>`
        : `<button type="button" class="ib-btn ib-btn--accent" data-modal="restart">
            <span class="ib-btn-ico">${iconRestart()}</span>
            <span>Rematch</span>
          </button>`;

    modalSlot.innerHTML = `
      <div class="modal-backdrop ib-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ib-finish-title">
        <div class="ib-modal ib-modal--finish">
          <div class="ib-finish-crest" aria-hidden="true">${p1Won || config.mode === 'versus-2p' ? iconTrophy() : iconStar(true)}</div>
          <h2 id="ib-finish-title" class="ib-modal-title">${title}</h2>
          <div class="ib-finish-score">
            <span class="ib-fin-team ib-fin-team--blue">${state.scores[0]}</span>
            <span class="ib-fin-sep">-</span>
            <span class="ib-fin-team ib-fin-team--red">${state.scores[1]}</span>
          </div>
          ${cupStarsHtml}
          ${unlocksHtml}
          <div class="ib-modal-actions">
            ${primaryActionHtml}
            ${
              hasNextCupRound
                ? `<button type="button" class="ib-btn" data-modal="restart">
                    <span class="ib-btn-ico">${iconRestart()}</span>
                    <span>Replay</span>
                  </button>`
                : ''
            }
            <button type="button" class="ib-btn" data-modal="menu">
              <span class="ib-btn-ico">${iconBack()}</span>
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>
    `;

    modalSlot.querySelector<HTMLButtonElement>('[data-modal="next-round"]')?.addEventListener('click', () => {
      audio.playUiTap();
      const nextRound = getCupRoundDef((config.cupRound ?? 1) + 1);
      onStartMatch({
        ...config,
        arenaId: nextRound.arenaId,
        ambienceId: nextRound.ambienceId,
        difficulty: nextRound.difficulty,
        cupRound: nextRound.round,
        p2Skater: nextRound.rivalSkater,
        p2Goalie: nextRound.rivalGoalie,
      });
    });

    modalSlot.querySelector<HTMLButtonElement>('[data-modal="restart"]')?.addEventListener('click', () => {
      audio.playUiTap();
      restartMatch();
    });

    modalSlot.querySelector<HTMLButtonElement>('[data-modal="menu"]')?.addEventListener('click', () => {
      audio.playUiTap();
      onBackToMenu();
    });

    modalSlot.querySelector<HTMLButtonElement>('button')?.focus();
  };

  const handleEvents = (events: readonly IceBonkEvent[]) => {
    if (events.length === 0) return;
    audio.processEvents([...events], state);

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'countdown_tick') {
        showCallout(ev.value > 0 ? String(ev.value) : 'GO!', 0.85, ev.value > 0 ? 'count' : 'go');
      } else if (ev.type === 'goal') {
        music.duck(2.0);
        showCallout(
          'GOAL!',
          1.75,
          ev.scoringTeam === 0 ? 'blue' : 'red',
          ev.onFire ? 'ON FIRE!' : ''
        );
      } else if (ev.type === 'overtime_start') {
        showCallout('NEXT GOAL WINS!', 2.0, 'gold');
      } else if (ev.type === 'powerup_pickup') {
        showPowerBadge(ev.kind, ev.team);
      } else if (ev.type === 'match_end') {
        openFinishModal();
      }
    }
  };

  const handleResize = () => {
    if (unmounted) return;
    applyOrientationLayout();
  };

  const handleOrientationChange = () => {
    if (unmounted) return;
    applyOrientationLayout();
    window.clearTimeout(orientTimerId);
    orientTimerId = window.setTimeout(() => {
      if (!unmounted) applyOrientationLayout();
    }, 120);
  };

  const resizeObserver =
    typeof ResizeObserver === 'function' ? new ResizeObserver(() => handleResize()) : null;
  resizeObserver?.observe(canvasHost);
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', handleOrientationChange);
  const visualViewport = typeof window !== 'undefined' ? window.visualViewport : null;
  visualViewport?.addEventListener('resize', handleResize);

  const unsubscribeTheme = subscribeTheme((mode) => {
    renderer?.setThemeMode(mode);
  });

  const handleReducedMotion = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    renderer?.setReducedMotion(reducedMotion);
  };
  reducedMotionMq?.addEventListener?.('change', handleReducedMotion);

  const handleVisibilityChange = () => {
    if (document.hidden && !paused && state.phase !== 'finished') {
      openPauseModal();
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  const handleKeyShortcut = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (paused) {
        e.preventDefault();
        resumeGame();
      } else if (state.phase !== 'finished') {
        e.preventDefault();
        openPauseModal();
      }
    } else if ((e.key === 'p' || e.key === 'P') && state.phase !== 'finished') {
      e.preventDefault();
      if (paused) resumeGame();
      else openPauseModal();
    }
  };
  window.addEventListener('keydown', handleKeyShortcut);

  pauseBtn.addEventListener('click', () => {
    audio.playUiTap();
    if (paused) resumeGame();
    else openPauseModal();
  });

  bgmBtn.addEventListener('click', () => {
    bgmEnabled = !bgmEnabled;
    appStore.setIceBonkSettings({ bgmEnabled });
    music.setEnabled(bgmEnabled);
    bgmBtn.setAttribute('aria-pressed', String(bgmEnabled));
    bgmBtn.innerHTML = bgmEnabled ? iconSoundOn() : iconSoundOff();
    audio.playUiTap();
  });

  const loop = (nowMs: number) => {
    if (unmounted) return;
    rafId = window.requestAnimationFrame(loop);

    const rawDt = lastFrameMs > 0 ? (nowMs - lastFrameMs) / 1000 : FIXED_DT;
    lastFrameMs = nowMs;
    const frameDt = Math.min(0.04, Math.max(0.001, rawDt));

    if (!paused && !webglError && state.phase !== 'finished') {
      // Sample once per display frame and step exact display delta (2 substeps only on slow frames).
      // Eliminates 60Hz/120Hz ProMotion fixed-accumulator judder while keeping physics dt-stable.
      const p1Power = Math.max(state.skaters[0].chargeRatio, state.skaters[0].bonkChargeRatio);
      const p2Power = Math.max(state.skaters[1].chargeRatio, state.skaters[1].bonkChargeRatio);
      const [p1In, p2In] =
        !isDemo && controls
          ? controls.sample(
              state.skaters[0].hasPuck,
              p1Power,
              state.skaters[1].hasPuck,
              p2Power
            )
          : [createEmptyInput(), createEmptyInput()];

      const subSteps = frameDt > 0.018 ? 2 : 1;
      const subDt = frameDt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        const stepP1 = isDemo
          ? computeAiInput(state, 0, subDt)
          : s === 0
            ? p1In
            : {
                ...p1In,
                actionJustPressed: false,
                actionJustReleased: false,
              };
        const stepP2 =
          s === 0
            ? p2In
            : {
                ...p2In,
                actionJustPressed: false,
                actionJustReleased: false,
              };

        const phaseBefore = state.phase;
        stepIceBonk(
          state,
          subDt,
          stepP1,
          config.mode === 'versus-2p' ? stepP2 : undefined
        );
        handleEvents(state.events);
        if (phaseBefore === 'countdown' && state.phase === 'playing') {
          showCallout('GO!', 0.65, 'go');
        }
        if (matchRecorded) {
          break;
        }
      }

      const endP1Power = Math.max(state.skaters[0].chargeRatio, state.skaters[0].bonkChargeRatio);
      const endP2Power = Math.max(state.skaters[1].chargeRatio, state.skaters[1].bonkChargeRatio);
      const maxCharge = isDemo
        ? 0
        : Math.max(
            state.skaters[0].charging || state.skaters[0].bonkCharging ? endP1Power : 0,
            config.mode === 'versus-2p' &&
              (state.skaters[1].charging || state.skaters[1].bonkCharging)
              ? endP2Power
              : 0
          );
      audio.updateChargeHum(maxCharge, maxCharge > 0.02);
    }

    if (calloutTimer > 0 && activeCalloutText) {
      calloutTimer -= frameDt;
      if (calloutTimer <= 0) {
        clearCallout();
      }
    }

    if (activePowerBadgeTimer > 0) {
      activePowerBadgeTimer -= frameDt;
      if (activePowerBadgeTimer <= 0) {
        powerBannerEl.className = 'ib-power-banner';
      }
    }

    syncHud();
    renderer?.sync(state, paused ? 0 : frameDt);
  };

  syncHud();
  if (!webglError) {
    lastFrameMs = performance.now();
    rafId = window.requestAnimationFrame(loop);
  }

  return {
    unmount() {
      unmounted = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(orientTimerId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
      visualViewport?.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyShortcut);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      reducedMotionMq?.removeEventListener?.('change', handleReducedMotion);
      unsubscribeTheme();
      controls?.dispose();
      audio.stopAll();
      music.stop();
      renderer?.dispose();
      rootEl.style.width = '';
      rootEl.style.height = '';
      if (isSinglePov) {
        const orient =
          typeof screen !== 'undefined'
            ? (screen.orientation as { unlock?: () => void } | undefined)
            : undefined;
        try {
          orient?.unlock?.();
        } catch {
          // Ignore browsers without orientation unlock support
        }
      }
      container.innerHTML = '';
    },
    refresh() {
      const nextSettings = appStore.getState().iceBonkSettings;
      bgmEnabled = nextSettings.bgmEnabled;
      music.setEnabled(bgmEnabled);
      bgmBtn.setAttribute('aria-pressed', String(bgmEnabled));
      bgmBtn.innerHTML = bgmEnabled ? iconSoundOn() : iconSoundOff();
      config.kidsAssist = config.mode === 'quick-1p' && nextSettings.kidsAssist;
      controls?.setLayout(config.mode, prevPortrait, isDemo ? false : config.kidsAssist, prevRotated1P);
    },
  };
}
