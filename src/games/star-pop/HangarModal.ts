import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { getShipById, getShotStyleById, STAR_POP_SHIPS, STAR_POP_SHOTS } from './hangar';
import { drawShipModel, drawShotProjectile } from './renderer';
import type { ShipConfig, ShotStyleConfig } from './types';

function renderShipBadgeSvg(ship: ShipConfig): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="20" fill="${ship.primaryColor}" stroke="${ship.outlineColor}" stroke-width="3"/>
    <path d="M24 8 L34 32 L24 27 L14 32 Z" fill="${ship.secondaryColor}" stroke="${ship.outlineColor}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="24" cy="22" r="5" fill="${ship.windowColor}" stroke="${ship.outlineColor}" stroke-width="2"/>
  </svg>`;
}

function renderShotBadgeSvg(shot: ShotStyleConfig): string {
  if (shot.id === 'bubble') {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="15" fill="${shot.colors[0]}" stroke="${shot.outlineColor}" stroke-width="3"/>
      <circle cx="19" cy="19" r="4.5" fill="#FFFFFF" opacity="0.85"/>
    </svg>`;
  }
  if (shot.id === 'rainbow') {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="8" y="13" width="32" height="6" rx="3" fill="#FF595E"/>
      <rect x="8" y="21" width="32" height="6" rx="3" fill="#FFD93D"/>
      <rect x="8" y="29" width="32" height="6" rx="3" fill="#4D96FF"/>
    </svg>`;
  }
  if (shot.id === 'heart') {
    return `<svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 38 C24 38 9 28 9 18 C9 12.5 13.5 9 18.5 9 C21.4 9 23.2 10.6 24 12.4 C24.8 10.6 26.6 9 29.5 9 C34.5 9 39 12.5 39 18 C39 28 24 38 24 38 Z" fill="#FF6B9D" stroke="#B81D53" stroke-width="3" stroke-linejoin="round"/>
    </svg>`;
  }
  return ICONS.starFilled;
}

export function openHangarModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  let rafId: number | null = null;

  const close = () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    const prog = appStore.getProfile(profileId).starPop;
    const earnedStars = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    const activeShip = getShipById(prog.selectedShipId);
    const activeShot = getShotStyleById(prog.selectedShotId);

    overlay.innerHTML = `
      <div class="modal-card hangar-card" role="dialog" aria-modal="true" aria-label="Ship Hangar">
        <div class="modal-header">
          <div class="hangar-title-pill">
            <span class="inline-star" style="width:28px;height:28px;">${ICONS.hangar}</span>
            <span class="inline-star">${ICONS.starFilled}</span>
            <span>${earnedStars}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="hangar-preview">
          <canvas class="hangar-canvas"></canvas>
          <div class="hangar-perk-bar">
            <span>${activeShip.perkBadge} ${activeShip.name}</span>
            <span>·</span>
            <span>${activeShot.icon} ${activeShot.shortLabel}</span>
          </div>
        </div>

        <div class="hangar-ship-grid">
          ${STAR_POP_SHIPS.map((ship) => {
            const unlocked = earnedStars >= ship.unlockAtStars;
            const selected = prog.selectedShipId === ship.id;
            return `
              <button
                class="wardrobe-swatch ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
                type="button"
                data-ship="${ship.id}"
                ${unlocked ? '' : 'disabled'}
                aria-label="${ship.name} (${ship.perkBadge})"
              >
                <span class="swatch-hat-svg">${renderShipBadgeSvg(ship)}</span>
                <span class="ship-perk-tag">${ship.perkBadge}</span>
                ${
                  unlocked
                    ? ''
                    : `<span class="swatch-lock hangar-lock">
                        ${ICONS.lock}
                        <span class="lock-star-req">⭐${ship.unlockAtStars}</span>
                      </span>`
                }
              </button>
            `;
          }).join('')}
        </div>

        <div class="hangar-shot-grid">
          ${STAR_POP_SHOTS.map((shot) => {
            const unlocked = earnedStars >= shot.unlockAtStars;
            const selected = prog.selectedShotId === shot.id;
            return `
              <button
                class="wardrobe-swatch ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
                type="button"
                data-shot="${shot.id}"
                ${unlocked ? '' : 'disabled'}
                aria-label="${shot.name}"
              >
                <span class="swatch-hat-svg">${renderShotBadgeSvg(shot)}</span>
                <span class="shot-short-tag">${shot.shortLabel}</span>
                ${
                  unlocked
                    ? ''
                    : `<span class="swatch-lock hangar-lock">
                        ${ICONS.lock}
                        <span class="lock-star-req">⭐${shot.unlockAtStars}</span>
                      </span>`
                }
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

    overlay.querySelectorAll<HTMLButtonElement>('[data-ship]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const shipId = btn.dataset.ship!;
        const current = appStore.getProfile(profileId).starPop;
        appStore.setStarPopCosmetics(profileId, shipId, current.selectedShotId);
        audioManager.playPowerUp();
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-shot]:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', () => {
        const shotId = btn.dataset.shot!;
        const current = appStore.getProfile(profileId).starPop;
        appStore.setStarPopCosmetics(profileId, current.selectedShipId, shotId);
        audioManager.playEnemyPop(3);
        render();
      });
    });

    const canvas = overlay.querySelector<HTMLCanvasElement>('.hangar-canvas');
    if (canvas) {
      startPreviewAnimation(canvas, prog.selectedShipId, prog.selectedShotId);
    }
  };

  const startPreviewAnimation = (
    canvas: HTMLCanvasElement,
    shipId: string,
    shotId: string
  ) => {
    const ship = getShipById(shipId);
    const shot = getShotStyleById(shotId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(260, rect.width || 320);
    const h = Math.max(120, rect.height || 136);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    let t = 0;
    const drawFrame = () => {
      t += 0.032;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Cosmic preview backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#32267A');
      grad.addColorStop(1, '#6852C9');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Scrolling twinkling stars
      for (let i = 0; i < 18; i++) {
        const sx = (i * 53 + 17) % w;
        const sy = ((i * 39 + t * 55) % (h + 12)) - 6;
        ctx.fillStyle = i % 3 === 0 ? '#FFE66D' : '#FFFFFF';
        ctx.globalAlpha = 0.5 + 0.45 * Math.sin(t * 3 + i);
        ctx.beginPath();
        ctx.arc(sx, sy, i % 4 === 0 ? 2.4 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const shipX = w * 0.5 + Math.sin(t * 1.4) * 32;
      const shipY = h * 0.53;
      const tilt = Math.cos(t * 1.4) * 0.65;

      // Demo shots flying up showcasing each weapon's unique pattern!
      for (let i = 0; i < 3; i++) {
        const progress = (t * (shot.id === 'rainbow' ? 2.5 : 1.7) + i * 0.33) % 1;
        const py = shipY - 24 - progress * (h * 0.56);
        let px = shipX;
        if (shot.id === 'starlight') {
          px = shipX + (i - 1) * progress * 34;
        } else if (shot.id === 'bubble') {
          px = shipX + (i - 1) * 14 + Math.sin(progress * 10 + i * 2) * 14;
        } else if (shot.id === 'rainbow') {
          px = shipX + (i - 1) * 14;
        } else {
          // Heart Homing curves inward toward top center!
          px = shipX + (i - 1) * Math.sin(progress * Math.PI) * 38;
        }
        drawShotProjectile(ctx, shot, px, py, 8.5, i, t);
      }

      drawShipModel(ctx, ship, shipX, shipY, 0.92, tilt, t);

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
