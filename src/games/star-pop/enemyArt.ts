import { darken, lighten, mix, pathOf, plumpStarD, starD } from './shapes';
import type { BossEntity, CelebrationFriend, EnemyEntity } from './types';

/** One closed contour, so the outline never cuts through the cloud. Also runs on SvgPen. */
function traceUnifiedCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  wide = 1.08
): void {
  const rx = r * wide;
  const ry = r * 0.86;
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.68, cy + ry * 0.62);
  ctx.bezierCurveTo(
    cx - rx * 1.15,
    cy + ry * 0.62,
    cx - rx * 1.18,
    cy - ry * 0.14,
    cx - rx * 0.7,
    cy - ry * 0.24
  );
  ctx.bezierCurveTo(
    cx - rx * 0.68,
    cy - ry * 0.84,
    cx - rx * 0.18,
    cy - ry * 1.02,
    cx + rx * 0.04,
    cy - ry * 0.78
  );
  ctx.bezierCurveTo(
    cx + rx * 0.28,
    cy - ry * 1.04,
    cx + rx * 0.76,
    cy - ry * 0.78,
    cx + rx * 0.7,
    cy - ry * 0.22
  );
  ctx.bezierCurveTo(
    cx + rx * 1.18,
    cy - ry * 0.12,
    cx + rx * 1.14,
    cy + ry * 0.62,
    cx + rx * 0.68,
    cy + ry * 0.62
  );
  ctx.quadraticCurveTo(cx, cy + ry * 0.86, cx - rx * 0.68, cy + ry * 0.62);
  ctx.closePath();
}

/** Scalloped shade over the lower puffs of `traceUnifiedCloud`, sharing its exact outer edge. */
function shadeCloudBelly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  wide: number,
  color: string
): void {
  const x = (v: number) => cx + r * wide * v;
  const y = (v: number) => cy + r * 0.86 * v;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x(-1.046), y(0.228));
  ctx.bezierCurveTo(x(-1.04), y(0.43), x(-0.915), y(0.62), x(-0.68), y(0.62));
  ctx.quadraticCurveTo(x(0), y(0.86), x(0.68), y(0.62));
  ctx.bezierCurveTo(x(0.91), y(0.62), x(1.035), y(0.435), x(1.043), y(0.238));
  ctx.quadraticCurveTo(x(0.72), y(0.52), x(0.36), y(0.3));
  ctx.quadraticCurveTo(x(0), y(0.58), x(-0.36), y(0.3));
  ctx.quadraticCurveTo(x(-0.72), y(0.52), x(-1.046), y(0.228));
  ctx.closePath();
  ctx.fill();
}

function drawToyCrown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  halfW: number,
  height: number,
  fill = '#FFD43B',
  edge = '#7F4F00',
  gemColor = '#E63946'
): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(2.2, halfW * 0.12);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - halfW, baseY);
  ctx.lineTo(cx - halfW * 1.22, baseY - height * 0.82);
  ctx.lineTo(cx - halfW * 0.42, baseY - height * 0.38);
  ctx.lineTo(cx, baseY - height);
  ctx.lineTo(cx + halfW * 0.42, baseY - height * 0.38);
  ctx.lineTo(cx + halfW * 1.22, baseY - height * 0.82);
  ctx.lineTo(cx + halfW, baseY);
  ctx.quadraticCurveTo(cx, baseY + height * 0.18, cx - halfW, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = gemColor;
  ctx.beginPath();
  ctx.arc(cx, baseY - height * 0.26, Math.max(2.4, halfW * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#56B4FF';
  ctx.beginPath();
  ctx.arc(cx - halfW * 0.56, baseY - height * 0.22, Math.max(1.8, halfW * 0.11), 0, Math.PI * 2);
  ctx.arc(cx + halfW * 0.56, baseY - height * 0.22, Math.max(1.8, halfW * 0.11), 0, Math.PI * 2);
  ctx.fill();
}

function drawEnemyFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  eyeSpread: number,
  charging: boolean,
  flinch: boolean,
  blink: boolean
): void {
  ctx.fillStyle = 'rgba(255, 112, 152, 0.65)';
  ctx.beginPath();
  ctx.ellipse(cx - eyeSpread * 1.5, cy + 4, 4.1, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeSpread * 1.5, cy + 4, 4.1, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (flinch) {
    ctx.strokeStyle = '#1B253A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - eyeSpread - 2.6, cy - 3.2);
    ctx.lineTo(cx - eyeSpread + 2.2, cy - 0.8);
    ctx.lineTo(cx - eyeSpread - 2.6, cy + 1.6);
    ctx.moveTo(cx + eyeSpread + 2.6, cy - 3.2);
    ctx.lineTo(cx + eyeSpread - 2.2, cy - 0.8);
    ctx.lineTo(cx + eyeSpread + 2.6, cy + 1.6);
    ctx.stroke();
  } else if (blink) {
    ctx.strokeStyle = '#1B253A';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(cx - eyeSpread, cy - 0.4, 2.8, Math.PI + 0.3, -0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + eyeSpread, cy - 0.4, 2.8, Math.PI + 0.3, -0.3);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1B253A';
    ctx.beginPath();
    ctx.arc(cx - eyeSpread, cy - 1, 3.3, 0, Math.PI * 2);
    ctx.arc(cx + eyeSpread, cy - 1, 3.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx - eyeSpread - 1, cy - 2.1, 1.25, 0, Math.PI * 2);
    ctx.arc(cx + eyeSpread - 1, cy - 2.1, 1.25, 0, Math.PI * 2);
    ctx.fill();

    if (charging) {
      ctx.strokeStyle = '#1B253A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - eyeSpread - 3.2, cy - 5.8);
      ctx.lineTo(cx - eyeSpread + 2.4, cy - 4.1);
      ctx.moveTo(cx + eyeSpread + 3.2, cy - 5.8);
      ctx.lineTo(cx + eyeSpread - 2.4, cy - 4.1);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#1B253A';
  ctx.lineWidth = 2.1;
  if (flinch) {
    ctx.beginPath();
    ctx.arc(cx, cy + 6.8, 3.2, Math.PI + 0.4, -0.4);
    ctx.stroke();
  } else if (charging) {
    ctx.fillStyle = '#FF5D8F';
    ctx.beginPath();
    ctx.arc(cx, cy + 5.2, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy + 2.8, 4.1, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
}

type Spot = readonly [x: number, y: number, turn: number];

/** Wear below 60% and again below 32% health: cracks on hard shells, sticking plasters on soft bodies. */
function drawWear(
  ctx: CanvasRenderingContext2D,
  hpRatio: number,
  kind: 'crack' | 'plaster',
  size: number,
  ink: string,
  spots: readonly [Spot, Spot]
): void {
  const count = hpRatio < 0.32 ? 2 : hpRatio < 0.6 ? 1 : 0;
  for (const [x, y, turn] of spots.slice(0, count)) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(size, size);
    ctx.strokeStyle = ink;
    if (kind === 'crack') {
      ctx.lineWidth = 0.13;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0.22, 0.3);
      ctx.lineTo(-0.02, 0.5);
      ctx.lineTo(0.2, 1);
      ctx.moveTo(-0.02, 0.5);
      ctx.lineTo(-0.3, 0.68);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFD9A8';
      ctx.lineWidth = 0.1;
      ctx.beginPath();
      ctx.roundRect(-0.62, -0.24, 1.24, 0.48, 0.22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F2A65A';
      ctx.fillRect(-0.22, -0.19, 0.44, 0.38);
    }
    ctx.restore();
  }
}

/** Curved shade along the bottom of an ellipse body; needs no clip. */
function shadeBelly(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  depth = 0.45
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI);
  ctx.ellipse(cx, cy, rx, ry * depth, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
}

function paintSwirl(
  ctx: CanvasRenderingContext2D,
  rIn: number,
  rOut: number,
  blades: number,
  turn: number,
  color: string
): void {
  const step = (Math.PI * 2) / blades;
  const mid = (rIn + rOut) * 0.5;
  const at = (rad: number, a: number) => [Math.cos(a) * rad, Math.sin(a) * rad] as const;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < blades; i++) {
    const a = turn + i * step;
    ctx.moveTo(...at(rIn, a));
    ctx.quadraticCurveTo(...at(mid, a + step * 0.08), ...at(rOut, a + step * 0.5));
    ctx.arc(0, 0, rOut, a + step * 0.5, a + step);
    ctx.quadraticCurveTo(...at(mid, a + step * 0.58), ...at(rIn, a + step * 0.5));
    ctx.closePath();
  }
  ctx.fill();
}

export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyEntity,
  time: number,
  calm = false
): void {
  if (e.entryDelay > 0) return;

  const t = calm ? 0 : time;
  const isCharging = e.chargeTimer > 0;
  const isDiveWarn = e.diveState === 'telegraph';
  const flinch = e.hitFlash > 0;
  const blink = !calm && !flinch && !isCharging && ((time + e.phase * 1.7) % 3.8) < 0.13;
  const hpRatio = e.maxHp > 0 ? e.hp / e.maxHp : 1;

  ctx.save();
  const jitterX = !calm && ((isCharging && e.archetype === 'burst') || isDiveWarn) ? Math.sin(t * 62) * 3.5 : 0;
  ctx.translate(e.x + jitterX, e.y);

  let rot = calm ? 0 : Math.sin(t * 5.2 + e.phase) * 0.07;
  let sx = 1;
  let sy = 1;
  if (isCharging) {
    if (e.archetype === 'puffer' || e.archetype === 'split-orb') {
      const puff = 1 + (0.42 - e.chargeTimer) * 0.42;
      sx = puff;
      sy = puff;
    } else if (e.archetype === 'spinner' || e.archetype === 'mini-spiral') {
      rot += (0.42 - e.chargeTimer) * 12;
    } else if (e.archetype === 'aimed-fan') {
      rot += Math.sin(t * 30) * 0.18;
    }
  } else if (e.attackFlash > 0) {
    sx = 0.91;
    sy = 1.12;
  }

  if (flinch) {
    sx *= 1.14;
    sy *= 0.88;
  }

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  const r = e.radius;
  // Spinning bodies keep their face level, so it always reads as a face.
  const levelFace = () => ctx.rotate(-rot);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isCharging || isDiveWarn) {
    const pulseR = r + 7 + (calm ? 0 : Math.sin(t * 32) * 2.5);
    ctx.fillStyle = isDiveWarn ? 'rgba(255, 217, 61, 0.36)' : 'rgba(255, 93, 143, 0.34)';
    ctx.strokeStyle = isDiveWarn ? '#FF9F1C' : '#FF5D8F';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (e.kind === 'bonus-pinata') {
    const spin = calm ? 0.15 : t * 1.3;
    ctx.save();
    ctx.rotate(spin);

    ctx.lineWidth = 3.2;
    const tasselColors = ['#FF6B9D', '#64DFDF', '#FFD93D'];
    for (let k = -1; k <= 1; k++) {
      ctx.strokeStyle = tasselColors[k + 1];
      ctx.beginPath();
      ctx.moveTo(k * r * 0.44, r * 0.72);
      ctx.quadraticCurveTo(k * r * 0.56, r * 1.1, k * r * 0.34, r * 1.28);
      ctx.stroke();
    }

    const bodyPath = pathOf(plumpStarD(0, 0, r * 1.18, r * 0.64, 0));
    ctx.fillStyle = flinch ? '#FFFFFF' : '#FFD93D';
    ctx.fill(bodyPath);

    ctx.save();
    ctx.clip(bodyPath);
    ctx.fillStyle = '#FF6B9D';
    ctx.fillRect(-r * 1.2, -r * 0.26, r * 2.4, r * 0.42);
    ctx.fillStyle = '#64DFDF';
    ctx.fillRect(-r * 1.2, r * 0.24, r * 2.4, r * 0.36);
    ctx.fillStyle = '#FFF9DB';
    ctx.fillRect(-r * 1.2, -r * 0.9, r * 2.4, r * 0.34);
    ctx.restore();

    ctx.strokeStyle = '#8F4E00';
    ctx.lineWidth = 3.4;
    ctx.stroke(bodyPath);
    ctx.restore();

    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#8F4E00';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawEnemyFace(ctx, 0, 1, 6.5, false, flinch, blink);
  } else if (e.kind === 'balloon-cloud') {
    ctx.strokeStyle = '#BCE6FF';
    ctx.lineWidth = 2.4;
    const wag = calm ? 0 : Math.sin(t * 7 + e.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.68);
    ctx.quadraticCurveTo(5 + wag, r * 0.96, -2 - wag, r * 1.18);
    ctx.stroke();

    ctx.fillStyle = flinch ? '#FFF9DB' : '#FFFFFF';
    traceUnifiedCloud(ctx, 0, 0, r);
    ctx.fill();
    shadeCloudBelly(ctx, 0, 0, r, 1.08, flinch ? '#FFE8A3' : '#CFE9FF');

    ctx.strokeStyle = 'rgba(130, 184, 232, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-r * 0.36, -r * 0.08, r * 0.32, Math.PI * 0.95, Math.PI * 1.6);
    ctx.stroke();

    ctx.strokeStyle = '#2B5E9E';
    ctx.lineWidth = 3.2;
    traceUnifiedCloud(ctx, 0, 0, r);
    ctx.stroke();

    drawEnemyFace(ctx, 0, 3, 6.8, isCharging, flinch, blink);
  } else if (e.kind === 'paper-bird') {
    const flap = calm ? 0 : Math.sin(t * (isCharging ? 24 : 11) + e.phase) * 5.5;
    const mainFill = flinch ? '#FFFFFF' : isCharging ? '#FFE066' : '#FFD166';
    const shadeFill = flinch ? '#FFF4CC' : '#F4A236';
    const edge = '#8F4E00';

    ctx.fillStyle = shadeFill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.72);
    ctx.quadraticCurveTo(r * 0.56, r * 0.3, r * 1.18, -r * 0.28 + flap);
    ctx.quadraticCurveTo(r * 0.55, -r * 0.62 + flap * 0.4, 0, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = mainFill;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.72);
    ctx.quadraticCurveTo(-r * 0.56, r * 0.3, -r * 1.18, -r * 0.28 + flap);
    ctx.quadraticCurveTo(-r * 0.55, -r * 0.62 + flap * 0.4, 0, -r * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = lighten(mainFill, 0.36);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.62);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(0, r * 0.72);
    ctx.lineTo(-r * 0.42, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF7B29';
    ctx.beginPath();
    ctx.moveTo(-4, r * 0.45);
    ctx.lineTo(4, r * 0.45);
    ctx.lineTo(0, r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawEnemyFace(ctx, 0, -2, 5.5, isCharging, flinch, blink);
  } else if (e.kind === 'windmill-spinner') {
    ctx.save();
    ctx.rotate(calm ? 0.3 : t * (isCharging ? 9.5 : 4));
    const bladeColors = ['#FF6B9D', '#FFD93D', '#64DFDF', '#52C472'];
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2);
      const col = flinch ? '#FFFFFF' : bladeColors[k];
      ctx.fillStyle = col;
      ctx.strokeStyle = '#1E2C56';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(r * 0.4, -r * 0.78, r * 1.12, -r * 0.56, r * 1.12, 0.04);
      ctx.bezierCurveTo(r * 0.72, r * 0.46, r * 0.25, r * 0.36, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = lighten(col, 0.4);
      ctx.beginPath();
      ctx.moveTo(r * 0.22, -r * 0.08);
      ctx.quadraticCurveTo(r * 0.62, -r * 0.42, r * 0.88, -r * 0.14);
      ctx.quadraticCurveTo(r * 0.55, -r * 0.04, r * 0.22, -r * 0.08);
      ctx.closePath();
      ctx.fill();

      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#1E2C56';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    levelFace();
    drawEnemyFace(ctx, 0, 1, 5.2, isCharging, flinch, blink);
  } else if (e.kind === 'swirl-candy') {
    const edge = '#7D1742';
    for (const side of [-1, 1]) {
      ctx.fillStyle = flinch ? '#FFFFFF' : '#FFB3CE';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.72, 0);
      ctx.lineTo(side * r * 1.32, -r * 0.54);
      ctx.quadraticCurveTo(side * r * 1.18, -r * 0.22, side * r * 1.34, 0);
      ctx.quadraticCurveTo(side * r * 1.18, r * 0.22, side * r * 1.32, r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = flinch ? '#FFFFFF' : '#FF6FA3';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();
    paintSwirl(ctx, r * 0.3, r * 0.88, 7, t * 0.9 + e.phase, flinch ? '#FFE3EE' : '#FFF5D6');

    ctx.fillStyle = flinch ? '#FFFFFF' : '#FF9DC0';
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, Math.PI * 1.12, Math.PI * 1.42);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    drawEnemyFace(ctx, 0, 1, 6.2, isCharging, flinch, blink);
  } else if (e.kind === 'donut-ufo') {
    drawDonutUfoBody(ctx, r, flinch, isCharging, blink);
  } else if (e.kind === 'gummy-tank') {
    const edge = '#164F29';
    const base = flinch ? '#FFFFFF' : '#4BC76E';
    const shade = flinch ? '#EAFCEB' : '#2FA152';

    for (const side of [-1, 1]) {
      ctx.fillStyle = base;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(side * r * 0.62, -r * 0.6, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9BF0B1';
      ctx.beginPath();
      ctx.arc(side * r * 0.62, -r * 0.6, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = base;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.94, -r * 0.72, r * 1.88, r * 1.5, r * 0.56);
    ctx.fill();

    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.roundRect(-r * 0.86, r * 0.14, r * 1.72, r * 0.6, r * 0.32);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, -r * 0.42);
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.6, r * 0.1, -r * 0.54);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-r * 0.94, -r * 0.72, r * 1.88, r * 1.5, r * 0.56);
    ctx.stroke();

    ctx.fillStyle = '#4B5B7A';
    ctx.beginPath();
    ctx.arc(0, r * 0.42, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isCharging ? '#FF4D79' : '#FFD93D';
    ctx.beginPath();
    ctx.arc(0, r * 0.42, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-2, r * 0.42 - 2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    drawWear(ctx, hpRatio, 'plaster', r * 0.4, edge, [
      [r * 0.58, -r * 0.44, 0.7],
      [-r * 0.6, r * 0.36, -0.6],
    ]);
    drawEnemyFace(ctx, 0, -5, 7.5, isCharging, flinch, blink);
  } else if (e.kind === 'space-jelly') {
    const edge = '#5B2389';
    for (let k = -1; k <= 1; k++) {
      const sway = Math.sin(t * 7.5 + e.phase + k * 1.2) * r * 0.16;
      const tx = k * r * 0.42;
      const half = r * 0.17;
      ctx.fillStyle = k === 0 ? '#FFA3E4' : '#E0B0FF';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tx - half, r * 0.2);
      ctx.bezierCurveTo(tx - half + sway, r * 0.55, tx - half - sway, r * 0.8, tx - half * 0.7 + sway * 0.5, r * 1.08);
      ctx.quadraticCurveTo(tx + sway * 0.5, r * 1.26, tx + half * 0.7 + sway * 0.5, r * 1.08);
      ctx.bezierCurveTo(tx + half - sway, r * 0.8, tx + half + sway, r * 0.55, tx + half, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const traceBell = () => {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, Math.PI, 0);
      ctx.quadraticCurveTo(r * 0.65, r * 0.52, r * 0.3, r * 0.3);
      ctx.quadraticCurveTo(0, r * 0.52, -r * 0.3, r * 0.3);
      ctx.quadraticCurveTo(-r * 0.65, r * 0.52, -r * 0.88, 0);
      ctx.closePath();
    };
    ctx.fillStyle = flinch ? '#FFFFFF' : '#C77DFF';
    traceBell();
    ctx.fill();

    ctx.fillStyle = flinch ? '#EBD6FF' : '#A855EE';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, -Math.PI * 0.5, 0);
    ctx.quadraticCurveTo(r * 0.65, r * 0.52, r * 0.3, r * 0.3);
    ctx.quadraticCurveTo(r * 0.6, r * 0.2, r * 0.6, 0);
    ctx.ellipse(0, 0, r * 0.6, r * 0.88, 0, 0, -Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.64, Math.PI * 1.12, Math.PI * 1.5);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    traceBell();
    ctx.stroke();

    drawEnemyFace(ctx, 0, -4, 6.2, isCharging, flinch, blink);
  } else if (e.kind === 'starfish') {
    const spin = calm ? 0.2 : t * 1.5 + e.phase;
    const edge = '#8A3B00';
    ctx.save();
    ctx.rotate(spin);
    const starPath = pathOf(plumpStarD(0, 0, r * 1.18, r * 0.58, 0));
    ctx.fillStyle = flinch ? '#FFFFFF' : '#FF9F1C';
    ctx.fill(starPath);

    ctx.fillStyle = flinch ? '#FFF3D6' : '#F27D16';
    ctx.fill(pathOf(plumpStarD(1.5, 2, r * 0.96, r * 0.48, 0)));

    ctx.fillStyle = '#FFF3C4';
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.2;
    ctx.stroke(starPath);
    ctx.restore();

    levelFace();
    drawEnemyFace(ctx, 0, 1, 6, isCharging, flinch, blink);
  } else if (e.kind === 'bubble-clam') {
    const openGap = isCharging ? 9.5 : 3.5;
    const edge = '#75123C';
    const fill = flinch ? '#FFFFFF' : '#FF85AC';

    ctx.fillStyle = '#471036';
    ctx.beginPath();
    ctx.ellipse(0, 1, r * 0.88, r * 0.42 + openGap * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = mix(fill, edge, 0.18);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, openGap, r * 1.06, r * 0.56, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const pearlR = isCharging ? 10.5 : 7.8;
    ctx.fillStyle = isCharging ? '#FFF5B8' : '#E8FAFF';
    ctx.strokeStyle = '#2B9EB3';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 1.5, pearlR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-pearlR * 0.32, 1.5 - pearlR * 0.32, pearlR * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -openGap, r * 1.06, r * 0.62, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = mix(fill, edge, 0.32);
    ctx.lineWidth = 1.8;
    for (const dx of [-0.52, 0, 0.52]) {
      ctx.beginPath();
      ctx.moveTo(dx * r * 0.45, -openGap);
      ctx.lineTo(dx * r * 0.9, -openGap - r * 0.46);
      ctx.stroke();
    }

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -openGap, r * 1.06, r * 0.62, 0, Math.PI, 0);
    ctx.closePath();
    ctx.stroke();

    drawWear(ctx, hpRatio, 'crack', r * 0.42, edge, [
      [r * 0.6, openGap + r * 0.1, 0.5],
      [-r * 0.62, openGap + r * 0.1, -0.4],
    ]);
    drawEnemyFace(ctx, 0, -openGap - r * 0.35, 6, isCharging, flinch, blink);
  } else if (e.kind === 'mini-comet') {
    const wag = Math.sin(t * 20 + e.phase) * 3;
    ctx.fillStyle = '#FF7B29';
    ctx.strokeStyle = '#8A2C08';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.76, -r * 0.1);
    ctx.bezierCurveTo(-r * 1.05, -r * 0.8, -r * 0.62, -r * 1.1, -r * 0.7 + wag * 0.5, -r * 1.5);
    ctx.quadraticCurveTo(-r * 0.36, -r * 1.3, -r * 0.27, -r * 1.12);
    ctx.quadraticCurveTo(-r * 0.12, -r * 1.6, wag, -r * 1.95);
    ctx.quadraticCurveTo(r * 0.24, -r * 1.5, r * 0.31, -r * 1.08);
    ctx.quadraticCurveTo(r * 0.42, -r * 1.24, r * 0.7 + wag * 0.5, -r * 1.42);
    ctx.bezierCurveTo(r * 0.62, -r * 1.1, r * 1.05, -r * 0.8, r * 0.76, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.5);
    ctx.bezierCurveTo(-r * 0.56, -r * 1.05, -r * 0.16, -r * 1.2, wag * 0.6, -r * 1.62);
    ctx.bezierCurveTo(r * 0.2, -r * 1.2, r * 0.56, -r * 1.05, r * 0.56, -r * 0.5);
    ctx.closePath();
    ctx.fill();

    const edge = '#163B7A';
    ctx.fillStyle = flinch ? '#FFFFFF' : '#4D96FF';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3375D6';
    ctx.beginPath();
    ctx.arc(r * 0.36, -r * 0.34, r * 0.2, 0, Math.PI * 2);
    ctx.arc(-r * 0.42, r * 0.24, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.66, Math.PI * 1.1, Math.PI * 1.48);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    drawEnemyFace(ctx, 0, 2, 6.4, isCharging, flinch, blink);
  } else if (e.kind === 'meteor-crab') {
    const edge = '#6E130F';
    const pinch = calm ? 0 : Math.sin(t * 11 + e.phase) * 0.24;

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      for (const dy of [0.22, 0.5]) {
        const legWag = calm ? 0 : Math.sin(t * 14 + e.phase + dy * 8) * 2.5;
        ctx.beginPath();
        ctx.moveTo(side * r * 0.72, r * dy);
        ctx.lineTo(side * r * 1.16, r * (dy + 0.18) + legWag);
        ctx.stroke();
      }
    }

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * r * 0.94, -r * 0.5);
      ctx.rotate(side * (0.3 + pinch * 0.5));
      ctx.fillStyle = flinch ? '#FFFFFF' : '#FF595E';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.37, -Math.PI * 0.5 + 0.5, Math.PI * 1.5 - 0.5);
      ctx.lineTo(0, r * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = flinch ? '#FFFFFF' : '#FF7B54';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 3, r * 0.98, r * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    shadeBelly(ctx, 0, 3, r * 0.98, r * 0.74, flinch ? '#FFE0D2' : '#DE5532');
    ctx.strokeStyle = 'rgba(255,235,205,0.68)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, r * 0.72, r * 0.48, 0, Math.PI * 1.15, Math.PI * 1.6);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 3, r * 0.98, r * 0.74, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawWear(ctx, hpRatio, 'crack', r * 0.42, edge, [
      [r * 0.52, -r * 0.46, 0.1],
      [-r * 0.74, r * 0.06, -0.3],
    ]);
    drawEnemyFace(ctx, 0, 2, 7.2, isCharging, flinch, blink);
  } else if (e.kind === 'prism-drone') {
    const edge = '#0E4878';
    const base = flinch ? '#FFFFFF' : isCharging ? '#FFF3B0' : '#64E6DA';

    ctx.fillStyle = base;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.14);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(0, r * 1.14);
    ctx.lineTo(-r * 0.92, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flinch ? '#EEF9F8' : '#26B8B8';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.14);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(0, r * 1.14);
    ctx.lineTo(r * 0.25, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.88);
    ctx.lineTo(r * 0.34, 0);
    ctx.lineTo(0, r * 0.88);
    ctx.lineTo(-r * 0.44, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.14);
    ctx.lineTo(r * 0.92, 0);
    ctx.lineTo(0, r * 1.14);
    ctx.lineTo(-r * 0.92, 0);
    ctx.closePath();
    ctx.stroke();

    drawEnemyFace(ctx, 0, 1, 6, isCharging, flinch, blink);
  } else if (e.kind === 'crystal-captain') {
    const edge = '#3B1173';
    const traceHex = (rad: number) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    ctx.fillStyle = flinch ? '#FFFFFF' : '#B56BF5';
    traceHex(r * 1.05);
    ctx.fill();

    ctx.fillStyle = flinch ? '#F8EFFF' : '#D9A7FF';
    traceHex(r * 0.72);
    ctx.fill();

    ctx.strokeStyle = '#7C32BF';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r * 0.72, Math.sin(ang) * r * 0.72);
      ctx.lineTo(Math.cos(ang) * r * 1.05, Math.sin(ang) * r * 1.05);
      ctx.stroke();
    }

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.2;
    traceHex(r * 1.05);
    ctx.stroke();

    drawWear(ctx, hpRatio, 'crack', r * 0.44, edge, [
      [r * 0.6, -r * 0.72, 0.2],
      [-r * 0.72, r * 0.2, -0.5],
    ]);
    levelFace();
    drawEnemyFace(ctx, 0, 2, 7.2, isCharging, flinch, blink);
  } else {
    // goofy-alien
    const edge = '#165E30';
    const sway = calm ? 0 : Math.sin(t * 9 + e.phase) * 2.4;

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 9, -r * 0.68);
      ctx.quadraticCurveTo(side * 15, -r * 1.02, side * (15 + sway * side * 0.4), -r * 1.18);
      ctx.stroke();
      ctx.fillStyle = isCharging ? '#FF4D79' : '#FFD93D';
      ctx.beginPath();
      ctx.arc(side * (15 + sway * side * 0.4), -r * 1.18, isCharging ? 6 : 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = flinch ? '#FFFFFF' : '#4FBD60';
      ctx.beginPath();
      ctx.ellipse(side * r * 0.94, 0, r * 0.24, r * 0.16, side * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = flinch ? '#FFFFFF' : '#6BCB77';
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.94, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    shadeBelly(ctx, 0, 2, r * 0.94, r * 0.8, flinch ? '#DDF5E1' : '#47A856');
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.62, Math.PI * 1.15, Math.PI * 1.55);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 2, r * 0.94, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawEnemyFace(ctx, 0, 2, 7.2, isCharging, flinch, blink);
  }

  if (e.isCaptain) {
    drawToyCrown(ctx, 0, -r * 0.76, 14, 14.5);
  }

  if (e.dropPowerUp) {
    ctx.strokeStyle = '#FFD93D';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 9 + (calm ? 0 : Math.sin(t * 7.5) * 2.2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();

  // Shown only once damaged, so full formations stay clean.
  if (e.hp < e.maxHp && e.hp > 0) {
    const barW = Math.max(30, e.radius * 1.45);
    const barH = 5.5;
    const bx = e.x - barW * 0.5;
    const by = e.y - e.radius - (e.isCaptain ? 20 : 12);
    const ratio = Math.max(0, Math.min(1, e.hp / e.maxHp));

    ctx.save();
    ctx.fillStyle = 'rgba(14, 20, 44, 0.72)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, barW + 2, barH + 2, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ratio > 0.55 ? '#52E589' : ratio > 0.28 ? '#FFD93D' : '#FF5D8F';
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(3, barW * ratio), barH, 3);
    ctx.fill();
    ctx.restore();
  }
}

/** Also drawn on the hub card through SvgPen. */
export function drawDonutUfoBody(
  ctx: CanvasRenderingContext2D,
  r: number,
  flinch: boolean,
  charging: boolean,
  blink: boolean
): void {
  const donutEdge = '#7A3500';
  ctx.fillStyle = flinch ? '#FFFFFF' : '#E8832E';
  ctx.strokeStyle = donutEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 5.5, r * 1.14, r * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = flinch ? '#FFFFFF' : '#FFA64D';
  ctx.beginPath();
  ctx.ellipse(0, 2.5, r * 1.12, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FF79B0';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.96, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const sprinkles: Array<[number, number, string]> = [
    [-r * 0.55, 2, '#FFD93D'],
    [0, 5, '#64DFDF'],
    [r * 0.55, 2, '#6BCB77'],
    [-r * 0.28, -2, '#FFFFFF'],
    [r * 0.28, -2, '#FFF3B0'],
  ];
  for (const [sx, sy, col] of sprinkles) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = charging ? '#FFF3B0' : '#A8F0FF';
  ctx.strokeStyle = '#1D4D7A';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, -3.5, r * 0.58, Math.PI, 0);
  ctx.quadraticCurveTo(0, 1, -r * 0.58, -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -3.5, r * 0.42, Math.PI * 1.15, Math.PI * 1.5);
  ctx.stroke();

  drawEnemyFace(ctx, 0, -9.5, 5.2, charging, flinch, blink);
}

type BossLook = Pick<BossEntity, 'mood' | 'hitFlash' | 'phase2'>;

/** Crowned cloud king without its face; the hub card shows him too. */
export function drawKingPuffBody(
  ctx: CanvasRenderingContext2D,
  r: number,
  flinch: boolean,
  stormy: boolean
): void {
  const edge = '#265896';
  const trace = () => traceUnifiedCloud(ctx, 0, 4, r * 1.02, 1.12);

  ctx.fillStyle = flinch ? '#FFF9DB' : '#FFFFFF';
  trace();
  ctx.fill();
  shadeCloudBelly(ctx, 0, 4, r * 1.02, 1.12, flinch ? '#FFE8A3' : stormy ? '#B9C9F7' : '#CDE6FF');

  ctx.strokeStyle = stormy ? 'rgba(120, 140, 214, 0.6)' : 'rgba(130, 184, 232, 0.6)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.24, r * 0.36, Math.PI * 1.02, Math.PI * 1.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.78, r * 0.18, r * 0.26, Math.PI * 1.5, Math.PI * 1.98);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-r * 0.78, r * 0.2, r * 0.26, Math.PI * 1.02, Math.PI * 1.48);
  ctx.stroke();

  ctx.strokeStyle = edge;
  ctx.lineWidth = 4.4;
  ctx.lineJoin = 'round';
  trace();
  ctx.stroke();

  drawToyCrown(ctx, 0, -r * 0.64, 30, 34);
}

export function drawBossFace(
  ctx: CanvasRenderingContext2D,
  cx: number,
  faceY: number,
  eyeSpread: number,
  eyeR: number,
  b: BossLook,
  time: number,
  calm: boolean
): void {
  const blink = !calm && b.mood === 'happy' && b.hitFlash <= 0 && ((time + 1.1) % 4.1) < 0.14;
  const flinch = b.hitFlash > 0;
  const angryBrows = b.phase2 || b.mood === 'puff' || b.mood === 'super';

  const cheekR = b.mood === 'puff' ? 12 : 8.5;
  ctx.fillStyle = 'rgba(255, 108, 152, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx - eyeSpread - 11, faceY + 10.5, cheekR, cheekR * 0.68, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + eyeSpread + 11, faceY + 10.5, cheekR, cheekR * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();

  for (const sign of [-1, 1]) {
    const ex = cx + sign * eyeSpread;
    const ey = faceY - 4;

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1B253A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (b.mood === 'dizzy') {
      ctx.strokeStyle = '#1B253A';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      const spin = calm ? 0 : time * 7;
      ctx.arc(ex, ey, eyeR * 0.48, spin, spin + Math.PI * 1.45);
      ctx.stroke();
    } else if (flinch) {
      ctx.strokeStyle = '#1B253A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ex - sign * 4.5, ey - 4);
      ctx.lineTo(ex + sign * 3.5, ey);
      ctx.lineTo(ex - sign * 4.5, ey + 4);
      ctx.stroke();
    } else if (blink) {
      ctx.strokeStyle = '#1B253A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ex, ey + 1, eyeR * 0.55, Math.PI + 0.3, -0.3);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#1B253A';
      ctx.beginPath();
      ctx.arc(ex, ey + 0.6, eyeR * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.18, ey - eyeR * 0.2, eyeR * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + eyeR * 0.22, ey + eyeR * 0.2, eyeR * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }

    if (angryBrows && b.mood !== 'dizzy') {
      ctx.strokeStyle = '#1B253A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ex + sign * (eyeR * 0.78), ey - eyeR * 1.15);
      ctx.lineTo(ex - sign * (eyeR * 0.68), ey - eyeR * 0.72);
      ctx.stroke();
    }
  }

  ctx.strokeStyle = '#1B253A';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (b.mood === 'puff' || b.mood === 'oops') {
    ctx.fillStyle = '#FF5D8F';
    ctx.beginPath();
    ctx.arc(cx, faceY + 14, b.mood === 'puff' ? 9.5 : 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (b.mood === 'super') {
    ctx.fillStyle = '#FF5D8F';
    ctx.beginPath();
    ctx.arc(cx, faceY + 8, 12, 0.05, Math.PI - 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(cx, faceY + 8, 10.5, 0.16, Math.PI - 0.16);
    ctx.stroke();
  }
}

export function drawBoss(
  ctx: CanvasRenderingContext2D,
  b: BossEntity,
  time: number,
  calm = false
): void {
  const t = calm ? 0 : time;
  const r = b.def.radius;
  const hpRatio = b.maxHp > 0 ? b.hp / b.maxHp : 1;
  const flinch = b.hitFlash > 0;

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (b.phase2) {
    const hue = (t * 150) % 360;
    ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.72)`;
    ctx.lineWidth = 5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24 + (calm ? 0 : Math.sin(t * 9) * 4.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (b.telegraphTimer > 0) {
    const pulse = calm ? 1.04 : 1 + Math.sin(t * 26) * 0.07;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255, 240, 168, 0.32)';
    ctx.strokeStyle = 'rgba(255, 212, 72, 0.65)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (b.attackAnimTimer > 0) {
    const kick = Math.sin((b.attackAnimTimer / 0.34) * Math.PI);
    ctx.scale(1 + kick * 0.09, 1 - kick * 0.07);
  }
  if (flinch) {
    ctx.scale(1.06, 0.94);
  }

  let faceY = 2;
  let customFaceDrawn = false;

  if (b.def.kind === 'fluffy-blimp') {
    const edge = '#1C4B82';
    const gondolaY = r * 0.6;
    ctx.fillStyle = '#FFD43B';
    ctx.strokeStyle = '#7F4F00';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(-27, gondolaY - 6, 54, 27, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7BDFF2';
    for (const px of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(px, gondolaY + 10, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const side of [-1, 1]) {
      ctx.fillStyle = '#FF6B9D';
      ctx.strokeStyle = '#851842';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(side * r * 0.72, -16);
      ctx.quadraticCurveTo(side * r * 1.24, -22, side * r * 1.18, 2);
      ctx.quadraticCurveTo(side * r * 1.14, 24, side * r * 0.72, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = flinch ? '#FFF9DB' : '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0, -8, r * 1.06, r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -8, r * 1.04, r * 0.74, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#CFE9FF';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 1.1, r * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 178, 230, 0.55)';
    ctx.lineWidth = 2.4;
    for (const gx of [0.34, 0.72]) {
      ctx.beginPath();
      ctx.ellipse(0, -8, r * gx, r * 0.76, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
    for (const [color, width] of [['#FFD93D', 20], ['#64C8F0', 13]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(-r * 1.1, 6);
      ctx.quadraticCurveTo(0, 26, r * 1.1, 6);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -10, r * 0.78, r * 0.52, 0, Math.PI * 1.15, Math.PI * 1.62);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, -8, r * 1.06, r * 0.76, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawWear(ctx, hpRatio, 'plaster', 22, edge, [
      [r * 0.72, -r * 0.5, 0.7],
      [-r * 0.72, -r * 0.5, -0.7],
    ]);
    faceY = -14;
  } else if (b.def.kind === 'king-puff') {
    drawKingPuffBody(ctx, r, flinch, b.phase2);
    drawWear(ctx, hpRatio, 'plaster', 28, '#265896', [
      [r * 0.6, -r * 0.42, 0.6],
      [-r * 0.8, r * 0.36, -0.5],
    ]);
    faceY = 4;
  } else if (b.def.kind === 'lollipop-turret') {
    const edge = '#7D1742';
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.roundRect(-9, r * 0.54, 18, 50, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FF79A8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-7, r * 1.02);
    ctx.lineTo(7, r * 1.1);
    ctx.moveTo(-7, r * 1.18);
    ctx.lineTo(7, r * 1.26);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * (b.phase2 ? 3 : 1.7));
    ctx.fillStyle = flinch ? '#FFFFFF' : '#FF7EA8';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    paintSwirl(ctx, r * 0.16, r * 0.94, 8, 0, flinch ? '#FFE3EE' : '#FFF1CC');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.fillStyle = '#FFD93D';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Calm centre so the face stays readable over the spin
    ctx.fillStyle = flinch ? '#FFFFFF' : '#FFA3C2';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, Math.PI * 1.1, Math.PI * 1.42);
    ctx.stroke();

    drawWear(ctx, hpRatio, 'plaster', 24, edge, [
      [r * 0.58, -r * 0.52, 0.8],
      [-r * 0.6, r * 0.5, 0.8],
    ]);
    faceY = 0;
  } else if (b.def.kind === 'captain-donut') {
    const edge = '#753100';
    ctx.fillStyle = flinch ? '#FFF3D6' : '#E37E29';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 16, r * 1.18, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flinch ? '#FFF9E8' : '#FFA64D';
    ctx.beginPath();
    ctx.ellipse(0, 10, r * 1.16, r * 0.54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FF79B0';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 1.02, r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    const sprinkleColors = ['#FFD93D', '#52E589', '#64DFDF', '#FFFFFF', '#C77DFF'];
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + t * 0.45;
      ctx.fillStyle = sprinkleColors[i % sprinkleColors.length];
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r * 0.76, 6 + Math.sin(ang) * r * 0.28, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#A8F0FF';
    ctx.strokeStyle = '#1D4D7A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -8, r * 0.62, Math.PI, 0);
    ctx.quadraticCurveTo(0, 2, -r * 0.62, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.82)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, -8, r * 0.48, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();

    ctx.fillStyle = '#1D2E6B';
    ctx.strokeStyle = '#0E173B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-26, -r * 0.66);
    ctx.quadraticCurveTo(-30, -r * 0.96, 0, -r * 1.04);
    ctx.quadraticCurveTo(30, -r * 0.96, 26, -r * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD43B';
    ctx.beginPath();
    ctx.roundRect(-28, -r * 0.72, 56, 8, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fill(pathOf(starD(0, -r * 0.85, 7, 3.2, 5, 0)));

    drawWear(ctx, hpRatio, 'plaster', 28, edge, [
      [r * 0.86, r * 0.2, -0.5],
      [-r * 0.86, r * 0.22, 0.5],
    ]);
    faceY = -26;
  } else if (b.def.kind === 'starfish-boss') {
    const edge = '#823600';
    ctx.save();
    ctx.rotate(t * (b.phase2 ? 2.2 : 1.15));

    const outer = pathOf(plumpStarD(0, 0, r * 1.18, r * 0.58, 0));
    ctx.fillStyle = flinch ? '#FFF9DB' : '#FF9F1C';
    ctx.fill(outer);

    ctx.fillStyle = flinch ? '#FFF3C4' : '#E87A0C';
    ctx.fill(pathOf(plumpStarD(2, 3, r * 0.98, r * 0.48, 0)));

    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const mx = Math.cos(ang) * r * 0.74;
      const my = Math.sin(ang) * r * 0.74;
      ctx.fillStyle = '#64DFDF';
      ctx.strokeStyle = '#125A6E';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(mx, my, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(mx - 2.4, my - 2.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.4;
    ctx.stroke(outer);
    ctx.restore();

    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawWear(ctx, hpRatio, 'plaster', 22, edge, [
      [r * 0.36, -r * 0.36, 0.8],
      [-r * 0.36, r * 0.4, 0.8],
    ]);
    faceY = 2;
  } else if (b.def.kind === 'giggle-octo') {
    const edge = '#431578';
    for (let i = -2; i <= 2; i++) {
      const sway = calm ? 0 : Math.sin(t * (b.phase2 ? 7.5 : 5) + i * 1.15) * 14;
      const bx = i * 21;
      const tipX = i * 25 - sway;
      const tipY = r * 1.12;
      const ctrlX = i * 28 + sway;
      const ctrlY = r * 0.74;

      ctx.fillStyle = i % 2 === 0 ? '#9B5DE5' : '#8546D4';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(bx - 9, r * 0.24);
      ctx.quadraticCurveTo(ctrlX - 7, ctrlY, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX + 8, ctrlY, bx + 9, r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E8CCFF';
      ctx.beginPath();
      ctx.arc((bx + ctrlX) * 0.5, r * 0.54, 3.2, 0, Math.PI * 2);
      ctx.arc((ctrlX + tipX) * 0.52, r * 0.84, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = flinch ? '#F3D9FA' : '#B16CEA';
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.84, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();

    shadeBelly(ctx, 0, -6, r * 0.84, r * 0.8, flinch ? '#DDBBF0' : '#8C44CF', 0.62);

    ctx.fillStyle = '#64DFDF';
    ctx.strokeStyle = '#196B7A';
    ctx.lineWidth = 2.4;
    for (const [sx, sy, sr] of [[-26, -r * 0.44, 9.5], [26, -r * 0.44, 9.5], [0, -r * 0.62, 6.5]] as const) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, -6, r * 0.64, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.84, r * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();

    drawWear(ctx, hpRatio, 'plaster', 28, edge, [
      [r * 0.52, -r * 0.24, 0.7],
      [-r * 0.52, r * 0.4, 0.5],
    ]);
    faceY = 2;
  } else if (b.def.kind === 'ufo-twins') {
    // Stepped side by side so the pair fills the same circle the engine hits.
    for (const sign of [-1, 1]) {
      const bob = Math.sin(t * 6.5 + sign) * 4;
      const bodyCol = flinch ? '#FFFFFF' : sign < 0 ? '#4D96FF' : '#FF6B9D';
      const rimEdge = sign < 0 ? '#183C80' : '#851842';

      ctx.save();
      ctx.translate(sign * 31, sign * 17 + bob);
      ctx.scale(1.12, 1.12);
      ctx.fillStyle = darken(bodyCol, 0.3);
      ctx.strokeStyle = rimEdge;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 17, 36, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#B8F2E6';
      ctx.beginPath();
      ctx.arc(0, 4, 29, Math.PI, 0);
      ctx.quadraticCurveTo(0, 18, -29, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 4, 22, Math.PI * 1.12, Math.PI * 1.44);
      ctx.stroke();
      drawBossFace(ctx, 0, -5, 10, 6.6, b, time, calm);

      // Front rim overlaps the dome, so the pilot sits inside
      ctx.fillStyle = bodyCol;
      ctx.strokeStyle = rimEdge;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-40, 11);
      ctx.quadraticCurveTo(0, 21, 40, 11);
      ctx.bezierCurveTo(44, 26, 20, 31, 0, 31);
      ctx.bezierCurveTo(-20, 31, -44, 26, -40, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 1.8;
      for (const lx of [-22, 0, 22]) {
        ctx.fillStyle = lx === 0 ? '#FFFFFF' : '#FFD93D';
        ctx.beginPath();
        ctx.arc(lx, 23.5 - Math.abs(lx) * 0.12, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    drawWear(ctx, hpRatio, 'plaster', 17, '#1C3C6B', [
      [49, -1, 0.85],
      [-50, -35, -0.85],
    ]);
    customFaceDrawn = true;
  } else if (b.def.kind === 'prism-sentinel') {
    const edge = '#2C1270';
    ctx.strokeStyle = 'rgba(114, 239, 221, 0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.15, r * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    for (let i = 0; i < 4; i++) {
      const ang = t * (b.phase2 ? 2.5 : 1.4) + (i * Math.PI) / 2;
      const sx = Math.cos(ang) * r * 1.15;
      const sy = Math.sin(ang) * r * 0.78;
      ctx.fillStyle = i % 2 === 0 ? '#72EFDD' : '#F4B9FF';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18);
      ctx.lineTo(sx + 12, sy);
      ctx.lineTo(sx, sy + 18);
      ctx.lineTo(sx - 12, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 14);
      ctx.lineTo(sx + 4, sy);
      ctx.lineTo(sx, sy + 14);
      ctx.lineTo(sx - 5, sy);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = flinch ? '#FFFFFF' : '#9B5DE5';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.98);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r * 0.98);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = flinch ? '#F2E5FF' : '#7132BD';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.98);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r * 0.98);
    ctx.lineTo(r * 0.25, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.36)';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.76);
    ctx.lineTo(r * 0.42, 0);
    ctx.lineTo(0, r * 0.76);
    ctx.lineTo(-r * 0.42, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.98);
    ctx.lineTo(r * 0.88, 0);
    ctx.lineTo(0, r * 0.98);
    ctx.lineTo(-r * 0.88, 0);
    ctx.closePath();
    ctx.stroke();

    drawWear(ctx, hpRatio, 'crack', 26, edge, [
      [r * 0.36, -r * 0.56, 0.4],
      [-r * 0.48, r * 0.3, -0.5],
    ]);
    faceY = 0;
  } else if (b.def.kind === 'empress-nova') {
    const hue = (t * 85) % 360;
    const flap = calm ? 0 : Math.sin(t * 6.5) * 7.5;
    const edge = '#2E1366';

    for (const sign of [-1, 1]) {
      const outerWing = `hsl(${(hue + sign * 35 + 360) % 360}, 88%, 70%)`;
      const innerWing = `hsl(${(hue + sign * 85 + 360) % 360}, 92%, 78%)`;
      ctx.fillStyle = outerWing;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sign * 30, -14);
      ctx.quadraticCurveTo(sign * (r * 0.96), -42 + flap, sign * (r * 1.4), -36 + flap);
      ctx.quadraticCurveTo(sign * (r * 1.34), -6 + flap, sign * (r * 1.16), 6 + flap);
      ctx.quadraticCurveTo(sign * (r * 1.36), 20 + flap, sign * (r * 1.28), 38 + flap);
      ctx.quadraticCurveTo(sign * (r * 0.88), 42, sign * 38, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = innerWing;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(sign * 34, -8);
      ctx.quadraticCurveTo(sign * (r * 0.9), -26 + flap, sign * (r * 1.2), -22 + flap);
      ctx.quadraticCurveTo(sign * (r * 1.12), 2 + flap, sign * (r * 0.92), 8 + flap);
      ctx.quadraticCurveTo(sign * (r * 0.7), 18, sign * 36, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(Math.sin(t * 2) * 0.06);
    const starPath = pathOf(plumpStarD(0, 8, r * 1.02, r * 0.62));
    ctx.fillStyle = flinch ? '#FFFFFF' : '#FFD43B';
    ctx.fill(starPath);
    ctx.fillStyle = flinch ? '#FFF9DB' : '#F4A21B';
    ctx.fill(pathOf(plumpStarD(2, 10, r * 0.85, r * 0.52)));
    ctx.fillStyle = '#FFF6CF';
    ctx.beginPath();
    ctx.arc(0, 7, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8A4B00';
    ctx.lineWidth = 4.6;
    ctx.stroke(starPath);
    drawToyCrown(ctx, 0, -r * 0.5, 32, 46, '#72EFDD', '#144278', '#FF5D8F');
    ctx.restore();

    drawWear(ctx, hpRatio, 'plaster', 28, '#8A4B00', [
      [r * 0.62, -r * 0.16, 0.5],
      [-r * 0.44, r * 0.62, 0.6],
    ]);
    faceY = 7;
  } else {
    const discoHue = (t * 130) % 360;
    const edge = '#24165E';

    ctx.fillStyle = '#6C5AD0';
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 20, r * 1.2, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = flinch ? '#FFFFFF' : `hsl(${discoHue}, 82%, 64%)`;
    ctx.beginPath();
    ctx.ellipse(0, 13, r * 1.22, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = `hsl(${(discoHue + i * 48 + 360) % 360}, 96%, 70%)`;
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(i * 25, 32 - i * i * 1.7, 7.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(i * 25 - 2, 30 - i * i * 1.7, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // The king sits in a dark cockpit well: the clip hides him below its front lip.
    const wellY = 0;
    const wellW = r * 0.62;
    const wellH = r * 0.17;
    ctx.fillStyle = '#1C1250';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.ellipse(0, wellY, wellW, wellH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 1.3, -r * 1.6);
    ctx.lineTo(r * 1.3, -r * 1.6);
    ctx.lineTo(wellW, wellY);
    ctx.ellipse(0, wellY, wellW, wellH, 0, 0, Math.PI);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = flinch ? '#E8FCEB' : '#5FD372';
    ctx.strokeStyle = '#185E30';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, -18, r * 0.55, r * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, -18, r * 0.44, Math.PI * 1.08, Math.PI * 1.34);
    ctx.stroke();
    ctx.restore();

    drawToyCrown(ctx, 0, -r * 0.68, 26, 28);
    drawWear(ctx, hpRatio, 'plaster', 28, edge, [
      [r * 0.9, r * 0.1, -0.4],
      [-r * 0.9, r * 0.12, 0.4],
    ]);
    faceY = -26;
  }

  if (!customFaceDrawn) {
    const eyeSpread = b.def.isGiant ? 21 : 17.5;
    const eyeR = b.def.isGiant ? 12.2 : 10.2;
    drawBossFace(ctx, 0, faceY, eyeSpread, eyeR, b, time, calm);
  }

  ctx.restore();
}

export function drawCelebrationFriend(
  ctx: CanvasRenderingContext2D,
  f: CelebrationFriend,
  time: number,
  calm = false
): void {
  const t = calm ? 0 : time;
  ctx.save();
  const bounceY = Math.sin(t * 7 + f.phase) * 11;
  ctx.translate(f.x, f.y + bounceY);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const wave = Math.sin(t * 14 + f.phase) * 9;
  const edge = darken(f.color, 0.5);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-22, 4);
  ctx.quadraticCurveTo(-28, -4, -34, -10 + wave);
  ctx.moveTo(22, 4);
  ctx.quadraticCurveTo(28, -4, 34, -10 - wave);
  ctx.stroke();
  ctx.strokeStyle = f.color;
  ctx.lineWidth = 4.4;
  ctx.stroke();

  if (f.kind === 'star') {
    const star = pathOf(plumpStarD(0, 0, 35, 20));
    ctx.save();
    ctx.rotate(Math.sin(t * 4 + f.phase) * 0.12);
    ctx.fillStyle = f.color;
    ctx.fill(star);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.5;
    ctx.stroke(star);
    ctx.restore();
  } else {
    ctx.fillStyle = f.color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, 17, Math.PI * 1.15, Math.PI * 1.5);
    ctx.stroke();
  }

  drawEnemyFace(ctx, 0, 2, 7.2, false, false, false);
  ctx.restore();
}
