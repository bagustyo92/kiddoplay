/** One drawing, two outputs: Path2D on a canvas and <path> in the DOM. */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
  alpha?: number;
}

/** Side of one peg and of every object in props.ts. */
export const BOX = 48;

/** Outline of every drawn object. */
export const INK = '#3b2a35';

export const circle = (cx: number, cy: number, r: number): string => ellipse(cx, cy, r, r);

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

export function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x + r} ${y}h${w - r * 2}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${r * 2 - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${r * 2 - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

/** The game's motif: a rectangle whose corners climb in two pixel steps. */
export function stepRect(x: number, y: number, w: number, h: number, s: number): string {
  return `M${x + s * 2} ${y}h${w - s * 4}v${s}h${s}v${s}h${s}v${h - s * 4}h${-s}v${s}h${-s}v${s}h${s * 4 - w}v${-s}h${-s}v${-s}h${-s}v${s * 4 - h}h${s}v${-s}h${s}Z`;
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

/** `rim` adds a light sticker edge behind the drawing so it reads on a dark ground. */
export function paintShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[],
  rim?: { color: string; width: number }
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const paths = shapes.map((s) => new Path2D(s.d));
  if (rim) {
    ctx.strokeStyle = rim.color;
    shapes.forEach((s, i) => {
      if (s.alpha !== undefined) return;
      ctx.lineWidth = (s.stroke ? s.width ?? 2.5 : 0) + rim.width * 2;
      ctx.stroke(paths[i]);
    });
  }
  shapes.forEach((s, i) => {
    ctx.globalAlpha = s.alpha ?? 1;
    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill(paths[i]);
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.width ?? 2.5;
      ctx.stroke(paths[i]);
    }
  });
  ctx.globalAlpha = 1;
}

/** Paints a drawing into the square at (x, y) with side `size`. */
export function placeShapes(
  ctx: CanvasRenderingContext2D,
  shapes: readonly Shape[],
  x: number,
  y: number,
  size: number,
  turn = 0,
  rim?: { color: string; width: number }
): void {
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  if (turn) ctx.rotate((turn * Math.PI) / 180);
  ctx.scale(size / BOX, size / BOX);
  ctx.translate(-BOX / 2, -BOX / 2);
  paintShapes(ctx, shapes, rim);
  ctx.restore();
}

export function shapesToSvg(shapes: readonly Shape[]): string {
  return shapes
    .map((s) => {
      const stroke = s.stroke
        ? ` stroke="${s.stroke}" stroke-width="${s.width ?? 2.5}" stroke-linecap="round" stroke-linejoin="round"`
        : '';
      const alpha = s.alpha !== undefined ? ` opacity="${s.alpha}"` : '';
      return `<path d="${s.d}" fill="${s.fill ?? 'none'}"${stroke}${alpha}/>`;
    })
    .join('');
}

/** Carries a light sticker edge that the stylesheet shows in dark mode, where the ink outline would sink. */
export function objectSvg(shapes: readonly Shape[]): string {
  const rim = shapes
    .filter((s) => s.alpha === undefined)
    .map((s) => `<path d="${s.d}" stroke-width="${(s.stroke ? s.width ?? 2.5 : 0) + 3.6}"/>`)
    .join('');
  return `<svg viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true"><g class="pp-rim">${rim}</g>${shapesToSvg(shapes)}</svg>`;
}

export function placeSvg(shapes: readonly Shape[], x: number, y: number, k = 1, turn = 0): string {
  return `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn} ${(BOX * k) / 2} ${(BOX * k) / 2})` : ''} scale(${k})">${shapesToSvg(shapes)}</g>`;
}
