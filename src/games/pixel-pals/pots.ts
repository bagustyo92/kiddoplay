import { INK, circle, mix, roundRect, shapesToSvg, type Shape } from './shapes';

/** Paint pots: the colour picker, the studio shelf and the hub card use this one jar. */

const JAR_D = 'M8.6 14H39.4V37.4A7.6 7.6 0 0 1 31.8 45H16.2A7.6 7.6 0 0 1 8.6 37.4Z';
/** Paint surface and how far it sinks when the last cell of its colour is painted. */
const FULL_Y = 18;
const DEPTH = 23;
const LABEL = { x: 24, y: 31.4, r: 9 };

const behind: Shape[] = [{ d: JAR_D, fill: '#e2ecec', stroke: INK, width: 5 }];

const front = (hex: string): Shape[] => {
  const edge = mix(hex, INK, 0.68);
  return [
    { d: JAR_D, stroke: INK, width: 2.6 },
    { d: 'M12.8 20V35', stroke: '#ffffff', width: 2.6, alpha: 0.75 },
    { d: roundRect(5, 8.6, 38, 8.6, 3.4), fill: '#f4efe6', stroke: INK, width: 2.6 },
    {
      d: 'M7.6 9.4C7.6 5.6 14.4 3.6 24 3.6S40.4 5.6 40.4 9.4C40.4 11.6 38.6 12.6 36.8 12.6V17.6A2.7 2.7 0 0 1 31.4 17.6V13.6H19.8V21A2.9 2.9 0 0 1 14 21V13.2C10.4 12.8 7.6 11.8 7.6 9.4Z',
      fill: hex,
      stroke: edge,
      width: 2.2,
    },
    { d: 'M13.4 8.2C15.8 6.8 19 6.2 22.4 6.2', stroke: '#ffffff', width: 2.2, alpha: 0.7 },
    { d: circle(LABEL.x, LABEL.y, LABEL.r), fill: '#fffdf8', stroke: INK, width: 2.2 },
  ];
};

const lid: Shape[] = [
  { d: roundRect(5, 7.4, 38, 9.8, 3.6), fill: '#d9a05c', stroke: INK, width: 2.6 },
  { d: 'M12.6 7.4V5.4A2.6 2.6 0 0 1 15.2 2.8H32.8A2.6 2.6 0 0 1 35.4 5.4V7.4Z', fill: '#e8bb7f', stroke: INK, width: 2.4 },
  { d: 'M10 10.8H24', stroke: '#ffffff', width: 2, alpha: 0.6 },
];

const TICK: Shape = { d: 'M18.8 31.6L22.6 35.4L29.6 27.8', stroke: '#0f766e', width: 3.8 };

/** Still jar with its paint at `level` (0 to 1), for scenery. */
export function potShapes(hex: string, level: number): Shape[] {
  const y = FULL_Y + DEPTH * (1 - level);
  const jar = `M10 ${y}H38V37.4A6.2 6.2 0 0 1 31.8 43.6H16.2A6.2 6.2 0 0 1 10 37.4Z`;
  return [...behind, { d: jar, fill: hex }, ...front(hex)];
}

/** Shared clip for every jar on a screen. Put it in the page once. */
export const potDefsSvg = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><clipPath id="pp-jar"><path d="${JAR_D}"/></clipPath></svg>`;

/**
 * Jar for the colour picker. CSS moves `.pp-paint` down as the colour is used, shows the brush
 * on the chosen jar and the lid with a tick on a finished one.
 */
export function potSvg(hex: string, number: number): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <g class="pp-pot-brush">${shapesToSvg([
      { d: 'M31 16L39 -9', stroke: INK, width: 8 },
      { d: 'M31 16L38.8 -8.4', stroke: '#ee6c4d', width: 3.8 },
    ])}</g>
    ${shapesToSvg(behind)}
    <g clip-path="url(#pp-jar)"><rect class="pp-paint" x="6" y="${FULL_Y}" width="36" height="32" fill="${hex}"/></g>
    ${shapesToSvg(front(hex))}
    <g class="pp-pot-lid">${shapesToSvg([...lid, TICK])}</g>
    <text class="pp-pot-num" x="${LABEL.x}" y="${LABEL.y}">${number}</text>
  </svg>`;
}

export const POT_DEPTH = DEPTH;
