export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
  evenOdd?: boolean;
}

/** Standard design coordinate box for cached sprites. */
export const BOX = 48;

const f = (v: number): string => String(Math.round(v * 100) / 100);

export function circle(cx: number, cy: number, r: number): string {
  return ellipse(cx, cy, r, r);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`;
}

export function roundRectD(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, w / 2, h / 2);
  return (
    `M${f(x + rr)} ${f(y)}` +
    `H${f(x + w - rr)}` +
    `A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w)} ${f(y + rr)}` +
    `V${f(y + h - rr)}` +
    `A${f(rr)} ${f(rr)} 0 0 1 ${f(x + w - rr)} ${f(y + h)}` +
    `H${f(x + rr)}` +
    `A${f(rr)} ${f(rr)} 0 0 1 ${f(x)} ${f(y + h - rr)}` +
    `V${f(y + rr)}` +
    `A${f(rr)} ${f(rr)} 0 0 1 ${f(x + rr)} ${f(y)}Z`
  );
}

export function starD(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 5,
  rotation = 0
): string {
  let d = '';
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rotation - Math.PI / 2 + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    d += `${i === 0 ? 'M' : 'L'}${f(px)} ${f(py)}`;
  }
  return `${d}Z`;
}

export function plumpStarD(cx: number, cy: number, outerR: number, innerR: number, rot = 0): string {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [
    (a[0] + b[0]) * 0.5,
    (a[1] + b[1]) * 0.5,
  ];
  const start = mid(pts[9], pts[0]);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (let i = 0; i < 10; i++) {
    const m = mid(pts[i], pts[(i + 1) % 10]);
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return `${d}Z`;
}

export function heartD(cx: number, cy: number, size: number): string {
  return (
    `M${f(cx)} ${f(cy + size * 0.68)}` +
    `C${f(cx - size * 1.16)} ${f(cy + size * 0.04)} ${f(cx - size * 0.92)} ${f(cy - size * 0.96)} ${f(cx)} ${f(cy - size * 0.28)}` +
    `C${f(cx + size * 0.92)} ${f(cy - size * 0.96)} ${f(cx + size * 1.16)} ${f(cy + size * 0.04)} ${f(cx)} ${f(cy + size * 0.68)}Z`
  );
}

const pathCache = new Map<string, Path2D>();
const pathSource = new WeakMap<Path2D, string>();

export function pathOf(d: string): Path2D {
  let path = pathCache.get(d);
  if (!path) {
    path = new Path2D(d);
    pathCache.set(d, path);
    pathSource.set(path, d);
  }
  return path;
}

export function sourceOf(path: Path2D): string {
  return pathSource.get(path) ?? '';
}

/** `rim` adds a sticker halo so small pieces stand off the dark arena. */
export function paintShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[],
  rim?: { color: string; width: number }
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (rim) {
    ctx.strokeStyle = rim.color;
    for (const s of shapes) {
      if (s.alpha !== undefined) continue;
      ctx.lineWidth = (s.stroke ? (s.width ?? 2.5) : 0) + rim.width * 2;
      ctx.stroke(pathOf(s.d));
    }
  }
  for (const s of shapes) {
    const path = pathOf(s.d);
    ctx.globalAlpha = s.alpha ?? 1;
    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill(path, s.evenOdd ? 'evenodd' : 'nonzero');
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.width ?? 2.5;
      ctx.stroke(path);
    }
  }
  ctx.globalAlpha = 1;
}

function parseHex(hex: string): number {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  if (clean.length === 3) {
    return parseInt(
      clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2],
      16
    );
  }
  return parseInt(clean.slice(0, 6), 16);
}

export function mix(a: string, b: string, t: number): string {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const clamped = Math.max(0, Math.min(1, t));
  const channel = (shift: number) => {
    const ca = (pa >> shift) & 255;
    const cb = (pb >> shift) & 255;
    return Math.round(ca + (cb - ca) * clamped);
  };
  return `#${((channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).padStart(6, '0')}`;
}

/** Shades reds and golds toward umber and the rest toward night blue, so yellow never turns olive. */
export function darken(hex: string, t: number): string {
  const rgb = parseHex(hex);
  const isWarm = (rgb >> 16) - (rgb & 255) > 24;
  return mix(hex, isWarm ? '#3A1206' : '#121738', t);
}

export function lighten(hex: string, t: number): string {
  return mix(hex, '#ffffff', t);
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
