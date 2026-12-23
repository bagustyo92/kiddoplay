import { darken, lighten, mix, seeded } from './shapes';
import type { StarPopWorldId } from './types';

/** Caps each cached layer's area so high-DPI tablets keep their frame rate. */
const MAX_LAYER_PIXELS = 2_400_000;

interface WorldBackdropPalette {
  sky0: string;
  sky1: string;
  sky2: string;
  sky3: string;
  haze: string;
  starA: string;
  starB: string;
  constellation: string;
}

/** DESIGN.md: the arena stays dark in both app themes. */
const WORLD_PALETTES: Record<StarPopWorldId, WorldBackdropPalette> = {
  cloudy: {
    sky0: '#0E1B3E',
    sky1: '#172E61',
    sky2: '#22447E',
    sky3: '#2E588F',
    haze: 'rgba(255, 206, 134, 0.14)',
    starA: '#FFF3B0',
    starB: '#BCEBFF',
    constellation: 'rgba(198, 228, 255, 0.22)',
  },
  candy: {
    sky0: '#1D0E33',
    sky1: '#31174E',
    sky2: '#4A2166',
    sky3: '#612B74',
    haze: 'rgba(255, 168, 214, 0.16)',
    starA: '#FFF3B0',
    starB: '#FFB3DC',
    constellation: 'rgba(255, 204, 232, 0.2)',
  },
  bubble: {
    sky0: '#081830',
    sky1: '#0D2C4C',
    sky2: '#124464',
    sky3: '#185C76',
    haze: 'rgba(114, 239, 221, 0.15)',
    starA: '#B8FAF0',
    starB: '#FFF3B0',
    constellation: 'rgba(168, 240, 255, 0.2)',
  },
  galaxy: {
    sky0: '#0D1232',
    sky1: '#171F52',
    sky2: '#233075',
    sky3: '#2F408F',
    haze: 'rgba(156, 138, 255, 0.15)',
    starA: '#FFE66D',
    starB: '#C7DCFF',
    constellation: 'rgba(202, 218, 255, 0.24)',
  },
  cosmos: {
    sky0: '#0B0E2C',
    sky1: '#1B164C',
    sky2: '#2E1F6B',
    sky3: '#45287F',
    haze: 'rgba(114, 239, 221, 0.16)',
    starA: '#72EFDD',
    starB: '#FFE66D',
    constellation: 'rgba(168, 245, 238, 0.22)',
  },
};

interface StarDot {
  xFrac: number;
  yFrac: number;
  size: number;
  speed: number;
  phase: number;
  sparkle: boolean;
  tint: 0 | 1 | 2;
}

interface BackdropCache {
  world: StarPopWorldId;
  viewW: number;
  viewH: number;
  tileH: number;
  dpr: number;
  sky: HTMLCanvasElement;
  horizon: HTMLCanvasElement;
  farTile: HTMLCanvasElement;
  midTile: HTMLCanvasElement;
  stars: StarDot[];
}

let activeCache: BackdropCache | null = null;

function makeLayerCanvas(w: number, h: number, wantDpr: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
  const scale = Math.min(wantDpr, Math.sqrt(MAX_LAYER_PIXELS / Math.max(1, w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(canvas.width / w, canvas.height / h);
  }
  return { canvas, ctx };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
): void {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.closePath();
  ctx.fill();
}

function traceScallopedCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  ctx.beginPath();
  ctx.moveTo(cx - hw * 0.72, cy + hh * 0.58);
  ctx.bezierCurveTo(
    cx - hw * 1.06,
    cy + hh * 0.54,
    cx - hw * 1.08,
    cy - hh * 0.08,
    cx - hw * 0.66,
    cy - hh * 0.22
  );
  ctx.bezierCurveTo(
    cx - hw * 0.58,
    cy - hh * 0.72,
    cx - hw * 0.14,
    cy - hh * 0.96,
    cx + hw * 0.08,
    cy - hh * 0.68
  );
  ctx.bezierCurveTo(
    cx + hw * 0.34,
    cy - hh * 0.94,
    cx + hw * 0.74,
    cy - hh * 0.58,
    cx + hw * 0.68,
    cy - hh * 0.16
  );
  ctx.bezierCurveTo(
    cx + hw * 1.08,
    cy - hh * 0.04,
    cx + hw * 1.06,
    cy + hh * 0.56,
    cx + hw * 0.7,
    cy + hh * 0.58
  );
  ctx.quadraticCurveTo(cx, cy + hh * 0.74, cx - hw * 0.72, cy + hh * 0.58);
  ctx.closePath();
}

/** Paints an element again on the far side when it crosses the tile seam. */
function wrapY(
  y: number,
  margin: number,
  tileH: number,
  draw: (yy: number) => void
): void {
  draw(y);
  if (y < margin) draw(y + tileH);
  if (y > tileH - margin) draw(y - tileH);
}

function rgba(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

function softDisc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  hex: string,
  alpha: number
): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(hex, alpha));
  g.addColorStop(0.5, rgba(hex, alpha * 0.45));
  g.addColorStop(1, rgba(hex, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Nebula with no hard edge: overlapping soft discs strung along a sagging line. */
function paintNebula(
  ctx: CanvasRenderingContext2D,
  from: readonly [number, number],
  to: readonly [number, number],
  sag: number,
  thickness: number,
  hex: string,
  alpha: number,
  rng: () => number
): void {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.max(8, Math.round(length / (thickness * 0.5)));
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const x = from[0] + (to[0] - from[0]) * k;
    const y = from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * sag;
    const wobble = (rng() - 0.5) * thickness * 0.5;
    softDisc(ctx, x, y + wobble, thickness * (0.75 + rng() * 0.55), hex, alpha);
  }
}

/** Hanging light curtain: one wavy hem repeated upward while it fades. */
function paintAurora(
  ctx: CanvasRenderingContext2D,
  w: number,
  hemY: number,
  amp: number,
  height: number,
  hex: string,
  alpha: number,
  phase: number
): void {
  const layers = 64;
  const gap = height / layers;
  ctx.save();
  ctx.lineWidth = gap * 8;
  ctx.lineCap = 'butt';
  for (let k = 0; k < layers; k++) {
    const fade = Math.min(1, k / 8) * (1 - k / layers) ** 1.4;
    ctx.strokeStyle = rgba(hex, (alpha / 8) * fade);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const x = (i / 24) * (w + 80) - 40;
      const y = hemY - k * gap + Math.sin(i * 0.52 + phase) * amp + Math.sin(i * 0.23 + phase * 2) * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function paintSkyLayer(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  w: number,
  h: number
): void {
  const pal = WORLD_PALETTES[world];
  const rng = seeded(world.charCodeAt(1) * 53 + 7);
  const unit = Math.min(w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, pal.sky0);
  grad.addColorStop(0.38, pal.sky1);
  grad.addColorStop(0.76, pal.sky2);
  grad.addColorStop(1, pal.sky3);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const glowR = Math.max(w, h) * 0.72;
  const horizonGlow = ctx.createRadialGradient(w * 0.5, h * 1.04, 20, w * 0.5, h * 1.04, glowR);
  horizonGlow.addColorStop(0, pal.haze);
  horizonGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 0, w, h);

  if (world === 'cloudy') {
    paintNebula(ctx, [-40, h * 0.42], [w + 40, h * 0.3], h * 0.08, unit * 0.2, '#6FA8EA', 0.08, rng);
    const mx = w * 0.85;
    const my = h * 0.17;
    const mr = unit * 0.075;
    softDisc(ctx, mx, my, mr * 3, '#FFE896', 0.2);
    ctx.fillStyle = 'rgba(255, 235, 162, 0.36)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, Math.PI * 0.18, Math.PI * 1.62);
    ctx.quadraticCurveTo(
      mx - mr * 0.3,
      my + mr * 0.16,
      mx + Math.cos(Math.PI * 0.18) * mr,
      my + Math.sin(Math.PI * 0.18) * mr
    );
    ctx.closePath();
    ctx.fill();
  } else if (world === 'candy') {
    paintNebula(ctx, [-40, h * 0.12], [w + 40, h * 0.5], -h * 0.06, unit * 0.22, '#FF8FBD', 0.085, rng);
    paintNebula(ctx, [-40, h * 0.74], [w * 0.7, h * 0.58], h * 0.05, unit * 0.16, '#FFD98A', 0.06, rng);
    const vx = w * 0.15;
    const vy = h * 0.2;
    const vr = unit * 0.1;
    softDisc(ctx, vx, vy, vr * 2.2, '#FFA4D6', 0.16);
    ctx.fillStyle = 'rgba(255, 164, 214, 0.17)';
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 232, 244, 0.2)';
    ctx.lineWidth = vr * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 70; i++) {
      const a = i * 0.2;
      const r = (vr * 0.86 * i) / 70;
      ctx.lineTo(vx + Math.cos(a) * r, vy + Math.sin(a) * r);
    }
    ctx.stroke();
  } else if (world === 'bubble') {
    paintAurora(ctx, w, h * 0.4, h * 0.035, h * 0.32, '#5FE3DC', 0.17, 0.4);
    paintAurora(ctx, w, h * 0.66, h * 0.04, h * 0.26, '#8E7DFF', 0.12, 2.6);
  } else if (world === 'galaxy') {
    const from = [w * 0.02, h * 0.98] as const;
    const to = [w * 0.94, -h * 0.02] as const;
    paintNebula(ctx, from, to, h * 0.05, unit * 0.26, '#6C82FF', 0.09, rng);
    paintNebula(ctx, from, to, h * 0.05, unit * 0.1, '#FFD9A0', 0.026, rng);
    for (let i = 0; i < 130; i++) {
      const k = rng();
      const off = (rng() + rng() - 1) * unit * 0.2;
      const x = from[0] + (to[0] - from[0]) * k + off * 0.7;
      const y = from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * h * 0.05 + off;
      ctx.fillStyle = rgba(i % 3 === 0 ? '#FFE9B8' : '#CFDcFF', 0.16 + rng() * 0.22);
      ctx.beginPath();
      ctx.arc(x, y, 0.6 + rng() * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    paintAurora(ctx, w, h * 0.34, h * 0.05, h * 0.3, '#72EFDD', 0.15, 1.2);
    paintAurora(ctx, w, h * 0.6, h * 0.045, h * 0.28, '#D98CFF', 0.13, 3.9);
    const rx = Math.min(w * 0.46, 380);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(148, 246, 238, 0.13)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.46, rx, rx * 0.34, -0.26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232, 168, 255, 0.12)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.46, rx * 0.8, rx * 0.27, 0.24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** One unbroken row of soft bumps (clouds, scoops, dunes), filled down to the layer floor. */
function paintBumpRow(
  ctx: CanvasRenderingContext2D,
  w: number,
  floor: number,
  y: number,
  bumpW: number,
  bumpH: number,
  fill: string,
  rim: string,
  rng: () => number
): void {
  ctx.beginPath();
  let x = -bumpW * (0.3 + rng() * 0.5);
  ctx.moveTo(x, y);
  while (x < w + 10) {
    const bw = bumpW * (0.7 + rng() * 0.6);
    const top = y - bumpH * (0.8 + rng() * 0.6) * 1.33;
    ctx.bezierCurveTo(x - bw * 0.06, top, x + bw * 1.06, top, x + bw, y);
    x += bw;
  }
  ctx.strokeStyle = rim;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.lineTo(x, floor);
  ctx.lineTo(-bumpW, floor);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Static skyline along the bottom edge: a paler far row, then a deeper near row. */
function paintHorizonLayer(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  w: number,
  hh: number
): void {
  const pal = WORLD_PALETTES[world];
  const rng = seeded(world.charCodeAt(2) * 311 + 5);
  const far = lighten(pal.sky3, 0.1);
  const near = mix(pal.sky2, pal.sky0, 0.3);
  const rim = rgba(lighten(pal.sky3, 0.5), 0.3);
  const spread = Math.max(1, w / 520);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (world === 'cloudy') {
    paintBumpRow(ctx, w, hh, hh * 0.62, 120, 34, far, rim, rng);
    paintBumpRow(ctx, w, hh, hh * 0.8, 92, 26, mix(far, near, 0.5), rim, rng);
    paintBumpRow(ctx, w, hh, hh * 0.98, 130, 24, near, rim, rng);
  } else if (world === 'candy') {
    const lolly = (x: number, y: number, r: number) => {
      ctx.strokeStyle = mix(far, '#FFFFFF', 0.12);
      ctx.lineWidth = r * 0.24;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + r * 3);
      ctx.stroke();
      ctx.fillStyle = mix(far, '#FF8FBD', 0.3);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 232, 244, 0.26)';
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const a = i * 0.28;
        const rr = (r * 0.8 * i) / 40;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.stroke();
    };
    for (const [xf, yf, r] of [[0.07, 0.3, 17], [0.2, 0.5, 11], [0.8, 0.44, 13], [0.93, 0.24, 19]]) {
      lolly(w * xf, hh * yf, r);
    }
    paintBumpRow(ctx, w, hh, hh * 0.86, 190, 40, far, rim, rng);
    paintBumpRow(ctx, w, hh, hh * 1.02, 150, 26, near, rim, rng);
  } else if (world === 'bubble') {
    const coral = (x: number, y: number, len: number, a: number, depth: number, color: string) => {
      const ex = x + Math.cos(a) * len;
      const ey = y + Math.sin(a) * len;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3 + depth * 2.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      if (depth === 0) return;
      coral(ex, ey, len * 0.74, a - 0.42 - rng() * 0.2, depth - 1, color);
      coral(ex, ey, len * 0.74, a + 0.42 + rng() * 0.2, depth - 1, color);
    };
    const weed = (x: number, len: number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, hh);
      ctx.bezierCurveTo(x - 16, hh - len * 0.35, x + 18, hh - len * 0.6, x - 4, hh - len);
      ctx.stroke();
    };
    for (const xf of [0.04, 0.12, 0.88, 0.97]) coral(w * xf, hh, hh * 0.24, -Math.PI / 2, 3, far);
    for (const xf of [0.18, 0.225, 0.78, 0.825]) weed(w * xf, hh * (0.45 + rng() * 0.25), far);
    paintBumpRow(ctx, w, hh, hh * 0.98, 170, 24, near, rim, rng);
  } else if (world === 'galaxy') {
    const ox = w * 0.86;
    const oy = hh * 0.62;
    ctx.fillStyle = far;
    ctx.fillRect(ox - 21, oy, 42, hh);
    ctx.beginPath();
    ctx.arc(ox, oy, 25, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = far;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(ox - 6, oy - 14);
    ctx.lineTo(ox - 30, oy - 40);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 224, 140, 0.4)';
    ctx.beginPath();
    ctx.arc(ox, oy + 16, 5, 0, Math.PI * 2);
    ctx.fill();
    paintBumpRow(ctx, w, hh, hh * 0.92, 260, 20, far, rim, rng);
    ctx.fillStyle = rgba(near, 0.55);
    for (let i = 0; i < 6 * spread; i++) {
      const cr = 8 + rng() * 14;
      ctx.beginPath();
      ctx.ellipse(rng() * w, hh * (0.84 + rng() * 0.12), cr, cr * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    paintBumpRow(ctx, w, hh, hh * 1.04, 210, 18, near, rim, rng);
  } else {
    const count = Math.round(7 * spread);
    for (const [row, tall, base] of [[0, 0.8, far], [1, 0.46, near]] as const) {
      for (let i = 0; i <= count; i++) {
        const edgeBias = Math.abs(i / count - 0.5) * 2;
        const x = ((i + (rng() - 0.5) * 0.6 + row * 0.5) / count) * w;
        const half = 20 + rng() * 20;
        const top = hh * (1 - tall * (0.35 + edgeBias * 0.5 + rng() * 0.15));
        const lean = (rng() - 0.5) * 14;
        ctx.fillStyle = lighten(base, 0.1);
        ctx.beginPath();
        ctx.moveTo(x + lean, top);
        ctx.lineTo(x + half * 0.2, hh);
        ctx.lineTo(x - half, hh);
        ctx.lineTo(x - half * 0.8, top + (hh - top) * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = darken(base, 0.16);
        ctx.beginPath();
        ctx.moveTo(x + lean, top);
        ctx.lineTo(x + half * 0.84, top + (hh - top) * 0.28);
        ctx.lineTo(x + half, hh);
        ctx.lineTo(x + half * 0.2, hh);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  ctx.strokeStyle = 'rgba(236, 242, 255, 0.16)';
  ctx.lineWidth = 2.2;
  const m = 16;
  const arm = 20;
  ctx.beginPath();
  ctx.moveTo(m, hh - m - arm);
  ctx.lineTo(m, hh - m);
  ctx.lineTo(m + arm, hh - m);
  ctx.moveTo(w - m - arm, hh - m);
  ctx.lineTo(w - m, hh - m);
  ctx.lineTo(w - m, hh - m - arm);
  ctx.stroke();
}

function paintRingedPlanet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  bodyColor: string,
  bandColor: string,
  ringColor: string,
  tilt: number
): void {
  ctx.save();
  ctx.translate(x, y);

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(3, r * 0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.72, r * 0.44, tilt, Math.PI, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = bandColor;
  ctx.lineWidth = r * 0.24;
  ctx.beginPath();
  ctx.moveTo(-r * 1.2, -r * 0.2);
  ctx.quadraticCurveTo(0, r * 0.12, r * 1.2, -r * 0.28);
  ctx.moveTo(-r * 1.2, r * 0.34);
  ctx.quadraticCurveTo(0, r * 0.62, r * 1.2, r * 0.22);
  ctx.stroke();

  ctx.fillStyle = 'rgba(10, 12, 34, 0.26)';
  ctx.beginPath();
  ctx.arc(r * 0.34, r * 0.28, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, Math.PI * 1.08, Math.PI * 1.52);
  ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = ringColor;
  ctx.lineWidth = Math.max(3, r * 0.18);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.72, r * 0.44, tilt, 0, Math.PI);
  ctx.stroke();

  ctx.restore();
}

function paintFacetedCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle: number,
  mainFill: string,
  hiFill: string,
  edge: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = mainFill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, -ry * 0.15);
  ctx.lineTo(rx * 0.65, ry * 0.62);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx * 0.65, ry * 0.62);
  ctx.lineTo(-rx, -ry * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = hiFill;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx * 0.28, -ry * 0.12);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx * 0.48, -ry * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Join-the-dots picture for each world: kite, ice cream, fish, big dipper, crown. */
const CONSTELLATIONS: Record<StarPopWorldId, ReadonlyArray<readonly [number, number]>> = {
  cloudy: [[0, 30], [-22, 0], [0, -32], [22, 0], [0, 30], [12, 46], [-2, 60]],
  candy: [[18, -6], [0, 40], [-18, -6], [18, -6], [14, -28], [0, -38], [-14, -28], [-18, -6]],
  bubble: [[20, 0], [-6, -20], [-34, 0], [-6, 20], [20, 0], [40, -15], [40, 15], [20, 0]],
  galaxy: [[-48, -18], [-26, -16], [-6, -4], [8, 14], [38, 16], [42, -8], [12, -10], [8, 14]],
  cosmos: [[-32, 18], [-36, -16], [-15, 0], [0, -26], [15, 0], [36, -16], [32, 18], [-32, 18]],
};

function paintFarTile(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  w: number,
  tileH: number
): void {
  const rng = seeded(world.charCodeAt(0) * 199 + world.charCodeAt(2) * 37);
  const pal = WORLD_PALETTES[world];
  const dots = CONSTELLATIONS[world];

  for (const [xf, yf, size, turn] of [[0.3, 0.3, 1, -0.2], [0.66, 0.8, 1.2, 0.18]]) {
    wrapY(yf * tileH, 80, tileH, (yy) => {
      ctx.save();
      ctx.translate(xf * w, yy);
      ctx.rotate(turn);
      ctx.scale(size, size);
      ctx.strokeStyle = pal.constellation;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      for (const [px, py] of dots) ctx.lineTo(px, py);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.starA;
      ctx.globalAlpha = 0.5;
      for (const [px, py] of new Set(dots)) drawFourPointStar(ctx, px, py, 4.2);
      ctx.restore();
    });
  }

  if (world === 'cloudy') {
    const clouds: Array<[number, number, number, number]> = [
      [0.14, 0.16, 138, 62],
      [0.84, 0.36, 152, 68],
      [0.2, 0.62, 126, 56],
      [0.8, 0.84, 144, 64],
    ];
    for (const [xf, yf, cw, ch] of clouds) {
      const cx = xf * w;
      const cy = yf * tileH;
      wrapY(cy, ch, tileH, (yy) => {
        ctx.fillStyle = 'rgba(138, 198, 255, 0.14)';
        ctx.strokeStyle = 'rgba(196, 230, 255, 0.18)';
        ctx.lineWidth = 2.2;
        traceScallopedCloud(ctx, cx, yy, cw, ch);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(226, 244, 255, 0.11)';
        traceScallopedCloud(ctx, cx - 3, yy - 5, cw * 0.78, ch * 0.64);
        ctx.fill();
      });
    }
    wrapY(tileH * 0.48, 42, tileH, (yy) => {
      paintRingedPlanet(
        ctx,
        w * 0.14,
        yy,
        22,
        'rgba(128, 186, 248, 0.32)',
        'rgba(218, 240, 255, 0.24)',
        'rgba(255, 224, 132, 0.26)',
        -0.25
      );
    });
  } else if (world === 'candy') {
    const planets: Array<[number, number, number, string, string, string, number]> = [
      [0.16, 0.22, 34, 'rgba(255, 138, 186, 0.28)', 'rgba(255, 240, 180, 0.26)', 'rgba(255, 212, 120, 0.3)', -0.26],
      [0.84, 0.56, 40, 'rgba(182, 124, 255, 0.26)', 'rgba(255, 196, 228, 0.24)', 'rgba(130, 232, 232, 0.28)', 0.22],
      [0.24, 0.86, 26, 'rgba(255, 192, 122, 0.26)', 'rgba(255, 244, 212, 0.24)', 'rgba(255, 152, 202, 0.28)', -0.18],
    ];
    for (const [xf, yf, r, body, band, ring, tilt] of planets) {
      wrapY(yf * tileH, r * 2, tileH, (yy) => {
        paintRingedPlanet(ctx, xf * w, yy, r, body, band, ring, tilt);
      });
    }
    for (let i = 0; i < 4; i++) {
      const cx = (i % 2 === 0 ? 0.8 : 0.18) * w + (rng() - 0.5) * 40;
      const cy = (i * 0.25 + 0.1) * tileH;
      wrapY(cy, 55, tileH, (yy) => {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 174, 216, 0.12)' : 'rgba(255, 226, 176, 0.1)';
        traceScallopedCloud(ctx, cx, yy, 118, 52);
        ctx.fill();
      });
    }
  } else if (world === 'bubble') {
    const orbs: Array<[number, number, number]> = [
      [0.14, 0.2, 42],
      [0.85, 0.32, 52],
      [0.22, 0.58, 36],
      [0.78, 0.78, 46],
      [0.48, 0.92, 30],
    ];
    for (const [xf, yf, r] of orbs) {
      const bx = xf * w;
      const by = yf * tileH;
      wrapY(by, r + 12, tileH, (yy) => {
        const g = ctx.createRadialGradient(bx - r * 0.3, yy - r * 0.3, r * 0.1, bx, yy, r);
        g.addColorStop(0, 'rgba(196, 252, 255, 0.18)');
        g.addColorStop(0.7, 'rgba(84, 216, 228, 0.1)');
        g.addColorStop(1, 'rgba(42, 132, 168, 0.18)');
        ctx.fillStyle = g;
        ctx.strokeStyle = 'rgba(170, 245, 255, 0.26)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx, yy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(bx, yy, r * 0.74, Math.PI * 1.12, Math.PI * 1.52);
        ctx.stroke();
      });
    }
  } else if (world === 'galaxy') {
    wrapY(tileH * 0.28, 76, tileH, (yy) => {
      paintRingedPlanet(
        ctx,
        w * 0.82,
        yy,
        44,
        'rgba(92, 138, 255, 0.32)',
        'rgba(186, 212, 255, 0.24)',
        'rgba(255, 210, 96, 0.34)',
        -0.28
      );
      ctx.fillStyle = 'rgba(255, 226, 128, 0.36)';
      ctx.beginPath();
      ctx.arc(w * 0.82 - 64, yy - 38, 10, 0, Math.PI * 2);
      ctx.fill();
    });
    wrapY(tileH * 0.72, 64, tileH, (yy) => {
      paintRingedPlanet(
        ctx,
        w * 0.16,
        yy,
        30,
        'rgba(176, 122, 255, 0.28)',
        'rgba(232, 206, 255, 0.22)',
        'rgba(114, 239, 221, 0.28)',
        0.24
      );
    });
  } else {
    // Violet only: teal crystals would read as prism drones
    const crystals: Array<[number, number, number, number, number, boolean]> = [
      [0.12, 0.18, 24, 48, -0.22, true],
      [0.88, 0.38, 28, 56, 0.24, false],
      [0.15, 0.68, 22, 42, 0.16, false],
      [0.85, 0.86, 26, 50, -0.2, true],
    ];
    for (const [xf, yf, rx, ry, ang, cool] of crystals) {
      wrapY(yf * tileH, ry + 12, tileH, (yy) => {
        paintFacetedCrystal(
          ctx,
          xf * w,
          yy,
          rx,
          ry,
          ang,
          cool ? 'rgba(128, 138, 255, 0.15)' : 'rgba(196, 130, 255, 0.15)',
          cool ? 'rgba(206, 214, 255, 0.14)' : 'rgba(244, 206, 255, 0.14)',
          cool ? 'rgba(164, 176, 255, 0.24)' : 'rgba(224, 178, 255, 0.24)'
        );
      });
    }
  }
}

function paintMidTile(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  w: number,
  tileH: number
): void {
  const rng = seeded(world.charCodeAt(1) * 911 + 42);

  if (world === 'cloudy') {
    for (let i = 0; i < 6; i++) {
      const cx = (0.08 + rng() * 0.84) * w;
      const cy = ((i + rng() * 0.6) / 6) * tileH;
      const cw = 64 + rng() * 44;
      const ch = cw * 0.44;
      wrapY(cy, ch, tileH, (yy) => {
        ctx.fillStyle = 'rgba(210, 238, 255, 0.11)';
        traceScallopedCloud(ctx, cx, yy, cw, ch);
        ctx.fill();
      });
    }
  } else if (world === 'candy') {
    const colors = ['rgba(255, 240, 168, 0.32)', 'rgba(255, 168, 212, 0.32)', 'rgba(136, 232, 244, 0.3)'];
    for (let i = 0; i < 18; i++) {
      const sx = (0.05 + rng() * 0.9) * w;
      const sy = rng() * tileH;
      const ang = rng() * Math.PI;
      wrapY(sy, 16, tileH, (yy) => {
        ctx.save();
        ctx.translate(sx, yy);
        ctx.rotate(ang);
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.roundRect(-6.5, -2.4, 13, 4.8, 2.4);
        ctx.fill();
        ctx.restore();
      });
    }
  } else if (world === 'bubble') {
    for (let i = 0; i < 16; i++) {
      const bx = (0.06 + rng() * 0.88) * w;
      const by = rng() * tileH;
      const r = 7 + rng() * 11;
      wrapY(by, r + 6, tileH, (yy) => {
        ctx.fillStyle = 'rgba(124, 242, 236, 0.08)';
        ctx.strokeStyle = 'rgba(182, 248, 255, 0.25)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(bx, yy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.beginPath();
        ctx.arc(bx - r * 0.35, yy - r * 0.35, Math.max(1.4, r * 0.2), 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (world === 'galaxy') {
    for (let i = 0; i < 14; i++) {
      const sx = (0.06 + rng() * 0.88) * w;
      const sy = rng() * tileH;
      const size = 3.5 + rng() * 3;
      wrapY(sy, 26, tileH, (yy) => {
        if (i % 4 === 0) {
          const g = ctx.createLinearGradient(sx, yy, sx + 18, yy - 24);
          g.addColorStop(0, 'rgba(255, 234, 148, 0.34)');
          g.addColorStop(1, 'rgba(255, 234, 148, 0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, yy);
          ctx.lineTo(sx + 18, yy - 24);
          ctx.stroke();
        }
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 232, 130, 0.34)' : 'rgba(188, 214, 255, 0.32)';
        drawFourPointStar(ctx, sx, yy, size);
      });
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const sx = (0.06 + rng() * 0.88) * w;
      const sy = rng() * tileH;
      const r = 6 + rng() * 7;
      const turn = rng() * Math.PI;
      wrapY(sy, r + 6, tileH, (yy) => {
        paintFacetedCrystal(
          ctx,
          sx,
          yy,
          r * 0.62,
          r,
          turn,
          i % 2 === 0 ? 'rgba(150, 160, 255, 0.18)' : 'rgba(244, 185, 255, 0.18)',
          'rgba(255,255,255,0.2)',
          'rgba(218, 224, 255, 0.22)'
        );
      });
    }
  }
}

function buildStars(world: StarPopWorldId): StarDot[] {
  const rng = seeded(world.charCodeAt(0) * 733 + 19);
  const stars: StarDot[] = [];
  for (let i = 0; i < 36; i++) {
    stars.push({
      xFrac: rng(),
      yFrac: rng(),
      size: i % 6 === 0 ? 4.4 : 1.4 + rng() * 1.5,
      speed: 0.22 + (i % 3) * 0.16,
      phase: rng() * Math.PI * 2,
      sparkle: i % 6 === 0,
      tint: (i % 3) as 0 | 1 | 2,
    });
  }
  return stars;
}

/** Skyline height as a share of the view. */
const HORIZON = 0.2;

function getOrBuildBackdrop(
  world: StarPopWorldId,
  viewW: number,
  viewH: number,
  dpr: number
): BackdropCache {
  const w = Math.max(240, Math.round(viewW));
  const h = Math.max(200, Math.round(viewH));
  const clampedDpr = Math.min(2, Math.max(1, dpr));

  if (
    activeCache &&
    activeCache.world === world &&
    activeCache.viewW === w &&
    activeCache.viewH === h &&
    activeCache.dpr === clampedDpr
  ) {
    return activeCache;
  }

  const tileH = Math.max(820, Math.round(h * 1.15));

  const skyLayer = makeLayerCanvas(w, h, clampedDpr);
  if (skyLayer.ctx) paintSkyLayer(skyLayer.ctx, world, w, h);

  const horizonH = Math.round(h * HORIZON);
  const horizonLayer = makeLayerCanvas(w, horizonH, clampedDpr);
  if (horizonLayer.ctx) paintHorizonLayer(horizonLayer.ctx, world, w, horizonH);

  const farLayer = makeLayerCanvas(w, tileH, clampedDpr);
  if (farLayer.ctx) paintFarTile(farLayer.ctx, world, w, tileH);

  const midLayer = makeLayerCanvas(w, tileH, clampedDpr);
  if (midLayer.ctx) paintMidTile(midLayer.ctx, world, w, tileH);

  activeCache = {
    world,
    viewW: w,
    viewH: h,
    tileH,
    dpr: clampedDpr,
    sky: skyLayer.canvas,
    horizon: horizonLayer.canvas,
    farTile: farLayer.canvas,
    midTile: midLayer.canvas,
    stars: buildStars(world),
  };
  return activeCache;
}

function drawScrollingTile(
  ctx: CanvasRenderingContext2D,
  tile: HTMLCanvasElement,
  viewW: number,
  viewH: number,
  tileH: number,
  offsetY: number
): void {
  const y0 = ((offsetY % tileH) + tileH) % tileH;
  ctx.drawImage(tile, 0, y0 - tileH, viewW, tileH);
  ctx.drawImage(tile, 0, y0, viewW, tileH);
  if (y0 + tileH < viewH) {
    ctx.drawImage(tile, 0, y0 + tileH, viewW, tileH);
  }
}

/** `calm` (prefers-reduced-motion) stops both the drift and the twinkle. */
export function drawWorldBackdrop(
  ctx: CanvasRenderingContext2D,
  world: StarPopWorldId,
  viewW: number,
  viewH: number,
  scrollOffset: number,
  elapsed: number,
  calm: boolean
): void {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const cache = getOrBuildBackdrop(world, viewW, viewH, dpr);
  const pal = WORLD_PALETTES[world];
  const scroll = calm ? 0 : scrollOffset;
  const t = calm ? 0 : elapsed;

  ctx.drawImage(cache.sky, 0, 0, viewW, viewH);

  for (const s of cache.stars) {
    const sx = s.xFrac * viewW;
    const sy = ((s.yFrac * (viewH + 24) + scroll * s.speed) % (viewH + 24)) - 12;
    ctx.globalAlpha = calm ? 0.6 : 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.8 + s.phase));
    ctx.fillStyle = s.tint === 0 ? pal.starA : s.tint === 1 ? pal.starB : '#FFFFFF';
    if (s.sparkle) {
      drawFourPointStar(ctx, sx, sy, s.size);
    } else {
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  drawScrollingTile(ctx, cache.farTile, viewW, viewH, cache.tileH, scroll * 0.28);
  drawScrollingTile(ctx, cache.midTile, viewW, viewH, cache.tileH, scroll * 0.62);

  const horizonH = viewH * HORIZON;
  ctx.drawImage(cache.horizon, 0, viewH - horizonH, viewW, horizonH);
}

/** Frees the cached layers (tens of MB on a tablet) once the playfield is gone. */
export function releaseBackdrop(): void {
  activeCache = null;
}
