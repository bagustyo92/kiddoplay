import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { holdFocus } from './dialog';
import {
  getTurboCarById,
  getTurboPaintById,
  getTurboTrailById,
  TURBO_CARS,
  TURBO_PAINTS,
  TURBO_TRAILS,
} from './garage';
import {
  CONTROL_ICONS,
  OBJECT_ICONS,
  renderCarIllustrationSvg,
  renderPaintRoundelSvg,
  renderTrailIconSvg,
} from './icons';
import type { TurboCarShape, TurboPaintDef, TurboTrailDef } from './types';

/** Seconds the preview car cruises on the paddock strip before settling to a calm rest. */
const CRUISE_SECONDS = 4.5;

interface ConfettiBit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawSpokeWheel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, spin: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#262B33';
  ctx.strokeStyle = '#12151A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F4F5F2';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(spin);
  ctx.strokeStyle = '#C62F2F';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, 0);
    ctx.lineTo(r * 0.36, 0);
    ctx.stroke();
    ctx.rotate(Math.PI / 3);
  }
  ctx.restore();
}

function paintCanvasCar(
  ctx: CanvasRenderingContext2D,
  shape: TurboCarShape,
  paint: TurboPaintDef,
  detail: string,
  cx: number,
  cy: number,
  scale: number,
  spin: number,
  dark: boolean
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(22, 25, 29, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 32, 44, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Warm headlight cone in dark mode
  if (dark) {
    const beam = ctx.createLinearGradient(34, 6, 118, 6);
    beam.addColorStop(0, 'rgba(255, 232, 130, 0.42)');
    beam.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(36, 2);
    ctx.lineTo(118, -16);
    ctx.lineTo(118, 28);
    ctx.lineTo(36, 14);
    ctx.closePath();
    ctx.fill();
  }

  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const { body, accent, trim } = paint;

  if (shape === 'fire_truck') {
    drawRoundedRect(ctx, -40, -6, 76, 28, 7);
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, 8, -20, 28, 22, 6);
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, 14, -15, 16, 11, 3);
    ctx.fillStyle = '#C9EEFF';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -36, -14, 40, 6, 2.5);
    ctx.fillStyle = detail;
    ctx.strokeStyle = '#7A4B00';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, 18, -25, 10, 5, 2);
    ctx.fillStyle = '#3FA9FF';
    ctx.strokeStyle = '#174A7A';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -34, 7, 36, 5, 2.5);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSpokeWheel(ctx, -22, 23, 11, spin);
    drawSpokeWheel(ctx, 22, 23, 11, spin);
  } else if (shape === 'monster') {
    drawRoundedRect(ctx, -28, 4, 56, 8, 3);
    ctx.fillStyle = detail;
    ctx.strokeStyle = '#16191D';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -34, -15, 68, 22, 7);
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-20, -15);
    ctx.lineTo(-12, -28);
    ctx.lineTo(14, -28);
    ctx.lineTo(22, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, -17);
    ctx.lineTo(-6, -24);
    ctx.lineTo(10, -24);
    ctx.lineTo(14, -17);
    ctx.closePath();
    ctx.fillStyle = '#C9EEFF';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -28, -5, 56, 5, 2.5);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSpokeWheel(ctx, -22, 18, 15.5, spin);
    drawSpokeWheel(ctx, 22, 18, 15.5, spin);
  } else if (shape === 'police') {
    drawRoundedRect(ctx, -42, -2, 84, 24, 9);
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-24, -2);
    ctx.lineTo(-14, -18);
    ctx.lineTo(14, -18);
    ctx.lineTo(24, -2);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-9, -13);
    ctx.lineTo(9, -13);
    ctx.lineTo(14, -4);
    ctx.closePath();
    ctx.fillStyle = '#C9EEFF';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -9, -24, 9, 6, 2);
    ctx.fillStyle = '#D93832';
    ctx.strokeStyle = '#6E1512';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, 0, -24, 9, 6, 2);
    ctx.fillStyle = detail;
    ctx.strokeStyle = '#174A7A';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -36, 7, 72, 5, 2.5);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSpokeWheel(ctx, -24, 22, 11, spin);
    drawSpokeWheel(ctx, 24, 22, 11, spin);
  } else if (shape === 'van') {
    drawRoundedRect(ctx, -38, -16, 76, 38, 10);
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -30, -8, 30, 14, 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, 10, -8, 20, 13, 4);
    ctx.fillStyle = '#C9EEFF';
    ctx.fill();
    ctx.stroke();

    // Ice cream cone on roof
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.lineTo(-10, -32);
    ctx.lineTo(-2, -16);
    ctx.closePath();
    ctx.fillStyle = '#F2C47A';
    ctx.strokeStyle = '#7A4B00';
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-10, -29, 7, 0, Math.PI * 2);
    ctx.fillStyle = detail;
    ctx.strokeStyle = '#8C2C5E';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -34, 12, 68, 4.5, 2.2);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSpokeWheel(ctx, -22, 23, 10.5, spin);
    drawSpokeWheel(ctx, 22, 23, 10.5, spin);
  } else if (shape === 'rocket') {
    // Rear tail fins
    ctx.fillStyle = detail;
    ctx.strokeStyle = '#7A3600';
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.lineTo(-42, -23);
    ctx.lineTo(-18, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-28, 16);
    ctx.lineTo(-42, 28);
    ctx.lineTo(-18, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Booster flame
    ctx.fillStyle = '#FFC72C';
    ctx.strokeStyle = '#8A4800';
    ctx.beginPath();
    ctx.moveTo(-38, -2);
    ctx.lineTo(-52, -7);
    ctx.lineTo(-47, 4);
    ctx.lineTo(-52, 15);
    ctx.lineTo(-38, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fuselage
    ctx.beginPath();
    ctx.moveTo(-38, 4);
    ctx.quadraticCurveTo(-38, -12, -12, -13);
    ctx.lineTo(20, -13);
    ctx.quadraticCurveTo(44, -9, 44, 4);
    ctx.quadraticCurveTo(44, 17, 20, 19);
    ctx.lineTo(-22, 19);
    ctx.quadraticCurveTo(-38, 19, -38, 4);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(8, -4, 14, 7.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#C9EEFF';
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -20, 8, 48, 5, 2.5);
    ctx.fillStyle = accent;
    ctx.fill();

    drawSpokeWheel(ctx, -20, 22, 9.5, spin);
    drawSpokeWheel(ctx, 22, 22, 9.5, spin);
  } else {
    // Classic race kart with #1 roundel
    drawRoundedRect(ctx, -44, -14, 18, 7, 3);
    ctx.fillStyle = accent;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = trim;
    ctx.fillRect(-37, -7, 5, 11);

    ctx.beginPath();
    ctx.moveTo(-38, 12);
    ctx.quadraticCurveTo(-38, -5, -14, -7);
    ctx.lineTo(16, -7);
    ctx.quadraticCurveTo(36, -5, 42, 8);
    ctx.lineTo(44, 16);
    ctx.quadraticCurveTo(44, 21, 38, 21);
    ctx.lineTo(-32, 21);
    ctx.quadraticCurveTo(-38, 21, -38, 12);
    ctx.closePath();
    ctx.fillStyle = body;
    ctx.strokeStyle = trim;
    ctx.fill();
    ctx.stroke();

    drawRoundedRect(ctx, -28, 6, 62, 6, 3);
    ctx.fillStyle = accent;
    ctx.fill();

    // Cream #1 number roundel on nose
    ctx.beginPath();
    ctx.arc(8, -1, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = trim;
    ctx.font = '700 13px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 8, 0);

    drawSpokeWheel(ctx, -22, 22, 12, spin);
    drawSpokeWheel(ctx, 24, 22, 12, spin);
  }

  ctx.restore();
}

function paintTrailBehindCar(
  ctx: CanvasRenderingContext2D,
  trail: TurboTrailDef,
  carX: number,
  roadY: number,
  phase: number
): void {
  ctx.save();
  const tailX = carX - 54;
  if (trail.kind === 'ribbon') {
    trail.colors.forEach((col, i) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const baseY = roadY - 2 + (i - 2.5) * 4.2;
      for (let k = 0; k <= 8; k++) {
        const px = tailX - k * 14;
        const py = baseY + Math.sin(phase * 5 + k * 0.7 + i * 0.4) * 3.5;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
  } else if (trail.kind === 'bubbles') {
    for (let i = 0; i < 7; i++) {
      const dist = ((phase * 48 + i * 19) % 126);
      const bx = tailX - dist;
      const by = roadY - 4 + Math.sin(phase * 4 + i * 1.6) * 10 - dist * 0.08;
      const r = 4.5 + (i % 3) * 2.2;
      ctx.fillStyle = trail.colors[i % trail.colors.length];
      ctx.strokeStyle = '#1F6D94';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (trail.kind === 'stars') {
    for (let i = 0; i < 6; i++) {
      const dist = ((phase * 52 + i * 21) % 124);
      const sx = tailX - dist;
      const sy = roadY - 4 + Math.cos(phase * 4 + i * 1.4) * 10;
      const r = 6 + (i % 2) * 2.5;
      ctx.fillStyle = trail.colors[i % trail.colors.length];
      ctx.strokeStyle = '#7A4B00';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const rad = p % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (p * Math.PI) / 5 + phase * 1.5;
        const px = sx + Math.cos(a) * rad;
        const py = sy + Math.sin(a) * rad;
        if (p === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 7; i++) {
      const dist = ((phase * 64 + i * 18) % 122);
      const x1 = tailX - dist;
      const y1 = roadY - 2 + Math.sin(i * 2.1) * 11;
      ctx.strokeStyle = trail.colors[i % trail.colors.length];
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 15, y1 + (i % 2 === 0 ? -4 : 4));
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function openTurboGarageModal(profileId: ProfileId, onClose: () => void): () => void {
  const readProg = () => appStore.getProfile(profileId).turbo;

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop tt-root tt-scrim';
  overlay.innerHTML = `
    <div class="tt-dialog tt-garage" role="dialog" aria-modal="true" aria-labelledby="tt-garage-title" tabindex="-1">
      <div class="tt-garage-head">
        <span class="tt-garage-head-ico">${OBJECT_ICONS.helmet}</span>
        <h2 id="tt-garage-title">Garage</h2>
        <div class="tt-garage-meta">
          <span class="tt-garage-pill tt-garage-count" role="img">
            <span class="tt-garage-pill-ico">${OBJECT_ICONS.garageCar}</span>
            <span class="tt-garage-count-val"></span>
          </span>
          <span class="tt-garage-pill tt-garage-coins" role="img">
            <span class="tt-garage-pill-ico">${OBJECT_ICONS.coin}</span>
            <span class="tt-garage-coin-val"></span>
          </span>
        </div>
        <button class="tt-btn" type="button" data-act="close" aria-label="Close">
          ${CONTROL_ICONS.close}
        </button>
      </div>

      <div class="tt-garage-stage-wrap">
        <canvas class="tt-garage-stage" role="img"></canvas>
        <div class="tt-stage-driver" aria-hidden="true">${renderAvatarSvg(profileId)}</div>
      </div>

      <div class="tt-garage-group">
        <span class="tt-garage-group-ico" aria-hidden="true">${OBJECT_ICONS.garageCar}</span>
        <div class="tt-car-grid" role="group" aria-label="Cars">
          ${TURBO_CARS.map(
            (car) => `
              <button class="tt-car-tile" type="button" data-car-id="${car.id}">
                <span class="tt-car-tile-art"></span>
                <span class="tt-car-tile-price" hidden>
                  <span class="tt-price-coin">${OBJECT_ICONS.coin}</span>
                  <span>${car.price}</span>
                </span>
                <span class="tt-tile-lock" hidden>${CONTROL_ICONS.lock}</span>
                <span class="tt-tile-check" hidden>${CONTROL_ICONS.check}</span>
              </button>
            `
          ).join('')}
        </div>
      </div>

      <div class="tt-garage-group">
        <span class="tt-garage-group-ico" aria-hidden="true">${OBJECT_ICONS.paint}</span>
        <div class="tt-paint-grid" role="group" aria-label="Paint">
          ${TURBO_PAINTS.map(
            (paint) => `
              <button class="tt-paint-swatch" type="button" data-paint-id="${paint.id}" aria-label="${paint.name}" aria-pressed="false">
                <span class="tt-paint-art">${renderPaintRoundelSvg(paint.id)}</span>
                <span class="tt-swatch-check">${CONTROL_ICONS.check}</span>
              </button>
            `
          ).join('')}
        </div>
      </div>

      <div class="tt-garage-group">
        <span class="tt-garage-group-ico" aria-hidden="true">${OBJECT_ICONS.trail}</span>
        <div class="tt-trail-grid" role="group" aria-label="Trails">
          ${TURBO_TRAILS.map(
            (trail) => `
              <button class="tt-trail-swatch" type="button" data-trail-id="${trail.id}" aria-label="${trail.name}" aria-pressed="false">
                <span class="tt-trail-art">${renderTrailIconSvg(trail.id)}</span>
                <span class="tt-swatch-check">${CONTROL_ICONS.check}</span>
              </button>
            `
          ).join('')}
        </div>
      </div>

      <button class="tt-btn tt-btn-big tt-btn-main tt-garage-done" type="button" data-act="done" aria-label="Done">
        ${CONTROL_ICONS.check}
      </button>
    </div>
  `;

  const dialog = overlay.querySelector<HTMLElement>('.tt-dialog')!;
  const stage = overlay.querySelector<HTMLCanvasElement>('.tt-garage-stage')!;
  const countPill = overlay.querySelector<HTMLElement>('.tt-garage-count')!;
  const countVal = overlay.querySelector<HTMLElement>('.tt-garage-count-val')!;
  const coinPill = overlay.querySelector<HTMLElement>('.tt-garage-coins')!;
  const coinVal = overlay.querySelector<HTMLElement>('.tt-garage-coin-val')!;
  const carBtns = Array.from(overlay.querySelectorAll<HTMLButtonElement>('[data-car-id]'));
  const paintBtns = Array.from(overlay.querySelectorAll<HTMLButtonElement>('[data-paint-id]'));
  const trailBtns = Array.from(overlay.querySelectorAll<HTMLButtonElement>('[data-trail-id]'));
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let rafId = 0;
  let closed = false;
  let startedAt = performance.now();
  let confetti: ConfettiBit[] = [];

  const burstConfetti = () => {
    if (motionQuery.matches) return;
    const w = stage.clientWidth || 360;
    const h = stage.clientHeight || 150;
    const colors = ['#C62F2F', '#FFC72C', '#2B8BC6', '#52C472', '#FFFFFF'];
    confetti = Array.from({ length: 24 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 24 + (i % 3) * 0.14;
      const speed = 75 + (i % 5) * 28;
      return {
        x: w * 0.56,
        y: h * 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        color: colors[i % colors.length],
        size: 5 + (i % 3) * 2,
      };
    });
  };

  const paintStage = (cruisePhase: number, elapsedSec: number) => {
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
    const dark = getTheme() === 'dark';
    const prog = readProg();
    const car = getTurboCarById(prog.selectedCarId);
    const paint = getTurboPaintById(prog.selectedPaintId);
    const trail = getTurboTrailById(prog.selectedTrailId);

    // Paddock sky / wall backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
    if (dark) {
      skyGrad.addColorStop(0, '#1D2536');
      skyGrad.addColorStop(1, '#2D384D');
    } else {
      skyGrad.addColorStop(0, '#A5DEFF');
      skyGrad.addColorStop(1, '#E9F7FF');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle paddock wall checkers behind track
    const wallY = Math.round(h * 0.48);
    const checkSize = 12;
    for (let x = 0; x < w + checkSize; x += checkSize) {
      const idx = Math.floor(x / checkSize);
      ctx.fillStyle = idx % 2 === 0 ? (dark ? '#1C1F24' : '#22262B') : dark ? '#D8DCE2' : '#FFFFFF';
      ctx.fillRect(x, wallY - checkSize, checkSize, checkSize);
    }

    // Red-and-white curbed top rail
    const curbOffset = (cruisePhase * 90) % 36;
    for (let x = -36; x < w + 36; x += 18) {
      const idx = Math.floor((x + 36) / 18);
      ctx.fillStyle = idx % 2 === 0 ? (dark ? '#FF8378' : '#C62F2F') : '#FFFFFF';
      ctx.fillRect(x - curbOffset, wallY, 18, 9);
    }

    // Asphalt strip
    const roadTop = wallY + 9;
    ctx.fillStyle = dark ? '#323842' : '#4A515E';
    ctx.fillRect(0, roadTop, w, h - roadTop);

    // Dashed centerline
    const dashOffset = (cruisePhase * 120) % 44;
    ctx.fillStyle = dark ? '#FFD35C' : '#FFC72C';
    for (let x = -44; x < w + 44; x += 44) {
      ctx.fillRect(x - dashOffset, roadTop + (h - roadTop) * 0.58, 22, 4);
    }

    // Live trail + cruising car
    const carX = w * 0.58;
    const bounce = motionQuery.matches ? 0 : Math.sin(cruisePhase * 12) * 1.8;
    const carY = roadTop + (h - roadTop) * 0.34 + bounce;
    const scale = Math.min(1.32, Math.max(0.92, h / 128));

    paintTrailBehindCar(ctx, trail, carX, carY + 12 * scale, cruisePhase);
    paintCanvasCar(ctx, car.shape, paint, car.detailColor, carX, carY, scale, cruisePhase * 8.5, dark);

    // Celebration confetti bits on fresh unlock
    if (confetti.length > 0) {
      const alpha = Math.max(0, 1 - elapsedSec / 1.4);
      if (alpha <= 0) {
        confetti = [];
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        for (const bit of confetti) {
          const px = bit.x + bit.vx * elapsedSec;
          const py = bit.y + bit.vy * elapsedSec + 120 * elapsedSec * elapsedSec;
          ctx.fillStyle = bit.color;
          ctx.fillRect(px, py, bit.size, bit.size);
        }
        ctx.restore();
      }
    }
  };

  const frame = (now: number) => {
    if (closed) return;
    const elapsed = (now - startedAt) / 1000;
    const t = Math.min(elapsed, CRUISE_SECONDS);
    // Smooth quadratic deceleration so the car glides to a park instead of freezing abruptly.
    const phase = t - (t * t) / (2 * CRUISE_SECONDS);
    paintStage(phase, elapsed);
    if (elapsed < CRUISE_SECONDS) {
      rafId = requestAnimationFrame(frame);
    }
  };

  const startCruise = () => {
    cancelAnimationFrame(rafId);
    startedAt = performance.now();
    if (motionQuery.matches) {
      paintStage(0.45, 0);
    } else {
      rafId = requestAnimationFrame(frame);
    }
  };

  const syncChoices = () => {
    const prog = readProg();
    const car = getTurboCarById(prog.selectedCarId);
    const paint = getTurboPaintById(prog.selectedPaintId);
    const trail = getTurboTrailById(prog.selectedTrailId);

    countVal.textContent = `${prog.unlockedCarIds.length}/${TURBO_CARS.length}`;
    countPill.setAttribute('aria-label', `${prog.unlockedCarIds.length} of ${TURBO_CARS.length} cars`);
    coinVal.textContent = String(prog.coinBank);
    coinPill.setAttribute('aria-label', `${prog.coinBank} coins`);
    stage.setAttribute('aria-label', `${car.name}, ${paint.name}, ${trail.name}`);

    for (const btn of carBtns) {
      const def = getTurboCarById(btn.dataset.carId!);
      const unlocked = prog.unlockedCarIds.includes(def.id);
      const selected = prog.selectedCarId === def.id;
      const affordable = !unlocked && prog.coinBank >= def.price;

      btn.classList.toggle('is-selected', selected);
      btn.classList.toggle('is-locked', !unlocked && !affordable);
      btn.classList.toggle('is-affordable', affordable);
      btn.setAttribute('aria-pressed', String(selected));
      btn.setAttribute(
        'aria-label',
        unlocked
          ? def.name
          : affordable
            ? `${def.name}, unlock for ${def.price} coins`
            : `${def.name}, locked, ${def.price} coins`
      );
      btn.querySelector('.tt-car-tile-art')!.innerHTML = renderCarIllustrationSvg(def.id, prog.selectedPaintId);
      btn.querySelector<HTMLElement>('.tt-car-tile-price')!.hidden = unlocked;
      btn.querySelector<HTMLElement>('.tt-tile-lock')!.hidden = unlocked || affordable;
      btn.querySelector<HTMLElement>('.tt-tile-check')!.hidden = !selected;
    }

    for (const btn of paintBtns) {
      const on = btn.dataset.paintId === prog.selectedPaintId;
      btn.setAttribute('aria-pressed', String(on));
    }

    for (const btn of trailBtns) {
      const on = btn.dataset.trailId === prog.selectedTrailId;
      btn.setAttribute('aria-pressed', String(on));
    }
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

    const carBtn = target.closest<HTMLButtonElement>('[data-car-id]');
    if (carBtn) {
      audioManager.unlock();
      const car = getTurboCarById(carBtn.dataset.carId!);
      const latest = readProg();
      if (latest.unlockedCarIds.includes(car.id)) {
        appStore.setTurboCosmetics(profileId, { carId: car.id });
        audioManager.playCoin(3);
        syncChoices();
        startCruise();
        return;
      }
      if (latest.coinBank >= car.price) {
        const ok = appStore.unlockTurboCar(profileId, car.id, car.price);
        if (ok) {
          audioManager.playCapsulePop();
          burstConfetti();
          syncChoices();
          startCruise();
        }
        return;
      }
      audioManager.playBump();
      carBtn.classList.remove('tt-shake');
      void carBtn.offsetWidth;
      carBtn.classList.add('tt-shake');
      return;
    }

    const paintBtn = target.closest<HTMLButtonElement>('[data-paint-id]');
    if (paintBtn) {
      audioManager.unlock();
      appStore.setTurboCosmetics(profileId, { paintId: paintBtn.dataset.paintId! });
      audioManager.playTap();
      syncChoices();
      startCruise();
      return;
    }

    const trailBtn = target.closest<HTMLButtonElement>('[data-trail-id]');
    if (trailBtn) {
      audioManager.unlock();
      appStore.setTurboCosmetics(profileId, { trailId: trailBtn.dataset.trailId! });
      audioManager.playTap();
      syncChoices();
      startCruise();
    }
  });

  document.body.appendChild(overlay);
  syncChoices();
  startCruise();
  const releaseFocus = holdFocus(dialog, closeWithTap);
  const unsubscribeTheme = subscribeTheme(() => startCruise());
  const observer = new ResizeObserver(() => startCruise());
  observer.observe(stage);

  return close;
}
