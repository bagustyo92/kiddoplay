import { formatElevationDeg, type TankRoyaleEngine } from './engine';
import { INK, drawRoundedRectPath, tracePuff } from './tankArt';
import type { DestructibleTerrain } from './terrain';
import type {
  ExplosionFx,
  ProjectileEntity,
  SupplyCrate,
  TankBattleState,
  TankEntity,
} from './types';

const FONT_KIDS = "'Fredoka', ui-rounded, 'SF Pro Rounded', system-ui, sans-serif";

function drawStarPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  rot = -Math.PI / 2
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot + (i * Math.PI) / points;
    const rad = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class BattleSpriteCache {
  private bitmaps = new Map<string, HTMLCanvasElement>();
  private dark: boolean;
  private readonly density = 2;

  constructor(dark: boolean) {
    this.dark = dark;
  }

  setDark(dark: boolean): void {
    if (this.dark !== dark) {
      this.dark = dark;
      this.bitmaps.clear();
    }
  }

  private getBitmap(
    key: string,
    w: number,
    h: number,
    paint: (ctx: CanvasRenderingContext2D) => void
  ): HTMLCanvasElement {
    const cached = this.bitmaps.get(key);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * this.density);
    canvas.height = Math.ceil(h * this.density);
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(this.density, this.density);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      paint(ctx);
    }
    this.bitmaps.set(key, canvas);
    return canvas;
  }

  private getCrateBitmap(kind: SupplyCrate['kind']): HTMLCanvasElement {
    const size = 40;
    return this.getBitmap(`crate:${kind}`, size, size, (ctx) => {
      ctx.translate(size * 0.5, size * 0.5);

      if (this.dark) {
        ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
        ctx.lineWidth = 4.5;
        drawRoundedRectPath(ctx, -14, -14, 28, 28, 5);
        ctx.stroke();
      }

      // Warm wooden crate body with plank shading
      const woodGrad = ctx.createLinearGradient(-14, -14, 14, 14);
      woodGrad.addColorStop(0, '#E3A857');
      woodGrad.addColorStop(0.55, '#C48335');
      woodGrad.addColorStop(1, '#945B1E');
      ctx.fillStyle = woodGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      drawRoundedRectPath(ctx, -14, -14, 28, 28, 5);
      ctx.fill();
      ctx.stroke();

      // Horizontal wood plank grooves
      ctx.strokeStyle = 'rgba(72, 40, 12, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-12.5, -5);
      ctx.lineTo(12.5, -5);
      ctx.moveTo(-12.5, 5);
      ctx.lineTo(12.5, 5);
      ctx.stroke();

      // Stamped diagonal crate reinforcement brace
      ctx.strokeStyle = '#8C5219';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-11, -11);
      ctx.lineTo(11, 11);
      ctx.stroke();

      // Riveted iron corner brackets
      ctx.fillStyle = '#4B523E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ] as const) {
        ctx.beginPath();
        ctx.roundRect(sx < 0 ? -14.2 : 7.2, sy < 0 ? -14.2 : 7.2, 7, 7, 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D6DABC';
        ctx.beginPath();
        ctx.arc(sx * 10.7, sy * 10.7, 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4B523E';
      }

      // Central enameled painted badge medallion
      const badgeFill =
        kind === 'heal' ? '#2EAE5D' : kind === 'charge' ? '#2095B8' : '#E0871B';
      ctx.fillStyle = badgeFill;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Emblem glyph inside medallion
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.35;
      if (kind === 'heal') {
        ctx.beginPath();
        ctx.moveTo(0, 5.4);
        ctx.bezierCurveTo(-6.4, 1, -6.4, -5, -3, -5);
        ctx.bezierCurveTo(-1, -5, 0, -3.2, 0, -2.4);
        ctx.bezierCurveTo(0, -3.2, 1, -5, 3, -5);
        ctx.bezierCurveTo(6.4, -5, 6.4, 1, 0, 5.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (kind === 'charge') {
        ctx.fillStyle = '#FFE46B';
        ctx.beginPath();
        ctx.moveTo(1.5, -6.2);
        ctx.lineTo(-4.4, 0.4);
        ctx.lineTo(0, 0.4);
        ctx.lineTo(-1.5, 6.2);
        ctx.lineTo(4.4, -0.4);
        ctx.lineTo(0, -0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFE46B';
        drawStarPolygon(ctx, 0, 0.3, 6.2, 2.8, 5);
        ctx.fill();
        ctx.stroke();
      }
    });
  }

  private getCanopyBitmap(kind: SupplyCrate['kind'] | 'eject'): HTMLCanvasElement {
    const w = 52;
    const h = 32;
    return this.getBitmap(`canopy:${kind}`, w, h, (ctx) => {
      ctx.translate(w * 0.5, h - 6);
      const stripeA =
        kind === 'heal'
          ? '#38B862'
          : kind === 'charge'
            ? '#33A8CF'
            : kind === 'eject'
              ? '#E06824'
              : '#E59424';
      const stripeB = '#FFF8E4';
      const r = 21;

      // Full scalloped parachute silhouette
      const traceCanopy = () => {
        ctx.beginPath();
        ctx.arc(0, 0, r, Math.PI, 0);
        // 4 scalloped lower cloth arcs
        const segW = (r * 2) / 4;
        for (let i = 0; i < 4; i++) {
          const x1 = r - i * segW;
          const x2 = r - (i + 1) * segW;
          const xm = (x1 + x2) * 0.5;
          ctx.quadraticCurveTo(xm, -4.5, x2, 0);
        }
        ctx.closePath();
      };

      if (this.dark) {
        traceCanopy();
        ctx.strokeStyle = 'rgba(255, 248, 224, 0.48)';
        ctx.lineWidth = 4.4;
        ctx.stroke();
      }

      traceCanopy();
      ctx.fillStyle = stripeB;
      ctx.fill();

      // Alternating cloth gore panels clipped inside canopy
      ctx.save();
      traceCanopy();
      ctx.clip();
      ctx.fillStyle = stripeA;
      ctx.beginPath();
      ctx.moveTo(0, -r - 2);
      ctx.quadraticCurveTo(-18, -12, -r, 2);
      ctx.lineTo(-r * 0.5, 2);
      ctx.quadraticCurveTo(-8, -11, 0, -r - 2);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, -r - 2);
      ctx.quadraticCurveTo(8, -11, r * 0.5, 2);
      ctx.lineTo(r, 2);
      ctx.quadraticCurveTo(18, -12, 0, -r - 2);
      ctx.closePath();
      ctx.fill();

      // Soft highlight arc near top of dome
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, Math.PI * 1.15, Math.PI * 1.48);
      ctx.stroke();
      ctx.restore();

      // Gore seam ribs & outer ink outline
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      for (const gx of [-r * 0.5, 0, r * 0.5]) {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(gx * 0.7, -11, gx, -1);
        ctx.stroke();
      }

      traceCanopy();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    });
  }

  private getOrdnanceBitmap(spriteKey: string): HTMLCanvasElement {
    const size = 40;
    return this.getBitmap(`ord:${spriteKey}`, size, size, (ctx) => {
      ctx.translate(size * 0.5, size * 0.5);

      const rimStroke = (drawPath: () => void) => {
        if (!this.dark) return;
        drawPath();
        ctx.strokeStyle = 'rgba(255, 248, 224, 0.55)';
        ctx.lineWidth = 4.6;
        ctx.stroke();
      };

      if (spriteKey === 'shell' || spriteKey === 'triple') {
        const isTriple = spriteKey === 'triple';
        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(-10, -4.5);
          ctx.lineTo(3, -5);
          ctx.quadraticCurveTo(12, -4, 13.5, 0);
          ctx.quadraticCurveTo(12, 4, 3, 5);
          ctx.lineTo(-10, 4.5);
          ctx.closePath();
        };
        // Tail stabilizer fins
        ctx.fillStyle = isTriple ? '#FFE066' : '#525842';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-7, -4);
        ctx.lineTo(-13.5, -7.8);
        ctx.lineTo(-11, -2);
        ctx.lineTo(-11, 2);
        ctx.lineTo(-13.5, 7.8);
        ctx.lineTo(-7, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        rimStroke(trace);
        trace();
        ctx.fillStyle = isTriple ? '#F58C2B' : '#4E543E';
        ctx.fill();

        ctx.save();
        trace();
        ctx.clip();
        // Painted nose cone
        ctx.fillStyle = isTriple ? '#FFE46B' : '#E0542B';
        ctx.fillRect(3.5, -7, 12, 14);
        // Brass driving band
        ctx.fillStyle = '#FFD54F';
        ctx.fillRect(-3.5, -7, 3.8, 14);
        // Gloss highlight
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.fillRect(-8, -3.5, 17, 1.8);
        ctx.restore();

        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'bouncer' || spriteKey === 'super_bouncer') {
        const isSuper = spriteKey === 'super_bouncer';
        const r = isSuper ? 10.5 : 8.5;
        const trace = () => {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = isSuper ? '#38DB8C' : '#58D669';
        ctx.fill();

        ctx.save();
        trace();
        ctx.clip();
        // Curved rubber panel stripes
        ctx.strokeStyle = isSuper ? '#D4FFE8' : '#FFF8D6';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(-r * 0.72, 0, r * 0.85, -1, 1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 0.72, 0, r * 0.85, Math.PI - 1, Math.PI + 1);
        ctx.stroke();
        if (isSuper) {
          ctx.fillStyle = '#FFE46B';
          drawStarPolygon(ctx, 0, 0, 5.2, 2.3, 5);
          ctx.fill();
        }
        ctx.restore();

        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(-r * 0.32, -r * 0.34, r * 0.32, r * 0.18, -0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (spriteKey === 'cluster' || spriteKey === 'cluster_child') {
        const isChild = spriteKey === 'cluster_child';
        const r = isChild ? 6.5 : 9.5;
        const trace = () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 1.25, r * 0.92, 0, 0, Math.PI * 2);
        };
        // Little fins
        ctx.fillStyle = '#FFE066';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, -r * 0.5);
        ctx.lineTo(-r * 1.45, -r * 0.9);
        ctx.lineTo(-r * 1.2, 0);
        ctx.lineTo(-r * 1.45, r * 0.9);
        ctx.lineTo(-r * 0.7, r * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        rimStroke(trace);
        trace();
        ctx.fillStyle = '#E84868';
        ctx.fill();

        ctx.save();
        trace();
        ctx.clip();
        ctx.fillStyle = '#FFF5D6';
        ctx.fillRect(-2.5, -r, 5, r * 2);
        ctx.fillStyle = '#FFD54F';
        ctx.fillRect(r * 0.45, -r, 3, r * 2);
        ctx.restore();

        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'roller') {
        // Spiked steel cog-wheel bomb
        const trace = () => {
          ctx.beginPath();
          ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
        };
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.8;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
          ctx.lineTo(Math.cos(a) * 12.2, Math.sin(a) * 12.2);
          ctx.stroke();
        }
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#6FA8A6';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();

        ctx.fillStyle = '#E8FAF8';
        ctx.beginPath();
        ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#E07B1F';
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (spriteKey === 'frost' || spriteKey === 'icicle') {
        // Faceted ice crystal bolt / spear
        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.lineTo(-4, -5.8);
          ctx.lineTo(13.5, 0);
          ctx.lineTo(-4, 5.8);
          ctx.closePath();
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#7EEAFF';
        ctx.fill();
        ctx.fillStyle = '#E3FBFF';
        ctx.beginPath();
        ctx.moveTo(-4, -5.8);
        ctx.lineTo(13.5, 0);
        ctx.lineTo(-4, 0);
        ctx.closePath();
        ctx.fill();
        trace();
        ctx.strokeStyle = '#183C59';
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'rocket' || spriteKey === 'sky_rocket') {
        const isGold = spriteKey === 'sky_rocket';
        // Swept tail fins
        ctx.fillStyle = isGold ? '#E04B2B' : '#FFE066';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-6, -4);
        ctx.lineTo(-14, -8.5);
        ctx.lineTo(-11, -3);
        ctx.lineTo(-11, 3);
        ctx.lineTo(-14, 8.5);
        ctx.lineTo(-6, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const trace = () => {
          ctx.beginPath();
          ctx.moveTo(-10, -4.5);
          ctx.lineTo(5, -4.8);
          ctx.quadraticCurveTo(12, -3.5, 14.5, 0);
          ctx.quadraticCurveTo(12, 3.5, 5, 4.8);
          ctx.lineTo(-10, 4.5);
          ctx.closePath();
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = isGold ? '#FFD54F' : '#FFF7E0';
        ctx.fill();
        ctx.save();
        trace();
        ctx.clip();
        ctx.fillStyle = '#E0482B';
        ctx.fillRect(5, -6, 11, 12);
        ctx.fillRect(-6, -6, 3.2, 12);
        ctx.restore();
        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'flare') {
        // Target flare beacon canister
        const trace = () => {
          drawRoundedRectPath(ctx, -9, -5.5, 18, 11, 3.5);
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#FFE066';
        ctx.fill();
        ctx.fillStyle = '#E04B2B';
        ctx.fillRect(-3, -5.5, 6, 11);
        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'napalm') {
        // Glass fire-flask with glowing orange magma & cork
        const trace = () => {
          ctx.beginPath();
          ctx.arc(-1, 0, 8.2, 0, Math.PI * 2);
        };
        // Bottle neck & cork
        ctx.fillStyle = '#B8783A';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.9;
        drawRoundedRectPath(ctx, 5, -3.5, 7, 7, 2);
        ctx.fill();
        ctx.stroke();

        rimStroke(trace);
        trace();
        ctx.fillStyle = '#FF6A24';
        ctx.fill();
        ctx.fillStyle = '#FFE46B';
        ctx.beginPath();
        ctx.arc(-1, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        trace();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.1;
        ctx.stroke();
      } else if (spriteKey === 'mines') {
        // Spiked purple-iron toy naval mine
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
          ctx.stroke();
        }
        const trace = () => {
          ctx.beginPath();
          ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#6E4B9E';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FF5E78';
        ctx.beginPath();
        ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (spriteKey === 'shock') {
        // Electric brass-and-cobalt capacitor orb
        const trace = () => {
          ctx.beginPath();
          ctx.arc(0, 0, 9.2, 0, Math.PI * 2);
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#2B5B7A';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = '#FFE84A';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(1.5, -6.5);
        ctx.lineTo(-4.5, 0.5);
        ctx.lineTo(0, 0.5);
        ctx.lineTo(-1.5, 6.5);
        ctx.lineTo(4.5, -0.5);
        ctx.lineTo(0, -0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Mega Nova: colossal royal-violet & gold star-crested comet bomb
        const trace = () => {
          drawStarPolygon(ctx, 0, 0, 14, 7.8, 8);
        };
        rimStroke(trace);
        trace();
        ctx.fillStyle = '#D956C7';
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = '#FFE46B';
        ctx.beginPath();
        ctx.arc(0, 0, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-2, -2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  private resolveOrdnanceKey(p: ProjectileEntity): { key: string; spin: boolean } {
    switch (p.weaponId) {
      case 'triple':
        return { key: 'triple', spin: false };
      case 'bouncer':
        return { key: 'bouncer', spin: true };
      case 'super_bouncer':
        return { key: 'super_bouncer', spin: true };
      case 'cluster':
        return { key: p.isChild ? 'cluster_child' : 'cluster', spin: false };
      case 'roller':
        return { key: 'roller', spin: true };
      case 'frost_nova':
        return { key: 'frost', spin: false };
      case 'icicle_rain':
        return { key: p.isChild ? 'icicle' : 'flare', spin: false };
      case 'sky_strike':
        return { key: p.isChild ? 'sky_rocket' : 'flare', spin: false };
      case 'rocket_barrage':
        return { key: 'rocket', spin: false };
      case 'lava_napalm':
        return { key: 'napalm', spin: true };
      case 'hopping_mines':
        return { key: 'mines', spin: true };
      case 'shock_pulse':
        return { key: 'shock', spin: true };
      case 'mega_nova':
        return { key: 'mega', spin: true };
      default:
        return { key: 'shell', spin: false };
    }
  }

  /** Illustrated weapon projectiles rotated along their flight vector + curling smoke/spark trails. */
  drawProjectiles(ctx: CanvasRenderingContext2D, state: TankBattleState, decorTime: number): void {
    for (const p of state.projectiles) {
      ctx.save();

      // 1. Curling smoke puff / crystal / spark trail along trajectory
      if (p.trail.length > 1) {
        const isFrost = p.kind === 'frost' || p.weaponId === 'icicle_rain';
        const isShock = p.kind === 'shock';
        const isFiery =
          p.kind === 'barrage' ||
          p.kind === 'napalm' ||
          p.kind === 'mega' ||
          p.weaponId === 'sky_strike';

        ctx.lineCap = 'round';
        ctx.strokeStyle = p.trailColor;
        for (let i = 1; i < p.trail.length; i++) {
          const frac = i / p.trail.length;
          ctx.globalAlpha = frac * 0.7;
          ctx.lineWidth = Math.max(1.5, p.radius * 0.9 * frac);
          ctx.beginPath();
          ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.stroke();
        }

        for (let i = p.trail.length - 2; i >= 0; i -= 2) {
          const pt = p.trail[i];
          const frac = (i + 1) / p.trail.length;
          const curl = Math.sin(i * 1.9 + p.age * 5) * (1 - frac) * 5;
          const x = pt.x + curl * 0.5;
          const y = pt.y + curl;
          const puffR = (p.radius * 0.62 + 1.6) * (0.55 + (1 - frac) * 0.75);
          ctx.globalAlpha = Math.min(1, frac * 1.5);
          if (isFrost) {
            drawStarPolygon(ctx, x, y, puffR * 1.15, puffR * 0.45, 4, frac * 3);
            ctx.fillStyle = '#E6FCFF';
            ctx.strokeStyle = '#3F86AD';
            ctx.lineWidth = 1.1;
            ctx.fill();
            ctx.stroke();
          } else if (isShock) {
            ctx.beginPath();
            ctx.moveTo(x - puffR, y + puffR * 0.4);
            ctx.lineTo(x - puffR * 0.2, y - puffR * 0.7);
            ctx.lineTo(x + puffR * 0.2, y + puffR * 0.5);
            ctx.lineTo(x + puffR, y - puffR * 0.5);
            ctx.strokeStyle = INK;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.strokeStyle = '#FFE94A';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else {
            tracePuff(ctx, x, y, puffR, i);
            ctx.fillStyle = isFiery && frac > 0.6 ? '#FFB04A' : '#F4F0E0';
            ctx.strokeStyle = isFiery && frac > 0.6 ? '#8A3A12' : '#77715F';
            ctx.lineWidth = 1.2;
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // 2. Crisp cached toy ordnance bitmap oriented along velocity (or spinning)
      ctx.globalAlpha = 1;
      const { key, spin } = this.resolveOrdnanceKey(p);
      const bmp = this.getOrdnanceBitmap(key);
      const scale = Math.max(0.76, (p.radius / 7.2) * (key === 'mega' ? 1.15 : 1.0));
      const angle = spin
        ? p.age * (p.vx >= 0 ? 11 : -11)
        : Math.atan2(p.vy, p.vx);

      ctx.translate(p.x, p.y);

      // Mid-air split beacon ring on Cluster Bomb before splitting
      if (p.canTapMidAir && !p.hasSplit) {
        const pulse = 1 + Math.sin(decorTime * 16) * 0.16;
        ctx.strokeStyle = '#FFE066';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, 15 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.rotate(angle);

      // Flickering rocket tail flame for rockets
      if (key === 'rocket' || key === 'sky_rocket') {
        const flick = 1 + Math.sin(decorTime * 42 + p.age * 30) * 0.28;
        ctx.fillStyle = '#FF7B29';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10 * scale, -3.4 * scale);
        ctx.lineTo(-19 * scale * flick, 0);
        ctx.lineTo(-10 * scale, 3.4 * scale);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFF2A6';
        ctx.beginPath();
        ctx.moveTo(-10 * scale, -1.8 * scale);
        ctx.lineTo(-14.5 * scale * flick, 0);
        ctx.lineTo(-10 * scale, 1.8 * scale);
        ctx.closePath();
        ctx.fill();
      }

      const drawSize = 40 * scale;
      ctx.drawImage(bmp, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();
    }
  }

  /** Hand-crafted wooden/tin supply crates hanging from scalloped cloth parachutes. */
  drawCrates(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    terrain: DestructibleTerrain,
    reducedMotion: boolean
  ): void {
    for (const c of state.crates) {
      ctx.save();
      ctx.translate(c.x, c.y);
      if (c.landed) {
        // The engine keeps a landed crate 10 above the ground; its box is 14 tall from the middle
        ctx.rotate(terrain.sampleSlopeAngle(c.x) * 0.9);
        ctx.fillStyle = 'rgba(24, 27, 18, 0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 11, 17, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.translate(0, -4 - (reducedMotion ? 0 : (1 + Math.sin(c.bobPhase)) * 1.4));
      } else if (!reducedMotion) {
        ctx.rotate(Math.sin(c.bobPhase * 1.4) * 0.1);
      }

      if (!c.landed) {
        // Braided parachute rigging cords to crate corners
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-11, -12);
        ctx.lineTo(-18, -32);
        ctx.moveTo(-4, -12);
        ctx.lineTo(-7, -32);
        ctx.moveTo(4, -12);
        ctx.lineTo(7, -32);
        ctx.moveTo(11, -12);
        ctx.lineTo(18, -32);
        ctx.stroke();
        ctx.strokeStyle = '#F7EED2';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        const canopy = this.getCanopyBitmap(c.kind);
        ctx.drawImage(canopy, -26, -58, 52, 32);
      }

      const crateBmp = this.getCrateBitmap(c.kind);
      ctx.drawImage(crateBmp, -20, -20, 40, 40);
      ctx.restore();
    }
  }

  /** Landed spiky iron-purple hopping mines with blinking ruby warning beacon. */
  drawMines(ctx: CanvasRenderingContext2D, state: TankBattleState, decorTime: number): void {
    for (const m of state.mines) {
      ctx.save();
      ctx.translate(m.x, m.y);
      if (!m.armed) ctx.rotate(m.x * 0.05);

      // Spikes radiating cleanly from body
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (m.radius - 1), Math.sin(a) * (m.radius - 1));
        ctx.lineTo(Math.cos(a) * (m.radius + 4.2), Math.sin(a) * (m.radius + 4.2));
        ctx.stroke();
      }

      // Main dark metallic sphere
      ctx.fillStyle = '#6A4C9C';
      ctx.strokeStyle = this.dark ? '#F5F0DE' : INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#A98BD9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, m.radius - 2.8, Math.PI * 1.05, Math.PI * 1.55);
      ctx.stroke();

      // Blinking warning lamp
      const blink = m.armed && (decorTime === 0 || Math.sin(decorTime * 11) > 0);
      ctx.fillStyle = blink ? '#FF4F6D' : '#C985FF';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-1.2, -1.2, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Kids-friendly ejecting toy pilot with scalloped parachute & aviator goggles. */
  drawParachutes(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const p of state.parachutes) {
      const alpha = Math.min(1, p.life / 0.6);
      const sway = Math.sin(p.swayPhase) * 14;
      const tilt = Math.cos(p.swayPhase) * 0.14;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x + sway, p.y);
      ctx.rotate(tilt);

      // Rigging lines
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -18);
      ctx.lineTo(-4, 0);
      ctx.moveTo(14, -18);
      ctx.lineTo(4, 0);
      ctx.stroke();
      ctx.strokeStyle = '#FFF8E4';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Scalloped parachute canopy
      const canopy = this.getCanopyBitmap('eject');
      ctx.drawImage(canopy, -21, -40, 42, 26);

      // Cute tin-toy pilot helmet with aviator goggles
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 4.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Aviator helmet cap
      ctx.fillStyle = '#54682A';
      ctx.beginPath();
      ctx.arc(0, 3.8, 7.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny twin goggles
      ctx.fillStyle = '#9BF2FF';
      ctx.beginPath();
      ctx.arc(-2.6, 3.2, 2.2, 0, Math.PI * 2);
      ctx.arc(2.6, 3.2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * Comic blast in solid layers: ring, one billowing smoke cloud, then a fireball that shrinks away
   * inside it. Shapes grow and shrink rather than turning see-through, so the ink stays clean.
   */
  drawExplosions(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const ex of state.explosions) {
      const t = Math.max(0, Math.min(1, 1 - ex.life / ex.maxLife));
      const grow = 1 - (1 - Math.min(1, t * 2.2)) ** 3;
      const seedAngle = (ex.x * 0.13 + ex.y * 0.07) % (Math.PI * 2);
      const palette = this.explosionPalette(ex);
      const R = ex.radius;
      const mega = ex.kind === 'mega';

      ctx.save();
      ctx.translate(ex.x, ex.y);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // 1. Shockwave ring
      const ringR = R * (0.6 + t * 0.75);
      ctx.globalAlpha = 1 - t;
      if (ex.kind === 'shock') ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3 + (1 - t) * 4;
      ctx.stroke();
      ctx.strokeStyle = ex.ringColor;
      ctx.lineWidth = 1.4 + (1 - t) * 3;
      ctx.stroke();
      ctx.setLineDash([]);

      // 2. Smoke cloud: all lobes inked first, then filled, so it reads as one shape. It breaks up
      // into puffs that shrink one after another; fading them would show every overlap.
      ctx.globalAlpha = 1;
      const thin = Math.max(0, (t - 0.48) / 0.52);
      const lobes = mega ? 11 : 8;
      const puffs = Array.from({ length: lobes }, (_, i) => {
        const a = seedAngle + (i / lobes) * Math.PI * 2;
        const dist = R * (0.28 + grow * 0.42 + t * 0.14) * (i % 2 ? 0.86 : 1.06);
        const left = Math.max(0, 1 - thin * (1 + ((i * 5) % lobes) * 0.09));
        return {
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist * 0.92 - t * R * 0.24,
          r: R * (0.2 + grow * 0.14) * (i % 3 === 0 ? 1.18 : 0.92) * left ** 0.7,
        };
      }).filter((q) => q.r > 1);
      const cloud = (scale: number, rise: number) => {
        ctx.beginPath();
        for (const q of puffs) {
          const y = q.y - q.r * rise;
          ctx.moveTo(q.x + q.r * scale, y);
          ctx.arc(q.x, y, q.r * scale, 0, Math.PI * 2);
        }
      };
      cloud(1, 0);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6 - thin * 1.8;
      ctx.stroke();
      ctx.fillStyle = palette.smokeOuter;
      ctx.fill();
      const core = 1 - thin * 1.8;
      if (core > 0) {
        ctx.beginPath();
        ctx.arc(0, -t * R * 0.2, R * (0.4 + grow * 0.26) * core, 0, Math.PI * 2);
        ctx.fill();
      }
      cloud(0.76, 0.14);
      ctx.fillStyle = palette.smokeInner;
      ctx.fill();

      // 3. Fireball
      const heat = 1 - Math.max(0, (t - 0.12) / 0.56);
      if (heat > 0) {
        ctx.globalAlpha = 1;
        const spikes = mega ? 13 : ex.kind === 'frost' ? 8 : 10;
        const fr = R * 0.92 * (0.45 + grow * 0.55) * heat ** 0.7;
        drawStarPolygon(ctx, 0, 0, fr, fr * 0.62, spikes, seedAngle + t * 0.5);
        ctx.fillStyle = palette.outerBurst;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        drawStarPolygon(ctx, 0, 0, fr * 0.72, fr * 0.46, spikes, seedAngle + 0.3 - t * 0.4);
        ctx.fillStyle = palette.midBurst;
        ctx.fill();
        ctx.fillStyle = '#FFFDF0';
        ctx.beginPath();
        ctx.arc(0, 0, fr * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Flying chips of ground, each a small facetted lump
      ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) / 0.25;
      const chunkCount = mega ? 10 : 7;
      for (let i = 0; i < chunkCount; i++) {
        const a = -Math.PI * (0.06 + (0.88 * (i + 0.5)) / chunkCount) + Math.sin(seedAngle + i * 2.3) * 0.16;
        const dist = R * (0.4 + t * 1.15) * (0.78 + (i % 3) * 0.2);
        const cs = (3.6 + (i % 3) * 1.6) * (1 - t * 0.4);
        ctx.save();
        ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist + t * t * 46);
        ctx.rotate(t * 7 + i);
        ctx.beginPath();
        ctx.moveTo(-cs, cs * 0.4);
        ctx.lineTo(-cs * 0.6, -cs * 0.8);
        ctx.lineTo(cs * 0.5, -cs);
        ctx.lineTo(cs, 0);
        ctx.lineTo(cs * 0.3, cs * 0.9);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? palette.chunkA : palette.chunkB;
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }
  }

  private explosionPalette(ex: ExplosionFx): {
    smokeOuter: string;
    smokeInner: string;
    outerBurst: string;
    midBurst: string;
    chunkA: string;
    chunkB: string;
  } {
    if (ex.kind === 'frost') {
      return {
        smokeOuter: '#BCEEFF',
        smokeInner: '#E6FAFF',
        outerBurst: '#47C6F5',
        midBurst: '#B8F6FF',
        chunkA: '#82DCFF',
        chunkB: '#FFFFFF',
      };
    }
    if (ex.kind === 'shock') {
      return {
        smokeOuter: '#5E6E8A',
        smokeInner: '#9AB8D9',
        outerBurst: '#3CF4FF',
        midBurst: '#FFE94A',
        chunkA: '#FFE94A',
        chunkB: '#6CE8FF',
      };
    }
    if (ex.kind === 'mega') {
      return {
        smokeOuter: '#593A6E',
        smokeInner: '#8F63A8',
        outerBurst: '#E84BBF',
        midBurst: '#FFE066',
        chunkA: '#FF9CEB',
        chunkB: '#FFE066',
      };
    }
    return {
      smokeOuter: '#5E584B',
      smokeInner: '#8C8370',
      outerBurst: '#E85324',
      midBurst: '#FFD447',
      chunkA: '#7D5432',
      chunkB: '#B07B4A',
    };
  }

  /** Crisp comic-book plasma laser with electric crackling filament and impact starburst. */
  drawLasers(ctx: CanvasRenderingContext2D, state: TankBattleState): void {
    for (const l of state.lasers) {
      const alpha = Math.max(0, l.life / l.maxLife);
      const dx = l.x2 - l.x1;
      const dy = l.y2 - l.y1;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Dark outer comic edge
      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 18 * alpha + 4;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      // Cyan outer beam
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 13 * alpha + 2;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      // Hot white inner filament
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5.5 * alpha + 1;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      // Crackling electric zig-zag ribbon along shaft
      const segs = Math.min(28, Math.max(6, Math.floor(len / 28)));
      ctx.strokeStyle = '#FFE94A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      for (let i = 1; i < segs; i++) {
        const u = i / segs;
        const jitter = (i % 2 === 0 ? 1 : -1) * (6 + (i % 3) * 2) * alpha;
        ctx.lineTo(l.x1 + dx * u + nx * jitter, l.y1 + dy * u + ny * jitter);
      }
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();

      // Impact starburst at target end
      drawStarPolygon(ctx, l.x2, l.y2, 22 * alpha, 9 * alpha, 8, alpha * 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = l.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Leaping napalm flames, each rooted on the ground beneath it. */
  drawNapalmZones(
    ctx: CanvasRenderingContext2D,
    state: TankBattleState,
    terrain: DestructibleTerrain,
    decorTime: number
  ): void {
    for (const z of state.napalmZones) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      ctx.beginPath();
      for (let dx = -z.radius * 0.86; dx <= z.radius * 0.87; dx += 6) {
        ctx.lineTo(z.x + dx, terrain.sampleHeight(z.x + dx) + 1);
      }
      ctx.strokeStyle = INK;
      ctx.lineWidth = 9;
      ctx.stroke();
      ctx.strokeStyle = '#E8481F';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = '#FFC24A';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      const flames = 7;
      const flame = (fx: number, base: number, wide: number, tall: number, sway: number) => {
        ctx.beginPath();
        ctx.moveTo(fx - wide, base);
        ctx.bezierCurveTo(fx - wide * 1.5, base - tall * 0.42, fx - wide * 0.2, base - tall * 0.5, fx + sway, base - tall);
        ctx.bezierCurveTo(fx + wide * 0.35 + sway * 0.4, base - tall * 0.62, fx + wide * 1.6, base - tall * 0.4, fx + wide, base);
        ctx.quadraticCurveTo(fx, base + 3, fx - wide, base);
        ctx.closePath();
      };
      for (const pass of [0, 1]) {
        for (let i = pass; i < flames; i += 2) {
          const u = i / (flames - 1) - 0.5;
          const fx = z.x + u * z.radius * 1.46;
          const base = terrain.sampleHeight(fx) + 1.5;
          const flick = decorTime === 0 ? 0.5 : 0.5 + 0.5 * Math.sin(decorTime * 11 + i * 2.4);
          const tall = (pass ? 22 : 31) * (1 - Math.abs(u) * 0.55) + flick * 7;
          const sway = decorTime === 0 ? 3 : Math.sin(decorTime * 7 + i * 2.1) * 5;
          flame(fx, base, 8, tall, sway);
          ctx.fillStyle = pass ? '#FF7A2B' : '#E84E24';
          ctx.fill();
          ctx.strokeStyle = INK;
          ctx.lineWidth = 1.9;
          ctx.stroke();
          flame(fx, base, 4.2, tall * 0.58, sway * 0.5);
          ctx.fillStyle = '#FFE46B';
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  /** Crisp brass/cream dotted sight beads trajectory preview legible on every light & dark sky. */
  drawTrajectoryPreview(
    ctx: CanvasRenderingContext2D,
    engine: TankRoyaleEngine,
    tank: TankEntity,
    aimingNow: boolean,
    worldToScreen: (wx: number, wy: number) => { x: number; y: number }
  ): Array<{ x: number; y: number }> {
    const preview = engine.computeTrajectoryPreview();
    if (preview.points.length === 0) return [];

    const start = engine.getMuzzlePosition(tank);
    const screenPts = [
      worldToScreen(start.x, start.y),
      ...preview.points.map((pt) => worldToScreen(pt.x, pt.y)),
    ];

    ctx.save();
    if (preview.isLaser) {
      const last = preview.points[preview.points.length - 1];
      ctx.strokeStyle = 'rgba(20, 23, 15, 0.8)';
      ctx.lineWidth = aimingNow ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();

      ctx.strokeStyle = '#5CEEFF';
      ctx.lineWidth = aimingNow ? 4.4 : 3.2;
      ctx.setLineDash([12, 7]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target reticle pip at laser hit point
      ctx.fillStyle = '#FFE066';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(last.x, last.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const pts = preview.points;
      const total = pts.length;

      // Crisp dark-inked brass dashed guide rail connecting the beads
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      for (const pt of pts) ctx.lineTo(pt.x, pt.y);

      ctx.strokeStyle = 'rgba(20, 23, 15, 0.74)';
      ctx.lineWidth = aimingNow ? 7.2 : 5.8;
      ctx.setLineDash([8, 10]);
      ctx.stroke();

      ctx.strokeStyle = '#F2B33D';
      ctx.lineWidth = aimingNow ? 3.2 : 2.5;
      ctx.stroke();
      ctx.setLineDash([]);

      // Polished brass & cream sight beads with dark ink outline + specular glint
      for (let i = 0; i < total; i++) {
        const pt = pts[i];
        const frac = 1 - i / total;
        const r = (aimingNow ? 6.2 : 5.2) * (0.54 + frac * 0.52);
        ctx.globalAlpha = (aimingNow ? 1 : 0.94) * (0.52 + frac * 0.48);

        ctx.fillStyle = i % 2 === 0 ? '#E88B1E' : '#FFF7D6';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Catchlight speck on upper-left of each bead
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pt.x - r * 0.3, pt.y - r * 0.3, Math.max(1.1, r * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return screenPts;
  }

  /** Brass compass aiming dial with angle tick marks, riveted knob & angle/power tin plate. */
  drawAimReadoutRing(
    ctx: CanvasRenderingContext2D,
    tank: TankEntity,
    aimingNow: boolean,
    decorTime: number,
    ui: number,
    drawTinPlate: (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      r: number
    ) => void
  ): void {
    const pivotY = tank.y - 16;
    const ringR = 54 + tank.aimPower * 44;
    const handleX = tank.x + Math.cos(tank.aimAngleRad) * ringR;
    const handleY = pivotY + Math.sin(tank.aimAngleRad) * ringR;
    const { deg } = formatElevationDeg(tank.aimAngleRad);
    const pct = Math.round(tank.aimPower * 100);

    ctx.save();
    // Double-stroked compass dial arc so it reads on both bright and dark skies
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.48)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(tank.x, pivotY, ringR, -Math.PI, 0.2);
    ctx.stroke();
    ctx.strokeStyle = aimingNow ? '#FFE48A' : 'rgba(255, 248, 220, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Brass compass degree tick marks along upper arc
    ctx.strokeStyle = 'rgba(20, 23, 15, 0.55)';
    ctx.lineWidth = 2;
    for (let degStep = -180; degStep <= 0; degStep += 30) {
      const a = (degStep * Math.PI) / 180;
      const inner = ringR - 5;
      const outer = ringR + 4;
      ctx.beginPath();
      ctx.moveTo(tank.x + Math.cos(a) * inner, pivotY + Math.sin(a) * inner);
      ctx.lineTo(tank.x + Math.cos(a) * outer, pivotY + Math.sin(a) * outer);
      ctx.stroke();
    }

    // Riveted brass pull-handle knob
    const pulse = aimingNow ? 1.16 : decorTime === 0 ? 1 : 1 + Math.sin(decorTime * 5.2) * 0.06;
    const knobR = 12.2 * pulse * Math.min(ui, 1.35);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR + 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFCF2';
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR + 0.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = aimingNow ? '#C63B24' : '#E07B1F';
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR - 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFE46B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(handleX, handleY, knobR * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Stamped riveted tin plate readout
    const pillText = `${deg}° · ${pct}%`;
    ctx.font = `700 ${13 * ui}px ${FONT_KIDS}`;
    const textW = ctx.measureText(pillText).width;
    const pw = textW + 22 * ui;
    const ph = 26 * ui;
    // Kept off the column above the tank, where the name and turn arrow sit
    const clear = 15 * ui;
    const px =
      Math.cos(tank.aimAngleRad) >= 0
        ? Math.max(handleX - pw * 0.5, tank.x + clear)
        : Math.min(handleX - pw * 0.5, tank.x - clear - pw);
    const py = handleY - 14 * Math.min(ui, 1.35) - ph;
    drawTinPlate(ctx, px, py, pw, ph, 10 * ui);
    ctx.fillStyle = this.dark ? '#F3F0DE' : '#2F3320';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, px + pw * 0.5, py + ph * 0.5 + 0.5);
    ctx.restore();
  }
}
