import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { paintFloor } from './ground';
import { CONTROL_ICONS, leafNodeSvg, OBJECT_ICONS, snakePictureSvg } from './icons';
import { drawSnake, posedSnake, wavePoints } from './snakeArt';
import type { SnakeHat, SnakeSkin } from './types';
import { getHatById, getSkinById, SNAKE_HATS, SNAKE_SKINS } from './wardrobe';

/** Seconds the preview snake slithers after opening or choosing, before it rests. */
const SLITHER = 4.5;

function swatchHtml(item: SnakeSkin | SnakeHat, kind: 'skin' | 'hat', picture: string, unlockedMax: number): string {
  const locked = unlockedMax < item.unlockAtLevel;
  const label = locked ? `${item.name}, opens at stage ${item.unlockAtLevel}` : item.name;
  return `
    <button class="sj-swatch" type="button" data-kind="${kind}" data-id="${item.id}" aria-label="${label}"
      ${locked ? 'disabled' : 'aria-pressed="false"'}>
      <span class="sj-swatch-pic">${picture}</span>
      ${
        locked
          ? `<span class="sj-swatch-lock">${CONTROL_ICONS.lock}</span><span class="sj-swatch-stage">${leafNodeSvg(true)}<b>${item.unlockAtLevel}</b></span>`
          : `<span class="sj-swatch-check">${CONTROL_ICONS.check}</span>`
      }
    </button>`;
}

export function openWardrobeModal(profileId: ProfileId, onClose: () => void): () => void {
  const chosen = () => {
    const { selectedSkinId, selectedHatId } = appStore.getProfile(profileId).snake;
    return { skin: getSkinById(selectedSkinId), hat: getHatById(selectedHatId) };
  };
  const unlockedMax = appStore.getProfile(profileId).snake.highestUnlockedLevel;
  const bare = getHatById('none');

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop sj-root sj-scrim';
  overlay.innerHTML = `
    <div class="sj-dialog sj-wardrobe" role="dialog" aria-modal="true" aria-labelledby="sj-wardrobe-title" tabindex="-1">
      <div class="sj-wardrobe-head">
        <span class="sj-wardrobe-icon">${OBJECT_ICONS.hat}</span>
        <h2 id="sj-wardrobe-title">Outfits</h2>
        <button class="sj-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <canvas class="sj-wardrobe-stage" role="img"></canvas>
      <div class="sj-swatches" role="group" aria-label="Skins">
        ${SNAKE_SKINS.map((skin) => swatchHtml(skin, 'skin', snakePictureSvg(skin, bare, 'whole'), unlockedMax)).join('')}
      </div>
      <div class="sj-swatches" role="group" aria-label="Hats"></div>
      <button class="sj-btn sj-btn-big sj-btn-main sj-wardrobe-done" type="button" data-act="done" aria-label="Done">${CONTROL_ICONS.check}</button>
    </div>
  `;

  const dialog = overlay.querySelector<HTMLElement>('.sj-dialog')!;
  const stage = overlay.querySelector<HTMLCanvasElement>('.sj-wardrobe-stage')!;
  const hatsEl = overlay.querySelector<HTMLElement>('[aria-label="Hats"]')!;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  hatsEl.innerHTML = SNAKE_HATS.map((hat) =>
    swatchHtml(hat, 'hat', snakePictureSvg(chosen().skin, hat, 'head'), unlockedMax)
  ).join('');

  let rafId = 0;
  let closed = false;
  let startedAt = performance.now();
  let happyUntil = 0;
  let floor: HTMLCanvasElement | null = null;

  const paintStage = (seconds: number) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const ctx = stage.getContext('2d');
    if (!ctx || !w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const dark = getTheme() === 'dark';
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (!floor || floor.width !== pxW || floor.height !== pxH) {
      stage.width = pxW;
      stage.height = pxH;
      floor = document.createElement('canvas');
      floor.width = pxW;
      floor.height = pxH;
      const floorCtx = floor.getContext('2d');
      floorCtx?.scale(dpr, dpr);
      if (floorCtx) paintFloor(floorCtx, 'meadow', dark, w, h, 7);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(floor, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const { skin, hat } = chosen();
    const radius = Math.min(38, h * 0.21);
    const phase = -seconds * 3.4;
    const headY = h * 0.45 + Math.sin(phase) * radius * 0.16;
    const count = Math.max(8, Math.floor((w * 0.62) / (radius * 0.62)));
    const snake = posedSnake(skin, hat, wavePoints(w * 0.8, headY, radius, count, 0, 0.62, phase), radius, 0);
    snake.happyTimer = seconds < happyUntil ? 1 : 0;
    drawSnake(ctx, snake, { time: seconds, dark, calm: motionQuery.matches, threat: null });
  };

  const frame = (now: number) => {
    if (closed) return;
    const seconds = (now - startedAt) / 1000;
    // Ease to a stop so the snake settles instead of freezing mid-wiggle.
    const t = Math.min(seconds, SLITHER);
    paintStage(t - (t * t) / (2 * SLITHER));
    if (seconds < SLITHER) rafId = requestAnimationFrame(frame);
  };

  const slither = () => {
    cancelAnimationFrame(rafId);
    startedAt = performance.now();
    if (motionQuery.matches) paintStage(0.4);
    else rafId = requestAnimationFrame(frame);
  };

  const showChoice = () => {
    const { skin, hat } = chosen();
    stage.setAttribute('aria-label', `${skin.name}, ${hat.name}`);
    overlay.querySelectorAll<HTMLButtonElement>('.sj-swatch:not(:disabled)').forEach((btn) => {
      const on = btn.dataset.id === (btn.dataset.kind === 'skin' ? skin.id : hat.id);
      btn.setAttribute('aria-pressed', String(on));
    });
    hatsEl.querySelectorAll<HTMLElement>('.sj-swatch').forEach((btn) => {
      btn.querySelector('.sj-swatch-pic')!.innerHTML = snakePictureSvg(skin, getHatById(btn.dataset.id!), 'head');
    });
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    releaseFocus();
    unsubscribeTheme();
    observer.disconnect();
    overlay.remove();
    onClose();
  };
  const closeWithTap = () => {
    audioManager.playTap();
    close();
  };

  overlay.addEventListener('click', (e) => {
    const target = e.target as Element;
    if (target === overlay || target.closest('[data-act]')) {
      closeWithTap();
      return;
    }
    const btn = target.closest<HTMLButtonElement>('.sj-swatch:not(:disabled)');
    if (!btn) return;
    const { skin, hat } = chosen();
    if (btn.dataset.kind === 'skin') {
      appStore.setSnakeCosmetics(profileId, btn.dataset.id!, hat.id);
      audioManager.playEatFruit(2);
    } else {
      appStore.setSnakeCosmetics(profileId, skin.id, btn.dataset.id!);
      audioManager.playPowerUp();
    }
    happyUntil = 0.9;
    showChoice();
    slither();
  });

  document.body.appendChild(overlay);
  showChoice();
  slither();
  const releaseFocus = holdFocus(dialog, closeWithTap);
  const unsubscribeTheme = subscribeTheme(() => {
    floor = null;
    slither();
  });
  const observer = new ResizeObserver(() => {
    if (floor && stage.clientWidth * Math.min(2, window.devicePixelRatio || 1) !== floor.width) slither();
  });
  observer.observe(stage);
  return close;
}
