import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { PIXEL_EFFECTS, PixelEffectSystem, type PaintEffectId } from './effects';
import { getWorldTheme } from './levels';

const DEMO_COLORS = ['#FF595E', '#FFD93D', '#52C472', '#4EA8DE', '#9B5DE5', '#FF8FAB'];

export function openBrushModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop pp-modal-backdrop';

  let closed = false;
  let rafId = 0;
  let noteStep = 0;
  const fx = new PixelEffectSystem();

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    cancelAnimationFrame(rafId);
    const prog = appStore.getProfile(profileId).pixelPals;
    const unlockedSet = new Set(prog.unlockedEffectIds);
    const activeId = prog.selectedEffectId as PaintEffectId;

    overlay.innerHTML = `
      <div class="modal-card pp-brush-card" role="dialog" aria-modal="true" aria-label="Paint Brushes">
        <div class="modal-header">
          <div class="pp-modal-title-row">
            <span class="pp-modal-badge">🖌️</span>
            <span class="pp-modal-count">${prog.unlockedEffectIds.length} / ${PIXEL_EFFECTS.length}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="pp-brush-stage">
          <canvas class="pp-brush-canvas" width="320" height="128"></canvas>
          <span class="pp-brush-tap-hint">👆 ✨</span>
        </div>

        <div class="pp-brush-grid">
          ${PIXEL_EFFECTS.map((eff) => {
            const unlocked = unlockedSet.has(eff.id);
            const selected = activeId === eff.id;
            const world = eff.unlockWorldId ? getWorldTheme(eff.unlockWorldId) : null;
            return `
              <button
                class="pp-brush-tile ${unlocked ? 'unlocked' : 'locked'} ${selected ? 'selected' : ''}"
                type="button"
                data-effect="${eff.id}"
                style="--eff-bg: ${eff.softBg}; --eff-accent: ${eff.accent};"
                aria-label="${eff.label}"
              >
                <span class="pp-brush-emoji">${eff.emoji}</span>
                ${
                  unlocked
                    ? selected
                      ? '<span class="pp-brush-check">✓</span>'
                      : ''
                    : `<span class="pp-brush-lock">${ICONS.lock}</span>
                       ${world ? `<span class="pp-brush-world-badge">${world.emoji}</span>` : ''}`
                }
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    const canvas = overlay.querySelector<HTMLCanvasElement>('.pp-brush-canvas');
    const ctx = canvas?.getContext('2d');

    const burstAt = (x: number, y: number, eff: PaintEffectId) => {
      const col = DEMO_COLORS[noteStep % DEMO_COLORS.length];
      fx.spawnPaintBurst(x, y, col, eff, 1.15);
      audioManager.playPaintNote(noteStep++);
    };

    if (canvas && ctx) {
      // Seed an immediate welcoming burst so kids see the brush right away
      fx.clear();
      fx.spawnPaintBurst(160, 64, DEMO_COLORS[0], activeId, 1.2);

      let dragging = false;
      let lastX = 0;
      let lastY = 0;

      const toCanvasPos = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * canvas.width,
          y: ((e.clientY - rect.top) / rect.height) * canvas.height,
        };
      };

      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        audioManager.unlock();
        dragging = true;
        const p = toCanvasPos(e);
        lastX = p.x;
        lastY = p.y;
        burstAt(p.x, p.y, appStore.getProfile(profileId).pixelPals.selectedEffectId as PaintEffectId);
      });

      canvas.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const p = toCanvasPos(e);
        if (Math.hypot(p.x - lastX, p.y - lastY) >= 24) {
          lastX = p.x;
          lastY = p.y;
          burstAt(p.x, p.y, appStore.getProfile(profileId).pixelPals.selectedEffectId as PaintEffectId);
        }
      });

      const endDrag = () => {
        dragging = false;
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('pointerleave', endDrag);

      let lastMs = performance.now();
      const tick = (now: number) => {
        if (closed) return;
        const dt = Math.min(0.05, Math.max(0, (now - lastMs) * 0.001));
        lastMs = now;
        fx.update(dt);

        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, '#FFFDF6');
        grad.addColorStop(1, '#F1F5FF');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        fx.draw(ctx);

        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    overlay.querySelectorAll<HTMLButtonElement>('.pp-brush-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const effId = btn.dataset.effect as PaintEffectId | undefined;
        if (!effId) return;
        audioManager.unlock();
        if (!unlockedSet.has(effId)) {
          audioManager.playWrongBoop();
          return;
        }
        appStore.setPixelPalsEffect(profileId, effId);
        audioManager.playColorClear();
        render();
      });
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();
  return close;
}
