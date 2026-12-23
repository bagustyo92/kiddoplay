import { INK } from './petParts';
import { ellipse, heart, pathOf, star } from './shapes';
import type { PetParticle } from './types';

/** Unit-sized paths, scaled by the particle's radius. */
const SHAPE: Record<PetParticle['shape'], string> = {
  circle: ellipse(0, 0, 1),
  note: ellipse(0, 0, 1),
  crumb: 'M-0.9 -0.3L-0.2 -0.95L0.85 -0.5L0.95 0.4L0.1 0.95L-0.8 0.6Z',
  heart: heart(0, 0, 1.05),
  star: star(0, 0, 1.3),
  droplet: 'M0 -1.45C0.25 -0.8 0.95 -0.25 0.95 0.35A0.95 0.95 0 0 1 -0.95 0.35C-0.95 -0.25 -0.25 -0.8 0 -1.45Z',
  confetti: 'M-1 -0.5H1V0.5H-1Z',
  zzz: 'M-0.62 -0.72H0.62L-0.62 0.72H0.62',
};

export function drawParticles(ctx: CanvasRenderingContext2D, particles: readonly PetParticle[]): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const p of particles) {
    const path = pathOf(SHAPE[p.shape]);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    ctx.scale(p.radius, p.radius);
    if (p.shape === 'zzz') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.72;
      ctx.stroke(path);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 0.4;
      ctx.stroke(path);
    } else {
      ctx.fillStyle = p.color;
      ctx.fill(path);
      if (p.shape === 'heart' || p.shape === 'star' || p.shape === 'crumb') {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8 / p.radius;
        ctx.stroke(path);
      }
    }
    ctx.restore();
  }
}
