import { circle, ellipse, mix, type Shape } from './shapes';
import type { FruitKind, PowerUpKind, WorldId } from './types';

/**
 * Every object on the map, playfield and HUD, drawn in a 48 box. Playfield objects are centred
 * on (24, 25) and BODY units wide, so a sprite scaled to `radius / BODY` has the engine's size.
 */
export const BODY = 18;
export const CENTER_X = 24;
export const CENTER_Y = 25;

const SHINE = 'rgba(255,255,255,0.72)';

const leafAndStem = (x: number, y: number): Shape[] => [
  { d: `M${x} ${y}C${x} ${y - 4} ${x + 1} ${y - 7} ${x + 3.5} ${y - 9}`, stroke: '#5b3a20', width: 3 },
  {
    d: `M${x + 2} ${y - 4}C${x + 5} ${y - 10} ${x + 12} ${y - 10.5} ${x + 16} ${y - 8.5}C${x + 14.5} ${y - 2.5} ${x + 8} ${y - 0.5} ${x + 2} ${y - 4}Z`,
    fill: '#5dbb46',
    stroke: '#23591b',
    width: 2,
  },
];

const APPLE: Shape[] = [
  {
    d: 'M24 14.5C20 11 8 10.5 6.4 22.5C5.2 33 13 43.2 19 43.2C21.5 43.2 22.5 42.2 24 42.2C25.5 42.2 26.5 43.2 29 43.2C35 43.2 42.8 33 41.6 22.5C40 10.5 28 11 24 14.5Z',
    fill: '#ea3f3c',
    stroke: '#841620',
  },
  { d: 'M11.5 25C11.4 20 13.6 17.4 17 16.8', stroke: SHINE, width: 3 },
  ...leafAndStem(24, 14),
];

const BERRY: Shape[] = [
  {
    d: circle(14.5, 22, 7.6) + circle(33.5, 22, 7.6) + circle(17, 33, 7.6) + circle(31, 33, 7.6) + circle(24, 39, 6.4),
    fill: '#7d3fd0',
    stroke: '#3b1877',
  },
  { d: circle(24, 25.5, 8.2), fill: '#9a5cec', stroke: '#3b1877' },
  { d: circle(21.4, 23, 1.9) + circle(12.6, 19.8, 1.6) + circle(31.6, 19.8, 1.6), fill: SHINE },
  {
    d: 'M24 15C19.5 17.5 14.5 16 12 11.5C17 8.8 21 9.6 24 12C27 9.6 31 8.8 36 11.5C33.5 16 28.5 17.5 24 15Z',
    fill: '#5dbb46',
    stroke: '#23591b',
    width: 2,
  },
];

const PEAR: Shape[] = [
  {
    d: 'M24 9C29 9 30.4 13.5 31.4 18C32.6 23 41.2 26 41.2 34C41.2 41 33.6 44 24 44C14.4 44 6.8 41 6.8 34C6.8 26 15.4 23 16.6 18C17.6 13.5 19 9 24 9Z',
    fill: '#b9d630',
    stroke: '#54700c',
  },
  { d: 'M12.6 34.5C12.8 30.5 15.6 28.2 18.4 26', stroke: SHINE, width: 3 },
  { d: circle(31, 33, 1.1) + circle(27, 37.4, 1.1) + circle(34.4, 37, 1.1), fill: '#7d9a1c' },
  ...leafAndStem(24, 9.5),
];

const WATERMELON: Shape[] = [
  { d: 'M3.6 16H44.4C44.4 31 36 42.4 24 42.4C12 42.4 3.6 31 3.6 16Z', fill: '#36a159', stroke: '#13532a' },
  { d: 'M8 16.6H40C40 28.6 33.4 38 24 38C14.6 38 8 28.6 8 16.6Z', fill: '#eaf8c4' },
  { d: 'M10.8 16.6H37.2C37.2 27 31.8 34.6 24 34.6C16.2 34.6 10.8 27 10.8 16.6Z', fill: '#f74b67' },
  { d: ellipse(16, 21, 1.3, 2) + ellipse(24, 20.4, 1.3, 2) + ellipse(32, 21, 1.3, 2) + ellipse(20, 27, 1.3, 2) + ellipse(28, 27, 1.3, 2), fill: '#3a1220' },
];

const PINEAPPLE: Shape[] = [
  {
    d: 'M24 19C17 17 11.5 11.5 11.4 6C16.4 6.6 20 8.6 21.6 11.6C21.4 7.6 22.4 4 24 1.8C25.6 4 26.6 7.6 26.4 11.6C28 8.6 31.6 6.6 36.6 6C36.5 11.5 31 17 24 19Z',
    fill: '#4fae4a',
    stroke: '#1e5a26',
    width: 2.2,
  },
  { d: ellipse(24, 30.6, 13.6, 14), fill: '#fbbd2a', stroke: '#8a4f00' },
  {
    d: 'M14 23.4L31.6 41M11 29.6L25.4 44M20 18L36.6 34.6M34 23.4L16.4 41M37 29.6L22.6 44M28 18L11.4 34.6',
    stroke: '#d98a0b',
    width: 1.7,
  },
];

const COCONUT: Shape[] = [
  { d: circle(24, 25, 18.4), fill: '#8b5a33', stroke: '#40230f' },
  { d: circle(24, 25, 13.8), fill: '#fffdf4' },
  { d: circle(24, 26, 9), fill: '#d9ecea' },
  { d: 'M17.6 22.4C18.8 19.8 21.2 18.6 24 18.6', stroke: '#ffffff', width: 2.6 },
];

const MANGO: Shape[] = [
  {
    d: 'M11.6 37C3.4 28 9 12.6 24.6 9.4C37 7 43.8 16 41.8 26.4C39.6 37.6 29.4 44.4 21 43C17 42.2 14 40 11.6 37Z',
    fill: '#ffa21c',
    stroke: '#8f4300',
  },
  { d: 'M36 14C40.4 18.4 41 26 37 32.4C33 38.6 27.4 41.4 22.6 41.4C32 37 37.6 27 36 14Z', fill: '#f2592f' },
  { d: 'M12.6 27.6C12.8 22.4 15.6 18.4 19.4 16.4', stroke: SHINE, width: 3 },
  ...leafAndStem(26, 10.5),
];

const BANANA: Shape[] = [
  {
    d: 'M9.4 9.6C11 24 21 33.6 38.4 32.6C41.6 32.4 43.4 35 41.6 37.4C34.4 45.6 9.4 43 4.6 15.6C3.8 10.6 5.4 8 7.4 7.8C8.6 7.8 9.2 8.4 9.4 9.6Z',
    fill: '#ffdf40',
    stroke: '#866000',
  },
  { d: 'M9.4 21C13.6 32 23 38 35.4 36.8', stroke: '#e0a91a', width: 2 },
  { d: 'M5 13L4.4 8.4L9 8L9.6 12Z', fill: '#6b4a12', stroke: '#6b4a12', width: 1.4 },
];

export const STAR_D =
  'M24 4.6C25.6 4.6 29.4 15 30.6 16C31.8 17 43.4 16.8 44 18.6C44.6 20.2 35.4 26.8 35 28.4C34.6 30 38.8 40.8 37.4 41.8C36 42.8 26 36.2 24 36.2C22 36.2 12 42.8 10.6 41.8C9.2 40.8 13.4 30 13 28.4C12.6 26.8 3.4 20.2 4 18.6C4.6 16.8 16.2 17 17.4 16C18.6 15 22.4 4.6 24 4.6Z';

const STARFRUIT: Shape[] = [
  { d: STAR_D, fill: '#ffd83a', stroke: '#7f5200' },
  { d: 'M24 12V24M36.6 21L24 25.4M32.6 35.6L24 25.4M15.4 35.6L24 25.4M11.4 21L24 25.4', stroke: '#e39f12', width: 2 },
  { d: circle(24, 25.4, 3.2), fill: '#fff6cf' },
];

const DONUT: Shape[] = [
  { d: circle(24, 25, 18.4) + circle(24, 25, 5.4), fill: '#eab26d', stroke: '#74430f', evenOdd: true },
  {
    d: `M24 9.6C33 9.6 39.6 16.4 39.4 25C39.2 28.4 36.6 28.4 35.8 31.4C35 34.6 32.6 36.4 29.8 36.2C27 36 26.6 39.4 23.4 39.4C20 39.4 19.6 36.6 16.8 35.8C13.6 35 12 32.8 11.6 30C11.2 27.6 8.8 27.4 8.6 24.6C8.4 16.2 15 9.6 24 9.6Z${circle(24, 25, 6.8)}`,
    fill: '#ff74b1',
    evenOdd: true,
  },
  { d: 'M16 17L18.6 19M30 14.6L31.4 17.6M34.6 24L31.6 25M14 26L17 26.6M27.6 33L29.4 30.6M20.6 34.6L20.4 31.6', stroke: '#fff6cf', width: 2.4 },
];

const FRUIT: Record<Exclude<FruitKind, 'candy'>, Shape[]> = {
  apple: APPLE,
  berry: BERRY,
  pear: PEAR,
  watermelon: WATERMELON,
  pineapple: PINEAPPLE,
  coconut: COCONUT,
  mango: MANGO,
  banana: BANANA,
  starfruit: STARFRUIT,
  donut: DONUT,
};

function candy(color: string): Shape[] {
  const edge = mix(color, '#1c1024', 0.58);
  return [
    { d: 'M14 25L2.6 15.4C5 19.6 5.6 22 4.4 25C5.6 28 5 30.4 2.6 34.6Z', fill: mix(color, '#ffffff', 0.35), stroke: edge, width: 2.2 },
    { d: 'M34 25L45.4 15.4C43 19.6 42.4 22 43.6 25C42.4 28 43 30.4 45.4 34.6Z', fill: mix(color, '#ffffff', 0.35), stroke: edge, width: 2.2 },
    { d: circle(24, 25, 13.2), fill: color, stroke: edge },
    { d: 'M24 25C21 20 23 15.4 28 13.6M24 25C29.8 24.6 33 28 32.6 33M24 25C20.4 29.6 15.6 29.6 12.6 26', stroke: '#ffffff', width: 3.2 },
  ];
}

/** A dropped piece of snake: a jelly bead in the snake's own colour. */
function bead(color: string, edge: string): Shape[] {
  return [
    { d: circle(24, 25, 18), fill: color, stroke: mix(edge, '#101a14', 0.34) },
    { d: circle(24, 25, 11), fill: mix(color, '#ffffff', 0.55) },
    { d: circle(24, 25, 6), fill: color },
    { d: 'M11.6 21.6C12.8 16.8 16 13.6 20.4 12.6', stroke: SHINE, width: 3.2 },
  ];
}

export function foodShapes(kind: FruitKind, color: string, chunkEdge?: string): Shape[] {
  if (chunkEdge !== undefined) return bead(color, chunkEdge);
  return kind === 'candy' ? candy(color) : FRUIT[kind];
}

/** Speed: a running shoe. Also the dash button, so one picture means "go fast" everywhere. */
export const SHOE: Shape[] = [
  {
    d: 'M12 31V15.4C12 13.4 14.4 12.8 15.8 14.2C18.4 16.8 22 16.6 23.8 13.6L25 11.6C25.8 10.4 27.4 10.4 28.4 11.6L34.6 19.6C36.2 21.6 38.4 22.6 41 23.2C44.8 24.2 46.4 26.8 46.4 30.4V32H12Z',
    fill: '#ff6a3d',
    stroke: '#7c2408',
  },
  { d: 'M11 31.4H46.8V34.6C46.8 37 45.4 38.4 43 38.4H15C12.4 38.4 11 37 11 34.6Z', fill: '#ffffff', stroke: '#7c2408' },
  { d: 'M26.4 18.6L30.4 15.6M29.4 22.2L33.4 19.4', stroke: '#ffffff', width: 2.6 },
  { d: 'M2 18H8M1.4 25H8M3 32H7.6', stroke: '#ffb03a', width: 3.4 },
];

export const MAGNET: Shape[] = [
  { d: 'M8.6 9H19V24.4C19 27.6 21 29.6 24 29.6C27 29.6 29 27.6 29 24.4V9H39.4V24.4C39.4 34 33 40.4 24 40.4C15 40.4 8.6 34 8.6 24.4Z', fill: '#e8413d', stroke: '#7a1019' },
  { d: 'M8.6 9H19V16.6H8.6ZM29 9H39.4V16.6H29Z', fill: '#eef3f7', stroke: '#7a1019' },
  { d: 'M13.4 23C13.6 28.6 16.4 33 21 34.4', stroke: 'rgba(255,255,255,0.6)', width: 2.6 },
];

/** Shield power: the snake turns rainbow, so the picture is a rainbow. */
export const RAINBOW: Shape[] = [
  { d: 'M3.4 36C3.4 22.6 12 11 24 11C36 11 44.6 22.6 44.6 36H31.4C31.4 29.4 28.4 25 24 25C19.6 25 16.6 29.4 16.6 36Z', fill: '#e8433f', stroke: '#4a2a63' },
  { d: 'M8.6 35.4C8.6 25 15 16.4 24 16.4C33 16.4 39.4 25 39.4 35.4', stroke: '#ffc928', width: 4.4 },
  { d: 'M13.4 35.4C13.4 27.6 17.6 21.2 24 21.2C30.4 21.2 34.6 27.6 34.6 35.4', stroke: '#3f9cf0', width: 4.4 },
  { d: 'M3 38.6C1.8 34.6 5.6 32.4 8.4 33.8C10.4 30.4 16.6 31.4 17 35.2C20 35.2 20.6 38.6 18.6 40.2H4.8C3.8 40.2 3.2 39.6 3 38.6Z', fill: '#ffffff', stroke: '#4a2a63', width: 2 },
  { d: 'M45 38.6C46.2 34.6 42.4 32.4 39.6 33.8C37.6 30.4 31.4 31.4 31 35.2C28 35.2 27.4 38.6 29.4 40.2H43.2C44.2 40.2 44.8 39.6 45 38.6Z', fill: '#ffffff', stroke: '#4a2a63', width: 2 },
];

export const POWER_SHAPES: Record<PowerUpKind, Shape[]> = { speed: SHOE, magnet: MAGNET, shield: RAINBOW };

export function mushroomShapes(world: WorldId): Shape[] {
  const cap = { meadow: '#ec4a42', beach: '#ff8a4c', jungle: '#f0569a', space: '#7b63e0' }[world];
  const edge = mix(cap, '#1c0b10', 0.6);
  return [
    { d: 'M15.6 29H32.4C32 34.6 33.2 38 34.6 40.6C31 44 17 44 13.4 40.6C14.8 38 16 34.6 15.6 29Z', fill: '#fff3dc', stroke: edge },
    { d: 'M5.8 27C5.4 14.6 13.4 7 24 7C34.6 7 42.6 14.6 42.2 27C42 32.6 34 34 24 34C14 34 6 32.6 5.8 27Z', fill: cap, stroke: edge },
    { d: ellipse(16, 18, 4.4, 3.8) + ellipse(30.6, 15, 3.6, 3) + ellipse(27.4, 26, 5, 3.6) + ellipse(37, 25, 2.2, 3) + ellipse(11.4, 27.4, 2.6, 2.4), fill: '#fffaf0' },
    { d: 'M11.4 14.6C13.6 11.6 16.8 9.9 20 9.4', stroke: 'rgba(255,255,255,0.55)', width: 2.4 },
  ];
}

const PINATA_D =
  'M24 3.4L30.4 15.6L44.8 16.4L35.8 27L39.4 41L24 35.4L8.6 41L12.2 27L3.2 16.4L17.6 15.6Z';

/** Paper star with fringed layers. The gold one is the bigger event pinata. */
export function pinataShapes(mega: boolean): Shape[] {
  const [a, b, c, edge] = mega
    ? ['#ffcf33', '#ff6f9f', '#fffaf0', '#8a4f00']
    : ['#ff6fa8', '#ffd23f', '#5cc8f2', '#8e1440'];
  return [
    { d: 'M8.6 39L4.4 45M39.4 39L43.6 45M24 35V42.6', stroke: b, width: 3.4 },
    { d: PINATA_D, fill: a },
    { d: 'M24 3.4L30.4 15.6L28 18.6L24 15.6L20 18.6L17.6 15.6Z', fill: c },
    { d: 'M3.2 16.4L17.6 15.6H30.4L44.8 16.4L37 25.6L33 22.6L28.6 26.6L24 22.6L19.4 26.6L15 22.6L11 25.6Z', fill: b },
    { d: 'M24 3.4L30.4 15.6L28 18.6L24 15.6L20 18.6L17.6 15.6Z', fill: c },
    { d: PINATA_D, stroke: edge },
  ];
}

export const HEART_D =
  'M24 42C24 42 5.4 30.6 5.4 18.4C5.4 11.8 10.4 7.4 16.2 7.4C20 7.4 22.8 9.4 24 12C25.2 9.4 28 7.4 31.8 7.4C37.6 7.4 42.6 11.8 42.6 18.4C42.6 30.6 24 42 24 42Z';

export const HEART: Shape[] = [
  { d: HEART_D, fill: '#ec4049', stroke: '#8c1420', width: 3 },
  { d: 'M11.6 19.4C11.4 16 13.4 13.6 16.4 13.4', stroke: SHINE, width: 3.4 },
];

export const CROWN: Shape[] = [
  { d: 'M7.4 36.6L4.4 13.4L15 22L24 8L33 22L43.6 13.4L40.6 36.6C30 40 18 40 7.4 36.6Z', fill: '#ffc928', stroke: '#7f5200', width: 3 },
  { d: circle(24, 29, 3.6), fill: '#e8433f' },
  { d: circle(14, 29.4, 2.4) + circle(34, 29.4, 2.4), fill: '#3f8cf0' },
];

export const STAR: Shape[] = [
  { d: STAR_D, fill: '#ffc928', stroke: '#7f5200', width: 3 },
  { d: 'M16.6 21.4C18.6 21.2 20 20.6 20.8 18.8', stroke: SHINE, width: 3 },
];

export const TROPHY: Shape[] = [
  { d: 'M13 10.6H6.6C6 18.6 9.4 23.4 15 24M35 10.6H41.4C42 18.6 38.6 23.4 33 24', stroke: '#7f5200', width: 3.2 },
  { d: 'M12.4 6.4H35.6V18.6C35.6 26 30.8 30.6 24 30.6C17.2 30.6 12.4 26 12.4 18.6Z', fill: '#ffc928', stroke: '#7f5200', width: 2.8 },
  { d: 'M21 30.4H27V36.6H21Z', fill: '#e39f12', stroke: '#7f5200', width: 2.4 },
  { d: 'M13.6 36.6H34.4V42.6H13.6Z', fill: '#ffc928', stroke: '#7f5200', width: 2.8 },
  { d: 'M17.4 11.4V18.4C17.4 21 18.4 23 20 24.2', stroke: SHINE, width: 3 },
];

/** A sticking plaster: "ouch, your tail got shorter". */
export const PLASTER: Shape[] = [
  { d: 'M7.2 30.4L30.4 7.2C34 3.6 39.6 3.6 42 6C44.6 8.6 44.4 14 40.8 17.6L17.6 40.8C14 44.4 8.6 44.6 6 42C3.6 39.6 3.6 34 7.2 30.4Z', fill: '#f7c79a', stroke: '#7c3f18', width: 3 },
  { d: 'M16 21.6L21.6 16L32 26.4L26.4 32Z', fill: '#fff4e4', stroke: '#7c3f18', width: 2 },
  { d: circle(21.6, 21.8, 1.2) + circle(26.4, 26.4, 1.2) + circle(26, 21.4, 1.2) + circle(21.8, 26.4, 1.2), fill: '#c98a5a' },
];

export const PLANET: Shape[] = [
  { d: circle(24, 24, 14.6), fill: '#ff9d5c', stroke: '#7c3410' },
  { d: 'M11.6 18.6C18 21.4 30 21.2 36.4 17.4M10.8 27.6C17 30.4 26 31 31 29.4', stroke: '#ffd1a3', width: 3.2 },
  { d: 'M12.6 16.8C5.4 21.6 0.8 27.6 2.4 30.4C5 34.8 18.6 30.8 30.6 23.4C42 16.2 48.2 8.8 45.8 5.6C44 3.4 38.6 4.6 32 8.2', stroke: '#7c3410', width: 5.4 },
  { d: 'M12.6 16.8C5.4 21.6 0.8 27.6 2.4 30.4C5 34.8 18.6 30.8 30.6 23.4C42 16.2 48.2 8.8 45.8 5.6C44 3.4 38.6 4.6 32 8.2', stroke: '#ffe08a', width: 2.4 },
];

/** Beside the vine on the map: one plant or thing that belongs to each world. */
export const SCENERY: Record<WorldId, Shape[]> = {
  meadow: [
    { d: 'M20.6 28H27.6L29 45.4C26 46.6 21.8 46.6 19 45.4Z', fill: '#a8713f', stroke: '#5b3416', width: 2 },
    { d: 'M24 2.4C30.4 2.4 34 6.4 34.6 9.8C40.4 10 44.4 14.6 43.4 20.4C42.4 26.4 37 28.6 33 27.6C30.8 31.4 27 32.6 24 32.6C21 32.6 17.2 31.4 15 27.6C11 28.6 5.6 26.4 4.6 20.4C3.6 14.6 7.6 10 13.4 9.8C14 6.4 17.6 2.4 24 2.4Z', fill: '#5cb74a', stroke: '#23591b', width: 2 },
    { d: 'M12 17C12.6 13.4 15.4 12.6 17.6 13M20.6 8.4C22 6.6 25 6.2 27 7', stroke: '#93db78', width: 2.4 },
    { d: circle(16, 22.4, 3) + circle(30.6, 13.4, 3) + circle(34.4, 22.4, 3) + circle(24.6, 26, 3), fill: '#ea3f3c', stroke: '#841620', width: 1.6 },
  ],
  beach: [
    { d: 'M6 44.6C12 38.6 36 38.6 42 44.6C38 47.4 10 47.4 6 44.6Z', fill: '#f2d493', stroke: '#a57b32', width: 1.8 },
    { d: 'M22 42C24.4 33 24.4 25 21 16.4L25.6 15C30 23.6 30.4 33 28.6 42Z', fill: '#b98048', stroke: '#5b3416', width: 2 },
    { d: 'M24.4 23.4L28 22.4M25.8 29.4L29.4 28.6M26 35.4L29.6 35', stroke: '#5b3416', width: 1.6 },
    { d: 'M23.4 15.6C16 8 6.6 8.8 2.6 16.4C9.6 13.8 15.6 14.4 23.4 15.6ZM23.4 15.6C14 15.6 7.4 21.4 8.2 29.4C12.4 23 16.8 19.4 23.4 15.6ZM23.4 15.6C23.4 6 31.4 0.8 39 3.8C33 7 28.6 10.4 23.4 15.6ZM23.4 15.6C31.6 10 41.4 12.6 44.6 20.4C37.4 17 31 16 23.4 15.6ZM23.4 15.6C32 17.4 37.4 24 35.6 31.4C32 24.6 28.6 20 23.4 15.6Z', fill: '#4fae4a', stroke: '#1e5a26', width: 2 },
    { d: circle(20.4, 18.8, 2.7) + circle(26.4, 19.4, 2.7), fill: '#8b5a33', stroke: '#40230f', width: 1.6 },
  ],
  jungle: [
    { d: 'M24 45C23 36 23 28 24 21', stroke: '#1e5a26', width: 4.4 },
    { d: 'M23.4 36C13 39.6 5.4 35.6 3.4 26.6C12 25.6 19 28.4 23.4 36ZM24.6 33C27.6 24 35.6 20.4 44 23C41.6 32 34 36 24.6 33Z', fill: '#4fae4a', stroke: '#1e5a26', width: 2 },
    { d: 'M23 34.8C17 32 11 29.4 6.6 28.4M26 32C31.4 29.6 36.6 26.4 41 24.6', stroke: '#9fdc8c', width: 1.8 },
    { d: 'M24 20.6C15.6 23.4 10.4 18.4 11.4 12.6C15.4 11 19 12 21 14.4C18.4 9 20.4 4 24 1.8C27.6 4 29.6 9 27 14.4C29 12 32.6 11 36.6 12.6C37.6 18.4 32.4 23.4 24 20.6Z', fill: '#ff74a8', stroke: '#8e1440', width: 2 },
    { d: circle(24, 15.8, 3.6), fill: '#ffd23f', stroke: '#8e1440', width: 1.6 },
  ],
  space: [
    { d: 'M17 33L9 41.4L10.4 29.4L16 23ZM31 33L39 41.4L37.6 29.4L32 23Z', fill: '#ffc928', stroke: '#7f5200', width: 2 },
    { d: 'M19.6 36.4H28.4L24 46.4Z', fill: '#ff8a3d', stroke: '#7c2408', width: 2 },
    { d: 'M24 1.8C31.4 7.4 34.4 15.6 33.6 24.6C33.2 29.6 31.8 33.6 30 36.6H18C16.2 33.6 14.8 29.6 14.4 24.6C13.6 15.6 16.6 7.4 24 1.8Z', fill: '#f7f9ff', stroke: '#33406e', width: 2 },
    { d: 'M24 1.8C28 4.8 30.6 8.6 32.2 12.8H15.8C17.4 8.6 20 4.8 24 1.8Z', fill: '#ec4a42', stroke: '#33406e', width: 2 },
    { d: circle(24, 20.6, 4.6), fill: '#7ed3f2', stroke: '#33406e', width: 2.2 },
  ],
};
