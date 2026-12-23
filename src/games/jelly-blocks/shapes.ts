/** One drawing, two outputs: Path2D on a canvas and <path> in the DOM. */
export interface Shape {
  d: string;
  fill?: string | Shade;
  stroke?: string;
  width?: number;
  alpha?: number;
  evenOdd?: boolean;
  dash?: readonly number[];
}

/** Top-to-bottom gradient in the shape's own units. `id` names it in SVG output. */
interface Shade {
  id: string;
  y0: number;
  y1: number;
  stops: ReadonlyArray<readonly [at: number, color: string]>;
}

/** Side of one jelly cell and of every object in props.ts. */
export const BOX = 48;

export const circle = (cx: number, cy: number, r: number): string => ellipse(cx, cy, r, r);

export function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
}

export function roundRect(x: number, y: number, w: number, h: number, r: number): string {
  return `M${x + r} ${y}h${w - r * 2}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${r * 2 - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${r * 2 - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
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

/** Small fixed-seed generator, so scenery lands in the same place on every visit. */
export function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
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
      if (typeof s.fill === 'string') {
        ctx.fillStyle = s.fill;
      } else {
        const g = ctx.createLinearGradient(0, s.fill.y0, 0, s.fill.y1);
        for (const [at, color] of s.fill.stops) g.addColorStop(at, color);
        ctx.fillStyle = g;
      }
      ctx.fill(paths[i], s.evenOdd ? 'evenodd' : 'nonzero');
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.width ?? 2.5;
      if (s.dash) ctx.setLineDash([...s.dash]);
      ctx.stroke(paths[i]);
      if (s.dash) ctx.setLineDash([]);
    }
  });
  ctx.globalAlpha = 1;
}

export function shapesToSvg(shapes: readonly Shape[]): string {
  const defs = new Map<string, string>();
  const body = shapes
    .map((s) => {
      let fill = 'none';
      if (typeof s.fill === 'string') {
        fill = s.fill;
      } else if (s.fill) {
        const { id, y0, y1, stops } = s.fill;
        fill = `url(#${id})`;
        defs.set(
          id,
          `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}">${stops
            .map(([at, color]) => `<stop offset="${at}" stop-color="${color}"/>`)
            .join('')}</linearGradient>`
        );
      }
      const stroke = s.stroke
        ? ` stroke="${s.stroke}" stroke-width="${s.width ?? 2.5}" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash.join(' ')}"` : ''}`
        : '';
      const alpha = s.alpha !== undefined ? ` opacity="${s.alpha}"` : '';
      const rule = s.evenOdd ? ' fill-rule="evenodd"' : '';
      return `<path d="${s.d}" fill="${fill}"${stroke}${alpha}${rule}/>`;
    })
    .join('');
  return (defs.size ? `<defs>${[...defs.values()].join('')}</defs>` : '') + body;
}

export function objectSvg(shapes: readonly Shape[], w = BOX, h = BOX): string {
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${shapesToSvg(shapes)}</svg>`;
}

export function placeSvg(shapes: readonly Shape[], x: number, y: number, k = 1, turn = 0): string {
  return `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''} scale(${k})">${shapesToSvg(shapes)}</g>`;
}
