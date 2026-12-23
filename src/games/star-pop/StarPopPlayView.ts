import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { releaseBackdrop } from './backdrop';
import { holdFocus } from './dialog';
import { StarPopEngine } from './engine';
import { getShipById, getShotStyleById } from './hangar';
import {
  CONTROL_ICONS,
  FLIGHT_WING_SVG,
  OBJECT_ICONS,
  shipPictureSvg,
  shotIconSvg,
} from './icons';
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

const STARS = [1, 2, 3] as const;
const WEAPON_LEVELS = [1, 2, 3, 4, 5] as const;

const starRowHtml = (earned: number): string =>
  STARS.map(
    (n) => `<span class="sp-star">${earned >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
  ).join('');

function summaryDialBackdropSvg(): string {
  const ticks: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const major = i % 4 === 0;
    const r1 = major ? 49 : 53;
    const r2 = 58;
    ticks.push(
      `<line x1="${(160 + Math.cos(a) * r1).toFixed(1)}" y1="${(76 + Math.sin(a) * r1).toFixed(1)}" x2="${(160 + Math.cos(a) * r2).toFixed(1)}" y2="${(76 + Math.sin(a) * r2).toFixed(1)}" stroke="#7C96D6" stroke-width="${major ? 2.6 : 1.6}" stroke-linecap="round" opacity="0.55"/>`
    );
  }
  return `<svg class="sp-summary-dial" viewBox="0 0 320 152" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="spSum-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#131A3C"/>
        <stop offset="100%" stop-color="#243573"/>
      </linearGradient>
    </defs>
    <rect width="320" height="152" fill="url(#spSum-bg)"/>
    <circle cx="160" cy="76" r="58" fill="none" stroke="#536DB0" stroke-width="2" opacity="0.5"/>
    <circle cx="160" cy="76" r="44" fill="none" stroke="#536DB0" stroke-width="1.4" stroke-dasharray="5 6" opacity="0.38"/>
    ${ticks.join('')}
    <g fill="#FFC65C">
      <circle cx="46" cy="34" r="2.6"/>
      <circle cx="274" cy="38" r="2.6"/>
      <circle cx="66" cy="118" r="2"/>
      <circle cx="258" cy="112" r="2.4"/>
      <circle cx="26" cy="84" r="1.8"/>
      <circle cx="294" cy="82" r="2"/>
    </g>
  </svg>`;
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

  container.innerHTML = `
    <div class="sp-root sp-play">
      <div class="sp-field">
        <canvas class="sp-canvas" role="img" aria-label="Star Pop space arena"></canvas>
      </div>

      <div class="sp-hud-top">
        <button class="sp-btn" type="button" data-act="map" aria-label="Back to map">
          ${CONTROL_ICONS.map}
        </button>

        <div class="sp-plate">
          <div class="sp-plate-main">
            <div class="sp-hearts" role="img" aria-label="Hearts"></div>
            <div class="sp-score">0</div>
            <div class="sp-best" role="img" aria-label="Best ${initialBest}">
              <span class="sp-best-icon">${OBJECT_ICONS.trophy}</span>
              <span class="sp-best-num">${initialBest}</span>
            </div>
          </div>

          <div class="sp-plate-gauges">
            <div class="sp-weapon" role="img" aria-label="Weapon level 1">
              <span class="sp-weapon-type">${shotIconSvg(shotStyle.id)}</span>
              <span class="sp-weapon-pips">
                ${WEAPON_LEVELS.map(
                  (lv) =>
                    `<span class="sp-pip${lv === 5 ? ' is-super' : ''}${lv === 1 ? ' is-on' : ''}" data-lv="${lv}">${
                      lv === 1
                        ? OBJECT_ICONS.bolt
                        : lv === 5
                          ? OBJECT_ICONS.superStarHollow
                          : OBJECT_ICONS.boltHollow
                    }</span>`
                ).join('')}
              </span>
            </div>

            <div class="sp-fever" role="progressbar" aria-label="Star fever" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
              <span class="sp-fever-icon">${OBJECT_ICONS.flame}</span>
              <span class="sp-fever-track"><span class="sp-fever-fill"></span></span>
            </div>
          </div>

          <div class="sp-progress" role="progressbar" aria-label="Stage progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
            <span class="sp-progress-track">
              <span class="sp-progress-fill"></span>
              <span class="sp-progress-ticks" aria-hidden="true"></span>
            </span>
            <span class="sp-progress-icon" aria-hidden="true">${OBJECT_ICONS.shipMini}</span>
          </div>
        </div>

        <button class="sp-btn" type="button" data-act="sound" aria-label="Sound"></button>
      </div>

      <div class="sp-powers" aria-label="Active powers"></div>
      <div class="sp-toast-host" role="status"></div>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const screenEl = find<HTMLElement>('.sp-play');
  const fieldEl = find<HTMLElement>('.sp-field');
  const canvas = find<HTMLCanvasElement>('.sp-canvas');
  const ctx = canvas.getContext('2d')!;
  const hudTopEl = find<HTMLElement>('.sp-hud-top');
  const heartsEl = find<HTMLElement>('.sp-hearts');
  const scoreEl = find<HTMLElement>('.sp-score');
  const bestEl = find<HTMLElement>('.sp-best');
  const bestNumEl = find<HTMLElement>('.sp-best-num');
  const weaponEl = find<HTMLElement>('.sp-weapon');
  const weaponTypeEl = find<HTMLElement>('.sp-weapon-type');
  const weaponPips = Array.from(container.querySelectorAll<HTMLElement>('.sp-pip'));
  const feverEl = find<HTMLElement>('.sp-fever');
  const feverFillEl = find<HTMLElement>('.sp-fever-fill');
  const progressEl = find<HTMLElement>('.sp-progress');
  const progressFillEl = find<HTMLElement>('.sp-progress-fill');
  const progressIconEl = find<HTMLElement>('.sp-progress-icon');
  const powersEl = find<HTMLElement>('.sp-powers');
  const toastHost = find<HTMLElement>('.sp-toast-host');
  const mapBtn = find<HTMLButtonElement>('[data-act="map"]');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let viewWidth = 0;
  let viewHeight = 0;
  let lastDpr = 0;
  let lastVp: StarPopViewport = computeStarPopViewport(
    engine.state,
    window.innerWidth || 720,
    window.innerHeight || 960
  );
  let rafId = 0;
  let lastTime = performance.now();
  let summaryShown = false;
  let unmounted = false;
  let sessionBest = initialBest;
  let achievedNewBest = false;
  let releaseDialog: (() => void) | null = null;
  let toastTimer = 0;

  let activePointerId: number | null = null;
  let pointerScreenX = 0;
  let pointerScreenY = 0;
  let pointerIsTouch = false;
  const keys = new Set<string>();

  const resize = () => {
    const rect = fieldEl.getBoundingClientRect();
    const nextW = Math.max(260, Math.round(rect.width || window.innerWidth));
    const nextH = Math.max(200, Math.round(rect.height || window.innerHeight));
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
  resizeObserver?.observe(fieldEl);

  const onPointerDown = (e: PointerEvent) => {
    if (summaryShown) return;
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

  const onKeyDown = (e: KeyboardEvent) => {
    if (summaryShown) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
      keys.add(k);
    }
  };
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

  const dropPointerFocus = (e: MouseEvent) => {
    if (e.detail > 0) (e.currentTarget as HTMLElement).blur();
  };

  mapBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onBackToMap();
  });

  const showSound = (muted: boolean) => {
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  showSound(appState.audio.muted);

  soundBtn.addEventListener('click', (e) => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    showSound(muted);
    dropPointerFocus(e);
  });

  const unsubStore = appStore.subscribe((next) => {
    engine.setToddlerMode(next.starPopToddlerMode);
    showSound(next.audio.muted);
  });

  const showToast = (iconHtml: string, text: string, srText: string) => {
    window.clearTimeout(toastTimer);
    toastHost.innerHTML = `
      <div class="sp-toast">
        <span class="sp-sr">${srText}</span>
        <span class="sp-toast-art" aria-hidden="true">
          <span class="sp-toast-icon">${iconHtml}</span>
          ${text ? `<span class="sp-toast-val">${text}</span>` : ''}
        </span>
      </div>`;
    toastTimer = window.setTimeout(() => {
      if (!unmounted) toastHost.innerHTML = '';
    }, 2000);
  };

  const openEndDialog = (victory: boolean) => {
    if (summaryShown || unmounted) return;
    summaryShown = true;
    activePointerId = null;
    keys.clear();

    const s = engine.state;
    const stars = victory ? s.starsEarned : 0;
    const res = appStore.recordStarPopRun(
      profileId,
      levelId,
      s.score,
      stars,
      TOTAL_STAR_POP_LEVELS
    );
    if (res.isNewHighScore) achievedNewBest = true;
    sessionBest = Math.max(sessionBest, s.score);

    if (victory) {
      audioManager.playVictory();
      for (let i = 0; i < stars; i++) {
        window.setTimeout(() => {
          if (!unmounted) audioManager.playStar(i);
        }, 240 + i * 190);
      }
    }

    const unlockedMax = appStore.getProfile(profileId).starPop.highestUnlockedLevel;
    const canGoNext = victory && levelId < TOTAL_STAR_POP_LEVELS && unlockedMax >= levelId + 1;

    window.clearTimeout(toastTimer);
    toastHost.innerHTML = '';
    hudTopEl.inert = true;

    const dialogLabel = victory
      ? `Stage ${levelId} clear, score ${s.score}, ${stars} of 3 stars${achievedNewBest ? ', new best' : ''}`
      : `Try again, score ${s.score}${achievedNewBest ? ', new best' : ''}`;

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop sp-scrim';
    overlay.innerHTML = `
      <div class="sp-dialog sp-summary${victory ? '' : ' is-retry'}" role="dialog" aria-modal="true" tabindex="-1" aria-label="${dialogLabel}">
        <div class="sp-summary-scene">
          ${summaryDialBackdropSvg()}
          <div class="sp-summary-ship">${shipPictureSvg(ship)}</div>
        </div>

        <div class="sp-summary-stars" aria-hidden="true">${starRowHtml(stars)}</div>

        <div class="sp-summary-score">
          ${achievedNewBest ? FLIGHT_WING_SVG : ''}<span>${s.score}</span>${achievedNewBest ? FLIGHT_WING_SVG : ''}
        </div>

        <div class="sp-summary-facts">
          <span class="sp-fact" role="img" aria-label="Best ${sessionBest}">
            <span class="sp-fact-icon">${OBJECT_ICONS.trophy}</span>${sessionBest}
          </span>
          <span class="sp-fact" role="img" aria-label="${s.poppedCount} popped">
            <span class="sp-fact-icon">${OBJECT_ICONS.nova}</span>${s.poppedCount}
          </span>
        </div>

        <div class="sp-summary-actions">
          <button class="sp-btn sp-btn-big" type="button" data-go="map" aria-label="Map">
            ${CONTROL_ICONS.map}
          </button>
          <button class="sp-btn sp-btn-big${canGoNext ? '' : ' sp-btn-main'}" type="button" data-go="replay" aria-label="Play again">
            ${CONTROL_ICONS.replay}
          </button>
          ${
            canGoNext
              ? `<button class="sp-btn sp-btn-big sp-btn-main" type="button" data-go="next" aria-label="Next stage">
                  ${CONTROL_ICONS.play}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    const bindGo = (name: string, action: () => void) =>
      overlay.querySelector(`[data-go="${name}"]`)?.addEventListener('click', () => {
        audioManager.playTap();
        action();
      });

    bindGo('map', onBackToMap);
    bindGo('replay', onReplay);
    bindGo('next', () => onNextLevel(levelId + 1));

    screenEl.appendChild(overlay);
    releaseDialog = holdFocus(overlay.querySelector<HTMLElement>('.sp-dialog')!, () => {
      audioManager.playTap();
      onBackToMap();
    });
  };

  let lastScore = -1;
  let lastBest = -1;
  let lastHeartsKey = '';
  let lastWeaponLv = -1;
  let lastWeaponType: ShotStyleId | '' = '';
  let lastFeverPct = -1;
  let lastFeverActive = false;
  let lastProgressPct = -1;
  let lastBossMode = false;
  let lastPowerKey = '';

  const updateHud = () => {
    const s = engine.state;
    const p = s.player;

    if (s.score !== lastScore) {
      lastScore = s.score;
      scoreEl.textContent = String(s.score);
    }

    const liveBest = Math.max(sessionBest, s.score);
    if (liveBest !== lastBest) {
      lastBest = liveBest;
      bestNumEl.textContent = String(liveBest);
      bestEl.setAttribute('aria-label', `Best ${liveBest}`);
    }

    const heartsKey = s.toddlerMode ? 'toddler' : `${s.hearts}/${s.maxHearts}`;
    if (heartsKey !== lastHeartsKey) {
      lastHeartsKey = heartsKey;
      if (s.toddlerMode) {
        heartsEl.setAttribute('aria-label', 'Endless hearts');
        heartsEl.innerHTML = `<span class="sp-toddler-heart">${OBJECT_ICONS.rainbowHeart}</span><span class="sp-toddler-inf">${OBJECT_ICONS.infinity}</span>`;
      } else {
        heartsEl.setAttribute('aria-label', `${s.hearts} of ${s.maxHearts} hearts`);
        heartsEl.innerHTML = Array.from({ length: s.maxHearts }, (_, i) => {
          const filled = i + 1 <= s.hearts;
          return `<span class="sp-heart${filled ? '' : ' is-empty'}">${
            filled ? OBJECT_ICONS.heart : OBJECT_ICONS.heartHollow
          }</span>`;
        }).join('');
      }
    }

    if (p.weaponType !== lastWeaponType) {
      lastWeaponType = p.weaponType;
      weaponTypeEl.innerHTML = shotIconSvg(p.weaponType);
    }
    if (p.weaponLevel !== lastWeaponLv) {
      lastWeaponLv = p.weaponLevel;
      weaponEl.setAttribute('aria-label', `Weapon level ${p.weaponLevel}`);
      weaponPips.forEach((pip) => {
        const lv = Number(pip.dataset.lv);
        const on = lv <= p.weaponLevel;
        pip.classList.toggle('is-on', on);
        pip.innerHTML =
          lv === 5
            ? on
              ? OBJECT_ICONS.superStar
              : OBJECT_ICONS.superStarHollow
            : on
              ? OBJECT_ICONS.bolt
              : OBJECT_ICONS.boltHollow;
      });
    }

    const isFever = s.feverTimer > 0;
    const feverPct = isFever
      ? Math.max(0, Math.min(100, Math.round((s.feverTimer / 5.2) * 100)))
      : Math.max(0, Math.min(100, Math.round(s.feverCharge)));
    if (feverPct !== lastFeverPct || isFever !== lastFeverActive) {
      lastFeverPct = feverPct;
      lastFeverActive = isFever;
      feverFillEl.style.width = `${feverPct}%`;
      feverEl.setAttribute('aria-valuenow', String(feverPct));
      feverEl.classList.toggle('is-fever', isFever);
    }

    const isBossMode = s.stagePhase === 'boss' && s.boss !== null;
    if (isBossMode !== lastBossMode) {
      lastBossMode = isBossMode;
      progressEl.classList.toggle('is-boss', isBossMode);
      progressEl.setAttribute('aria-label', isBossMode ? 'Boss health' : 'Stage progress');
      progressIconEl.innerHTML = isBossMode
        ? s.boss?.def.isGiant
          ? OBJECT_ICONS.crown
          : OBJECT_ICONS.star
        : OBJECT_ICONS.shipMini;
    }

    let pct = 0;
    if (isBossMode && s.boss) {
      pct = Math.max(0, Math.min(100, Math.round((s.boss.hp / s.boss.maxHp) * 100)));
    } else {
      const totalSteps = s.totalWaves + 1;
      const completedWaves = Math.max(0, s.waveIndex - (s.enemies.length > 0 ? 0.45 : 0));
      pct =
        s.stagePhase === 'celebrating' || s.stagePhase === 'complete'
          ? 100
          : Math.min(96, Math.round((completedWaves / Math.max(1, totalSteps)) * 100));
    }
    if (pct !== lastProgressPct) {
      lastProgressPct = pct;
      progressFillEl.style.width = `${pct}%`;
      progressEl.setAttribute('aria-valuenow', String(pct));
    }

    const activePowers = [
      ['wingmen', p.wingmenTimer],
      ['shield', p.shieldTimer],
      ['magnet', p.magnetTimer],
    ] as const;
    const powerKey = activePowers.map(([, secs]) => Math.max(0, Math.ceil(secs))).join('|');
    if (powerKey !== lastPowerKey) {
      lastPowerKey = powerKey;
      powersEl.innerHTML = activePowers
        .filter(([, secs]) => secs > 0)
        .map(
          ([kind, secs]) =>
            `<span class="sp-power"><span class="sp-power-icon">${OBJECT_ICONS[kind]}</span>${Math.ceil(secs)}</span>`
        )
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
          showToast(OBJECT_ICONS.heart, '+1', 'Plus 1 heart');
        } else {
          audioManager.playPowerUp();
          if (ev.kind === 'weapon') {
            const wt = ev.weaponType ?? engine.state.player.weaponType;
            const lvNow = engine.state.player.weaponLevel;
            const style = getShotStyleById(wt);
            showToast(
              shotIconSvg(wt),
              lvNow >= 5 ? 'MAX' : `${lvNow}`,
              `${style.name} level ${lvNow}`
            );
          } else if (ev.kind === 'wingmen') {
            showToast(OBJECT_ICONS.wingmen, '', 'Buddy ships');
          } else if (ev.kind === 'shield') {
            showToast(OBJECT_ICONS.shield, '', 'Rainbow shield');
          } else if (ev.kind === 'nova') {
            showToast(OBJECT_ICONS.nova, '', 'Star nova');
          } else if (ev.kind === 'magnet') {
            showToast(OBJECT_ICONS.magnet, '', 'Star magnet');
          }
        }
      } else if (ev.type === 'fever_start') {
        audioManager.playNova();
        showToast(OBJECT_ICONS.flame, 'MAX', 'Star fever');
      } else if (ev.type === 'nova') {
        audioManager.playNova();
        showToast(OBJECT_ICONS.nova, '', 'Star nova');
      } else if (ev.type === 'boing') {
        audioManager.playBump();
      } else if (ev.type === 'shield_absorb') {
        audioManager.playBounce();
      } else if (ev.type === 'boss_enter') {
        audioManager.playBossAlert();
        showToast(ev.isGiant ? OBJECT_ICONS.crown : OBJECT_ICONS.star, ev.name, ev.name);
      } else if (ev.type === 'boss_phase2') {
        audioManager.playBossPhase2();
        showToast(OBJECT_ICONS.superStar, '', 'Boss power up');
      } else if (ev.type === 'boss_laser_warn') {
        audioManager.playLaserWarn();
      } else if (ev.type === 'boss_laser_fire') {
        audioManager.playLaserBeam();
      } else if (ev.type === 'boss_hit') {
        audioManager.playBossHit();
      } else if (ev.type === 'boss_pop') {
        audioManager.playPinataPop();
        showToast(OBJECT_ICONS.star, '', 'Boss cleared');
      } else if (ev.type === 'stage_clear') {
        openEndDialog(true);
      } else if (ev.type === 'stage_retry') {
        openEndDialog(false);
      }
    }

    resize();
    lastVp = renderStarPopGame(ctx, engine.state, viewWidth, viewHeight, motionQuery.matches);
    updateHud();
    if (summaryShown && motionQuery.matches && engine.state.particles.length === 0) return;
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    releaseBackdrop();
    window.clearTimeout(toastTimer);
    releaseDialog?.();
    unsubStore();
    resizeObserver?.disconnect();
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
