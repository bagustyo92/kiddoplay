import { audioManager } from '../../core/audio';
import { appStore, ROLL_CAPSULE_COST } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { BouncyRollEngine, calculateRollStars } from './engine';
import { getRollWorldTheme, TOTAL_ROLL_LEVELS } from './levels';
import { BouncyRollRenderer } from './renderer';
import type { FailReason, RollEngineEvent, RollInput } from './types';

export interface RollPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: () => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
  onOpenCapsuleModal: () => void;
}

export function mountRollPlayView({
  container,
  profileId,
  levelId,
  onBackToMap,
  onNextLevel,
  onReplay,
  onOpenCapsuleModal,
}: RollPlayViewOptions): () => void {
  const engine = new BouncyRollEngine(levelId);
  const worldTheme = getRollWorldTheme(engine.state.level.worldId);
  const initialAudio = appStore.getState().audio;
  const initialRollProg = appStore.getProfile(profileId).roll;

  container.innerHTML = `
    <div class="play-screen roll-play-screen" style="background: ${worldTheme.skyTop};">
      <canvas class="play-canvas"></canvas>

      <div class="play-hud roll-hud">
        <div class="hud-left">
          <button class="icon-btn back-btn" type="button" aria-label="Back to Map">
            ${ICONS.back}
          </button>
          <button class="icon-btn quick-replay-btn" type="button" aria-label="Restart Track">
            ${ICONS.replay}
          </button>
        </div>

        <div class="roll-progress-pill">
          <div class="roll-progress-top">
            <div class="roll-coin-counter">
              <span class="inline-star">${ICONS.coin}</span>
              <span class="roll-coin-val">0</span>
            </div>
            <div class="roll-live-stars">
              <span class="live-star ls-1">${ICONS.starFilled}</span>
              <span class="live-star ls-2">${ICONS.starEmpty}</span>
              <span class="live-star ls-3">${ICONS.starEmpty}</span>
            </div>
          </div>
          <div class="roll-course-bar">
            <div class="roll-course-track">
              <div class="roll-course-fill"></div>
            </div>
            <span class="roll-course-flag">${ICONS.flag}</span>
          </div>
        </div>

        <div class="hud-right">
          <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
            ${initialAudio.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
        </div>
      </div>

      ${
        levelId === 1
          ? `<div class="swipe-hint-overlay" aria-hidden="true">
              <div class="swipe-hint-track">
                <div class="swipe-hint-hand">👆</div>
              </div>
            </div>`
          : ''
      }
    </div>
  `;

  const screenEl = container.querySelector<HTMLDivElement>('.roll-play-screen')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.play-canvas')!;
  const coinValEl = container.querySelector<HTMLSpanElement>('.roll-coin-val')!;
  const courseFillEl = container.querySelector<HTMLDivElement>('.roll-course-fill')!;
  const ls2El = container.querySelector<HTMLSpanElement>('.ls-2')!;
  const ls3El = container.querySelector<HTMLSpanElement>('.ls-3')!;
  const swipeHintEl = container.querySelector<HTMLDivElement>('.swipe-hint-overlay');
  const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn')!;

  const renderer = new BouncyRollRenderer(canvas, engine.state, initialRollProg.selectedSkinId);

  const handleResize = () => {
    const rect = screenEl.getBoundingClientRect();
    renderer.resize(rect.width, rect.height);
  };
  handleResize();

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(screenEl);
  }
  window.addEventListener('resize', handleResize);

  // -------------------------------------------------------------------------
  // 1-Finger Drag/Swipe Anywhere (Hold Down = Full Stop!) + Keyboard Fallback
  // -------------------------------------------------------------------------
  let activePointerId: number | null = null;
  let anchorX = 0;
  let anchorY = 0;
  let touchSteerX = 0;
  let touchSpeedInput = 0;
  const keys = new Set<string>();
  let overlayOpen: 'none' | 'fail' | 'victory' = 'none';

  const dismissHint = () => {
    if (swipeHintEl) {
      swipeHintEl.classList.add('hidden');
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    if (activePointerId !== null) return;
    audioManager.unlock();
    dismissHint();
    activePointerId = e.pointerId;
    anchorX = e.clientX;
    anchorY = e.clientY;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event capture errors
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    const dx = e.clientX - anchorX;
    const dy = e.clientY - anchorY;
    const steerScale = Math.max(70, Math.min(130, screenEl.clientWidth * 0.22));
    touchSteerX = Math.max(-1, Math.min(1, dx / steerScale));

    if (Math.abs(dx) > steerScale * 1.15) {
      anchorX = e.clientX - Math.sign(dx) * steerScale * 1.15;
    }

    // Swipe UP = Turbo Boost, Hold/Swipe DOWN = Brake cleanly to Full Stop!
    // Re-anchor vertically beyond max span so braking immediately after boosting feels effortless!
    const deadzoneY = 24;
    const speedScale = 86;
    const maxSpanY = deadzoneY + speedScale;
    if (Math.abs(dy) > maxSpanY) {
      anchorY = e.clientY - Math.sign(dy) * maxSpanY;
    }
    if (dy < -deadzoneY) {
      touchSpeedInput = Math.min(1, (-dy - deadzoneY) / speedScale);
    } else if (dy > deadzoneY) {
      touchSpeedInput = -Math.min(1, (dy - deadzoneY) / speedScale);
    } else {
      touchSpeedInput = 0;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
    touchSteerX = 0;
    touchSpeedInput = 0;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  const onKeyDown = (e: KeyboardEvent) => {
    if (overlayOpen === 'fail' && (e.code === 'Space' || e.code === 'Enter')) {
      audioManager.playTap();
      onReplay();
      return;
    }
    if (
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(
        e.code
      )
    ) {
      audioManager.unlock();
      dismissHint();
      keys.add(e.code);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  container.querySelector('.back-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToMap();
  });

  container.querySelector('.quick-replay-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    onReplay();
  });

  muteBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  const unsubAudio = appStore.subscribe((next) => {
    muteBtn.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
  });

  let unsubVictory: (() => void) | null = null;

  // -------------------------------------------------------------------------
  // Main 60fps Game Loop
  // -------------------------------------------------------------------------
  let rafId: number | null = null;
  let lastTime = performance.now();
  let disposed = false;
  let prevCoins = -1;
  let earnedStar2 = false;
  let earnedStar3 = false;

  const handleEngineEvents = (events: readonly RollEngineEvent[]) => {
    renderer.triggerEvents(events);
    for (const ev of events) {
      switch (ev.type) {
        case 'coin':
          if (ev.isGiantStar) {
            audioManager.playGiantStar();
          } else if (ev.kind === 'gem') {
            audioManager.playGemCoin(ev.combo);
          } else {
            audioManager.playCoin(ev.combo);
          }
          break;
        case 'boost':
          audioManager.playBoostPad();
          break;
        case 'trampoline':
          audioManager.playTrampoline();
          break;
        case 'bumper':
          audioManager.playBumperBoing();
          break;
        case 'block_hit':
          audioManager.playBlockScatter();
          break;
        case 'bonus_gate':
          audioManager.playCheckpoint();
          break;
        case 'tile_crack':
          audioManager.playTileCrack();
          break;
        case 'hammer_slam':
          audioManager.playHammerSlam();
          break;
        case 'pin_knock':
          if (ev.isKingPin) {
            audioManager.playKingPinStrike();
          } else {
            audioManager.playPinKnock(ev.count);
          }
          break;
        case 'fail_hit':
          if (ev.reason === 'spike') {
            audioManager.playFailPop();
          } else {
            audioManager.playFailSquish();
          }
          break;
        case 'fail':
          if (overlayOpen === 'none') {
            overlayOpen = 'fail';
            showTryAgainOverlay(ev.reason);
          }
          break;
        case 'finish':
          if (overlayOpen === 'none') {
            overlayOpen = 'victory';
            showVictoryOverlay(
              ev.starsEarned,
              ev.coinsCollected,
              ev.pinsKnocked,
              ev.totalPins,
              ev.kingPinKnocked,
              ev.isStrike
            );
          }
          break;
      }
    }
  };

  const showTryAgainOverlay = (reason: FailReason) => {
    const pct = Math.round(engine.state.progressRatio * 100);
    const emoji = reason === 'squish' ? '🔨 💫' : reason === 'spike' ? '💥 ✨' : '☁️ 💨';

    const backdrop = document.createElement('div');
    backdrop.className = 'victory-backdrop';
    backdrop.innerHTML = `
      <div class="victory-card fail-card" role="dialog" aria-modal="true" aria-label="Try Again">
        <div class="fail-emoji">${emoji}</div>
        <div class="fail-progress-pill">🏁 ${pct}%</div>
        <div class="victory-actions">
          <button class="big-circle-btn map" type="button" aria-label="Back to Map">
            ${ICONS.home}
          </button>
          <button class="big-circle-btn next retry-hero-btn" type="button" aria-label="Try Again">
            ${ICONS.replay}
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('.big-circle-btn.map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    backdrop.querySelector('.retry-hero-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });

    screenEl.appendChild(backdrop);
  };

  const showVictoryOverlay = (
    starsEarned: number,
    coinsCollected: number,
    pinsKnocked: number,
    totalPins: number,
    kingPinKnocked: boolean,
    isStrike: boolean
  ) => {
    const result = appStore.recordRollRun(
      profileId,
      levelId,
      coinsCollected,
      starsEarned,
      TOTAL_ROLL_LEVELS
    );
    const updatedProg = appStore.getProfile(profileId).roll;
    const bankPct = Math.min(100, Math.round((updatedProg.coinBank / ROLL_CAPSULE_COST) * 100));
    const hasNext = levelId < TOTAL_ROLL_LEVELS;

    if (isStrike || kingPinKnocked) {
      audioManager.playKingPinStrike();
    } else {
      audioManager.playVictory();
    }
    for (let i = 0; i < starsEarned; i++) {
      window.setTimeout(() => {
        if (!disposed) audioManager.playStar(i);
      }, 240 + i * 180);
    }

    const badges: string[] = [];
    if (isStrike) badges.push(`<span class="strike-badge">🎳 STRIKE!</span>`);
    if (kingPinKnocked) badges.push(`<span class="strike-badge king">👑 KING PIN!</span>`);
    if (result.isNewHighScore) badges.push(`<span class="new-best-badge">✨ NEW BEST!</span>`);

    const backdrop = document.createElement('div');
    backdrop.className = 'victory-backdrop';
    backdrop.innerHTML = `
      <div class="victory-card roll-victory-card" role="dialog" aria-modal="true" aria-label="Track Complete">
        <div class="victory-trophy">${ICONS.trophy}</div>
        ${badges.length > 0 ? `<div class="strike-badges-row">${badges.join('')}</div>` : ''}
        <div class="victory-stars">
          ${[1, 2, 3]
            .map(
              (n) =>
                `<div class="victory-star">${
                  starsEarned >= n ? ICONS.starFilled : ICONS.starEmpty
                }</div>`
            )
            .join('')}
        </div>

        <div class="summary-stats">
          <div class="stat-box best">
            <span class="stat-val">🪙 ${coinsCollected}</span>
            <span class="stat-lbl">COINS</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">⭐ ${engine.state.giantStarsCollected}/3</span>
            <span class="stat-lbl">STARS</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">🎳 ${pinsKnocked}/${totalPins}</span>
            <span class="stat-lbl">PINS</span>
          </div>
        </div>

        <button
          class="victory-capsule-bar ${result.capsuleReady ? 'ready' : ''}"
          type="button"
          aria-label="Surprise Capsule Progress"
        >
          <span class="capsule-pill-icon">${ICONS.capsule}</span>
          <div class="capsule-pill-meter">
            <div class="capsule-pill-track">
              <div class="capsule-pill-fill" style="width:${bankPct}%"></div>
            </div>
            <span class="capsule-pill-count">${updatedProg.coinBank} / ${ROLL_CAPSULE_COST}${
              result.capsuleReady ? ' 🎁' : ''
            }</span>
          </div>
        </button>

        <div class="victory-actions">
          <button class="big-circle-btn map" type="button" aria-label="Back to Map">
            ${ICONS.home}
          </button>
          <button class="big-circle-btn replay" type="button" aria-label="Play Again">
            ${ICONS.replay}
          </button>
          ${
            hasNext
              ? `<button class="big-circle-btn next" type="button" aria-label="Next Track">
                  ${ICONS.next}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    backdrop.querySelector('.victory-capsule-bar')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenCapsuleModal();
    });

    const syncVictoryCapsule = () => {
      const bar = backdrop.querySelector<HTMLButtonElement>('.victory-capsule-bar');
      const fill = backdrop.querySelector<HTMLDivElement>('.victory-capsule-bar .capsule-pill-fill');
      const count = backdrop.querySelector<HTMLSpanElement>('.victory-capsule-bar .capsule-pill-count');
      if (!bar || !fill || !count) return;
      const latest = appStore.getProfile(profileId).roll;
      const ready = latest.coinBank >= ROLL_CAPSULE_COST;
      const pct = Math.min(100, Math.round((latest.coinBank / ROLL_CAPSULE_COST) * 100));
      bar.classList.toggle('ready', ready);
      fill.style.width = `${pct}%`;
      count.textContent = `${latest.coinBank} / ${ROLL_CAPSULE_COST}${ready ? ' 🎁' : ''}`;
    };
    unsubVictory?.();
    unsubVictory = appStore.subscribe(syncVictoryCapsule);

    backdrop.querySelector('.big-circle-btn.map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    backdrop.querySelector('.big-circle-btn.replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
    backdrop.querySelector('.big-circle-btn.next')?.addEventListener('click', () => {
      audioManager.playTap();
      onNextLevel(levelId + 1);
    });

    screenEl.appendChild(backdrop);
  };

  const computeInput = (): RollInput => {
    let keySteer = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) keySteer -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) keySteer += 1;

    let keySpeed = 0;
    if (keys.has('ArrowUp') || keys.has('KeyW') || keys.has('Space')) keySpeed += 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) keySpeed -= 1;

    return {
      steerX: Math.max(-1, Math.min(1, keySteer !== 0 ? keySteer : touchSteerX)),
      speedInput: Math.max(-1, Math.min(1, keySpeed !== 0 ? keySpeed : touchSpeedInput)),
    };
  };

  const updateHud = () => {
    const s = engine.state;
    courseFillEl.style.width = `${Math.round(s.progressRatio * 100)}%`;

    if (s.collectedCoins !== prevCoins) {
      prevCoins = s.collectedCoins;
      coinValEl.textContent = String(s.collectedCoins);

      const projectedStars = calculateRollStars(s.collectedCoins, s.totalPossibleCoins);
      if (!earnedStar2 && projectedStars >= 2) {
        earnedStar2 = true;
        ls2El.innerHTML = ICONS.starFilled;
        ls2El.classList.add('earned');
      }
      if (!earnedStar3 && projectedStars >= 3) {
        earnedStar3 = true;
        ls3El.innerHTML = ICONS.starFilled;
        ls3El.classList.add('earned');
      }
    }
  };

  const tick = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = engine.step(dt, computeInput());
    if (events.length > 0) {
      handleEngineEvents(events);
    }

    renderer.render(engine.state, dt);
    updateHud();

    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    resizeObserver?.disconnect();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    unsubAudio();
    unsubVictory?.();
    renderer.dispose();
  };
}
