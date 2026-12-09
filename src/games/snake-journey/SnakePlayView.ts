import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { SnakeEngine } from './engine';
import { TOTAL_SNAKE_LEVELS } from './levels';
import { computeCamera, renderSnakeGame, screenToWorld, type CameraTransform } from './renderer';
import type { SteerInput } from './types';
import { getHatById, getSkinById } from './wardrobe';

export interface SnakePlayOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: () => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
}

export function mountSnakePlayView({
  container,
  profileId,
  levelId,
  onBackToMap,
  onNextLevel,
  onReplay,
}: SnakePlayOptions): () => void {
  const prog = appStore.getProfile(profileId).snake;
  const initialBest = prog.highScoresByLevel[levelId] ?? 0;
  const skin = getSkinById(prog.selectedSkinId);
  const hat = getHatById(prog.selectedHatId);
  const engine = new SnakeEngine(levelId, skin, hat);
  const thresholds = engine.state.stage.starThresholds;

  const audioState = appStore.getState().audio;

  container.innerHTML = `
    <div class="play-screen">
      <canvas class="play-canvas"></canvas>

      <div class="play-hud">
        <div class="hud-left">
          <button class="icon-btn back-btn" type="button" aria-label="Back to Map">
            ${ICONS.back}
          </button>
          <div class="hearts-pill" aria-label="Hearts">
            ${[1, 2, 3].map(() => `<span class="heart-icon">${ICONS.heartFull}</span>`).join('')}
          </div>
        </div>

        <div class="score-hud-pill" aria-label="Score and Milestones">
          <div class="score-hud-top">
            <span class="score-now">0</span>
            <span class="score-best" title="Best Score">🏆 ${initialBest}</span>
          </div>
          <div class="milestone-bar-wrap">
            <div class="milestone-bar-track">
              <div class="milestone-bar-fill"></div>
            </div>
            <div class="milestone-stars">
              <span class="ms-star" data-ms="1" style="left: ${Math.round((thresholds[0] / thresholds[2]) * 100)}%">${ICONS.starEmpty}</span>
              <span class="ms-star" data-ms="2" style="left: ${Math.round((thresholds[1] / thresholds[2]) * 100)}%">${ICONS.starEmpty}</span>
              <span class="ms-star" data-ms="3" style="left: 98%">${ICONS.starEmpty}</span>
            </div>
          </div>
        </div>

        <div class="hud-right">
          <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
            ${audioState.muted ? ICONS.soundOff : ICONS.soundOn}
          </button>
        </div>
      </div>

      <div class="mini-leaderboard" aria-label="Arena Top 3"></div>
      <div class="powerup-pill-row"></div>
      <div class="milestone-toast-host"></div>

      <button class="dash-btn" type="button" aria-label="Dash Boost">
        <svg class="dash-ring-svg" viewBox="0 0 88 88" aria-hidden="true">
          <circle cx="44" cy="44" r="38" fill="none" stroke="rgba(255,255,255,0.35)" stroke-width="7" />
          <circle
            class="dash-ring-arc"
            cx="44"
            cy="44"
            r="38"
            fill="none"
            stroke="#FFF3B0"
            stroke-width="7"
            stroke-linecap="round"
            stroke-dasharray="239"
            stroke-dashoffset="0"
            transform="rotate(-90 44 44)"
          />
        </svg>
        <span class="dash-bolt">${ICONS.lightning}</span>
      </button>
    </div>
  `;

  const screenEl = container.querySelector<HTMLElement>('.play-screen')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.play-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const heartsEl = container.querySelector<HTMLElement>('.hearts-pill')!;
  const scoreNowEl = container.querySelector<HTMLElement>('.score-now')!;
  const scoreBestEl = container.querySelector<HTMLElement>('.score-best')!;
  const fillBar = container.querySelector<HTMLElement>('.milestone-bar-fill')!;
  const leaderboardEl = container.querySelector<HTMLElement>('.mini-leaderboard')!;
  const powerRow = container.querySelector<HTMLElement>('.powerup-pill-row')!;
  const toastHost = container.querySelector<HTMLElement>('.milestone-toast-host')!;
  const backBtn = container.querySelector<HTMLButtonElement>('.back-btn')!;
  const muteBtn = container.querySelector<HTMLButtonElement>('.mute-btn')!;
  const dashBtn = container.querySelector<HTMLButtonElement>('.dash-btn')!;
  const dashArc = container.querySelector<SVGCircleElement>('.dash-ring-arc')!;

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let lastCam: CameraTransform = computeCamera(engine.state, viewWidth, viewHeight);
  let rafId = 0;
  let lastTime = performance.now();
  let summaryShown = false;
  let unmounted = false;
  let sessionBest = initialBest;
  let achievedNewBest = false;

  // Independent multi-touch pointers: steering finger + optional thumb Dash!
  let steerPointerId: number | null = null;
  let pointerScreenX = 0;
  let pointerScreenY = 0;
  let dashPointerId: number | null = null;
  let dashPressed = false;

  const keys = new Set<string>();

  const resize = () => {
    const rect = screenEl.getBoundingClientRect();
    viewWidth = Math.max(300, rect.width || window.innerWidth);
    viewHeight = Math.max(300, rect.height || window.innerHeight);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();

  const onCanvasPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    if (steerPointerId !== null) return;
    steerPointerId = e.pointerId;
    const rect = canvas.getBoundingClientRect();
    pointerScreenX = e.clientX - rect.left;
    pointerScreenY = e.clientY - rect.top;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const onCanvasPointerMove = (e: PointerEvent) => {
    if (steerPointerId !== e.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    pointerScreenX = e.clientX - rect.left;
    pointerScreenY = e.clientY - rect.top;
  };

  const onCanvasPointerEnd = (e: PointerEvent) => {
    if (steerPointerId !== e.pointerId) return;
    steerPointerId = null;
  };

  const onDashDown = (e: PointerEvent) => {
    e.stopPropagation();
    audioManager.unlock();
    dashPointerId = e.pointerId;
    dashPressed = true;
    dashBtn.classList.add('active');
    try {
      dashBtn.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  const onDashUp = (e: PointerEvent) => {
    if (dashPointerId !== null && dashPointerId !== e.pointerId) return;
    dashPointerId = null;
    dashPressed = false;
    dashBtn.classList.remove('active');
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'shift'].includes(k)) {
      keys.add(k);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.key.toLowerCase());
  };

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerEnd);
  canvas.addEventListener('pointercancel', onCanvasPointerEnd);

  dashBtn.addEventListener('pointerdown', onDashDown);
  dashBtn.addEventListener('pointerup', onDashUp);
  dashBtn.addEventListener('pointercancel', onDashUp);

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const persistProgress = () => {
    if (engine.state.score <= 0 && engine.state.starsEarned <= 0) return;
    const res = appStore.recordSnakeRun(
      profileId,
      levelId,
      engine.state.score,
      engine.state.starsEarned,
      TOTAL_SNAKE_LEVELS
    );
    if (res.isNewHighScore) {
      achievedNewBest = true;
    }
    sessionBest = Math.max(sessionBest, engine.state.score);
  };

  backBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    persistProgress();
    onBackToMap();
  });

  muteBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    muteBtn.innerHTML = muted ? ICONS.soundOff : ICONS.soundOn;
  });

  const showToast = (contentHtml: string) => {
    toastHost.innerHTML = `<div class="milestone-toast">${contentHtml}</div>`;
    window.setTimeout(() => {
      if (!unmounted) toastHost.innerHTML = '';
    }, 2600);
  };

  const showRunSummary = () => {
    if (summaryShown || unmounted) return;
    summaryShown = true;
    persistProgress();

    const stars = engine.state.starsEarned;
    audioManager.playVictory();
    for (let i = 0; i < stars; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStar(i);
      }, 240 + i * 190);
    }

    const unlockedMax = appStore.getProfile(profileId).snake.highestUnlockedLevel;
    const canGoNext = levelId < TOTAL_SNAKE_LEVELS && unlockedMax >= levelId + 1;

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
                `<div class="victory-star">${stars >= n ? ICONS.starFilled : ICONS.starEmpty}</div>`
            )
            .join('')}
        </div>

        <div class="summary-stats">
          <div class="stat-box">
            <span class="stat-val">${engine.state.score}</span>
            <span class="stat-lbl">SCORE</span>
          </div>
          <div class="stat-box best">
            <span class="stat-val">🏆 ${sessionBest}</span>
            <span class="stat-lbl">BEST</span>
          </div>
          <div class="stat-box">
            <span class="stat-val">Lv ${engine.state.maxSnakeLevel}</span>
            <span class="stat-lbl">MAX LV</span>
          </div>
        </div>

        <div class="victory-actions">
          <button class="big-circle-btn replay" type="button" aria-label="Play Again">
            ${ICONS.replay}
          </button>
          <button class="big-circle-btn map" type="button" aria-label="Journey Map">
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

  let lastHearts = -1;
  let lastStars = -1;
  let lastPowerKey = '';
  let lastBoardKey = '';

  const updateHud = () => {
    const s = engine.state;
    const liveBest = Math.max(sessionBest, s.score);
    scoreNowEl.textContent = String(s.score);
    scoreBestEl.textContent = `🏆 ${liveBest}`;

    const pct = Math.min(100, Math.round((s.score / thresholds[2]) * 100));
    fillBar.style.width = `${pct}%`;

    // Dash ring arc (circumference ~239)
    const offset = 239 * (1 - s.dashEnergy);
    dashArc.setAttribute('stroke-dashoffset', String(offset.toFixed(1)));
    dashBtn.classList.toggle('dashing', s.player.isDashing);

    if (s.hearts !== lastHearts) {
      lastHearts = s.hearts;
      heartsEl.innerHTML = [1, 2, 3]
        .map(
          (n) =>
            `<span class="heart-icon ${n <= s.hearts ? 'full' : 'empty'}">${
              n <= s.hearts ? ICONS.heartFull : ICONS.heartEmpty
            }</span>`
        )
        .join('');
    }

    if (s.starsEarned !== lastStars) {
      lastStars = s.starsEarned;
      container.querySelectorAll<HTMLElement>('.ms-star').forEach((el) => {
        const idx = Number(el.dataset.ms);
        el.innerHTML = s.starsEarned >= idx ? ICONS.starFilled : ICONS.starEmpty;
        el.classList.toggle('earned', s.starsEarned >= idx);
      });
    }

    // Mini Top-3 Leaderboard
    const boardKey = s.leaderboard.map((e) => `${e.id}:${e.snakeLevel}`).join('|');
    if (boardKey !== lastBoardKey) {
      lastBoardKey = boardKey;
      leaderboardEl.innerHTML = s.leaderboard
        .map(
          (entry, idx) => `
            <div class="lb-row ${entry.isPlayer ? 'me' : ''}">
              <span class="lb-rank">${idx === 0 ? '👑' : idx + 1}</span>
              <span class="lb-dot" style="background:${entry.color}"></span>
              <span class="lb-lv">Lv ${entry.snakeLevel}</span>
            </div>
          `
        )
        .join('');
    }

    // Active Power-Up chips
    const p = s.player;
    const activeChips: string[] = [];
    if (p.speedTimer > 0) activeChips.push(`speed:${Math.ceil(p.speedTimer)}`);
    if (p.magnetTimer > 0) activeChips.push(`magnet:${Math.ceil(p.magnetTimer)}`);
    if (p.shieldTimer > 0) activeChips.push(`shield:${Math.ceil(p.shieldTimer)}`);
    const key = activeChips.join('|');
    if (key !== lastPowerKey) {
      lastPowerKey = key;
      powerRow.innerHTML = activeChips
        .map((chip) => {
          const [kind, secs] = chip.split(':');
          const icon = kind === 'speed' ? '⚡' : kind === 'magnet' ? '🧲' : '⭐';
          const color = kind === 'speed' ? '#FF9F1C' : kind === 'magnet' ? '#38A3F1' : '#C77DFF';
          return `<div class="active-power-chip" style="--chip-color:${color}">${icon} ${secs}</div>`;
        })
        .join('');
    }
  };

  const buildSteerInput = (): SteerInput => {
    const wantDash = dashPressed || keys.has(' ') || keys.has('shift');

    let dirX = 0;
    let dirY = 0;
    if (keys.has('arrowleft') || keys.has('a')) dirX -= 1;
    if (keys.has('arrowright') || keys.has('d')) dirX += 1;
    if (keys.has('arrowup') || keys.has('w')) dirY -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dirY += 1;

    if (dirX !== 0 || dirY !== 0) {
      return { active: false, worldX: 0, worldY: 0, dirX, dirY, dash: wantDash };
    }

    if (steerPointerId !== null) {
      const worldPt = screenToWorld(pointerScreenX, pointerScreenY, lastCam);
      return { active: true, worldX: worldPt.x, worldY: worldPt.y, dash: wantDash };
    }

    return { active: false, worldX: 0, worldY: 0, dash: wantDash };
  };

  const loop = (now: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const events = engine.step(dt, buildSteerInput());
    for (const ev of events) {
      if (ev.type === 'eat_fruit') audioManager.playEatFruit(ev.combo);
      else if (ev.type === 'bite_segment') audioManager.playBiteSegment(ev.slicedCount > 0);
      else if (ev.type === 'tail_bitten') audioManager.playTailBitten();
      else if (ev.type === 'eat_rival') audioManager.playEatRival();
      else if (ev.type === 'level_up') audioManager.playLevelUp();
      else if (ev.type === 'bump') audioManager.playBump();
      else if (ev.type === 'bounce') audioManager.playBounce();
      else if (ev.type === 'powerup') audioManager.playPowerUp();
      else if (ev.type === 'pinata_pop') audioManager.playPinataPop();
      else if (ev.type === 'dash_start') audioManager.playDash();
      else if (ev.type === 'arena_event') audioManager.playEvent();
      else if (ev.type === 'milestone') {
        audioManager.playStar(ev.stars - 1);
        persistProgress();
        if (ev.unlockedNextStage) {
          showToast(`⭐ Stage ${levelId + 1} Unlocked! Keep Going!`);
        } else {
          showToast(`${'⭐'.repeat(ev.stars)} Awesome!`);
        }
      } else if (ev.type === 'run_end') {
        showRunSummary();
      }
    }

    lastCam = renderSnakeGame(ctx, engine.state, viewWidth, viewHeight);
    updateHud();
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    persistProgress();
    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    canvas.removeEventListener('pointermove', onCanvasPointerMove);
    canvas.removeEventListener('pointerup', onCanvasPointerEnd);
    canvas.removeEventListener('pointercancel', onCanvasPointerEnd);
    dashBtn.removeEventListener('pointerdown', onDashDown);
    dashBtn.removeEventListener('pointerup', onDashUp);
    dashBtn.removeEventListener('pointercancel', onDashUp);
    window.removeEventListener('resize', resize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
