import type { TankRoyaleId } from '../../core/types';
import { getTankChassis, getTankSkin } from './catalog';
import type { TankSkinDef } from './types';

export const INK = '#181B12';
const TRACK_INK = '#14170F';

export function mixColor(hexA: string, hexB: string, t: number): string {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const clamped = Math.max(0, Math.min(1, t));
  const ch = (shift: number) => {
    const ca = (a >> shift) & 255;
    const cb = (b >> shift) & 255;
    return Math.round(ca + (cb - ca) * clamped);
  };
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** One round-lobed smoke silhouette instead of a pile of circles. */
export function tracePuff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn = 0): void {
  const lobes = 6;
  const reach = r * 0.6;
  const lobeR = r * 0.5;
  // Half-angle each lobe keeps before it meets its neighbour (constant for these proportions)
  const half = 1.166;
  ctx.beginPath();
  for (let i = 0; i < lobes; i++) {
    const a = turn + (i / lobes) * Math.PI * 2;
    ctx.arc(x + Math.cos(a) * reach, y + Math.sin(a) * reach, lobeR, a - half, a + half);
  }
  ctx.closePath();
}

export interface TankDrawOptions {
  silhouette: TankRoyaleId;
  skin: TankSkinDef;
  facing: 1 | -1;
  aimAngleRad: number;
  bodyTilt: number;
  recoil: number;
  hitFlash: number;
  isBoss: boolean;
  wheelPhase: number;
  wind: number;
  decorTime: number;
  reducedMotion: boolean;
  dark: boolean;
  hpRatio: number;
  team: 'player1' | 'player2' | 'ai' | 'workshop';
  phaseOffset?: number;
  /** Sticker outline round the whole vehicle: how a child finds their own tank at phone size. */
  halo?: { color: string; width: number };
}

function drawRivet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r = 1.25,
  darkFill = 'rgba(20, 23, 15, 0.72)'
): void {
  ctx.fillStyle = darkFill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 252, 240, 0.58)';
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarrelShape(
  ctx: CanvasRenderingContext2D,
  silhouette: TankRoyaleId,
  skin: TankSkinDef,
  recoilShift: number,
  dark: boolean
): void {
  const metalBase = '#484E3A';
  const metalLight = '#727A5E';
  const metalDark = '#292D21';
  const brass = '#E09A2B';
  const brassLight = '#FFE08A';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (dark) {
    ctx.shadowColor = 'rgba(255, 248, 224, 0.25)';
    ctx.shadowBlur = 1.5;
  }

  if (silhouette === 'volt') {
    // Twin magnetic rail prongs with brass insulator coils and glowing plasma channel
    const railGrad = ctx.createLinearGradient(0, -6.5, 0, 6.5);
    railGrad.addColorStop(0, '#5A6D8A');
    railGrad.addColorStop(0.5, '#2C374A');
    railGrad.addColorStop(1, '#1C2432');

    // Plasma channel core
    ctx.fillStyle = '#3CF4FF';
    ctx.fillRect(6 + recoilShift, -1.6, 22, 3.2);
    ctx.fillStyle = '#E6FFFF';
    ctx.fillRect(7 + recoilShift, -0.6, 19, 1.2);

    // Upper and lower rail prongs
    ctx.fillStyle = railGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    drawRoundedRectPath(ctx, 3 + recoilShift, -5.8, 25, 4.2, 1.8);
    ctx.fill();
    ctx.stroke();
    drawRoundedRectPath(ctx, 3 + recoilShift, 1.6, 25, 4.2, 1.8);
    ctx.fill();
    ctx.stroke();

    // Brass collar coils
    ctx.fillStyle = brass;
    for (const cx of [10, 18]) {
      drawRoundedRectPath(ctx, cx + recoilShift, -6.4, 3.2, 12.8, 1.2);
      ctx.fill();
      ctx.stroke();
    }

    // Emitter prongs at tip
    ctx.fillStyle = '#92FAFF';
    drawRoundedRectPath(ctx, 25.5 + recoilShift, -6.2, 4.2, 3.8, 1.4);
    ctx.fill();
    ctx.stroke();
    drawRoundedRectPath(ctx, 25.5 + recoilShift, 2.4, 4.2, 3.8, 1.4);
    ctx.fill();
    ctx.stroke();
  } else if (silhouette === 'nova') {
    // Massive fluted heavy siege cannon with gold-brass bands and crowned double muzzle brake
    const tubeGrad = ctx.createLinearGradient(0, -6, 0, 6);
    tubeGrad.addColorStop(0, skin.bodyHighlight);
    tubeGrad.addColorStop(0.45, skin.bodyMain);
    tubeGrad.addColorStop(1, skin.bodyDark);

    ctx.fillStyle = tubeGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.3;
    drawRoundedRectPath(ctx, 2 + recoilShift, -5.8, 26, 11.6, 3);
    ctx.fill();
    ctx.stroke();

    // Recessed fluting lines
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(7 + recoilShift, -2.2);
    ctx.lineTo(22 + recoilShift, -2.2);
    ctx.moveTo(7 + recoilShift, 2.2);
    ctx.lineTo(22 + recoilShift, 2.2);
    ctx.stroke();

    // Brass reinforcing band
    ctx.fillStyle = brass;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    drawRoundedRectPath(ctx, 13 + recoilShift, -6.5, 4.4, 13, 1.4);
    ctx.fill();
    ctx.stroke();

    // Crowned gold double-baffle muzzle brake
    const brakeGrad = ctx.createLinearGradient(0, -7.5, 0, 7.5);
    brakeGrad.addColorStop(0, brassLight);
    brakeGrad.addColorStop(0.55, '#F5B82E');
    brakeGrad.addColorStop(1, '#A66308');
    ctx.fillStyle = brakeGrad;
    ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, 23.5 + recoilShift, -7.4, 7.8, 14.8, 2.4);
    ctx.fill();
    ctx.stroke();

    // Baffle vent slots
    ctx.fillStyle = INK;
    ctx.fillRect(26 + recoilShift, -5, 2.6, 3.2);
    ctx.fillRect(26 + recoilShift, 1.8, 2.6, 3.2);
  } else if (silhouette === 'frosty') {
    // Cryo-cannon with cooling fins and faceted ice crystal nozzle
    const tubeGrad = ctx.createLinearGradient(0, -4.5, 0, 4.5);
    tubeGrad.addColorStop(0, '#BCEEFF');
    tubeGrad.addColorStop(0.5, skin.bodyMain);
    tubeGrad.addColorStop(1, skin.bodyDark);

    ctx.fillStyle = tubeGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, 2 + recoilShift, -4.2, 22, 8.4, 2.8);
    ctx.fill();
    ctx.stroke();

    // Three frosty cooling fins
    ctx.fillStyle = '#DDF8FF';
    ctx.lineWidth = 1.7;
    for (const fx of [9, 14, 19]) {
      drawRoundedRectPath(ctx, fx + recoilShift, -6, 2.6, 12, 1);
      ctx.fill();
      ctx.stroke();
    }

    // Faceted crystal cryo nozzle
    ctx.fillStyle = '#A8F2FF';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(22.5 + recoilShift, -5.8);
    ctx.lineTo(28 + recoilShift, -6.8);
    ctx.lineTo(31.5 + recoilShift, 0);
    ctx.lineTo(28 + recoilShift, 6.8);
    ctx.lineTo(22.5 + recoilShift, 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(24.5 + recoilShift, -3.5);
    ctx.lineTo(28.5 + recoilShift, -1.2);
    ctx.stroke();
  } else if (silhouette === 'blazer') {
    // Heavy vented rocket/flame cannon with flared bell muzzle
    const tubeGrad = ctx.createLinearGradient(0, -5, 0, 5);
    tubeGrad.addColorStop(0, '#6B5C54');
    tubeGrad.addColorStop(0.5, '#3E3634');
    tubeGrad.addColorStop(1, '#241E1D');

    ctx.fillStyle = tubeGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, 2 + recoilShift, -4.8, 22, 9.6, 2.6);
    ctx.fill();
    ctx.stroke();

    // Heat-shield cooling holes glowing faintly orange
    ctx.fillStyle = '#FF9F43';
    for (const hx of [9, 14, 19]) {
      ctx.beginPath();
      ctx.arc(hx + recoilShift, -1.7, 1.35, 0, Math.PI * 2);
      ctx.arc(hx + recoilShift, 1.7, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Flared brass-orange bell muzzle
    ctx.fillStyle = skin.stripeColor;
    ctx.beginPath();
    ctx.moveTo(22 + recoilShift, -5.2);
    ctx.lineTo(29.5 + recoilShift, -7.2);
    ctx.lineTo(29.5 + recoilShift, 7.2);
    ctx.lineTo(22 + recoilShift, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (silhouette === 'boing') {
    // Spring-loaded coiled mortar launcher with plump bell mouth
    ctx.fillStyle = metalBase;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    drawRoundedRectPath(ctx, 2 + recoilShift, -3.6, 20, 7.2, 2.4);
    ctx.fill();
    ctx.stroke();

    // Coiled brass spring rings around barrel
    ctx.strokeStyle = '#FFD54F';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let sx = 7; sx <= 19; sx += 4) {
      ctx.moveTo(sx + recoilShift, -5.6);
      ctx.lineTo(sx + 2 + recoilShift, 5.6);
    }
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let sx = 7; sx <= 19; sx += 4) {
      ctx.moveTo(sx - 0.8 + recoilShift, -5.8);
      ctx.lineTo(sx + 1.2 + recoilShift, 5.8);
    }
    ctx.stroke();

    // Rounded launcher cup
    ctx.fillStyle = skin.bodyHighlight;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    drawRoundedRectPath(ctx, 21 + recoilShift, -6.8, 8.5, 13.6, 4.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skin.stripeColor;
    ctx.fillRect(23.2 + recoilShift, -5.6, 2.4, 11.2);
  } else {
    // Scout: classic riveted tin-toy artillery barrel with collar band and slotted brake
    const tubeGrad = ctx.createLinearGradient(0, -4.5, 0, 4.5);
    tubeGrad.addColorStop(0, metalLight);
    tubeGrad.addColorStop(0.5, metalBase);
    tubeGrad.addColorStop(1, metalDark);

    ctx.fillStyle = tubeGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(2 + recoilShift, -4.5);
    ctx.lineTo(23 + recoilShift, -3.5);
    ctx.lineTo(23 + recoilShift, 3.5);
    ctx.lineTo(2 + recoilShift, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Specular streak along barrel top
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5 + recoilShift, -2.4);
    ctx.lineTo(20 + recoilShift, -1.8);
    ctx.stroke();

    // Reinforcing collar ring
    ctx.fillStyle = brass;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, 12 + recoilShift, -4.8, 3.4, 9.6, 1.2);
    ctx.fill();
    ctx.stroke();

    // Boxy slotted muzzle brake
    ctx.fillStyle = skin.stripeColor;
    ctx.lineWidth = 2.1;
    drawRoundedRectPath(ctx, 22 + recoilShift, -5.8, 6.8, 11.6, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.fillRect(24.8 + recoilShift, -3.5, 2, 7);
  }

  // Armored mantlet shield where barrel exits turret
  ctx.fillStyle = skin.bodyDark;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, -1 + recoilShift * 0.35, -5.8, 6.2, 11.6, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function traceHullPath(ctx: CanvasRenderingContext2D, silhouette: TankRoyaleId): void {
  ctx.beginPath();
  if (silhouette === 'nova') {
    // Wide dreadnought armored hull
    ctx.moveTo(-25.5, -8.5);
    ctx.lineTo(-23, -15);
    ctx.lineTo(-19, -20.5);
    ctx.lineTo(19, -20.5);
    ctx.lineTo(23, -15);
    ctx.lineTo(25.5, -8.5);
    ctx.closePath();
  } else if (silhouette === 'boing') {
    // Plump rounded tin-toy hull
    drawRoundedRectPath(ctx, -23, -20.5, 46, 12.5, 6.2);
  } else if (silhouette === 'frosty') {
    // Ice-breaker angled prow hull
    ctx.moveTo(-23.5, -8.5);
    ctx.lineTo(-19.5, -19.5);
    ctx.lineTo(18.5, -19.5);
    ctx.lineTo(25.5, -13);
    ctx.lineTo(22.5, -8.5);
    ctx.closePath();
  } else if (silhouette === 'volt') {
    // Sleek faceted wedge hull
    ctx.moveTo(-24, -8.5);
    ctx.lineTo(-21, -18);
    ctx.lineTo(-12, -20);
    ctx.lineTo(16, -20);
    ctx.lineTo(24.5, -12.5);
    ctx.lineTo(23.5, -8.5);
    ctx.closePath();
  } else if (silhouette === 'blazer') {
    // Sporty raked assault hull
    ctx.moveTo(-24.5, -8.5);
    ctx.lineTo(-20.5, -20);
    ctx.lineTo(16.5, -19.5);
    ctx.lineTo(24.5, -10.5);
    ctx.lineTo(23.5, -8.5);
    ctx.closePath();
  } else {
    // Scout: classic riveted tin-toy sloped hull
    ctx.moveTo(-23.5, -8.5);
    ctx.lineTo(-18.5, -19.5);
    ctx.lineTo(18.5, -19.5);
    ctx.lineTo(23.5, -8.5);
    ctx.closePath();
  }
}

function drawSkinAccentShape(
  ctx: CanvasRenderingContext2D,
  skin: TankSkinDef,
  facing: 1 | -1
): void {
  ctx.save();
  ctx.fillStyle = skin.stripeColor;
  if (skin.pattern === 'stripe') {
    ctx.fillRect(-21, -15.5, 42, 3.6);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.fillRect(-21, -15.5, 42, 1.1);
  } else if (skin.pattern === 'chevron') {
    for (const ox of [-7, 2]) {
      ctx.beginPath();
      ctx.moveTo(ox * facing - 3, -18.5);
      ctx.lineTo(ox * facing + 3.5 * facing, -14);
      ctx.lineTo(ox * facing - 3, -9.5);
      ctx.lineTo(ox * facing + 0.5 * facing, -9.5);
      ctx.lineTo(ox * facing + 6.5 * facing, -14);
      ctx.lineTo(ox * facing + 0.5 * facing, -18.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (skin.pattern === 'star') {
    ctx.fillRect(-20, -14.8, 40, 2.2);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 4.8 : 2.1;
      const px = Math.cos(a) * rad;
      const py = -14 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (skin.pattern === 'neon') {
    ctx.fillRect(-19, -15.5, 38, 2.6);
    ctx.fillStyle = skin.glowColor;
    ctx.fillRect(-13, -11.8, 26, 2);
  } else if (skin.pattern === 'camo') {
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.ellipse(-11, -13.5, 6.2, 3.6, 0.28, 0, Math.PI * 2);
    ctx.ellipse(2, -16.5, 5.5, 3.2, -0.22, 0, Math.PI * 2);
    ctx.ellipse(12, -12.5, 5.8, 3.3, 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTreadsAndWheels(
  ctx: CanvasRenderingContext2D,
  wheelPhase: number,
  isNova: boolean
): void {
  const halfW = isNova ? 25.5 : 24;
  const trackH = 12.2;
  const topY = -10.5;
  const r = trackH * 0.5;
  const midY = topY + r;

  // Outer caterpillar rubber/iron belt
  ctx.fillStyle = '#40463A';
  ctx.strokeStyle = TRACK_INK;
  ctx.lineWidth = 2.4;
  drawRoundedRectPath(ctx, -halfW, topY, halfW * 2, trackH, r);
  ctx.fill();
  ctx.stroke();

  // Animated individual tread lugs crawling along perimeter
  const straightLen = (halfW - r) * 2;
  const perim = straightLen * 2 + Math.PI * 2 * r;
  const lugCount = 16;
  const lugSpacing = perim / lugCount;
  const phaseShift = ((wheelPhase * 3.8) % lugSpacing + lugSpacing) % lugSpacing;

  ctx.fillStyle = '#181B12';
  for (let i = 0; i < lugCount; i++) {
    const d = (i * lugSpacing + phaseShift) % perim;
    let lx = 0;
    let ly = 0;
    let nx = 0;
    let ny = 0;
    if (d < straightLen) {
      // Top run (left -> right)
      lx = -(halfW - r) + d;
      ly = topY;
      nx = 0;
      ny = -1;
    } else if (d < straightLen + Math.PI * r) {
      // Right semicircle
      const a = -Math.PI * 0.5 + (d - straightLen) / r;
      lx = halfW - r + Math.cos(a) * r;
      ly = midY + Math.sin(a) * r;
      nx = Math.cos(a);
      ny = Math.sin(a);
    } else if (d < straightLen * 2 + Math.PI * r) {
      // Bottom run (right -> left)
      lx = halfW - r - (d - straightLen - Math.PI * r);
      ly = topY + trackH;
      nx = 0;
      ny = 1;
    } else {
      // Left semicircle
      const a = Math.PI * 0.5 + (d - straightLen * 2 - Math.PI * r) / r;
      lx = -(halfW - r) + Math.cos(a) * r;
      ly = midY + Math.sin(a) * r;
      nx = Math.cos(a);
      ny = Math.sin(a);
    }

    ctx.save();
    ctx.translate(lx + nx * 0.85, ly + ny * 0.85);
    ctx.rotate(Math.atan2(ny, nx));
    ctx.fillRect(-1.1, -1.65, 2.2, 3.3);
    ctx.restore();
  }

  // Inner dark recessed wheel well
  ctx.fillStyle = '#191C13';
  drawRoundedRectPath(ctx, -halfW + 3, topY + 2.2, (halfW - 3) * 2, trackH - 4.4, r - 2.2);
  ctx.fill();

  // 2 outer drive sprockets + 3 inner bogie road wheels
  const wheelXs = isNova ? [-19, -9.5, 0, 9.5, 19] : [-17.5, -8.75, 0, 8.75, 17.5];
  for (let i = 0; i < wheelXs.length; i++) {
    const wx = wheelXs[i];
    const isSprocket = i === 0 || i === wheelXs.length - 1;
    const wr = isSprocket ? 3.9 : 3.45;
    const angle = wheelPhase + i * 0.55;

    // Tire outer ring
    ctx.fillStyle = isSprocket ? '#A9B08E' : '#8E9677';
    ctx.strokeStyle = TRACK_INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(wx, midY, wr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating spokes so ground movement is unmistakable
    ctx.strokeStyle = '#25291A';
    ctx.lineWidth = 1.25;
    for (let s = 0; s < 2; s++) {
      const a = angle + s * (Math.PI * 0.5);
      const dx = Math.cos(a) * (wr - 0.9);
      const dy = Math.sin(a) * (wr - 0.9);
      ctx.beginPath();
      ctx.moveTo(wx - dx, midY - dy);
      ctx.lineTo(wx + dx, midY + dy);
      ctx.stroke();
    }

    // Brass hub cap center
    ctx.fillStyle = isSprocket ? '#E09A2B' : '#D2D6B8';
    ctx.beginPath();
    ctx.arc(wx, midY, 1.35, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Stamped mudguard over the top run of the track, in the tank's own paint. */
function drawMudguard(ctx: CanvasRenderingContext2D, skin: TankSkinDef, isNova: boolean): void {
  const halfW = isNova ? 25.5 : 24;
  ctx.fillStyle = mixColor(skin.bodyDark, skin.bodyMain, 0.35);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  drawRoundedRectPath(ctx, -halfW - 0.8, -11.6, (halfW + 0.8) * 2, 4.8, 2.3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 252, 240, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-halfW + 2.5, -10.2);
  ctx.lineTo(halfW - 2.5, -10.2);
  ctx.stroke();
  for (const rx of [-18, -9, 0, 9, 18]) drawRivet(ctx, rx, -8.6, 0.95);
}

function drawAntennaAndPennant(
  ctx: CanvasRenderingContext2D,
  facing: 1 | -1,
  wind: number,
  decorTime: number,
  reducedMotion: boolean,
  team: TankDrawOptions['team'],
  isBoss: boolean,
  turretTopY: number
): void {
  const baseX = -facing * 11;
  const baseY = turretTopY + 5.5;
  const windNorm = Math.max(-1, Math.min(1, wind / 24));
  const flutter = reducedMotion ? 0 : Math.sin(decorTime * 7.5 + baseX) * (1.2 + Math.abs(windNorm) * 2.4);
  const tipX = baseX + windNorm * 6 + flutter * 0.7 - facing * 5;
  const tipY = baseY - 13.5 + Math.abs(windNorm) * 2;
  const ctrlX = baseX + windNorm * 4 - facing * 1.5;
  const ctrlY = baseY - 8.5;

  ctx.save();
  // Coiled spring base
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX, baseY);
  ctx.lineTo(baseX, baseY - 3.2);
  ctx.stroke();
  ctx.strokeStyle = '#C9CEB2';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Flexible steel antenna rod
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(baseX, baseY - 2.5);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();

  // Pennant flag streaming with wind (or gently trailing behind facing direction in calm wind)
  const flagDir = Math.abs(windNorm) > 0.12 ? Math.sign(windNorm) : -facing;
  const flagLen = 9 + Math.abs(windNorm) * 3.5;
  const wave = reducedMotion ? 0 : Math.sin(decorTime * 11 + baseX) * 1.5;

  const flagFill =
    team === 'player1' || team === 'workshop'
      ? '#FFA24D'
      : team === 'player2'
        ? '#47D8FF'
        : isBoss
          ? '#D68BFF'
          : '#FF646B';
  const flagStripe =
    team === 'player1' || team === 'workshop'
      ? '#FFE885'
      : team === 'player2'
        ? '#E0FBFF'
        : isBoss
          ? '#FFE066'
          : '#FFD0D4';

  ctx.fillStyle = flagFill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY - 0.5);
  ctx.quadraticCurveTo(tipX + flagDir * flagLen * 0.5, tipY - 3 + wave * 0.6, tipX + flagDir * flagLen, tipY + 1.8 + wave);
  ctx.lineTo(tipX, tipY + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp accent stripe on pennant
  ctx.strokeStyle = flagStripe;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tipX + flagDir * 1.5, tipY + 2.1);
  ctx.lineTo(tipX + flagDir * flagLen * 0.62, tipY + 1.8 + wave * 0.55);
  ctx.stroke();

  // Little antenna ball tip
  ctx.fillStyle = '#FFE066';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(tipX, tipY - 0.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawCrown(ctx: CanvasRenderingContext2D, baseY: number, k: number): void {
  ctx.save();
  ctx.translate(0, baseY);
  ctx.scale(k, k);
  ctx.fillStyle = '#FFD54F';
  ctx.strokeStyle = '#6E3D00';
  ctx.lineWidth = 1.9 / k ** 0.6;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-12.5, -10.5);
  ctx.lineTo(-5, -5.5);
  ctx.lineTo(0, -13.5);
  ctx.lineTo(5, -5.5);
  ctx.lineTo(12.5, -10.5);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E04B2B';
  ctx.beginPath();
  ctx.arc(0, -4.2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Traces the turret outline and returns the height of its roof. */
function traceTurretPath(ctx: CanvasRenderingContext2D, silhouette: TankRoyaleId): number {
  ctx.beginPath();
  if (silhouette === 'frosty') {
    // Faceted glacier crystal dome
    ctx.moveTo(-14, -18.5);
    ctx.lineTo(-10.5, -28.5);
    ctx.lineTo(0, -32);
    ctx.lineTo(10.5, -28.5);
    ctx.lineTo(14, -18.5);
    ctx.closePath();
    return -31.5;
  }
  if (silhouette === 'volt') {
    // Sleek angular prism
    ctx.moveTo(-14.5, -18.5);
    ctx.lineTo(-11.5, -28.5);
    ctx.lineTo(9.5, -28.5);
    ctx.lineTo(14.5, -22.5);
    ctx.lineTo(14.5, -18.5);
    ctx.closePath();
    return -28.5;
  }
  if (silhouette === 'blazer') {
    // Swept-back hot-rod roof
    ctx.moveTo(-15, -18.5);
    ctx.quadraticCurveTo(-14, -29.5, -3, -30);
    ctx.lineTo(8, -29);
    ctx.quadraticCurveTo(15, -27, 14.5, -18.5);
    ctx.closePath();
    return -29.5;
  }
  if (silhouette === 'boing') {
    // Plump gumdrop
    ctx.moveTo(-13.5, -18.5);
    ctx.bezierCurveTo(-15, -34.8, 15, -34.8, 13.5, -18.5);
    ctx.closePath();
    return -30.6;
  }
  if (silhouette === 'nova') {
    // Heavy castle turret
    ctx.moveTo(-16.5, -18.5);
    ctx.lineTo(-14, -28.5);
    ctx.lineTo(-9, -31.5);
    ctx.lineTo(9, -31.5);
    ctx.lineTo(14, -28.5);
    ctx.lineTo(16.5, -18.5);
    ctx.closePath();
    return -31.5;
  }
  // Scout: classic rounded tin-toy dome
  ctx.arc(0, -18.5, 13, Math.PI, 0);
  ctx.closePath();
  return -30;
}

function traceTreadPath(ctx: CanvasRenderingContext2D, silhouette: TankRoyaleId): void {
  const halfW = silhouette === 'nova' ? 25.5 : 24;
  drawRoundedRectPath(ctx, -halfW, -10.5, halfW * 2, 12.2, 6.1);
}

/** Strokes every part of the vehicle in one colour; drawn first, it shows as a single outer rim. */
function strokeVehicleRim(
  ctx: CanvasRenderingContext2D,
  silhouette: TankRoyaleId,
  bodyTilt: number,
  aimAngleRad: number,
  recoilShift: number,
  lift: number,
  color: string,
  lineWidth: number
): void {
  ctx.save();
  // Nothing below the track line, so the tank still visibly stands on the ground
  ctx.rotate(bodyTilt);
  ctx.beginPath();
  ctx.rect(-90, -110, 180, 111.4);
  ctx.clip();
  ctx.rotate(-bodyTilt);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.translate(0, -16 + lift);
  ctx.rotate(aimAngleRad);
  drawRoundedRectPath(ctx, 4 + recoilShift, -4.5, 20, 9, 3);
  ctx.stroke();
  drawRoundedRectPath(ctx, 22 + recoilShift, -6, 8, 12, 3);
  ctx.stroke();
  ctx.restore();
  ctx.rotate(bodyTilt);
  traceTreadPath(ctx, silhouette);
  ctx.stroke();
  ctx.translate(0, lift);
  traceHullPath(ctx, silhouette);
  ctx.stroke();
  traceTurretPath(ctx, silhouette);
  ctx.stroke();
  ctx.restore();
}

function drawTurretShape(
  ctx: CanvasRenderingContext2D,
  silhouette: TankRoyaleId,
  skin: TankSkinDef,
  facing: 1 | -1,
  hitFlash: number,
  isBoss: boolean
): number {
  const turretGrad = ctx.createLinearGradient(0, -33, 0, -16);
  turretGrad.addColorStop(0, mixColor(skin.bodyHighlight, '#FFFFFF', 0.16));
  turretGrad.addColorStop(0.5, skin.turretColor);
  turretGrad.addColorStop(1, skin.bodyDark);

  ctx.fillStyle = hitFlash > 0.2 ? '#FFFFFF' : turretGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  const topY = traceTurretPath(ctx, silhouette);
  ctx.fill();
  ctx.stroke();

  // Top gloss reflection inside turret
  if (hitFlash <= 0.2) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-7.5, topY + 3.5);
    ctx.quadraticCurveTo(0, topY + 1.4, 7, topY + 3.8);
    ctx.stroke();
  }

  // Chassis-specific expressive turret details (hatch cupola, coils, crystal ridge, cheek plates)
  if (silhouette === 'frosty') {
    // Crisp snow-ice facet highlights
    ctx.strokeStyle = 'rgba(225, 252, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(-4, -20);
    ctx.moveTo(0, -31);
    ctx.lineTo(5, -20);
    ctx.stroke();
  } else if (silhouette === 'volt') {
    // Tesla orb on the roof
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(facing, -28.5);
    ctx.lineTo(facing, -33);
    ctx.stroke();
    ctx.fillStyle = '#5CEEFF';
    ctx.beginPath();
    ctx.arc(facing, -34.4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(facing - 1, -35.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (silhouette === 'blazer') {
    // Armored brow stripe + rear twin micro-vent stacks
    ctx.fillStyle = skin.stripeColor;
    ctx.fillRect(-10, -23.5, 20, 2.4);
    ctx.fillStyle = '#383B30';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, -facing * 11 - 2, -31.5, 4, 4.5, 1.2);
    ctx.fill();
    ctx.stroke();
  } else if (silhouette === 'boing') {
    // Cute rounded brass hatch lid on top
    ctx.fillStyle = skin.stripeColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    drawRoundedRectPath(ctx, -5.5, -33.4, 11, 3.8, 1.8);
    ctx.fill();
    ctx.stroke();
  } else if (silhouette === 'nova') {
    // Side cheek plate with a brass star, and the small crown every Nova wears
    ctx.fillStyle = skin.bodyDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, -11.5, -26.5, 23, 6.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? 3 : 1.35;
      ctx.lineTo(-facing * 6 + Math.cos(a) * rad, -23.2 + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    if (!isBoss) drawCrown(ctx, topY + 0.8, 0.62);
  } else {
    // Scout: commander hatch cupola with periscope nub
    ctx.fillStyle = skin.bodyDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    drawRoundedRectPath(ctx, -5.5, -33.2, 11, 3.8, 1.8);
    ctx.fill();
    ctx.stroke();
    drawRivet(ctx, -facing * 7.5, -22, 1.05);
  }

  // Cute friendly viewport slit / periscope lens
  ctx.save();
  const vx = facing * 6.2;
  const vy = -23.5;
  ctx.fillStyle = '#1D2216';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  if (silhouette === 'boing') {
    // Big cheerful round viewport lens
    ctx.beginPath();
    ctx.arc(vx, vy, 4.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.glowColor;
    ctx.beginPath();
    ctx.arc(vx, vy, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(vx - 1.1, vy - 1.1, 1.15, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Rounded visor slit with bright specular catchlight
    drawRoundedRectPath(ctx, vx - 4.4, vy - 2.3, 8.8, 4.6, 2.3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skin.glowColor;
    drawRoundedRectPath(ctx, vx - 3.3, vy - 1.4, 6.6, 2.8, 1.4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(vx - 1.5, vy - 0.5, 1.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  return topY;
}

/** Wear builds up in three steps: scuffs, then soot and a plaster, then sparks and a second plaster. */
function drawBattleDamage(
  ctx: CanvasRenderingContext2D,
  facing: 1 | -1,
  hpRatio: number,
  decorTime: number,
  reducedMotion: boolean
): void {
  if (hpRatio >= 0.65) return;

  const plaster = (x: number, y: number, turn: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillStyle = '#F7C99B';
    ctx.strokeStyle = '#6E3714';
    ctx.lineWidth = 1.3;
    drawRoundedRectPath(ctx, -6.5, -2.5, 13, 5, 2.3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFF5E4';
    ctx.fillRect(-2.3, -1.8, 4.6, 3.6);
    ctx.restore();
  };
  const soot = (x: number, y: number, k: number) => {
    ctx.fillStyle = 'rgba(26, 24, 20, 0.62)';
    ctx.beginPath();
    ctx.ellipse(x, y, 5 * k, 2.6 * k, -0.25 * facing, 0, Math.PI * 2);
    ctx.ellipse(x + facing * 3.4 * k, y - 1.8 * k, 3 * k, 2 * k, 0.4 * facing, 0, Math.PI * 2);
    ctx.fill();
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20, 23, 15, 0.75)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(facing * 8, -17.5);
  ctx.lineTo(facing * 11, -14.5);
  ctx.lineTo(facing * 9.5, -12);
  ctx.moveTo(facing * 13, -17);
  ctx.lineTo(facing * 14.5, -14.6);
  ctx.stroke();

  if (hpRatio < 0.45) {
    soot(-facing * 5, -26, 0.95);
    soot(facing * 4, -13.5, 0.8);
    plaster(-facing * 9, -14, facing * 0.28);
  }
  if (hpRatio < 0.3) {
    soot(facing * 14, -16, 0.7);
    plaster(-facing * 3.5, -23.6, -facing * 0.42);
    if (reducedMotion || Math.sin(decorTime * 19) > 0.2) {
      const sx = -facing * 15;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx - 4, -23);
      ctx.lineTo(sx - 1, -19.5);
      ctx.lineTo(sx + 1, -23.5);
      ctx.lineTo(sx + 4, -20);
      ctx.stroke();
      ctx.strokeStyle = '#FFE866';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawTankHullAndTurret(
  ctx: CanvasRenderingContext2D,
  opts: TankDrawOptions
): void {
  const {
    silhouette,
    skin,
    facing,
    aimAngleRad,
    bodyTilt,
    recoil,
    hitFlash,
    isBoss,
    wheelPhase,
    wind,
    decorTime,
    reducedMotion,
    dark,
    hpRatio,
    team,
    phaseOffset = 0,
    halo,
  } = opts;

  const recoilShift = -recoil * 6.5;
  // Subtle toy-engine idle bounce on hull & turret only (treads stay glued to ground!)
  const engineBounce = reducedMotion ? 0 : Math.sin(decorTime * 11.5 + phaseOffset) * 0.6;
  // Crisp physical recoil rock-back away from firing direction
  const recoilRock = -Math.cos(aimAngleRad) * recoil * 0.085;

  // 1. Ground contact shadow
  ctx.fillStyle = dark ? 'rgba(8, 10, 8, 0.46)' : 'rgba(24, 27, 18, 0.28)';
  ctx.save();
  ctx.rotate(bodyTilt);
  ctx.beginPath();
  ctx.ellipse(0, 1.8, silhouette === 'nova' ? 28 : 26.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (halo) {
    strokeVehicleRim(ctx, silhouette, bodyTilt, aimAngleRad, recoilShift, engineBounce, INK, 2.5 + halo.width * 2 + 2.2);
    strokeVehicleRim(ctx, silhouette, bodyTilt, aimAngleRad, recoilShift, engineBounce, halo.color, 2.5 + halo.width * 2);
  } else if (dark) {
    // Warm rim so dark paint still separates from a night sky
    strokeVehicleRim(ctx, silhouette, bodyTilt, aimAngleRad, recoilShift, engineBounce, '#8F8A74', 4.6);
  }

  // 2. Rotating cannon barrel (exact engine pivot at (0, -16))
  ctx.save();
  ctx.translate(0, -16 + engineBounce);
  ctx.rotate(aimAngleRad);
  drawBarrelShape(ctx, silhouette, skin, recoilShift, dark);
  ctx.restore();

  // 3. Treads, Hull, Turret & Antenna tilted with terrain slope
  ctx.save();
  ctx.rotate(bodyTilt);

  // Treads & rotating bogie wheels (anchored firmly to terrain)
  drawTreadsAndWheels(ctx, wheelPhase, silhouette === 'nova');

  // Hull + Turret layer with subtle idle bounce & fire recoil rock
  ctx.save();
  ctx.translate(0, engineBounce);
  ctx.rotate(recoilRock);

  // Rear brass exhaust pipe
  ctx.save();
  const exX = -facing * 20;
  ctx.fillStyle = '#5C614B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.moveTo(exX, -12.5);
  ctx.lineTo(exX - facing * 4.5, -14.5);
  ctx.lineTo(exX - facing * 4.5, -17.5);
  ctx.lineTo(exX - facing * 1.5, -16.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Chassis Hull metallic stamped-steel fill
  const hullGrad = ctx.createLinearGradient(0, -21, 0, -8);
  hullGrad.addColorStop(0, mixColor(skin.bodyHighlight, '#FFFFFF', 0.14));
  hullGrad.addColorStop(0.42, skin.bodyMain);
  hullGrad.addColorStop(1, skin.bodyDark);
  ctx.fillStyle = hitFlash > 0.2 ? '#FFFFFF' : hullGrad;
  traceHullPath(ctx, silhouette);
  ctx.fill();

  // Clipped skin decals, top specular highlight & underbelly shadow
  ctx.save();
  traceHullPath(ctx, silhouette);
  ctx.clip();

  if (hitFlash <= 0.2) {
    drawSkinAccentShape(ctx, skin, facing);

    // Top stamped-metal sheen strip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(-24, -20.5, 48, 2.4);

    // Underbelly shadow strip
    ctx.fillStyle = 'rgba(16, 18, 12, 0.26)';
    ctx.fillRect(-26, -10.8, 52, 2.8);
  }
  ctx.restore();

  // Crisp outer ink outline on hull
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  traceHullPath(ctx, silhouette);
  ctx.stroke();

  drawMudguard(ctx, skin, silhouette === 'nova');
  drawRivet(ctx, -15.5, -17.2, 1.15);
  drawRivet(ctx, 15.5, -17.2, 1.15);

  // Front miniature headlamp lens
  ctx.fillStyle = '#FFF5B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(facing * 20.5, -13.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const turretTopY = drawTurretShape(ctx, silhouette, skin, facing, hitFlash, isBoss);
  if (hitFlash <= 0.2) drawBattleDamage(ctx, facing, hpRatio, decorTime, reducedMotion);

  // Flexible spring antenna with wind-responsive team pennant
  drawAntennaAndPennant(ctx, facing, wind, decorTime, reducedMotion, team, isBoss, turretTopY);

  if (isBoss) drawCrown(ctx, turretTopY + 1.5, 1);

  ctx.restore();
  ctx.restore();
}

/** Live riveted tin-toy workshop preview canvas for the Garage modal (eases to rest). */
export function drawWorkshopTank(
  ctx: CanvasRenderingContext2D,
  chassisId: TankRoyaleId,
  skinId: string,
  width: number,
  height: number,
  seconds: number,
  dark: boolean,
  reducedMotion: boolean
): void {
  const skin = getTankSkin(skinId);
  const chassis = getTankChassis(chassisId);

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Warm sunlit tin-toy workshop backdrop (light) / cozy lamp-lit bench (dark)
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  if (dark) {
    bg.addColorStop(0, '#22271B');
    bg.addColorStop(0.66, '#2D3423');
    bg.addColorStop(1, '#1D2017');
  } else {
    bg.addColorStop(0, '#DCECCB');
    bg.addColorStop(0.66, '#F4EDD6');
    bg.addColorStop(1, '#DFD3B0');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft overhead workshop lamp cone
  const lamp = ctx.createRadialGradient(width * 0.5, 0, 8, width * 0.5, height * 0.35, width * 0.55);
  lamp.addColorStop(0, dark ? 'rgba(255, 224, 138, 0.14)' : 'rgba(255, 253, 240, 0.45)');
  lamp.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, width, height);

  // Stamped sheet-metal wall seam & subtle pegboard rivets in background
  const floorY = height * 0.72;
  ctx.strokeStyle = dark ? 'rgba(138, 142, 109, 0.32)' : 'rgba(125, 128, 96, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(width, floorY);
  ctx.stroke();

  // Workbench floor
  ctx.fillStyle = dark ? '#373D2A' : '#DDD2B0';
  ctx.fillRect(0, floorY, width, height - floorY);

  // Riveted brass-rimmed turntable plinth
  const cx = width * 0.5;
  const plinthW = Math.min(width * 0.74, 246);
  const plinthH = 26;
  ctx.fillStyle = dark ? '#202419' : '#B8AE8D';
  ctx.beginPath();
  ctx.ellipse(cx, floorY + 12, plinthW * 0.5, plinthH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dark ? '#2C3222' : '#FFFCF2';
  ctx.strokeStyle = dark ? '#8A8E6D' : '#6B6E50';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(cx, floorY + 8, plinthW * 0.5, plinthH * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner engraved turntable ring
  ctx.strokeStyle = dark ? 'rgba(181, 203, 122, 0.28)' : 'rgba(84, 104, 42, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.ellipse(cx, floorY + 8, plinthW * 0.38, plinthH * 0.35, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Roll-in animation and cheerful barrel salute that settles cleanly to rest
  const settle = reducedMotion ? 1 : Math.min(1, seconds / 1.1);
  const easeOut = 1 - Math.pow(1 - settle, 3);
  const driveOffset = reducedMotion ? 0 : (1 - easeOut) * -46;
  const waveDecay = Math.max(0, 1 - seconds / 4.5);
  const barrelWave = reducedMotion
    ? -0.34
    : -0.32 - Math.sin(Math.min(seconds, 4.5) * 2.2) * 0.14 * waveDecay;
  const wheelPhase = reducedMotion ? 0 : easeOut * 5.2;
  const scale = Math.min(width / 156, height / 98, 2.3);

  ctx.save();
  ctx.translate(cx + driveOffset, floorY + 6);
  ctx.scale(scale, scale);
  drawTankHullAndTurret(ctx, {
    silhouette: chassis.silhouette,
    skin,
    facing: 1,
    aimAngleRad: barrelWave,
    bodyTilt: 0,
    recoil: 0,
    hitFlash: 0,
    isBoss: false,
    wheelPhase,
    wind: 10,
    decorTime: reducedMotion ? 0 : Math.min(seconds, 4.5),
    reducedMotion: reducedMotion || seconds >= 4.5,
    dark,
    hpRatio: 1,
    team: 'workshop',
  });
  ctx.restore();

  // Four workshop frame corner rivets
  for (const [rx, ry] of [
    [10, 10],
    [width - 10, 10],
    [10, height - 10],
    [width - 10, height - 10],
  ] as const) {
    drawRivet(ctx, rx, ry, 2.6, dark ? '#8A8E6D' : '#7D8060');
  }

  ctx.restore();
}

/** Crisp inline SVG tank preview matching all 6 tin-toy chassis silhouettes (Garage, Menu, 2P Duel). */
export function renderTankPreviewSvg(chassisId: TankRoyaleId, skinId: string): string {
  const skin = getTankSkin(skinId);
  const chassis = getTankChassis(chassisId);
  const sil = chassis.silhouette;

  const barrel =
    sil === 'volt'
      ? `<rect x="50" y="29" width="28" height="4" fill="#3CF4FF"/>
         <rect x="48" y="24" width="32" height="5" rx="2" fill="#2C374A" stroke="${INK}" stroke-width="2.2"/>
         <rect x="48" y="33" width="32" height="5" rx="2" fill="#2C374A" stroke="${INK}" stroke-width="2.2"/>
         <rect x="58" y="23" width="4" height="16" rx="1.2" fill="#E09A2B" stroke="${INK}" stroke-width="1.6"/>`
      : sil === 'nova'
        ? `<rect x="48" y="24" width="32" height="12" rx="3" fill="${skin.bodyMain}" stroke="${INK}" stroke-width="2.3"/>
           <rect x="61" y="23" width="5" height="14" rx="1.4" fill="#E09A2B" stroke="${INK}" stroke-width="1.8"/>
           <rect x="76" y="21" width="9" height="18" rx="2.4" fill="#FFD54F" stroke="${INK}" stroke-width="2.2"/>`
        : sil === 'frosty'
          ? `<rect x="48" y="26" width="28" height="9" rx="2.5" fill="${skin.bodyMain}" stroke="${INK}" stroke-width="2.2"/>
             <rect x="57" y="24" width="3.5" height="13" rx="1" fill="#DDF8FF" stroke="${INK}" stroke-width="1.6"/>
             <rect x="64" y="24" width="3.5" height="13" rx="1" fill="#DDF8FF" stroke="${INK}" stroke-width="1.6"/>
             <polygon points="75,24 83,23 87,30.5 83,38 75,37" fill="#A8F2FF" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round"/>`
          : sil === 'blazer'
            ? `<rect x="48" y="25" width="28" height="10" rx="2.5" fill="#3E3634" stroke="${INK}" stroke-width="2.2"/>
               <circle cx="58" cy="30" r="1.8" fill="#FF9F43"/><circle cx="65" cy="30" r="1.8" fill="#FF9F43"/>
               <polygon points="75,25 85,22 85,38 75,35" fill="${skin.stripeColor}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
            : sil === 'boing'
              ? `<rect x="48" y="27" width="24" height="7" rx="2" fill="#484E3A" stroke="${INK}" stroke-width="2.1"/>
                 <path d="M55 24l3 13M61 24l3 13M67 24l3 13" stroke="#FFD54F" stroke-width="2.5" stroke-linecap="round"/>
                 <rect x="71" y="23" width="11" height="15" rx="4.5" fill="${skin.bodyHighlight}" stroke="${INK}" stroke-width="2.2"/>`
              : `<rect x="48" y="26" width="29" height="9" rx="2.8" fill="#484E3A" stroke="${INK}" stroke-width="2.3"/>
                 <rect x="59" y="25" width="4" height="11" rx="1.2" fill="#E09A2B" stroke="${INK}" stroke-width="1.7"/>
                 <rect x="75" y="24" width="8" height="13" rx="2.2" fill="${skin.stripeColor}" stroke="${INK}" stroke-width="2.1"/>`;

  const turret =
    sil === 'frosty'
      ? `<polygon points="28,39 35,23 47,19 59,23 65,39" fill="${skin.turretColor}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
      : sil === 'volt'
        ? `<line x1="37" y1="23" x2="37" y2="15" stroke="${INK}" stroke-width="2.4"/>
           <circle cx="37" cy="14" r="3.6" fill="#5CEEFF" stroke="${INK}" stroke-width="1.8"/>
           <polygon points="27,39 31,23 58,23 66,31 66,39" fill="${skin.turretColor}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`
        : sil === 'nova'
          ? `<polygon points="24,40 28,23 35,19 59,19 66,23 70,40" fill="${skin.turretColor}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
             <polygon points="38,19 36,10 43,14 47,7 51,14 58,10 56,19" fill="#FFD54F" stroke="#6E3D00" stroke-width="1.8" stroke-linejoin="round"/>`
          : sil === 'boing'
            ? `<rect x="40" y="18" width="14" height="5" rx="2.5" fill="${skin.stripeColor}" stroke="${INK}" stroke-width="1.9"/>
               <path d="M 29 39 C 27 21 67 21 65 39 Z" fill="${skin.turretColor}" stroke="${INK}" stroke-width="2.5"/>`
            : `<rect x="40" y="18" width="14" height="4.8" rx="2" fill="${skin.bodyDark}" stroke="${INK}" stroke-width="1.9"/>
               <path d="M 29 39 A 18 18 0 0 1 65 39 Z" fill="${skin.turretColor}" stroke="${INK}" stroke-width="2.5"/>`;

  const hull =
    sil === 'boing'
      ? `<rect x="16" y="36" width="62" height="14" rx="7" fill="${skin.bodyMain}" stroke="${INK}" stroke-width="2.5"/>`
      : `<polygon points="15,49 22,36 72,36 79,49" fill="${skin.bodyMain}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;

  return `
    <svg viewBox="0 0 100 68" class="tr-tank-svg" aria-hidden="true">
      <ellipse cx="47" cy="61" rx="33" ry="4.5" fill="rgba(24,27,18,0.22)"/>
      <path d="M34 25 Q29 14 25 9" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <polygon points="25,9 14,12 25,16" fill="#FFA24D" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <g transform="rotate(-14 48 31)">${barrel}</g>
      ${turret}
      <rect x="50" y="28" width="10" height="5" rx="2.5" fill="#1D2216" stroke="${INK}" stroke-width="1.4"/>
      <rect x="51.5" y="29.2" width="7" height="2.6" rx="1.3" fill="${skin.glowColor}"/>
      ${hull}
      <rect x="24" y="40.5" width="46" height="4.2" rx="2" fill="${skin.stripeColor}"/>
      <circle cx="22" cy="44.5" r="1.4" fill="${INK}"/><circle cx="72" cy="44.5" r="1.4" fill="${INK}"/>
      <rect x="14" y="46.5" width="66" height="4.5" rx="2" fill="${skin.bodyDark}" stroke="${INK}" stroke-width="2"/>
      <rect x="14" y="48.5" width="66" height="13.5" rx="6.8" fill="#2A2E22" stroke="${TRACK_INK}" stroke-width="2.5"/>
      <circle cx="23" cy="55.2" r="4.1" fill="#A9B08E" stroke="${TRACK_INK}" stroke-width="1.5"/>
      <circle cx="35" cy="55.2" r="3.7" fill="#8E9677" stroke="${TRACK_INK}" stroke-width="1.4"/>
      <circle cx="47" cy="55.2" r="3.7" fill="#8E9677" stroke="${TRACK_INK}" stroke-width="1.4"/>
      <circle cx="59" cy="55.2" r="3.7" fill="#8E9677" stroke="${TRACK_INK}" stroke-width="1.4"/>
      <circle cx="71" cy="55.2" r="4.1" fill="#A9B08E" stroke="${TRACK_INK}" stroke-width="1.5"/>
    </svg>
  `;
}
