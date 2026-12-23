/** Canvas and SVG order: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type Matrix = readonly [number, number, number, number, number, number];
export type Pt = readonly [number, number];

/** One drawing, two outputs: Path2D in the playfield and <path> in the DOM pictures. */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
  dash?: readonly number[];
  /** Path the shape is cut to, in the same space as `d` before `t` is applied to it. */
  clip?: string;
  t?: Matrix;
}

const n = (v: number) => String(Math.round(v * 100) / 100);

export function ellipse(cx: number, cy: number, rx: number, ry = rx): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
}

export function box(x: number, y: number, w: number, h: number, r = 0): string {
  const q = Math.min(r, w / 2, h / 2);
  if (q <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
  const arc = (dx: number, dy: number) => `a${n(q)} ${n(q)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return `M${n(x + q)} ${n(y)}h${n(w - q * 2)}${arc(q, q)}v${n(h - q * 2)}${arc(-q, q)}h${n(q * 2 - w)}${arc(-q, -q)}v${n(q * 2 - h)}${arc(q, -q)}Z`;
}

/** Star with soft shoulders, as if cut from felt. */
export function star(cx: number, cy: number, r: number, inner = 0.55, turn = 0): string {
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * k)} ${n(cy + Math.sin(a) * k)}`;
  }
  return `${d}Z`;
}

export function heart(cx: number, cy: number, r: number): string {
  return `M${n(cx)} ${n(cy + r * 0.95)}C${n(cx - r * 1.7)} ${n(cy - r * 0.1)} ${n(cx - r * 0.95)} ${n(cy - r * 1.25)} ${n(cx)} ${n(cy - r * 0.4)}C${n(cx + r * 0.95)} ${n(cy - r * 1.25)} ${n(cx + r * 1.7)} ${n(cy - r * 0.1)} ${n(cx)} ${n(cy + r * 0.95)}Z`;
}

/** Smooth curve through every point (Catmull-Rom). */
export function smooth(points: readonly Pt[], closed = true): string {
  const count = points.length;
  const at = (i: number) =>
    closed ? points[(i + count) % count] : points[Math.max(0, Math.min(count - 1, i))];
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < (closed ? count : count - 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}

/** Right half from the top centre to the bottom centre, completed with its mirror image. */
export function mirrored(half: readonly Pt[]): Pt[] {
  const left = half
    .slice(1, -1)
    .reverse()
    .map(([x, y]): Pt => [-x, y]);
  return [...half, ...left];
}

/** Points on the same smooth curve, moved sideways: positive goes inwards. Used for seams and fur. */
export function offsetPoints(points: readonly Pt[], by: (index: number) => number, per = 4): Pt[] {
  const count = points.length;
  const at = (i: number) => points[(i + count) % count];
  const line: Pt[] = [];
  for (let i = 0; i < count; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const spline = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t * t * t);
      line.push([spline(0), spline(1)]);
    }
  }
  const total = line.length;
  let area = 0;
  for (let i = 0; i < total; i++) {
    const [x1, y1] = line[i];
    const [x2, y2] = line[(i + 1) % total];
    area += x1 * y2 - x2 * y1;
  }
  const sign = area > 0 ? 1 : -1;
  return line.map(([x, y], i) => {
    const before = line[(i - 1 + total) % total];
    const after = line[(i + 1) % total];
    const dx = after[0] - before[0];
    const dy = after[1] - before[1];
    const len = Math.hypot(dx, dy) || 1;
    const move = by(i) * sign;
    return [x - (dy / len) * move, y + (dx / len) * move];
  });
}

export const inset = (points: readonly Pt[], by: number): string =>
  smooth(offsetPoints(points, () => by, 2));

export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const channel = (shift: number) => {
    const ca = (pa >> shift) & 255;
    const cb = (pb >> shift) & 255;
    return Math.round(ca + (cb - ca) * t);
  };
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
}

export function times(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

export function matrix(x: number, y: number, turn = 0, kx = 1, ky = kx): Matrix {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  return [c * kx, s * kx, -s * ky, c * ky, x, y];
}

/** Copies a drawing to (x, y), turned and scaled around its own origin. */
export function placed(shapes: readonly Shape[], x: number, y: number, turn = 0, kx = 1, ky = kx): Shape[] {
  const m = matrix(x, y, turn, kx, ky);
  return shapes.map((shape) => ({ ...shape, t: shape.t ? times(m, shape.t) : m }));
}

const pathCache = new Map<string, Path2D>();

/** For the few fixed outlines that the frame loop strokes. */
export function pathOf(d: string): Path2D {
  let path = pathCache.get(d);
  if (!path) {
    path = new Path2D(d);
    pathCache.set(d, path);
  }
  return path;
}

export function paintShapes(ctx: CanvasRenderingContext2D, shapes: readonly Shape[]): void {
  const base = ctx.globalAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const { d, fill, stroke, width, alpha, dash, clip, t } of shapes) {
    ctx.save();
    if (t) ctx.transform(...t);
    if (clip) ctx.clip(new Path2D(clip));
    ctx.globalAlpha = base * (alpha ?? 1);
    const path = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width ?? 2.5;
      if (dash) ctx.setLineDash(dash as number[]);
      ctx.stroke(path);
    }
    ctx.restore();
  }
}

let clipCount = 0;

export function shapesToSvg(shapes: readonly Shape[]): string {
  return shapes
    .map(({ d, fill, stroke, width, alpha, dash, clip, t }) => {
      const line = stroke
        ? ` stroke="${stroke}" stroke-width="${width ?? 2.5}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash.join(' ')}"` : ''}`
        : '';
      const move = t ? ` transform="matrix(${t.map((v) => Math.round(v * 1000) / 1000).join(' ')})"` : '';
      const opacity = alpha !== undefined ? ` opacity="${alpha}"` : '';
      const path = (more: string) => `<path d="${d}" fill="${fill ?? 'none'}"${line}${opacity}${more}/>`;
      if (!clip) return path(move);
      const id = `pet-clip-${++clipCount}`;
      return `<g${move}><clipPath id="${id}"><path d="${clip}"/></clipPath>${path(` clip-path="url(#${id})"`)}</g>`;
    })
    .join('');
}

export function svgOf(shapes: readonly Shape[], viewBox: string): string {
  return `<svg viewBox="${viewBox}" aria-hidden="true">${shapesToSvg(shapes)}</svg>`;
}

export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
