import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import { getShipById, getShotStyleById, STAR_POP_SHIPS, STAR_POP_SHOTS } from './hangar';
import {
  CONTROL_ICONS,
  OBJECT_ICONS,
  perkBadgeHtml,
  shipPictureSvg,
  SHOT_LABEL,
  shotIconSvg,
} from './icons';
import { drawShipModel } from './shipArt';
import { drawShotProjectile } from './sprites';
import type { ShipConfig, ShotStyleConfig } from './types';

/** Seconds the test-chamber ship banks and fires after opening or picking an item, then settles. */
const DEMO_SECS = 4.5;

function shipSwatchHtml(ship: ShipConfig, earnedStars: number): string {
  const locked = earnedStars < ship.unlockAtStars;
  const perk = perkBadgeHtml(ship.perk);
  const label = locked
    ? `${ship.name}, unlocks at ${ship.unlockAtStars} stars`
    : `${ship.name}, ${perk.label}`;

  return `
    <button
      class="sp-swatch"
      type="button"
      data-kind="ship"
      data-id="${ship.id}"
      aria-label="${label}"
      ${locked ? 'disabled' : 'aria-pressed="false"'}
    >
      <span class="sp-swatch-pic">${shipPictureSvg(ship)}</span>
      <span class="sp-swatch-perk" aria-hidden="true">
        <span class="sp-perk-icon">${perk.icon}</span>
        ${perk.num ? `<b>${perk.num}</b>` : ''}
      </span>
      ${
        locked
          ? `<span class="sp-swatch-lock">${CONTROL_ICONS.lock}</span>
             <span class="sp-swatch-req" aria-hidden="true">
               <span class="sp-star">${OBJECT_ICONS.star}</span><b>${ship.unlockAtStars}</b>
             </span>`
          : `<span class="sp-swatch-check">${CONTROL_ICONS.check}</span>`
      }
    </button>`;
}

function shotSwatchHtml(shot: ShotStyleConfig, earnedStars: number): string {
  const locked = earnedStars < shot.unlockAtStars;
  const label = locked ? `${shot.name}, unlocks at ${shot.unlockAtStars} stars` : shot.name;

  return `
    <button
      class="sp-swatch sp-swatch-shot"
      type="button"
      data-kind="shot"
      data-id="${shot.id}"
      aria-label="${label}"
      ${locked ? 'disabled' : 'aria-pressed="false"'}
    >
      <span class="sp-swatch-shot-icon">${shotIconSvg(shot.id)}</span>
      <span class="sp-swatch-label">${SHOT_LABEL[shot.id]}</span>
      ${
        locked
          ? `<span class="sp-swatch-lock">${CONTROL_ICONS.lock}</span>
             <span class="sp-swatch-req" aria-hidden="true">
               <span class="sp-star">${OBJECT_ICONS.star}</span><b>${shot.unlockAtStars}</b>
             </span>`
          : `<span class="sp-swatch-check">${CONTROL_ICONS.check}</span>`
      }
    </button>`;
}

export function openHangarModal(profileId: ProfileId, onClose: () => void): () => void {
  const chosen = () => {
    const prog = appStore.getProfile(profileId).starPop;
    return {
      ship: getShipById(prog.selectedShipId),
      shot: getShotStyleById(prog.selectedShotId),
      earnedStars: Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0),
    };
  };

  const { earnedStars } = chosen();

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop sp-root sp-scrim';
  overlay.innerHTML = `
    <div
      class="sp-dialog sp-hangar"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-hangar-title"
      tabindex="-1"
    >
      <div class="sp-hangar-head">
        <span class="sp-hangar-icon">${OBJECT_ICONS.hangar}</span>
        <h2 id="sp-hangar-title">Hangar</h2>
        <span class="sp-hangar-stars" role="img" aria-label="${earnedStars} stars">
          <span class="sp-star">${OBJECT_ICONS.star}</span>${earnedStars}
        </span>
        <button class="sp-btn" type="button" data-act="close" aria-label="Close">
          ${CONTROL_ICONS.close}
        </button>
      </div>

      <div class="sp-hangar-deck">
        <canvas class="sp-hangar-stage" role="img"></canvas>
        <div class="sp-hangar-readout" aria-live="polite"></div>
      </div>

      <div class="sp-ship-grid" role="group" aria-label="Ships">
        ${STAR_POP_SHIPS.map((ship) => shipSwatchHtml(ship, earnedStars)).join('')}
      </div>

      <div class="sp-shot-grid" role="group" aria-label="Shots">
        ${STAR_POP_SHOTS.map((shot) => shotSwatchHtml(shot, earnedStars)).join('')}
      </div>

      <button
        class="sp-btn sp-btn-big sp-btn-main sp-hangar-done"
        type="button"
        data-act="done"
        aria-label="Done"
      >
        ${CONTROL_ICONS.check}
      </button>
    </div>
  `;

  const dialog = overlay.querySelector<HTMLElement>('.sp-dialog')!;
  const stage = overlay.querySelector<HTMLCanvasElement>('.sp-hangar-stage')!;
  const readoutEl = overlay.querySelector<HTMLElement>('.sp-hangar-readout')!;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rafId = 0;
  let closed = false;
  let startedAt = performance.now();

  const paintStage = (seconds: number, calm: boolean) => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const ctx = stage.getContext('2d');
    if (!ctx || !w || !h) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pxW = Math.round(w * dpr);
    const pxH = Math.round(h * dpr);
    if (stage.width !== pxW || stage.height !== pxH) {
      stage.width = pxW;
      stage.height = pxH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Dark deep-space firing bay (readable in both Light and Dark themes)
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#131A3C');
    bg.addColorStop(1, '#223169');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle cockpit targeting dial ring behind the test ship
    const dialR = Math.min(w * 0.24, h * 0.42);
    const cx = w * 0.5;
    const cy = h * 0.52;
    ctx.save();
    ctx.strokeStyle = 'rgba(124, 152, 214, 0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, dialR, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const major = i % 3 === 0;
      const rIn = dialR - (major ? 7 : 4);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * dialR, cy + Math.sin(a) * dialR);
      ctx.stroke();
    }
    ctx.restore();

    // Starfield
    for (let i = 0; i < 20; i++) {
      const sx = (i * 59 + 19) % w;
      const sy = ((i * 41 + (calm ? 0 : seconds * 44)) % (h + 10)) - 5;
      ctx.fillStyle = i % 3 === 0 ? '#FFC65C' : '#F2F4FF';
      ctx.globalAlpha = calm ? 0.65 : 0.45 + 0.4 * Math.sin(seconds * 2.8 + i);
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 2.2 : 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const { ship, shot } = chosen();
    const sway = calm ? 0 : Math.sin(seconds * 1.9) * Math.min(34, w * 0.1);
    const tilt = calm ? 0 : Math.cos(seconds * 1.9) * 0.48;
    const shipX = cx + sway;
    const shipY = h * 0.66;

    // Showcase the selected shot pattern above the ship
    const count = 3;
    for (let i = 0; i < count; i++) {
      const progress = calm
        ? 0.28 + i * 0.24
        : (seconds * (shot.id === 'rainbow' ? 1.55 : shot.id === 'lightning' ? 1.7 : 1.15) + i * 0.33) % 1;
      const py = shipY - 26 - progress * (h * 0.56);
      let px = shipX;
      if (shot.id === 'starlight') {
        px = shipX + (i - 1) * progress * 34;
        drawShotProjectile(ctx, shot, px, py, 8, i, seconds);
      } else if (shot.id === 'bubble') {
        px = shipX + (i - 1) * 14 + Math.sin(progress * 9 + i * 2) * 12;
        drawShotProjectile(ctx, shot, px, py, 8, i, seconds);
      } else if (shot.id === 'rainbow') {
        px = shipX + (i - 1) * 15;
        drawShotProjectile(ctx, shot, px, py, 8, i, seconds);
      } else if (shot.id === 'heart') {
        px = shipX + (i - 1) * Math.sin(progress * Math.PI) * 34;
        drawShotProjectile(ctx, shot, px, py, 8, i, seconds);
      } else if (shot.id === 'lightning') {
        const zig = calm ? (i - 1) * 20 : Math.sin(seconds * 22 + i * 2.5) * 9;
        px = shipX + (i - 1) * 28 + zig;
        drawShotProjectile(ctx, shot, px, py, 8, i, seconds, { angle: -Math.PI / 2 });
        if (i === 1 && (calm || Math.sin(seconds * 16) > -0.1)) {
          const targetX = shipX - 28 + (calm ? 0 : Math.sin(seconds * 22) * 9);
          const targetY = py - 10;
          ctx.save();
          ctx.strokeStyle = '#48CAE4';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo((px + targetX) * 0.5, py - 12);
          ctx.lineTo(targetX, targetY);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.restore();
        }
      } else if (shot.id === 'boomerang') {
        const dir = i === 0 ? -1 : i === 2 ? 1 : 0;
        const arcOffset = dir !== 0 ? Math.sin(progress * Math.PI * 1.15) * dir * 48 : Math.sin(progress * Math.PI * 2) * 20;
        px = shipX + arcOffset;
        const by = shipY - 26 - Math.sin(Math.min(1, progress * 1.05) * Math.PI * 0.85) * (h * 0.54);
        drawShotProjectile(ctx, shot, px, by, 8.5, i, seconds, {
          spin: calm ? i * 0.9 : seconds * 14 * (dir || 1) + i * 1.3,
        });
      } else {
        // firework: rising rocket bursting into colorful radiating sparks near apex
        const fan = (i - 1) * 0.22;
        const travel = Math.min(progress, 0.72) / 0.72;
        px = shipX + Math.sin(fan) * travel * (h * 0.62);
        const ry = shipY - 24 - Math.cos(fan) * travel * (h * 0.52);
        if (progress < 0.72) {
          drawShotProjectile(ctx, shot, px, ry, 8, i, seconds, {
            angle: -Math.PI / 2 + fan,
          });
        } else {
          const burst = (progress - 0.72) / 0.28;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - burst);
          ctx.strokeStyle = '#FFD93D';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(px, ry, 6 + burst * 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2 + i * 0.4;
            const sr = 8 + burst * 26;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - burst * 0.85);
            drawShotProjectile(
              ctx,
              shot,
              px + Math.cos(ang) * sr,
              ry + Math.sin(ang) * sr,
              4.8,
              k,
              seconds,
              { isShrapnel: true }
            );
            ctx.restore();
          }
        }
      }
    }

    drawShipModel(ctx, ship, shipX, shipY, Math.min(0.95, h / 145), tilt, calm ? 0.3 : seconds);
  };

  const frame = (now: number) => {
    if (closed) return;
    const elapsed = (now - startedAt) / 1000;
    const t = Math.min(elapsed, DEMO_SECS);
    // Ease smoothly into a calm hover instead of running an endless loop.
    const eased = t - (t * t) / (2 * DEMO_SECS);
    paintStage(eased, false);
    if (elapsed < DEMO_SECS) rafId = requestAnimationFrame(frame);
  };

  const playDemo = () => {
    cancelAnimationFrame(rafId);
    startedAt = performance.now();
    if (motionQuery.matches) paintStage(0.35, true);
    else rafId = requestAnimationFrame(frame);
  };

  const syncSelection = () => {
    const { ship, shot } = chosen();
    const perk = perkBadgeHtml(ship.perk);
    stage.setAttribute('aria-label', `${ship.name}, ${shot.name}`);
    readoutEl.innerHTML = `
      <span class="sp-readout-item">
        <span class="sp-perk-icon">${perk.icon}</span>
        <span>${ship.name}${perk.num ? ` ${perk.num}` : ''}</span>
      </span>
      <span class="sp-readout-item">
        <span class="sp-perk-icon">${shotIconSvg(shot.id)}</span>
        <span>${shot.name}</span>
      </span>
    `;
    overlay.querySelectorAll<HTMLButtonElement>('.sp-swatch:not(:disabled)').forEach((btn) => {
      const on = btn.dataset.id === (btn.dataset.kind === 'ship' ? ship.id : shot.id);
      btn.setAttribute('aria-pressed', String(on));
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
    const btn = target.closest<HTMLButtonElement>('.sp-swatch:not(:disabled)');
    if (!btn) return;
    const { ship, shot } = chosen();
    if (btn.dataset.kind === 'ship') {
      appStore.setStarPopCosmetics(profileId, btn.dataset.id!, shot.id);
      audioManager.playPowerUp();
    } else {
      appStore.setStarPopCosmetics(profileId, ship.id, btn.dataset.id!);
      audioManager.playEnemyPop(3);
    }
    syncSelection();
    playDemo();
  });

  document.body.appendChild(overlay);
  syncSelection();
  playDemo();

  const releaseFocus = holdFocus(dialog, closeWithTap);
  const unsubscribeTheme = subscribeTheme(() => playDemo());
  const observer = new ResizeObserver(() => playDemo());
  observer.observe(stage);

  return close;
}
