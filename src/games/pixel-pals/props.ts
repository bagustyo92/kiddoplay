import type { PaintEffectId } from './effects';
import { INK, circle, ellipse, roundRect, type Shape } from './shapes';
import type { PowerUpKind, TwistId, WorldId } from './types';

/** Every object in the studio that is not a peg, drawn in a 48 box. */

const SHINE = 'rgba(255,255,255,0.75)';
const W = 2.4;

const STAR_D =
  'M24 4.6C25.3 4.6 26.4 5.3 27 6.5L31.3 15.2L40.9 16.6C43.5 17 44.5 20.1 42.6 21.9L35.7 28.7L37.3 38.3C37.7 40.8 35.1 42.8 32.8 41.6L24 37L15.2 41.6C12.9 42.8 10.3 40.8 10.7 38.3L12.3 28.7L5.4 21.9C3.5 20.1 4.5 17 7.1 16.6L16.7 15.2L21 6.5C21.6 5.3 22.7 4.6 24 4.6Z';

export const STAR: Shape[] = [
  { d: STAR_D, fill: '#ffc83d', stroke: '#7d4a12', width: 2.8 },
  { d: 'M11.6 34H36.6L37.3 38.3C37.7 40.8 35.1 42.8 32.8 41.6L24 37L15.2 41.6C12.9 42.8 10.3 40.8 10.7 38.3Z', fill: '#ee9a1f', alpha: 0.6 },
  { d: 'M12.4 20.6L18.8 19.6L21.6 13.4', stroke: SHINE, width: 3.2 },
];

export const starHollowSvg = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/></svg>`;

export const CROWN: Shape[] = [
  {
    d: 'M6.6 15.4C4.8 13.8 2.4 15.6 3.2 18L8.4 37.4C8.8 38.8 10 39.8 11.6 39.8H36.4C38 39.8 39.2 38.8 39.6 37.4L44.8 18C45.6 15.6 43.2 13.8 41.4 15.4L33.4 22.4L25.8 10C25 8.6 23 8.6 22.2 10L14.6 22.4Z',
    fill: '#ffc83d',
    stroke: '#7d4a12',
    width: 2.8,
  },
  { d: 'M9.6 33.4H38.4L37.4 37.6H10.6Z', fill: '#ee9a1f' },
  { d: circle(24, 27.4, 3.4), fill: '#ee6c4d', stroke: '#7d4a12', width: 1.8 },
  { d: circle(14.6, 28.6, 2) + circle(33.4, 28.6, 2), fill: '#fff4d4' },
  { d: 'M9.8 21.4L13.8 25', stroke: SHINE, width: 2.6 },
];

export const PADLOCK: Shape[] = [
  { d: 'M14.6 23V16A9.4 9.4 0 0 1 33.4 16V23', stroke: INK, width: 8.6 },
  { d: 'M14.6 23V16A9.4 9.4 0 0 1 33.4 16V23', stroke: '#cfd6de', width: 3.8 },
  { d: roundRect(7.4, 20.4, 33.2, 23.4, 5.4), fill: '#f5b63c', stroke: INK, width: 2.8 },
  { d: 'M9 37H39V38.6A4 4 0 0 1 35 42.4H13A4 4 0 0 1 9 38.6Z', fill: '#d98a1d' },
  { d: 'M24 27.4A3.6 3.6 0 0 1 26 34L27 38.2H21L22 34A3.6 3.6 0 0 1 24 27.4Z', fill: INK },
  { d: 'M12.6 25.4H18', stroke: SHINE, width: 2.6 },
];

export const TROPHY: Shape[] = [
  { d: 'M12.6 10H6.4C5.2 20 9 25 16 25.6M35.4 10H41.6C42.8 20 39 25 32 25.6', stroke: '#7d4a12', width: 6.8 },
  { d: 'M12.6 10H6.4C5.2 20 9 25 16 25.6M35.4 10H41.6C42.8 20 39 25 32 25.6', stroke: '#ffc83d', width: 2.6 },
  { d: 'M21 28H27V36H21Z', fill: '#ee9a1f', stroke: '#7d4a12', width: W },
  { d: 'M11.4 5H36.6V17A12.6 12.6 0 0 1 11.4 17Z', fill: '#ffc83d', stroke: '#7d4a12', width: 2.8 },
  { d: 'M14.4 43.4V39.4A3.6 3.6 0 0 1 18 35.8H30A3.6 3.6 0 0 1 33.6 39.4V43.4Z', fill: '#0f766e', stroke: INK, width: W },
  { d: 'M24 9.4L25.9 13.4L30.2 13.9L27 16.8L27.9 21.1L24 19L20.1 21.1L21 16.8L17.8 13.9L22.1 13.4Z', fill: '#fff4d4' },
];

export const STOPWATCH: Shape[] = [
  { d: roundRect(19.6, 2.8, 8.8, 7.4, 2.4), fill: '#ee6c4d', stroke: INK, width: W },
  { d: 'M37 11.4L40.4 14.8', stroke: INK, width: 5.4 },
  { d: circle(24, 27, 17.4), fill: '#ee6c4d', stroke: INK, width: 2.8 },
  { d: circle(24, 27, 11.8), fill: '#fffaf1', stroke: INK, width: 2 },
  { d: 'M24 19.6V27L29 30', stroke: INK, width: 3 },
  { d: 'M10.8 23.4C11.8 18.8 14.6 15.6 18.4 14', stroke: SHINE, width: 2.4 },
];

/** A picture frame with a hill and a sun: the museum. */
export const FRAME: Shape[] = [
  { d: 'M15 9.4L24 3.4L33 9.4', stroke: INK, width: 2.6 },
  { d: 'M9 8.6H39V11.6H42V14.6H45V38.6H42V41.6H39V44.6H9V41.6H6V38.6H3V14.6H6V11.6H9Z', fill: '#d9a05c', stroke: INK, width: W },
  { d: 'M10.6 15.8H37.4V37.4H10.6Z', fill: '#bfe6f5', stroke: INK, width: 2 },
  { d: circle(30.6, 21.6, 3.2), fill: '#ffc83d' },
  { d: 'M11.6 36.4V31.4C15 26.4 18.6 25.4 22.4 29.4C26 25.8 31.4 26.6 36.4 31.6V36.4Z', fill: '#4fae5b' },
  { d: 'M7.6 16V21', stroke: SHINE, width: 2.2 },
];

export const MAGNIFIER: Shape[] = [
  { d: 'M31 31L41.4 41.4', stroke: INK, width: 10.4 },
  { d: 'M32.4 32.4L41.2 41.2', stroke: '#ee6c4d', width: 5.4 },
  { d: circle(19.6, 19.6, 15.4), fill: '#d6f1f3', stroke: INK, width: 6 },
  { d: circle(19.6, 19.6, 15.4), stroke: '#ffc83d', width: 2.2 },
  { d: 'M11.4 18.4C12 14.4 14.6 11.8 18.4 11.2', stroke: '#ffffff', width: 3.4 },
  { d: circle(25.4, 25.6, 1.6), fill: '#ffffff' },
];

/** Tap hint, finger down. */
export const HAND: Shape[] = [
  {
    d: 'M17.4 25.6V8.2A4.4 4.4 0 0 1 26.2 8.2V19.4C27.4 18.4 30.6 18.6 31.6 20.6C33.2 19.6 36 20 36.8 22C38.8 21.2 41.6 22.4 41.6 25.4V32.6C41.6 39.4 36.8 44.6 29.8 44.6H26.4C21.8 44.6 19 42.8 16.8 39.2L9.2 28.6C7.4 26 10.4 22.4 13.4 24Z',
    fill: '#ffffff',
    stroke: INK,
    width: 2.6,
  },
  { d: 'M26.2 19.6V28M31.6 21V28.4M36.8 22.6V28.8', stroke: INK, width: 2 },
  { d: 'M9.4 10.4A13.4 13.4 0 0 1 14 3M34.2 10.4A13.4 13.4 0 0 0 29.6 3', stroke: '#ee6c4d', width: 2.8 },
];

// ---- Brushes: handle to the lower right, working end to the upper left ----

const handle = (color: string): Shape[] => [
  { d: 'M27 27L41 41', stroke: INK, width: 9.4 },
  { d: 'M27.6 27.6L41 41', stroke: color, width: 4.8 },
  { d: 'M30.4 28.8L38.4 36.8', stroke: SHINE, width: 1.6 },
];

const FERRULE: Shape[] = [
  { d: 'M17.4 24.6L24.6 17.4L31.6 24.4L24.4 31.6Z', fill: '#cfd6de', stroke: INK, width: W },
  { d: 'M21 28L28 21', stroke: '#8d97a3', width: 2 },
];

const BRUSH: Shape[] = [
  ...handle('#0f9a8d'),
  { d: 'M4 4.4C8.6 2.8 18.6 6 25 17.6L17.6 25C6 18.8 2.6 9 4 4.4Z', fill: '#f0d3a2', stroke: INK, width: W },
  { d: 'M4 4.4C7.6 3 14 4.8 19.6 10.8C18.6 14.4 15.4 14.2 14.4 17.4C13.2 15.8 11.4 16.6 10.6 19C5 13.6 2.8 8 4 4.4Z', fill: '#4d96ff', stroke: INK, width: 2 },
  { d: 'M7.4 7.2C9.8 7 12 8 13.8 9.4', stroke: SHINE, width: 2.2 },
  ...FERRULE,
];

const SHAKER: Shape[] = [
  { d: 'M20.4 11.4L36.6 27.6C40.6 31.6 40.8 35.6 38.2 38.2C35.6 40.8 31.6 40.6 27.6 36.6L11.4 20.4Z', fill: '#c9eef0', stroke: INK, width: W },
  { d: 'M15.4 24.4L24.4 15.4L36 27C39.4 30.6 39.8 34.4 37.4 36.8C35 39.2 31 38.8 27.4 35.6Z', fill: '#ffc83d' },
  { d: 'M20.4 11.4L36.6 27.6C40.6 31.6 40.8 35.6 38.2 38.2C35.6 40.8 31.6 40.6 27.6 36.6L11.4 20.4Z', stroke: INK, width: W },
  { d: 'M7.8 15.6C6 13.8 6.4 11 8.8 8.8C11 6.4 13.8 6 15.6 7.8L22.4 14.6L14.6 22.4Z', fill: '#ee6c4d', stroke: INK, width: W },
  { d: circle(11, 11.8, 1.3) + circle(14.4, 10.6, 1.3) + circle(11.2, 15.4, 1.3) + circle(15, 14.6, 1.3), fill: INK },
  { d: 'M3.4 3L5 5.4M9.4 2V4.6M2 9.6H4.6', stroke: '#e09f00', width: 2.6 },
  { d: circle(27, 25, 1.7) + circle(31.6, 31.4, 1.7) + circle(25.4, 31, 1.4), fill: '#ffffff' },
];

const SPONGE: Shape[] = [
  { d: circle(37.6, 10.4, 5.4), fill: '#c4eefc', stroke: '#1f7fa8', width: 2 },
  { d: circle(28.4, 6, 3), fill: '#c4eefc', stroke: '#1f7fa8', width: 1.8 },
  { d: 'M35.2 9.4A2.8 2.8 0 0 1 37.4 7.6', stroke: '#ffffff', width: 1.8 },
  {
    d: 'M8.6 14.4C12 11.4 16 14 19.6 13.4C24 12.4 28 14.6 31.6 14.6C36.6 14.6 41 16.6 42 21C43 25 41.4 28 42.4 32C43.4 37.4 39.6 41.6 34.4 41.2C30 41 27.6 43 23 42.2C18.6 41.4 15.4 43 11 42C6 40.8 4.4 36.6 5.6 32C6.6 28.4 4.6 25.4 4.8 21.4C5 18.2 6.4 16.2 8.6 14.4Z',
    fill: '#ffd35a',
    stroke: INK,
    width: 2.6,
  },
  { d: 'M6 33C15 37.6 32 37.4 42.4 33C43.2 37.6 39.6 41.6 34.4 41.2C30 41 27.6 43 23 42.2C18.6 41.4 15.4 43 11 42C6.4 40.8 4.8 37 6 33Z', fill: '#4fb6dd' },
  { d: ellipse(14, 22, 3.4, 2.6) + ellipse(25.4, 20.4, 2.4, 2) + ellipse(34.4, 24.4, 3, 2.4) + ellipse(21, 29.6, 2.8, 2.2) + ellipse(32, 31.6, 1.8, 1.5) + ellipse(11.4, 30.4, 1.8, 1.5), fill: '#d99a22' },
  { d: 'M9.6 18.4C11 16.6 13 16.4 15 16.8', stroke: SHINE, width: 2.4 },
];

const STAMP: Shape[] = [
  { d: roundRect(6, 38, 36, 6.4, 3), fill: '#6b4fc0', stroke: INK, width: W },
  { d: 'M20.4 22H27.6L29 30H19Z', fill: '#b97a3f', stroke: INK, width: W },
  { d: circle(24, 13, 10.4), fill: '#d9a05c', stroke: INK, width: 2.6 },
  { d: 'M9.4 39V33A4.4 4.4 0 0 1 13.8 28.6H34.2A4.4 4.4 0 0 1 38.6 33V39Z', fill: '#d9a05c', stroke: INK, width: 2.6 },
  { d: 'M24 6.4L26 10.8L30.8 11.3L27.2 14.5L28.2 19.2L24 16.8L19.8 19.2L20.8 14.5L17.2 11.3L22 10.8Z', fill: '#ffc83d', stroke: INK, width: 1.6 },
  { d: 'M13.4 33.4H22', stroke: SHINE, width: 2.4 },
];

const ROLLER: Shape[] = [
  { d: 'M37 12H42.4V22.4H25V29', stroke: INK, width: 6.4 },
  { d: 'M37 12H42.4V22.4H25V29', stroke: '#aeb8c4', width: 2.4 },
  { d: roundRect(20.4, 27.6, 9.2, 17, 4), fill: '#ee6c4d', stroke: INK, width: W },
  { d: roundRect(4.4, 4.4, 33.2, 15, 4.4), fill: '#ff595e', stroke: INK, width: 2.6 },
  { d: 'M12.2 5.7H18.2V18.1H12.2Z', fill: '#ffd93d' },
  { d: 'M18.2 5.7H24.2V18.1H18.2Z', fill: '#52c472' },
  { d: 'M24.2 5.7H30.2V18.1H24.2Z', fill: '#4ea8de' },
  { d: 'M30.2 5.7H33.4C35.2 5.7 36.4 7 36.4 8.8V15C36.4 16.8 35.2 18.1 33.4 18.1H30.2Z', fill: '#9b5de5' },
  { d: 'M9 8.8H32', stroke: SHINE, width: 2.2 },
  { d: 'M24 32V37', stroke: SHINE, width: 1.8 },
];

const TORCH: Shape[] = [
  ...handle('#8a4fd0'),
  {
    d: 'M24.8 17.6C28.4 11.6 25 6.6 20.4 3C20.6 6.4 19.4 8 17.4 8.8C16.4 5.6 13.6 3.6 9.6 3.4C11.2 6 10.6 8 8.4 9.8C6 8.8 4.4 9 2.6 10.4C5.4 11.8 5 14.6 4.4 17.4C4 21.4 9.6 28.6 17.6 24.8Z',
    fill: '#ff6b2b',
    stroke: INK,
    width: W,
  },
  { d: 'M22 17.4C23.4 13 21.8 11 20.4 9.4C20 12 17.4 13.2 15.4 12.4C14.6 10.8 14 10 12.6 9.4C13 12.4 9.6 14 9 17C8.6 20.6 13 23.6 17.4 22Z', fill: '#ffd93d' },
  { d: 'M19 18.4C19 16.4 18 15.6 16.6 16.2C14.6 17 13 17.6 13.4 19.4C14 21 16 20.8 17.6 20Z', fill: '#fff8d6' },
  ...FERRULE,
];

/** Tool behind each paint effect: the modal, the brush button, the gift and the board use this one. */
export const TOOLS: Record<PaintEffectId, Shape[]> = {
  classic: BRUSH,
  glitter: SHAKER,
  bubbles: SPONGE,
  stars: STAMP,
  rainbow: ROLLER,
  flames: TORCH,
};

/** The point of each tool that touches the board, in its 48 box. */
export const TOOL_TIP: Record<PaintEffectId, readonly [x: number, y: number]> = {
  classic: [4, 4],
  glitter: [7, 8],
  bubbles: [10, 40],
  stars: [24, 43],
  rainbow: [12, 6],
  flames: [6, 8],
};

// ---- Power-ups ----

const BUCKET: Shape[] = [
  { d: 'M12 20C10.6 7.6 29.4 -1 38.4 9.6', stroke: INK, width: 3 },
  { d: 'M8.4 24.8L31.8 9.6L42.4 32.4C43.4 34.6 42.6 36.6 40.6 37.8L27.8 44.4C25.6 45.4 23.6 45 22.2 43Z', fill: '#cfd6de', stroke: INK, width: 2.6 },
  { d: 'M30.4 15.4L38.6 33.4', stroke: '#8d97a3', width: 3 },
  { d: 'M6.6 22.2C5 18.6 9.6 13.4 16.8 9.6C24 5.8 31.6 4.8 33.4 8.4C35.2 12 30.6 17.4 23.4 21.2C16.2 25 8.4 25.8 6.6 22.2Z', fill: '#ee6c4d', stroke: INK, width: 2.6 },
  { d: 'M6.8 20.4C9 24 14 24.2 18.6 22.8C18.4 26.6 14.6 26.4 14.8 30.8C15 34.6 13.6 36.6 11 36.4C8.2 36.2 8 33.4 8 30.6C8 26.4 5 25.6 6.8 20.4Z', fill: '#ee6c4d', stroke: INK, width: 2.2 },
  { d: circle(9.4, 42, 2.8), fill: '#ee6c4d', stroke: INK, width: 2 },
  { d: 'M14.4 13.6C18.4 10.6 22.8 9 26.6 8.8', stroke: SHINE, width: 2.6 },
];

/** Squeezed tube with a straight line of paint: one row. */
const TUBE: Shape[] = [
  { d: 'M9 40.6H40', stroke: INK, width: 10 },
  { d: 'M9 40.6H40', stroke: '#38a3ff', width: 5.2 },
  { d: 'M16 39.2H32', stroke: SHINE, width: 1.8 },
  { d: 'M12.2 31.7L16.8 36.3L21 32L16.4 27.4Z', fill: '#ffffff', stroke: INK, width: 2.2 },
  { d: 'M25.6 9.8L38.7 22.9L24.4 35.4C22.6 36.8 20.6 36.2 18.6 34L14.2 29.6C12.2 27.6 12 25.6 13.2 24Z', fill: '#38a3ff', stroke: INK, width: 2.6 },
  { d: 'M24.4 8.6L29.4 3.8L44.6 19L39.8 24Z', fill: '#cfd6de', stroke: INK, width: W },
  { d: 'M20 25.6L25.4 20.2L30 24.8L24.6 30.2Z', fill: '#ffffff' },
];

/** Paint balloon about to splash. */
const BOMB: Shape[] = [
  { d: 'M27 12.4C27.6 7.4 32 4.4 36.4 7.4', stroke: INK, width: 5.6 },
  { d: 'M27 12.4C27.6 7.4 32 4.4 36.4 7.4', stroke: '#e6b877', width: 2.2 },
  { d: 'M38.6 1.4L40.2 5.2L44.4 5L41.4 7.9L43.2 11.6L39.4 10.4L36.4 13L36.4 9L33 6.8L37 5.6Z', fill: '#ffd93d', stroke: '#c2411c', width: 1.6 },
  { d: circle(22.4, 28.4, 15.6), fill: '#8a4fd0', stroke: INK, width: 2.8 },
  { d: 'M18.4 14.6L27.8 10.8L30.6 16.6L20.4 20Z', fill: '#cfd6de', stroke: INK, width: 2.2 },
  { d: 'M8.2 32C12 41 24.4 44.4 33 37.6C35.4 35.4 37 32.6 37.4 30C33 35.6 26.6 37.6 20.4 36.8C15.6 36.2 11.4 34.6 8.2 32Z', fill: '#6a35ab' },
  { d: 'M13.6 27.4C13.6 23.4 15.6 20.8 18.6 19.8', stroke: SHINE, width: 3.4 },
  { d: circle(28.4, 26.4, 2.6), fill: '#ffd93d' },
  { d: circle(22.4, 31, 2), fill: '#6fe0b0' },
];

export const RAINBOW: Shape[] = [
  { d: 'M9 36A15 15 0 0 1 39 36', stroke: INK, width: 18.4 },
  { d: 'M2.8 36A21.2 21.2 0 0 1 45.2 36', stroke: '#ff595e', width: 4.2 },
  { d: 'M6.8 36A17.2 17.2 0 0 1 41.2 36', stroke: '#ffd93d', width: 4.2 },
  { d: 'M10.8 36A13.2 13.2 0 0 1 37.2 36', stroke: '#52c472', width: 4.2 },
  { d: 'M14.6 36A9.4 9.4 0 0 1 33.4 36', stroke: '#4ea8de', width: 3.8 },
  { d: 'M3 43.6V40.4H1.6V35.4H5V32.4H13V35.4H16.4V40.4H15V43.6ZM33 43.6V40.4H31.6V35.4H35V32.4H43V35.4H46.4V40.4H45V43.6Z', fill: '#ffffff', stroke: INK, width: 2.2 },
];

export const POWERS: Record<PowerUpKind, Shape[]> = { bucket: BUCKET, row: TUBE, bomb: BOMB, rainbow: RAINBOW };

const crayon = (x: number, lean: number, color: string, shade: string): Shape[] => [
  { d: `M${x} 26L${x + lean} 13`, stroke: INK, width: 11 },
  { d: `M${x + lean} 13L${x + lean * 1.42} 6.6`, stroke: INK, width: 7 },
  { d: `M${x} 26L${x + lean} 13`, stroke: color, width: 6.4 },
  { d: `M${x + lean} 13L${x + lean * 1.42} 6.6`, stroke: shade, width: 3 },
];

/** A mug of crayons, for the ledges of the studio. */
export const CRAYONS: Shape[] = [
  ...crayon(16, -4, '#ee6c4d', '#b8412a'),
  ...crayon(32, 4, '#38c0ae', '#1b8476'),
  ...crayon(24, 0.6, '#ffc83d', '#c98312'),
  { d: 'M37 26H40.6A5 5 0 0 1 40.6 37H36', stroke: INK, width: 7.4 },
  { d: 'M37 26H40.6A5 5 0 0 1 40.6 37H36', stroke: '#8fb8ec', width: 2.8 },
  { d: 'M9 21.4H38V40A4.6 4.6 0 0 1 33.4 44.6H13.6A4.6 4.6 0 0 1 9 40Z', fill: '#8fb8ec', stroke: INK, width: W },
  { d: 'M9.8 33.4H37.2V38H9.8Z', fill: '#f7fbff' },
  { d: 'M14 25.4V30.6', stroke: SHINE, width: 2.8 },
];

// ---- Twists ----

/** A star inside a peg, so it is never read as one of the stars a child has earned. */
const HIDDEN_STAR: Shape[] = [
  { d: roundRect(4, 4, 40, 40, 8), fill: '#1f8f84', stroke: INK, width: 2.6 },
  { d: 'M10.4 9.4H37.6', stroke: SHINE, width: 2.4 },
  {
    d: 'M24 12.4L27.8 20L36.2 21.2L30.1 27.1L31.6 35.6L24 31.6L16.4 35.6L17.9 27.1L11.8 21.2L20.2 20Z',
    fill: '#ffe27a',
    stroke: INK,
    width: 2,
  },
];

/** What is painted on one side appears on the other. */
const REFLECTION: Shape[] = [
  { d: 'M21 21.4C17 8.6 4.6 5 3.4 12.4C2.6 18.6 8 24.4 13.2 25C7.4 26.8 7 35 11.8 38.4C16.8 41.6 21 33.4 21 27Z', fill: '#ee6c4d', stroke: INK, width: 2.6 },
  { d: 'M27 21.4C31 8.6 43.4 5 44.6 12.4C45.4 18.6 40 24.4 34.8 25C40.6 26.8 41 35 36.2 38.4C31.2 41.6 27 33.4 27 27Z', fill: '#bfe7f6', stroke: INK, width: 2.6 },
  { d: `${circle(12, 15.6, 2.6)}${circle(14.6, 32, 2.2)}`, fill: '#ffe27a' },
  { d: `${circle(36, 15.6, 2.6)}${circle(33.4, 32, 2.2)}`, fill: '#ffffff' },
  { d: 'M24 5V43', stroke: INK, width: 3.4 },
];

const LAYERS: Shape[] = [
  { d: 'M24 21.6L44 31.8L24 42L4 31.8Z', fill: '#ee6c4d', stroke: INK, width: W },
  { d: 'M24 13.8L44 24L24 34.2L4 24Z', fill: '#ffc83d', stroke: INK, width: W },
  { d: 'M24 6L44 16.2L24 26.4L4 16.2Z', fill: '#38c0ae', stroke: INK, width: W },
  { d: 'M13.4 15.8L23.6 10.6', stroke: SHINE, width: 2.4 },
];

/** Paint chart: one colour from light to dark. */
const SHADES: Shape[] = [
  { d: roundRect(5, 7, 38, 34, 5), fill: '#ffffff', stroke: INK, width: 2.6 },
  { d: 'M9.4 11.4H19V36.6H9.4Z', fill: '#bfe0fb' },
  { d: 'M19 11.4H29V36.6H19Z', fill: '#58a8de' },
  { d: 'M29 11.4H38.6V36.6H29Z', fill: '#1d4e9e' },
];

/** A covered picture: what is under the cloth? */
const COVERED: Shape[] = [
  { d: 'M8.4 8H39.6V36H8.4Z', fill: '#d9a05c', stroke: INK, width: W },
  {
    d: 'M5.4 12.4C5.4 8 8 5 12.4 5H35.6C40 5 42.6 8 42.6 12.4V41.4C39.6 44.6 37.4 44.4 35.2 41.6C32.6 44.8 29.4 44.8 27.4 41.6C25 44.8 22 44.8 19.8 41.6C17.4 44.8 14.4 44.6 12.4 41.6C10.4 44.4 7.6 44.4 5.4 41.4Z',
    fill: '#8a6fd8',
    stroke: INK,
    width: 2.6,
  },
  { d: 'M11.6 33V40M36.4 31V40', stroke: '#6a4fb8', width: 2.4 },
  { d: 'M18 17.4C18 13.4 20.6 11.4 24.2 11.4C28 11.4 30.6 13.6 30.6 17C30.6 21.6 24.6 21.6 24.6 26.4', stroke: '#ffffff', width: 5 },
  { d: circle(24.6, 33.4, 3), fill: '#ffffff' },
];

export const TWISTS: Record<TwistId, Shape[]> = {
  classic: FRAME,
  sparkle: HIDDEN_STAR,
  mystery: COVERED,
  mirror: REFLECTION,
  layer: LAYERS,
  gradient: SHADES,
};

/** Combo splash, tinted by the HUD through currentColor. */
export const SPLAT_D =
  'M24 3.4C27.4 3.4 27 9.6 31 9.4C34.6 9.2 38 5 40.6 7.8C43.2 10.8 37.4 13.8 38.6 17.6C39.6 20.8 45.4 20.4 45.4 24.4C45.4 28.4 39.4 27.6 38.4 31.2C37.4 34.8 42.6 38.4 39.6 41.2C36.8 43.8 33.6 38.4 30 39.2C26.6 40 27 45 23.4 45C19.8 45 20.4 39.8 17 38.8C13.6 37.8 10.2 43 7.4 40.2C4.8 37.4 10 34.2 9 30.8C8 27.4 2.6 28 2.6 24C2.6 20.2 8.4 20.8 9.6 17.4C10.8 14 5.4 10.6 8.2 7.8C11 5.2 14.2 10 17.4 9.2C20.8 8.4 20.6 3.4 24 3.4Z';

// ---- World shelves ----

const PETALS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const at = (r: number, off: number) => `${(24 + Math.cos(a + off) * r).toFixed(1)} ${(17.4 + Math.sin(a + off) * r).toFixed(1)}`;
  return `M${at(6, -0.26)}Q${at(15.6, -0.36)} ${at(16.4, 0)}Q${at(15.6, 0.36)} ${at(6, 0.26)}Z`;
}).join('');

const SUNFLOWER: Shape[] = [
  { d: 'M24 26V46', stroke: INK, width: 6.4 },
  { d: 'M24 26V46', stroke: '#4a9e3a', width: 3 },
  { d: 'M24 42C16.6 43 11 39 10.4 33C17.4 32 23 35.4 24 42ZM24 40C25 33.6 30.6 30.6 37.6 31.6C37 37.6 31.4 41 24 40Z', fill: '#5cb848', stroke: INK, width: 2 },
  { d: PETALS, fill: '#ffc83d', stroke: INK, width: 2 },
  { d: circle(24, 17.4, 7.6), fill: '#8a5230', stroke: INK, width: 2 },
  { d: circle(21.4, 16.4, 1.2) + circle(26.6, 16.4, 1.2), fill: '#ffffff' },
  { d: 'M21.8 19.8C23 21 25 21 26.2 19.8', stroke: '#ffffff', width: 1.4 },
];

const CARROT: Shape[] = [
  { d: 'M29 16C27 9 30 5 34 3.4C34 7 34.4 8 33.4 11C37 7.4 40.4 6.8 44 8C42.4 11 40 12.4 37 14C40 13.6 42.6 14.4 44.6 17C40.6 20.6 36 21 32 19Z', fill: '#5cb848', stroke: INK, width: 2.2 },
  { d: 'M22 15.6C27 11.6 35.6 19.4 32 25.4C27.6 33 15 42.4 6.6 45C4.4 45.6 3 44 3.6 41.8C6 33.4 14.8 21.4 22 15.6Z', fill: '#ff8a2b', stroke: INK, width: 2.6 },
  { d: 'M18.6 22.4L23 26.6M12.4 30L16.4 34M26.6 30.4L23.4 27.4', stroke: '#c25a12', width: 2.2 },
  { d: 'M22.4 18.4C24 17.4 25.6 17.6 27 18.4', stroke: SHINE, width: 2.2 },
];

const EGG: Shape[] = [
  { d: 'M24 6C31.4 6 38 17 38 26.4C38 34.4 32 39.6 24 39.6C16 39.6 10 34.4 10 26.4C10 17 16.6 6 24 6Z', fill: '#fff6e2', stroke: INK, width: 2.6 },
  { d: circle(18, 19.6, 2.4) + circle(28.4, 14.6, 2) + circle(31.4, 23.4, 2.8) + circle(22.4, 27.4, 1.8), fill: '#e8b98a' },
  { d: 'M5.4 31.4C7.4 29.4 8.6 32.6 11 31.6C13.6 30.4 14.4 33 17 32.6C20 32 21 34 24 33.4C27 34 28 32 31 32.6C33.6 33 34.4 30.4 37 31.6C39.4 32.6 40.6 29.4 42.6 31.4C42.6 39.4 34.4 44.6 24 44.6C13.6 44.6 5.4 39.4 5.4 31.4Z', fill: '#d9a05c', stroke: INK, width: W },
  { d: 'M10 36.6L18 38.4M20 41L30 39.4M31 37.4L38.4 35.8', stroke: '#9c6430', width: 2.2 },
  { d: 'M16.6 13.4C17.8 11.4 19.2 10.2 20.6 9.6', stroke: '#ffffff', width: 2.4 },
];

const FISH: Shape[] = [
  { d: 'M31 24L43 13.4C45 11.8 46.8 13 46.2 15.4C45 20.4 45 27.6 46.2 32.6C46.8 35 45 36.2 43 34.6Z', fill: '#ff9f1c', stroke: INK, width: W },
  { d: 'M15 12.4C18 6 25 5 29.6 8.6C28.4 11 28.6 13 29.6 15ZM17 35.6C20 41.4 25.6 41.6 29 38.6C28 36.6 28.4 35 29.4 33.4Z', fill: '#ff9f1c', stroke: INK, width: 2.2 },
  { d: 'M2.4 24.6C6 14.6 15 10.4 22.6 10.4C31 10.4 36.4 17 38 24C36.4 31 31 37.6 22.6 37.6C15 37.6 6 34 2.4 24.6Z', fill: '#ff7b3d', stroke: INK, width: 2.6 },
  { d: 'M19.4 11.6C22.6 19.6 22.6 28.6 19.4 36.6C21.6 37 24 37 26 36.8C29 28.6 29 19.4 26 11.2C24 10.8 21.6 11 19.4 11.6Z', fill: '#ffffff' },
  { d: circle(12, 21, 3.4), fill: '#ffffff', stroke: INK, width: 1.6 },
  { d: circle(11.6, 21.2, 1.6), fill: INK },
  { d: 'M7 28.4C8.6 30 10.6 30.2 12.4 29.4', stroke: INK, width: 2 },
];

const SHELL: Shape[] = [
  { d: 'M17.4 37.4H30.6L34 44H14Z', fill: '#f58fb0', stroke: INK, width: W },
  { d: 'M24 5C27.6 5 29.4 7 30.8 9.4C34 8.4 37.4 10 38.2 13.6C41.6 14.4 43.6 17.4 42.8 21C45.4 24.6 44 28.4 40.8 30L29.4 40H18.6L7.2 30C4 28.4 2.6 24.6 5.2 21C4.4 17.4 6.4 14.4 9.8 13.6C10.6 10 14 8.4 17.2 9.4C18.6 7 20.4 5 24 5Z', fill: '#ffb7cb', stroke: INK, width: 2.6 },
  { d: 'M24 12V36M16.4 14.6L21 36M31.6 14.6L27 36M10.6 21L18 34.6M37.4 21L30 34.6', stroke: '#d9628a', width: 2.2 },
  { d: 'M11.6 17C12.6 15.6 13.6 14.8 15 14', stroke: '#ffffff', width: 2.2 },
];

const STARFISH: Shape[] = [
  {
    d: 'M24 3.6C27.6 3.6 28.8 11 31.4 14.4C35 16.4 44 14.8 45 18.4C46 22 38.6 25.4 36.6 29C36 33 39.8 40.6 36.8 42.8C33.8 45 28.2 38.6 24 38.2C19.8 38.6 14.2 45 11.2 42.8C8.2 40.6 12 33 11.4 29C9.4 25.4 2 22 3 18.4C4 14.8 13 16.4 16.6 14.4C19.2 11 20.4 3.6 24 3.6Z',
    fill: '#ff8a5b',
    stroke: INK,
    width: 2.6,
  },
  { d: circle(24, 11, 1.6) + circle(37.6, 20.6, 1.6) + circle(10.4, 20.6, 1.6) + circle(33, 37.4, 1.6) + circle(15, 37.4, 1.6), fill: '#ffd9c4' },
  { d: circle(20, 23.4, 1.8) + circle(28, 23.4, 1.8), fill: INK },
  { d: 'M20.6 28C22.6 30.2 25.4 30.2 27.4 28', stroke: INK, width: 2 },
];

const PALM: Shape[] = [
  { d: 'M22.6 20C26 28 26.4 36 24.4 45H32C34 35.4 32 27 27.4 19Z', fill: '#b97a3f', stroke: INK, width: W },
  { d: 'M26 28.4L30.4 26.8M27 34.6L32 33.6M26.6 40.4L31.8 40', stroke: '#7a4a22', width: 2 },
  { d: 'M25 18C18 12 9 12.6 3 21.4C10 20.4 12 22 13 24.4C17 21 20.4 19.4 25 18ZM25 18C30 9.6 40 9.4 46 17.4C39.6 17.2 38 19 37.4 21.8C33 19 29.6 18 25 18Z', fill: '#38a35a', stroke: INK, width: 2.2 },
  { d: 'M25 18C24 9 16.4 3.6 7 6.4C12.6 9.4 13 12 12.4 14.4C17.4 14 21 15 25 18ZM25 18C25.4 9 31.6 3 40.6 4.4C36 8 35.6 10.4 36.6 13C32 13 28.4 14.6 25 18Z', fill: '#52c06c', stroke: INK, width: 2.2 },
  { d: circle(21.4, 21, 3.4) + circle(28.4, 21.4, 3.4), fill: '#8a5230', stroke: INK, width: 1.8 },
];

const BANANA: Shape[] = [
  { d: 'M12 4.4L18.4 3.4L19.6 9.6L14.4 11.4Z', fill: '#8a5a2c', stroke: INK, width: 2.2 },
  { d: 'M13.6 10.4L20 8.6C21 21.6 29.4 31.4 42.8 33.4C44.6 33.8 45 36 43.4 37C28 46.6 7 36.4 13.6 10.4Z', fill: '#ffdc4a', stroke: INK, width: 2.6 },
  { d: 'M16 24C18.6 32.6 27 38.4 37.4 37.6', stroke: '#d99a1c', width: 2.4 },
  { d: 'M17.4 13.6C18 18.6 19.6 22.4 22 25.6', stroke: '#fff6bf', width: 2.4 },
];

const LADYBUG: Shape[] = [
  { d: 'M18 10.4C17.4 6.6 15.4 4.4 12.4 4M30 10.4C30.6 6.6 32.6 4.4 35.6 4M8.4 22L3.4 19.6M7 30H2M9.4 37L5 40.4M39.6 22L44.6 19.6M41 30H46M38.6 37L43 40.4', stroke: INK, width: 2.6 },
  { d: 'M13.4 17C13.4 11 18 7.4 24 7.4C30 7.4 34.6 11 34.6 17Z', fill: '#4a3a48', stroke: INK, width: W },
  { d: circle(19.6, 13, 2) + circle(28.4, 13, 2), fill: '#ffffff' },
  { d: 'M24 14.6C34 14.6 41 20.6 41 29C41 38 34 44.6 24 44.6C14 44.6 7 38 7 29C7 20.6 14 14.6 24 14.6Z', fill: '#e8413c', stroke: INK, width: 2.6 },
  { d: 'M24 15V44', stroke: INK, width: 2.4 },
  { d: circle(16, 24, 3.2) + circle(32, 24, 3.2) + circle(14.6, 34.4, 3) + circle(33.4, 34.4, 3), fill: INK },
  { d: 'M11.4 25C12 22.4 13.4 20.6 15.4 19.4', stroke: SHINE, width: 2.2 },
];

const LOLLIPOP: Shape[] = [
  { d: 'M24 32V46', stroke: INK, width: 6.4 },
  { d: 'M24 32V45.6', stroke: '#fff3e6', width: 3 },
  { d: circle(24, 18.6, 15.8), fill: '#ff8fb8', stroke: INK, width: 2.6 },
  { d: 'M24 18.6C24 9.6 36 8 38.6 17.4A14.6 14.6 0 0 1 30.4 31.6C35 23.4 29 18.6 24 18.6Z', fill: '#ffe06b' },
  { d: 'M24 18.6C32 21.6 29 33 19.6 32.6A14.6 14.6 0 0 1 9.6 22.6C17 28 23 24.6 24 18.6Z', fill: '#6fd8c0' },
  { d: 'M24 18.6C19 25.6 8.4 20.8 9.4 14.6A14.6 14.6 0 0 1 19.8 4.6C13.4 12 18 18.6 24 18.6Z', fill: '#b794f4' },
  { d: circle(24, 18.6, 2.8), fill: '#ffffff' },
  { d: 'M12.8 13C14.4 9.6 17.2 7.6 20.6 7', stroke: SHINE, width: 2.6 },
];

const CUPCAKE: Shape[] = [
  { d: 'M10 28H38L34.6 42.4C34.2 44 33 45 31.4 45H16.6C15 45 13.8 44 13.4 42.4Z', fill: '#38c0ae', stroke: INK, width: 2.6 },
  { d: 'M18 30L19.4 43.4M24 30V43.4M30 30L28.6 43.4', stroke: '#1d8577', width: 2.4 },
  { d: 'M9 30C4.6 28.4 5 21.6 10.4 21C9.8 15 15.4 12.4 18.6 14C19.4 8.6 28.6 8.6 29.4 14C32.6 12.4 38.2 15 37.6 21C43 21.6 43.4 28.4 39 30Z', fill: '#ffb1cf', stroke: INK, width: 2.6 },
  { d: circle(24, 7.6, 4.2), fill: '#ee4a5e', stroke: INK, width: 2.2 },
  { d: 'M14.4 20.4L16.6 22M23.4 16.4L25.6 18M31 20.6L33 19M20 25.4L22 24M29 26L31 27', stroke: '#ffffff', width: 2.4 },
];

const CANDY: Shape[] = [
  { d: 'M14.4 24L4.6 14.4C3.4 18 2.4 20 3 24C2.4 28 3.4 30 4.6 33.6ZM33.6 24L43.4 14.4C44.6 18 45.6 20 45 24C45.6 28 44.6 30 43.4 33.6Z', fill: '#ffe06b', stroke: INK, width: W },
  { d: circle(24, 24, 12.6), fill: '#ff6f9c', stroke: INK, width: 2.6 },
  { d: 'M17.4 14.6C22 19 23 28 19 35.6M26.4 12.6C31 18 31.4 29 27.4 35.6', stroke: '#ffffff', width: 3.6 },
  { d: 'M14.6 22C15 19.8 15.8 18.4 17 17.2', stroke: SHINE, width: 2.2 },
];

const FLAKE_ARMS = [0, 60, 120, 180, 240, 300].map((deg) => {
  const a = (deg * Math.PI) / 180;
  const at = (r: number, side: number) =>
    `${(24 + Math.sin(a) * r + Math.cos(a) * side).toFixed(1)} ${(24 - Math.cos(a) * r + Math.sin(a) * side).toFixed(1)}`;
  return `M${at(0, 0)}L${at(18.6, 0)}M${at(16.4, -6)}L${at(10.4, 0)}L${at(16.4, 6)}`;
}).join('');

const SNOWFLAKE: Shape[] = [
  { d: FLAKE_ARMS, stroke: '#1d5f94', width: 7.4 },
  { d: FLAKE_ARMS, stroke: '#bfeaff', width: 3.4 },
  { d: circle(24, 24, 3.6), fill: '#ffffff' },
];

const SNOWMAN: Shape[] = [
  { d: 'M12 28L4.4 22M5 27.4L4.4 22L9 20.6M36 28L43.6 22M43 27.4L43.6 22L39 20.6', stroke: '#7a4a22', width: 2.6 },
  { d: circle(24, 34, 12), fill: '#ffffff', stroke: INK, width: 2.6 },
  { d: circle(24, 17.6, 9), fill: '#ffffff', stroke: INK, width: 2.6 },
  { d: 'M15.4 8.8H32.6M18.6 8.4L19.2 2.8H28.8L29.4 8.4Z', fill: '#3b4a68', stroke: INK, width: 2.8 },
  { d: circle(20.8, 16, 1.5) + circle(27.2, 16, 1.5) + circle(24, 34, 1.7) + circle(24, 39.6, 1.7), fill: INK },
  { d: 'M24 18.4L31.6 20.2L24 21.6Z', fill: '#ff8a2b', stroke: INK, width: 1.4 },
  { d: 'M15.4 23.8C20.6 27.6 27.4 27.6 32.6 23.8L33.8 27C32.6 28.4 31.4 29 30 29.6L31.4 36L27 36.6L26 30.6C21.6 30.8 17.4 29.6 14.2 27Z', fill: '#ee4a5e', stroke: INK, width: 2 },
];

const MITTEN: Shape[] = [
  { d: 'M13 30V16.6C13 9.4 17.4 4.6 23.6 4.6C30 4.6 34 9.4 34 16.6V19.4C36 16 41.6 15.8 43.2 19.4C44.6 22.8 41 27.4 35.4 31Z', fill: '#4ea8de', stroke: INK, width: 2.6 },
  { d: 'M24 12.4L26 16L29.8 16.6L27 19.4L27.8 23.4L24 21.4L20.2 23.4L21 19.4L18.2 16.6L22 16Z', fill: '#ffffff' },
  { d: roundRect(9.4, 30, 28.6, 13.4, 4.4), fill: '#ffffff', stroke: INK, width: 2.6 },
  { d: 'M16 34V39.4M22 34V39.4M28 34V39.4M33.4 34V39.4', stroke: '#a9c7dc', width: 2.4 },
];

const ROCKET: Shape[] = [
  { d: 'M18.6 38H29.4C29 42 27 44.6 24 47C21 44.6 19 42 18.6 38Z', fill: '#ffb52e', stroke: '#c2411c', width: 2.2 },
  { d: 'M15.4 24L7 32.6C6.2 33.4 6 34.6 6.2 35.8L7.4 41.4L16.4 36.6ZM32.6 24L41 32.6C41.8 33.4 42 34.6 41.8 35.8L40.6 41.4L31.6 36.6Z', fill: '#ee4a5e', stroke: INK, width: W },
  { d: 'M24 2.4C30 6.4 34.2 14 34.2 23C34.2 29 33 34 31 38.4H17C15 34 13.8 29 13.8 23C13.8 14 18 6.4 24 2.4Z', fill: '#f4f6fb', stroke: INK, width: 2.6 },
  { d: 'M24 2.4C27.8 4.8 30.8 8.8 32.6 13.4H15.4C17.2 8.8 20.2 4.8 24 2.4Z', fill: '#ee4a5e', stroke: INK, width: 2.2 },
  { d: circle(24, 21.4, 5.4), fill: '#7fdcf5', stroke: INK, width: 2.4 },
  { d: 'M17.4 31.6H30.6', stroke: '#b4bdd0', width: 2.6 },
  { d: 'M21.2 20.6C21.6 19.4 22.4 18.8 23.4 18.6', stroke: '#ffffff', width: 1.8 },
];

const PLANET: Shape[] = [
  { d: 'M8.4 31.4C2.4 35.6 1.4 39 4.4 40C10 41.6 24 34.4 34 26C43 18.4 47.6 11 44.4 8.6C42.6 7.4 39 8.6 34.6 11', stroke: INK, width: 7 },
  { d: 'M8.4 31.4C2.4 35.6 1.4 39 4.4 40C10 41.6 24 34.4 34 26C43 18.4 47.6 11 44.4 8.6C42.6 7.4 39 8.6 34.6 11', stroke: '#ffe06b', width: 3 },
  { d: circle(23.4, 24, 14.6), fill: '#9872e8', stroke: INK, width: 2.6 },
  { d: 'M10.4 19C17 22 28 19.6 35.6 16.6M10.4 28.6C15 30.6 20 30 24 28.4', stroke: '#c9adff', width: 3.4 },
  { d: 'M8.6 33C16 34.4 28 28.6 36.6 20.6', stroke: INK, width: 7 },
  { d: 'M7.4 33C15.6 34.6 28 28.6 37 20.2', stroke: '#ffe06b', width: 3 },
  { d: 'M15.4 15.6C17 13.8 19 12.8 21.4 12.6', stroke: SHINE, width: 2.4 },
];

const MOON: Shape[] = [
  { d: 'M29.6 4.6C18 3 7 11.6 7 24C7 35.4 16 44 27 44C34.4 44 40.6 40 43.8 34C31.4 36 22.6 27.8 23 18C23.2 12.4 25.6 7.6 29.6 4.6Z', fill: '#ffe48a', stroke: INK, width: 2.6 },
  { d: circle(15.4, 27, 2.6) + circle(22.4, 36.4, 2) + circle(14.6, 17.4, 1.6), fill: '#e0b23c' },
  { d: 'M37 8L38.6 12.4L43 13L39.6 16L40.6 20.4L37 18L33.4 20.4L34.4 16L31 13L35.4 12.4Z', fill: '#ffc83d', stroke: INK, width: 1.8 },
];

export interface WorldKit {
  emblem: Shape[];
  /** Two companions for the shelf and the studio wall. */
  props: readonly [Shape[], Shape[]];
  /** Painted pegboard and its holes, by day and at bedtime. Space is always night. */
  day: readonly [wall: string, hole: string];
  night: readonly [wall: string, hole: string];
}

export const WORLD_KITS: Record<WorldId, WorldKit> = {
  1: { emblem: SUNFLOWER, props: [EGG, CARROT], day: ['#dcebb4', '#b7cf86'], night: ['#3b422a', '#2a301d'] },
  2: { emblem: FISH, props: [SHELL, STARFISH], day: ['#bfe7f6', '#8fcae3'], night: ['#24414f', '#172f3b'] },
  3: { emblem: PALM, props: [BANANA, LADYBUG], day: ['#bfe5b4', '#8fc886'], night: ['#264230', '#183021'] },
  4: { emblem: LOLLIPOP, props: [CUPCAKE, CANDY], day: ['#fcd5e5', '#eba9c6'], night: ['#4c2e40', '#38202f'] },
  5: { emblem: SNOWFLAKE, props: [SNOWMAN, MITTEN], day: ['#d9edf9', '#a9cde4'], night: ['#2d3f52', '#1f2d3c'] },
  6: { emblem: ROCKET, props: [PLANET, MOON], day: ['#2f2867', '#1d1846'], night: ['#251f54', '#161236'] },
};

/** Wall colours of a world as CSS variables; the stylesheet picks day or night. */
export function wallVars(worldId: WorldId): string {
  const { day, night } = WORLD_KITS[worldId];
  return `--day-wall:${day[0]};--day-hole:${day[1]};--night-wall:${night[0]};--night-hole:${night[1]}`;
}
