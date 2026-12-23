import { getRivalThreat } from './engine';
import { buildGround, drawFireflies, drawGround, type GroundCache } from './ground';
import { drawSnake, inkFor, type SnakeView } from './snakeArt';
import { BADGE_FONT, GROW_BAR, SpriteCache } from './sprites';
import type {
  EngineState,
  FloatingPopup,
  FoodItem,
  ObstacleItem,
  Particle,
  PowerUpItem,
  PowerUpKind,
  SnakeEntity,
  SwallowAnim,
  ThreatRelation,
} from './types';
import { GROUND, type GroundInk } from './worlds';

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
  // Zoom out slightly as the player grows, so a long snake still sees what is coming.
  const growthZoomFactor = Math.max(0.84, 1 - Math.max(0, state.player.snakeLevel - 2) * 0.015);
  const baseZoom = Math.max(0.66, Math.min(MAX_ZOOM, minDim / 640));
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

const MAX_ZOOM = 1.14;

/** Visible world rectangle, reused every frame. */
const view = { left: 0, top: 0, right: 0, bottom: 0 };

function inView(x: number, y: number, r: number): boolean {
  return x + r > view.left && x - r < view.right && y + r > view.top && y - r < view.bottom;
}

function snakeInView(snake: SnakeEntity): boolean {
  const r = snake.radius * 1.8;
  const segs = snake.segments;
  for (let i = 0; i < segs.length; i += 3) {
    if (inView(segs[i].x, segs[i].y, r + 40)) return true;
  }
  return false;
}

export class SnakeRenderer {
  private readonly ground: GroundCache;
  private readonly sprites: SpriteCache;
  private readonly ink: GroundInk;
  private readonly snakeView: SnakeView;

  constructor(state: EngineState, private readonly dark: boolean, dpr: number) {
    const { stage, world } = state;
    this.ink = GROUND[world.id][dark ? 'dark' : 'light'];
    this.ground = buildGround(
      world.id,
      dark,
      stage.arenaWidth,
      stage.arenaHeight,
      MAX_ZOOM * dpr,
      stage.id
    );
    this.sprites = new SpriteCache(dark, MAX_ZOOM * dpr);
    this.snakeView = { time: 0, dark, calm: false, threat: null };
  }

  draw(
    ctx: CanvasRenderingContext2D,
    state: EngineState,
    viewWidth: number,
    viewHeight: number,
    calm: boolean
  ): CameraTransform {
    const cam = computeCamera(state, viewWidth, viewHeight);
    const time = state.elapsed;

    let shakeX = 0;
    let shakeY = 0;
    if (state.shakeTimer > 0 && !calm) {
      const mag = state.shakeIntensity * Math.min(1, state.shakeTimer * 6);
      shakeX = Math.sin(time * 75) * mag;
      shakeY = Math.cos(time * 92) * mag;
    }

    const halfW = viewWidth / (2 * cam.zoom) + 12;
    const halfH = viewHeight / (2 * cam.zoom) + 12;
    view.left = cam.x - halfW;
    view.right = cam.x + halfW;
    view.top = cam.y - halfH;
    view.bottom = cam.y + halfH;

    ctx.fillStyle = this.ink.outside;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.save();
    ctx.translate(viewWidth * 0.5 + shakeX, viewHeight * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    drawGround(ctx, this.ground, view.left, view.top, view.right, view.bottom);

    for (const obs of state.obstacles) {
      if (obs.kind === 'puddle' && inView(obs.x, obs.y, obs.radius + 8)) {
        this.sprites.puddle(ctx, obs, this.ink);
      }
    }
    if (state.steerIndicator.alpha > 0.02) this.drawSteer(ctx, state);

    this.drawItemShadows(ctx, state);
    for (const food of state.foods) {
      if (inView(food.x, food.y, food.radius * 2)) this.drawFood(ctx, food, time, calm);
    }
    for (const item of state.powerUps) {
      if (inView(item.x, item.y, item.radius * 2)) this.drawPowerUp(ctx, item, time, calm);
    }
    for (const obs of state.obstacles) {
      if (obs.kind !== 'puddle' && obs.respawnTimer <= 0 && inView(obs.x, obs.y, obs.radius * 1.6)) {
        this.drawStanding(ctx, obs, state, calm);
      }
    }
    for (const sw of state.swallows) this.drawSwallow(ctx, sw, state);

    this.snakeView.time = time;
    this.snakeView.calm = calm;
    for (const rival of state.rivals) {
      if (snakeInView(rival)) this.drawSnakeWithAuras(ctx, rival, state.player, getRivalThreat(state.player, rival));
    }
    this.drawSnakeWithAuras(ctx, state.player, state.player, null);

    for (const rival of state.rivals) {
      if (inView(rival.x, rival.y - rival.radius - 24, 60)) this.drawBadge(ctx, rival, state, calm);
    }
    this.drawBadge(ctx, state.player, state, calm);

    if (this.dark && state.world.id === 'meadow') {
      drawFireflies(ctx, this.sprites.glow(), state.stage.arenaWidth, state.stage.arenaHeight, time, calm);
    }
    for (const pt of state.particles) {
      if (inView(pt.x, pt.y, 12)) drawParticle(ctx, pt);
    }
    for (const pop of state.floatingPopups) this.drawPopup(ctx, pop);

    ctx.restore();
    return cam;
  }

  private drawSteer(ctx: CanvasRenderingContext2D, state: EngineState): void {
    const { x, y, alpha } = state.steerIndicator;
    const p = state.player;
    const color = this.dark ? '#fff8e0' : '#23391f';
    ctx.save();
    ctx.globalAlpha = alpha * 0.42;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.setLineDash([1, 15]);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  /** All small ground shadows in one path. */
  private drawItemShadows(ctx: CanvasRenderingContext2D, state: EngineState): void {
    ctx.fillStyle = this.dark ? 'rgba(4, 10, 8, 0.34)' : 'rgba(38, 44, 24, 0.17)';
    ctx.beginPath();
    const add = (x: number, y: number, rx: number, ry: number) => {
      ctx.moveTo(x + rx, y);
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    };
    for (const f of state.foods) {
      if (inView(f.x, f.y, f.radius * 2)) add(f.x, f.y + f.radius, f.radius * 0.8, f.radius * 0.3);
    }
    for (const p of state.powerUps) {
      if (inView(p.x, p.y, p.radius * 2)) add(p.x, p.y + p.radius + 6, p.radius * 0.7, p.radius * 0.24);
    }
    for (const o of state.obstacles) {
      if (o.kind === 'puddle' || o.respawnTimer > 0 || !inView(o.x, o.y, o.radius * 2)) continue;
      add(o.x, o.y + o.radius * 0.84, o.radius * 0.84, o.radius * 0.28);
    }
    ctx.fill();
  }

  private drawFood(ctx: CanvasRenderingContext2D, food: FoodItem, time: number, calm: boolean): void {
    const bob = calm ? 0 : Math.sin(time * 3.4 + food.bobPhase) * 2.4;
    const fading = food.ttl !== undefined && food.ttl < 3;
    if (fading) ctx.globalAlpha = Math.max(0.15, food.ttl! / 3);
    if (food.isChunk) {
      // Dashed ring marks a dropped piece as loot worth more than fruit.
      ctx.strokeStyle = this.dark ? 'rgba(255, 233, 150, 0.9)' : 'rgba(122, 82, 0, 0.75)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(food.x, food.y + bob, food.radius + 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    this.sprites.food(ctx, food, food.x, food.y + bob, food.radius);
    if (fading) ctx.globalAlpha = 1;
  }

  private drawPowerUp(ctx: CanvasRenderingContext2D, item: PowerUpItem, time: number, calm: boolean): void {
    const bob = calm ? 0 : Math.sin(time * 3 + item.bobPhase) * 4;
    this.sprites.power(ctx, item.kind, item.x, item.y + bob, item.radius);
  }

  private drawStanding(ctx: CanvasRenderingContext2D, obs: ObstacleItem, state: EngineState, calm: boolean): void {
    ctx.save();
    const squash = 1 + Math.sin(obs.wobble * Math.PI * 3) * 0.22 * obs.wobble;
    const swing = obs.kind === 'pinata' && !calm ? Math.sin(state.elapsed * 2.4 + obs.id) : 0;
    ctx.translate(obs.x, obs.y + swing * 2.4);
    ctx.rotate(swing * 0.09);
    ctx.scale(squash, 1 / Math.max(0.78, squash));
    this.sprites.standing(ctx, obs, state.world.id);
    ctx.restore();
  }

  private drawSwallow(ctx: CanvasRenderingContext2D, sw: SwallowAnim, state: EngineState): void {
    const target =
      sw.targetSnakeId === 'player' ? state.player : state.rivals.find((r) => r.id === sw.targetSnakeId);
    if (!target) return;
    const t = Math.min(1, sw.elapsed / sw.duration);
    const ease = t * t;
    const mouthX = target.x + Math.cos(target.angle) * target.radius * 0.45;
    const mouthY = target.y + Math.sin(target.angle) * target.radius * 0.45;
    const x = sw.startX + (mouthX - sw.startX) * ease;
    const y = sw.startY + (mouthY - sw.startY) * ease;
    const r = Math.max(3, sw.radius * (1 - ease * 0.72));
    SpriteCache.ball(ctx, sw.color, x, y, r);
    if (sw.isRival && r > 7) {
      for (let side = -1; side <= 1; side += 2) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x + side * r * 0.32, y - r * 0.15, r * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1b2430';
        ctx.beginPath();
        ctx.arc(x + side * r * 0.32, y - r * 0.15, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawSnakeWithAuras(
    ctx: CanvasRenderingContext2D,
    snake: SnakeEntity,
    player: SnakeEntity,
    threat: ThreatRelation | null
  ): void {
    const time = this.snakeView.time;
    const calm = this.snakeView.calm;
    const { x, y, radius: r } = snake;
    const ink = inkFor(snake.skin);

    if (snake.speedTimer > 0 || snake.isDashing) this.drawWindLines(ctx, snake, this.dark ? ink.spine : ink.outline);

    if (threat === 'edible' || threat === 'danger') {
      if (Math.hypot(x - player.x, y - player.y) < 560) {
        const pulse = calm ? 1 : 1 + Math.sin(time * 6) * 0.06;
        // Dashed ring = food, solid double ring = danger, so the two differ without colour.
        if (threat === 'edible') {
          ctx.strokeStyle = this.dark ? '#7be495' : '#1f7a3d';
          ctx.lineWidth = 4;
          ctx.setLineDash([9, 8]);
          ring(ctx, x, y, (r + 9) * pulse);
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = this.dark ? '#ff7d86' : '#c41f35';
          ctx.lineWidth = 4;
          ring(ctx, x, y, (r + 8) * pulse);
          ctx.lineWidth = 2;
          ring(ctx, x, y, (r + 14) * pulse);
        }
      }
    }

    if (snake.isPlayer && snake.magnetTimer > 0) {
      ctx.strokeStyle = this.dark ? '#ff9a94' : '#b3262a';
      ctx.lineWidth = 3;
      const phase = calm ? 0.4 : 1 - ((time * 1.4) % 1);
      for (let k = 0; k < 2; k++) {
        const f = (phase + k * 0.5) % 1;
        ctx.globalAlpha = 0.75 * Math.sin(f * Math.PI);
        ring(ctx, x, y, r + 14 + f * 52);
      }
      ctx.globalAlpha = 1;
    }

    this.snakeView.threat = threat;
    drawSnake(ctx, snake, this.snakeView);

    if (snake.isPlayer && snake.shieldTimer > 0) {
      ctx.lineWidth = 3.4;
      ['#e8433f', '#ffc928', '#3f9cf0'].forEach((color, i) => {
        ctx.strokeStyle = color;
        ring(ctx, x, y, r + 18 - i * 3.4);
      });
    } else if (snake.isPlayer && snake.invulnTimer > 0) {
      ctx.fillStyle = 'rgba(255, 246, 204, 0.2)';
      ctx.beginPath();
      ctx.arc(x, y, r + 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.dark ? '#ffe48a' : '#8a5f00';
      ctx.lineWidth = 3.4;
      ring(ctx, x, y, r + 13);
      ctx.strokeStyle = '#ffffff';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y, r + 8, Math.PI * 1.1, Math.PI * 1.4);
      ctx.stroke();
      ctx.lineCap = 'butt';
    }

    if (snake.levelUpTimer > 0) {
      const p = 1 - snake.levelUpTimer / 0.9;
      ctx.globalAlpha = 1 - p;
      ctx.strokeStyle = this.dark ? '#ffd966' : '#c98600';
      ctx.lineWidth = 7 * (1 - p * 0.6);
      ring(ctx, x, y, r + 10 + p * 48);
      ctx.globalAlpha = 1;
    }
  }

  private drawWindLines(ctx: CanvasRenderingContext2D, snake: SnakeEntity, color: string): void {
    const segs = snake.segments;
    if (segs.length < 3) return;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.globalAlpha = snake.isPlayer ? 0.7 : 0.45;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const i = 1 + k * 2;
      if (i + 2 >= segs.length) break;
      const dx = segs[i].x - segs[i + 1].x;
      const dy = segs[i].y - segs[i + 1].y;
      const l = Math.hypot(dx, dy) || 1;
      for (let side = -1; side <= 1; side += 2) {
        const off = (snake.radius + 9 + k * 3) * side;
        const nx = (-dy / l) * off;
        const ny = (dx / l) * off;
        ctx.moveTo(segs[i].x + nx, segs[i].y + ny);
        ctx.lineTo(segs[i + 1].x + nx - (dx / l) * 14, segs[i + 1].y + ny - (dy / l) * 14);
      }
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  private drawBadge(ctx: CanvasRenderingContext2D, snake: SnakeEntity, state: EngineState, calm: boolean): void {
    const time = state.elapsed;
    const threat = snake.isPlayer ? null : getRivalThreat(state.player, snake);
    const x = snake.x;
    const y = snake.y - snake.radius - (snake.isPlayer ? 30 : 26);
    if (snake.id === state.kingSnakeId) {
      this.sprites.icon(ctx, 'crown', x, y - 28 + (calm ? 0 : Math.sin(time * 4) * 2), 32);
    }
    const scale =
      snake.levelUpTimer > 0 ? 1 + Math.sin(snake.levelUpTimer * 18) * 0.14 : threat === 'even' ? 0.94 : 1;
    this.sprites.badge(ctx, threat ?? 'me', snake.snakeLevel, x, y, scale);

    if (snake.isPlayer) {
      const f = Math.max(0, Math.min(1, snake.xp / Math.max(1, snake.xpToNext)));
      ctx.fillStyle = '#2f7d32';
      ctx.fillRect(x + GROW_BAR.x * scale, y + GROW_BAR.y * scale, GROW_BAR.w * scale * f, GROW_BAR.h * scale);
    }
  }

  private drawPopup(ctx: CanvasRenderingContext2D, pop: FloatingPopup): void {
    const note = readPopup(pop.text);
    const age = 1 - pop.life / pop.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (1 - age) * 1.8);
    ctx.translate(pop.x, pop.y);
    const s = pop.scale * (0.92 + Math.min(0.2, age * 1.6));
    ctx.scale(s, s);

    if (note.level !== undefined) {
      this.sprites.badge(ctx, note.up ? 'me' : 'danger', note.level, 0, 0, 1.1);
      ctx.strokeStyle = this.dark ? '#ffd966' : '#23391f';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(28, note.up ? 2 : -2);
      ctx.lineTo(36, note.up ? -7 : 7);
      ctx.lineTo(44, note.up ? 2 : -2);
      ctx.moveTo(36, note.up ? -5 : 5);
      ctx.lineTo(36, note.up ? 10 : -10);
      ctx.stroke();
    } else {
      const label = note.label;
      ctx.font = `700 21px ${BADGE_FONT}`;
      const width = label ? ctx.measureText(label).width : 0;
      const iconSize = note.icons.length > 1 ? 34 : 32;
      const total = note.icons.length * (iconSize - 4) + (label && note.icons.length ? 4 : 0) + width;
      let x = -total / 2;
      for (const icon of note.icons) {
        this.sprites.icon(ctx, icon, x + iconSize / 2 - 2, 0, iconSize);
        x += iconSize - 4;
      }
      if (label) {
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#1c2a18';
        ctx.strokeText(label, x + (note.icons.length ? 4 : 0), 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(label, x + (note.icons.length ? 4 : 0), 1);
      }
    }
    ctx.restore();
  }
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

interface PopupNote {
  icons: Array<'heart' | 'plaster' | 'candy' | 'mega' | PowerUpKind>;
  label: string;
  level?: number;
  up?: boolean;
}

const notes = new Map<string, PopupNote>();

/**
 * engine.ts speaks in words ("GULP! +40", "Lv 3!"), some with emoji. The players cannot read,
 * so each message becomes a picture, a number, or both.
 */
function readPopup(text: string): PopupNote {
  let note = notes.get(text);
  if (note) return note;
  const level = /^Lv (\d+)(!?)$/.exec(text);
  const points = /\+(\d+)/.exec(text);
  if (level) note = { icons: [], label: '', level: Number(level[1]), up: level[2] === '!' };
  else if (text.includes('CANDY')) note = { icons: ['candy', 'candy', 'candy'], label: '' };
  else if (text.includes('MEGA')) note = { icons: ['mega'], label: '' };
  else if (text.includes('POWER')) note = { icons: ['speed', 'magnet', 'shield'], label: '' };
  else if (text.includes('BOING')) note = { icons: ['heart'], label: '-1' };
  else if (text.includes('SLICED') || text.includes('CHOMPED')) note = { icons: ['plaster'], label: '' };
  else if (points) note = { icons: [], label: `+${points[1]}` };
  else note = { icons: [], label: text.replace(/[^\x20-\x7e]/g, '').trim() };
  notes.set(text, note);
  return note;
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle): void {
  ctx.save();
  ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
  ctx.translate(pt.x, pt.y);
  ctx.rotate(pt.rotation);
  ctx.fillStyle = pt.color;
  const r = pt.radius;
  if (pt.shape === 'star') {
    // Small leaves instead of stars: stars mean "earned" in this game.
    ctx.beginPath();
    ctx.moveTo(-r * 1.4, 0);
    ctx.quadraticCurveTo(0, -r * 1.3, r * 1.4, 0);
    ctx.quadraticCurveTo(0, r * 1.3, -r * 1.4, 0);
    ctx.fill();
  } else if (pt.shape === 'confetti') {
    ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
