import type { PetStationId } from '../../core/types';
import type { Box, Brush } from './brush';
import { INK } from './petParts';
import { box, ellipse, heart, mix, placed, star, svgOf, type Shape } from './shapes';

/** Small objects, drawn around their centre on a 48 unit square. */
const ITEM_BOX: Box = [-27, -27, 54, 54];
const VIEW = '-25 -25 50 50';

const LINE = { stroke: INK, width: 2.8 } as const;
const ink = (d: string, width = 2.2, alpha?: number): Shape => ({ d, stroke: INK, width, alpha });
const shine = (d: string, width = 3): Shape => ({ d, stroke: '#ffffff', width, alpha: 0.85 });
const sewn = (d: string, color: string, width = 1.6): Shape => ({ d, stroke: color, width, dash: [3.6, 3.4] });

const FOOD: Record<string, () => Shape[]> = {
  onigiri: () => {
    const rice = 'M0 -20C5 -20 8 -15 12 -8L20 6C23 13 20 19 13 19H-13C-20 19 -23 13 -20 6L-12 -8C-8 -15 -5 -20 0 -20Z';
    return [
      { d: rice, fill: '#e9ddc9' },
      { d: 'M-1 -19C4 -19 7 -14 10 -8L17 5C19 11 17 15 11 15H-14C-19 15 -21 11 -18 5L-11 -8C-8 -14 -5 -19 -1 -19Z', fill: '#fffdf6', clip: rice },
      { d: 'M-6 -11l2 -3M4 -8l3 1M-12 1l2 -3M10 1l1 3M-1 -3l3 -1', stroke: '#d9c8ae', width: 2 },
      { d: rice, ...LINE },
      { d: 'M-8.5 4H8.5V19H-8.500Z', fill: '#33493c', ...LINE },
      sewn('M-5 8H5', '#7ea58c'),
    ];
  },
  toast: () => {
    const crust = 'M-16 -3C-24 -6 -22 -19 -10 -19H10C22 -19 24 -6 16 -3V14Q16 19 11 19H-11Q-16 19 -16 14Z';
    return [
      { d: crust, fill: '#c98a48', ...LINE },
      { d: 'M-11.500 -6C-18 -9 -16 -14.500 -9 -14.500H9C16 -14.500 18 -9 11.500 -6V12Q11.500 14.500 9 14.500H-9Q-11.500 14.500 -11.500 12Z', fill: '#f9dcaa' },
      { d: 'M-6 -9l2 1M6 -10l1 2M-7 9l2 1M8 7l1 2', stroke: '#d9ac6c', width: 2 },
      { d: 'M-6 -3L4 -5L7 4L-3 6.500Z', fill: '#ffe27a', stroke: '#c79a2c', width: 1.8 },
    ];
  },
  fish: () => {
    const body = 'M-21 1C-16 -13 2 -15 11 -4C14 -8 18 -11 22 -12C21 -6 21 7 22 13C18 12 14 9 11 5C2 16 -16 14 -21 1Z';
    return [
      { d: 'M-6 -10C-4 -17 4 -17 7 -16L6 -7ZM-5 11C-3 17 2 17 5 16L4 9Z', fill: '#4d8fb0', ...LINE },
      { d: body, fill: '#7cbfdb' },
      { d: 'M-21 2C-12 6 2 6 11 4C2 16 -16 14 -21 2Z', fill: '#d8f0f6', clip: body },
      { d: 'M-7 -8Q-2 1 -7 9', stroke: '#3f7d9c', width: 2.4 },
      { d: 'M-1 -5q4 3 0 6M5 -4q4 3 0 6M-1 4q4 2 0 5M15 -5L19 -7M15 6L19 8', stroke: '#4d8fb0', width: 2 },
      { d: body, ...LINE },
      { d: ellipse(-13, -2, 2.6), fill: INK },
      { d: ellipse(-13.8, -2.8, 0.9), fill: '#ffffff' },
    ];
  },
  egg: () => {
    const white = 'M-4 -17C4 -21 13 -18 15 -10C22 -8 23 3 17 8C17 16 6 21 -2 17C-9 21 -19 16 -18 8C-24 3 -21 -8 -14 -9C-13 -14 -9 -17 -4 -17Z';
    return [
      { d: white, fill: '#ded2c2' },
      { d: 'M-4 -17C4 -21 12 -18 14 -10C20 -8 20 1 15 6C15 13 5 17 -3 13C-9 17 -17 13 -16 6C-22 2 -20 -8 -14 -9C-13 -14 -9 -17 -4 -17Z', fill: '#ffffff', clip: white },
      { d: white, ...LINE },
      { d: ellipse(0, 0, 9), fill: '#ffb21f', stroke: '#c47a0c', width: 2 },
      shine('M-5 -1Q-4 -5 0 -5.500'),
    ];
  },
  cheese: () => {
    const side = 'M-21 0H21V13Q21 17 17 17H-17Q-21 17 -21 13Z';
    return [
      { d: 'M-21 0L6 -17C15 -17 21 -10 21 0Z', fill: '#ffe28a', ...LINE },
      { d: side, fill: '#ffc93f', ...LINE },
      { d: ellipse(-9, 8, 4.2) + ellipse(6, 11, 3) + ellipse(14, 5, 3.4), fill: '#dd9a1f' },
      { d: ellipse(6, -7, 3.6, 2.4), fill: '#e5b04a' },
      ink('M-21 0H21'),
    ];
  },
  broccoli: () => {
    const top = 'M-12 4C-21 5 -24 -6 -17 -10C-18 -18 -8 -22 -3 -18C2 -24 13 -22 14 -14C22 -13 24 -2 16 2C12 7 4 6 0 4C-4 7 -9 7 -12 4Z';
    return [
      { d: 'M-7 2C-6 9 -8 14 -10 19H10C8 14 6 9 7 2Z', fill: '#a9d08a', ...LINE },
      ink('M0 8V16', 2, 0.5),
      { d: top, fill: '#3f9a63' },
      { d: 'M-12 2C-19 2 -21 -6 -15 -9C-15 -16 -7 -19 -3 -15C1 -20 10 -19 11 -12C16 -11 17 -4 12 -2C6 2 -6 3 -12 2Z', fill: '#58b87c', clip: top },
      { d: 'M-12 -5q2 -4 6 -3M0 -12q4 -3 7 0M2 -3q4 -3 8 -1M-6 -12l1 2', stroke: '#2f7a4b', width: 2.2 },
      { d: top, ...LINE },
    ];
  },
  carrot: () => {
    const root = 'M-10 -8C-4 -14 8 -12 10 -4C11 6 -2 17 -13 21C-17 22 -19 20 -18 16C-16 6 -14 -4 -10 -8Z';
    return [
      { d: 'M2 -11C-4 -18 -2 -22 2 -23C5 -20 6 -16 5 -12C9 -20 14 -22 17 -20C17 -15 13 -11 8 -9C14 -13 19 -11 20 -7C16 -3 10 -4 6 -6Z', fill: '#57a96b', ...LINE },
      { d: root, fill: '#f07f3c' },
      { d: 'M-8 -7C-3 -12 3 -11 5 -8C-2 0 -10 10 -16 19C-18 12 -13 -3 -8 -7Z', fill: '#ff9d5c', clip: root },
      { d: 'M-11 0L-5 2M6 1L0 -2M-13 9L-8 10M-1 9L-5 6', stroke: '#b9521c', width: 2.2 },
      { d: root, ...LINE },
    ];
  },
  strawberry: () => {
    const berry = 'M0 21C-10 18 -21 4 -19 -6C-17 -14 -7 -15 0 -11C7 -15 17 -14 19 -6C21 4 10 18 0 21Z';
    return [
      { d: berry, fill: '#e8455c' },
      { d: 'M-3 15C-11 11 -18 1 -16 -6C-14 -12 -7 -12 -2 -9C-10 -3 -10 8 -3 15Z', fill: '#ff7d8b', clip: berry },
      { d: 'M-9 -2v2.500M0 0v2.500M9 -2v2.500M-6 7v2.500M6 7v2.500M0 13v2.500', stroke: '#ffe7a6', width: 2.6 },
      { d: berry, ...LINE },
      { d: 'M0 -11C-6 -7 -12 -8 -15 -12C-10 -13 -8 -16 -4 -16C-3 -19 0 -22 3 -23L4 -17C9 -17 11 -13 15 -12C12 -8 6 -7 0 -11Z', fill: '#57a96b', ...LINE, width: 2.4 },
    ];
  },
  apple: () => {
    const fruit = 'M0 -10C5 -15 17 -15 20 -4C23 9 12 21 5 20C2 19 -2 19 -5 20C-12 21 -23 9 -20 -4C-17 -15 -5 -15 0 -10Z';
    return [
      { d: 'M0 -9C0 -15 1 -19 4 -22', stroke: INK, width: 5 },
      { d: 'M0 -9C0 -15 1 -19 4 -22', stroke: '#8a5a3c', width: 1.6 },
      { d: 'M4 -15C7 -23 15 -23 19 -20C17 -13 10 -11 4 -15Z', fill: '#68b36f', ...LINE, width: 2.4 },
      { d: fruit, fill: '#d63a44' },
      { d: 'M-4 -9C1 -9 6 -9 9 -8C14 3 4 16 -5 17C-13 16 -20 5 -17 -4C-15 -11 -9 -12 -4 -9Z', fill: '#ee5c5f', clip: fruit },
      { d: fruit, ...LINE },
      shine('M-13 0Q-13 -6 -8 -7', 3.4),
    ];
  },
  banana: () => {
    const peel = 'M12 -21C16 -22 18 -20 17 -17C23 2 8 20 -13 18C-18 17 -20 12 -16 10C-3 10 8 0 10 -16Z';
    return [
      { d: peel, fill: '#f2bd2c' },
      { d: 'M12 -18C16 0 2 15 -15 14C-3 14 8 2 11 -14Z', fill: '#ffe680', clip: peel },
      { d: 'M14 -14C18 0 6 14 -10 15', stroke: '#b98412', width: 2 },
      { d: peel, ...LINE },
      { d: 'M11 -18L16.500 -19M-17 11L-14 17', stroke: INK, width: 3.6 },
    ];
  },
  milk: () => [
    { d: 'M-12 -9L-7 -21H7L12 -9V17Q12 20 9 20H-9Q-12 20 -12 17Z', fill: '#ffffff', ...LINE },
    { d: 'M-12 -9L-7 -21H7L12 -9Z', fill: '#7fb8dd', ...LINE },
    { d: 'M-7 -21H7V-24H-7Z', fill: '#5f9cc6', ...LINE, width: 2.4 },
    { d: 'M-12 -1C-6 -3 -3 2 -6 6C-8 9 -12 8 -12 8ZM12 5C7 4 4 8 6 12C8 15 12 14 12 14ZM1 -9C1 -4 7 -3 8 -9Z', fill: '#5b4a46' },
    { d: heart(-3, 14, 2.6), fill: '#ef6f82' },
  ],
  water: () => {
    const glass = 'M-14 -17H14L10.500 17Q10 20 7 20H-7Q-10 20 -10.500 17Z';
    return [
      { d: glass, fill: '#eefafd' },
      { d: 'M-15 -5Q-7 -10 0 -5T15 -5V22H-15Z', fill: '#5cb9de', clip: glass },
      { d: 'M-15 -3Q-7 -8 0 -3T15 -3', stroke: '#c9effb', width: 2.4, clip: glass },
      { d: ellipse(-3, 8, 2.2) + ellipse(4, 13, 1.7) + ellipse(4, 3, 1.5), fill: '#d5f3fc' },
      { d: glass, ...LINE },
      shine('M-9 -12L-7 4', 2.8),
    ];
  },
  donut: () => {
    const ring = `${ellipse(0, 1, 21, 19)}M7 1A7 6 0 1 1 -7 1A7 6 0 1 1 7 1Z`;
    const icing = 'M-18 0C-20 -12 -8 -17 1 -16C12 -16 20 -9 18 1C17 8 11 6 9 10C6 14 1 9 -3 12C-8 15 -10 9 -13 9C-17 8 -18 4 -18 0ZM7 1A7 6 0 1 0 -7 1A7 6 0 1 0 7 1Z';
    return [
      { d: ring, fill: '#d79c5c', ...LINE },
      { d: icing, fill: '#ff8fab', stroke: '#b84c6d', width: 2 },
      { d: 'M-13 -4l2 -3M-5 -11l3 1M6 -11l2 2M13 -4l1 3M11 4l-3 1M-12 4l3 1M0 11l1 -2', stroke: '#fff3b0', width: 2.6 },
      { d: 'M-9 -8l2 1M13 -8l-1 2M-3 10l-2 -1', stroke: '#7fd0e8', width: 2.6 },
    ];
  },
  candy: () => [
    { d: 'M-11 -5L-23 -13C-24 -7 -21 -3 -18 0C-22 4 -24 9 -22 14L-10 6ZM11 -6L22 -14C24 -8 22 -4 18 0C22 4 24 8 23 13L11 5Z', fill: '#ffd166', ...LINE },
    { d: ellipse(0, 0, 13), fill: '#b574ee' },
    { d: 'M-12 -5C-4 -8 3 -5 6 1C8 6 5 10 0 13C10 13 14 5 12 -4C8 -13 -6 -15 -12 -5Z', fill: '#d9b0fb' },
    { d: ellipse(0, 0, 13), ...LINE },
    shine('M-7 3Q-9 -4 -4 -7'),
  ],
};

const BALL_D = ellipse(0, 0, 21);

/** The play ball in the colour the engine picked. */
export function ballShapes(color: string): Shape[] {
  return [
    { d: BALL_D, fill: mix(color, INK, 0.24) },
    { d: ellipse(-2.5, -3, 20), fill: color, clip: BALL_D },
    { d: 'M-21 -8C-8 -2 8 -2 21 -8V-24H-21ZM-21 9C-8 3 8 3 21 9V24H-21Z', fill: mix(color, '#ffffff', 0.55), alpha: 0.75, clip: BALL_D },
    sewn('M-20 -8C-8 -2 8 -2 20 -8M-20 9C-8 3 8 3 20 9', mix(color, INK, 0.5), 1.8),
    { d: BALL_D, ...LINE },
    { d: star(0, 0.5, 9.5, 0.56), fill: '#fff6dc', stroke: INK, width: 2 },
    shine('M-15 -8Q-12 -15 -5 -17', 3.2),
  ];
}

const HAND_D =
  'M-9 21C-13 14 -20 8 -20 3C-20 -1 -15 -2 -11 3L-9 5V-14C-9 -19 -2 -19 -2 -14V-18C-2 -23 5 -23 5 -18V-15C5 -19 11 -19 11 -14V-9C12 -12 18 -12 18 -7V6C18 14 14 18 12 21Z';

const TOOL: Record<string, () => Shape[]> = {
  hand: () => {
    const mitt = 'M-13 13V-6C-13 -20 9 -22 12 -8C15 -12 22 -10 21 -3C20 3 15 8 12 10V13Z';
    return [
      { d: mitt, fill: '#4fae95' },
      { d: 'M-11 13V-6C-11 -16 -1 -19 5 -15C1 -8 1 4 3 13Z', fill: '#7fd0ba', clip: mitt },
      sewn('M-8 8V-5C-8 -12 4 -15 7 -7', '#ffffff'),
      ink('M12 -8C11 -5 11 -2 12 1', 2.2),
      { d: mitt, ...LINE },
      { d: box(-16, 11, 31, 10, 4), fill: '#fff3df', ...LINE },
      ink('M-9 14v4M-3 14v4M3 14v4M9 14v4', 1.8, 0.5),
    ];
  },
  shower: () => [
    { d: 'M-6 -9C-12 -2 -20 6 -18 21', stroke: INK, width: 9.5 },
    { d: 'M-6 -9C-12 -2 -20 6 -18 21', stroke: '#e9f0f3', width: 4.6 },
    { d: 'M-12 -8C-11 -20 6 -26 16 -15L-3 5C-8 4 -12 -1 -12 -8Z', fill: '#c4d6de', ...LINE },
    { d: 'M-5 8C-9 5 14 -19 18 -15C21 -11 0 12 -5 8Z', fill: '#f4a259', ...LINE },
    { d: 'M4 10L2 16M11 4L9 11M18 -3L17 4M12 14L11 20M20 8L19 15', stroke: INK, width: 5.4 },
    { d: 'M4 10L2 16M11 4L9 11M18 -3L17 4M12 14L11 20M20 8L19 15', stroke: '#74cdee', width: 3 },
  ],
  soap: () => {
    const bar = 'M-20 5C-20 -3 -13 -5 0 -5C13 -5 20 -3 20 5C20 15 13 18 0 18C-13 18 -20 15 -20 5Z';
    return [
      { d: bar, fill: '#e98ba4' },
      { d: 'M-19 3C-19 -3 -12 -5 0 -5C12 -5 19 -3 19 3C19 9 12 11 0 11C-12 11 -19 9 -19 3Z', fill: '#ffb8c8', clip: bar },
      { d: heart(0, 3, 5), fill: '#e98ba4' },
      { d: bar, ...LINE },
      { d: ellipse(-10, -11, 7) + ellipse(2, -15, 6) + ellipse(12, -9, 5), fill: '#ffffff', stroke: '#5fa9c6', width: 2.4 },
      { d: 'M-13 -12q1 -3 3 -3M0 -17q1 -1 2 -1', stroke: '#9bd7ec', width: 2 },
    ];
  },
  towel: () => {
    const fold = (y: number, fill: string, band: string): Shape[] => {
      const d = `M-17 ${y}H13C20 ${y} 22 ${y + 4} 22 ${y + 8}C22 ${y + 12} 20 ${y + 16} 13 ${y + 16}H-17C-22 ${y + 16} -22 ${y} -17 ${y}Z`;
      return [
        { d, fill },
        { d: `M-10 ${y}h7v16h-7Z`, fill: band, clip: d },
        { d, ...LINE },
        ink(`M-18 ${y + 8}H12`, 2.2, 0.45),
      ];
    };
    return [...fold(4, '#f08a68', '#fff3df'), ...fold(-14, '#f7c15d', '#fff3df')];
  },
  dryer: () => [
    { d: 'M-2 4L2 20H12L9 2Z', fill: '#d9704f', ...LINE },
    { d: 'M-8 -15H8C17 -15 21 -9 21 -4C21 2 17 7 8 7H-8Z', fill: '#f08a68', ...LINE },
    { d: 'M-14 -13H-8V5H-14Z', fill: '#fff3df', ...LINE },
    { d: ellipse(11, -4, 4.5), fill: '#fff3df', stroke: INK, width: 2 },
    shine('M-2 -11H6', 2.8),
    { d: 'M-18 -10Q-22 -12 -24 -10M-18 -4H-25M-18 2Q-22 4 -24 2', stroke: '#63b7d6', width: 3 },
  ],
  brush: () => {
    const head = 'M-6 7C-16 1 -20 -12 -12 -19C-4 -25 9 -20 10 -9C11 -2 6 5 1 7L9 20Q9 24 4 23L-2 22Z';
    return [
      { d: head, fill: '#9a7bd0', ...LINE },
      { d: 'M-9 1C-15 -5 -15 -13 -9 -16C-3 -19 5 -16 6 -8C6 -2 1 2 -3 3C-5 3 -7 3 -9 1Z', fill: '#f6ddd0', stroke: INK, width: 2 },
      { d: `${ellipse(-8, -11, 1.5)}${ellipse(-2, -13, 1.5)}${ellipse(-9, -5, 1.5)}${ellipse(-3, -7, 1.5)}${ellipse(2, -9, 1.500)}${ellipse(-4, -1, 1.5)}${ellipse(2, -4, 1.500)}`, fill: INK },
      shine('M3 12L6 19', 2.6),
    ];
  },
  toothbrush: () => [
    ...placed(
      [
        { d: box(-24, -3.5, 48, 8, 4), fill: '#4fa8d0', ...LINE },
        { d: box(-21, -2, 20, 3, 1.5), fill: '#a7dcf0' },
        { d: box(5, -13, 17, 11, 2), fill: '#ffffff', ...LINE, width: 2.4 },
        ink('M10.500 -11V-4M16 -11V-4', 1.8, 0.55),
        { d: 'M5 -13C4 -19 11 -18 12 -16C14 -20 22 -19 22 -13Z', fill: '#ff9db1', ...LINE, width: 2.2 },
      ],
      0,
      3,
      -0.7
    ),
  ],
  cloth: () => {
    const cloth = 'M-17 -10C-8 -15 8 -17 18 -11C16 -1 18 8 16 16C6 20 -8 20 -18 15C-15 7 -18 -2 -17 -10Z';
    return [
      { d: cloth, fill: '#ef9fb4' },
      { d: 'M-17 -10C-8 -15 8 -17 18 -11C16 -2 12 4 2 5C-6 6 -14 10 -18 15C-15 7 -18 -2 -17 -10Z', fill: '#ffc9d6', clip: cloth },
      sewn('M-13 -6C-5 -10 6 -12 14 -8M-14 12C-6 15 4 15 12 13', '#b84c6d'),
      { d: cloth, ...LINE },
      { d: 'M-14 -12C-20 -18 -14 -24 -9 -20C-7 -18 -7 -16 -8 -13', stroke: INK, width: 2.8 },
      { d: 'M3 -5C6 -1 8 2 8 5A5 5 0 0 1 -2 5C-2 2 0 -1 3 -5Z', fill: '#79cdec', stroke: INK, width: 2 },
    ];
  },
  bandaid: () => placed(plasterShapes(), 0, 0, -0.65),
  stethoscope: () => [
    { d: 'M-15 -19C-19 -8 -16 1 -7 2C2 1 5 -8 1 -19M-7 2C-7 14 3 19 9 13C12 10 12 6 13 3', stroke: INK, width: 7 },
    { d: 'M-15 -19C-19 -8 -16 1 -7 2C2 1 5 -8 1 -19M-7 2C-7 14 3 19 9 13C12 10 12 6 13 3', stroke: '#5bb39a', width: 2.6 },
    { d: ellipse(-14, -20, 3.4) + ellipse(0, -20, 3.4), fill: '#fff3df', ...LINE, width: 2.4 },
    { d: ellipse(14, -3, 8.5), fill: '#e9eef0', ...LINE },
    { d: heart(14, -3, 4.2), fill: '#e8455c' },
  ],
  ball: () => ballShapes('#f08a5a'),
  bubbles: () => [
    { d: 'M-3 5L-14 21', stroke: INK, width: 8 },
    { d: 'M-3 5L-14 21', stroke: '#f4a259', width: 3.4 },
    { d: ellipse(2, -4, 11), fill: '#c9effb', alpha: 0.7 },
    { d: ellipse(2, -4, 11), stroke: INK, width: 8 },
    { d: ellipse(2, -4, 11), stroke: '#f4a259', width: 3.4 },
    { d: ellipse(17, -17, 6) + ellipse(18, 9, 4.6) + ellipse(-16, -14, 4.6), fill: '#e6f8fd', stroke: '#4d9dbb', width: 2.4 },
    shine('M14.500 -19q1 -2 3 -2M-3 -7q1 -4 5 -4', 2.4),
  ],
  petting: () => [
    { d: HAND_D, fill: '#f6c79b' },
    { d: 'M-8 21C-12 14 -17 8 -17 3C-14 0 -11 5 -7 9C-6 -4 -7 -10 -6 -16C-3 -18 -3 -8 0 -4C2 6 2 14 1 21Z', fill: '#ffddb8', clip: HAND_D },
    ink('M-2 -12V-2M5 -14V-2M11 -10V-1', 2, 0.55),
    { d: HAND_D, ...LINE },
    { d: heart(4, 9, 7), fill: '#e8455c', stroke: INK, width: 2.2 },
  ],
  lamp: () => [
    { d: 'M-2.500 4H2.500V16H-2.500Z', fill: '#c98a5a', ...LINE, width: 2.4 },
    { d: 'M-12 20C-12 15 12 15 12 20Z', fill: '#c98a5a', ...LINE },
    { d: 'M-10 -20H10L18 5Q0 11 -18 5Z', fill: '#6f78c4', ...LINE },
    sewn('M-14 2Q0 7 14 2', '#ffe6a1'),
    { d: 'M4 -16C-5 -17 -9 -7 -4 -2C0 2 7 1 9 -4C3 -3 -2 -9 4 -16Z', fill: '#ffe08a' },
    { d: star(8, -11, 3.6), fill: '#ffe08a' },
  ],
};

export function plasterShapes(): Shape[] {
  return [
    { d: box(-22, -9, 44, 18, 9), fill: '#f6bf8c', ...LINE },
    { d: box(-9, -7.500, 18, 15, 2), fill: '#ffe3c4', stroke: '#c4814e', width: 1.8 },
    { d: `${ellipse(-15.5, -3, 1.2)}${ellipse(-15.5, 3, 1.2)}${ellipse(15.5, -3, 1.2)}${ellipse(15.5, 3, 1.2)}`, fill: '#a8653a' },
    { d: star(0, 0.500, 6, 0.55), fill: '#e8455c' },
  ];
}

const STATION: Record<PetStationId, () => Shape[]> = {
  bath: () => [
    { d: 'M-13 19L-15 23M13 19L15 23', stroke: INK, width: 5 },
    { d: 'M-21 1H21L18 14Q16 20 10 20H-10Q-16 20 -18 14Z', fill: '#74c7b0', ...LINE },
    sewn('M-16 8H16', '#ffffff', 2),
    { d: 'M-15 -1C-22 -4 -18 -13 -11 -11C-10 -19 1 -20 4 -13C10 -18 19 -12 16 -5C18 -3 17 -1 15 -1Z', fill: '#ffffff', stroke: '#4d9dbb', width: 2.6 },
    { d: 'M-10 -6q1 -3 4 -3M4 -8q2 -3 5 -1', stroke: '#9bd7ec', width: 2.2 },
    { d: box(-24, -3, 48, 7, 3.5), fill: '#fff6e6', ...LINE },
  ],
  bento: () => [
    { d: box(-24, -15, 48, 34, 9), fill: '#e07a5f', ...LINE },
    { d: box(-19.500, -10.500, 39, 25, 5), fill: '#fff3df', stroke: INK, width: 2 },
    ink('M3 -10V14M3 2H19', 2),
    ...placed(FOOD.onigiri(), -8.5, 1.5, 0, 0.44),
    ...placed(FOOD.broccoli(), 11, -4.5, 0, 0.26),
    ...placed(FOOD.strawberry(), 11, 8, 0, 0.26),
  ],
  care: () => [
    ...toothShapes(),
    ...placed(TOOL.toothbrush(), 10, 10, 0, 0.62),
  ],
  play: () => [...placed(ballShapes('#e2628c'), -3, 3, -0.2, 0.92), { d: star(16, -15, 8, 0.52), fill: '#ffd166', ...LINE, width: 2.4 }],
};

function toothShapes(): Shape[] {
  const tooth = 'M0 -15C7 -21 20 -18 19 -5C18 4 14 7 12 17C11 22 5 22 4 16C3 10 2 7 0 7C-2 7 -3 10 -4 16C-5 22 -11 22 -12 17C-14 7 -18 4 -19 -5C-20 -18 -7 -21 0 -15Z';
  return [
    { d: tooth, fill: '#d5e4ea' },
    { d: 'M-2 -14C4 -18 14 -16 14 -6C13 2 8 4 0 4C-8 4 -13 4 -10 14C-14 6 -17 2 -17 -5C-18 -16 -8 -19 -2 -14Z', fill: '#ffffff', clip: tooth },
    { d: tooth, ...LINE },
    { d: 'M-8 -5v2M6 -5v2M-4 0q3 3 6 0', stroke: INK, width: 2.6 },
  ];
}

const THING: Record<string, () => Shape[]> = {
  heart: () => [
    { d: heart(0, 0, 19), fill: '#e2505f', ...LINE },
    { d: heart(-1, -1, 13), stroke: '#ffc6c4', width: 1.8, dash: [3.6, 3.4] },
    shine('M-13 -5Q-13 -11 -8 -12', 3.4),
  ],
  star: () => [
    { d: star(0, 1, 22, 0.54), fill: '#ffc83d', ...LINE },
    { d: star(0, 1, 15, 0.54), stroke: '#b57a10', width: 1.6, dash: [3.4, 3.2] },
  ],
  tooth: toothShapes,
  gift: () => [
    { d: box(-18, -5, 36, 26, 4), fill: '#ef8d62', ...LINE },
    { d: 'M-5 -5H5V21H-5Z', fill: '#ffe0a3', stroke: INK, width: 2 },
    { d: box(-21, -11, 42, 10, 4), fill: '#f6a57f', ...LINE },
    { d: 'M0 -11C-6 -12 -17 -13 -15 -20C-12 -26 -3 -20 0 -12C3 -20 12 -26 15 -20C17 -13 6 -12 0 -11Z', fill: '#ffd166', ...LINE },
    sewn('M-14 15H-8M8 15H14', '#ffffff'),
  ],
  camera: () => [
    { d: 'M-9 -13L-5 -19H5L9 -13Z', fill: '#a8d8cb', ...LINE },
    { d: box(-22, -13, 44, 30, 7), fill: '#74c7b0', ...LINE },
    { d: 'M-22 -4H22V2H-22Z', fill: '#fff6e6', stroke: INK, width: 1.8 },
    { d: ellipse(0, 2, 11), fill: '#fff6e6', ...LINE },
    { d: ellipse(0, 2, 6.5), fill: '#3d6a86', stroke: INK, width: 1.8 },
    { d: ellipse(-2, 0, 2), fill: '#ffffff' },
    { d: ellipse(15, -8.5, 2), fill: '#e8455c' },
  ],
  photo: () => [
    ...placed([{ d: box(-15, -17, 30, 35, 3), fill: '#e9d6c0', ...LINE }], 3, 0, 0.18),
    ...placed(
      [
        { d: box(-16, -18, 32, 36, 3), fill: '#fffdf6', ...LINE },
        { d: box(-11.5, -13.5, 23, 21, 1.5), fill: '#9fd6e6', stroke: INK, width: 1.8 },
        { d: 'M-7 6.500C-9 0 -7 -4 -5 -8L-2 -4H2L5 -8C7 -4 9 0 7 6.500Z', fill: '#f4a259', stroke: INK, width: 1.8 },
        { d: ellipse(-2.6, 0, 1.1) + ellipse(2.6, 0, 1.1), fill: INK },
      ],
      -2,
      1,
      -0.12
    ),
  ],
  hanger: () => [
    { d: 'M0 -9C0 -13 6 -12 6 -17C6 -22 -3 -23 -4 -17M0 -9L21 8C24 11 22 14 18 14H-18C-22 14 -24 11 -21 8Z', stroke: INK, width: 8.5 },
    { d: 'M0 -9C0 -13 6 -12 6 -17C6 -22 -3 -23 -4 -17M0 -9L21 8C24 11 22 14 18 14H-18C-22 14 -24 11 -21 8Z', stroke: '#d9a273', width: 3.6 },
  ],
  point: () => {
    const hand = 'M-6 2V-17C-6 -23 3 -23 3 -17V-4C5 -8 11 -7 11 -2C13 -5 18 -3 18 2V9C18 16 14 21 8 21H-1C-7 21 -10 17 -13 12L-18 5C-20 1 -15 -3 -11 1Z';
    return [
      { d: hand, fill: '#ffe0bd' },
      { d: 'M3 -4C5 -8 11 -7 11 -2C13 -5 18 -3 18 2V9C18 16 14 21 8 21H-1C6 18 10 12 9 4Z', fill: '#f6c79b', clip: hand },
      ink('M3 -4V4M11 -2V5', 2.2, 0.6),
      { d: hand, ...LINE },
    ];
  },
  tick: () => [
    { d: ellipse(0, 0, 19), fill: '#3f8f63', stroke: INK, width: 3.4 },
    { d: 'M-9 1L-3 8L10 -7', stroke: '#ffffff', width: 6 },
  ],
  bow: () => [
    { d: 'M-4 2C-12 -10 -21 -11 -22 -5C-23 3 -22 9 -19 12C-14 14 -8 9 -4 5ZM4 2C12 -10 21 -11 22 -5C23 3 22 9 19 12C14 14 8 9 4 5Z', fill: '#ef6f8e', ...LINE },
    { d: 'M-4 6L-10 18L-5 17L-2 20L1 8ZM4 6L10 18L5 17L2 20L-1 8Z', fill: '#d4577a', ...LINE, width: 2.4 },
    sewn('M-18 -5C-19 0 -19 5 -17 8M18 -5C19 0 19 5 17 8', '#ffd3de'),
    { d: ellipse(0, 3, 5.5, 6.5), fill: '#ffb8c8', ...LINE },
  ],
};

const all: Record<string, () => Shape[]> = { ...FOOD, ...TOOL, ...THING };
const itemCache = new Map<string, Shape[]>();

export function itemShapes(id: string): Shape[] {
  let shapes = itemCache.get(id);
  if (!shapes) {
    shapes = (all[id] ?? all.heart)();
    itemCache.set(id, shapes);
  }
  return shapes;
}

export const itemSvg = (id: string): string => svgOf(itemShapes(id), VIEW);
export const stationSvg = (id: PetStationId): string => svgOf(STATION[id](), VIEW);

export const balloonSvg = (color: string): string =>
  svgOf(
    [
      { d: 'M0 22C-3 28 3 32 0 40', stroke: INK, width: 2.4 },
      { d: 'M0 18L-5 25H5Z', fill: mix(color, INK, 0.2), ...LINE },
      { d: 'M0 19C-12 19 -20 7 -20 -4C-20 -16 -11 -24 0 -24C11 -24 20 -16 20 -4C20 7 12 19 0 19Z', fill: color, ...LINE },
      sewn('M-14 -4C-14 6 -8 13 0 13C8 13 14 6 14 -4', mix(color, '#ffffff', 0.6), 1.8),
      shine('M-12 -8Q-11 -16 -4 -18', 3.6),
    ],
    '-23 -27 46 70'
  );

/** Draws an item centred on the brush origin; `size` is the side of its square in stage units. */
export function drawItem(b: Brush, id: string, size: number): void {
  b.push(0, 0, 0, size / 48);
  b.piece(`item ${id}`, ITEM_BOX, () => itemShapes(id), { rim: 'dark' });
  b.pop();
}
