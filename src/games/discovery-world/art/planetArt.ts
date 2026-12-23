import { paintEarth } from './earthArt';
import { c, g, l, p } from './pen';

/**
 * One look per planet, read by both the tray icon (SVG) and the 3D sphere texture (canvas), so a
 * child finds the same planet in both places. Heights run from the north pole (0) to the south
 * pole (1); `lon` is the share of a full turn, with 0.5 facing the viewer in the icon.
 */
export interface PlanetLook {
  base: string;
  edge: string;
  /** [top, bottom, colour] stripes around the planet. */
  bands: ReadonlyArray<readonly [number, number, string]>;
  /** [lon, height, half-width, half-height, colour] ovals such as storms and dark plains. */
  spots: ReadonlyArray<readonly [number, number, number, number, string]>;
  /** [lon, height, size] pits with a lit rim. */
  craters: ReadonlyArray<readonly [number, number, number]>;
  craterFill?: string;
  craterRim?: string;
  ring?: { inner: string; outer: string; gap: string; tilt: number; wide: boolean };
}

export type PlanetLookId =
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'moon';

export const PLANET_LOOKS: Record<PlanetLookId, PlanetLook> = {
  mercury: {
    base: '#A69C92',
    edge: '#5A5049',
    bands: [],
    spots: [
      [0.62, 0.3, 0.1, 0.09, '#8F857C'],
      [0.18, 0.6, 0.12, 0.1, '#8F857C'],
      [0.88, 0.55, 0.09, 0.08, '#B8AEA3'],
    ],
    craters: [
      [0.42, 0.36, 0.05], [0.56, 0.58, 0.062], [0.4, 0.68, 0.034], [0.63, 0.4, 0.028], [0.5, 0.24, 0.026],
      [0.08, 0.35, 0.05], [0.2, 0.62, 0.044], [0.28, 0.28, 0.03], [0.76, 0.66, 0.05], [0.9, 0.38, 0.042],
      [0.94, 0.7, 0.03], [0.14, 0.78, 0.03],
    ],
    craterFill: '#7C726A',
    craterRim: '#D0C7BC',
  },
  venus: {
    base: '#EFC266',
    edge: '#8A5C14',
    bands: [
      [0, 0.14, '#F6DDA0'], [0.24, 0.34, '#DFA547'], [0.44, 0.5, '#F8DC97'], [0.58, 0.7, '#D9993D'],
      [0.8, 0.86, '#F6D68C'],
    ],
    spots: [
      [0.4, 0.4, 0.1, 0.03, '#FBE8B5'], [0.62, 0.55, 0.12, 0.03, '#FBE8B5'], [0.1, 0.5, 0.12, 0.03, '#FBE8B5'],
      [0.85, 0.36, 0.1, 0.028, '#FBE8B5'],
    ],
    craters: [],
  },
  earth: {
    base: '#2F8FD0',
    edge: '#12466E',
    bands: [[0, 0.09, '#F4FAFC'], [0.92, 1, '#F4FAFC']],
    spots: [
      [0.36, 0.33, 0.085, 0.12, '#58B35A'], [0.45, 0.62, 0.06, 0.16, '#58B35A'], [0.62, 0.36, 0.09, 0.13, '#58B35A'],
      [0.66, 0.55, 0.055, 0.12, '#D8BE74'],
    ],
    craters: [],
  },
  mars: {
    base: '#D2603A',
    edge: '#7A2A14',
    bands: [[0, 0.08, '#FBEFE6'], [0.94, 1, '#FBEFE6']],
    spots: [
      [0.44, 0.44, 0.11, 0.05, '#A84527'], [0.6, 0.6, 0.12, 0.07, '#B24D2C'], [0.4, 0.72, 0.07, 0.05, '#E58A5F'],
      [0.12, 0.46, 0.13, 0.06, '#A84527'], [0.86, 0.6, 0.12, 0.06, '#B24D2C'], [0.76, 0.34, 0.07, 0.05, '#E58A5F'],
    ],
    craters: [[0.55, 0.34, 0.034], [0.2, 0.66, 0.03], [0.9, 0.4, 0.028]],
    craterFill: '#8F3A20',
    craterRim: '#EE9D75',
  },
  jupiter: {
    base: '#EBCDA4',
    edge: '#7F4E26',
    bands: [
      [0, 0.1, '#C79A6D'], [0.18, 0.25, '#D9A874'], [0.31, 0.42, '#B9703F'], [0.46, 0.5, '#F7E7CB'],
      [0.55, 0.65, '#C07D4B'], [0.72, 0.77, '#D9A874'], [0.88, 1, '#B98A60'],
    ],
    spots: [
      [0.58, 0.68, 0.075, 0.06, '#F3DBB7'], [0.58, 0.68, 0.058, 0.044, '#C9472B'], [0.12, 0.36, 0.05, 0.02, '#E9C79C'],
      [0.34, 0.6, 0.05, 0.018, '#EED2AC'], [0.86, 0.6, 0.06, 0.018, '#EED2AC'],
    ],
    craters: [],
  },
  saturn: {
    base: '#EBCB82',
    edge: '#86602A',
    bands: [
      [0, 0.12, '#C9A05A'], [0.24, 0.32, '#F6E1AE'], [0.4, 0.5, '#D3A95F'], [0.58, 0.64, '#F6E1AE'], [0.74, 0.82, '#CDA159'],
    ],
    spots: [],
    craters: [],
    ring: { inner: '#D7B06A', outer: '#F4DDA6', gap: '#8C6A34', tilt: -16, wide: true },
  },
  uranus: {
    base: '#8FDCE0',
    edge: '#2B7480',
    bands: [[0, 0.16, '#C6F1F0'], [0.42, 0.5, '#7BCDD4'], [0.72, 0.8, '#A7E6E8']],
    spots: [[0.42, 0.3, 0.05, 0.02, '#E4FAF9']],
    craters: [],
    ring: { inner: '#C5E9EC', outer: '#C5E9EC', gap: '#5FA3AE', tilt: 72, wide: false },
  },
  neptune: {
    base: '#3A66D4',
    edge: '#182F78',
    bands: [[0, 0.12, '#294BAA'], [0.3, 0.36, '#5E8BEA'], [0.6, 0.68, '#2C50B6'], [0.84, 1, '#2A4AA6']],
    spots: [
      [0.42, 0.5, 0.075, 0.05, '#223F94'], [0.46, 0.42, 0.06, 0.012, '#DCE8FF'], [0.62, 0.62, 0.05, 0.012, '#DCE8FF'],
      [0.9, 0.46, 0.06, 0.012, '#DCE8FF'],
    ],
    craters: [],
  },
  moon: {
    base: '#D5D6DA',
    edge: '#62666F',
    bands: [],
    spots: [
      [0.43, 0.36, 0.07, 0.1, '#B2B5BD'], [0.57, 0.44, 0.06, 0.08, '#B9BCC4'], [0.5, 0.62, 0.05, 0.06, '#B9BCC4'],
      [0.05, 0.5, 0.09, 0.1, '#BFC2C9'],
    ],
    craters: [
      [0.6, 0.68, 0.036], [0.38, 0.6, 0.03], [0.5, 0.26, 0.024], [0.16, 0.36, 0.04], [0.82, 0.62, 0.045], [0.9, 0.3, 0.03],
    ],
    craterFill: '#A2A6AF',
    craterRim: '#F1F2F4',
  },
};

const DEG = Math.PI / 180;

/** Flat disc of the planet, centred on 0,0. Only the near side is drawn. */
function planetDiscSvg(id: PlanetLookId, radius: number, outline = 2.2): string {
  const look = PLANET_LOOKS[id];
  const chord = (h: number): [number, number] => {
    const y = -Math.cos(h * Math.PI) * radius;
    return [Math.sqrt(Math.max(0, radius * radius - y * y)), y];
  };
  const n = (v: number): string => v.toFixed(1);
  const bands = look.bands
    .map(([top, bottom, colour]) => {
      const [x0, y0] = chord(top);
      const [x1, y1] = chord(bottom);
      return p(
        `M${n(-x0)} ${n(y0)} A${radius} ${radius} 0 0 0 ${n(-x1)} ${n(y1)} L${n(x1)} ${n(y1)} A${radius} ${radius} 0 0 0 ${n(x0)} ${n(y0)} Z`,
        colour
      );
    })
    .join('');
  const near = (lon: number): boolean => Math.abs(lon - 0.5) < 0.19;
  const at = (lon: number, h: number): [number, number, number] => {
    const angle = (lon - 0.5) * 360 * DEG;
    const ringRadius = Math.sin(h * Math.PI) * radius;
    return [Math.sin(angle) * ringRadius, -Math.cos(h * Math.PI) * radius, Math.cos(angle)];
  };
  const spots = look.spots
    .filter(([lon]) => near(lon))
    .map(([lon, h, w, tall, colour]) => {
      const [x, y, facing] = at(lon, h);
      const rx = w * 5.2 * radius * facing;
      const ry = tall * 2.6 * radius;
      const fit = Math.min(1, (radius * 1.08 - Math.hypot(x, y)) / Math.max(rx, ry));
      return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx * fit)}" ry="${n(ry * fit)}" fill="${colour}"/>`;
    })
    .join('');
  const craters = look.craters
    .filter(([lon]) => near(lon))
    .map(([lon, h, size]) => {
      const [x, y] = at(lon, h);
      const rr = size * 3.4 * radius;
      return c(+n(x), +n(y), +n(rr), look.craterFill ?? look.edge, look.craterRim, +n(rr * 0.32));
    })
    .join('');
  const shine = l(
    `M${n(-radius * 0.62)} ${n(-radius * 0.38)} A${n(radius * 0.74)} ${n(radius * 0.74)} 0 0 1 ${n(-radius * 0.2)} ${n(-radius * 0.7)}`,
    'rgba(255,255,255,.7)',
    +n(radius * 0.14)
  );
  return c(0, 0, radius, look.base) + bands + spots + craters + shine + c(0, 0, radius, 'none', look.edge, outline);
}

/** The planet with its ring, if it has one: the far half behind the disc, the near half in front. */
export function planetSvg(id: PlanetLookId, radius: number, outline = 2.2): string {
  const ring = PLANET_LOOKS[id].ring;
  if (!ring) return planetDiscSvg(id, radius, outline);
  const rx = radius * (ring.wide ? 1.82 : 1.5);
  const ry = rx * (ring.wide ? 0.3 : 0.22);
  const width = radius * (ring.wide ? 0.4 : 0.14);
  const half = (sweep: 0 | 1): string => {
    const d = `M${-rx} 0 A${rx} ${ry} 0 0 ${sweep} ${rx} 0`;
    const edge = PLANET_LOOKS[id].edge;
    return l(d, edge, width + outline * 1.6) + l(d, ring.outer, width) + (ring.wide ? l(d, ring.gap, width * 0.16) : '');
  };
  return g(`rotate(${ring.tilt})`, half(1)) + planetDiscSvg(id, radius, outline) + g(`rotate(${ring.tilt})`, half(0));
}

/** Paints the same look on a wrap-around map for a sphere. */
export function paintPlanetMap(ctx: CanvasRenderingContext2D, id: PlanetLookId, w: number, h: number): void {
  if (id === 'earth') {
    paintEarth(ctx, 'summer', w, h);
    return;
  }
  const look = PLANET_LOOKS[id];
  ctx.fillStyle = look.base;
  ctx.fillRect(0, 0, w, h);
  look.bands.forEach(([top, bottom, colour], band) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    const swell = (x: number, phase: number): number =>
      Math.sin((x / w) * Math.PI * 2 * 5 + phase) * h * 0.008 + Math.sin((x / w) * Math.PI * 2 * 11 + phase * 2) * h * 0.004;
    ctx.moveTo(0, top * h);
    for (let x = 0; x <= w; x += w / 64) ctx.lineTo(x, top * h + (top === 0 ? 0 : swell(x, band)));
    for (let x = w; x >= 0; x -= w / 64) ctx.lineTo(x, bottom * h + (bottom === 1 ? 0 : swell(x, band + 1.7)));
    ctx.fill();
  });
  // Ovals near the seam are drawn twice, so the map wraps without a cut.
  const wrapped = (lon: number, draw: (x: number) => void): void => {
    draw(lon * w);
    if (lon < 0.2) draw((lon + 1) * w);
    if (lon > 0.8) draw((lon - 1) * w);
  };
  for (const [lon, height, rx, ry, colour] of look.spots) {
    wrapped(lon, (x) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.ellipse(x, height * h, rx * w, ry * h, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  for (const [lon, height, size] of look.craters) {
    // Circles on the map are squeezed towards the poles, so widen them back.
    const stretch = 1 / Math.max(0.35, Math.sin(height * Math.PI));
    wrapped(lon, (x) => {
      const rr = size * h * 1.15;
      ctx.fillStyle = look.craterRim ?? look.base;
      ctx.beginPath();
      ctx.ellipse(x, height * h, rr * 1.24 * stretch, rr * 1.24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = look.craterFill ?? look.edge;
      ctx.beginPath();
      ctx.ellipse(x + rr * 0.12, height * h + rr * 0.12, rr * stretch, rr, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}
