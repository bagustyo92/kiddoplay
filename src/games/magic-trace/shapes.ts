/** One drawing, two outputs: canvas bitmaps in the game and markup on the hub card. */
export type Matrix = readonly [number, number, number, number, number, number];

export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  /** Soft marks (cheeks, shine). Left out of the die-cut edge and of the pencil outline. */
  alpha?: number;
  /** Turns a flat fill into a rounded toy: a dark crescent low right and a light one top left. */
  round?: number;
  /** The dark silhouette behind a shape built from several blobs. */
  ink?: boolean;
  /** Lies on such a silhouette, so it has no edge of its own. */
  fused?: boolean;
  m?: Matrix;
}

/** Colour every outline is pulled towards, so all pictures share one pencil. */
const NIGHT = '#241f47';

/** Eyes and mouths. Stays solid in the pencil version, or a face would stare. */
export const INK = '#2b2450';

const n = (v: number) => Math.round(v * 100) / 100;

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

export const outline = (fill: string) => mix(fill, NIGHT, 0.62);

function luminance(hex: string): number {
  const v = parseInt(hex.slice(1), 16);
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((v >> 16) & 255) + 0.7152 * lin((v >> 8) & 255) + 0.0722 * lin(v & 255);
}

/** Darkens a colour until it stands out from `ground` by `ratio`. */
export function readable(color: string, ground: string, ratio: number): string {
  const g = luminance(ground);
  const v = parseInt(color.slice(1), 16);
  // Yellow turns to mud on the way to navy, so it goes by way of burnt orange.
  const deep = v >> 16 > 200 && ((v >> 8) & 255) > 130 && (v & 255) < 130 ? '#a83200' : NIGHT;
  for (let t = 0; t < 1; t += 0.06) {
    const c = mix(color, deep, t);
    if ((g + 0.05) / (luminance(c) + 0.05) >= ratio) return c;
  }
  return deep;
}

/** mulberry32: grain and scatter look the same on every visit. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- path strings ---- */

export const oval = (x: number, y: number, rx: number, ry = rx): string =>
  `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 1 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 1 ${n(-rx * 2)} 0Z`;

export const poly = (...p: number[]): string => {
  let d = '';
  for (let i = 0; i < p.length; i += 2) d += `${i ? 'L' : 'M'}${n(p[i])} ${n(p[i + 1])}`;
  return `${d}Z`;
};

export const slab = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

export const starD = (x: number, y: number, outer: number, inner: number, points = 5): string => {
  const p: number[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    p.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  return poly(...p);
};

export const heartD = (x: number, y: number, r: number): string =>
  `M${n(x)} ${n(y - r * 0.5)}C${n(x - r * 0.35)} ${n(y - r * 1.15)} ${n(x - r * 1.2)} ${n(y - r * 0.9)} ${n(x - r)} ${n(y - r * 0.1)}C${n(x - r * 0.85)} ${n(y + r * 0.45)} ${n(x - r * 0.3)} ${n(y + r * 0.75)} ${n(x)} ${n(y + r)}C${n(x + r * 0.3)} ${n(y + r * 0.75)} ${n(x + r * 0.85)} ${n(y + r * 0.45)} ${n(x + r)} ${n(y - r * 0.1)}C${n(x + r * 1.2)} ${n(y - r * 0.9)} ${n(x + r * 0.35)} ${n(y - r * 1.15)} ${n(x)} ${n(y - r * 0.5)}Z`;

/* ---- shapes ---- */

/** A solid part of a picture: colour, outline and the rounded shading. */
export const solid = (d: string, fill: string, round = 3, width = 2.6): Shape => ({
  d,
  fill,
  stroke: outline(fill),
  width,
  round,
});

/** Several overlapping blobs that read as one: outline behind, one flat fill on top. */
export const puff = (d: string, fill: string, soften = 0, round = 3): Shape[] => [
  { d, fill: outline(fill), stroke: outline(fill), width: 5.2 + soften, ink: true },
  { d, fill, stroke: soften ? fill : undefined, width: soften || undefined, round, fused: true },
];

/** A thick coloured line with an outline: limbs, stalks, ropes. */
export const tube = (d: string, color: string, width: number): Shape[] => [
  { d, stroke: outline(color), width: width + 4.4, ink: true },
  { d, stroke: color, width, fused: true },
];

export const mark = (d: string, fill: string): Shape => ({ d, fill });

export const line = (d: string, stroke: string, width: number): Shape => ({ d, stroke, width });

export const soft = (d: string, fill: string, alpha: number): Shape => ({ d, fill, alpha });

const times = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];

const moved = (shapes: readonly Shape[], m: Matrix): Shape[] =>
  shapes.map((s) => ({ ...s, m: s.m ? times(m, s.m) : m }));

/** Mirror image across the line x = `at`. */
export const mirrored = (shapes: readonly Shape[], at = 50): Shape[] =>
  moved(shapes, [-1, 0, 0, 1, at * 2, 0]);

/** Moves the point (px, py) of a drawing to (x, y), scaled and turned around it. */
export function placed(
  shapes: readonly Shape[],
  x: number,
  y: number,
  scale = 1,
  turn = 0,
  px = 50,
  py = 50
): Shape[] {
  const c = Math.cos(turn) * scale;
  const s = Math.sin(turn) * scale;
  return moved(shapes, [c, s, -s, c, x - c * px + s * py, y - s * px - c * py]);
}

/* ---- canvas ---- */

const paths = new Map<string, Path2D>();

export function pathOf(d: string): Path2D {
  let p = paths.get(d);
  if (!p) {
    p = new Path2D(d);
    paths.set(d, p);
  }
  return p;
}

type Ctx = CanvasRenderingContext2D;

function rounded(ctx: Ctx, p: Path2D, fill: string, by: number): void {
  ctx.save();
  ctx.clip(p);
  ctx.fillStyle = mix(fill, NIGHT, 0.17);
  ctx.fillRect(-60, -60, 220, 220);
  ctx.translate(-by, -by * 1.15);
  ctx.clip(p);
  ctx.fillStyle = mix(fill, '#ffffff', 0.38);
  ctx.fillRect(-60, -60, 220, 220);
  ctx.translate(by * 1.7, by * 1.95);
  ctx.fillStyle = fill;
  ctx.fill(p);
  ctx.restore();
}

function each(ctx: Ctx, shapes: readonly Shape[], draw: (s: Shape, p: Path2D) => void): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of shapes) {
    if (s.m) {
      ctx.save();
      ctx.transform(...s.m);
      draw(s, pathOf(s.d));
      ctx.restore();
    } else {
      draw(s, pathOf(s.d));
    }
  }
}

export function paintShapes(ctx: Ctx, shapes: readonly Shape[]): void {
  each(ctx, shapes, (s, p) => {
    ctx.globalAlpha = s.alpha ?? 1;
    if (s.fill) {
      if (s.round) rounded(ctx, p, s.fill, s.round);
      else {
        ctx.fillStyle = s.fill;
        ctx.fill(p);
      }
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.width ?? 2.6;
      ctx.stroke(p);
    }
  });
  ctx.globalAlpha = 1;
}

/** The same picture before it is coloured in: paper inside, pencil around. */
export function paintPencil(ctx: Ctx, shapes: readonly Shape[], pencil: string, paper: string): void {
  each(ctx, shapes, (s, p) => {
    if (s.alpha !== undefined) return;
    if (s.fill) {
      ctx.fillStyle = s.ink || s.fill === INK ? pencil : paper;
      ctx.fill(p);
    }
    if (s.fused) {
      if (!s.stroke) return;
      ctx.strokeStyle = paper;
      ctx.lineWidth = s.width ?? 2.6;
    } else {
      ctx.strokeStyle = pencil;
      ctx.lineWidth = s.ink ? (s.width ?? 2.6) : s.stroke ? Math.min(2.8, s.width ?? 2.6) : 1.1;
      if (!s.stroke && s.fill === '#ffffff') return;
    }
    ctx.stroke(p);
  });
}

/** One flat colour, `grow` units wider than the drawing: the die-cut paper around a sticker. */
export function paintCut(ctx: Ctx, shapes: readonly Shape[], color: string, grow: number): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  each(ctx, shapes, (s, p) => {
    if (s.alpha !== undefined) return;
    ctx.lineWidth = (s.stroke ? (s.width ?? 2.6) : 0) + grow * 2;
    if (s.fill) ctx.fill(p);
    ctx.stroke(p);
  });
}

/* ---- markup ---- */

let clipCount = 0;

export function shapesToSvg(shapes: readonly Shape[]): string {
  return shapes
    .map((s) => {
      const at = s.m ? ` transform="matrix(${s.m.map((v) => Math.round(v * 1e4) / 1e4).join(' ')})"` : '';
      const alpha = s.alpha !== undefined ? ` opacity="${s.alpha}"` : '';
      const stroke = s.stroke
        ? ` stroke="${s.stroke}" stroke-width="${s.width ?? 2.6}" stroke-linecap="round" stroke-linejoin="round"`
        : '';
      if (!s.round || !s.fill) {
        return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${stroke}${alpha}${at}/>`;
      }
      const id = `mgc-c${(clipCount = (clipCount + 1) % 4000)}`;
      const by = s.round;
      return `<g${at}><clipPath id="${id}"><path d="${s.d}"/></clipPath><path d="${s.d}" fill="${mix(s.fill, NIGHT, 0.17)}"/><g clip-path="url(#${id})"><g transform="translate(${-by} ${n(-by * 1.15)})"><path d="${s.d}" fill="${mix(s.fill, '#ffffff', 0.38)}"/><g clip-path="url(#${id})"><path d="${s.d}" transform="translate(${n(by * 1.7)} ${n(by * 1.95)})" fill="${s.fill}"/></g></g></g><path d="${s.d}" fill="none"${stroke}/></g>`;
    })
    .join('');
}

/** Paints a drawing into a new square canvas `px` device pixels wide. */
export function canvasOf(width: number, height: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  return canvas;
}
