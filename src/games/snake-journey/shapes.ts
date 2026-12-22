/** One drawing, two outputs: Path2D on the playfield and <path> in the DOM icons. */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
  evenOdd?: boolean;
}

/** Box size of every object in props.ts. */
export const BOX = 48;

export function circle(cx: number, cy: number, r: number): string {
  return ellipse(cx, cy, r, r);
}

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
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

/** The markup a cached path was built from. Path2D cannot be read back. */
export function sourceOf(path: Path2D): string {
  return pathSource.get(path) ?? '';
}

/** `rim` adds a light sticker edge behind the drawing so it reads on a dark ground. */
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
      ctx.lineWidth = (s.stroke ? s.width ?? 2.5 : 0) + rim.width * 2;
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

export function shapesToSvg(shapes: readonly Shape[]): string {
  return shapes
    .map((s) => {
      const stroke = s.stroke
        ? ` stroke="${s.stroke}" stroke-width="${s.width ?? 2.5}" stroke-linecap="round" stroke-linejoin="round"`
        : '';
      const alpha = s.alpha !== undefined ? ` opacity="${s.alpha}"` : '';
      const rule = s.evenOdd ? ' fill-rule="evenodd"' : '';
      return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${stroke}${alpha}${rule}/>`;
    })
    .join('');
}

export function objectSvg(shapes: readonly Shape[]): string {
  return `<svg viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true">${shapesToSvg(shapes)}</svg>`;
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
