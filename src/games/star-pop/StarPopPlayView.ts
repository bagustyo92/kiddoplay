import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { StarPopEngine } from './engine';
import { getShipById, getShotStyleById } from './hangar';
import { TOTAL_STAR_POP_LEVELS } from './levels';
import {
  computeStarPopViewport,
  renderStarPopGame,
  screenToArena,
  type StarPopViewport,
} from './renderer';
import type { ShotStyleId, StarPopSteerInput } from './types';

export interface StarPopPlayOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: () => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
}

export function mountStarPopPlayView({
  container,
  profileId,
  levelId,
  onBackToMap,
  onNextLevel,
  onReplay,
}: StarPopPlayOptions): () => void {
  const appState = appStore.getState();
  const prog = appState.profiles[profileId].starPop;
  const initialBest = prog.highScoresByLevel[levelId] ?? 0;
  const ship = getShipById(prog.selectedShipId);
  const shotStyle = getShotStyleById(prog.selectedShotId);

  const initialAspect = (window.innerWidth || 720) / Math.max(320, window.innerHeight || 960);
  const engine = new StarPopEngine(
    levelId,
    ship,
    shotStyle,
    initialAspect,
    appState.starPopToddlerMode
  );
  const audioState = appState.audio;

  container.innerHTML = `
    <div class="play-screen starpop-play-screen">
      <canvas class="play-canvas"></canvas>

      <div class="play-hud">
        <div class="hud-left starpop-hud-left">
          <button class="icon-btn back-btn" type="button" aria-label="Back to Map">
            ${ICONS.back}
          </button>
          <div class="starpop-status-stack">
            <div class="hearts-pill starpop-hearts-pill" aria-label="Hearts"></div>
            <div class="weapon-lv-pill" aria-label="Weapon Power">
              <span class="weapon-type-badge">${shotStyle.icon}</span>
              ${[1, 2, 3, 4, 5]
                .map(
                  (n) =>
                    `<span class="weapon-pip ${n === 5 ? 'super-pip' : ''} ${n === 1 ? 'active' : ''}" data-lv="${n}">${n === 5 ? '🌟' : '⚡'}</span>`
                )
                .join('')}
            </div>
            <div class="starpop-fever-bar" aria-label="Star Fever">
              <span class="starpop-fever-icon">🔥</span>
              <div class="starpop-fever-track">
                <div class="starpop-fever-fill"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="score-hud-pill starpop-score-pill" aria-label="Score and Progress">
          <div class="score-hud-top">
            <span class="score-now">0</span>
            <span class="score-best" title="Best Score">🏆 ${initialBest}</span>
          </div>
          <div class="starpop-progress-track">
            <div class="starpop-progress-fill"></div>
            <span class="starpop-progress-icon">🚀</span>
          </div>
        </div>

        <div class="hud-right">
          <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
            ${audioState.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
        </div>
      </div>

      <div class="powerup-pill-row"></div>
      <div class="milestone-toast-host"></div>
    </div>
  `;

  const screenEl = container.querySelector<HTMLElement>('.play-screen')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.play-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const heartsEl = container.querySelector<HTMLElement>('.starpop-hearts-pill')!;
  const weaponTypeBadge = container.querySelector<HTMLElement>('.weapon-type-badge')!;
  const scoreNowEl = container.querySelector<HTMLElement>('.score-now')!;
  const scoreBestEl = container.querySelector<HTMLElement>('.score-best')!;
  const progressTrack = container.querySelector<HTMLElement>('.starpop-progress-track')!;
  const progressFill = container.querySelector<HTMLElement>('.starpop-progress-fill')!;
  const progressIcon = container.querySelector<HTMLElement>('.starpop-progress-icon')!;
  const weaponPips = container.querySelectorAll<HTMLElement>('.weapon-pip');
  const feverBarEl = container.querySelector<HTMLElement>('.starpop-fever-bar')!;
  const feverFillEl = container.querySelector<HTMLElement>('.starpop-fever-fill')!;
  const powerRow = container.querySelector<HTMLElement>('.powerup-pill-row')!;
  const toastHost = container.querySelector<HTMLElement>('.milestone-toast-host')!;
  const backBtn = container.querySelector<HTMLButtonElement>('.back-btn')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn')!;

  let viewWidth = 0;
  let viewHeight = 0;
  let lastDpr = 0;
  let lastVp: StarPopViewport = computeStarPopViewport(engine.state, window.innerWidth || 720, window.innerHeight || 960);
  let rafId = 0;
  let lastTime = performance.now();
  let summaryShown = false;
  let unmounted = false;
  let sessionBest = initialBest;
  let achievedNewBest = false;

  let activePointerId: number | null = null;
  let pointerScreenX = 0;
  let pointerScreenY = 0;
  let pointerIsTouch = false;
  const keys = new Set<string>();

  const resize = () => {
    const rect = screenEl.getBoundingClientRect();
    const nextW = Math.max(260, Math.round(rect.width || window.innerWidth));
    const nextH = Math.max(260, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const targetW = Math.round(nextW * dpr);
    const targetH = Math.round(nextH * dpr);
    if (
      nextW === viewWidth &&
      nextH === viewHeight &&
      dpr === lastDpr &&
      canvas.width === targetW &&
      canvas.height === targetH
    ) {
      return;
    }
    viewWidth = nextW;
    viewHeight = nextH;
    lastDpr = dpr;
    engine.setViewportAspect(viewWidth / viewHeight);
    canvas.width = targetW;
    canvas.height = targetH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  resizeObserver?.observe(screenEl);

  const onPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    pointerIsTouch = e.pointerType === 'touch';
    const rect = canvas.getBoundingClientRect();
    pointerScreenX = e.clientX - rect.left;
    pointerScreenY = e.clientY - rect.top;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    const rect = canvas.getBoundingClientRect();
    pointerScreenX = e.clientX - rect.left;
    pointerScreenY = e.clientY - rect.top;
  };

  const onPointerEnd = (e: PointerEvent) => {
    if (e.pointerId !== activePointerId) return;
    activePointerId = null;
  };

  const onKeyDown = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  window.visualViewport?.addEventListener('resize', resize);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  backBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onBackToMap();
  });

  muteBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    muteBtn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
  });

  const unsubStore = appStore.subscribe((next) => {
    engine.setToddlerMode(next.starPopToddlerMode);
    muteBtn.innerHTML = next.audio.muted ? ICONS.soundOff : ICONS.soundOn;
  });

  let toastTimer: number | null = null;
  const showToast = (contentHtml: string) => {
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    toastHost.innerHTML = `<div class="milestone-toast">${contentHtml}</div>`;
    toastTimer = window.setTimeout(() => {
      if (!unmounted) toastHost.innerHTML = '';
    }, 2000);
  };

  const showRetryModal = () => {
    if (summaryShown || unmounted) return;
    summaryShown = true;

    const s = engine.state;
    // Still save best score even on a retry!
    const res = appStore.recordStarPopRun(
      profileId,
      levelId,
      s.score,
      0,
      TOTAL_STAR_POP_LEVELS
    );
    if (res.isNewHighScore) achievedNewBest = true;
    sessionBest = Math.max(sessionBest, s.score);

    const overlay = document.createElement('div');
    overlay.className = 'victory-backdrop';
    overlay.innerHTML = `
      <div class="victory-card retry-card">
        <div class="retry-hero-icon">🚀✨</div>
        ${achievedNewBest ? '<div class="new-best-badge">★ NEW HIGH SCORE! ★</div>' : ''}
        <div class="summary-stats">
          <div class="stat-box">
            <span class="stat-val">${s.score}</span>
            <span class="stat-lbl">SCORE</span>
          </div>
          <div class="stat-box best">
            <span class="stat-val">🏆 ${sessionBest}</span>
            <span class="stat-lbl">BEST</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">✨ ${s.poppedCount}</span>
            <span class="stat-lbl">POPPED</span>
          </div>
        </div>

        <div class="victory-actions">
          <button class="big-circle-btn replay" type="button" aria-label="Try Again">
            ${ICONS.replay}
          </button>
          <button class="big-circle-btn map" type="button" aria-label="Star Map">
            ${ICONS.home}
          </button>
        </div>
      </div>
    `;

    overlay.querySelector('.replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
    overlay.querySelector('.map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });

    screenEl.appendChild(overlay);
  };

  const showRunSummary = () => {
    if (summaryShown || unmounted) return;
    summaryShown = true;

    const s = engine.state;
    const res = appStore.recordStarPopRun(
      profileId,
      levelId,
      s.score,
      s.starsEarned,
      TOTAL_STAR_POP_LEVELS
    );
    if (res.isNewHighScore) achievedNewBest = true;
    sessionBest = Math.max(sessionBest, s.score);

    audioManager.playVictory();
    for (let i = 0; i < s.starsEarned; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStar(i);
      }, 240 + i * 190);
    }

    const unlockedMax = appStore.getProfile(profileId).starPop.highestUnlockedLevel;
    const canGoNext = levelId < TOTAL_STAR_POP_LEVELS && unlockedMax >= levelId + 1;

    const overlay = document.createElement('div');
    overlay.className = 'victory-backdrop';
    overlay.innerHTML = `
      <div class="victory-card">
        <div class="victory-trophy">${ICONS.trophy}</div>
        ${achievedNewBest ? '<div class="new-best-badge">★ NEW HIGH SCORE! ★</div>' : ''}
        <div class="victory-stars">
          ${[1, 2, 3]
            .map(
              (n) =>
                `<div class="victory-star">${s.starsEarned >= n ? ICONS.starFilled : ICONS.starEmpty}</div>`
            )
            .join('')}
        </div>

        <div class="summary-stats">
          <div class="stat-box">
            <span class="stat-val">${s.score}</span>
            <span class="stat-lbl">SCORE</span>
          </div>
          <div class="stat-box best">
            <span class="stat-val">🏆 ${sessionBest}</span>
            <span class="stat-lbl">BEST</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">✨ ${s.poppedCount}</span>
            <span class="stat-lbl">POPPED</span>
          </div>
        </div>

        <div class="victory-actions">
          <button class="big-circle-btn replay" type="button" aria-label="Play Again">
            ${ICONS.replay}
          </button>
          <button class="big-circle-btn map" type="button" aria-label="Star Map">
            ${ICONS.home}
          </button>
          ${
            canGoNext
              ? `<button class="big-circle-btn next" type="button" aria-label="Next Stage">
                  ${ICONS.next}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    overlay.querySelector('.replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
    overlay.querySelector('.map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    overlay.querySelector('.next')?.addEventListener('click', () => {
      audioManager.playTap();
      onNextLevel(levelId + 1);
    });

    screenEl.appendChild(overlay);
  };

  let lastHeartsKey = '';
  let lastWeaponLv = -1;
  let lastWeaponType: ShotStyleId | '' = '';
  let lastPowerKey = '';
  let lastBossMode = false;

  const updateHud = () => {
    const s = engine.state;
    const p = s.player;
    const liveBest = Math.max(sessionBest, s.score);
    scoreNowEl.textContent = String(s.score);
    scoreBestEl.textContent = `🏆 ${liveBest}`;

    // Hearts Pill (5 Hearts or Endless Rainbow Heart in Toddler Mode)
    const heartsKey = s.toddlerMode ? 'toddler' : `${s.hearts}/${s.maxHearts}`;
    if (heartsKey !== lastHeartsKey) {
      lastHeartsKey = heartsKey;
      if (s.toddlerMode) {
        heartsEl.innerHTML = `<span class="toddler-heart-badge">🌈 ∞ ❤️</span>`;
      } else {
        heartsEl.innerHTML = Array.from({ length: s.maxHearts }, (_, i) => {
          const filled = i + 1 <= s.hearts;
          return `<span class="heart-icon starpop-heart ${filled ? 'full' : 'empty'}">${
            filled ? ICONS.heartFull : ICONS.heartEmpty
          }</span>`;
        }).join('');
      }
    }

    // Active Weapon Type Badge + Level Pips
    if (p.weaponType !== lastWeaponType) {
      lastWeaponType = p.weaponType;
      weaponTypeBadge.textContent = getShotStyleById(p.weaponType).icon;
    }
    if (p.weaponLevel !== lastWeaponLv) {
      lastWeaponLv = p.weaponLevel;
      weaponPips.forEach((pip) => {
        const lv = Number(pip.dataset.lv);
        pip.classList.toggle('active', lv <= p.weaponLevel);
      });
    }

    // Star Fever Overdrive Bar
    const isFever = s.feverTimer > 0;
    const feverPct = isFever
      ? Math.max(0, Math.min(100, Math.round((s.feverTimer / 5.2) * 100)))
      : Math.max(0, Math.min(100, Math.round(s.feverCharge)));
    feverFillEl.style.width = `${feverPct}%`;
    feverBarEl.classList.toggle('is-fever', isFever);

    // Wave Progress Bar vs Boss HP Bar
    const isBossMode = s.stagePhase === 'boss' && s.boss !== null;
    if (isBossMode !== lastBossMode) {
      lastBossMode = isBossMode;
      progressTrack.classList.toggle('boss-mode', isBossMode);
      progressIcon.textContent = isBossMode ? (s.boss?.def.isGiant ? '👑' : '⭐') : '🚀';
    }

    if (isBossMode && s.boss) {
      const hpPct = Math.max(0, Math.min(100, Math.round((s.boss.hp / s.boss.maxHp) * 100)));
      progressFill.style.width = `${hpPct}%`;
    } else {
      const totalSteps = s.totalWaves + 1;
      const completedWaves = Math.max(0, s.waveIndex - (s.enemies.length > 0 ? 0.45 : 0));
      const pct =
        s.stagePhase === 'celebrating' || s.stagePhase === 'complete'
          ? 100
          : Math.min(96, Math.round((completedWaves / Math.max(1, totalSteps)) * 100));
      progressFill.style.width = `${pct}%`;
    }

    // Active Power-Up Chips
    const activeChips: string[] = [];
    if (p.wingmenTimer > 0) activeChips.push(`wingmen:${Math.ceil(p.wingmenTimer)}`);
    if (p.shieldTimer > 0) activeChips.push(`shield:${Math.ceil(p.shieldTimer)}`);
    if (p.magnetTimer > 0) activeChips.push(`magnet:${Math.ceil(p.magnetTimer)}`);
    const key = activeChips.join('|');
    if (key !== lastPowerKey) {
      lastPowerKey = key;
      powerRow.innerHTML = activeChips
        .map((chip) => {
          const [kind, secs] = chip.split(':');
          const icon = kind === 'wingmen' ? '🛸' : kind === 'shield' ? '🌈' : '🧲';
          const color = kind === 'wingmen' ? '#4D96FF' : kind === 'shield' ? '#C77DFF' : '#2EC4B6';
          return `<div class="active-power-chip" style="--chip-color:${color}">${icon} ${secs}</div>`;
        })
        .join('');
    }
  };

  const buildInput = (): StarPopSteerInput => {
    let dirX = 0;
    let dirY = 0;
    if (keys.has('arrowleft') || keys.has('a')) dirX -= 1;
    if (keys.has('arrowright') || keys.has('d')) dirX += 1;
    if (keys.has('arrowup') || keys.has('w')) dirY -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dirY += 1;

    if (dirX !== 0 || dirY !== 0) {
      return { active: false, targetX: 0, targetY: 0, dirX, dirY };
    }

    if (activePointerId !== null) {
      const fingerOffsetY = pointerIsTouch ? 64 : 18;
      const pt = screenToArena(pointerScreenX, pointerScreenY - fingerOffsetY, lastVp);
      return { active: true, targetX: pt.x, targetY: pt.y };
    }

    return { active: false, targetX: 0, targetY: 0 };
  };

  const loop = (now: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = engine.step(dt, buildInput());
    for (const ev of events) {
      if (ev.type === 'pew') {
        audioManager.playPew(ev.weaponLevel);
      } else if (ev.type === 'enemy_pop') {
        if (ev.isBonus) audioManager.playPinataPop();
        else audioManager.playEnemyPop(ev.combo);
      } else if (ev.type === 'star_collect') {
        audioManager.playStarCollect(ev.combo);
      } else if (ev.type === 'graze') {
        audioManager.playGraze();
      } else if (ev.type === 'powerup') {
        if (ev.kind === 'heart') {
          audioManager.playHeartPickup();
          showToast('❤️ +1 HEART!');
        } else {
          audioManager.playPowerUp();
          if (ev.kind === 'weapon') {
            const style = getShotStyleById(ev.weaponType ?? engine.state.player.weaponType);
            const lvNow = engine.state.player.weaponLevel;
            const lvLabel = lvNow >= 5 ? 'SUPER MAX!' : `LV ${lvNow}!`;
            showToast(
              ev.switchedWeapon
                ? `${style.icon} ${style.name.toUpperCase()} ${lvLabel}`
                : `${style.icon} POWER ${lvLabel}`
            );
          } else {
            const iconMap: Record<string, string> = {
              wingmen: '🛸 BUDDY SHIPS!',
              shield: '🌈 RAINBOW SHIELD!',
              nova: '💥 STAR NOVA!',
              magnet: '🧲 STAR MAGNET!',
            };
            showToast(iconMap[ev.kind] ?? '⭐ POWER UP!');
          }
        }
      } else if (ev.type === 'fever_start') {
        audioManager.playNova();
        showToast('🌈🔥 STAR FEVER OVERDRIVE!');
      } else if (ev.type === 'nova') {
        audioManager.playNova();
        showToast('💥 STAR NOVA!');
      } else if (ev.type === 'boing') {
        audioManager.playBump();
      } else if (ev.type === 'shield_absorb') {
        audioManager.playBounce();
      } else if (ev.type === 'boss_enter') {
        audioManager.playBossAlert();
        showToast(ev.isGiant ? `👑 ${ev.name.toUpperCase()}!` : `⭐ ${ev.name.toUpperCase()}!`);
      } else if (ev.type === 'boss_phase2') {
        audioManager.playBossPhase2();
        showToast('⚡ SUPER MODE!');
      } else if (ev.type === 'boss_laser_warn') {
        audioManager.playLaserWarn();
      } else if (ev.type === 'boss_laser_fire') {
        audioManager.playLaserBeam();
      } else if (ev.type === 'boss_hit') {
        audioManager.playBossHit();
      } else if (ev.type === 'boss_pop') {
        audioManager.playPinataPop();
        showToast('🎉 YAY! ⭐');
      } else if (ev.type === 'stage_clear') {
        showRunSummary();
      } else if (ev.type === 'stage_retry') {
        showRetryModal();
      }
    }

    resize();
    lastVp = renderStarPopGame(ctx, engine.state, viewWidth, viewHeight);
    updateHud();
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    unsubStore();
    resizeObserver?.disconnect();
    if (toastTimer !== null) window.clearTimeout(toastTimer);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerEnd);
    canvas.removeEventListener('pointercancel', onPointerEnd);
    window.removeEventListener('resize', resize);
    window.removeEventListener('orientationchange', resize);
    window.visualViewport?.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
