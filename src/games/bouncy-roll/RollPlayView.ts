import { audioManager } from '../../core/audio';
import { appStore, ROLL_CAPSULE_COST } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { BouncyRollEngine, calculateRollStars } from './engine';
import { CONTROL_ICONS, OBJECT_ICONS, SWIPE_HINT_SVG } from './icons';
import { TOTAL_ROLL_LEVELS } from './levels';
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

const STARS = [1, 2, 3] as const;

const starRow = (earned: number): string =>
  STARS.map(
    (n) => `<span class="br-star">${earned >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
  ).join('');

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
  const initialAudio = appStore.getState().audio;
  const initialRollProg = appStore.getProfile(profileId).roll;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  container.innerHTML = `
    <div class="br-root br-play">
      <div class="br-field">
        <canvas class="br-canvas" role="img" aria-label="Bouncy Roll track"></canvas>
      </div>

      <div class="br-hud">
        <div class="br-hud-left">
          <button class="br-btn" type="button" data-act="map" aria-label="Back to map">
            ${CONTROL_ICONS.map}
          </button>
          <button class="br-btn" type="button" data-act="replay" aria-label="Restart track">
            ${CONTROL_ICONS.replay}
          </button>
        </div>

        <div class="br-plate">
          <div class="br-plate-top">
            <div class="br-coin-readout" role="img" aria-label="0 coins">
              <span class="br-mini-coin">${OBJECT_ICONS.coin}</span>
              <span class="br-coin-val">0</span>
            </div>
            <div class="br-live-stars" role="img" aria-label="1 of 3 stars">
              <span class="br-star is-earned" data-ls="1">${OBJECT_ICONS.star}</span>
              <span class="br-star" data-ls="2">${OBJECT_ICONS.starHollow}</span>
              <span class="br-star" data-ls="3">${OBJECT_ICONS.starHollow}</span>
            </div>
          </div>
          <div
            class="br-rail"
            role="progressbar"
            aria-label="Course progress"
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow="0"
          >
            <div class="br-rail-track">
              <div class="br-rail-fill"></div>
              <span class="br-rail-peg" style="left:25%" aria-hidden="true"></span>
              <span class="br-rail-peg" style="left:50%" aria-hidden="true"></span>
              <span class="br-rail-peg" style="left:75%" aria-hidden="true"></span>
            </div>
            <span class="br-rail-flag">${OBJECT_ICONS.flag}</span>
          </div>
        </div>

        <div class="br-hud-right">
          <button class="br-btn" type="button" data-act="sound" aria-label="Sound"></button>
        </div>
      </div>

      ${
        levelId === 1
          ? `<div class="br-swipe-hint" aria-hidden="true">${SWIPE_HINT_SVG}</div>`
          : ''
      }
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const screenEl = find<HTMLElement>('.br-play');
  const hudEl = find<HTMLElement>('.br-hud');
  const canvas = find<HTMLCanvasElement>('.br-canvas');
  const coinReadoutEl = find<HTMLElement>('.br-coin-readout');
  const coinValEl = find<HTMLElement>('.br-coin-val');
  const liveStarsEl = find<HTMLElement>('.br-live-stars');
  const ls2El = find<HTMLElement>('[data-ls="2"]');
  const ls3El = find<HTMLElement>('[data-ls="3"]');
  const railEl = find<HTMLElement>('.br-rail');
  const railFillEl = find<HTMLElement>('.br-rail-fill');
  const swipeHintEl = container.querySelector<HTMLElement>('.br-swipe-hint');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');

  const renderer = new BouncyRollRenderer(
    canvas,
    engine.state,
    initialRollProg.selectedSkinId,
    getTheme() === 'dark'
  );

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

  const unsubscribeTheme = subscribeTheme((mode) => {
    renderer.setDarkMode(mode === 'dark');
  });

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
  let releaseDialog: (() => void) | null = null;
  let unsubVictory: (() => void) | null = null;

  const dismissHint = () => {
    swipeHintEl?.classList.add('is-hidden');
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
    if (overlayOpen !== 'none') return;
    if (e.target instanceof HTMLButtonElement && e.code === 'Space') return;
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

  const dropPointerFocus = (e: MouseEvent) => {
    if (e.detail > 0) (e.currentTarget as HTMLElement).blur();
  };

  find('[data-act="map"]').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onBackToMap();
  });

  find('[data-act="replay"]').addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onReplay();
  });

  const showSound = (muted: boolean) => {
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  showSound(initialAudio.muted);

  soundBtn.addEventListener('click', (e) => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    showSound(muted);
    dropPointerFocus(e);
  });

  const unsubStore = appStore.subscribe((next) => {
    showSound(next.audio.muted);
  });

  // -------------------------------------------------------------------------
  // Main 60fps Game Loop
  // -------------------------------------------------------------------------
  let rafId: number | null = null;
  let lastTime = performance.now();
  let disposed = false;
  let prevCoins = -1;
  let prevPct = -1;
  let earnedStar2 = false;
  let earnedStar3 = false;

  const handleEngineEvents = (events: readonly RollEngineEvent[]) => {
    renderer.triggerEvents(events);
    for (const ev of events) {
      switch (ev.type) {
        case 'coin':
          if (ev.isGiantStar) audioManager.playGiantStar();
          else if (ev.kind === 'gem') audioManager.playGemCoin(ev.combo);
          else audioManager.playCoin(ev.combo);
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
          if (ev.isKingPin) audioManager.playKingPinStrike();
          else audioManager.playPinKnock(ev.count);
          break;
        case 'fail_hit':
          if (ev.reason === 'spike') audioManager.playFailPop();
          else audioManager.playFailSquish();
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
    dismissHint();
    hudEl.inert = true;

    const pct = Math.round(engine.state.progressRatio * 100);
    const art =
      reason === 'squish'
        ? OBJECT_ICONS.hammer
        : reason === 'spike'
          ? OBJECT_ICONS.spike
          : OBJECT_ICONS.cloud;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop br-root br-scrim';
    backdrop.innerHTML = `
      <div class="br-dialog br-result br-fail" role="dialog" aria-modal="true" tabindex="-1"
        aria-label="Try again, ${pct} percent reached">
        <div class="br-fail-art" aria-hidden="true">${art}</div>
        <div class="br-fail-progress" role="img" aria-label="${pct} percent along track">
          <span class="br-fail-flag">${OBJECT_ICONS.flag}</span>
          <div class="br-rail-track br-fail-track">
            <div class="br-rail-fill" style="width:${pct}%"></div>
          </div>
          <span class="br-fail-pct">${pct}%</span>
        </div>
        <div class="br-result-actions">
          <button class="br-btn br-btn-big" type="button" data-go="map" aria-label="Back to map">
            ${CONTROL_ICONS.map}
          </button>
          <button class="br-btn br-btn-big br-btn-main" type="button" data-go="replay" aria-label="Try again">
            ${CONTROL_ICONS.replay}
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('[data-go="map"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    backdrop.querySelector('[data-go="replay"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });

    screenEl.appendChild(backdrop);
    releaseDialog = holdFocus(backdrop.querySelector<HTMLElement>('.br-dialog')!, () => {
      audioManager.playTap();
      onBackToMap();
    });
  };

  const showVictoryOverlay = (
    starsEarned: number,
    coinsCollected: number,
    pinsKnocked: number,
    totalPins: number,
    kingPinKnocked: boolean,
    isStrike: boolean
  ) => {
    dismissHint();
    hudEl.inert = true;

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

    if (isStrike || kingPinKnocked) audioManager.playKingPinStrike();
    else audioManager.playVictory();

    for (let i = 0; i < starsEarned; i++) {
      window.setTimeout(() => {
        if (!disposed) audioManager.playStar(i);
      }, 240 + i * 180);
    }

    const badges: string[] = [];
    if (isStrike) {
      badges.push(
        `<span class="br-award is-strike"><span class="br-award-icon">${OBJECT_ICONS.pin}</span>Strike</span>`
      );
    }
    if (kingPinKnocked) {
      badges.push(
        `<span class="br-award is-king"><span class="br-award-icon">${OBJECT_ICONS.kingPin}</span>King Pin</span>`
      );
    }
    if (result.isNewHighScore) {
      badges.push(
        `<span class="br-award is-best"><span class="br-award-icon">${OBJECT_ICONS.crown}</span>New Best</span>`
      );
    }

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop br-root br-scrim';
    backdrop.innerHTML = `
      <div class="br-dialog br-result br-victory" role="dialog" aria-modal="true" tabindex="-1"
        aria-label="Track complete, ${starsEarned} of 3 stars, ${coinsCollected} coins">
        <div class="br-victory-trophy" aria-hidden="true">${OBJECT_ICONS.trophy}</div>
        ${badges.length > 0 ? `<div class="br-awards">${badges.join('')}</div>` : ''}
        <div class="br-result-stars" aria-hidden="true">${starRow(starsEarned)}</div>

        <div class="br-result-facts">
          <span class="br-fact" role="img" aria-label="${coinsCollected} coins">
            <span class="br-fact-icon">${OBJECT_ICONS.coin}</span>${coinsCollected}
          </span>
          <span class="br-fact" role="img" aria-label="${engine.state.giantStarsCollected} of 3 big stars">
            <span class="br-fact-icon">${OBJECT_ICONS.star}</span>${engine.state.giantStarsCollected}/3
          </span>
          <span class="br-fact" role="img" aria-label="${pinsKnocked} of ${totalPins} pins">
            <span class="br-fact-icon">${OBJECT_ICONS.pin}</span>${pinsKnocked}/${totalPins}
          </span>
        </div>

        <button
          class="br-capsule-bar${result.capsuleReady ? ' is-ready' : ''}"
          type="button"
          aria-label="${result.capsuleReady ? 'Open marble capsule, ready' : `Marble capsule, ${updatedProg.coinBank} of ${ROLL_CAPSULE_COST} coins`}"
        >
          <span class="br-capsule-bar-icon">${OBJECT_ICONS.capsule}</span>
          <span class="br-capsule-bar-meter">
            <span class="br-rail-track br-capsule-bar-track">
              <span class="br-rail-fill" style="width:${bankPct}%"></span>
            </span>
            <span class="br-capsule-bar-count">
              <span class="br-mini-coin">${OBJECT_ICONS.coin}</span>
              <span class="br-capsule-bar-num">${updatedProg.coinBank} / ${ROLL_CAPSULE_COST}</span>
            </span>
          </span>
        </button>

        <div class="br-result-actions">
          <button class="br-btn br-btn-big" type="button" data-go="map" aria-label="Back to map">
            ${CONTROL_ICONS.map}
          </button>
          <button class="br-btn br-btn-big${hasNext ? '' : ' br-btn-main'}" type="button" data-go="replay" aria-label="Play again">
            ${CONTROL_ICONS.replay}
          </button>
          ${
            hasNext
              ? `<button class="br-btn br-btn-big br-btn-main" type="button" data-go="next" aria-label="Next track">
                  ${CONTROL_ICONS.play}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    backdrop.querySelector('.br-capsule-bar')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenCapsuleModal();
    });

    const syncVictoryCapsule = () => {
      const bar = backdrop.querySelector<HTMLButtonElement>('.br-capsule-bar');
      const fill = backdrop.querySelector<HTMLElement>('.br-capsule-bar .br-rail-fill');
      const num = backdrop.querySelector<HTMLElement>('.br-capsule-bar-num');
      if (!bar || !fill || !num) return;
      const latest = appStore.getProfile(profileId).roll;
      const ready = latest.coinBank >= ROLL_CAPSULE_COST;
      const pct = Math.min(100, Math.round((latest.coinBank / ROLL_CAPSULE_COST) * 100));
      bar.classList.toggle('is-ready', ready);
      bar.setAttribute(
        'aria-label',
        ready ? 'Open marble capsule, ready' : `Marble capsule, ${latest.coinBank} of ${ROLL_CAPSULE_COST} coins`
      );
      fill.style.width = `${pct}%`;
      num.textContent = `${latest.coinBank} / ${ROLL_CAPSULE_COST}`;
    };
    unsubVictory?.();
    unsubVictory = appStore.subscribe(syncVictoryCapsule);

    backdrop.querySelector('[data-go="map"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    backdrop.querySelector('[data-go="replay"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
    backdrop.querySelector('[data-go="next"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onNextLevel(levelId + 1);
    });

    screenEl.appendChild(backdrop);
    releaseDialog = holdFocus(backdrop.querySelector<HTMLElement>('.br-dialog')!, () => {
      audioManager.playTap();
      onBackToMap();
    });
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
    const pct = Math.round(s.progressRatio * 100);
    if (pct !== prevPct) {
      prevPct = pct;
      railFillEl.style.width = `${pct}%`;
      railEl.setAttribute('aria-valuenow', String(pct));
    }

    if (s.collectedCoins !== prevCoins) {
      prevCoins = s.collectedCoins;
      coinValEl.textContent = String(s.collectedCoins);
      coinReadoutEl.setAttribute('aria-label', `${s.collectedCoins} coins`);

      const projectedStars = calculateRollStars(s.collectedCoins, s.totalPossibleCoins);
      if (!earnedStar2 && projectedStars >= 2) {
        earnedStar2 = true;
        ls2El.innerHTML = OBJECT_ICONS.star;
        ls2El.classList.add('is-earned');
        liveStarsEl.setAttribute('aria-label', '2 of 3 stars');
      }
      if (!earnedStar3 && projectedStars >= 3) {
        earnedStar3 = true;
        ls3El.innerHTML = OBJECT_ICONS.star;
        ls3El.classList.add('is-earned');
        liveStarsEl.setAttribute('aria-label', '3 of 3 stars');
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

    renderer.render(engine.state, dt, motionQuery.matches);
    updateHud();

    if (overlayOpen !== 'none' && motionQuery.matches && !renderer.hasActiveParticles()) return;
    rafId = requestAnimationFrame(tick);
  };

  rafId = requestAnimationFrame(tick);

  return () => {
    disposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    releaseDialog?.();
    resizeObserver?.disconnect();
    unsubscribeTheme();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    unsubStore();
    unsubVictory?.();
    renderer.dispose();
  };
}
