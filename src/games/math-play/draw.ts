/** Small SVG brush set shared by the toys, the classroom props, the stickers and the icons. */

/** One closed silhouette: fill, then shading inside it, then the outline on top of both. */
export function solid(d: string, fill: string, ink: string, ...inside: string[]): string {
  return `<path d="${d}" fill="${fill}"/>${inside.join('')}<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round"/>`;
}

export const tone = (d: string, fill: string, opacity = 1): string =>
  `<path d="${d}" fill="${fill}"${opacity < 1 ? ` fill-opacity="${opacity}"` : ''}/>`;

export const line = (d: string, color: string, width: number): string =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const shine = (d: string, width: number, opacity = 0.7): string =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round"/>`;

export const eye = (x: number, y: number, r = 3): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#232B30"/><circle cx="${x + r * 0.32}" cy="${y - r * 0.38}" r="${r * 0.36}" fill="#fff"/>`;

export const disc = (x: number, y: number, r: number, fill: string, ink = '', width = 2.4): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${ink ? ` stroke="${ink}" stroke-width="${width}"` : ''}/>`;

export const box = (x: number, y: number, w: number, h: number, r: number, fill: string, ink = '', width = 2.4): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${ink ? ` stroke="${ink}" stroke-width="${width}"` : ''}/>`;

export const at = (x: number, y: number, art: string, scale = 1, turn = 0): string =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${scale !== 1 ? ` scale(${scale})` : ''}">${art}</g>`;

/** Mixes a hex colour towards another. Lets one paint colour give its own shade and outline. */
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
