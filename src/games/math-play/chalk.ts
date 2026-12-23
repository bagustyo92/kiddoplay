import type { Point2D } from './types';

/** Chalk set for one writing board. All sizes are canvas pixels, and everything is painted once. */
export interface ChalkSet {
  /** Dense middle and crumbly edge of a chalk line, in one gradient across the board. */
  body: CanvasPattern;
  edge: CanvasPattern;
  /** Rough track of the number to trace, like a sandpaper numeral. */
  sand: CanvasPattern;
  stick: HTMLCanvasElement;
  startDot: HTMLCanvasElement;
  release(): void;
}

const CHALK_COLORS = ['#FFE27A', '#FFAE96', '#8FD8F2', '#CDBBF7'];
export const DUST_COLORS = ['#FFE27A', '#FFAE96', '#8FD8F2', '#CDBBF7', '#FFFFFF'];

const GRAIN = 128;

function sheetCanvas(width: number, height = width): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return [canvas, canvas.getContext('2d')!];
}

/** Tile of specks. `cover` is the share of pixels that carry colour. */
function grain(cover: number, scale: number): HTMLCanvasElement {
  const [canvas, ctx] = sheetCanvas(GRAIN);
  const image = ctx.createImageData(GRAIN, GRAIN);
  const pixels = new Uint32Array(image.data.buffer);
  let seed = 7;
  const next = () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return seed / 4294967296;
  };
  // Soft clumps with fine specks on top; the clumps wrap around so the tile repeats without a seam.
  const cells = Math.round(GRAIN / scale);
  const noise = Float32Array.from({ length: cells * cells }, next);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const values = new Float32Array(GRAIN * GRAIN);
  for (let y = 0; y < GRAIN; y++) {
    const v = (y * cells) / GRAIN;
    const top = Math.floor(v) * cells;
    const bottom = ((Math.floor(v) + 1) % cells) * cells;
    for (let x = 0; x < GRAIN; x++) {
      const u = (x * cells) / GRAIN;
      const left = Math.floor(u);
      const right = (left + 1) % cells;
      const clump = mix(
        mix(noise[top + left], noise[top + right], u - left),
        mix(noise[bottom + left], noise[bottom + right], u - left),
        v % 1
      );
      values[y * GRAIN + x] = clump * 0.6 + next() * 0.4;
    }
  }
  const limit = values.slice().sort()[Math.floor(cover * (values.length - 1))];
  values.forEach((value, i) => {
    if (value < limit) pixels[i] = 0xffffffff;
  });
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function drawStick(size: number): HTMLCanvasElement {
  const [canvas, ctx] = sheetCanvas(size);
  // Tip at the lower left corner, body leaning up to the right like chalk in a hand.
  ctx.translate(size * 0.06, size * 0.94);
  ctx.rotate(-Math.PI / 4);
  const len = size * 1.12;
  const half = size * 0.11;
  const tip = size * 0.055;
  const outline = new Path2D(
    `M0 ${-tip}L${len * 0.12} ${-half}L${len - half * 0.4} ${-half}Q${len} ${-half} ${len} 0Q${len} ${half} ${len - half * 0.4} ${half}L${len * 0.12} ${half}L0 ${tip}Z`
  );
  ctx.fillStyle = '#FFF3C4';
  ctx.fill(outline);
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = '#E8C766';
  ctx.fillRect(0, half * 0.25, len, half);
  ctx.fillStyle = '#4FA08C';
  ctx.fillRect(len * 0.5, -half, len, half * 2);
  ctx.fillStyle = '#3A7F6E';
  ctx.fillRect(len * 0.5, half * 0.25, len, half);
  ctx.restore();
  ctx.lineWidth = Math.max(2, size * 0.034);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#17352C';
  ctx.stroke(outline);
  return canvas;
}

function drawStartDot(size: number): HTMLCanvasElement {
  const [canvas, ctx] = sheetCanvas(size);
  const c = size / 2;
  const ring = (r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ring(c * 0.96, '#17352C');
  ring(c * 0.86, '#FFFFFF');
  ring(c * 0.64, '#2FA15A');
  ring(c * 0.24, '#FFFFFF');
  return canvas;
}

export function createChalk(ctx: CanvasRenderingContext2D, size: number, strokeW: number): ChalkSet {
  const px = Math.max(1, Math.round(size / 420));
  const dense = grain(0.86, px * 3);
  const loose = grain(0.46, px * 3);

  const tinted = (mask: HTMLCanvasElement): HTMLCanvasElement => {
    const [canvas, paint] = sheetCanvas(size);
    const gradient = paint.createLinearGradient(size * 0.1, size * 0.1, size * 0.9, size * 0.9);
    CHALK_COLORS.forEach((color, i) => gradient.addColorStop(i / (CHALK_COLORS.length - 1), color));
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, size, size);
    paint.globalCompositeOperation = 'destination-in';
    paint.fillStyle = paint.createPattern(mask, 'repeat')!;
    paint.fillRect(0, 0, size, size);
    return canvas;
  };

  const bodySheet = tinted(dense);
  const edgeSheet = tinted(loose);
  const stick = drawStick(strokeW * 2.5);
  const startDot = drawStartDot(strokeW * 1.36);
  return {
    body: ctx.createPattern(bodySheet, 'no-repeat')!,
    edge: ctx.createPattern(edgeSheet, 'no-repeat')!,
    sand: ctx.createPattern(loose, 'repeat')!,
    stick,
    startDot,
    release() {
      for (const canvas of [dense, loose, bodySheet, edgeSheet, stick, startDot]) canvas.width = canvas.height = 0;
    },
  };
}

/**
 * The digit data are coarse polylines. This rounds them for the eye while passing through every
 * given point, and keeps real corners sharp. Samples are spaced along the original line, so
 * sample `i * k` belongs to checkpoint `i` when there are `k` samples per checkpoint.
 */
export function smoothStroke(pts: readonly Point2D[], count: number): Point2D[] {
  const last = pts.length - 1;
  const closed = Math.hypot(pts[0].x - pts[last].x, pts[0].y - pts[last].y) < 0.001;
  const before = (i: number) => pts[i > 0 ? i - 1 : closed ? last - 1 : 0];
  const after = (i: number) => pts[i < last ? i + 1 : closed ? 1 : last];
  const tangents = pts.map((p, i) => {
    const a = before(i);
    const b = after(i);
    const turn = Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x);
    const sharp = Math.cos(turn) < 0.2;
    return sharp || (!closed && (i === 0 || i === last)) ? null : { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2 };
  });
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  const total = lengths.reduce((sum, l) => sum + l, 0);
  let seg = 0;
  let start = 0;
  return Array.from({ length: count }, (_, n) => {
    const at = (n / (count - 1)) * total;
    while (seg < lengths.length - 1 && at > start + lengths[seg]) start += lengths[seg++];
    const u = Math.min(1, (at - start) / lengths[seg]);
    const a = pts[seg];
    const b = pts[seg + 1];
    const chord = { x: b.x - a.x, y: b.y - a.y };
    const ta = tangents[seg] ?? chord;
    const tb = tangents[seg + 1] ?? chord;
    const u2 = u * u;
    const u3 = u2 * u;
    const mix = (from: number, tf: number, to: number, tt: number) =>
      (2 * u3 - 3 * u2 + 1) * from + (u3 - 2 * u2 + u) * tf + (3 * u2 - 2 * u3) * to + (u3 - u2) * tt;
    return { x: mix(a.x, ta.x, b.x, tb.x), y: mix(a.y, ta.y, b.y, tb.y) };
  });
}

function trail(ctx: CanvasRenderingContext2D, pts: readonly Point2D[], from: number, to: number, size: number): void {
  ctx.beginPath();
  ctx.moveTo(pts[from].x * size, pts[from].y * size);
  // A lone point still leaves a mark: round caps turn the zero-length line into a dot.
  if (from === to) ctx.lineTo(pts[to].x * size, pts[to].y * size);
  for (let i = from + 1; i <= to; i++) ctx.lineTo(pts[i].x * size, pts[i].y * size);
  ctx.stroke();
}

/** Adds chalk along pts[from..to]. Cheap enough to call per pointer move: nothing is repainted. */
export function chalkLine(
  ctx: CanvasRenderingContext2D,
  chalk: ChalkSet,
  pts: readonly Point2D[],
  from: number,
  to: number,
  size: number,
  width: number
): void {
  if (to < from || !pts[to]) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = chalk.edge;
  ctx.lineWidth = width;
  trail(ctx, pts, from, to, size);
  ctx.strokeStyle = chalk.body;
  ctx.lineWidth = width * 0.8;
  trail(ctx, pts, from, to, size);
}

/** Three writing lines, as ruled on a school slate. */
export function ruleLines(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 246, 220, 0.24)';
  ctx.lineWidth = Math.max(2, size * 0.005);
  ctx.beginPath();
  for (const y of [0.16, 0.86]) {
    ctx.moveTo(size * 0.06, size * y);
    ctx.lineTo(size * 0.94, size * y);
  }
  ctx.stroke();
  ctx.setLineDash([size * 0.024, size * 0.024]);
  ctx.beginPath();
  ctx.moveTo(size * 0.06, size * 0.5);
  ctx.lineTo(size * 0.94, size * 0.5);
  ctx.stroke();
  ctx.restore();
}

/** The rough track under a stroke. */
export function sandTrack(ctx: CanvasRenderingContext2D, chalk: ChalkSet, pts: readonly Point2D[], size: number, width: number, faint: boolean): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = width;
  ctx.strokeStyle = faint ? 'rgba(255, 246, 220, 0.09)' : 'rgba(255, 246, 220, 0.17)';
  trail(ctx, pts, 0, pts.length - 1, size);
  ctx.globalAlpha = faint ? 0.12 : 0.24;
  ctx.strokeStyle = chalk.sand;
  trail(ctx, pts, 0, pts.length - 1, size);
  ctx.restore();
}

/** Marks along a stroke: arrows for the one to trace now, dots for the ones that come later. */
export function trackMarks(ctx: CanvasRenderingContext2D, pts: readonly Point2D[], size: number, width: number, current: boolean): void {
  const step = width * (current ? 0.94 : 0.7);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = current ? '#FFD85C' : 'rgba(255, 246, 220, 0.62)';
  ctx.lineWidth = width * 0.15;
  let gone = current ? step * 0.15 : step / 2;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1].x * size;
    const ay = pts[i - 1].y * size;
    const dx = pts[i].x * size - ax;
    const dy = pts[i].y * size - ay;
    const len = Math.hypot(dx, dy);
    if (!len) continue;
    while (gone + len >= step) {
      const t = (step - gone) / len;
      gone -= step;
      ctx.save();
      ctx.translate(ax + dx * t, ay + dy * t);
      ctx.beginPath();
      if (current) {
        const r = width * 0.2;
        ctx.rotate(Math.atan2(dy, dx));
        ctx.moveTo(-r * 0.6, -r);
        ctx.lineTo(r * 0.6, 0);
        ctx.lineTo(-r * 0.6, r);
        ctx.stroke();
      } else {
        ctx.arc(0, 0, width * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    gone += len;
  }
  ctx.restore();
}

/** Where a stroke ends: an open ring, so it never reads as the start dot. */
export function endRing(ctx: CanvasRenderingContext2D, at: Point2D, size: number, width: number): void {
  ctx.save();
  ctx.lineWidth = width * 0.2;
  ctx.strokeStyle = '#FFD85C';
  ctx.beginPath();
  ctx.arc(at.x * size, at.y * size, width * 0.36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
