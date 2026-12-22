import {
  BODY,
  CENTER_X,
  CENTER_Y,
  CROWN,
  foodShapes,
  HEART,
  mushroomShapes,
  pinataShapes,
  PLASTER,
  POWER_SHAPES,
} from './props';
import { BOX, circle, mix, paintShapes, type Shape } from './shapes';
import type { FoodItem, ObstacleItem, PowerUpKind, ThreatRelation, WorldId } from './types';

const PAD = 3;
const CELL = BOX + PAD * 2;

const LEAF_BADGE_D = 'M-17 11C-20 -4 -8 -13 17 -12C20 4 9 13 -17 11Z';
const BLOCK_BADGE_D = 'M-11 -12H11A5 5 0 0 1 16 -7V7A5 5 0 0 1 11 12H-11A5 5 0 0 1 -16 7V-7A5 5 0 0 1 -11 -12Z';
/** Taller than the others: the growth bar lives inside it, under the number. */
const MY_BADGE_D = 'M-12 -12H12A6 6 0 0 1 18 -6V12A6 6 0 0 1 12 18H-12A6 6 0 0 1 -18 12V-6A6 6 0 0 1 -12 -12Z';
export const GROW_BAR = { x: -12, y: 8.5, w: 24, h: 5.5 };
const SPIKE_BADGE_D =
  'M0 -17L5.4 -12L12.6 -14.4L13.4 -7.4L20.4 -5.6L17 0L20.4 5.6L13.4 7.4L12.6 14.4L5.4 12L0 17L-5.4 12L-12.6 14.4L-13.4 7.4L-20.4 5.6L-17 0L-20.4 -5.6L-13.4 -7.4L-12.6 -14.4L-5.4 -12Z';

type BadgeKind = ThreatRelation | 'me';

interface BadgeInk {
  d: string;
  fill: string;
  edge: string;
  ink: string;
}

/** Shape carries the meaning, colour repeats it: leaf = food, block = match, spikes = danger. */
const BADGES: Record<BadgeKind, BadgeInk> = {
  edible: { d: LEAF_BADGE_D, fill: '#1f7a3d', edge: '#0d3d1d', ink: '#ffffff' },
  even: { d: BLOCK_BADGE_D, fill: '#ffd23f', edge: '#7a5200', ink: '#3a2600' },
  danger: { d: SPIKE_BADGE_D, fill: '#d3263b', edge: '#5f0a17', ink: '#ffffff' },
  me: { d: MY_BADGE_D, fill: '#ffffff', edge: '#23391f', ink: '#23391f' },
};

export const BADGE_FONT = 'Fredoka, ui-rounded, system-ui, sans-serif';

/**
 * Bitmaps of everything that does not change shape while playing. One instance per theme and
 * pixel density; the frame loop only calls drawImage.
 */
export class SpriteCache {
  private readonly bitmaps = new Map<string, HTMLCanvasElement>();
  private readonly rim: { color: string; width: number } | undefined;

  constructor(
    private readonly dark: boolean,
    /** Device pixels per world unit at the closest zoom. */
    private readonly density: number
  ) {
    this.rim = dark ? { color: 'rgba(255,248,224,0.82)', width: 1.1 } : undefined;
  }

  private bitmap(
    key: string,
    width: number,
    height: number,
    paint: (ctx: CanvasRenderingContext2D) => void,
    keep = true
  ): HTMLCanvasElement {
    const cached = this.bitmaps.get(key);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * this.density);
    canvas.height = Math.ceil(height * this.density);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(this.density, this.density);
      paint(ctx);
    }
    if (keep) this.bitmaps.set(key, canvas);
    return canvas;
  }

  /** Draws a 48-box object so that its BODY circle has `radius` around (x, y). */
  private object(
    ctx: CanvasRenderingContext2D,
    key: string,
    shapes: () => Shape[],
    x: number,
    y: number,
    radius: number,
    nominal: number
  ): void {
    const k = nominal / BODY;
    const size = CELL * k;
    const image = this.bitmap(key, size, size, (c) => {
      c.scale(k, k);
      c.translate(PAD, PAD);
      paintShapes(c, shapes(), this.rim);
    });
    const f = radius / BODY;
    ctx.drawImage(image, x - (CENTER_X + PAD) * f, y - (CENTER_Y + PAD) * f, CELL * f, CELL * f);
  }

  food(ctx: CanvasRenderingContext2D, food: FoodItem, x: number, y: number, radius: number): void {
    const edge = food.isChunk ? food.outlineColor ?? '#2c3a47' : undefined;
    const key = edge ? `bead ${food.color}` : food.kind === 'candy' ? `candy ${food.color}` : food.kind;
    this.object(ctx, key, () => foodShapes(food.kind, food.color, edge), x, y, radius, 17);
  }

  standing(ctx: CanvasRenderingContext2D, obs: ObstacleItem, world: WorldId): void {
    if (obs.kind === 'mushroom') {
      this.object(ctx, 'mushroom', () => mushroomShapes(world), 0, 0, obs.radius, obs.radius);
    } else {
      const mega = Boolean(obs.isMega);
      this.object(ctx, mega ? 'mega' : 'pinata', () => pinataShapes(mega), 0, 0, obs.radius, obs.radius);
    }
  }

  /** A soap bubble of the engine's radius with the object floating inside. */
  power(ctx: CanvasRenderingContext2D, kind: PowerUpKind, x: number, y: number, radius: number): void {
    const size = radius * 2 + 8;
    const image = this.bitmap(`power ${kind}`, size, size, (c) => {
      c.translate(size / 2, size / 2);
      paintShapes(c, [
        { d: circle(0, 0, radius), fill: this.dark ? 'rgba(226,244,255,0.3)' : 'rgba(255,255,255,0.72)' },
        { d: circle(0, 0, radius), stroke: this.dark ? '#dff3ff' : '#2f6f92', width: 3 },
      ]);
      c.save();
      const k = (radius * 1.42) / BOX;
      c.scale(k, k);
      c.translate(-CENTER_X, -CENTER_Y);
      paintShapes(c, POWER_SHAPES[kind], this.rim);
      c.restore();
      c.strokeStyle = '#ffffff';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.arc(0, 0, radius - 5, Math.PI * 1.12, Math.PI * 1.42);
      c.stroke();
    });
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  puddle(
    ctx: CanvasRenderingContext2D,
    obs: ObstacleItem,
    ink: { puddle: string; puddleEdge: string; puddleShine: string }
  ): void {
    const r = obs.radius;
    const size = r * 2 + 12;
    const image = this.bitmap(`puddle ${obs.id % 3}`, size, size, (c) => {
      c.translate(size / 2, size / 2);
      const wobble = [0.95, 1, 0.93, 1, 0.96, 1, 0.94, 1];
      const trace = (k: number) => {
        c.beginPath();
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * Math.PI * 2 + obs.id;
          const rr = r * k * wobble[(i + obs.id) % 8];
          const x = Math.cos(a) * rr;
          const y = Math.sin(a) * rr;
          if (i === 0) c.moveTo(x, y);
          else {
            const m = a - Math.PI / 8;
            c.quadraticCurveTo(Math.cos(m) * rr * 1.1, Math.sin(m) * rr * 1.1, x, y);
          }
        }
        c.closePath();
      };
      trace(1);
      c.fillStyle = ink.puddle;
      c.fill();
      c.lineWidth = 3.4;
      c.strokeStyle = ink.puddleEdge;
      c.stroke();
      c.lineCap = 'round';
      c.strokeStyle = ink.puddleShine;
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, 0, r * 0.72, Math.PI * 1.08, Math.PI * 1.5);
      c.moveTo(r * 0.44, r * 0.34);
      c.arc(r * 0.24, r * 0.3, r * 0.2, 0.2, Math.PI - 0.2);
      c.stroke();
    });
    ctx.drawImage(image, obs.x - size / 2, obs.y - size / 2, size, size);
  }

  badge(ctx: CanvasRenderingContext2D, kind: BadgeKind, level: number, x: number, y: number, scale: number): void {
    const w = 50;
    const h = 42;
    // Until Fredoka is ready the number is drawn with the fallback face and not cached.
    const ready = document.fonts.check(`700 18px ${BADGE_FONT}`);
    const image = this.bitmap(
      `badge ${kind} ${level}`,
      w,
      h,
      (c) => {
        const ink = BADGES[kind];
        c.translate(w / 2, h / 2);
        paintShapes(c, [{ d: ink.d, fill: ink.fill, stroke: ink.edge, width: 3 }], this.rim);
        c.font = `700 18px ${BADGE_FONT}`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = ink.ink;
        c.fillText(String(level), 0, kind === 'me' ? -0.5 : 1);
        if (kind === 'me') {
          c.fillStyle = '#c9d6b8';
          c.fillRect(GROW_BAR.x, GROW_BAR.y, GROW_BAR.w, GROW_BAR.h);
        }
      },
      ready
    );
    ctx.drawImage(image, x - (w / 2) * scale, y - (h / 2) * scale, w * scale, h * scale);
  }

  icon(ctx: CanvasRenderingContext2D, name: 'crown' | 'heart' | 'plaster' | 'candy' | 'mega' | PowerUpKind, x: number, y: number, size: number): void {
    const shapes = (): Shape[] => {
      switch (name) {
        case 'crown':
          return CROWN;
        case 'heart':
          return [...HEART, { d: 'M25 8L19 18L28 23L21 32L25 41', stroke: '#ffffff', width: 3.4 }];
        case 'plaster':
          return PLASTER;
        case 'candy':
          return foodShapes('candy', '#FF7EB6');
        case 'mega':
          return pinataShapes(true);
        default:
          return POWER_SHAPES[name];
      }
    };
    const image = this.bitmap(`icon ${name}`, 40, 40, (c) => {
      c.scale(40 / CELL, 40 / CELL);
      c.translate(PAD, PAD);
      paintShapes(c, shapes(), { color: 'rgba(255,253,244,0.95)', width: 1.8 });
    });
    ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  glow(): HTMLCanvasElement {
    return this.bitmap('glow', 34, 34, (c) => {
      const g = c.createRadialGradient(17, 17, 0, 17, 17, 17);
      g.addColorStop(0, 'rgba(255, 246, 170, 0.95)');
      g.addColorStop(0.16, 'rgba(255, 233, 120, 0.85)');
      g.addColorStop(0.4, 'rgba(214, 226, 110, 0.24)');
      g.addColorStop(1, 'rgba(214, 226, 110, 0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 34, 34);
    });
  }

  /** Swallowed food shrinks into the mouth; a plain ball in its colour is enough at that speed. */
  static ball(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
    ctx.fillStyle = color;
    ctx.strokeStyle = mix(color, '#101a14', 0.55);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
