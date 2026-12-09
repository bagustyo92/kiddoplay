import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { drawHat } from './renderer';
import type { SnakeHat } from './types';
import { getHatById, getSkinById, SNAKE_HATS, SNAKE_SKINS } from './wardrobe';

export function openWardrobeModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  let rafId: number | null = null;

  const close = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const renderHatSwatchSvg = (hat: SnakeHat): string => {
    if (hat.kind === 'none') {
      return `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="14" fill="none" stroke="#9AA5B1" stroke-width="4"/><path d="M14 14 L34 34" stroke="#9AA5B1" stroke-width="4" stroke-linecap="round"/></svg>`;
    }
    if (hat.kind === 'sunhat') {
      return `<svg viewBox="0 0 48 48"><ellipse cx="24" cy="28" rx="20" ry="9" fill="#FFE082" stroke="#D98B00" stroke-width="3"/><path d="M13 26 C13 13 35 13 35 26 Z" fill="#FFE082" stroke="#D98B00" stroke-width="3"/><rect x="13" y="21" width="22" height="5" rx="2" fill="#FF7EB6"/></svg>`;
    }
    if (hat.kind === 'bow') {
      return `<svg viewBox="0 0 48 48"><ellipse cx="15" cy="24" rx="10" ry="8" fill="#FF5D8F" stroke="#B81D53" stroke-width="2.5"/><ellipse cx="33" cy="24" rx="10" ry="8" fill="#FF5D8F" stroke="#B81D53" stroke-width="2.5"/><circle cx="24" cy="24" r="6" fill="#FFD93D" stroke="#B81D53" stroke-width="2.5"/></svg>`;
    }
    if (hat.kind === 'party') {
      return `<svg viewBox="0 0 48 48"><path d="M12 38 L24 10 L36 38 Z" fill="#4D96FF" stroke="#1D5BB8" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="10" r="5" fill="#FFD93D"/></svg>`;
    }
    if (hat.kind === 'crown') {
      return ICONS.crown;
    }
    return `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="17" fill="#D9F5FF" stroke="#48BFE3" stroke-width="3.5"/><path d="M15 17 Q24 11 33 17" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/></svg>`;
  };

  const render = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const prog = appStore.getProfile(profileId).snake;
    const unlockedMax = prog.highestUnlockedLevel;

    overlay.innerHTML = `
      <div class="modal-card wardrobe-card" role="dialog" aria-modal="true" aria-label="Snake Outfits">
        <div class="modal-header">
          <span class="inline-star" style="width:32px;height:32px;">${ICONS.wardrobe}</span>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="wardrobe-preview">
          <canvas class="wardrobe-canvas"></canvas>
        </div>

        <div class="wardrobe-grid">
          ${SNAKE_SKINS.map((skin) => {
            const unlocked = unlockedMax >= skin.unlockAtLevel;
            const selected = prog.selectedSkinId === skin.id;
            const bg =
              skin.pattern === 'rainbow'
                ? 'linear-gradient(135deg, #FF6B6B, #FFD93D, #6BCB77, #4D96FF, #C77DFF)'
                : `linear-gradient(135deg, ${skin.bodyColors[0]}, ${skin.bodyColors[1] ?? skin.bodyColors[0]})`;

            return `
              <button
                class="wardrobe-swatch ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
                type="button"
                data-skin="${skin.id}"
                ${unlocked ? '' : 'disabled'}
                aria-label="${skin.name}"
              >
                <span class="swatch-dot" style="background: ${bg}; border-color: ${skin.outlineColor};"></span>
                ${unlocked ? '' : `<span class="swatch-lock">${ICONS.lock}</span>`}
              </button>
            `;
          }).join('')}
        </div>

        <div class="wardrobe-grid">
          ${SNAKE_HATS.map((hat) => {
            const unlocked = unlockedMax >= hat.unlockAtLevel;
            const selected = prog.selectedHatId === hat.id;
            return `
              <button
                class="wardrobe-swatch ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
                type="button"
                data-hat="${hat.id}"
                ${unlocked ? '' : 'disabled'}
                aria-label="${hat.name}"
              >
                <span class="swatch-hat-svg">${renderHatSwatchSvg(hat)}</span>
                ${unlocked ? '' : `<span class="swatch-lock">${ICONS.lock}</span>`}
              </button>
            `;
          }).join('')}
        </div>

        <div style="display:flex;justify-content:center;">
          <button class="pill-btn done-btn" type="button" style="min-width:160px;">✓</button>
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', close);
    overlay.querySelector('.done-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-skin]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skinId = btn.dataset.skin!;
        const current = appStore.getProfile(profileId).snake;
        appStore.setSnakeCosmetics(profileId, skinId, current.selectedHatId);
        audioManager.playEatFruit(2);
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-hat]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hatId = btn.dataset.hat!;
        const current = appStore.getProfile(profileId).snake;
        appStore.setSnakeCosmetics(profileId, current.selectedSkinId, hatId);
        audioManager.playPowerUp();
        render();
      });
    });

    const canvas = overlay.querySelector<HTMLCanvasElement>('.wardrobe-canvas');
    if (canvas) {
      startPreviewAnimation(canvas, prog.selectedSkinId, prog.selectedHatId);
    }
  };

  const startPreviewAnimation = (
    canvas: HTMLCanvasElement,
    skinId: string,
    hatId: string
  ) => {
    const skin = getSkinById(skinId);
    const hat = getHatById(hatId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, rect.width || 320);
    const h = Math.max(110, rect.height || 130);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    let t = 0;
    const drawFrame = () => {
      t += 0.04;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const segCount = 8;
      const headX = w * 0.66;
      const headY = h * 0.54 + Math.sin(t * 1.4) * 5;
      const headR = 26;

      // Body segments wiggling happily
      for (let i = segCount - 1; i >= 1; i--) {
        const sx = headX - i * 19;
        const sy = h * 0.54 + Math.sin(t * 1.4 - i * 0.6) * 8;
        const r = headR * Math.max(0.55, 1 - i * 0.06);
        ctx.fillStyle = skin.bodyColors[i % skin.bodyColors.length];
        ctx.strokeStyle = skin.outlineColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Head
      ctx.save();
      ctx.translate(headX, headY);
      ctx.fillStyle = skin.bodyColors[0];
      ctx.strokeStyle = skin.outlineColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, headR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cheeks
      ctx.fillStyle = skin.cheekColor;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(4, -14, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.ellipse(4, 14, 5, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Eyes
      for (const sign of [-1, 1]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = skin.outlineColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(7, sign * 10, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#233240';
        ctx.beginPath();
        ctx.arc(9.5, sign * 10, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(8.5, sign * 10 - 1.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smile
      ctx.strokeStyle = skin.outlineColor;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(10, 0, 7, -0.7, 0.7);
      ctx.stroke();

      if (hat.kind !== 'none') {
        drawHat(ctx, hat, headR);
      }

      ctx.restore();
      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();
  return close;
}
