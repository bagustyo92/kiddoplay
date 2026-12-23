import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { SnakeEngine } from './engine';
import { floorCanvas } from './ground';
import { CONTROL_ICONS, LAUREL_SVG, leafNodeSvg, OBJECT_ICONS, snakeFaceSvg, snakePictureSvg } from './icons';
import { TOTAL_SNAKE_LEVELS } from './levels';
import { computeCamera, screenToWorld, SnakeRenderer, type CameraTransform } from './renderer';
import type { SteerInput } from './types';
import { getHatById, getSkinById } from './wardrobe';

const HEARTS = [1, 2, 3] as const;
const STARS = [1, 2, 3] as const;
/** Length of the energy ring in styles.css units (r = 38). */
const RING = 239;

const starRow = (earned: number): string =>
  STARS.map((n) => `<span class="sj-star">${earned >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`).join('');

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

  const starSpot = (n: number): string =>
    n === 3 ? 'calc(100% - 11px)' : `${Math.round((thresholds[n - 1] / thresholds[2]) * 100)}%`;

  container.innerHTML = `
    <div class="sj-root sj-play">
      <div class="sj-field">
        <canvas class="sj-canvas" role="img" aria-label="Snake playground"></canvas>
      </div>

      <div class="sj-hud-top">
        <button class="sj-btn" type="button" data-act="map" aria-label="Back to map">
          ${CONTROL_ICONS.map}
        </button>
        <div class="sj-plate">
          <div class="sj-hearts" role="img" aria-label="3 hearts"></div>
          <div class="sj-score">0</div>
          <div class="sj-best" role="img">
            <span class="sj-best-icon">${OBJECT_ICONS.trophy}</span><span class="sj-best-num"></span>
          </div>
          <div class="sj-vine" role="progressbar" aria-label="Stars" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0">
            <div class="sj-vine-track"><div class="sj-vine-fill"></div></div>
            ${STARS.map((n) => `<span class="sj-vine-star" data-ms="${n}" style="left: ${starSpot(n)}">${OBJECT_ICONS.starHollow}</span>`).join('')}
          </div>
        </div>
        <button class="sj-btn" type="button" data-act="sound" aria-label="Sound"></button>
      </div>

      <div class="sj-hud-bottom">
        <div class="sj-side">
          <ol class="sj-board" aria-label="Top 3"></ol>
          <div class="sj-powers"></div>
        </div>
        <button class="sj-dash" type="button" aria-label="Dash">
          <svg class="sj-dash-ring" viewBox="0 0 88 88" aria-hidden="true">
            <circle class="sj-dash-track" cx="44" cy="44" r="38"/>
            <circle class="sj-dash-arc" cx="44" cy="44" r="38" stroke-dasharray="${RING}" stroke-dashoffset="0" transform="rotate(-90 44 44)"/>
          </svg>
          <span class="sj-dash-icon">${OBJECT_ICONS.shoe}</span>
        </button>
      </div>

      <div class="sj-toast-host" role="status"></div>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const screenEl = find<HTMLElement>('.sj-play');
  const fieldEl = find<HTMLElement>('.sj-field');
  const canvas = find<HTMLCanvasElement>('.sj-canvas');
  const ctx = canvas.getContext('2d')!;
  const heartsEl = find<HTMLElement>('.sj-hearts');
  const scoreEl = find<HTMLElement>('.sj-score');
  const bestEl = find<HTMLElement>('.sj-best');
  const bestNumEl = find<HTMLElement>('.sj-best-num');
  const vineEl = find<HTMLElement>('.sj-vine');
  const vineFill = find<HTMLElement>('.sj-vine-fill');
  const boardEl = find<HTMLElement>('.sj-board');
  const powersEl = find<HTMLElement>('.sj-powers');
  const toastHost = find<HTMLElement>('.sj-toast-host');
  const mapBtn = find<HTMLButtonElement>('[data-act="map"]');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const dashBtn = find<HTMLButtonElement>('.sj-dash');
  const dashArc = find<SVGCircleElement>('.sj-dash-arc');

  const pixelRatio = () => Math.min(2, window.devicePixelRatio || 1);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let renderer = new SnakeRenderer(engine.state, getTheme() === 'dark', pixelRatio());

  let viewWidth = window.innerWidth;
  let viewHeight = window.innerHeight;
  let lastCam: CameraTransform = computeCamera(engine.state, viewWidth, viewHeight);
  let rafId = 0;
  let lastTime = performance.now();
  let summaryShown = false;
  let unmounted = false;
  let sessionBest = initialBest;
  let achievedNewBest = false;
  let releaseDialog: (() => void) | null = null;
  let paintSummary: (() => void) | null = null;
  let toastTimer = 0;

  // Independent multi-touch pointers: steering finger + optional thumb Dash!
  let steerPointerId: number | null = null;
  let pointerScreenX = 0;
  let pointerScreenY = 0;
  let dashPointerId: number | null = null;
  let dashPressed = false;

  const keys = new Set<string>();

  const resize = () => {
    viewWidth = Math.max(300, fieldEl.clientWidth || window.innerWidth);
    viewHeight = Math.max(200, fieldEl.clientHeight || window.innerHeight);
    const dpr = pixelRatio();
    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastCam = renderer.draw(ctx, engine.state, viewWidth, viewHeight, motionQuery.matches);
    paintSummary?.();
  };

  resize();
  const unsubscribeTheme = subscribeTheme((mode) => {
    renderer = new SnakeRenderer(engine.state, mode === 'dark', pixelRatio());
    resize();
  });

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
    dashBtn.dataset.pressed = '';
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
    delete dashBtn.dataset.pressed;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    // Space or Enter on a focused button belongs to that button; on the dash button it dashes.
    if (e.target instanceof HTMLButtonElement && e.target !== dashBtn && k === ' ') return;
    if (e.target === dashBtn && k === 'enter') keys.add(' ');
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' ', 'shift'].includes(k)) {
      keys.add(k);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    keys.delete(k === 'enter' ? ' ' : k);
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

  // A mouse or finger press must not leave focus behind, or Space would press the button again.
  const dropPointerFocus = (e: MouseEvent) => {
    if (e.detail > 0) (e.currentTarget as HTMLElement).blur();
  };

  mapBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    persistProgress();
    onBackToMap();
  });

  const showSound = (muted: boolean) => {
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  showSound(appStore.getState().audio.muted);

  soundBtn.addEventListener('click', (e) => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    showSound(muted);
    dropPointerFocus(e);
  });

  const showToast = (stars: number, openedStage: number | null) => {
    const opened = openedStage
      ? `<span class="sj-toast-leaf">${leafNodeSvg(true)}<b>${openedStage}</b></span><span class="sj-toast-lock">${CONTROL_ICONS.unlock}</span>`
      : '';
    toastHost.innerHTML = `
      <div class="sj-toast">
        <span class="sj-sr">${stars} stars${openedStage ? `, stage ${openedStage} open` : ''}</span>
        <span class="sj-toast-art" aria-hidden="true">${`<span class="sj-star">${OBJECT_ICONS.star}</span>`.repeat(stars)}${opened}</span>
      </div>`;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastHost.innerHTML = '';
    }, 2600);
  };

  const showRunSummary = () => {
    if (summaryShown || unmounted) return;
    summaryShown = true;
    persistProgress();

    const { starsEarned: stars, score, maxSnakeLevel, world, stage } = engine.state;
    audioManager.playVictory();
    for (let i = 0; i < stars; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStar(i);
      }, 240 + i * 190);
    }

    const unlockedMax = appStore.getProfile(profileId).snake.highestUnlockedLevel;
    const canGoNext = levelId < TOTAL_SNAKE_LEVELS && unlockedMax >= levelId + 1;

    window.clearTimeout(toastTimer);
    toastHost.innerHTML = '';
    // The dialog covers the HUD, so nothing behind it may take Tab or a tap.
    for (const el of [find<HTMLElement>('.sj-hud-top'), find<HTMLElement>('.sj-hud-bottom')]) el.inert = true;

    const overlay = document.createElement('div');
    overlay.className = 'sj-scrim';
    overlay.innerHTML = `
      <div class="sj-dialog sj-summary" role="dialog" aria-modal="true" tabindex="-1"
        aria-label="Score ${score}, ${stars} of 3 stars${achievedNewBest ? ', new best' : ''}">
        <div class="sj-summary-scene">
          <canvas class="sj-summary-floor" aria-hidden="true"></canvas>
          <div class="sj-summary-snake">${snakePictureSvg(skin, hat, 'whole', true)}</div>
        </div>
        <div class="sj-summary-stars" aria-hidden="true">${starRow(stars)}</div>
        <div class="sj-summary-score">
          ${achievedNewBest ? LAUREL_SVG : ''}<span>${score}</span>${achievedNewBest ? LAUREL_SVG : ''}
        </div>
        <div class="sj-summary-facts">
          <span class="sj-fact" role="img" aria-label="Best ${sessionBest}">
            <span class="sj-fact-icon">${OBJECT_ICONS.trophy}</span>${sessionBest}
          </span>
          <span class="sj-fact" role="img" aria-label="Snake level ${maxSnakeLevel}">
            <span class="sj-fact-icon">${snakeFaceSvg(skin.bodyColors[0])}</span>${maxSnakeLevel}
          </span>
        </div>
        <div class="sj-summary-actions">
          <button class="sj-btn sj-btn-big" type="button" data-go="map" aria-label="Map">${CONTROL_ICONS.map}</button>
          <button class="sj-btn sj-btn-big${canGoNext ? '' : ' sj-btn-main'}" type="button" data-go="replay" aria-label="Play again">${CONTROL_ICONS.replay}</button>
          ${canGoNext ? `<button class="sj-btn sj-btn-big sj-btn-main" type="button" data-go="next" aria-label="Next stage">${CONTROL_ICONS.play}</button>` : ''}
        </div>
      </div>
    `;

    const go = (name: string, action: () => void) =>
      overlay.querySelector(`[data-go="${name}"]`)?.addEventListener('click', () => {
        audioManager.playTap();
        action();
      });
    go('replay', onReplay);
    go('map', onBackToMap);
    go('next', () => onNextLevel(levelId + 1));

    screenEl.appendChild(overlay);
    const floor = overlay.querySelector<HTMLCanvasElement>('.sj-summary-floor')!;
    paintSummary = () => floorCanvas(floor, world.id, getTheme() === 'dark', stage.id);
    paintSummary();
    releaseDialog = holdFocus(overlay.querySelector<HTMLElement>('.sj-dialog')!, () => {
      audioManager.playTap();
      onBackToMap();
    });
  };

  let lastScore = -1;
  let lastBest = -1;
  let lastRing = '';
  let lastHearts = -1;
  let lastStars = -1;
  let lastPowerKey = '';
  let lastBoardKey = '';

  const updateHud = () => {
    const s = engine.state;
    if (s.score !== lastScore) {
      lastScore = s.score;
      scoreEl.textContent = String(s.score);
      vineFill.style.width = `${Math.min(100, (s.score / thresholds[2]) * 100)}%`;
    }
    const best = Math.max(sessionBest, s.score);
    if (best !== lastBest) {
      lastBest = best;
      bestNumEl.textContent = String(best);
      bestEl.setAttribute('aria-label', `Best ${best}`);
    }

    const ring = (RING * (1 - s.dashEnergy)).toFixed(1);
    if (ring !== lastRing) {
      lastRing = ring;
      dashArc.setAttribute('stroke-dashoffset', ring);
      dashBtn.classList.toggle('is-low', s.dashEnergy <= 0.14);
    }
    dashBtn.classList.toggle('is-dashing', s.player.isDashing);

    if (s.hearts !== lastHearts) {
      lastHearts = s.hearts;
      heartsEl.setAttribute('aria-label', `${s.hearts} hearts`);
      heartsEl.innerHTML = HEARTS.map(
        (n) => `<span class="sj-heart">${n <= s.hearts ? OBJECT_ICONS.heart : OBJECT_ICONS.heartHollow}</span>`
      ).join('');
    }

    if (s.starsEarned !== lastStars) {
      lastStars = s.starsEarned;
      vineEl.setAttribute('aria-valuenow', String(s.starsEarned));
      vineEl.querySelectorAll<HTMLElement>('.sj-vine-star').forEach((el) => {
        const earned = s.starsEarned >= Number(el.dataset.ms);
        if (earned === el.classList.contains('is-earned')) return;
        el.innerHTML = earned ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow;
        el.classList.toggle('is-earned', earned);
      });
    }

    const boardKey = s.leaderboard.map((e) => `${e.id}:${e.snakeLevel}`).join('|');
    if (boardKey !== lastBoardKey) {
      lastBoardKey = boardKey;
      boardEl.innerHTML = s.leaderboard
        .map(
          (entry, i) => `
            <li class="sj-rank${entry.isPlayer ? ' is-me' : ''}">
              <span class="sj-rank-crown">${i === 0 ? OBJECT_ICONS.crown : i + 1}</span>
              <span class="sj-rank-face">${snakeFaceSvg(entry.color)}</span>
              <span class="sj-rank-level">${entry.snakeLevel}</span>
            </li>`
        )
        .join('');
    }

    const p = s.player;
    const active = [
      ['speed', p.speedTimer],
      ['magnet', p.magnetTimer],
      ['shield', p.shieldTimer],
    ] as const;
    const key = active.map(([, secs]) => Math.max(0, Math.ceil(secs))).join('|');
    if (key !== lastPowerKey) {
      lastPowerKey = key;
      powersEl.innerHTML = active
        .filter(([, secs]) => secs > 0)
        .map(
          ([kind, secs]) =>
            `<span class="sj-power"><span class="sj-power-icon">${OBJECT_ICONS[kind]}</span>${Math.ceil(secs)}</span>`
        )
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
        showToast(ev.stars, ev.unlockedNextStage ? levelId + 1 : null);
      } else if (ev.type === 'run_end') {
        showRunSummary();
      }
    }

    lastCam = renderer.draw(ctx, engine.state, viewWidth, viewHeight, motionQuery.matches);
    updateHud();
    if (summaryShown && motionQuery.matches && engine.state.particles.length === 0) return;
    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    window.clearTimeout(toastTimer);
    releaseDialog?.();
    unsubscribeTheme();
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
