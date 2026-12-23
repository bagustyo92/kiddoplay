import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme } from '../../ui/theme';
import { PIXEL_EFFECTS, PixelEffectSystem, type PaintEffectId } from './effects';
import { CONTROL_ICONS } from './icons';
import { paintBoard, paintCell, pegShapes, toneFor } from './pegs';
import { HAND, PADLOCK, TOOLS, WORLD_KITS } from './props';
import { addTool } from './renderer';
import { objectSvg } from './shapes';
import { SpriteSheet, releaseCanvas, type Sprite } from './sprites';
import { holdFocus, prefersCalm } from './ui';

const DEMO_COLORS = ['#FF595E', '#FFD93D', '#52C472', '#4EA8DE', '#9B5DE5', '#FF8FAB'];
/** Width the drag spacing of the bursts was tuned for. */
const REF_WIDTH = 320;
const TOOL_SIZE = 64;
/** Pegs already on the bench: a small wave, row counted from the bottom. */
const WAVE = [0, 1, 2, 1, 0, 0];

export function openBrushModal(profileId: ProfileId, onClose: () => void): () => void {
  const progress = () => appStore.getProfile(profileId).pixelPals;
  const activeId = () => progress().selectedEffectId as PaintEffectId;
  const { unlockedEffectIds } = progress();
  const density = Math.min(2, window.devicePixelRatio || 1);
  const calm = prefersCalm();

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop pp-veil';
  overlay.innerHTML = `
    <div class="pp-card pp-brushes" role="dialog" aria-modal="true" aria-label="Brushes" tabindex="-1">
      <div class="pp-card-head">
        <span class="pp-ico">${objectSvg(TOOLS.classic)}</span>
        <b>${unlockedEffectIds.length}/${PIXEL_EFFECTS.length}</b>
        <button class="pp-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="pp-bench">
        <canvas aria-hidden="true"></canvas>
        <span class="pp-tap" aria-hidden="true">${objectSvg(HAND)}</span>
      </div>
      <div class="pp-kit" role="group" aria-label="Brushes">
        ${PIXEL_EFFECTS.map((eff) => {
          const locked = !unlockedEffectIds.includes(eff.id);
          return `<button class="pp-tile ${locked ? 'is-locked' : ''}" type="button" data-effect="${eff.id}" aria-label="${eff.label}${locked ? ', locked' : ''}">
            <span class="pp-tile-art">${objectSvg(TOOLS[eff.id])}</span>
            ${
              locked
                ? `<span class="pp-tile-lock">${objectSvg(PADLOCK)}${eff.unlockWorldId ? objectSvg(WORLD_KITS[eff.unlockWorldId].emblem) : ''}</span>`
                : `<span class="pp-tile-check">${CONTROL_ICONS.check}</span>`
            }
          </button>`;
        }).join('')}
      </div>
    </div>`;
  document.body.appendChild(overlay);

  const bench = overlay.querySelector<HTMLElement>('.pp-bench')!;
  const canvas = overlay.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const width = bench.clientWidth;
  const height = bench.clientHeight;
  const back = document.createElement('canvas');
  for (const c of [canvas, back]) {
    c.width = Math.round(width * density);
    c.height = Math.round(height * density);
  }
  const base = back.getContext('2d')!;
  base.scale(density, density);
  const step = height / 5;
  paintBoard(base, 0, 0, width, height, step, toneFor(getTheme() === 'dark'));
  const cols = Math.floor(width / step);
  const left = (width - cols * step) / 2;
  DEMO_COLORS.slice(0, Math.max(0, Math.floor(cols / 2) - 1)).forEach((hex, i) => {
    for (const col of [i, cols - 1 - i]) paintCell(base, pegShapes(hex), left + col * step, height - (WAVE[i] + 1) * step, step);
  });

  const fx = new PixelEffectSystem(density);
  const tools = new SpriteSheet((TOOL_SIZE + 8) * 3 + 6, (TOOL_SIZE + 8) * 2 + 4, density);
  const toolArt = new Map<PaintEffectId, Sprite>();
  const toolOf = (id: PaintEffectId): Sprite => {
    const art = toolArt.get(id) ?? addTool(tools, id, TOOL_SIZE);
    toolArt.set(id, art);
    return art;
  };

  let closed = false;
  let rafId = 0;
  let noteStep = 0;
  let dragging = false;
  let last = { x: 0, y: 0 };
  let tip = { x: width / 2, y: height / 2 };

  const pick = (id: PaintEffectId) => {
    overlay.querySelectorAll<HTMLElement>('.pp-tile').forEach((tile) => {
      tile.setAttribute('aria-pressed', String(tile.dataset.effect === id));
    });
    // A first burst right away, so the child sees what this brush does.
    fx.clear();
    tip = { x: width / 2, y: height / 2 };
    fx.spawnPaintBurst(tip.x, tip.y, DEMO_COLORS[0], id, 1.2);
  };

  const burst = () => {
    last = tip;
    fx.spawnPaintBurst(tip.x, tip.y, DEMO_COLORS[noteStep % DEMO_COLORS.length], activeId(), 1.15);
    audioManager.playPaintNote(noteStep++);
  };

  const moveTip = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    tip = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audioManager.unlock();
    dragging = true;
    bench.classList.add('is-tried');
    moveTip(e);
    burst();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    moveTip(e);
    if (Math.hypot(tip.x - last.x, tip.y - last.y) >= (24 * width) / REF_WIDTH) burst();
  });
  const endDrag = () => {
    dragging = false;
  };
  for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) canvas.addEventListener(type, endDrag);

  let lastMs = performance.now();
  const tick = (now: number) => {
    fx.update(Math.min(0.05, Math.max(0, (now - lastMs) * 0.001)));
    lastMs = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(back, 0, 0);
    fx.draw(ctx);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    const sway = calm || dragging ? 0 : Math.sin(now * 0.003) * 4;
    tools.draw(ctx, toolOf(activeId()), tip.x, tip.y + sway);
    rafId = requestAnimationFrame(tick);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    freeFocus();
    fx.release();
    tools.release();
    releaseCanvas(back);
    releaseCanvas(canvas);
    overlay.remove();
    onClose();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      close();
      return;
    }
    const btn = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!btn) return;
    audioManager.unlock();
    if (btn.dataset.act === 'close') {
      audioManager.playTap();
      close();
      return;
    }
    if (btn.classList.contains('is-locked')) {
      audioManager.playWrongBoop();
      return;
    }
    const id = btn.dataset.effect as PaintEffectId;
    appStore.setPixelPalsEffect(profileId, id);
    audioManager.playColorClear();
    pick(id);
  });

  pick(activeId());
  rafId = requestAnimationFrame(tick);
  const freeFocus = holdFocus(overlay.querySelector<HTMLElement>('.pp-card')!, () => {
    audioManager.playTap();
    close();
  });
  return close;
}
