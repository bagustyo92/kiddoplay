import type { WorldId } from './types';
import { GROUND, type GroundInk } from './worlds';

/** Largest cached ground bitmap. Keeps one RGBA buffer near 32 MB on an iPad. */
const MAX_PIXELS = 8_000_000;
/** Visual inner edge of the border. Heads turn back at about this line (WALL_PADDING in engine.ts). */
const BORDER = 42;

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;

/** Jittered grid: even cover without rows and without clumps. */
function scatter(
  w: number,
  h: number,
  cell: number,
  chance: number,
  rng: Rng,
  put: (x: number, y: number) => void
): void {
  for (let gy = 0; gy < h; gy += cell) {
    for (let gx = 0; gx < w; gx += cell) {
      const x = gx + rng() * cell;
      const y = gy + rng() * cell;
      if (rng() < chance) put(x, y);
    }
  }
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rng: Rng): void {
  const points = 8;
  const radii: number[] = [];
  for (let i = 0; i < points; i++) radii.push(r * (0.78 + rng() * 0.4));
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const a0 = (i / points) * Math.PI * 2;
    const r0 = radii[i % points];
    const px = x + Math.cos(a0) * r0;
    const py = y + Math.sin(a0) * r0 * 0.7;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const prev = ((i - 0.5) / points) * Math.PI * 2;
      const rc = ((radii[i - 1] + r0) / 2) * 1.1;
      ctx.quadraticCurveTo(x + Math.cos(prev) * rc, y + Math.sin(prev) * rc * 0.7, px, py);
    }
  }
  ctx.fill();
}

function flower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petal: string,
  core: string,
  petals = 5
): void {
  ctx.fillStyle = petal;
  ctx.beginPath();
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 - Math.PI / 2;
    const cx = x + Math.cos(a) * r * 0.62;
    const cy = y + Math.sin(a) * r * 0.62;
    ctx.moveTo(cx + r * 0.46, cy);
    ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
}

function tuft(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  for (const [dx, tip, height] of [[-5, -10, 11], [0, 1, 16], [5, 11, 12]]) {
    ctx.moveTo(x + (dx - 2.4) * s, y);
    ctx.quadraticCurveTo(x + dx * s, y - height * 0.55 * s, x + tip * s, y - height * s);
    ctx.quadraticCurveTo(x + (dx + 2.6) * s, y - height * 0.4 * s, x + (dx + 2.4) * s, y);
  }
  ctx.fill();
}

function clover(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number): void {
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = turn + (i / 3) * Math.PI * 2;
    const cx = x + Math.cos(a) * 5.4 * s;
    const cy = y + Math.sin(a) * 5.4 * s;
    ctx.moveTo(cx + 4.8 * s, cy);
    ctx.arc(cx, cy, 4.8 * s, 0, Math.PI * 2);
  }
  ctx.fill();
}

/** Split leaf: the jungle floor. */
function bigLeaf(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.bezierCurveTo(-24, -26, 8, -30, 38, 0);
  ctx.lineTo(22, -4);
  ctx.bezierCurveTo(8, 30, -24, 26, -34, 0);
  ctx.fill();
  ctx.restore();
}

function leafVeins(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.quadraticCurveTo(0, -3, 28, -1);
  for (const v of [-18, -4, 10]) {
    ctx.moveTo(v, -1);
    ctx.lineTo(v + 10, -13 + Math.abs(v) * 0.2);
    ctx.moveTo(v, -1);
    ctx.lineTo(v + 8, 12 - Math.abs(v) * 0.2);
  }
  ctx.stroke();
  ctx.restore();
}

function fern(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(s, s);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const px = i * 6;
    const len = 15 - i * 2;
    ctx.moveTo(px, 0);
    ctx.quadraticCurveTo(px + 1, -len * 0.8, px + 7, -len);
    ctx.quadraticCurveTo(px + 7, -len * 0.4, px + 5, 0);
    ctx.quadraticCurveTo(px + 7, len * 0.4, px + 7, len);
    ctx.quadraticCurveTo(px + 1, len * 0.8, px, 0);
  }
  ctx.fill();
  ctx.restore();
}

function starDecal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn + (Math.PI * i) / 5;
    const rr = i % 2 === 0 ? r : r * 0.5;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function paintMeadow(ctx: CanvasRenderingContext2D, w: number, h: number, ink: GroundInk, rng: Rng): void {
  ctx.fillStyle = ink.markSoft;
  scatter(w, h, 150, 0.6, rng, (x, y) => {
    for (let i = 0; i < 4; i++) {
      clover(ctx, x + (rng() - 0.5) * 54, y + (rng() - 0.5) * 40, 0.8 + rng() * 0.5, rng() * 6);
    }
  });
  ctx.fillStyle = ink.mark;
  scatter(w, h, 92, 0.62, rng, (x, y) => tuft(ctx, x, y, 0.8 + rng() * 0.5));
  scatter(w, h, 190, 0.62, rng, (x, y) => {
    const petal = ink.bloom[Math.floor(rng() * 3)];
    const n = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < n; i++) {
      flower(ctx, x + (rng() - 0.5) * 46, y + (rng() - 0.5) * 34, 6.5 + rng() * 2, petal, ink.bloomCore);
    }
  });
}

function paintBeach(ctx: CanvasRenderingContext2D, w: number, h: number, ink: GroundInk, rng: Rng): void {
  ctx.lineCap = 'round';
  scatter(w, h, 170, 0.82, rng, (x, y) => {
    ctx.strokeStyle = rng() < 0.5 ? ink.mark : ink.markSoft;
    ctx.lineWidth = 3.4;
    const len = 50 + rng() * 40;
    const tilt = -0.1 + rng() * 0.2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.beginPath();
    for (let row = 0; row < 3; row++) {
      const inset = row * 11;
      const ry = row * 11;
      ctx.moveTo(-len + inset, ry);
      ctx.bezierCurveTo(-len * 0.5, ry - 9, -len * 0.2, ry + 7, len * 0.15, ry - 2);
      ctx.bezierCurveTo(len * 0.4, ry - 9, len * 0.6, ry + 3, len - inset, ry - 2);
    }
    ctx.stroke();
    ctx.restore();
  });
  ctx.fillStyle = ink.mark;
  scatter(w, h, 60, 0.4, rng, (x, y) => {
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + rng() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  });
  scatter(w, h, 280, 0.62, rng, (x, y) => {
    if (rng() < 0.6) {
      const r = 10 + rng() * 3;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rng() * 6);
      ctx.fillStyle = ink.bloom[Math.floor(rng() * 3)];
      ctx.beginPath();
      ctx.moveTo(0, r * 0.8);
      ctx.bezierCurveTo(-r * 1.6, -r * 0.1, -r * 0.8, -r, 0, -r);
      ctx.bezierCurveTo(r * 0.8, -r, r * 1.6, -r * 0.1, 0, r * 0.8);
      ctx.fill();
      ctx.strokeStyle = ink.mark;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (const v of [-0.55, 0, 0.55]) {
        ctx.moveTo(0, r * 0.6);
        ctx.lineTo(v * r, -r * 0.7);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = ink.bloomCore;
      ctx.globalAlpha = 0.75;
      starDecal(ctx, x, y, 12, rng() * 6);
      ctx.globalAlpha = 1;
    }
  });
}

function paintJungle(ctx: CanvasRenderingContext2D, w: number, h: number, ink: GroundInk, rng: Rng): void {
  scatter(w, h, 185, 0.74, rng, (x, y) => {
    const turn = rng() * 6;
    const s = 0.95 + rng() * 0.6;
    ctx.fillStyle = ink.markSoft;
    bigLeaf(ctx, x, y, s, turn);
    ctx.strokeStyle = ink.soft;
    ctx.lineWidth = 2;
    leafVeins(ctx, x, y, s, turn);
  });
  ctx.fillStyle = ink.mark;
  scatter(w, h, 130, 0.5, rng, (x, y) => fern(ctx, x, y, 0.8 + rng() * 0.35, rng() * 6));
  scatter(w, h, 230, 0.6, rng, (x, y) =>
    flower(ctx, x, y, 9 + rng() * 2.5, ink.bloom[Math.floor(rng() * 3)], ink.bloomCore, 6)
  );
}

function paintSpace(ctx: CanvasRenderingContext2D, w: number, h: number, ink: GroundInk, rng: Rng): void {
  scatter(w, h, 235, 0.72, rng, (x, y) => {
    const r = 18 + rng() * 26;
    ctx.fillStyle = ink.soft;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.08, r * 1.14, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink.markSoft;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ink.deep;
    ctx.beginPath();
    ctx.ellipse(x, y + r * 0.12, r * 0.84, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = ink.mark;
  scatter(w, h, 75, 0.45, rng, (x, y) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 2 + rng() * 2.6, 1.6 + rng() * 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  // Pale on purpose: a yellow star on this floor is starfruit, which can be eaten.
  ctx.fillStyle = ink.bloom[1];
  scatter(w, h, 150, 0.6, rng, (x, y) => starDecal(ctx, x, y, 4.5 + rng() * 4.5, rng() * 6));
}

const PAINTERS: Record<
  WorldId,
  (ctx: CanvasRenderingContext2D, w: number, h: number, ink: GroundInk, rng: Rng) => void
> = { meadow: paintMeadow, beach: paintBeach, jungle: paintJungle, space: paintSpace };

/** The bare floor of a world. The map paints its bands with the same call. */
export function paintFloor(
  ctx: CanvasRenderingContext2D,
  world: WorldId,
  dark: boolean,
  w: number,
  h: number,
  seed: number
): void {
  const ink = GROUND[world][dark ? 'dark' : 'light'];
  const rng = seeded(seed);
  ctx.fillStyle = ink.base;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ink.deep;
  scatter(w, h, 330, 0.8, rng, (x, y) => blob(ctx, x, y, 90 + rng() * 80, rng));
  ctx.fillStyle = ink.soft;
  scatter(w, h, 300, 0.75, rng, (x, y) => blob(ctx, x, y, 70 + rng() * 70, rng));
  PAINTERS[world](ctx, w, h, ink, rng);
}

/** Sizes a canvas to its CSS box, paints a floor in it, and returns a context in CSS pixels. */
export function floorCanvas(
  canvas: HTMLCanvasElement,
  world: WorldId,
  dark: boolean,
  seed: number
): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx || !w || !h) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  paintFloor(ctx, world, dark, w, h, seed);
  return { ctx, w, h };
}

/** Wavy inner line of the border: hedge, shore, undergrowth or crater rim. */
function traceShore(ctx: CanvasRenderingContext2D, w: number, h: number, inset: number, wave: number, rng: Rng): void {
  const step = 46;
  const points: Array<[number, number]> = [];
  const wobble = () => (rng() - 0.5) * wave;
  for (let x = inset + 40; x < w - inset - 40; x += step) points.push([x, inset + wobble()]);
  for (let y = inset + 40; y < h - inset - 40; y += step) points.push([w - inset + wobble(), y]);
  for (let x = w - inset - 40; x > inset + 40; x -= step) points.push([x, h - inset + wobble()]);
  for (let y = h - inset - 40; y > inset + 40; y -= step) points.push([inset + wobble(), y]);
  const n = points.length;
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[n - 1], points[0]);
  ctx.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const m = mid(points[i], points[(i + 1) % n]);
    ctx.quadraticCurveTo(points[i][0], points[i][1], m[0], m[1]);
  }
  ctx.closePath();
}

function paintBorder(
  ctx: CanvasRenderingContext2D,
  world: WorldId,
  ink: GroundInk,
  w: number,
  h: number,
  seed: number
): void {
  const ring = (inset: number, wave: number, color: string, salt: number) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(-40, -40, w + 80, h + 80);
    traceShore(ctx, w, h, inset, wave, seeded(seed + salt));
    ctx.fill('evenodd');
  };

  ring(BORDER + 7, 10, world === 'beach' ? ink.edgeLight : ink.deep, 1);
  ring(BORDER, 9, world === 'beach' ? ink.bloom[0] : ink.edgeDark, 2);
  ring(BORDER - 5, 9, ink.edge, 2);

  const rng = seeded(seed + 9);
  const along = (step: number, put: (x: number, y: number) => void) => {
    for (let x = 0; x < w; x += step) {
      put(x + rng() * step, 6 + rng() * 20);
      put(x + rng() * step, h - 6 - rng() * 20);
    }
    for (let y = 0; y < h; y += step) {
      put(6 + rng() * 20, y + rng() * step);
      put(w - 6 - rng() * 20, y + rng() * step);
    }
  };

  if (world === 'meadow' || world === 'jungle') {
    along(world === 'meadow' ? 30 : 58, (x, y) => {
      ctx.fillStyle = rng() < 0.55 ? ink.edgeLight : ink.edgeDark;
      if (world === 'meadow') {
        ctx.beginPath();
        ctx.arc(x, y, 9 + rng() * 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        bigLeaf(ctx, x, y, 0.8 + rng() * 0.4, rng() * 6);
      }
    });
    along(150, (x, y) => flower(ctx, x, y, 7, ink.bloom[Math.floor(rng() * 3)], ink.bloomCore));
  } else if (world === 'beach') {
    ctx.strokeStyle = ink.edgeLight;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    along(90, (x, y) => {
      ctx.beginPath();
      ctx.moveTo(x - 12, y);
      ctx.quadraticCurveTo(x - 6, y - 6, x, y);
      ctx.quadraticCurveTo(x + 6, y - 6, x + 12, y);
      ctx.stroke();
    });
  } else {
    ctx.fillStyle = ink.bloom[0];
    along(64, (x, y) => starDecal(ctx, x, y, 2.6 + rng() * 3.6, rng() * 6));
  }
}

export interface GroundCache {
  canvas: HTMLCanvasElement;
  world: WorldId;
  dark: boolean;
  width: number;
  height: number;
}

/** Paints the whole arena once; the frame loop then only copies the visible part. */
export function buildGround(
  world: WorldId,
  dark: boolean,
  width: number,
  height: number,
  wantScale: number,
  seed: number
): GroundCache {
  const scale = Math.min(wantScale, Math.sqrt(MAX_PIXELS / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(canvas.width / width, canvas.height / height);
    paintFloor(ctx, world, dark, width, height, seed);
    paintBorder(ctx, world, GROUND[world][dark ? 'dark' : 'light'], width, height, seed);
  }
  return { canvas, world, dark, width, height };
}

/** Copies the part of the ground that is in view. World units; the camera transform is applied. */
export function drawGround(
  ctx: CanvasRenderingContext2D,
  ground: GroundCache,
  left: number,
  top: number,
  right: number,
  bottom: number
): void {
  const x0 = Math.max(0, left);
  const y0 = Math.max(0, top);
  const x1 = Math.min(ground.width, right);
  const y1 = Math.min(ground.height, bottom);
  if (x1 <= x0 || y1 <= y0) return;
  const k = ground.canvas.width / ground.width;
  ctx.drawImage(ground.canvas, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
}

const FIREFLIES = 12;

/** The one glowing thing on the playfield, only at dusk in the meadow. */
export function drawFireflies(
  ctx: CanvasRenderingContext2D,
  glow: HTMLCanvasElement,
  width: number,
  height: number,
  time: number,
  calm: boolean
): void {
  const t = calm ? 0 : time;
  for (let i = 0; i < FIREFLIES; i++) {
    const bx = ((i * 0.381966) % 1) * (width - 260) + 130;
    const by = ((i * 0.7548 + 0.13) % 1) * (height - 260) + 130;
    const x = bx + Math.sin(t * 0.42 + i * 1.9) * 58 + Math.sin(t * 0.9 + i) * 14;
    const y = by + Math.cos(t * 0.36 + i * 2.3) * 46;
    ctx.globalAlpha = calm ? 0.75 : 0.35 + 0.6 * Math.max(0, Math.sin(t * 1.3 + i * 2.1));
    ctx.drawImage(glow, x - 17, y - 17, 34, 34);
  }
  ctx.globalAlpha = 1;
}
