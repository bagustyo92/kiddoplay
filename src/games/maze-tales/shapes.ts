/** Canvas and SVG order: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type Matrix = readonly [number, number, number, number, number, number];

/** One drawing, two outputs: Path2D on the playfield and <path> in the DOM pictures. */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
  t?: Matrix;
}

const n = (v: number) => String(Math.round(v * 100) / 100);

export function ellipse(cx: number, cy: number, rx: number, ry = rx): string {
  return `M${n(cx - rx)} ${n(cy)}a${n(rx)} ${n(ry)} 0 1 0 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-rx * 2)} 0Z`;
}

export const circle = (cx: number, cy: number, r: number): string => ellipse(cx, cy, r);

export function box(x: number, y: number, w: number, h: number, r = 0): string {
  const q = Math.min(r, w / 2, h / 2);
  if (q <= 0) return `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z`;
  const arc = (dx: number, dy: number) => `a${n(q)} ${n(q)} 0 0 1 ${n(dx)} ${n(dy)}`;
  return `M${n(x + q)} ${n(y)}h${n(w - q * 2)}${arc(q, q)}v${n(h - q * 2)}${arc(-q, q)}h${n(q * 2 - w)}${arc(-q, -q)}v${n(q * 2 - h)}${arc(q, -q)}Z`;
}

export function poly(...points: ReadonlyArray<readonly [number, number]>): string {
  return `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
}

/** Star with soft shoulders: sharp enough to name, blunt enough for a toy. */
export function star(cx: number, cy: number, r: number, inner = 0.52, points = 5, turn = 0): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = turn - Math.PI / 2 + (i * Math.PI) / points;
    const k = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * k)} ${n(cy + Math.sin(a) * k)}`;
  }
  return `${d}Z`;
}

export function heart(cx: number, cy: number, r: number): string {
  return `M${n(cx)} ${n(cy + r * 0.95)}C${n(cx - r * 1.7)} ${n(cy - r * 0.1)} ${n(cx - r * 0.95)} ${n(cy - r * 1.25)} ${n(cx)} ${n(cy - r * 0.4)}C${n(cx + r * 0.95)} ${n(cy - r * 1.25)} ${n(cx + r * 1.7)} ${n(cy - r * 0.1)} ${n(cx)} ${n(cy + r * 0.95)}Z`;
}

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

function times(a: Matrix, b: Matrix): Matrix {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

/** Copies a drawing to (x, y), scaled and turned around its own origin. */
export function placed(shapes: readonly Shape[], x: number, y: number, kx = 1, ky = kx, turn = 0): Shape[] {
  const c = Math.cos(turn);
  const s = Math.sin(turn);
  const m: Matrix = [c * kx, s * kx, -s * ky, c * ky, x, y];
  return shapes.map((shape) => ({ ...shape, t: shape.t ? times(m, shape.t) : m }));
}

const pathCache = new Map<string, Path2D>();

function pathOf(d: string): Path2D {
  let path = pathCache.get(d);
  if (!path) {
    path = new Path2D(d);
    pathCache.set(d, path);
  }
  return path;
}

export interface PaintOptions {
  /** Light sticker edge behind the drawing, so it reads on a dark ground. */
  rim?: { color: string; width: number };
  /** Set for one-off paths such as a level's walls: they must not stay in the shared path cache. */
  once?: boolean;
}

export function paintShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[],
  { rim, once }: PaintOptions = {}
): void {
  const path = once ? (d: string) => new Path2D(d) : pathOf;
  const base = ctx.globalAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const inPlace = (shape: Shape, draw: () => void) => {
    if (!shape.t) {
      draw();
      return;
    }
    ctx.save();
    ctx.transform(...shape.t);
    draw();
    ctx.restore();
  };
  if (rim) {
    ctx.strokeStyle = rim.color;
    for (const shape of shapes) {
      if (shape.alpha !== undefined) continue;
      inPlace(shape, () => {
        const zoom = shape.t ? Math.hypot(shape.t[0], shape.t[1]) : 1;
        ctx.lineWidth = (shape.stroke ? shape.width ?? 2.5 : 0) + (rim.width * 2) / zoom;
        ctx.stroke(path(shape.d));
      });
    }
  }
  for (const shape of shapes) {
    ctx.globalAlpha = base * (shape.alpha ?? 1);
    inPlace(shape, () => {
      const p = path(shape.d);
      if (shape.fill) {
        ctx.fillStyle = shape.fill;
        ctx.fill(p);
      }
      if (shape.stroke) {
        ctx.strokeStyle = shape.stroke;
        ctx.lineWidth = shape.width ?? 2.5;
        ctx.stroke(p);
      }
    });
  }
  ctx.globalAlpha = base;
}

export function shapesToSvg(shapes: readonly Shape[]): string {
  return shapes
    .map(({ d, fill, stroke, width, alpha, t }) => {
      const line = stroke
        ? ` stroke="${stroke}" stroke-width="${width ?? 2.5}" stroke-linecap="round" stroke-linejoin="round"`
        : '';
      const matrix = t ? ` transform="matrix(${t.map((v) => Math.round(v * 1000) / 1000).join(' ')})"` : '';
      const opacity = alpha !== undefined ? ` opacity="${alpha}"` : '';
      return `<path d="${d}" fill="${fill ?? 'none'}"${line}${matrix}${opacity}/>`;
    })
    .join('');
}

export function svgOf(shapes: readonly Shape[], viewBox: string): string {
  return `<svg viewBox="${viewBox}" aria-hidden="true">${shapesToSvg(shapes)}</svg>`;
}

export type Rng = () => number;

export function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
