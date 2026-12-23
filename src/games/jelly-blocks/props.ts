import { circle, ellipse, roundRect, type Shape } from './shapes';
import type { SpecialBlockKind } from './types';

/** Everything on the counter, the tray and the HUD that is not jelly, drawn in a 48 box. */

const INK = '#5a2338';
const SHINE = 'rgba(255,255,255,0.8)';

export const STAR_D =
  'M24 4.6C25.3 4.6 26.4 5.3 27 6.5L31.3 15.2L40.9 16.6C43.5 17 44.5 20.1 42.6 21.9L35.7 28.7L37.3 38.3C37.7 40.8 35.1 42.8 32.8 41.6L24 37L15.2 41.6C12.9 42.8 10.3 40.8 10.7 38.3L12.3 28.7L5.4 21.9C3.5 20.1 4.5 17 7.1 16.6L16.7 15.2L21 6.5C21.6 5.3 22.7 4.6 24 4.6Z';

export const STAR: Shape[] = [
  { d: STAR_D, fill: '#ffc93c', stroke: '#8a4b12', width: 2.6 },
  { d: 'M12 35.5L36.2 35.5L37 40.4C36 42 34.4 42.4 32.8 41.6L24 37L15.2 41.6C13 42.6 11 41 10.8 39Z', fill: '#f09d1f', alpha: 0.55 },
  { d: 'M12.4 20.6L18.8 19.6L21.6 13.4', stroke: SHINE, width: 3.2 },
];

export const CROWN: Shape[] = [
  {
    d: 'M7.4 14.4C5.4 12.6 2.8 14.6 3.6 17L8.4 35.6C8.8 37 10 38 11.6 38H36.4C38 38 39.2 37 39.6 35.6L44.4 17C45.2 14.6 42.6 12.6 40.6 14.4L33.4 21.2L25.8 9.6C25 8.2 23 8.2 22.2 9.6L14.6 21.2Z',
    fill: '#ffc93c',
    stroke: '#8a4b12',
    width: 2.6,
  },
  { d: 'M9.4 32H38.6', stroke: '#8a4b12', width: 2.4 },
  { d: 'M24 23.6L27.4 27L24 30.4L20.6 27Z', fill: '#e2467c', stroke: '#8a4b12', width: 1.6 },
  { d: circle(14.4, 27.4, 1.9) + circle(33.6, 27.4, 1.9), fill: '#fff3cf' },
  { d: 'M10.4 20.6L14.4 24.2', stroke: SHINE, width: 2.6 },
];

const BOMB: Shape[] = [
  { d: 'M27.6 14.8C28.6 8.6 33.8 6.4 38 10', stroke: '#c98b4a', width: 3.4 },
  { d: 'M39.4 3.4L40.8 7.2L44.9 7L42 10L43.8 13.6L39.9 12.4L36.8 15L36.9 11L33.4 8.8L37.4 7.7Z', fill: '#ffd23f', stroke: '#c2411c', width: 1.8 },
  { d: 'M20.4 13.2H29.8L30.6 18.6H19.6Z', fill: '#8a5a44', stroke: '#2b1210', width: 2.2 },
  { d: circle(23.4, 29.4, 14.2), fill: '#4a2a2a', stroke: '#2b1210', width: 2.6 },
  { d: 'M10.6 33.4C13.6 41 22 45 29.4 41.6C33.8 39.6 36.6 35.8 37.2 31.6C33.6 37 28 38.6 22.6 37.8C17.8 37 13.6 35.4 10.6 33.4Z', fill: '#331a1b' },
  { d: 'M14.4 27.4C14.8 23.4 17.6 20.6 21.4 20', stroke: SHINE, width: 3.4 },
];

const ARMS = [0, 60, 120, 180, 240, 300].map((deg) => {
  const a = (deg * Math.PI) / 180;
  const at = (r: number, side: number) => {
    const x = 24 + Math.sin(a) * r + Math.cos(a) * side;
    const y = 24 - Math.cos(a) * r + Math.sin(a) * side;
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return `M${at(0, 0)}L${at(19, 0)}M${at(16.4, -5.6)}L${at(11, 0)}L${at(16.4, 5.6)}`;
}).join('');

const SNOW: Shape[] = [
  { d: ARMS, stroke: '#1d6c9e', width: 6.6 },
  { d: ARMS, stroke: '#c9efff', width: 3 },
  { d: circle(24, 24, 3.4), fill: '#ffffff' },
];

const LOLLY: Shape[] = [
  { d: 'M27 30L36.6 44.4', stroke: INK, width: 6.2 },
  { d: 'M27 30L36.4 44', stroke: '#fff3e6', width: 3 },
  { d: circle(22, 20, 16.4), fill: '#ff8fa9', stroke: INK, width: 2.6 },
  { d: 'M22 20C22 11 34 9 37 19.4A15.2 15.2 0 0 1 28 33.8C33 25 27 20 22 20Z', fill: '#ffd84d' },
  { d: 'M22 20C30 23 27 35 17.4 34.4A15.2 15.2 0 0 1 7.4 24C15 30 21 26 22 20Z', fill: '#6fd3a0' },
  { d: 'M22 20C17 27 6 22 7.2 15.6A15.2 15.2 0 0 1 17.8 5.4C11 13 16 20 22 20Z', fill: '#79cdf5' },
  { d: circle(22, 20, 3), fill: '#ffffff' },
  { d: 'M10.4 14.4C12.2 10.8 15.2 8.8 18.8 8.4', stroke: SHINE, width: 2.8 },
];

export const EMBLEMS: Record<Exclude<SpecialBlockKind, 'none'>, Shape[]> = {
  star: STAR,
  bomb: BOMB,
  snow: SNOW,
  wildcard: LOLLY,
};

export const RAINBOW: Shape[] = [
  { d: 'M7 37A17 17 0 0 1 41 37', stroke: INK, width: 17 },
  { d: 'M3.4 37A20.6 20.6 0 0 1 44.6 37', stroke: '#ff6f91', width: 4.4 },
  { d: 'M7.4 37A16.6 16.6 0 0 1 40.6 37', stroke: '#ffc93c', width: 4.4 },
  { d: 'M11.4 37A12.6 12.6 0 0 1 36.6 37', stroke: '#5fd39a', width: 4.4 },
  { d: 'M14.6 37A9.4 9.4 0 0 1 33.4 37', stroke: '#5fb9f0', width: 3.4 },
  {
    d: 'M4.6 43.4A5.4 5.4 0 0 1 3.4 33A6.2 6.2 0 0 1 14.6 32A5.6 5.6 0 0 1 16.6 43.4ZM31.4 43.4A5.6 5.6 0 0 1 33.4 32A6.2 6.2 0 0 1 44.6 33A5.4 5.4 0 0 1 43.4 43.4Z',
    fill: '#fff8ee',
    stroke: INK,
    width: 2.2,
  },
];

export const POPPER: Shape[] = [
  { d: 'M29 14C31 9 29 6 26.6 3.4M35 19C39 17.6 42 19 44.4 21.6M32 16.4C35.6 13 36.6 9.4 41.4 8.4', stroke: '#e2467c', width: 2.8 },
  { d: circle(20, 7.6, 2.4) + circle(43.2, 30, 2.4), fill: '#3fbfa8' },
  { d: circle(36, 4.6, 2.2) + circle(38.6, 25.4, 2), fill: '#ffc93c' },
  { d: 'M17.6 15.4C22.6 17.4 30.4 25.2 32.6 30.4L6.8 42.6C5 43.4 4.2 42.6 5 40.8Z', fill: '#ffd84d', stroke: INK, width: 2.6 },
  { d: 'M13.6 24.6L22.8 35M9.6 32.6L15.4 38.8', stroke: '#e2467c', width: 3.6 },
  { d: 'M17 15C19 12.6 25 16 29.4 20.4C33.8 24.8 36 30 33.2 31.2C30.6 32.2 26 29.2 22.2 25.4C18.4 21.6 15.4 17.2 17 15Z', fill: '#b8326b', stroke: INK, width: 2.4 },
];

/** Three jelly layers and a cherry: the drawing for a chain of clears. */
export const LAYER_CAKE: Shape[] = [
  { d: 'M26 9C27 5.4 29.6 3.6 33 3.4', stroke: '#4f8a38', width: 2.4 },
  { d: circle(24, 11.6, 4.8), fill: '#e2385f', stroke: INK, width: 2.2 },
  { d: roundRect(14.6, 14.6, 18.8, 10, 4), fill: '#7fe0a3', stroke: INK, width: 2.4 },
  { d: roundRect(9.6, 23.6, 28.8, 10.4, 4), fill: '#ffd84d', stroke: INK, width: 2.4 },
  { d: roundRect(4.4, 33.2, 39.2, 11.2, 4.4), fill: '#ff8fa9', stroke: INK, width: 2.4 },
  { d: 'M18.6 18.4H26M13.8 27.4H26M9 37.2H24', stroke: SHINE, width: 2.4 },
];

/** Helper's glove, finger down: the hint button and the hint on the tray are the same hand. */
export const HAND: Shape[] = [
  {
    d: 'M12.6 11.6H35.4V19.6C38.6 20 40.4 22.4 39.8 25.4C39.2 28.6 36.8 30 34.2 29.8C33 32.6 30.6 33.8 27.8 33.2C27.2 33.8 26.4 34.2 25.4 34.4V41.6A4.3 4.3 0 0 1 16.8 41.6V29.4L10.4 24.6C7.4 22 8 18.4 10.6 17.6C11.4 17.4 12 17.4 12.6 17.8Z',
    fill: '#ffffff',
    stroke: INK,
    width: 2.6,
  },
  { d: 'M25.4 33.6V26M31 32.4C32.4 30.6 32.4 28.6 31.6 26.6M36 28.8C36.8 27 36.6 25.2 35.6 23.6', stroke: INK, width: 2 },
  { d: 'M20.4 32V39', stroke: '#e6d3dc', width: 2.2 },
  { d: roundRect(10.4, 3.6, 27.2, 9.4, 3.6), fill: '#e2467c', stroke: INK, width: 2.6 },
  { d: 'M15 7H24.4', stroke: '#ffb3cc', width: 2.4 },
];

/** Kitchen timer. `share` of the dial is filled, so a longer game looks longer. */
export function timerShapes(share: number): Shape[] {
  const a = share * Math.PI * 2;
  const x = 24 + Math.sin(a) * 11.6;
  const y = 27 - Math.cos(a) * 11.6;
  const wedge =
    share >= 0.999
      ? circle(24, 27, 11.6)
      : `M24 27V15.4A11.6 11.6 0 ${share > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`;
  return [
    { d: 'M10.2 11.6L6.8 8.2M37.8 11.6L41.2 8.2', stroke: INK, width: 5.4 },
    { d: roundRect(18.6, 2.6, 10.8, 6.4, 2.6), fill: '#e2467c', stroke: INK, width: 2.4 },
    { d: 'M24 9V12', stroke: INK, width: 4 },
    { d: circle(24, 27, 17), fill: '#e2467c', stroke: INK, width: 2.6 },
    { d: circle(24, 27, 12.4), fill: '#fffaf2', stroke: INK, width: 2 },
    { d: wedge, fill: '#3fbfa8' },
    { d: `M24 27L${(24 + Math.sin(a) * 9).toFixed(2)} ${(27 - Math.cos(a) * 9).toFixed(2)}`, stroke: INK, width: 2.8 },
    { d: circle(24, 27, 2.4), fill: INK },
  ];
}

/* The three speed animals share one 64 x 48 box, one ink and one walking line at y = 43. */
const COAT = '#4a2730';
const EYE = (x: number, y: number): Shape[] => [
  { d: ellipse(x, y, 1.9, 2.4), fill: '#2b1218' },
  { d: circle(x + 0.7, y - 0.9, 0.7), fill: '#ffffff' },
];

const TURTLE: Shape[] = [
  { d: 'M9 34L3.4 37.4L10.4 38.6Z', fill: '#8fd36c', stroke: COAT, width: 2.4 },
  { d: 'M13 35H23V41A2.6 2.6 0 0 1 20.4 43.4H15.6A2.6 2.6 0 0 1 13 41ZM35 35H45V41A2.6 2.6 0 0 1 42.4 43.4H37.6A2.6 2.6 0 0 1 35 41Z', fill: '#8fd36c', stroke: COAT, width: 2.4 },
  { d: 'M44 35C46.4 31 45.2 27 46 22.6C47 17.4 51.4 14.6 55.6 16C60.2 17.4 62 22 60.4 26C59 29.4 55.4 30.4 53.6 32.4C52 34.4 51.4 37 48 37.6Z', fill: '#8fd36c', stroke: COAT, width: 2.4 },
  { d: 'M7.4 33.4C7.4 18.4 16.6 8.6 28 8.6C39.4 8.6 48.6 18.4 48.6 33.4Z', fill: '#3f9e6b', stroke: COAT, width: 2.4 },
  { d: 'M28 14.4L35.4 18.8V27L28 31.4L20.6 27V18.8Z', fill: '#79c98a', stroke: '#24694a', width: 2 },
  { d: 'M35.4 18.8L41.2 16.6M35.4 27L42.6 31.8M20.6 18.8L14.8 16.6M20.6 27L13.4 31.8M28 14.4V9.8', stroke: '#24694a', width: 2 },
  { d: 'M8 32.2H48.2A3 3 0 0 1 48.2 38H8A3 3 0 0 1 8 32.2Z', fill: '#ffd98a', stroke: COAT, width: 2.4 },
  { d: 'M55.4 26.6C57 27 58.4 26.4 59.4 25.2', stroke: COAT, width: 1.9 },
  ...EYE(54.4, 21.4),
];

const RABBIT: Shape[] = [
  { d: circle(9.4, 29.4, 5.2), fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: 'M40 15.4C32.6 12 27.4 6.4 28.4 3.2C29.6 .4 38 4 44 12.4Z', fill: '#ffe3ea', stroke: COAT, width: 2.4 },
  { d: 'M44.6 14.4C39.4 7.4 38 .8 41 -.4C44.2 -1.4 49.4 5.4 50.4 13.6Z', fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: 'M44.6 10.8C42.4 7.4 41.4 4.6 41.8 3C43.8 4 46 7.2 46.8 10.6Z', fill: '#ff9dbd' },
  { d: 'M38 32L47.6 38.4C50 40 48.6 43.4 45.8 43C41 42.4 36.4 40.4 33 36.6Z', fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: 'M10.8 33.6C9.6 23.4 17.4 16.4 28 16.8C33.6 17 37.8 19.4 41.4 23L42 32.4C38.6 37.6 31 39.8 23 39.6C15.6 39.4 11.4 38 10.8 33.6Z', fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: 'M50.4 12.2C56.6 12.6 61 17 60.8 22C60.6 27.4 55.6 30.6 49.6 30.4C43.6 30.2 39 27 39 21.6C39 16.2 44 11.8 50.4 12.2Z', fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: 'M12.4 35C13.4 29.4 21.4 28 26 32C29 34.6 28 38.4 24.6 39L31.6 39.6C34.8 40 34.4 43.6 31.4 43.6H18.4C14 43.6 11.6 39.4 12.4 35Z', fill: '#ffffff', stroke: COAT, width: 2.4 },
  { d: ellipse(48.4, 25.4, 2.9, 1.9), fill: '#ff9dbd' },
  { d: 'M58.6 20.6L61.6 21.2L60 23.6Z', fill: '#e2467c' },
  { d: 'M59 24.4C57.8 26 56 26.2 54.6 25.6', stroke: COAT, width: 1.8 },
  ...EYE(53.2, 19.6),
];

const SPOTS = [[17, 24.6], [23.4, 21.4], [24, 28.4], [30.4, 24.4], [36.8, 22], [36.6, 28.6], [12.6, 29.6]]
  .map(([x, y]) => ellipse(x, y, 2.1, 1.7))
  .join('');

const LEOPARD: Shape[] = [
  { d: 'M11 26C5.4 25 1.8 20.8 2.6 15.6C3.2 11.8 7 9.6 9.8 11.6', stroke: COAT, width: 7.4 },
  { d: 'M11 26C5.4 25 1.8 20.8 2.6 15.6C3.2 11.8 7 9.6 9.8 11.6', stroke: '#ffb84d', width: 3 },
  { d: 'M13.4 27L4.4 38.6C2.6 41 5 43.8 7.6 42.6L21 34.6ZM40 27.4L52.4 37.4C55 39.4 53.4 43 50.4 42.4L35 35.4Z', fill: '#f0a23a', stroke: COAT, width: 2.4 },
  { d: 'M17.4 29L13 39.6C12 42.2 14 44.6 16.6 43.6C21 41.6 25 38 27.4 32ZM30.6 31C35 37.4 38.6 41 43.4 43.8C46 45 48 42.2 46.4 40L38.4 28.4Z', fill: '#ffb84d', stroke: COAT, width: 2.4 },
  { d: 'M8.6 26.4C9.4 19.4 17 16.6 25.4 17.2C32.4 17.6 37.6 16.4 43 17.2L46 28.4C41.4 33.6 34.4 32.4 28.6 32.4C22.4 32.6 18.6 36 13 34.4C9.6 33.4 8.2 30 8.6 26.4Z', fill: '#ffb84d', stroke: COAT, width: 2.4 },
  { d: SPOTS, fill: '#8a4a22' },
  { d: circle(43.6, 9.6, 4), fill: '#ffb84d', stroke: COAT, width: 2.4 },
  { d: circle(43.8, 9.8, 1.6), fill: '#8a4a22' },
  { d: 'M51.6 7.8C57.4 8 61.8 12 61.8 17C61.8 22.4 57.2 25.8 51.4 25.8C45.4 25.8 41 22.4 41 17C41 11.6 45.6 7.6 51.6 7.8Z', fill: '#ffb84d', stroke: COAT, width: 2.4 },
  { d: ellipse(57.4, 20.4, 4.4, 3.4), fill: '#fff3df' },
  { d: 'M58.6 17.4L62.2 18L60 20.4Z', fill: '#2b1218' },
  { d: 'M59.8 21.4C58.6 23 56.8 23 55.6 22.2', stroke: COAT, width: 1.8 },
  { d: ellipse(46.2, 12.8, 1.5, 1.2) + ellipse(50.6, 10.8, 1.5, 1.1) + ellipse(45, 17.4, 1.3, 1.1), fill: '#8a4a22' },
  ...EYE(53, 16.4),
];

export const SPEED_ANIMALS = { slow: TURTLE, medium: RABBIT, fast: LEOPARD } as const;

/* Studio counter */
export const CUPCAKE: Shape[] = [
  { d: 'M9.4 27H38.6L34.8 42.4C34.4 44 33.2 45 31.6 45H16.4C14.8 45 13.6 44 13.2 42.4Z', fill: '#79c9c0', stroke: INK, width: 2.6 },
  { d: 'M16.6 30L18.8 43M24 30V43M31.4 30L29.2 43', stroke: '#3f958d', width: 2.4 },
  { d: 'M9 29.6C4.4 28.6 3.8 22 9.6 20.8C9 15.4 14 13.4 16.4 14.6C16.4 10 21 8 24 8C28.6 8 32 11 31.6 14.6C35.6 13.4 39.4 16.6 38.4 20.8C44.2 22 43.6 28.6 39 29.6C36 31.4 33 28.8 30 30C27 31.4 21 31.4 18 30C15 28.8 12 31.4 9 29.6Z', fill: '#ffb6cd', stroke: INK, width: 2.6 },
  { d: 'M12.4 21.4C19 24.4 30 24 36 20.6M17.4 15.2C21.4 17.4 27.4 17 31 14.6', stroke: '#e87fa5', width: 2.4 },
  { d: circle(24, 7.6, 4), fill: '#e2385f', stroke: INK, width: 2.2 },
  { d: 'M10.6 24.6C11 23.4 12 22.8 13 22.8', stroke: SHINE, width: 2.6 },
];

export const MACARON: Shape[] = [
  { d: 'M7 32.6C6 39 14 41.6 24 41.6C34 41.6 42 39 41 32.6Z', fill: '#a98be8', stroke: INK, width: 2.6 },
  { d: 'M8.6 24.4H39.4C43 24.4 43 32.8 39.4 32.8H8.6C5 32.8 5 24.4 8.6 24.4Z', fill: '#fff3e2', stroke: INK, width: 2.4 },
  { d: 'M6.6 23.4C6.6 12.6 13.6 7.4 24 7.4C34.4 7.4 41.4 12.6 41.4 23.4C41.4 26.8 38.6 26.6 36.6 25.4C34.8 27.4 32.4 27 30.6 25.4C28.6 27.4 26 27.2 24 25.4C22 27.2 19.4 27.4 17.4 25.4C15.6 27 13.2 27.4 11.4 25.4C9.4 26.6 6.6 26.8 6.6 23.4Z', fill: '#c4a9f7', stroke: INK, width: 2.6 },
  { d: 'M12 18.4C13 14.6 16 12.2 20 11.6', stroke: SHINE, width: 3 },
];

export const COOKIE: Shape[] = [
  { d: 'M24 5C28 5 30 7 31 9.6C32 13 35 14 37.6 13.4C41 16.6 43 20.4 43 24.6C43 35 34.6 43 24 43C13.4 43 5 34.6 5 24C5 13.4 13.4 5 24 5Z', fill: '#e9b06a', stroke: INK, width: 2.6 },
  { d: 'M7.6 28.6C10.4 37 17 40.6 24.6 40.6C32 40.6 38 36.4 40.2 30.6C40.6 38 32.6 42.6 24 42.6C14.6 42.6 8.4 36.4 7.6 28.6Z', fill: '#cf8d45' },
  { d: circle(16.4, 17.4, 3.2) + circle(27.4, 19.6, 2.8) + circle(17.4, 29.6, 2.9) + circle(31.4, 30, 3.2) + circle(24.4, 36, 2) + circle(37, 22.4, 2), fill: '#6b3a26' },
];

export const STRAWBERRY: Shape[] = [
  { d: 'M24 14C31 9.4 41.4 12.4 41 21.6C40.6 31 31.6 41.6 24 44.2C16.4 41.6 7.4 31 7 21.6C6.6 12.4 17 9.4 24 14Z', fill: '#f0486a', stroke: INK, width: 2.6 },
  { d: ellipse(17, 23.4, 1.2, 1.8) + ellipse(24, 27.4, 1.2, 1.8) + ellipse(31.4, 23.4, 1.2, 1.8) + ellipse(20, 33, 1.2, 1.8) + ellipse(28.4, 33.4, 1.2, 1.8), fill: '#ffe08a' },
  { d: 'M24 15.6C20 19.4 14.6 18.4 12.4 14C16.4 10.6 20.6 10.4 24 12.4C27.4 10.4 31.6 10.6 35.6 14C33.4 18.4 28 19.4 24 15.6Z', fill: '#66bd63', stroke: INK, width: 2.4 },
  { d: 'M24 12.6C24 9.4 25 6.4 27.4 4.6', stroke: '#3c7d3c', width: 3 },
  { d: 'M11.4 25C11 22.6 11.8 20.6 13 19.6', stroke: SHINE, width: 2.8 },
];

export const PIPING_BAG: Shape[] = [
  { d: 'M19.4 11C16 8 13.4 4.4 15.6 2.8C18 1.2 20.6 5 24 5C27.4 5 30 1.2 32.4 2.8C34.6 4.4 32 8 28.6 11Z', fill: '#ffd0df', stroke: INK, width: 2.4 },
  { d: 'M17.4 10.4H30.6C38.6 13 40.4 19.6 37.4 25C35 29.2 31 32 28.6 35.4H19.4C17 32 13 29.2 10.6 25C7.6 19.6 9.4 13 17.4 10.4Z', fill: '#ff9dbd', stroke: INK, width: 2.6 },
  { d: 'M19.4 12.6C15.6 17.4 17.4 26 21.6 33M28.6 12.6C32.4 17.4 30.6 26 26.4 33', stroke: '#e2678f', width: 2.6 },
  { d: 'M13 20.4C13 17.4 14 15.6 15.6 14.4', stroke: SHINE, width: 2.8 },
  { d: 'M18.8 35H29.2L26.4 42.4H21.6Z', fill: '#c9d3de', stroke: INK, width: 2.4 },
  { d: 'M21 43C18.6 44.6 20.4 47 24 47C27.6 47 29.4 44.6 27 43Z', fill: '#fffaf0', stroke: INK, width: 2 },
];

export const WHISK: Shape[] = [
  { d: 'M24 29.4C8.4 25.4 9 3.6 24 3.6C39 3.6 39.6 25.4 24 29.4M24 29.4C16.4 22 17 3.6 24 3.6C31 3.6 31.6 22 24 29.4M24 29.4V3.6', stroke: INK, width: 4.6 },
  { d: 'M24 29.4C8.4 25.4 9 3.6 24 3.6C39 3.6 39.6 25.4 24 29.4M24 29.4C16.4 22 17 3.6 24 3.6C31 3.6 31.6 22 24 29.4M24 29.4V3.6', stroke: '#dbe4ec', width: 2 },
  { d: roundRect(20.4, 28, 7.2, 18.4, 3.4), fill: '#3fbfa8', stroke: INK, width: 2.6 },
  { d: 'M23 32.4V40', stroke: SHINE, width: 2 },
];
