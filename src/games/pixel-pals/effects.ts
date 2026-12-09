import type { WorldId } from './types';

export type PaintEffectId = 'classic' | 'glitter' | 'bubbles' | 'stars' | 'rainbow' | 'flames';

export interface PaintEffectDef {
  id: PaintEffectId;
  label: string;
  emoji: string;
  /** World boss that unlocks this effect (null = starter unlocked). */
  unlockWorldId: WorldId | null;
  accent: string;
  softBg: string;
}

export const PIXEL_EFFECTS: readonly PaintEffectDef[] = [
  {
    id: 'classic',
    label: 'Classic Pop',
    emoji: '🎨',
    unlockWorldId: null,
    accent: '#4D96FF',
    softBg: '#E6F2FF',
  },
  {
    id: 'glitter',
    label: 'Gold Glitter',
    emoji: '✨',
    unlockWorldId: 1,
    accent: '#E09F00',
    softBg: '#FFF7D6',
  },
  {
    id: 'bubbles',
    label: 'Ocean Bubbles',
    emoji: '🫧',
    unlockWorldId: 2,
    accent: '#1F9BD1',
    softBg: '#E0F7FF',
  },
  {
    id: 'stars',
    label: 'Magic Stars',
    emoji: '⭐',
    unlockWorldId: 3,
    accent: '#9B5DE5',
    softBg: '#F3E8FF',
  },
  {
    id: 'rainbow',
    label: 'Sugar Rainbow',
    emoji: '🌈',
    unlockWorldId: 4,
    accent: '#FF5D8F',
    softBg: '#FFE6F0',
  },
  {
    id: 'flames',
    label: 'Cute Flames',
    emoji: '🔥',
    unlockWorldId: 5,
    accent: '#FF6B2B',
    softBg: '#FFEDE0',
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

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const RAINBOW_HEX = ['#FF595E', '#FF9F1C', '#FFD93D', '#52C472', '#4EA8DE', '#9B5DE5'];
const FLAME_HEX = ['#FFF3B0', '#FFD93D', '#FF8A2B', '#FF4D5E'];
const CONFETTI_HEX = ['#FF595E', '#FFD93D', '#4CC9F0', '#52D674', '#B565FF', '#FF8FAB'];

export class PixelEffectSystem {
  particles: PixelParticle[] = [];
  trails: MirrorTrail[] = [];
  callouts: FloatingCallout[] = [];
  shimmerProgress = -1; // 0..1 when sweeping across board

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
      });
    }
    this.callouts.push({
      x,
      y: y - 10,
      text: '+100 🌟',
      color: '#D98B00',
      life: 1.0,
      maxLife: 1.0,
    });
    this.trimParticles();
  }

  spawnCallout(x: number, y: number, text: string, color = '#2EA352'): void {
    this.callouts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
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
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 5 + Math.random() * 5,
        color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? baseColor : CONFETTI_HEX[i % CONFETTI_HEX.length],
        alpha: 1,
        life: maxLife,
        maxLife,
        gravity: 165,
        shape: i % 2 === 0 ? 'square' : 'star',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9,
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

  draw(ctx: CanvasRenderingContext2D): void {
    // Mirror trails
    for (const t of this.trails) {
      const frac = Math.max(0, t.life / t.maxLife);
      ctx.save();
      ctx.globalAlpha = frac * 0.85;
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 4 * frac + 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const midX = (t.x1 + t.x2) * 0.5;
      const midY = Math.min(t.y1, t.y2) - 18 * frac;
      ctx.moveTo(t.x1, t.y1);
      ctx.quadraticCurveTo(midX, midY, t.x2, t.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;

      switch (p.shape) {
        case 'square':
          ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
          break;
        case 'confetti':
          ctx.fillRect(-p.size * 0.65, -p.size * 0.35, p.size * 1.3, p.size * 0.7);
          break;
        case 'dot':
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'diamond':
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.7);
          ctx.lineTo(p.size * 0.55, 0);
          ctx.lineTo(0, p.size * 0.7);
          ctx.lineTo(-p.size * 0.55, 0);
          ctx.closePath();
          ctx.fill();
          break;
        case 'bubble':
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath();
          ctx.arc(-p.size * 0.18, -p.size * 0.18, p.size * 0.16, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'star':
          drawStarPath(ctx, p.size * 0.65, p.size * 0.28, 5);
          ctx.fill();
          break;
        case 'flame':
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.8);
          ctx.quadraticCurveTo(p.size * 0.6, 0, 0, p.size * 0.6);
          ctx.quadraticCurveTo(-p.size * 0.6, 0, 0, -p.size * 0.8);
          ctx.fill();
          break;
      }
      ctx.restore();
    }

    // Floating score callouts
    for (const c of this.callouts) {
      const frac = Math.max(0, c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = Math.min(1, frac * 1.4);
      ctx.font = '900 18px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  outerR: number,
  innerR: number,
  points: number
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / points - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}
