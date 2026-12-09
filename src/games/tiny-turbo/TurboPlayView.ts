import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { createRaceState, stepRace, TURBO_DURATION } from './engine';
import { getAffordableTurboCar, renderTurboCarPreviewSvg } from './garage';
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
  onOpenGarage: () => void;
}

const TURBO_RING_RADIUS = 40;
const TURBO_RING_CIRCUMFERENCE = 2 * Math.PI * TURBO_RING_RADIUS;

function formatPlaceBadge(place: number): { icon: string; label: string; cls: string } {
  if (place === 1) return { icon: '🥇', label: '1', cls: 'pos-1' };
  if (place === 2) return { icon: '🥈', label: '2', cls: 'pos-2' };
  if (place === 3) return { icon: '🥉', label: '3', cls: 'pos-3' };
  return { icon: '🏁', label: String(place), cls: 'pos-4' };
}

function formatOrdinal(place: number): string {
  if (place === 1) return '1st';
  if (place === 2) return '2nd';
  if (place === 3) return '3rd';
  return `${place}th`;
}

function formatPodiumTitle(place: number): { emoji: string; ordinal: string; cls: string } {
  if (place === 1) return { emoji: '🏆', ordinal: '1st', cls: 'podium-1' };
  if (place === 2) return { emoji: '🥈', ordinal: '2nd', cls: 'podium-2' };
  if (place === 3) return { emoji: '🥉', ordinal: '3rd', cls: 'podium-3' };
  return { emoji: '🎉', ordinal: formatOrdinal(place), cls: 'podium-4' };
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
  const initPlace = formatPlaceBadge(raceState.player.place);

  container.innerHTML = `
    <div class="play-screen tt-play-screen" style="background: ${worldTheme.skyTop};">
      <canvas class="play-canvas tt-canvas"></canvas>

      <div class="play-hud tt-hud">
        <div class="hud-left tt-hud-left">
          <button class="icon-btn back-btn" type="button" aria-label="Back to Map">
            ${ICONS.back}
          </button>
          <div class="tt-pos-badge ${initPlace.cls}" aria-label="Position ${raceState.player.place}">
            <span class="tt-pos-medal" aria-hidden="true">${initPlace.icon}</span>
            <span class="tt-pos-num">${initPlace.label}</span>
          </div>
        </div>

        <div class="tt-progress-pill" aria-hidden="true">
          <div class="tt-progress-track">
            <div class="tt-progress-fill"></div>
            ${raceState.rivals
              .filter((r) => !r.isBoss)
              .map(
                (r) =>
                  `<span class="tt-rival-dot" data-rival-id="${r.id}" style="left:0%"></span>`
              )
              .join('')}
            ${
              bossRival
                ? `<span class="tt-boss-marker" data-rival-id="${bossRival.id}" style="left:0%">👑</span>`
                : ''
            }
            <span class="tt-player-marker" style="left:0%">
              <span class="tt-player-marker-avatar">${renderAvatarSvg(profileId)}</span>
            </span>
          </div>
          <span class="tt-progress-flag">🏁</span>
        </div>

        <div class="hud-right tt-hud-right">
          <div class="tt-coin-wrap">
            <div class="tt-coin-pill" aria-label="Coins">
              <span aria-hidden="true">🪙</span>
              <span class="tt-coin-val">0</span>
            </div>
          </div>
          <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
            ${appState.audio.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
        </div>
      </div>

      <div class="tt-alert-layer" aria-live="polite" aria-atomic="true"></div>

      <div class="tt-countdown-overlay" aria-live="polite">
        <div class="tt-traffic-light">
          <span class="tt-lamp tt-lamp-red on"></span>
          <span class="tt-lamp tt-lamp-yellow"></span>
          <span class="tt-lamp tt-lamp-green"></span>
        </div>
        <div class="tt-countdown-label is-red">3</div>
      </div>

      ${
        raceState.difficulty === 'pro'
          ? `<div class="tt-pro-hint hidden" aria-hidden="true">
               <span class="tt-pro-hand">👇</span>
               <span class="tt-pro-flame">🔥</span>
             </div>`
          : levelId === 1
            ? `<div class="tt-drag-hint hidden" aria-hidden="true">
                 <div class="swipe-hint-track">
                   <div class="swipe-hint-hand">👆</div>
                 </div>
               </div>`
            : ''
      }

      <button
        class="tt-turbo-btn"
        type="button"
        aria-label="Turbo Boost"
      >
        <svg class="tt-turbo-ring" viewBox="0 0 92 92" aria-hidden="true">
          <circle class="tt-turbo-ring-bg" cx="46" cy="46" r="${TURBO_RING_RADIUS}" />
          <circle
            class="tt-turbo-ring-fill"
            cx="46"
            cy="46"
            r="${TURBO_RING_RADIUS}"
            stroke-dasharray="${TURBO_RING_CIRCUMFERENCE.toFixed(2)}"
            stroke-dashoffset="${TURBO_RING_CIRCUMFERENCE.toFixed(2)}"
          />
        </svg>
        <span class="tt-turbo-bolt" aria-hidden="true">⚡</span>
      </button>
    </div>
  `;

  const screenEl = container.querySelector<HTMLDivElement>('.tt-play-screen')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.tt-canvas')!;
  const posBadgeEl = container.querySelector<HTMLDivElement>('.tt-pos-badge')!;
  const posMedalEl = container.querySelector<HTMLSpanElement>('.tt-pos-medal')!;
  const posNumEl = container.querySelector<HTMLSpanElement>('.tt-pos-num')!;
  const progressFillEl = container.querySelector<HTMLDivElement>('.tt-progress-fill')!;
  const playerMarkerEl = container.querySelector<HTMLSpanElement>('.tt-player-marker')!;
  const rivalMarkerEls = new Map<string, HTMLElement>();
  container.querySelectorAll<HTMLElement>('[data-rival-id]').forEach((el) => {
    if (el.dataset.rivalId) rivalMarkerEls.set(el.dataset.rivalId, el);
  });
  const coinWrapEl = container.querySelector<HTMLDivElement>('.tt-coin-wrap')!;
  const coinPillEl = container.querySelector<HTMLDivElement>('.tt-coin-pill')!;
  const coinValEl = container.querySelector<HTMLSpanElement>('.tt-coin-val')!;
  const alertLayerEl = container.querySelector<HTMLDivElement>('.tt-alert-layer')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn')!;
  const backBtn = container.querySelector<HTMLButtonElement>('.back-btn')!;
  const turboBtn = container.querySelector<HTMLButtonElement>('.tt-turbo-btn')!;
  const turboRingFill = container.querySelector<SVGCircleElement>('.tt-turbo-ring-fill')!;
  const countdownOverlayEl = container.querySelector<HTMLDivElement>('.tt-countdown-overlay')!;
  const lampRedEl = container.querySelector<HTMLSpanElement>('.tt-lamp-red')!;
  const lampYellowEl = container.querySelector<HTMLSpanElement>('.tt-lamp-yellow')!;
  const lampGreenEl = container.querySelector<HTMLSpanElement>('.tt-lamp-green')!;
  const countdownLabelEl = container.querySelector<HTMLDivElement>('.tt-countdown-label')!;
  const dragHintEl = container.querySelector<HTMLDivElement>('.tt-drag-hint');
  const proHintEl = container.querySelector<HTMLDivElement>('.tt-pro-hint');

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
  // Touch & Mouse Relative Drag + Turbo Button + Keyboard Controls
  // -------------------------------------------------------------------------
  const activePointers = new Map<number, number>();
  let steerPointerId: number | null = null;
  let accumSteerDelta = 0;
  let turboPressedQueued = false;
  const keys = new Set<string>();
  let dragHintDismissed = false;
  let proHintDismissed = false;

  const dismissDragHint = () => {
    if (dragHintDismissed) return;
    dragHintDismissed = true;
    dragHintEl?.classList.add('hidden');
  };

  const dismissProHint = () => {
    if (proHintDismissed) return;
    proHintDismissed = true;
    proHintEl?.classList.add('hidden');
  };

  const onCanvasPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    dismissDragHint();
    if (raceState.phase === 'racing') {
      dismissProHint();
    }
    activePointers.set(e.pointerId, e.clientX);
    if (steerPointerId === null) {
      steerPointerId = e.pointerId;
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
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

  const onTurboPointerDown = (e: PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    audioManager.unlock();
    turboPressedQueued = true;
    turboBtn.classList.add('pressed');
    window.setTimeout(() => {
      if (!disposed) turboBtn.classList.remove('pressed');
    }, 160);
  };
  turboBtn.addEventListener('pointerdown', onTurboPointerDown);

  const onKeyDown = (e: KeyboardEvent) => {
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'Space'].includes(
        e.code
      )
    ) {
      audioManager.unlock();
      dismissDragHint();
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
    steerPointerId = null;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  const onBackClick = () => {
    audioManager.unlock();
    audioManager.playTap();
    onBackToMap();
  };
  backBtn.addEventListener('click', onBackClick);

  const onMuteClick = () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  };
  muteBtn.addEventListener('click', onMuteClick);

  const unsubAudio = appStore.subscribe((next) => {
    muteBtn.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
  });

  // -------------------------------------------------------------------------
  // Timers & Lifecycle Bookkeeping
  // -------------------------------------------------------------------------
  let disposed = false;
  let rafId: number | null = null;
  let lastTime = performance.now();
  const timers: number[] = [];
  let unsubPodium: (() => void) | null = null;

  const schedule = (fn: () => void, ms: number): void => {
    const id = window.setTimeout(() => {
      if (!disposed) fn();
    }, ms);
    timers.push(id);
  };

  // -------------------------------------------------------------------------
  // Countdown Traffic Light UI Sync
  // -------------------------------------------------------------------------
  const showCountdownStep = (value: number) => {
    lampRedEl.classList.toggle('on', value === 3);
    lampYellowEl.classList.toggle('on', value === 2);
    lampGreenEl.classList.toggle('on', value <= 1);

    countdownLabelEl.classList.remove('is-red', 'is-yellow', 'is-green', 'is-go', 'pop');
    void countdownLabelEl.offsetWidth;

    if (value === 3) {
      countdownLabelEl.textContent = '3';
      countdownLabelEl.classList.add('is-red', 'pop');
    } else if (value === 2) {
      countdownLabelEl.textContent = '2';
      countdownLabelEl.classList.add('is-yellow', 'pop');
    } else if (value === 1) {
      countdownLabelEl.textContent = '1';
      countdownLabelEl.classList.add('is-green', 'pop');
    } else {
      countdownLabelEl.textContent = 'GO!';
      countdownLabelEl.classList.add('is-go', 'pop');
    }
  };

  // -------------------------------------------------------------------------
  // Podium Celebration Overlay (revealed ~0.9s after finish for slow-mo!)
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
    const podium = formatPodiumTitle(place);
    const ordinal = formatOrdinal(place);
    const hasNext = levelId < TOTAL_TURBO_LEVELS;
    const latestProg = appStore.getProfile(profileId).turbo;
    const canBuyCar = getAffordableTurboCar(latestProg.unlockedCarIds, latestProg.coinBank) !== null;

    const backdrop = document.createElement('div');
    backdrop.className = 'victory-backdrop tt-podium-backdrop';

    if (passed) {
      backdrop.innerHTML = `
        <div class="victory-card tt-podium-card ${podium.cls}" role="dialog" aria-modal="true" aria-label="Race Finish">
          <button class="icon-btn tt-podium-map-btn" type="button" aria-label="Back to Map">
            ${ICONS.home}
          </button>

          <div class="tt-podium-rank-badge ${podium.cls}">
            <span class="tt-podium-medal" aria-hidden="true">${podium.emoji}</span>
            <span class="tt-podium-ordinal">${podium.ordinal}</span>
          </div>

          ${isNewHighScore ? `<div class="new-best-badge">✨ NEW BEST!</div>` : ''}

          <div class="tt-podium-showcase">
            <div class="tt-podium-avatar">${renderAvatarSvg(profileId)}</div>
            <div class="tt-podium-car">
              ${renderTurboCarPreviewSvg(latestProg.selectedCarId, latestProg.selectedPaintId)}
            </div>
          </div>

          <div class="victory-stars tt-podium-stars">
            ${[1, 2, 3]
              .map(
                (n) =>
                  `<div class="victory-star">${
                    stars >= n ? ICONS.starFilled : ICONS.starEmpty
                  }</div>`
              )
              .join('')}
          </div>

          <div class="tt-podium-coins-row">
            <span class="tt-podium-coins-earned">+${coinsEarned} 🪙</span>
            <span class="tt-podium-bank-pill">🪙 <span class="tt-podium-bank-val">${latestProg.coinBank}</span></span>
          </div>

          <div class="victory-actions tt-podium-actions">
            <button
              class="big-circle-btn tt-podium-garage-btn ${canBuyCar ? 'has-affordable' : ''}"
              type="button"
              aria-label="Garage"
            >
              <span class="tt-podium-garage-emoji" aria-hidden="true">🚗</span>
              <span class="tt-afford-dot ${canBuyCar ? '' : 'hidden'}" aria-hidden="true"></span>
            </button>

            <button class="big-circle-btn replay tt-podium-replay-btn" type="button" aria-label="Play Again">
              ${ICONS.replay}
            </button>

            ${
              hasNext
                ? `<button class="big-circle-btn next tt-podium-next-btn" type="button" aria-label="Next Track">
                     ${ICONS.next}
                   </button>`
                : `<button class="big-circle-btn next tt-podium-done-map-btn" type="button" aria-label="Back to Map">
                     ${ICONS.home}
                   </button>`
            }
          </div>
        </div>
      `;

      // Staggered cheerful star chimes
      for (let i = 0; i < stars; i++) {
        schedule(() => audioManager.playStar(i), 220 + i * 180);
      }
    } else {
      const retryBadgeHtml = isBossStage
        ? `<div class="tt-podium-rank-badge tt-retry-badge is-boss-retry">
             <span class="tt-podium-medal tt-retry-boss-crown" aria-hidden="true">👑</span>
             <span class="tt-retry-boss-sep" aria-hidden="true">›</span>
             <span class="tt-podium-ordinal">${ordinal}</span>
           </div>`
        : `<div class="tt-podium-rank-badge tt-retry-badge">
             <span class="tt-podium-medal" aria-hidden="true">😅</span>
             <span class="tt-podium-ordinal">${ordinal}</span>
           </div>`;

      backdrop.innerHTML = `
        <div class="victory-card tt-podium-card tt-retry-card" role="dialog" aria-modal="true" aria-label="Try Again">
          ${retryBadgeHtml}

          <div class="tt-podium-showcase">
            <div class="tt-podium-avatar">${renderAvatarSvg(profileId)}</div>
            <div class="tt-podium-car">
              ${renderTurboCarPreviewSvg(latestProg.selectedCarId, latestProg.selectedPaintId)}
            </div>
          </div>

          <div class="victory-stars tt-podium-stars">
            ${[1, 2, 3].map(() => `<div class="victory-star">${ICONS.starEmpty}</div>`).join('')}
          </div>

          <div class="tt-podium-coins-row">
            <span class="tt-podium-coins-earned">+${coinsEarned} 🪙</span>
            <span class="tt-podium-bank-pill">🪙 <span class="tt-podium-bank-val">${latestProg.coinBank}</span></span>
          </div>

          <div class="victory-actions tt-podium-actions">
            <button class="big-circle-btn map tt-podium-back-btn" type="button" aria-label="Back to Map">
              ${ICONS.home}
            </button>

            <button class="big-circle-btn next tt-podium-replay-btn tt-retry-replay-cta" type="button" aria-label="Play Again">
              ${ICONS.replay}
            </button>

            <button
              class="big-circle-btn tt-podium-garage-btn ${canBuyCar ? 'has-affordable' : ''}"
              type="button"
              aria-label="Garage"
            >
              <span class="tt-podium-garage-emoji" aria-hidden="true">🚗</span>
              <span class="tt-afford-dot ${canBuyCar ? '' : 'hidden'}" aria-hidden="true"></span>
            </button>
          </div>
        </div>
      `;
    }

    backdrop.querySelector('.tt-podium-map-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });

    backdrop.querySelector('.tt-podium-back-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });

    backdrop.querySelector('.tt-podium-done-map-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });

    backdrop.querySelector('.tt-podium-garage-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenGarage();
    });

    backdrop.querySelector('.tt-podium-replay-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });

    backdrop.querySelector('.tt-podium-next-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onNextLevel(levelId + 1);
    });

    // Live-update garage badge, coin bank, and car preview if user shops from Podium
    const syncPodiumFromStore = () => {
      const updated = appStore.getProfile(profileId).turbo;
      const affordable = getAffordableTurboCar(updated.unlockedCarIds, updated.coinBank) !== null;
      const bankEl = backdrop.querySelector<HTMLSpanElement>('.tt-podium-bank-val');
      const carEl = backdrop.querySelector<HTMLDivElement>('.tt-podium-car');
      const gBtn = backdrop.querySelector<HTMLButtonElement>('.tt-podium-garage-btn');
      const dotEl = backdrop.querySelector<HTMLSpanElement>('.tt-podium-garage-btn .tt-afford-dot');

      if (bankEl) bankEl.textContent = String(updated.coinBank);
      if (carEl) {
        carEl.innerHTML = renderTurboCarPreviewSvg(updated.selectedCarId, updated.selectedPaintId);
      }
      gBtn?.classList.toggle('has-affordable', affordable);
      dotEl?.classList.toggle('hidden', !affordable);
    };
    unsubPodium?.();
    unsubPodium = appStore.subscribe(syncPodiumFromStore);

    screenEl.appendChild(backdrop);
  };

  // -------------------------------------------------------------------------
  // Audio & UI Event Dispatch
  // -------------------------------------------------------------------------
  let lastDriftSfxMs = 0;
  let lastCoinSfxMs = 0;
  let coinCombo = 0;

  const triggerPositionBounce = () => {
    posBadgeEl.classList.remove('overtake-pop');
    void posBadgeEl.offsetWidth;
    posBadgeEl.classList.add('overtake-pop');
  };

  const triggerCoinBounce = () => {
    coinPillEl.classList.remove('coin-pop', 'coin-drop');
    void coinPillEl.offsetWidth;
    coinPillEl.classList.add('coin-pop');
  };

  const showAlertBadge = (icon: string, variant: 'rescue' | 'shield') => {
    const existing = alertLayerEl.querySelector(`.tt-alert-${variant}`);
    existing?.remove();
    const badge = document.createElement('div');
    badge.className = `tt-alert-pop tt-alert-${variant}`;
    badge.textContent = icon;
    alertLayerEl.appendChild(badge);
    schedule(() => badge.remove(), 1200);
  };

  const showCoinDropPop = (lost: number) => {
    if (lost <= 0) return;
    coinPillEl.classList.remove('coin-pop', 'coin-drop');
    void coinPillEl.offsetWidth;
    coinPillEl.classList.add('coin-drop');
    const pop = document.createElement('span');
    pop.className = 'tt-alert-pop tt-coin-drop-pop';
    pop.setAttribute('aria-hidden', 'true');
    pop.textContent = `-${lost} 🪙`;
    coinWrapEl.appendChild(pop);
    schedule(() => pop.remove(), 1000);
  };

  const pulseRivalTurboMarker = (racerId: string) => {
    const marker = rivalMarkerEls.get(racerId);
    if (!marker) return;
    marker.classList.remove('ai-surging');
    void marker.offsetWidth;
    marker.classList.add('ai-surging');
    schedule(() => marker.classList.remove('ai-surging'), 750);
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
            countdownOverlayEl.classList.add('hidden');
            if (raceState.difficulty === 'pro' && !proHintDismissed) {
              proHintEl?.classList.remove('hidden');
              schedule(() => dismissProHint(), 3400);
            } else if (levelId === 1 && !dragHintDismissed) {
              dragHintEl?.classList.remove('hidden');
              schedule(() => dismissDragHint(), 4200);
            }
          }, 720);
          break;

        case 'coin':
          if (nowMs - lastCoinSfxMs < 750) {
            coinCombo = Math.min(8, coinCombo + 1);
          } else {
            coinCombo = 0;
          }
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
          if (ev.racerId === 'player') {
            audioManager.playTrampoline();
          }
          break;

        case 'land':
          if (ev.racerId === 'player' && ev.impact > 6) {
            audioManager.playBounce();
          }
          break;

        case 'prop_hit':
          if (ev.racerId === 'player') {
            audioManager.playBumperBoing();
          }
          break;

        case 'wall_bounce':
          if (ev.racerId === 'player') {
            audioManager.playBump();
          }
          break;

        case 'bump':
          if (ev.racerId === 'player' || ev.otherId === 'player') {
            audioManager.playBumperBoing();
          }
          break;

        case 'goo':
          if (ev.racerId === 'player') {
            audioManager.playGooSplash();
          }
          break;

        case 'hazard_hit':
          if (ev.racerId === 'player') {
            if (ev.kind === 'smash_hammer') {
              audioManager.playHammerSlam();
            } else if (ev.kind === 'roadblock') {
              audioManager.playBump();
            } else {
              audioManager.playBumperBoing();
              audioManager.playBump();
            }
          }
          break;

        case 'cloud_rescue':
          if (ev.racerId === 'player') {
            audioManager.playRescueMagic();
            showAlertBadge('☁️', 'rescue');
          }
          break;

        case 'shield_break':
          if (ev.racerId === 'player') {
            audioManager.playHammerSlam();
            audioManager.playBumperBoing();
            showAlertBadge('🛡️', 'shield');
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
            dismissDragHint();
            dismissProHint();
            turboBtn.classList.add('hidden');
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

    // Position badge
    if (p.place !== prevPlace) {
      prevPlace = p.place;
      const badge = formatPlaceBadge(p.place);
      posBadgeEl.classList.remove('pos-1', 'pos-2', 'pos-3', 'pos-4');
      posBadgeEl.classList.add(badge.cls);
      posMedalEl.textContent = badge.icon;
      posNumEl.textContent = badge.label;
      posBadgeEl.setAttribute('aria-label', `Position ${p.place}`);
    }

    // Track progress bar & racer markers
    const playerPct = Math.round(p.progress * 1000) / 10;
    progressFillEl.style.width = `${playerPct}%`;
    playerMarkerEl.style.left = `${playerPct}%`;

    for (const r of raceState.rivals) {
      const marker = rivalMarkerEls.get(r.id);
      if (marker) {
        const rPct = Math.round(r.progress * 1000) / 10;
        marker.style.left = `${rPct}%`;
      }
    }

    // Coin counter
    if (raceState.coinsCollected !== prevCoins) {
      prevCoins = raceState.coinsCollected;
      coinValEl.textContent = String(raceState.coinsCollected);
    }

    // Turbo button charge ring & states
    const isActive = p.turboTimer > 0;
    const isReady = raceState.turboReady && !isActive;
    const ratio = isActive
      ? Math.max(0, Math.min(1, p.turboTimer / TURBO_DURATION))
      : Math.max(0, Math.min(1, raceState.turboCharge / 100));
    const offset = TURBO_RING_CIRCUMFERENCE * (1 - ratio);
    turboRingFill.style.strokeDashoffset = offset.toFixed(2);
    turboBtn.classList.toggle('ready', isReady);
    turboBtn.classList.toggle('active', isActive);
  };

  // -------------------------------------------------------------------------
  // Main 60fps Loop
  // -------------------------------------------------------------------------
  const consumeInput = (): TurboInput => {
    let steerAxis = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) steerAxis -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) steerAxis += 1;

    const input: TurboInput = {
      steerDelta: accumSteerDelta,
      steerAxis,
      throttleHeld: activePointers.size > 0 || keys.has('ArrowUp') || keys.has('KeyW'),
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
    if (events.length > 0) {
      handleRaceEvents(events);
    }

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
    for (const id of timers) {
      window.clearTimeout(id);
    }
    timers.length = 0;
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
    turboBtn.removeEventListener('pointerdown', onTurboPointerDown);
    backBtn.removeEventListener('click', onBackClick);
    muteBtn.removeEventListener('click', onMuteClick);
    unsubAudio();
    unsubPodium?.();
    renderer.dispose();
  };
}
