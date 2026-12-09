import { getRivalThreat } from './engine';
import type {
  EngineState,
  FloatingPopup,
  FoodItem,
  ObstacleItem,
  Particle,
  PowerUpItem,
  SnakeEntity,
  SnakeHat,
  SwallowAnim,
  WorldTheme,
} from './types';

export interface CameraTransform {
  x: number;
  y: number;
  zoom: number;
  viewWidth: number;
  viewHeight: number;
}

export function computeCamera(
  state: EngineState,
  viewWidth: number,
  viewHeight: number
): CameraTransform {
  const minDim = Math.min(viewWidth, viewHeight);
  // Gently zoom out a tiny bit as player grows huge so they see more of the battlefield!
  const growthZoomFactor = Math.max(0.84, 1 - Math.max(0, state.player.snakeLevel - 2) * 0.015);
  const baseZoom = Math.max(0.66, Math.min(1.14, minDim / 640));
  const zoom = baseZoom * growthZoomFactor;

  const halfW = viewWidth / (2 * zoom);
  const halfH = viewHeight / (2 * zoom);

  let cx = state.player.x;
  let cy = state.player.y;

  const { arenaWidth, arenaHeight } = state.stage;
  if (halfW * 2 >= arenaWidth) {
    cx = arenaWidth * 0.5;
  } else {
    cx = Math.max(halfW - 24, Math.min(arenaWidth - halfW + 24, cx));
  }
  if (halfH * 2 >= arenaHeight) {
    cy = arenaHeight * 0.5;
  } else {
    cy = Math.max(halfH - 24, Math.min(arenaHeight - halfH + 24, cy));
  }

  return { x: cx, y: cy, zoom, viewWidth, viewHeight };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  cam: CameraTransform
): { x: number; y: number } {
  return {
    x: (screenX - cam.viewWidth * 0.5) / cam.zoom + cam.x,
    y: (screenY - cam.viewHeight * 0.5) / cam.zoom + cam.y,
  };
}

export function renderSnakeGame(
  ctx: CanvasRenderingContext2D,
  state: EngineState,
  viewWidth: number,
  viewHeight: number
): CameraTransform {
  const cam = computeCamera(state, viewWidth, viewHeight);

  // Outer backdrop outside arena
  ctx.fillStyle = state.world.borderColor;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Subtle snappy micro-shake on juicy chomps, cut-offs & bumps
  let shakeX = 0;
  let shakeY = 0;
  if (state.shakeTimer > 0) {
    const mag = state.shakeIntensity * Math.min(1, state.shakeTimer * 6);
    shakeX = Math.sin(state.elapsed * 75) * mag;
    shakeY = Math.cos(state.elapsed * 92) * mag;
  }

  ctx.save();
  ctx.translate(viewWidth * 0.5 + shakeX, viewHeight * 0.5 + shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  drawArenaGround(ctx, state.stage.arenaWidth, state.stage.arenaHeight, state.world, state.elapsed);

  // 1. Puddles flat on ground
  for (const obs of state.obstacles) {
    if (obs.kind === 'puddle') {
      drawObstacle(ctx, obs, state.world, state.elapsed);
    }
  }

  // 2. Touch guide ripple
  if (state.steerIndicator.alpha > 0.02) {
    drawSteerIndicator(ctx, state);
  }

  // 3. Fruits & glowing candy treats
  for (const food of state.foods) {
    drawFood(ctx, food, state.elapsed);
  }

  // 4. Power-ups
  for (const powerUp of state.powerUps) {
    drawPowerUp(ctx, powerUp, state.elapsed);
  }

  // 5. Standing obstacles (mushrooms & pinatas)
  for (const obs of state.obstacles) {
    if (obs.kind !== 'puddle' && obs.respawnTimer <= 0) {
      drawObstacle(ctx, obs, state.world, state.elapsed);
    }
  }

  // 6. Active pull-in swallow animations (zipping into mouths!)
  for (const sw of state.swallows) {
    drawSwallow(ctx, sw, state);
  }

  // 7. Rival snakes (body + head)
  for (const rival of state.rivals) {
    drawSnake(ctx, rival, state.player, state.elapsed);
  }

  // 8. Player snake on top
  drawSnake(ctx, state.player, state.player, state.elapsed);

  // 9. Crisp upright Level Badges & #1 King Crown (drawn above all snakes so never occluded!)
  for (const rival of state.rivals) {
    drawSnakeBadge(ctx, rival, state.player, rival.id === state.kingSnakeId, state.elapsed);
  }
  drawSnakeBadge(ctx, state.player, state.player, state.player.id === state.kingSnakeId, state.elapsed);

  // 10. Celebration / pop particles
  for (const pt of state.particles) {
    drawParticle(ctx, pt);
  }

  // 11. Floating cartoon text popups (CHOMP!, Lv 4!, +35!)
  for (const pop of state.floatingPopups) {
    drawPopup(ctx, pop);
  }

  ctx.restore();
  return cam;
}

function drawArenaGround(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  world: WorldTheme,
  time: number
): void {
  const pad = 28;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 46);
  ctx.fillStyle = world.groundPrimary;
  ctx.fill();

  ctx.save();
  ctx.clip();

  const tileSize = 115;
  for (let gx = pad; gx < width; gx += tileSize) {
    for (let gy = pad; gy < height; gy += tileSize) {
      const ix = Math.floor(gx / tileSize);
      const iy = Math.floor(gy / tileSize);
      if ((ix + iy) % 2 === 0) {
        ctx.fillStyle = world.groundSecondary;
        ctx.beginPath();
        ctx.arc(gx + 56, gy + 56, 36, 0, Math.PI * 2);
        ctx.fill();
      }
      if ((ix * 7 + iy * 13) % 5 === 0) {
        if (world.id === 'space') {
          const twinkle = 0.5 + 0.5 * Math.sin(time * 2.5 + ix + iy);
          ctx.fillStyle = `rgba(255, 240, 150, ${0.35 + twinkle * 0.5})`;
          drawFiveStar(ctx, gx + 36, gy + 36, 7, 3.5);
          ctx.fill();
        } else if (world.id === 'meadow') {
          ctx.fillStyle = world.decorAccent;
          ctx.beginPath();
          ctx.arc(gx + 34, gy + 40, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FF9EBB';
          ctx.beginPath();
          ctx.arc(gx + 34, gy + 40, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (world.id === 'beach') {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(gx + 40, gy + 45, 11, 0.2, Math.PI - 0.2);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.beginPath();
          ctx.ellipse(gx + 40, gy + 42, 12, 6, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();

  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 46);
  ctx.lineWidth = 14;
  ctx.strokeStyle = world.borderColor;
  ctx.stroke();

  roundRectPath(ctx, pad + 6, pad + 6, width - (pad + 6) * 2, height - (pad + 6) * 2, 40);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.stroke();
}

function drawSteerIndicator(ctx: CanvasRenderingContext2D, state: EngineState): void {
  const { x, y, alpha } = state.steerIndicator;
  const p = state.player;
  const pulse = 1 + Math.sin(state.elapsed * 8) * 0.1;

  ctx.save();
  ctx.globalAlpha = alpha * 0.55;
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(x, y, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFood(ctx: CanvasRenderingContext2D, food: FoodItem, time: number): void {
  const bob = Math.sin(time * 3.8 + food.bobPhase) * 3;
  const x = food.x;
  const y = food.y + bob;
  const r = food.radius;

  ctx.save();

  // Gentle fade-out during the final 3 seconds of a severed chunk's 18s lifetime
  if (food.ttl !== undefined && food.ttl < 3) {
    const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 10));
    ctx.globalAlpha = Math.max(0.15, (food.ttl / 3) * blink);
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.beginPath();
  ctx.ellipse(food.x, food.y + r * 0.85, r * 0.82, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  if (food.isChunk) {
    // Severed snake body chunk! Looks like a glossy glowing slice of the victim's body!
    const pulse = 1 + Math.sin(time * 7 + food.bobPhase) * 0.08;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.38 * pulse, 0, Math.PI * 2);
    ctx.fill();

    // Soft dashed sparkle ring showing it's yummy loot!
    ctx.strokeStyle = 'rgba(255, 240, 140, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r * 1.18 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Matching snake segment circle + thick outline
    ctx.fillStyle = food.color;
    ctx.strokeStyle = food.outlineColor ?? '#2C3A47';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute cartoon inner ring & glossy dot (looks like a tasty snake medallion!)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.28, r * 0.3, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (food.isTreat) {
    const glow = 0.25 + 0.18 * Math.sin(time * 7 + food.bobPhase);
    ctx.fillStyle = `rgba(255, 255, 255, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = food.color;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.48, 0, Math.PI * 1.35);
    ctx.stroke();
  } else if (food.kind === 'starfruit') {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 2.6;
    drawFiveStar(ctx, x, y, r * 1.15, r * 0.56);
    ctx.fill();
    ctx.stroke();
  } else if (food.kind === 'donut') {
    ctx.fillStyle = '#F6C28B';
    ctx.strokeStyle = '#B87433';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF7EB6';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5D5AA8';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (food.kind === 'watermelon') {
    ctx.fillStyle = '#3BB273';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.05, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FF4D6D';
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2C3A47';
    ctx.beginPath();
    ctx.arc(x - 4, y + 4, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 4, y + 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (food.kind === 'banana') {
    ctx.fillStyle = '#FFE66D';
    ctx.strokeStyle = '#C99700';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0.3, Math.PI - 0.1);
    ctx.quadraticCurveTo(x, y + 3, x + r * 0.9, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = food.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.32, y - r * 0.32, r * 0.28, r * 0.18, -0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#52C472';
    ctx.beginPath();
    ctx.ellipse(x + 4, y - r - 1, 6, 3.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPowerUp(ctx: CanvasRenderingContext2D, item: PowerUpItem, time: number): void {
  const bob = Math.sin(time * 4 + item.bobPhase) * 4;
  const pulse = 1 + Math.sin(time * 5.5 + item.bobPhase) * 0.08;
  const x = item.x;
  const y = item.y + bob;
  const r = item.radius * pulse;

  const colors = {
    speed: { bg: '#FFF1A8', ring: '#FF9F1C' },
    magnet: { bg: '#D6F0FF', ring: '#38A3F1' },
    shield: { bg: '#FFE0F7', ring: '#C77DFF' },
  }[item.kind];

  ctx.save();
  ctx.fillStyle = colors.ring;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.bg;
  ctx.strokeStyle = colors.ring;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (item.kind === 'speed') {
    ctx.fillStyle = '#FF7B00';
    ctx.beginPath();
    ctx.moveTo(x + 3, y - 12);
    ctx.lineTo(x - 8, y + 1);
    ctx.lineTo(x - 1, y + 1);
    ctx.lineTo(x - 4, y + 12);
    ctx.lineTo(x + 8, y - 2);
    ctx.lineTo(x + 1, y - 2);
    ctx.closePath();
    ctx.fill();
  } else if (item.kind === 'magnet') {
    ctx.strokeStyle = '#FF4D6D';
    ctx.lineWidth = 6;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.arc(x, y + 1, 9, Math.PI, 0, false);
    ctx.lineTo(x + 9, y + 9);
    ctx.moveTo(x - 9, y + 1);
    ctx.lineTo(x - 9, y + 9);
    ctx.stroke();
    ctx.fillStyle = '#CBD5E0';
    ctx.fillRect(x - 12, y + 6, 6, 5);
    ctx.fillRect(x + 6, y + 6, 6, 5);
  } else {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#9B5DE5';
    ctx.lineWidth = 2.5;
    drawFiveStar(ctx, x, y, 13, 6);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: ObstacleItem,
  world: WorldTheme,
  time: number
): void {
  ctx.save();
  const scale = 1 + Math.sin(obs.wobble * Math.PI * 3) * 0.22 * obs.wobble;
  ctx.translate(obs.x, obs.y);
  ctx.scale(scale, 1 / Math.max(0.78, scale));

  if (obs.kind === 'puddle') {
    const color =
      world.id === 'beach'
        ? 'rgba(100, 210, 235, 0.55)'
        : world.id === 'space'
          ? 'rgba(180, 140, 255, 0.45)'
          : 'rgba(245, 190, 75, 0.55)';
    const edge =
      world.id === 'beach' ? '#38B2AC' : world.id === 'space' ? '#C77DFF' : '#D98B00';

    ctx.fillStyle = color;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, obs.radius, obs.radius * 0.82, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const b1 = Math.sin(time * 2.5 + obs.id) * 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(-16, -8 + b1, 7, 0, Math.PI * 2);
    ctx.arc(14, 10 - b1, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'mushroom') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, obs.radius * 0.65, obs.radius * 0.9, obs.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    const capColor = world.id === 'space' ? '#9B5DE5' : '#FF595E';
    const capOutline = world.id === 'space' ? '#5B2A9E' : '#C0392B';
    ctx.fillStyle = capColor;
    ctx.strokeStyle = capOutline;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, obs.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFDF4';
    ctx.beginPath();
    ctx.arc(-11, -10, 7.5, 0, Math.PI * 2);
    ctx.arc(13, -6, 6, 0, Math.PI * 2);
    ctx.arc(-4, 12, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (obs.kind === 'pinata') {
    const bob = Math.sin(time * 3.8 + obs.id) * 4;
    ctx.translate(0, bob);

    if (obs.isMega) {
      const aura = 1 + Math.sin(time * 6) * 0.12;
      ctx.fillStyle = 'rgba(255, 217, 61, 0.34)';
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius * 1.45 * aura, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = obs.isMega ? '#FFD93D' : '#FF7EB6';
    ctx.strokeStyle = obs.isMega ? '#D97706' : '#C92A5B';
    ctx.lineWidth = 4;
    drawFiveStar(ctx, 0, 0, obs.radius * 1.15, obs.radius * 0.64);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = obs.isMega ? '#FF5D8F' : '#FFD93D';
    drawFiveStar(ctx, 0, 0, obs.radius * 0.65, obs.radius * 0.35);
    ctx.fill();

    ctx.fillStyle = '#4D96FF';
    ctx.beginPath();
    ctx.arc(0, 0, obs.isMega ? 11 : 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSwallow(ctx: CanvasRenderingContext2D, sw: SwallowAnim, state: EngineState): void {
  const target =
    sw.targetSnakeId === 'player'
      ? state.player
      : state.rivals.find((r) => r.id === sw.targetSnakeId);
  if (!target) return;

  const t = Math.min(1, sw.elapsed / sw.duration);
  // Ease-in-quad zip straight into the snake's mouth!
  const ease = t * t;
  const mouthX = target.x + Math.cos(target.angle) * target.radius * 0.45;
  const mouthY = target.y + Math.sin(target.angle) * target.radius * 0.45;
  const x = sw.startX + (mouthX - sw.startX) * ease;
  const y = sw.startY + (mouthY - sw.startY) * ease;
  const r = Math.max(3, sw.radius * (1 - ease * 0.72));

  ctx.save();
  ctx.fillStyle = sw.color;
  ctx.strokeStyle = sw.outlineColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (sw.isRival && r > 7) {
    // Funny startled O_O eyes while getting gulped!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.15, r * 0.28, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3, y - r * 0.15, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#233240';
    ctx.beginPath();
    ctx.arc(x - r * 0.3, y - r * 0.15, r * 0.12, 0, Math.PI * 2);
    ctx.arc(x + r * 0.3, y - r * 0.15, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  snake: SnakeEntity,
  player: SnakeEntity,
  time: number
): void {
  ctx.save();

  const threat = snake.isPlayer ? null : getRivalThreat(player, snake);

  // Sparkling golden protective bubble during bump invulnerability
  if (snake.isPlayer && snake.invulnTimer > 0 && snake.shieldTimer <= 0) {
    const pulse = 1 + Math.sin(time * 16) * 0.08;
    ctx.fillStyle = 'rgba(255, 240, 140, 0.28)';
    ctx.strokeStyle = 'rgba(255, 217, 61, 0.92)';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(snake.x, snake.y, (snake.radius + 13) * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Level-up golden burst halo
  if (snake.levelUpTimer > 0) {
    const p = 1 - snake.levelUpTimer / 0.9;
    ctx.strokeStyle = `rgba(255, 217, 61, ${(1 - p) * 0.95})`;
    ctx.lineWidth = 7 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.arc(snake.x, snake.y, snake.radius + 10 + p * 48, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Clear Green (Edible) / Red (Danger) ring around rival heads!
  if (!snake.isPlayer && threat) {
    const distToPlayer = Math.hypot(snake.x - player.x, snake.y - player.y);
    if (distToPlayer < 560) {
      if (threat === 'edible') {
        const pulse = 1 + Math.sin(time * 8) * 0.1;
        ctx.strokeStyle = 'rgba(46, 204, 113, 0.85)';
        ctx.lineWidth = 4.5;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(snake.x, snake.y, (snake.radius + 9) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (threat === 'danger') {
        const pulse = 1 + Math.sin(time * 6) * 0.08;
        ctx.strokeStyle = 'rgba(255, 77, 94, 0.82)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(snake.x, snake.y, (snake.radius + 10) * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Player active power-up auras
  if (snake.isPlayer && snake.magnetTimer > 0) {
    const ringR = snake.radius + 26 + ((time * 75) % 44);
    ctx.strokeStyle = 'rgba(72, 191, 227, 0.48)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(snake.x, snake.y, ringR, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (snake.isPlayer && snake.shieldTimer > 0) {
    const hue = (time * 190) % 360;
    ctx.strokeStyle = `hsla(${hue}, 95%, 62%, 0.8)`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(snake.x, snake.y, snake.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dash / Speed Berry streaks!
  if ((snake.speedTimer > 0 || snake.isDashing) && snake.segments.length > 2) {
    ctx.strokeStyle = snake.isPlayer ? 'rgba(255, 228, 102, 0.78)' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let s = 1; s <= 3; s++) {
      const seg = snake.segments[Math.min(snake.segments.length - 1, s * 2)];
      const offset = (s - 2) * 12;
      const perpX = -Math.sin(snake.angle) * offset;
      const perpY = Math.cos(snake.angle) * offset;
      ctx.beginPath();
      ctx.moveTo(seg.x + perpX, seg.y + perpY);
      ctx.lineTo(
        seg.x + perpX - Math.cos(snake.angle) * 28,
        seg.y + perpY - Math.sin(snake.angle) * 28
      );
      ctx.stroke();
    }
  }

  const segs = snake.segments;
  const total = segs.length;

  // Helper: compute belly-bulge multiplier at segment index i!
  const getBulgeMultiplier = (i: number): number => {
    if (snake.bellyBulges.length === 0 || total <= 1) return 1;
    const norm = i / (total - 1);
    let boost = 0;
    for (const b of snake.bellyBulges) {
      const d = Math.abs(norm - b.progress);
      if (d < 0.22) {
        boost += Math.cos((d / 0.22) * (Math.PI * 0.5)) * b.strength;
      }
    }
    return 1 + Math.min(0.55, boost);
  };

  // Soft shadows
  ctx.fillStyle = 'rgba(0, 0, 0, 0.13)';
  for (let i = total - 1; i >= 0; i--) {
    const seg = segs[i];
    const taper = i === 0 ? 1 : Math.max(0.48, 1 - (i / total) * 0.48);
    ctx.beginPath();
    ctx.arc(seg.x, seg.y + 7, snake.radius * taper * getBulgeMultiplier(i), 0, Math.PI * 2);
    ctx.fill();
  }

  // Chunky body segments with animated traveling belly bulge!
  for (let i = total - 1; i >= 1; i--) {
    const seg = segs[i];
    const taper = Math.max(0.52, 1 - (i / Math.max(2, total)) * 0.44);
    const tailHurtPulse = i === total - 1 && snake.bodyBiteCooldown > 0 ? 1.15 : 1;
    const r = snake.radius * taper * getBulgeMultiplier(i) * tailHurtPulse;
    const colors = snake.skin.bodyColors;
    const fill =
      snake.shieldTimer > 0
        ? `hsl(${(time * 240 + i * 24) % 360}, 92%, 65%)`
        : i === total - 1 && snake.bodyBiteCooldown > 0
          ? '#FFF3B0'
          : colors[i % colors.length];

    ctx.fillStyle = fill;
    ctx.strokeStyle = snake.skin.outlineColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (snake.skin.pattern === 'spots' && i % 2 === 1 && r > 10) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.arc(seg.x - r * 0.25, seg.y - r * 0.2, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive Head with Lunge & Squash-Stretch during Chomp!
  const chompPhase = snake.chompAnimTimer > 0 ? Math.sin(Math.min(1, snake.chompAnimTimer * 6) * Math.PI) : 0;
  const lungeOffset = chompPhase * 7;
  const scaleX = 1.05 + chompPhase * 0.18;
  const scaleY = 1.04 - chompPhase * 0.08;
  const headR = snake.radius;
  const headFill =
    snake.shieldTimer > 0
      ? `hsl(${(time * 240) % 360}, 92%, 65%)`
      : snake.skin.bodyColors[0];

  ctx.save();
  ctx.translate(snake.x + Math.cos(snake.angle) * lungeOffset, snake.y + Math.sin(snake.angle) * lungeOffset);
  ctx.rotate(snake.angle);
  ctx.scale(scaleX, scaleY);

  // JUICY WIDE-OPEN CHOMP MOUTH (Pac-Man style cartoon jaw when near food/prey or biting!)
  const openAmt = Math.max(0, Math.min(1, snake.mouthOpen));
  const jawAngle = openAmt * 0.62; // up to ~35° each side!

  if (openAmt > 0.14) {
    // Inner dark mouth cavity behind open jaw
    ctx.fillStyle = '#8C1D40';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.94, -jawAngle, jawAngle);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    // Cute bouncy pink tongue inside open mouth!
    ctx.fillStyle = '#FF7597';
    ctx.beginPath();
    ctx.ellipse(headR * 0.45, 0, headR * 0.32, headR * 0.2 * openAmt, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute little cartoon white teeth on upper/lower jaw edges!
    ctx.fillStyle = '#FFFFFF';
    for (const sign of [-1, 1]) {
      const tx = Math.cos(sign * jawAngle) * headR * 0.72;
      const ty = Math.sin(sign * jawAngle) * headR * 0.72;
      ctx.beginPath();
      ctx.arc(tx, ty, headR * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head body with open mouth wedge!
    ctx.fillStyle = headFill;
    ctx.strokeStyle = snake.skin.outlineColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(headR * 0.12, 0);
    ctx.arc(0, 0, headR, jawAngle, Math.PI * 2 - jawAngle);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Closed friendly smiling head
    ctx.fillStyle = headFill;
    ctx.strokeStyle = snake.skin.outlineColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Friendly smile or surprised O mouth when bumped
    if (snake.hurtFlashTimer > 0) {
      ctx.strokeStyle = snake.skin.outlineColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(headR * 0.56, 0, headR * 0.16, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.strokeStyle = snake.skin.outlineColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(headR * 0.44, 0, headR * 0.28, -0.82, 0.82);
      ctx.stroke();
    }
  }

  // Rosy cheeks
  ctx.fillStyle = snake.skin.cheekColor;
  ctx.globalAlpha = 0.72;
  ctx.beginPath();
  ctx.ellipse(headR * 0.05, -headR * 0.58, headR * 0.19, headR * 0.12, 0, 0, Math.PI * 2);
  ctx.ellipse(headR * 0.05, headR * 0.58, headR * 0.19, headR * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Expressive Googly Eyes!
  const eyeOffsetX = headR * 0.18;
  const eyeOffsetY = headR * 0.42;
  const eyeR = headR * (snake.isPanicked ? 0.35 : 0.31);
  const lookAngleLocal = Math.atan2(snake.lookY - snake.y, snake.lookX - snake.x) - snake.angle;
  const pupilShiftX = Math.cos(lookAngleLocal) * eyeR * 0.34;
  const pupilShiftY = Math.sin(lookAngleLocal) * eyeR * 0.34;

  for (const sign of [-1, 1]) {
    const ex = eyeOffsetX;
    const ey = sign * eyeOffsetY;

    if (snake.happyTimer > 0) {
      // Adorable joyful ^ ^ squinting happy eyes after eating a rival!
      ctx.strokeStyle = '#233240';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR * 0.65, -0.9, 0.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = snake.skin.outlineColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(ex, ey, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny panicked pupils when running away!
      const pupilR = eyeR * (snake.isPanicked ? 0.34 : 0.48);
      ctx.fillStyle = '#233240';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX, ey + pupilShiftY, pupilR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(
        ex + pupilShiftX - eyeR * 0.14,
        ey + pupilShiftY - eyeR * 0.14,
        eyeR * 0.18,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Fierce playful brow on RED danger rivals!
      if (threat === 'danger') {
        ctx.strokeStyle = '#7A1220';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - eyeR * 0.5, ey + sign * eyeR * 0.95);
        ctx.lineTo(ex + eyeR * 0.72, ey + sign * eyeR * 0.32);
        ctx.stroke();
      }
    }
  }

  // Cartoon blue sweat drop on panicked green prey running away!
  if (!snake.isPlayer && snake.isPanicked) {
    const dropBob = Math.sin(time * 14) * 3;
    ctx.fillStyle = '#56CCF2';
    ctx.strokeStyle = '#1E88E5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.2 + dropBob, -headR * 0.82, 5.5, 3.6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Unlockable Hat
  if (snake.hat.kind !== 'none') {
    drawHat(ctx, snake.hat, headR);
  }

  ctx.restore();
  ctx.restore();
}

function drawSnakeBadge(
  ctx: CanvasRenderingContext2D,
  snake: SnakeEntity,
  player: SnakeEntity,
  isKing: boolean,
  time: number
): void {
  const threat = snake.isPlayer ? null : getRivalThreat(player, snake);
  const bx = snake.x;
  const by = snake.y - snake.radius - 22;

  ctx.save();

  // Floating #1 King Crown right above the leader's Level Badge!
  if (isKing) {
    const crownY = by - 23 + Math.sin(time * 5) * 2.5;
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#C97B00';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx - 12, crownY + 8);
    ctx.lineTo(bx - 14, crownY - 5);
    ctx.lineTo(bx - 5, crownY + 1);
    ctx.lineTo(bx, crownY - 8);
    ctx.lineTo(bx + 5, crownY + 1);
    ctx.lineTo(bx + 14, crownY - 5);
    ctx.lineTo(bx + 12, crownY + 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Color-coded pill badge: GREEN = edible, YELLOW = even, RED = danger, WHITE/BLUE = player!
  let bg = '#FFFFFF';
  let border = '#2B9CE8';
  let textColor = '#1E3A5F';
  let label = `Lv ${snake.snakeLevel}`;

  if (threat === 'edible') {
    bg = '#2ECC71';
    border = '#187A40';
    textColor = '#FFFFFF';
    label = `Lv ${snake.snakeLevel}`;
  } else if (threat === 'even') {
    bg = '#FFD93D';
    border = '#B87A00';
    textColor = '#4E3200';
    label = `Lv ${snake.snakeLevel}`;
  } else if (threat === 'danger') {
    bg = '#FF4D5E';
    border = '#A6192E';
    textColor = '#FFFFFF';
    label = `! Lv ${snake.snakeLevel}`;
  }

  const pulse =
    threat === 'edible'
      ? 1 + Math.sin(time * 7) * 0.05
      : snake.levelUpTimer > 0
        ? 1 + Math.sin(snake.levelUpTimer * 18) * 0.14
        : 1;

  ctx.translate(bx, by);
  ctx.scale(pulse, pulse);

  ctx.font = '900 13px "Fredoka", "Nunito", ui-rounded, sans-serif';
  const textW = ctx.measureText(label).width;
  const pillW = Math.max(46, textW + 16);
  const pillH = 22;

  roundRectPath(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Mini XP fill bar at the bottom of the Player's Level Badge!
  if (snake.isPlayer) {
    const xpFrac = Math.max(0, Math.min(1, snake.xp / Math.max(1, snake.xpToNext)));
    const barW = pillW - 12;
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-barW * 0.5, pillH * 0.5 - 4.5, barW, 3);
    ctx.fillStyle = '#FFD93D';
    ctx.fillRect(-barW * 0.5, pillH * 0.5 - 4.5, barW * xpFrac, 3);
  }

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, snake.isPlayer ? -1 : 0.5);

  ctx.restore();
}

export function drawHat(ctx: CanvasRenderingContext2D, hat: SnakeHat, headR: number): void {
  ctx.save();
  ctx.translate(-headR * 0.28, 0);

  if (hat.kind === 'crown') {
    ctx.fillStyle = '#FFD93D';
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.38, -headR * 0.42);
    ctx.lineTo(-headR * 0.72, -headR * 0.28);
    ctx.lineTo(-headR * 0.52, -headR * 0.08);
    ctx.lineTo(-headR * 0.78, 0);
    ctx.lineTo(-headR * 0.52, headR * 0.08);
    ctx.lineTo(-headR * 0.72, headR * 0.28);
    ctx.lineTo(-headR * 0.38, headR * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF595E';
    ctx.beginPath();
    ctx.arc(-headR * 0.52, 0, headR * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat.kind === 'sunhat') {
    ctx.fillStyle = '#FFE082';
    ctx.strokeStyle = '#D98B00';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.15, 0, headR * 0.42, headR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF7EB6';
    ctx.beginPath();
    ctx.arc(-headR * 0.15, 0, headR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath();
    ctx.arc(-headR * 0.15, 0, headR * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat.kind === 'bow') {
    ctx.fillStyle = '#FF5D8F';
    ctx.strokeStyle = '#B81D53';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.22, -headR * 0.3, headR * 0.24, headR * 0.34, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-headR * 0.22, headR * 0.3, headR * 0.24, headR * 0.34, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.arc(-headR * 0.22, 0, headR * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hat.kind === 'party') {
    ctx.fillStyle = '#4D96FF';
    ctx.strokeStyle = '#1D5BB8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.15, -headR * 0.4);
    ctx.lineTo(-headR * 0.9, 0);
    ctx.lineTo(-headR * 0.15, headR * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.arc(-headR * 0.92, 0, headR * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat.kind === 'astro') {
    ctx.strokeStyle = '#E0F7FF';
    ctx.fillStyle = 'rgba(200, 240, 255, 0.28)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(headR * 0.28, 0, headR * 1.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(headR * 0.28, 0, headR * 0.98, -1.2, -0.4);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  const alpha = Math.max(0, pt.life / pt.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.rotation);
  ctx.fillStyle = pt.color;

  if (pt.shape === 'star') {
    drawFiveStar(ctx, 0, 0, pt.radius * 1.3, pt.radius * 0.55);
    ctx.fill();
  } else if (pt.shape === 'confetti') {
    ctx.fillRect(-pt.radius, -pt.radius * 0.55, pt.radius * 2, pt.radius * 1.1);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPopup(ctx: CanvasRenderingContext2D, pop: FloatingPopup): void {
  const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
  const popScale = pop.scale * (0.9 + Math.min(0.25, (1 - pop.life / pop.maxLife) * 1.5));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(pop.x, pop.y);
  ctx.scale(popScale, popScale);
  ctx.font = '900 18px "Fredoka", "Nunito", ui-rounded, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#233240';
  ctx.lineJoin = 'round';
  ctx.strokeText(pop.text, 0, 0);
  ctx.fillStyle = pop.color;
  ctx.fillText(pop.text, 0, 0);
  ctx.restore();
}

function drawFiveStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
