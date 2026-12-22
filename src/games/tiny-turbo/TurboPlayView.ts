import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { holdFocus } from './dialog';
import { createRaceState, stepRace, TURBO_DURATION } from './engine';
import { getAffordableTurboCar } from './garage';
import { CONTROL_ICONS, OBJECT_ICONS, renderCarIllustrationSvg } from './icons';
import { getTurboLevel, getTurboWorldTheme, TOTAL_TURBO_LEVELS } from './levels';
import { TinyTurboRenderer } from './renderer';
import type {
  TurboInput,
  TurboRaceEvent,
  TurboRendererCosmetics,
  TurboRendererLike,
} from './types';

export interface TurboPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: () => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
  onOpenGarage: (onAfterClose?: () => void) => void;
}

const TURBO_RING_RADIUS = 38;
const TURBO_RING_CIRCUMFERENCE = 2 * Math.PI * TURBO_RING_RADIUS;
const STARS = [1, 2, 3] as const;

function placeBadgeInfo(place: number): { icon: string; label: string; cls: string } {
  if (place === 1) return { icon: OBJECT_ICONS.medal1, label: '1', cls: 'is-pos-1' };
  if (place === 2) return { icon: OBJECT_ICONS.medal2, label: '2', cls: 'is-pos-2' };
  if (place === 3) return { icon: OBJECT_ICONS.medal3, label: '3', cls: 'is-pos-3' };
  return { icon: OBJECT_ICONS.checkeredFlag, label: String(place), cls: 'is-pos-4' };
}

function formatOrdinal(place: number): string {
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  return `${place}th`;
}

function podiumRankInfo(place: number): { icon: string; ordinal: string; cls: string } {
  if (place === 1) return { icon: OBJECT_ICONS.trophy, ordinal: '1st', cls: 'is-podium-1' };
  if (place === 2) return { icon: OBJECT_ICONS.medal2, ordinal: '2nd', cls: 'is-podium-2' };
  if (place === 3) return { icon: OBJECT_ICONS.medal3, ordinal: '3rd', cls: 'is-podium-3' };
  return { icon: OBJECT_ICONS.checkeredFlag, ordinal: formatOrdinal(place), cls: 'is-podium-4' };
}

export function mountTurboPlayView({
  container,
  profileId,
  levelId,
  onBackToMap,
  onNextLevel,
  onReplay,
  onOpenGarage,
}: TurboPlayViewOptions): () => void {
  const appState = appStore.getState();
  const initialProg = appState.profiles[profileId].turbo;
  const level = getTurboLevel(levelId);
  const worldTheme = getTurboWorldTheme(level.worldId);

  const raceState = createRaceState(level, {
    profileId,
    difficulty: appState.tinyTurboDifficulty,
    carId: initialProg.selectedCarId,
    paintId: initialProg.selectedPaintId,
    trailId: initialProg.selectedTrailId,
  });

  const cosmetics: TurboRendererCosmetics = {
    carId: initialProg.selectedCarId,
    paintId: initialProg.selectedPaintId,
    trailId: initialProg.selectedTrailId,
    driverId: profileId,
  };

  const bossRival = raceState.rivals.find((r) => r.isBoss) ?? null;
  const initPlace = placeBadgeInfo(raceState.player.place);

  container.innerHTML = `
    <div class="tt-root tt-play" style="background: ${worldTheme.skyTop};">
      <div class="tt-field">
        <canvas class="tt-canvas" role="img" aria-label="Tiny Turbo race track"></canvas>
      </div>

      <div class="tt-hud-top">
        <div class="tt-hud-left">
          <button class="tt-btn" type="button" data-act="map" aria-label="Back to map">
            ${CONTROL_ICONS.map}
          </button>
          <div class="tt-pos-roundel ${initPlace.cls}" role="img" aria-label="Position ${raceState.player.place}">
            <span class="tt-pos-icon">${initPlace.icon}</span>
            <span class="tt-pos-num">${initPlace.label}</span>
          </div>
        </div>

        <div class="tt-progress" aria-hidden="true">
          <div class="tt-progress-track">
            <div class="tt-progress-fill"></div>
            ${raceState.rivals
              .filter((r) => !r.isBoss)
              .map((r) => `<span class="tt-rival-dot" data-rival-id="${r.id}" style="left:0%"></span>`)
              .join('')}
            ${
              bossRival
                ? `<span class="tt-boss-marker" data-rival-id="${bossRival.id}" style="left:0%">${OBJECT_ICONS.crown}</span>`
                : ''
            }
            <span class="tt-player-marker" style="left:0%">
              <span class="tt-player-avatar">${renderAvatarSvg(profileId)}</span>
            </span>
          </div>
          <span class="tt-progress-flag">${OBJECT_ICONS.checkeredFlag}</span>
        </div>

        <div class="tt-hud-right">
          <div class="tt-coin-wrap">
            <div class="tt-coin-plate" role="img" aria-label="0 coins">
              <span class="tt-coin-ico">${OBJECT_ICONS.coin}</span>
              <span class="tt-coin-val">0</span>
            </div>
          </div>
          <button class="tt-btn" type="button" data-act="sound" aria-label="Sound"></button>
        </div>
      </div>

      <div class="tt-alert-layer" role="status" aria-live="polite" aria-atomic="true"></div>

      <div class="tt-countdown-overlay" aria-live="polite">
        <div class="tt-traffic-light" aria-hidden="true">
          <span class="tt-lamp tt-lamp-red is-on"></span>
          <span class="tt-lamp tt-lamp-yellow"></span>
          <span class="tt-lamp tt-lamp-green"></span>
        </div>
        <div class="tt-countdown-roundel is-red">3</div>
      </div>

      ${
        raceState.difficulty === 'pro'
          ? `<div class="tt-hint tt-hint-pro is-hidden" aria-hidden="true">
               <span class="tt-hint-ico">${OBJECT_ICONS.pedalHold}</span>
             </div>`
          : levelId === 1
            ? `<div class="tt-hint tt-hint-steer is-hidden" aria-hidden="true">
                 <span class="tt-hint-track"></span>
                 <span class="tt-hint-hand">${OBJECT_ICONS.handSwipe}</span>
               </div>`
            : ''
      }

      <div class="tt-hud-bottom">
        <div class="tt-steer-pad" role="group" aria-label="Steering">
          <button class="tt-steer-btn" type="button" data-steer="left" aria-label="Steer left">
            ${CONTROL_ICONS.steerLeft}
          </button>
          <button class="tt-steer-btn" type="button" data-steer="right" aria-label="Steer right">
            ${CONTROL_ICONS.steerRight}
          </button>
        </div>

        <button class="tt-turbo-btn" type="button" aria-label="Turbo boost">
          <svg class="tt-turbo-ring" viewBox="0 0 88 88" aria-hidden="true">
            <circle class="tt-turbo-ring-bg" cx="44" cy="44" r="${TURBO_RING_RADIUS}"/>
            <circle
              class="tt-turbo-ring-fill"
              cx="44"
              cy="44"
              r="${TURBO_RING_RADIUS}"
              stroke-dasharray="${TURBO_RING_CIRCUMFERENCE.toFixed(2)}"
              stroke-dashoffset="${TURBO_RING_CIRCUMFERENCE.toFixed(2)}"
              transform="rotate(-90 44 44)"
            />
          </svg>
          <span class="tt-turbo-bolt">${OBJECT_ICONS.bolt}</span>
        </button>
      </div>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const screenEl = find<HTMLDivElement>('.tt-play');
  const canvas = find<HTMLCanvasElement>('.tt-canvas');
  const hudTopEl = find<HTMLElement>('.tt-hud-top');
  const hudBottomEl = find<HTMLElement>('.tt-hud-bottom');
  const posRoundelEl = find<HTMLDivElement>('.tt-pos-roundel');
  const posIconEl = find<HTMLSpanElement>('.tt-pos-icon');
  const posNumEl = find<HTMLSpanElement>('.tt-pos-num');
  const progressFillEl = find<HTMLDivElement>('.tt-progress-fill');
  const playerMarkerEl = find<HTMLSpanElement>('.tt-player-marker');
  const rivalMarkerEls = new Map<string, HTMLElement>();
  container.querySelectorAll<HTMLElement>('[data-rival-id]').forEach((el) => {
    if (el.dataset.rivalId) rivalMarkerEls.set(el.dataset.rivalId, el);
  });
  const coinWrapEl = find<HTMLDivElement>('.tt-coin-wrap');
  const coinPlateEl = find<HTMLDivElement>('.tt-coin-plate');
  const coinValEl = find<HTMLSpanElement>('.tt-coin-val');
  const alertLayerEl = find<HTMLDivElement>('.tt-alert-layer');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const mapBtn = find<HTMLButtonElement>('[data-act="map"]');
  const steerLeftBtn = find<HTMLButtonElement>('[data-steer="left"]');
  const steerRightBtn = find<HTMLButtonElement>('[data-steer="right"]');
  const turboBtn = find<HTMLButtonElement>('.tt-turbo-btn');
  const turboRingFill = find<SVGCircleElement>('.tt-turbo-ring-fill');
  const countdownOverlayEl = find<HTMLDivElement>('.tt-countdown-overlay');
  const lampRedEl = find<HTMLSpanElement>('.tt-lamp-red');
  const lampYellowEl = find<HTMLSpanElement>('.tt-lamp-yellow');
  const lampGreenEl = find<HTMLSpanElement>('.tt-lamp-green');
  const countdownRoundelEl = find<HTMLDivElement>('.tt-countdown-roundel');
  const steerHintEl = container.querySelector<HTMLDivElement>('.tt-hint-steer');
  const proHintEl = container.querySelector<HTMLDivElement>('.tt-hint-pro');

  const renderer: TurboRendererLike = new TinyTurboRenderer(canvas, raceState, cosmetics);

  const handleResize = () => {
    const rect = screenEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      renderer.resize(rect.width, rect.height);
    }
  };
  handleResize();

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(screenEl);
  }
  window.addEventListener('resize', handleResize);

  // -------------------------------------------------------------------------
  // Multi-touch Drag + Steer Pad + Turbo Dial + Keyboard Controls
  // -------------------------------------------------------------------------
  const activePointers = new Map<number, number>();
  let steerPointerId: number | null = null;
  let accumSteerDelta = 0;
  let leftPadPointers = new Set<number>();
  let rightPadPointers = new Set<number>();
  let turboPressedQueued = false;
  const keys = new Set<string>();
  let steerHintDismissed = false;
  let proHintDismissed = false;

  const dismissSteerHint = () => {
    if (steerHintDismissed) return;
    steerHintDismissed = true;
    steerHintEl?.classList.add('is-hidden');
  };

  const dismissProHint = () => {
    if (proHintDismissed) return;
    proHintDismissed = true;
    proHintEl?.classList.add('is-hidden');
  };

  const onCanvasPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    dismissSteerHint();
    if (raceState.phase === 'racing') dismissProHint();
    activePointers.set(e.pointerId, e.clientX);
    if (steerPointerId === null) steerPointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const onCanvasPointerMove = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    const prevX = activePointers.get(e.pointerId)!;
    activePointers.set(e.pointerId, e.clientX);
    if (e.pointerId === steerPointerId) {
      const dx = e.clientX - prevX;
      const minDim = Math.max(1, Math.min(window.innerWidth, window.innerHeight));
      accumSteerDelta += dx / minDim;
    }
  };

  const releaseCanvasPointer = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    if (steerPointerId === e.pointerId) {
      const next = activePointers.keys().next();
      steerPointerId = next.done ? null : next.value;
    }
  };

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', releaseCanvasPointer);
  canvas.addEventListener('pointercancel', releaseCanvasPointer);
  canvas.addEventListener('lostpointercapture', releaseCanvasPointer);

  const bindSteerButton = (btn: HTMLButtonElement, bucket: Set<number>) => {
    const down = (e: PointerEvent) => {
      e.stopPropagation();
      audioManager.unlock();
      dismissSteerHint();
      if (raceState.phase === 'racing') dismissProHint();
      bucket.add(e.pointerId);
      btn.dataset.pressed = '';
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events
      }
    };
    const up = (e: PointerEvent) => {
      if (!bucket.delete(e.pointerId)) return;
      if (bucket.size === 0) delete btn.dataset.pressed;
    };
    btn.addEventListener('pointerdown', down);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('lostpointercapture', up);
    return () => {
      btn.removeEventListener('pointerdown', down);
      btn.removeEventListener('pointerup', up);
      btn.removeEventListener('pointercancel', up);
      btn.removeEventListener('lostpointercapture', up);
    };
  };

  const unbindLeft = bindSteerButton(steerLeftBtn, leftPadPointers);
  const unbindRight = bindSteerButton(steerRightBtn, rightPadPointers);

  const triggerTurbo = () => {
    audioManager.unlock();
    turboPressedQueued = true;
    turboBtn.dataset.pressed = '';
    schedule(() => {
      delete turboBtn.dataset.pressed;
    }, 160);
  };

  const onTurboPointerDown = (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    triggerTurbo();
  };
  turboBtn.addEventListener('pointerdown', onTurboPointerDown);
  const onTurboClick = (e: MouseEvent) => {
    if (e.detail === 0) triggerTurbo();
  };
  turboBtn.addEventListener('click', onTurboClick);

  const onKeyDown = (e: KeyboardEvent) => {
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'Space'].includes(
        e.code
      )
    ) {
      // Allow focused HUD buttons (like Map / Sound) to receive Space normally
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target !== turboBtn) {
        return;
      }
      audioManager.unlock();
      dismissSteerHint();
      if (raceState.phase === 'racing' && (e.code === 'ArrowUp' || e.code === 'KeyW')) {
        dismissProHint();
      }
      if (e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (e.code === 'Space') {
        turboPressedQueued = true;
      }
      keys.add(e.code);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  const onWindowBlur = () => {
    keys.clear();
    activePointers.clear();
    leftPadPointers.clear();
    rightPadPointers.clear();
    delete steerLeftBtn.dataset.pressed;
    delete steerRightBtn.dataset.pressed;
    steerPointerId = null;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  const dropPointerFocus = (e: MouseEvent) => {
    if (e.detail > 0) (e.currentTarget as HTMLElement).blur();
  };

  const onMapClick = () => {
    audioManager.unlock();
    audioManager.playTap();
    onBackToMap();
  };
  mapBtn.addEventListener('click', onMapClick);

  const syncSound = (muted: boolean) => {
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  syncSound(appState.audio.muted);

  const onSoundClick = (e: MouseEvent) => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    syncSound(muted);
    dropPointerFocus(e);
  };
  soundBtn.addEventListener('click', onSoundClick);

  const unsubAudio = appStore.subscribe((next) => syncSound(next.audio.muted));

  // -------------------------------------------------------------------------
  // Lifecycle & Timers
  // -------------------------------------------------------------------------
  let disposed = false;
  let rafId: number | null = null;
  let lastTime = performance.now();
  const timers: number[] = [];
  let unsubPodium: (() => void) | null = null;
  let releasePodiumFocus: (() => void) | null = null;

  const schedule = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => {
      if (!disposed) fn();
    }, ms);
    timers.push(id);
  };

  const showCountdownStep = (value: number) => {
    lampRedEl.classList.toggle('is-on', value === 3);
    lampYellowEl.classList.toggle('is-on', value === 2);
    lampGreenEl.classList.toggle('is-on', value <= 1);

    countdownRoundelEl.classList.remove('is-red', 'is-yellow', 'is-green', 'is-go', 'is-pop');
    void countdownRoundelEl.offsetWidth;

    if (value === 3) {
      countdownRoundelEl.textContent = '3';
      countdownRoundelEl.classList.add('is-red', 'is-pop');
    } else if (value === 2) {
      countdownRoundelEl.textContent = '2';
      countdownRoundelEl.classList.add('is-yellow', 'is-pop');
    } else if (value === 1) {
      countdownRoundelEl.textContent = '1';
      countdownRoundelEl.classList.add('is-green', 'is-pop');
    } else {
      countdownRoundelEl.textContent = 'GO!';
      countdownRoundelEl.classList.add('is-go', 'is-pop');
    }
  };

  // -------------------------------------------------------------------------
  // Podium Finish Dialog
  // -------------------------------------------------------------------------
  let finishHandled = false;

  const showPodiumOverlay = (
    place: number,
    stars: number,
    coinsEarned: number,
    passed: boolean,
    isBossStage: boolean,
    isNewHighScore: boolean
  ) => {
    const podium = podiumRankInfo(place);
    const ordinal = formatOrdinal(place);
    const hasNext = levelId < TOTAL_TURBO_LEVELS;
    const latestProg = appStore.getProfile(profileId).turbo;
    const canBuyCar = getAffordableTurboCar(latestProg.unlockedCarIds, latestProg.coinBank) !== null;

    hudTopEl.inert = true;
    hudBottomEl.inert = true;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop tt-root tt-scrim';

    const rankBadgeHtml = passed
      ? `<div class="tt-podium-rank ${podium.cls}">
           <span class="tt-podium-medal">${podium.icon}</span>
           <span class="tt-podium-ordinal">${podium.ordinal}</span>
         </div>`
      : `<div class="tt-podium-rank is-retry${isBossStage ? ' is-boss-retry' : ''}">
           <span class="tt-podium-medal">${isBossStage ? OBJECT_ICONS.crown : OBJECT_ICONS.checkeredFlag}</span>
           <span class="tt-podium-ordinal">${ordinal}</span>
         </div>`;

    const actionButtonsHtml = passed
      ? `
        <button class="tt-btn tt-btn-big" type="button" data-go="map" aria-label="Map">
          ${CONTROL_ICONS.map}
        </button>
        <button class="tt-btn tt-btn-big tt-garage-btn${canBuyCar ? ' is-affordable' : ''}" type="button" data-go="garage" aria-label="Garage">
          <span class="tt-garage-ico">${OBJECT_ICONS.garageCar}</span>
          <span class="tt-afford-mark" ${canBuyCar ? '' : 'hidden'}></span>
        </button>
        <button class="tt-btn tt-btn-big${hasNext ? '' : ' tt-btn-main'}" type="button" data-go="replay" aria-label="Play again">
          ${CONTROL_ICONS.replay}
        </button>
        ${
          hasNext
            ? `<button class="tt-btn tt-btn-big tt-btn-main" type="button" data-go="next" aria-label="Next track">
                 ${CONTROL_ICONS.play}
               </button>`
            : ''
        }
      `
      : `
        <button class="tt-btn tt-btn-big" type="button" data-go="map" aria-label="Map">
          ${CONTROL_ICONS.map}
        </button>
        <button class="tt-btn tt-btn-big tt-btn-main" type="button" data-go="replay" aria-label="Play again">
          ${CONTROL_ICONS.replay}
        </button>
        <button class="tt-btn tt-btn-big tt-garage-btn${canBuyCar ? ' is-affordable' : ''}" type="button" data-go="garage" aria-label="Garage">
          <span class="tt-garage-ico">${OBJECT_ICONS.garageCar}</span>
          <span class="tt-afford-mark" ${canBuyCar ? '' : 'hidden'}></span>
        </button>
      `;

    backdrop.innerHTML = `
      <div
        class="tt-dialog tt-podium"
        role="dialog"
        aria-modal="true"
        tabindex="-1"
        aria-label="${passed ? `Finished ${ordinal}, ${stars} of 3 stars` : `Finished ${ordinal}, try again`}"
      >
        <div class="tt-podium-banner">
          ${rankBadgeHtml}
          ${
            passed && isNewHighScore
              ? `<span class="tt-best-badge"><span class="tt-best-star">${OBJECT_ICONS.star}</span><span>New Best</span></span>`
              : ''
          }
        </div>

        <div class="tt-podium-showcase">
          <div class="tt-podium-avatar" aria-hidden="true">${renderAvatarSvg(profileId)}</div>
          <div class="tt-podium-car" aria-hidden="true">
            ${renderCarIllustrationSvg(latestProg.selectedCarId, latestProg.selectedPaintId)}
          </div>
        </div>

        <div class="tt-podium-stars" aria-hidden="true">
          ${STARS.map(
            (n) =>
              `<span class="tt-star">${passed && stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
          ).join('')}
        </div>

        <div class="tt-podium-coins">
          <span class="tt-podium-earned" role="img" aria-label="Earned ${coinsEarned} coins">
            <span class="tt-coin-ico">${OBJECT_ICONS.coin}</span>+${coinsEarned}
          </span>
          <span class="tt-podium-bank" role="img" aria-label="Total ${latestProg.coinBank} coins">
            <span class="tt-coin-ico">${OBJECT_ICONS.coin}</span>
            <span class="tt-podium-bank-val">${latestProg.coinBank}</span>
          </span>
        </div>

        <div class="tt-podium-actions">
          ${actionButtonsHtml}
        </div>
      </div>
    `;

    if (passed) {
      for (let i = 0; i < stars; i++) {
        schedule(() => audioManager.playStar(i), 220 + i * 180);
      }
    }

    const dialogEl = backdrop.querySelector<HTMLElement>('.tt-dialog')!;
    const trapPodium = () => {
      releasePodiumFocus?.();
      releasePodiumFocus = holdFocus(dialogEl, () => {
        audioManager.playTap();
        onBackToMap();
      });
    };

    const bindAction = (name: string, fn: () => void) =>
      backdrop.querySelector(`[data-go="${name}"]`)?.addEventListener('click', () => {
        audioManager.playTap();
        fn();
      });

    bindAction('map', onBackToMap);
    bindAction('replay', onReplay);
    bindAction('next', () => onNextLevel(levelId + 1));
    bindAction('garage', () => {
      // Release podium focus trap while Garage modal is on top so Escape closes only Garage.
      releasePodiumFocus?.();
      releasePodiumFocus = null;
      onOpenGarage(() => {
        if (disposed) return;
        trapPodium();
        backdrop.querySelector<HTMLElement>('[data-go="garage"]')?.focus();
      });
    });

    const syncPodiumFromStore = () => {
      const updated = appStore.getProfile(profileId).turbo;
      const affordable = getAffordableTurboCar(updated.unlockedCarIds, updated.coinBank) !== null;
      const bankEl = backdrop.querySelector<HTMLElement>('.tt-podium-bank-val');
      const bankWrap = backdrop.querySelector<HTMLElement>('.tt-podium-bank');
      const carEl = backdrop.querySelector<HTMLElement>('.tt-podium-car');
      const gBtn = backdrop.querySelector<HTMLButtonElement>('[data-go="garage"]');
      const markEl = gBtn?.querySelector<HTMLElement>('.tt-afford-mark');

      if (bankEl) bankEl.textContent = String(updated.coinBank);
      bankWrap?.setAttribute('aria-label', `Total ${updated.coinBank} coins`);
      if (carEl) {
        carEl.innerHTML = renderCarIllustrationSvg(updated.selectedCarId, updated.selectedPaintId);
      }
      gBtn?.classList.toggle('is-affordable', affordable);
      if (markEl) markEl.hidden = !affordable;
    };

    unsubPodium?.();
    unsubPodium = appStore.subscribe(syncPodiumFromStore);

    screenEl.appendChild(backdrop);
    trapPodium();
  };

  // -------------------------------------------------------------------------
  // Audio & Event Feedback
  // -------------------------------------------------------------------------
  let lastDriftSfxMs = 0;
  let lastCoinSfxMs = 0;
  let coinCombo = 0;

  const triggerPositionBounce = () => {
    posRoundelEl.classList.remove('is-overtake');
    void posRoundelEl.offsetWidth;
    posRoundelEl.classList.add('is-overtake');
  };

  const triggerCoinBounce = () => {
    coinPlateEl.classList.remove('is-pop', 'is-drop');
    void coinPlateEl.offsetWidth;
    coinPlateEl.classList.add('is-pop');
  };

  const showAlertBadge = (iconSvg: string, variant: 'rescue' | 'shield', srLabel: string) => {
    alertLayerEl.querySelector(`.tt-alert-${variant}`)?.remove();
    const badge = document.createElement('div');
    badge.className = `tt-alert tt-alert-${variant}`;
    badge.innerHTML = `<span class="tt-sr">${srLabel}</span><span class="tt-alert-ico">${iconSvg}</span>`;
    alertLayerEl.appendChild(badge);
    schedule(() => badge.remove(), 1200);
  };

  const showCoinDropPop = (lost: number) => {
    if (lost <= 0) return;
    coinPlateEl.classList.remove('is-pop', 'is-drop');
    void coinPlateEl.offsetWidth;
    coinPlateEl.classList.add('is-drop');
    const pop = document.createElement('span');
    pop.className = 'tt-coin-drop';
    pop.setAttribute('aria-hidden', 'true');
    pop.innerHTML = `-${lost}<span class="tt-coin-ico">${OBJECT_ICONS.coin}</span>`;
    coinWrapEl.appendChild(pop);
    schedule(() => pop.remove(), 1000);
  };

  const pulseRivalTurboMarker = (racerId: string) => {
    const marker = rivalMarkerEls.get(racerId);
    if (!marker) return;
    marker.classList.remove('is-surging');
    void marker.offsetWidth;
    marker.classList.add('is-surging');
    schedule(() => marker.classList.remove('is-surging'), 750);
  };

  const handleRaceEvents = (events: readonly TurboRaceEvent[]) => {
    const nowMs = performance.now();

    for (const ev of events) {
      switch (ev.type) {
        case 'countdown':
          showCountdownStep(ev.value);
          audioManager.playCountdownBeep(false);
          break;

        case 'go':
          showCountdownStep(0);
          audioManager.playCountdownBeep(true);
          audioManager.playEngineVroom(0.9);
          schedule(() => {
            countdownOverlayEl.classList.add('is-hidden');
            if (raceState.difficulty === 'pro' && !proHintDismissed) {
              proHintEl?.classList.remove('is-hidden');
              schedule(() => dismissProHint(), 3400);
            } else if (levelId === 1 && !steerHintDismissed) {
              steerHintEl?.classList.remove('is-hidden');
              schedule(() => dismissSteerHint(), 4200);
            }
          }, 720);
          break;

        case 'coin':
          coinCombo = nowMs - lastCoinSfxMs < 750 ? Math.min(8, coinCombo + 1) : 0;
          lastCoinSfxMs = nowMs;
          audioManager.playCoin(coinCombo);
          triggerCoinBounce();
          break;

        case 'boost':
          if (ev.racerId === 'player') {
            audioManager.playBoostPad();
            audioManager.playEngineVroom(0.7);
          }
          break;

        case 'ramp':
          if (ev.racerId === 'player') audioManager.playTrampoline();
          break;

        case 'land':
          if (ev.racerId === 'player' && ev.impact > 6) audioManager.playBounce();
          break;

        case 'prop_hit':
          if (ev.racerId === 'player') audioManager.playBumperBoing();
          break;

        case 'wall_bounce':
          if (ev.racerId === 'player') audioManager.playBump();
          break;

        case 'bump':
          if (ev.racerId === 'player' || ev.otherId === 'player') audioManager.playBumperBoing();
          break;

        case 'goo':
          if (ev.racerId === 'player') audioManager.playGooSplash();
          break;

        case 'hazard_hit':
          if (ev.racerId === 'player') {
            if (ev.kind === 'smash_hammer') audioManager.playHammerSlam();
            else if (ev.kind === 'roadblock') audioManager.playBump();
            else {
              audioManager.playBumperBoing();
              audioManager.playBump();
            }
          }
          break;

        case 'cloud_rescue':
          if (ev.racerId === 'player') {
            audioManager.playRescueMagic();
            showAlertBadge(OBJECT_ICONS.cloud, 'rescue', 'Cloud rescue');
          }
          break;

        case 'shield_break':
          if (ev.racerId === 'player') {
            audioManager.playHammerSlam();
            audioManager.playBumperBoing();
            showAlertBadge(OBJECT_ICONS.shield, 'shield', 'Shield used');
          }
          break;

        case 'coin_drop':
          if (ev.racerId === 'player') {
            audioManager.playFailPop();
            showCoinDropPop(ev.lost);
          }
          break;

        case 'ai_turbo':
          pulseRivalTurboMarker(ev.racerId);
          break;

        case 'drift_spark':
          if (ev.racerId === 'player' && nowMs - lastDriftSfxMs >= 260) {
            lastDriftSfxMs = nowMs;
            audioManager.playDriftSpark();
          }
          break;

        case 'turbo_ready':
          audioManager.playPowerUp();
          break;

        case 'turbo_start':
          if (ev.racerId === 'player') {
            audioManager.playEngineVroom(1.0);
            audioManager.playBoostPad();
          }
          break;

        case 'overtake':
          audioManager.playStar(0);
          triggerPositionBounce();
          break;

        case 'finish':
          if (!finishHandled) {
            finishHandled = true;
            if (ev.passed) {
              audioManager.playRaceFinish();
            } else {
              audioManager.playFailSquish();
              audioManager.playBounce();
            }
            dismissSteerHint();
            dismissProHint();
            hudBottomEl.classList.add('is-hidden');
            const record = appStore.recordTurboRun(
              profileId,
              levelId,
              ev.coins,
              ev.stars,
              TOTAL_TURBO_LEVELS
            );
            schedule(() => {
              showPodiumOverlay(
                ev.place,
                ev.stars,
                ev.coins,
                ev.passed,
                level.isBoss,
                record.isNewHighScore
              );
            }, 900);
          }
          break;
      }
    }
  };

  // -------------------------------------------------------------------------
  // HUD Sync
  // -------------------------------------------------------------------------
  let prevPlace = raceState.player.place;
  let prevCoins = -1;

  const updateHud = () => {
    const p = raceState.player;

    if (p.place !== prevPlace) {
      prevPlace = p.place;
      const badge = placeBadgeInfo(p.place);
      posRoundelEl.classList.remove('is-pos-1', 'is-pos-2', 'is-pos-3', 'is-pos-4');
      posRoundelEl.classList.add(badge.cls);
      posIconEl.innerHTML = badge.icon;
      posNumEl.textContent = badge.label;
      posRoundelEl.setAttribute('aria-label', `Position ${p.place}`);
    }

    const playerPct = Math.round(p.progress * 1000) / 10;
    progressFillEl.style.width = `${playerPct}%`;
    playerMarkerEl.style.left = `${playerPct}%`;

    for (const r of raceState.rivals) {
      const marker = rivalMarkerEls.get(r.id);
      if (marker) {
        marker.style.left = `${Math.round(r.progress * 1000) / 10}%`;
      }
    }

    if (raceState.coinsCollected !== prevCoins) {
      prevCoins = raceState.coinsCollected;
      coinValEl.textContent = String(raceState.coinsCollected);
      coinPlateEl.setAttribute('aria-label', `${raceState.coinsCollected} coins`);
    }

    const isActive = p.turboTimer > 0;
    const isReady = raceState.turboReady && !isActive;
    const ratio = isActive
      ? Math.max(0, Math.min(1, p.turboTimer / TURBO_DURATION))
      : Math.max(0, Math.min(1, raceState.turboCharge / 100));
    const offset = TURBO_RING_CIRCUMFERENCE * (1 - ratio);
    turboRingFill.style.strokeDashoffset = offset.toFixed(2);
    turboBtn.classList.toggle('is-ready', isReady);
    turboBtn.classList.toggle('is-active', isActive);
  };

  const consumeInput = (): TurboInput => {
    let steerAxis = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA') || leftPadPointers.size > 0) steerAxis -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD') || rightPadPointers.size > 0) steerAxis += 1;

    const input: TurboInput = {
      steerDelta: accumSteerDelta,
      steerAxis,
      throttleHeld:
        activePointers.size > 0 ||
        leftPadPointers.size > 0 ||
        rightPadPointers.size > 0 ||
        keys.has('ArrowUp') ||
        keys.has('KeyW'),
      turboPressed: turboPressedQueued,
    };

    accumSteerDelta = 0;
    turboPressedQueued = false;
    return input;
  };

  const tick = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = stepRace(raceState, dt, consumeInput());
    if (events.length > 0) handleRaceEvents(events);

    renderer.render(raceState, dt, events);
    updateHud();

    rafId = requestAnimationFrame(tick);
  };

  updateHud();
  rafId = requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    for (const id of timers) window.clearTimeout(id);
    timers.length = 0;
    releasePodiumFocus?.();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onWindowBlur);
    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    canvas.removeEventListener('pointermove', onCanvasPointerMove);
    canvas.removeEventListener('pointerup', releaseCanvasPointer);
    canvas.removeEventListener('pointercancel', releaseCanvasPointer);
    canvas.removeEventListener('lostpointercapture', releaseCanvasPointer);
    unbindLeft();
    unbindRight();
    turboBtn.removeEventListener('pointerdown', onTurboPointerDown);
    turboBtn.removeEventListener('click', onTurboClick);
    mapBtn.removeEventListener('click', onMapClick);
    soundBtn.removeEventListener('click', onSoundClick);
    unsubAudio();
    unsubPodium?.();
    renderer.dispose();
  };
}
