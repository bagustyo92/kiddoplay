import { darken, lighten, mix, pathOf, plumpStarD } from './shapes';
import type { ShipConfig } from './types';

interface ShipInk {
  ink: string;
  primary: string;
  primaryShade: string;
  primaryHi: string;
  secondary: string;
  secondaryShade: string;
  secondaryHi: string;
  accent: string;
  accentShade: string;
  glass: string;
  glassDeep: string;
  metalHi: string;
}

const inkCache = new Map<string, ShipInk>();

function shipInkFor(ship: ShipConfig): ShipInk {
  let ink = inkCache.get(ship.id);
  if (!ink) {
    ink = {
      ink: darken(ship.outlineColor, 0.28),
      primary: ship.primaryColor,
      primaryShade: mix(ship.primaryColor, ship.outlineColor, 0.22),
      primaryHi: lighten(ship.primaryColor, 0.52),
      secondary: ship.secondaryColor,
      secondaryShade: mix(ship.secondaryColor, ship.outlineColor, 0.28),
      secondaryHi: lighten(ship.secondaryColor, 0.36),
      accent: ship.accentColor,
      accentShade: mix(ship.accentColor, ship.outlineColor, 0.26),
      glass: ship.windowColor,
      glassDeep: mix(ship.windowColor, '#1D3B6E', 0.28),
      metalHi: '#B6C5E3',
    };
    inkCache.set(ship.id, ink);
  }
  return ink;
}

function drawThruster(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  nozzleW: number,
  flameLen: number,
  outerColor: string,
  midColor: string,
  inkColor: string,
  puffPhase: number
): void {
  const half = nozzleW * 0.5;
  const bellBottom = topY + 6.5;

  ctx.fillStyle = outerColor;
  ctx.strokeStyle = darken(outerColor, 0.38);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.9, bellBottom - 1);
  ctx.bezierCurveTo(
    cx - half * 1.15,
    bellBottom + flameLen * 0.45,
    cx - half * 0.3,
    bellBottom + flameLen * 0.9,
    cx,
    bellBottom + flameLen
  );
  ctx.bezierCurveTo(
    cx + half * 0.3,
    bellBottom + flameLen * 0.9,
    cx + half * 1.15,
    bellBottom + flameLen * 0.45,
    cx + half * 0.9,
    bellBottom - 1
  );
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = midColor;
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.6, bellBottom - 1);
  ctx.quadraticCurveTo(cx, bellBottom + flameLen * 0.78, cx + half * 0.6, bellBottom - 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFDF4';
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.32, bellBottom - 1);
  ctx.quadraticCurveTo(cx, bellBottom + flameLen * 0.46, cx + half * 0.32, bellBottom - 1);
  ctx.closePath();
  ctx.fill();

  if (flameLen > 12) {
    const dotY = bellBottom + flameLen + 3.2 + puffPhase * 2.4;
    ctx.fillStyle = midColor;
    ctx.beginPath();
    ctx.arc(cx, dotY, Math.max(1.5, half * 0.24), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#637396';
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.72, topY - 1);
  ctx.lineTo(cx + half * 0.72, topY - 1);
  ctx.lineTo(cx + half * 1.08, bellBottom);
  ctx.quadraticCurveTo(cx, bellBottom + 2.4, cx - half * 1.08, bellBottom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#C4D3EE';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - half * 0.45, topY + 1);
  ctx.lineTo(cx - half * 0.62, bellBottom - 1.5);
  ctx.stroke();
}

function drawCanopy(
  ctx: CanvasRenderingContext2D,
  ink: ShipInk,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tilt: number,
  blink: boolean
): void {
  const shiftX = Math.max(-2.2, Math.min(2.2, tilt * 2.2));

  ctx.fillStyle = ink.metalHi;
  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx + 2.4, ry + 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink.glass;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ink.glassDeep;
  ctx.globalAlpha = 0.42;
  ctx.beginPath();
  ctx.ellipse(cx + rx * 0.14, cy + ry * 0.28, rx * 0.76, ry * 0.56, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(rx, ry) * 0.72, Math.PI * 1.12, Math.PI * 1.55);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(cx - rx * 0.55, cy + ry * 0.08, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  const fx = cx + shiftX;
  const eyeSpread = rx * 0.35;
  const eyeY = cy - ry * 0.08;

  ctx.fillStyle = 'rgba(255, 118, 155, 0.65)';
  ctx.beginPath();
  ctx.ellipse(fx - eyeSpread * 1.45, eyeY + 3.6, 2.7, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(fx + eyeSpread * 1.45, eyeY + 3.6, 2.7, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (blink) {
    ctx.strokeStyle = '#1B2438';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(fx - eyeSpread, eyeY + 0.5, 2.4, Math.PI + 0.3, -0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(fx + eyeSpread, eyeY + 0.5, 2.4, Math.PI + 0.3, -0.3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1B2438';
    ctx.beginPath();
    ctx.arc(fx - eyeSpread, eyeY, 2.45, 0, Math.PI * 2);
    ctx.arc(fx + eyeSpread, eyeY, 2.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(fx - eyeSpread - 0.7, eyeY - 0.9, 0.95, 0, Math.PI * 2);
    ctx.arc(fx + eyeSpread - 0.7, eyeY - 0.9, 0.95, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#1B2438';
  ctx.lineWidth = 1.9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(fx, eyeY + 2.4, 3.6, 0.22, Math.PI - 0.22);
  ctx.stroke();
}

function drawRivets(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<[number, number]>,
  color: string,
  r = 1.25
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [rx, ry] of pts) {
    ctx.moveTo(rx + r, ry);
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawSculptedHull(
  ctx: CanvasRenderingContext2D,
  ink: ShipInk,
  topY: number,
  midW: number,
  tailW: number,
  tailY: number
): void {
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(0, topY);
    ctx.bezierCurveTo(midW * 0.96, topY + 13, midW * 1.1, tailY - 19, tailW, tailY);
    ctx.quadraticCurveTo(0, tailY + 3.5, -tailW, tailY);
    ctx.bezierCurveTo(-midW * 1.1, tailY - 19, -midW * 0.96, topY + 13, 0, topY);
    ctx.closePath();
  };

  ctx.fillStyle = ink.primary;
  trace();
  ctx.fill();

  ctx.fillStyle = ink.primaryShade;
  ctx.beginPath();
  ctx.moveTo(0, topY);
  ctx.bezierCurveTo(midW * 0.96, topY + 13, midW * 1.1, tailY - 19, tailW, tailY);
  ctx.lineTo(tailW * 0.42, tailY + 1.2);
  ctx.bezierCurveTo(midW * 0.62, tailY - 17, midW * 0.56, topY + 14, 0, topY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ink.primaryHi;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-midW * 0.36, topY + 12);
  ctx.quadraticCurveTo(-midW * 0.68, (topY + tailY) * 0.45, -tailW * 0.64, tailY - 6);
  ctx.stroke();

  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = 2.7;
  ctx.lineJoin = 'round';
  trace();
  ctx.stroke();
}

/**
 * The only drawing of the ten ships: playfield, wingmen, hangar, map marker, summary and hub card.
 * It also runs on SvgPen, so use nothing SvgPen lacks (clip, gradients, drawImage, strokeRect).
 */
export function drawShipModel(
  ctx: CanvasRenderingContext2D,
  ship: ShipConfig,
  x: number,
  y: number,
  scale: number,
  tilt: number,
  time: number,
  calm = false
): void {
  const ink = shipInkFor(ship);
  const t = calm ? 0.3 : time;
  const bankSquash = 1 - Math.min(0.1, Math.abs(tilt) * 0.08);
  const flamePulse = calm ? 0 : Math.sin(t * 28) * 3.8;
  const puffPhase = calm ? 0 : (Math.sin(t * 16) + 1) * 0.5;
  const blink = !calm && t > 1.2 && ((t + ship.id.length * 0.7) % 4.3) < 0.13;

  const flameOuter =
    ship.id === 'unicorn-jet'
      ? '#C77DFF'
      : ship.id === 'galaxy-phoenix'
        ? '#FF6B35'
        : ship.id === 'bubble-ufo'
          ? '#4CC9F0'
          : '#FF7B29';
  const flameMid =
    ship.id === 'unicorn-jet'
      ? '#8CE8FF'
      : ship.id === 'bubble-ufo'
        ? '#B8F7FF'
        : '#FFE066';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.25);
  ctx.scale(scale * bankSquash, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (ship.id === 'bubble-ufo') {
    ctx.translate(0, 3.5);
    drawThruster(ctx, -12, 16, 10, 12 + flamePulse * 0.7, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 12, 16, 10, 12 + flamePulse * 0.7, flameOuter, flameMid, ink.ink, puffPhase);

    ctx.fillStyle = ink.secondaryShade;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 12.5, 32, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.secondary;
    ctx.beginPath();
    ctx.ellipse(0, 8.5, 35, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ink.secondaryHi;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 6.5, 29, 8.5, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.ellipse(0, 8.5, 35, 13.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    const lights: Array<[number, number]> = [
      [-23, 10],
      [-12, 14],
      [0, 15.2],
      [12, 14],
      [23, 10],
    ];
    lights.forEach(([lx, ly], idx) => {
      const lit = idx % 2 === 0 ? ink.accent : ink.primary;
      ctx.fillStyle = lit;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(lx - 1, ly - 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = ink.primary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.arc(0, 3.5, 22.5, Math.PI, 0);
    ctx.quadraticCurveTo(0, 8.5, -22.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.primaryShade;
    ctx.beginPath();
    ctx.arc(0, 3.5, 20.5, -Math.PI * 0.34, 0);
    ctx.quadraticCurveTo(10, 5.5, 7, -14);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.lineTo(0, -27);
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = ink.metalHi;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = ink.ink;
    ctx.fillStyle = ink.accent;
    ctx.beginPath();
    ctx.arc(0, -29.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-1.2, -30.7, 1.3, 0, Math.PI * 2);
    ctx.fill();

    drawCanopy(ctx, ink, 0, -4.5, 11.6, 10.6, tilt, blink);
  } else if (ship.id === 'candy-jet') {
    drawThruster(ctx, -9.5, 20, 9.5, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 9.5, 20, 9.5, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.secondary;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 12, -10);
      ctx.bezierCurveTo(side * 25, -4, side * 36, 8, side * 37, 18);
      ctx.quadraticCurveTo(side * 28, 25, side * 19, 20);
      ctx.lineTo(side * 11, 21);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ink.secondaryShade;
      ctx.beginPath();
      ctx.moveTo(side * 12, 14);
      ctx.lineTo(side * 34, 15);
      ctx.quadraticCurveTo(side * 27, 23, side * 18, 19);
      ctx.lineTo(side * 11, 20);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink.accent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(side * 16, 4);
      ctx.quadraticCurveTo(side * 24, 9, side * 31, 14);
      ctx.stroke();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 12, -10);
      ctx.bezierCurveTo(side * 25, -4, side * 36, 8, side * 37, 18);
      ctx.quadraticCurveTo(side * 28, 25, side * 19, 20);
      ctx.lineTo(side * 11, 21);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = ink.accent;
      ctx.beginPath();
      ctx.ellipse(side * 35.5, 14, 3.6, 6.2, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -36, 17.5, 13.5, 22);

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(7.5, -30, 11.5, -23, 12.5, -17);
    ctx.quadraticCurveTo(0, -14, -12.5, -17);
    ctx.bezierCurveTo(-11.5, -23, -7.5, -30, 0, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.accent;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14.2, 13);
    ctx.quadraticCurveTo(0, 16, 14.2, 13);
    ctx.lineTo(13.2, 19);
    ctx.quadraticCurveTo(0, 22, -13.2, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawRivets(ctx, [[-8, 16], [0, 17.2], [8, 16]], ink.ink, 1.15);
    drawCanopy(ctx, ink, 0, -2, 10.4, 10.4, tilt, blink);
  } else if (ship.id === 'bumble-ship') {
    const wingBeat = calm ? 0 : Math.sin(t * 24) * 3.5;
    ctx.translate(0, 3);

    drawThruster(ctx, 0, 22, 11, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 16, 0);
      ctx.rotate(side * (-0.28 + wingBeat * 0.04));

      ctx.fillStyle = 'rgba(218, 246, 255, 0.72)';
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(side * 12, 9, 10.5, 6.2, side * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(242, 252, 255, 0.88)';
      ctx.beginPath();
      ctx.ellipse(side * 15, -1, 15.5, 9.2, side * -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(130, 195, 226, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(side * 4, 0);
      ctx.quadraticCurveTo(side * 14, -4, side * 24, -2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 7, -27);
      ctx.quadraticCurveTo(side * 14, -36, side * 12, -40);
      ctx.stroke();
      ctx.fillStyle = ink.primary;
      ctx.beginPath();
      ctx.arc(side * 12, -40.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = ink.primary;
    ctx.beginPath();
    ctx.ellipse(0, -1, 21, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = ink.primaryShade;
    ctx.beginPath();
    ctx.ellipse(8.5, 1, 12, 24, 0.08, -Math.PI * 0.45, Math.PI * 0.48);
    ctx.fill();

    ctx.fillStyle = '#4B2E08';
    ctx.beginPath();
    ctx.moveTo(-19.8, 7);
    ctx.quadraticCurveTo(0, 12, 19.8, 7);
    ctx.lineTo(18.2, 13.5);
    ctx.quadraticCurveTo(0, 18.2, -18.2, 13.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = ink.secondary;
    ctx.beginPath();
    ctx.moveTo(-16.2, 16.5);
    ctx.quadraticCurveTo(0, 20.8, 16.2, 16.5);
    ctx.lineTo(13, 21.8);
    ctx.quadraticCurveTo(0, 25.5, -13, 21.8);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-1, -2, 16.2, Math.PI * 0.96, Math.PI * 1.32);
    ctx.stroke();

    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, -1, 21, 28, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawCanopy(ctx, ink, 0, -4, 11, 10.6, tilt, blink);
  } else if (ship.id === 'dino-shuttle') {
    drawThruster(ctx, -11, 21, 10, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 11, 21, 10, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.secondary;
      ctx.beginPath();
      ctx.moveTo(side * 16, -9);
      ctx.quadraticCurveTo(side * 28, -6, side * 36, 3);
      ctx.quadraticCurveTo(side * 29, 7, side * 24, 9);
      ctx.quadraticCurveTo(side * 34, 13, side * 38, 22);
      ctx.quadraticCurveTo(side * 24, 25, side * 14, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = ink.secondaryHi;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 21, -3.5);
      ctx.quadraticCurveTo(side * 26, -1.5, side * 30, 2);
      ctx.stroke();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.4;
      ctx.fillStyle = ink.accent;
      ctx.beginPath();
      ctx.ellipse(side * 22, 16, 4.5, 6.2, side * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -36, 21, 16.5, 23);

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(4.5, -24);
    ctx.lineTo(-4.5, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.accent;
    ctx.beginPath();
    ctx.moveTo(-12.5, 13.5);
    ctx.quadraticCurveTo(0, 10.5, 12.5, 13.5);
    ctx.quadraticCurveTo(10, 21, 0, 22);
    ctx.quadraticCurveTo(-10, 21, -12.5, 13.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawRivets(ctx, [[-11, -16], [11, -16], [-7, 17], [7, 17]], ink.ink, 1.2);
    drawCanopy(ctx, ink, 0, -1.5, 10.8, 10.6, tilt, blink);
  } else if (ship.id === 'starfish-fighter') {
    drawThruster(ctx, -11, 20, 9.5, 14 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 11, 20, 9.5, 14 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    const outerPath = pathOf(plumpStarD(0, 1, 41, 19.5, 0));
    ctx.fillStyle = ink.secondary;
    ctx.fill(outerPath);
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.7;
    ctx.stroke(outerPath);

    const innerPath = pathOf(plumpStarD(0, 1, 31.5, 15, 0));
    ctx.fillStyle = ink.primary;
    ctx.fill(innerPath);

    ctx.fillStyle = ink.accent;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const dx = Math.cos(a) * 20.5;
      const dy = 1 + Math.sin(a) * 20.5;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke(innerPath);

    drawCanopy(ctx, ink, 0, 0, 10.8, 10.6, tilt, blink);
  } else if (ship.id === 'unicorn-jet') {
    const wingLift = calm ? 0 : Math.sin(t * 14) * 2.2;
    drawThruster(ctx, -8.5, 20, 9, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 8.5, 20, 9, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.accent;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 12, 6);
      ctx.quadraticCurveTo(side * 34, 10 + wingLift, side * 30, 24 + wingLift * 0.5);
      ctx.quadraticCurveTo(side * 20, 26, side * 12, 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ink.secondary;
      ctx.beginPath();
      ctx.moveTo(side * 13, -6);
      ctx.bezierCurveTo(side * 28, -12 + wingLift, side * 41, 0 + wingLift, side * 36, 14 + wingLift * 0.6);
      ctx.quadraticCurveTo(side * 26, 17, side * 21, 12);
      ctx.quadraticCurveTo(side * 17, 16, side * 11, 14);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink.secondaryHi;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 17, -2);
      ctx.quadraticCurveTo(side * 28, -3 + wingLift * 0.6, side * 32, 7 + wingLift * 0.4);
      ctx.stroke();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(side * 13, -6);
      ctx.bezierCurveTo(side * 28, -12 + wingLift, side * 41, 0 + wingLift, side * 36, 14 + wingLift * 0.6);
      ctx.quadraticCurveTo(side * 26, 17, side * 21, 12);
      ctx.quadraticCurveTo(side * 17, 16, side * 11, 14);
      ctx.closePath();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -31, 19, 15, 22);

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#7A4C00';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -24);
    ctx.quadraticCurveTo(-3.5, -35, 0, -45);
    ctx.quadraticCurveTo(3.5, -35, 6, -24);
    ctx.quadraticCurveTo(0, -21.5, -6, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFF7C2';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-3.8, -28);
    ctx.lineTo(3.4, -30.5);
    ctx.moveTo(-2.6, -34);
    ctx.lineTo(2.4, -36);
    ctx.stroke();

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.accent;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 6, -24);
      ctx.quadraticCurveTo(side * 14, -31, side * 15, -20);
      ctx.quadraticCurveTo(side * 11, -17, side * 6, -24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    drawCanopy(ctx, ink, 0, 0, 10.8, 10.6, tilt, blink);
  } else if (ship.id === 'dragon-rocket') {
    const flap = calm ? 0 : Math.sin(t * 15) * 2.5;
    drawThruster(ctx, -9.5, 21, 9.5, 16 + flamePulse, '#FF595E', '#FFD93D', ink.ink, puffPhase);
    drawThruster(ctx, 9.5, 21, 9.5, 16 + flamePulse, '#FF595E', '#FFD93D', ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.accent;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 14, -5);
      ctx.quadraticCurveTo(side * 28, -14 + flap, side * 40, -8 + flap);
      ctx.quadraticCurveTo(side * 36, 4 + flap * 0.6, side * 34, 15 + flap * 0.5);
      ctx.quadraticCurveTo(side * 28, 10, side * 24, 18);
      ctx.quadraticCurveTo(side * 18, 13, side * 13, 21);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink.accentShade;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 15, -1);
      ctx.lineTo(side * 37, -6 + flap);
      ctx.moveTo(side * 16, 4);
      ctx.lineTo(side * 32, 12 + flap * 0.5);
      ctx.stroke();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * 14, -5);
      ctx.quadraticCurveTo(side * 28, -14 + flap, side * 40, -8 + flap);
      ctx.quadraticCurveTo(side * 36, 4 + flap * 0.6, side * 34, 15 + flap * 0.5);
      ctx.quadraticCurveTo(side * 28, 10, side * 24, 18);
      ctx.quadraticCurveTo(side * 18, 13, side * 13, 21);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = ink.secondary;
      ctx.beginPath();
      ctx.arc(side * 39, -9 + flap, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -36, 20, 15.5, 22.5);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.secondary;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(side * 13, -20);
      ctx.quadraticCurveTo(side * 24, -26, side * 19, -42);
      ctx.quadraticCurveTo(side * 15, -32, side * 6, -29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-11, 14);
    ctx.quadraticCurveTo(0, 18.5, 11, 14);
    ctx.lineTo(9.5, 20.5);
    ctx.quadraticCurveTo(0, 24, -9.5, 20.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawCanopy(ctx, ink, 0, -1, 10.8, 10.6, tilt, blink);
  } else if (ship.id === 'crown-cruiser') {
    drawThruster(ctx, -10, 21, 10, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 10, 21, 10, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      const traceWing = () => {
        ctx.beginPath();
        ctx.moveTo(side * 14, -7);
        ctx.bezierCurveTo(side * 26, -3, side * 36, 7, side * 38, 17);
        ctx.quadraticCurveTo(side * 31, 26, side * 24, 24);
        ctx.quadraticCurveTo(side * 18, 21, side * 12, 22);
        ctx.closePath();
      };
      ctx.fillStyle = ink.secondary;
      traceWing();
      ctx.fill();

      ctx.fillStyle = ink.secondaryShade;
      ctx.beginPath();
      ctx.moveTo(side * 14, 15);
      ctx.quadraticCurveTo(side * 28, 19, side * 37, 16.5);
      ctx.quadraticCurveTo(side * 31, 26, side * 24, 24);
      ctx.quadraticCurveTo(side * 18, 21, side * 13, 22);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.6;
      traceWing();
      ctx.stroke();

      ctx.fillStyle = ink.accent;
      ctx.beginPath();
      ctx.arc(side * 28, 14, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(side * 28 - 1.2, 12.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    drawSculptedHull(ctx, ink, -33, 20.5, 16.5, 23);

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-16.5, 13.5);
    ctx.quadraticCurveTo(0, 17.5, 16.5, 13.5);
    ctx.lineTo(15.5, 19.5);
    ctx.quadraticCurveTo(0, 23, -15.5, 19.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -23);
    ctx.lineTo(-15.5, -36);
    ctx.lineTo(-5.5, -30);
    ctx.lineTo(0, -42);
    ctx.lineTo(5.5, -30);
    ctx.lineTo(15.5, -36);
    ctx.lineTo(12, -23);
    ctx.quadraticCurveTo(0, -20, -12, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ink.accent;
    ctx.beginPath();
    ctx.arc(0, -28.5, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawCanopy(ctx, ink, 0, -1.5, 10.8, 10.6, tilt, blink);
  } else if (ship.id === 'galaxy-phoenix') {
    const flap = calm ? 0 : Math.sin(t * 14) * 3;
    drawThruster(ctx, 0, 21, 13, 18 + flamePulse, '#FF5D8F', '#FFE066', ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.accent;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(side * 10, 14);
      ctx.quadraticCurveTo(side * 24, 24 + flap * 0.5, side * 19, 34);
      ctx.quadraticCurveTo(side * 12, 28, side * 7, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = ink.secondary;
      ctx.beginPath();
      ctx.moveTo(side * 13, -9);
      ctx.quadraticCurveTo(side * 28, -16 + flap, side * 43, -10 + flap);
      ctx.quadraticCurveTo(side * 38, 0 + flap, side * 33, 5 + flap * 0.8);
      ctx.quadraticCurveTo(side * 40, 11 + flap * 0.7, side * 37, 18 + flap * 0.5);
      ctx.quadraticCurveTo(side * 26, 20, side * 22, 16);
      ctx.quadraticCurveTo(side * 20, 23, side * 13, 22);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.fillStyle = ink.primary;
      ctx.beginPath();
      ctx.moveTo(side * 13, -3);
      ctx.quadraticCurveTo(side * 24, -6 + flap * 0.6, side * 32, -2 + flap * 0.6);
      ctx.quadraticCurveTo(side * 25, 7 + flap * 0.4, side * 13, 12);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = ink.accent;
      ctx.beginPath();
      ctx.arc(side * 37, -7 + flap, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -38, 19.5, 14.5, 22.5);

    ctx.fillStyle = ink.accent;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -33);
    ctx.lineTo(6.2, -22);
    ctx.lineTo(0, -14.5);
    ctx.lineTo(-6.2, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(2.4, -22);
    ctx.lineTo(0, -18);
    ctx.lineTo(-2.4, -22);
    ctx.closePath();
    ctx.fill();

    drawCanopy(ctx, ink, 0, 0, 10.8, 10.6, tilt, blink);
  } else {
    // star-rocket
    drawThruster(ctx, -8, 21, 9.5, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);
    drawThruster(ctx, 8, 21, 9.5, 15 + flamePulse, flameOuter, flameMid, ink.ink, puffPhase);

    for (const side of [-1, 1]) {
      ctx.fillStyle = ink.secondary;
      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(side * 15, -1);
      ctx.bezierCurveTo(side * 25, 5, side * 34, 15, side * 34, 25);
      ctx.quadraticCurveTo(side * 24, 24, side * 14, 22);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = ink.secondaryShade;
      ctx.beginPath();
      ctx.moveTo(side * 15, 15);
      ctx.lineTo(side * 33, 21);
      ctx.lineTo(side * 33, 25);
      ctx.quadraticCurveTo(side * 24, 24, side * 14, 22);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ink.secondaryHi;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(side * 18, 3);
      ctx.quadraticCurveTo(side * 26, 10, side * 30, 18);
      ctx.stroke();

      ctx.strokeStyle = ink.ink;
      ctx.lineWidth = 2.7;
      ctx.beginPath();
      ctx.moveTo(side * 15, -1);
      ctx.bezierCurveTo(side * 25, 5, side * 34, 15, side * 34, 25);
      ctx.quadraticCurveTo(side * 24, 24, side * 14, 22);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = ink.accent;
      ctx.beginPath();
      ctx.arc(side * 33, 23, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawSculptedHull(ctx, ink, -38, 20.5, 16, 23);

    ctx.fillStyle = ink.secondary;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.bezierCurveTo(9, -31, 14, -22, 15.6, -14.5);
    ctx.quadraticCurveTo(0, -11.5, -15.6, -14.5);
    ctx.bezierCurveTo(-14, -22, -9, -31, 0, -38);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ink.secondaryHi;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, -33);
    ctx.quadraticCurveTo(-8.5, -26, -10.5, -18);
    ctx.stroke();

    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.bezierCurveTo(9, -31, 14, -22, 15.6, -14.5);
    ctx.quadraticCurveTo(0, -11.5, -15.6, -14.5);
    ctx.bezierCurveTo(-14, -22, -9, -31, 0, -38);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = ink.accent;
    ctx.strokeStyle = ink.ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-16.5, 14.5);
    ctx.quadraticCurveTo(0, 17.8, 16.5, 14.5);
    ctx.lineTo(15.6, 20.5);
    ctx.quadraticCurveTo(0, 23.6, -15.6, 20.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawRivets(ctx, [[-10, 18], [0, 19.2], [10, 18], [-11, -13], [11, -13]], ink.ink, 1.2);
    drawCanopy(ctx, ink, 0, 0, 10.8, 10.8, tilt, blink);
  }

  ctx.restore();
}
