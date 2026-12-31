import { drawWorldBackdrop } from './backdrop';
import { drawBoss, drawCelebrationFriend, drawEnemy } from './enemyArt';
import { getShotStyleById } from './hangar';
import { pathOf, plumpStarD, seeded } from './shapes';
import { drawShipModel } from './shipArt';
import { getStarPopSprites } from './sprites';
import type {
  LaserBeamEntity,
  LightningArcEffect,
  PickupEntity,
  StarPopGameState,
} from './types';

export interface StarPopViewport {
  scale: number;
  offsetX: number;
  offsetY: number;
  arenaWidth: number;
  arenaHeight: number;
}

export function computeStarPopViewport(
  state: StarPopGameState,
  viewWidth: number,
  viewHeight: number
): StarPopViewport {
  const scale = Math.min(viewWidth / state.arenaWidth, viewHeight / state.arenaHeight);
  const drawW = state.arenaWidth * scale;
  const drawH = state.arenaHeight * scale;
  return {
    scale,
    offsetX: (viewWidth - drawW) * 0.5,
    offsetY: (viewHeight - drawH) * 0.5,
    arenaWidth: state.arenaWidth,
    arenaHeight: state.arenaHeight,
  };
}

export function screenToArena(
  screenX: number,
  screenY: number,
  vp: StarPopViewport
): { x: number; y: number } {
  return {
    x: (screenX - vp.offsetX) / vp.scale,
    y: (screenY - vp.offsetY) / vp.scale,
  };
}

function drawLaserBeam(
  ctx: CanvasRenderingContext2D,
  lb: LaserBeamEntity,
  arenaHeight: number,
  time: number
): void {
  ctx.save();
  const beamH = arenaHeight - lb.startY + 40;

  if (lb.phase === 'telegraph') {
    const blink = 0.32 + 0.35 * Math.abs(Math.sin(time * 16));
    ctx.fillStyle = `rgba(255, 93, 143, ${blink * 0.45})`;
    ctx.fillRect(lb.x - lb.width * 0.5, lb.startY, lb.width, beamH);

    ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 + blink * 0.45})`;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.moveTo(lb.x - lb.width * 0.5, lb.startY);
    ctx.lineTo(lb.x - lb.width * 0.5, arenaHeight + 20);
    ctx.moveTo(lb.x + lb.width * 0.5, lb.startY);
    ctx.lineTo(lb.x + lb.width * 0.5, arenaHeight + 20);
    ctx.stroke();
    ctx.setLineDash([]);

    const badgeR = lb.owner === 'enemy' ? 12 : 16;
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D90429';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY + 20, badgeR + Math.sin(time * 24) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Crisp vector exclamation mark (zero font/emoji dependency)
    const s = lb.owner === 'enemy' ? 0.78 : 1;
    ctx.fillStyle = '#D90429';
    ctx.beginPath();
    ctx.roundRect(lb.x - 2.4 * s, lb.startY + 20 - 8.5 * s, 4.8 * s, 10.5 * s, 2.4 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY + 20 + 6.4 * s, 2.7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const fadeMult = lb.phase === 'fade' ? Math.max(0, lb.timer / lb.duration) : 1;
    const w = lb.width * (0.94 + Math.sin(time * 40) * 0.08) * fadeMult;

    // Crimson edge first: a beam in a friendly colour must still read as hostile.
    ctx.globalAlpha = 0.6 * fadeMult;
    ctx.fillStyle = '#FF2A5B';
    ctx.fillRect(lb.x - w * 0.65, lb.startY, w * 1.3, beamH);

    ctx.globalAlpha = 0.95 * fadeMult;
    ctx.fillStyle = lb.color;
    ctx.fillRect(lb.x - w * 0.46, lb.startY, w * 0.92, beamH);

    ctx.globalAlpha = fadeMult;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lb.x - w * 0.2, lb.startY, w * 0.4, beamH);

    ctx.fillStyle = '#FF2A5B';
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY, w * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(lb.x, lb.startY, w * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawLightningArc(
  ctx: CanvasRenderingContext2D,
  arc: LightningArcEffect,
  time: number,
  calm: boolean
): void {
  const alpha = Math.max(0, Math.min(1, arc.life / arc.maxLife));
  if (alpha <= 0) return;

  const dx = arc.x2 - arc.x1;
  const dy = arc.y2 - arc.y1;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) return;

  const segments = Math.max(4, Math.min(8, Math.round(dist / 32)));
  const nx = -dy / dist;
  const ny = dx / dist;
  const bucket = calm ? 0 : Math.floor(time * 28);
  const rand = seeded(arc.seed * 9973 + bucket * 131);
  const pts: Array<[number, number]> = [[arc.x1, arc.y1]];
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const jitter = (rand() - 0.5) * 26;
    pts.push([arc.x1 + dx * f + nx * jitter, arc.y1 + dy * f + ny * jitter]);
  }
  pts.push([arc.x2, arc.y2]);

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer electric cyan glow
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = '#48CAE4';
  ctx.lineWidth = 10 * alpha + 3;
  trace();
  ctx.stroke();

  // Mid arc colour
  ctx.globalAlpha = alpha * 0.95;
  ctx.strokeStyle = arc.color;
  ctx.lineWidth = 4.6 * alpha + 1.5;
  trace();
  ctx.stroke();

  // Crisp white hot core
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.1 * alpha + 0.8;
  trace();
  ctx.stroke();

  // Endpoint spark flash
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#48CAE4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arc.x2, arc.y2, 5.5 * alpha + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/** Dashed beam that shows a pickup is being pulled toward the ship. */
function drawTractorLine(
  ctx: CanvasRenderingContext2D,
  item: PickupEntity,
  idle: number,
  playerX: number,
  playerY: number,
  magnetRadius: number
): void {
  const dist = Math.hypot(playerX - item.x, playerY - item.y);
  if (dist >= magnetRadius || dist <= 28) return;

  const alpha = Math.min(0.65, (1 - dist / magnetRadius) * 0.85 + 0.15);
  const isStar = item.kind === 'star';
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = isStar ? '#FFE066' : '#52E589';
  ctx.lineWidth = isStar ? 2.5 : 3.5;
  ctx.lineCap = 'round';
  ctx.setLineDash([7, 7]);
  ctx.lineDashOffset = -idle * 60;
  ctx.beginPath();
  ctx.moveTo(item.x, item.y);
  ctx.lineTo(playerX, playerY);
  ctx.stroke();
  ctx.restore();
}

/** Hero ship plus its muzzle flash, hit core, magnet ring, fever aura and shield bubble. */
function drawPlayer(
  ctx: CanvasRenderingContext2D,
  state: StarPopGameState,
  t: number,
  calm: boolean
): void {
  const p = state.player;
  const idle = calm ? 0 : t;

  ctx.save();
  const invulnBlink = p.invulnTimer > 0 && Math.floor(t * 14) % 2 === 0;
  const baseAlpha = invulnBlink ? 0.6 : 1;
  const boing = p.boingAnimTimer > 0 ? Math.sin(p.boingAnimTimer * 28) * 0.18 : 0;
  ctx.globalAlpha = baseAlpha;
  ctx.translate(p.x, p.y + p.recoilOffset);
  ctx.scale(1 + boing, 1 - boing);

  if (p.muzzleFlashTimer > 0) {
    ctx.globalAlpha = invulnBlink ? 0.45 : 0.85;
    ctx.fillStyle = getShotStyleById(p.weaponType).colors[0];
    ctx.beginPath();
    ctx.arc(0, -p.radius - 10, 9 + p.weaponLevel * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -p.radius - 10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = baseAlpha;
  }

  drawShipModel(ctx, state.ship, 0, 0, 1, p.tilt, t, calm);

  if (p.grazeGlowTimer > 0 || state.enemyBullets.length > 0) {
    // Only the cockpit can be hit: light its rim, and leave the pilot's face visible.
    const grazing = p.grazeGlowTimer > 0;
    ctx.strokeStyle = grazing ? '#64DFDF' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = grazing ? 4.5 : 2.4;
    ctx.beginPath();
    ctx.arc(0, -0.5, p.coreHitRadius + 2, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  if (p.magnetTimer > 0) {
    ctx.strokeStyle = 'rgba(46, 196, 182, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 62 + Math.sin(idle * 8) * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (state.feverTimer > 0) {
    const hue = (idle * 280 + 40) % 360;
    ctx.strokeStyle = `hsl(${hue}, 98%, 64%)`;
    ctx.fillStyle = `hsla(${hue}, 98%, 66%, 0.2)`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (p.radius + 26) * (1 + Math.sin(idle * 16) * 0.08), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pod = pathOf(plumpStarD(0, 0, 13, 6.4));
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x + side * 34, p.y + 2 + Math.sin(idle * 14 + side) * 3);
      ctx.rotate(idle * 6 * side);
      ctx.fillStyle = `hsl(${(hue + (side > 0 ? 90 : 210)) % 360}, 95%, 65%)`;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.fill(pod);
      ctx.stroke(pod);
      ctx.restore();
    }
  }

  if (p.shieldTimer > 0 || p.invulnTimer > 0) {
    const isRainbow = p.shieldTimer > 0;
    const hue = (idle * 180 + 170) % 360;
    const r = p.radius + (isRainbow ? 20 : 14) + Math.sin(idle * 10) * 2.5;
    ctx.strokeStyle = isRainbow ? `hsl(${hue}, 95%, 68%)` : '#FFF3B0';
    ctx.fillStyle = isRainbow ? `hsla(${hue}, 95%, 72%, 0.18)` : 'rgba(255, 243, 176, 0.15)';
    ctx.lineWidth = isRainbow ? 4.5 : 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r - 7, Math.PI * 1.1, Math.PI * 1.36);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderStarPopGame(
  ctx: CanvasRenderingContext2D,
  state: StarPopGameState,
  viewWidth: number,
  viewHeight: number,
  calm = false
): StarPopViewport {
  const vp = computeStarPopViewport(state, viewWidth, viewHeight);
  const t = state.elapsed;
  // Decoration clock: stands still under prefers-reduced-motion while gameplay cues keep using t.
  const idle = calm ? 0 : t;
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  const sprites = getStarPopSprites(vp.scale * pixelRatio);

  drawWorldBackdrop(ctx, state.world.id, viewWidth, viewHeight, state.scrollOffset, t, calm);

  ctx.save();
  const shakeX =
    !calm && state.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * state.shakeIntensity : 0;
  const shakeY =
    !calm && state.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * state.shakeIntensity : 0;
  ctx.translate(vp.offsetX + shakeX, vp.offsetY + shakeY);
  ctx.scale(vp.scale, vp.scale);

  for (const nw of state.novaWaves) {
    ctx.save();
    ctx.globalAlpha = nw.alpha;
    ctx.strokeStyle = '#FFD93D';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, nw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#FF6B9D';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, Math.max(4, nw.radius - 14), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#64DFDF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(nw.x, nw.y, Math.max(2, nw.radius - 26), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const lb of state.laserBeams) {
    drawLaserBeam(ctx, lb, state.arenaHeight, t);
  }

  const p = state.player;
  const perkMagnetBonus = state.ship.perk === 'wide-magnet' ? 150 : 0;
  const feverMagnetBonus = state.feverTimer > 0 ? 260 : 0;
  for (const item of state.pickups) {
    const magnetRadius =
      p.magnetTimer > 0
        ? 1100
        : (item.kind === 'star' ? 230 : 205) + perkMagnetBonus + feverMagnetBonus;
    drawTractorLine(ctx, item, idle, p.x, p.y, magnetRadius);
    const sway = Math.sin(idle * 4.2 + item.id) * (item.kind === 'star' ? 2.5 : 5);
    if (item.kind === 'star') {
      sprites.starCoin(ctx, item.x + sway, item.y, item.radius, item.id, t, calm);
    } else {
      sprites.powerCapsule(ctx, item, item.x + sway, item.y, t, calm);
    }
  }

  ctx.save();
  ctx.globalAlpha = 0.84;
  for (const b of state.playerBullets) {
    if (b.isFeverShot) {
      sprites.feverShot(ctx, b.x, b.y, b.radius, b.vx, b.vy, b.id, t, calm);
    } else {
      const style = getShotStyleById(b.kind);
      const angle = Math.atan2(b.vy, b.vx);
      if (!calm && b.kind === 'boomerang') {
        for (let step = 1; step <= 2; step++) {
          ctx.save();
          ctx.globalAlpha = step === 1 ? 0.28 : 0.14;
          ctx.fillStyle = step === 1 ? '#D8B4FF' : '#FFE066';
          ctx.beginPath();
          ctx.arc(
            b.x - b.vx * 0.028 * step,
            b.y - b.vy * 0.028 * step,
            Math.max(3, b.radius * (0.72 - step * 0.18)),
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();
        }
      } else if (!calm && b.kind === 'firework' && !b.isShrapnel) {
        const len = Math.hypot(b.vx, b.vy) || 1;
        const ux = b.vx / len;
        const uy = b.vy / len;
        for (let step = 1; step <= 3; step++) {
          ctx.save();
          ctx.globalAlpha = 0.55 - step * 0.14;
          ctx.fillStyle = step % 2 === 1 ? '#FFD93D' : '#FF8FAB';
          ctx.beginPath();
          ctx.arc(
            b.x - ux * (b.radius + step * 9),
            b.y - uy * (b.radius + step * 9),
            Math.max(2, 4.8 - step * 1),
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.restore();
        }
      }
      sprites.playerShot(ctx, style, b.x, b.y, b.radius, b.colorIndex, t, calm, {
        angle,
        isShrapnel: b.isShrapnel,
        spin: b.spinSpeed !== undefined ? b.age * b.spinSpeed : undefined,
      });
    }
  }
  ctx.restore();

  for (const arc of state.lightningArcs) {
    drawLightningArc(ctx, arc, t, calm);
  }

  for (const e of state.enemies) {
    drawEnemy(ctx, e, t, calm);
  }

  if (state.boss) {
    drawBoss(ctx, state.boss, t, calm);
  }

  for (const f of state.celebrationFriends) {
    drawCelebrationFriend(ctx, f, t, calm);
  }

  if (p.wingmenTimer > 0) {
    const hover = Math.sin(idle * 9) * 4;
    for (const side of [-1, 1]) {
      const wx = Math.max(24, Math.min(state.arenaWidth - 24, p.x + side * 56));
      drawShipModel(ctx, state.ship, wx, p.y + 12 + hover, 0.48, p.tilt * 0.7, t + side, calm);
    }
  }

  drawPlayer(ctx, state, t, calm);

  for (const eb of state.enemyBullets) {
    sprites.enemyBullet(ctx, eb, calm);
  }

  for (const pt of state.particles) {
    sprites.particle(ctx, pt);
  }

  ctx.restore();
  return vp;
}
