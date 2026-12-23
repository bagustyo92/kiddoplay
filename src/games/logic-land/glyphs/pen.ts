/**
 * Short hands for the 100 x 100 toy pictures. Every picture is a filled silhouette with one darker
 * outline. No gradients or ids inside a picture, so it can live in a shared <symbol>.
 */
const line = (color?: string, width = 4): string =>
  color ? ` stroke="${color}" stroke-width="${width}"` : '';

export const p = (d: string, fill: string, stroke?: string, width?: number): string =>
  `<path d="${d}" fill="${fill}"${line(stroke, width)}/>`;

/** A line with no fill. */
export const l = (d: string, color: string, width = 4): string =>
  `<path d="${d}" fill="none"${line(color, width)}/>`;

export const c = (x: number, y: number, r: number, fill: string, stroke?: string, width?: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${line(stroke, width)}/>`;

export const e = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  stroke?: string,
  width?: number,
  turn = 0
): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${line(stroke, width)}${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;

export const r = (
  x: number,
  y: number,
  w: number,
  h: number,
  round: number,
  fill: string,
  stroke?: string,
  width?: number
): string => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"${line(stroke, width)}/>`;

export const g = (transform: string, ...parts: string[]): string =>
  `<g transform="${transform}">${parts.join('')}</g>`;

/** Mirrors a picture part around x = 50. */
export const flip = (part: string): string => g('translate(100 0) scale(-1 1)', part);

const INK = '#1F2A3A';

export const eye = (x: number, y: number, size = 4.6): string =>
  c(x, y, size, INK) + c(x - size * 0.32, y - size * 0.36, size * 0.36, '#FFFFFF');

export const eyes = (x1: number, x2: number, y: number, size?: number): string =>
  eye(x1, y, size) + eye(x2, y, size);

export const shine = (x: number, y: number, rx = 7, ry = 3.6, turn = -30, alpha = 0.6): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#FFFFFF" opacity="${alpha}" transform="rotate(${turn} ${x} ${y})"/>`;

/** Five or more pointed star, ready for a `d` attribute. */
export function starPath(cx: number, cy: number, outer: number, inner = outer * 0.5, points = 5): string {
  const at = (i: number): string => {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rad = i % 2 ? inner : outer;
    return `${(cx + Math.cos(a) * rad).toFixed(1)} ${(cy + Math.sin(a) * rad).toFixed(1)}`;
  };
  return `M${Array.from({ length: points * 2 }, (_, i) => at(i)).join('L')}Z`;
}
