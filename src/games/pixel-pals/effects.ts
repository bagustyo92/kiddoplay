import { FRAME, POWERS, SPLAT_D, STAR, TWISTS } from './props';
import { INK, circle, mix, paintShapes, placeShapes, roundRect, type Shape } from './shapes';
import { SpriteSheet, type Sprite } from './sprites';
import type { PowerUpKind, WorldId } from './types';

export type PaintEffectId = 'classic' | 'glitter' | 'bubbles' | 'stars' | 'rainbow' | 'flames';

export interface PaintEffectDef {
  id: PaintEffectId;
  label: string;
  /** World boss that unlocks this effect (null = starter unlocked). */
  unlockWorldId: WorldId | null;
  accent: string;
}

export const PIXEL_EFFECTS: readonly PaintEffectDef[] = [
  {
    id: 'classic',
    label: 'Classic Pop',
    unlockWorldId: null,
    accent: '#4D96FF',
  },
  {
    id: 'glitter',
    label: 'Gold Glitter',
    unlockWorldId: 1,
    accent: '#E09F00',
  },
  {
    id: 'bubbles',
    label: 'Ocean Bubbles',
    unlockWorldId: 2,
    accent: '#1F9BD1',
  },
  {
    id: 'stars',
    label: 'Magic Stars',
    unlockWorldId: 3,
    accent: '#9B5DE5',
  },
  {
    id: 'rainbow',
    label: 'Sugar Rainbow',
    unlockWorldId: 4,
    accent: '#FF5D8F',
  },
  {
    id: 'flames',
    label: 'Cute Flames',
    unlockWorldId: 5,
    accent: '#FF6B2B',
  },
];

export const ALL_PIXEL_EFFECT_IDS: readonly PaintEffectId[] = PIXEL_EFFECTS.map((e) => e.id);

export function getBossUnlockEffect(worldId: WorldId): PaintEffectId | null {
  return PIXEL_EFFECTS.find((e) => e.unlockWorldId === worldId)?.id ?? null;
}

export function getPaintEffectDef(id: string): PaintEffectDef {
  return PIXEL_EFFECTS.find((e) => e.id === id) ?? PIXEL_EFFECTS[0];
}

// ---- Canvas 2D Particle System ----

export type ParticleShape = 'dot' | 'square' | 'diamond' | 'bubble' | 'star' | 'flame' | 'confetti';

export interface PixelParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  shape: ParticleShape;
  rot: number;
  vrot: number;
  sprite: Sprite;
}

export interface MirrorTrail {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  life: number;
  maxLife: number;
}

export type CalloutKind = PowerUpKind | 'color' | 'sparkle' | 'x2' | 'x3' | 'reveal' | 'layer';

export interface FloatingCallout {
  x: number;
  y: number;
  sprite: Sprite;
  life: number;
  maxLife: number;
}

const RAINBOW_HEX = ['#FF595E', '#FF9F1C', '#FFD93D', '#52C472', '#4EA8DE', '#9B5DE5'];
const FLAME_HEX = ['#FFF3B0', '#FFD93D', '#FF8A2B', '#FF4D5E'];
const CONFETTI_HEX = ['#FF595E', '#FFD93D', '#4CC9F0', '#52D674', '#B565FF', '#FF8FAB'];

/** Side of a particle's cut-out, and the engine size it is drawn at. */
const SPECK = 30;
const SPECK_REF = 16;
/** Drawn this much larger than the simulation's size, so the shapes can be told apart. */
const SPECK_GROW = 1.5;

const STAR_SPECK =
  'M0 -11C1 -11 1.7 -10.4 2.1 -9.5L4 -4.6L9.3 -4.2C11.2 -4 11.9 -1.9 10.5 -.7L6.4 2.9L7.7 8.2C8.1 10 6.3 11.3 4.7 10.3L0 7.4L-4.7 10.3C-6.3 11.3 -8.1 10 -7.7 8.2L-6.4 2.9L-10.5 -.7C-11.9 -1.9 -11.2 -4 -9.3 -4.2L-4 -4.6L-2.1 -9.5C-1.7 -10.4 -1 -11 0 -11Z';

function speckShapes(shape: ParticleShape, color: string): Shape[] {
  const edge = mix(color, INK, 0.55);
  const shine = 'rgba(255,255,255,0.8)';
  switch (shape) {
    case 'square':
      return [
        { d: roundRect(-7.4, -7.4, 14.8, 14.8, 3.4), fill: mix(color, INK, 0.3), stroke: edge, width: 1.6 },
        { d: roundRect(-6.6, -6.6, 13.2, 11, 3), fill: color },
        { d: 'M-3.8 -4.2H3.8', stroke: shine, width: 1.8 },
      ];
    case 'confetti':
      return [
        { d: 'M-10 -4.6L-1 -6L10 -3.6V5L-1 3.4L-10 4.8Z', fill: color, stroke: edge, width: 1.4 },
        { d: 'M-1 -6L10 -3.6V5L-1 3.4Z', fill: mix(color, INK, 0.2) },
      ];
    case 'dot':
      return [
        { d: circle(0, 0, 7.4), fill: color, stroke: edge, width: 1.6 },
        { d: 'M-3.8 -1.4A4.4 4.4 0 0 1 -.6 -4.4', stroke: shine, width: 2 },
      ];
    case 'diamond':
      return [
        { d: 'M0 -12.4C1.4 -4 4 -1.4 10.4 0C4 1.4 1.4 4 0 12.4C-1.4 4 -4 1.4 -10.4 0C-4 -1.4 -1.4 -4 0 -12.4Z', fill: color, stroke: edge, width: 1.5 },
        { d: circle(0, 0, 2), fill: '#ffffff' },
      ];
    case 'bubble':
      return [
        { d: circle(0, 0, 9), fill: color, alpha: 0.55 },
        { d: circle(0, 0, 9), stroke: edge, width: 1.7 },
        { d: 'M-5.4 -1A5.4 5.4 0 0 1 -.8 -5.4', stroke: '#ffffff', width: 2.4 },
        { d: circle(4, 4, 1.3), fill: '#ffffff' },
      ];
    case 'star':
      return [
        { d: STAR_SPECK, fill: color, stroke: edge, width: 1.6 },
        { d: 'M-4.4 -2L-2.2 -5.6', stroke: shine, width: 1.8 },
      ];
    case 'flame':
      return [
        { d: 'M1 -13C2 -7 9 -3.4 8 3.4C7.2 8.6 3.6 10.6 0 10.6C-4 10.6 -7.6 8.4 -8 3.4C-8.2 -.4 -6 -2.6 -5 -5.4C-3.6 -4.6 -2.8 -3.6 -2.4 -2.2C-.4 -5 .8 -8.6 1 -13Z', fill: color, stroke: edge, width: 1.5 },
        { d: 'M.6 -3C1.4 .4 4 1.8 3.6 5C3.2 7.4 1.6 8.4 0 8.4C-2 8.4 -3.6 7.2 -3.6 5C-3.6 2 -.4 1 .6 -3Z', fill: '#fff6c9' },
      ];
  }
}

const CALLOUT_W = 116;
const CALLOUT_H = 52;

/** What a floating reward shows: an object, a number, or both. Drawn once, then only moved. */
function paintCallout(ctx: CanvasRenderingContext2D, kind: CalloutKind): void {
  const sticker = { color: '#fffaf1', width: 2.6 };
  const label = (text: string, x: number, size: number) => {
    ctx.font = `700 ${size}px Fredoka, ui-rounded, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#fffaf1';
    ctx.strokeText(text, x, 2);
    ctx.fillStyle = '#2d2a32';
    ctx.fillText(text, x, 2);
  };
  const beside = (art: readonly Shape[], text: string) => {
    placeShapes(ctx, art, -48, -19, 38, 0, sticker);
    label(text, 19, 24);
  };
  if (kind === 'x2' || kind === 'x3') {
    placeShapes(ctx, [{ d: SPLAT_D, fill: kind === 'x3' ? '#ee6c4d' : '#ffc83d', stroke: INK, width: 2.6 }], -25, -25, 50, 0, sticker);
    ctx.font = '700 21px Fredoka, ui-rounded, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#2b0f07';
    ctx.fillText(kind, 0, 1);
  } else if (kind === 'reveal') {
    placeShapes(ctx, FRAME, -23, -23, 46, 0, sticker);
  } else if (kind === 'layer') {
    beside(TWISTS.layer, '2/2');
  } else if (kind === 'color') {
    label('+50', 0, 26);
  } else if (kind === 'sparkle') {
    beside(STAR, '+100');
  } else {
    beside(POWERS[kind], '+1');
  }
}

export class PixelEffectSystem {
  /** Every speck and reward of a level fits: about 80 colour and shape pairs and 10 rewards. */
  private readonly sheet: SpriteSheet;
  private readonly specks = new Map<string, Sprite>();
  private readonly rewards = new Map<CalloutKind, Sprite>();

  particles: PixelParticle[] = [];
  trails: MirrorTrail[] = [];
  callouts: FloatingCallout[] = [];
  shimmerProgress = -1; // 0..1 when sweeping across board

  constructor(private readonly density: number) {
    this.sheet = new SpriteSheet(480, 470, density);
  }

  get busy(): boolean {
    return this.particles.length + this.trails.length + this.callouts.length > 0 || this.shimmerProgress >= 0;
  }

  release(): void {
    this.clear();
    this.sheet.release();
  }

  private speck(shape: ParticleShape, color: string): Sprite {
    const key = shape + color;
    let sprite = this.specks.get(key);
    if (!sprite) {
      sprite = this.sheet.add(SPECK, SPECK, SPECK / 2, SPECK / 2, (ctx) => paintShapes(ctx, speckShapes(shape, color)));
      this.specks.set(key, sprite);
    }
    return sprite;
  }

  clear(): void {
    this.particles = [];
    this.trails = [];
    this.callouts = [];
    this.shimmerProgress = -1;
  }

  triggerShimmer(): void {
    this.shimmerProgress = 0;
  }

  spawnPaintBurst(
    x: number,
    y: number,
    cellColor: string,
    effectId: PaintEffectId,
    scale = 1
  ): void {
    const count = effectId === 'classic' ? 5 : 8;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
      const spd = (40 + Math.random() * 85) * scale;
      let color = cellColor;
      let shape: ParticleShape = 'square';
      let gravity = 150;
      let vx = Math.cos(ang) * spd;
      let vy = Math.sin(ang) * spd - 22;
      let size = (4 + Math.random() * 4) * scale;
      let maxLife = 0.42 + Math.random() * 0.25;

      if (effectId === 'glitter') {
        shape = 'diamond';
        color = i % 2 === 0 ? '#FFE66D' : i % 3 === 0 ? '#FFFFFF' : cellColor;
        gravity = 60;
        maxLife = 0.55 + Math.random() * 0.25;
      } else if (effectId === 'bubbles') {
        shape = 'bubble';
        color = i % 2 === 0 ? '#B5EEFF' : cellColor;
        gravity = -95;
        vy = -30 - Math.random() * 55;
        size = (5 + Math.random() * 5) * scale;
        maxLife = 0.65 + Math.random() * 0.3;
      } else if (effectId === 'stars') {
        shape = 'star';
        color = i % 2 === 0 ? '#FFD93D' : cellColor;
        gravity = 85;
        size = (5 + Math.random() * 4) * scale;
        maxLife = 0.55 + Math.random() * 0.25;
      } else if (effectId === 'rainbow') {
        shape = i % 2 === 0 ? 'dot' : 'star';
        color = RAINBOW_HEX[i % RAINBOW_HEX.length];
        gravity = 110;
        maxLife = 0.55 + Math.random() * 0.2;
      } else if (effectId === 'flames') {
        shape = 'flame';
        color = FLAME_HEX[i % FLAME_HEX.length];
        gravity = -120;
        vx *= 0.55;
        vy = -35 - Math.random() * 65;
        size = (5 + Math.random() * 4) * scale;
        maxLife = 0.45 + Math.random() * 0.22;
      }

      this.particles.push({
        x,
        y,
        vx,
        vy,
        size,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        sprite: this.speck(shape, color),
      });
    }
    this.trimParticles();
  }

  spawnSparkleBurst(x: number, y: number): void {
    for (let i = 0; i < 16; i++) {
      const ang = (Math.PI * 2 * i) / 16 + Math.random() * 0.2;
      const spd = 65 + Math.random() * 110;
      const maxLife = 0.65 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 6 + Math.random() * 5,
        color: i % 2 === 0 ? '#FFD93D' : '#FFFFFF',
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 90,
        shape: 'star',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        sprite: this.speck('star', i % 2 === 0 ? '#FFD93D' : '#FFFFFF'),
      });
    }
    this.spawnCallout(x, y - 10, 'sparkle');
    this.trimParticles();
  }

  spawnCallout(x: number, y: number, kind: CalloutKind): void {
    let sprite = this.rewards.get(kind);
    if (!sprite) {
      sprite = this.sheet.add(CALLOUT_W, CALLOUT_H, CALLOUT_W / 2, CALLOUT_H / 2, (ctx) => paintCallout(ctx, kind));
      this.rewards.set(kind, sprite);
    }
    this.callouts.push({ x, y, sprite, life: 1.0, maxLife: 1.0 });
  }

  spawnMirrorTrail(x1: number, y1: number, x2: number, y2: number, color: string): void {
    this.trails.push({ x1, y1, x2, y2, color, life: 0.34, maxLife: 0.34 });
  }

  spawnFirework(x: number, y: number): void {
    const baseColor = CONFETTI_HEX[Math.floor(Math.random() * CONFETTI_HEX.length)];
    for (let i = 0; i < 22; i++) {
      const ang = (Math.PI * 2 * i) / 22 + (Math.random() - 0.5) * 0.15;
      const spd = 70 + Math.random() * 140;
      const maxLife = 0.8 + Math.random() * 0.45;
      const color = i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? baseColor : CONFETTI_HEX[i % CONFETTI_HEX.length];
      const shape: ParticleShape = i % 2 === 0 ? 'square' : 'star';
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 5 + Math.random() * 5,
        color,
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 165,
        shape,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
        sprite: this.speck(shape, color),
      });
    }
    this.trimParticles();
  }

  spawnConfettiShower(width: number): void {
    for (let i = 0; i < 42; i++) {
      const maxLife = 1.6 + Math.random() * 1.1;
      this.particles.push({
        x: Math.random() * width,
        y: -10 - Math.random() * 90,
        vx: (Math.random() - 0.5) * 70,
        vy: 55 + Math.random() * 90,
        size: 6 + Math.random() * 5,
        color: CONFETTI_HEX[i % CONFETTI_HEX.length],
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 95,
        shape: 'confetti',
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        sprite: this.speck('confetti', CONFETTI_HEX[i % CONFETTI_HEX.length]),
      });
    }
    this.trimParticles();
  }

  private trimParticles(): void {
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  update(dt: number): void {
    if (this.shimmerProgress >= 0) {
      this.shimmerProgress += dt * 1.5;
      if (this.shimmerProgress > 1.2) this.shimmerProgress = -1;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      p.alpha = Math.min(1, p.life / (p.maxLife * 0.45));
    }

    for (let i = this.trails.length - 1; i >= 0; i--) {
      const t = this.trails[i];
      t.life -= dt;
      if (t.life <= 0) this.trails.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y -= 36 * dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  /** Draws in CSS pixels. `ctx` must not carry a transform: every speck sets its own. */
  draw(ctx: CanvasRenderingContext2D): void {
    const d = this.density;
    const { sheet } = this;

    if (this.trails.length > 0) {
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.lineCap = 'round';
      for (const t of this.trails) {
        const frac = Math.max(0, t.life / t.maxLife);
        ctx.globalAlpha = frac * 0.85;
        ctx.strokeStyle = t.color;
        ctx.lineWidth = 4 * frac + 1.5;
        ctx.beginPath();
        ctx.moveTo(t.x1, t.y1);
        ctx.quadraticCurveTo((t.x1 + t.x2) * 0.5, Math.min(t.y1, t.y2) - 18 * frac, t.x2, t.y2);
        ctx.stroke();
      }
    }

    for (const p of this.particles) {
      const k = (p.size / SPECK_REF) * SPECK_GROW * d;
      const turn = p.shape === 'flame' || p.shape === 'bubble' ? 0 : p.rot;
      const cos = Math.cos(turn) * k;
      const sin = Math.sin(turn) * k;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.setTransform(cos, sin, -sin, cos, p.x * d, p.y * d);
      sheet.draw(ctx, p.sprite, 0, 0);
    }

    ctx.setTransform(d, 0, 0, d, 0, 0);
    for (const c of this.callouts) {
      const frac = Math.max(0, c.life / c.maxLife);
      ctx.globalAlpha = Math.min(1, frac * 1.4);
      sheet.draw(ctx, c.sprite, c.x, c.y, 1 + Math.max(0, frac - 0.85) * 1.6);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
