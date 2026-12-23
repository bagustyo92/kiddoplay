/** Tiny SVG string helpers. `s` is the outline colour, `w` its width. */
const edge = (s?: string, w = 2.2): string => (s ? ` stroke="${s}" stroke-width="${w}"` : '');

export const p = (d: string, fill: string, s?: string, w?: number): string =>
  `<path d="${d}" fill="${fill}"${edge(s, w)}/>`;

export const l = (d: string, s: string, w = 2.4): string =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;

export const c = (x: number, y: number, radius: number, fill: string, s?: string, w?: number): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"${edge(s, w)}/>`;

export const e = (
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  s?: string,
  w?: number
): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${edge(s, w)}/>`;

export const r = (
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fill: string,
  s?: string,
  w?: number
): string =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}"${edge(s, w)}/>`;

export const g = (transform: string, ...children: string[]): string =>
  `<g transform="${transform}">${children.join('')}</g>`;
