import { box, circle, ellipse, placed, poly, star, type Shape } from './shapes';
import type { ChaserMode, CritterKind } from './types';

/* Mischief makers are drawn on a 64 unit square around 0,0 with the ground at y = 28. */

const W = 3.4;
const FACE = '#2A1C22';
/** Rainbow Power turns every critter the same shy blue: that is the "you can pop them" sign. */
const SHY = { base: '#7DB4F2', shade: '#4F88D6', light: '#D5E8FF', edge: '#1F4A8C' };

interface Coat {
  base: string;
  shade: string;
  light: string;
  edge: string;
}

const COATS: Record<CritterKind, Coat> = {
  caterpillar: { base: '#A9D93F', shade: '#7DB428', light: '#E8F7AE', edge: '#3C6312' },
  bee: { base: '#FFC52E', shade: '#4A2B12', light: '#FFF0B8', edge: '#4A2B12' },
  crab: { base: '#FF7A45', shade: '#E0521F', light: '#FFD0B5', edge: '#85290A' },
  'donut-monster': { base: '#C07BE8', shade: '#9550C4', light: '#F1D9FF', edge: '#52237A' },
  snowball: { base: '#F4FAFF', shade: '#C3DDF2', light: '#FFFFFF', edge: '#2F6390' },
  bat: { base: '#8A66D9', shade: '#6340B0', light: '#D9C8FF', edge: '#35186F' },
  'storm-cloud': { base: '#8495C2', shade: '#61719E', light: '#D0D9F2', edge: '#2B3659' },
  'mini-ufo': { base: '#5BD6A4', shade: '#2EA57A', light: '#D2FBE9', edge: '#0F5C44' },
};

const part = (d: string, fill: string, stroke?: string, width = W): Shape => ({ d, fill, ...(stroke ? { stroke, width } : {}) });
const stroke = (d: string, color: string, width = W): Shape => ({ d, stroke: color, width });

function face(mode: ChaserMode, x: number, y: number, k = 1): Shape[] {
  const l = x - 8 * k;
  const r = x + 8 * k;
  if (mode === 'napping') {
    return [
      stroke(`M${l - 4 * k} ${y}Q${l} ${y + 4 * k} ${l + 4 * k} ${y}M${r - 4 * k} ${y}Q${r} ${y + 4 * k} ${r + 4 * k} ${y}`, FACE, 2.8 * k),
      part(ellipse(x, y + 9 * k, 2.6 * k, 3 * k), FACE),
    ];
  }
  const whites = part(ellipse(l, y, 6.4 * k, 7.2 * k) + ellipse(r, y, 6.4 * k, 7.2 * k), '#FFFFFF', FACE, 2 * k);
  if (mode === 'flee') {
    return [
      whites,
      part(circle(l, y + 1.4 * k, 2.3 * k) + circle(r, y + 1.4 * k, 2.3 * k), FACE),
      stroke(`M${l - 5 * k} ${y - 9 * k}L${l + 4 * k} ${y - 11.6 * k}M${r + 5 * k} ${y - 9 * k}L${r - 4 * k} ${y - 11.6 * k}`, FACE, 2.4 * k),
      stroke(`M${x - 7 * k} ${y + 12 * k}q2.4 -3.4 4.7 0t4.7 0t4.7 0`, FACE, 2.4 * k),
    ];
  }
  const chase = mode === 'chase';
  return [
    whites,
    part(circle(l + 1 * k, y + 0.6 * k, 3.3 * k) + circle(r - 1 * k, y + 0.6 * k, 3.3 * k), FACE),
    part(circle(l + 2.2 * k, y - 0.8 * k, 1.1 * k) + circle(r + 0.2 * k, y - 0.8 * k, 1.1 * k), '#FFFFFF'),
    ...(chase
      ? [
          stroke(`M${l - 6 * k} ${y - 11 * k}L${l + 5 * k} ${y - 7 * k}M${r + 6 * k} ${y - 11 * k}L${r - 5 * k} ${y - 7 * k}`, FACE, 3 * k),
          part(`M${x - 6 * k} ${y + 9 * k}Q${x} ${y + 11 * k} ${x + 6 * k} ${y + 9 * k}Q${x} ${y + 18 * k} ${x - 6 * k} ${y + 9 * k}Z`, '#8E2430', FACE, 2 * k),
          part(`M${x - 3 * k} ${y + 10 * k}L${x - 0.6 * k} ${y + 10.4 * k}L${x - 1.8 * k} ${y + 13 * k}Z`, '#FFFFFF'),
        ]
      : [stroke(`M${x - 5 * k} ${y + 10 * k}Q${x + 1 * k} ${y + 14 * k} ${x + 6 * k} ${y + 9 * k}`, FACE, 2.6 * k)]),
  ];
}

type Body = (coat: Coat, step: 0 | 1, shy: boolean) => { body: Shape[]; face: [number, number, number]; crown: number };

const BODIES: Record<CritterKind, Body> = {
  caterpillar: (c, step) => {
    const hop = step ? 3 : 0;
    return {
      body: [
        stroke('M-22 24V29M-12 25V30M-2 25V30', c.edge, 4),
        part(circle(-22, 15 - hop, 9), c.shade, c.edge),
        part(circle(-11, 12 + hop, 11), c.base, c.edge),
        stroke('M1 -21C0 -28 -4 -31 -7 -31M13 -21C14 -28 18 -31 21 -31', c.edge, 3),
        part(circle(-7, -31, 3.4) + circle(21, -31, 3.4), '#FF7F92', c.edge, 2.4),
        part(circle(7, 4, 23), c.base, c.edge),
        part(ellipse(7, 18, 11, 5), c.light),
        part(ellipse(-9, 10, 3.6, 2.6) + ellipse(23, 10, 3.6, 2.6), '#FF9A6B'),
      ],
      face: [7, -1, 1],
      crown: -17,
    };
  },
  bee: (c, step) => ({
    body: [
      part(
        step ? ellipse(-16, -19, 10, 13) + ellipse(16, -19, 10, 13) : ellipse(-20, -13, 13, 9) + ellipse(20, -13, 13, 9),
        '#E4F6FF',
        '#4C7FA3',
        2.6
      ),
      part('M-5 26L0 33L5 26Z', c.edge, c.edge, 2),
      part('M0 -20C16 -20 24 -9 24 5C24 20 14 28 0 28C-14 28 -24 20 -24 5C-24 -9 -16 -20 0 -20Z', c.base, c.edge),
      part('M-23 11C-12 16 12 16 23 11C22 16 20 19 18 21C10 25 -10 25 -18 21C-20 19 -22 16 -23 11Z', c.shade),
      stroke('M-6 -19C-7 -26 -11 -29 -14 -29M6 -19C7 -26 11 -29 14 -29', c.edge, 3),
      part(circle(-14, -29, 3) + circle(14, -29, 3), c.edge),
    ],
    face: [0, -5, 0.96],
    crown: -16,
  }),
  crab: (c, step) => {
    const lift = step ? -4 : 0;
    return {
      body: [
        stroke(`M-19 18L-28 ${26 + lift}M-14 22L-20 ${30 + lift}M19 18L28 ${26 - lift}M14 22L20 ${30 - lift}`, c.edge, 4.4),
        stroke('M-20 4L-27 -7M20 4L27 -7', c.edge, 6),
        part('M-27 -4C-37 -8 -36 -23 -25 -25L-26 -16L-18 -20C-15 -12 -19 -5 -27 -4ZM27 -4C37 -8 36 -23 25 -25L26 -16L18 -20C15 -12 19 -5 27 -4Z', c.base, c.edge),
        part('M0 -11C17 -11 26 -1 26 9C26 21 14 27 0 27C-14 27 -26 21 -26 9C-26 -1 -17 -11 0 -11Z', c.base, c.edge),
        part(ellipse(0, 20, 13, 4.6), c.light),
        part(circle(-19, 12, 2.4) + circle(19, 12, 2.4), c.shade),
      ],
      face: [0, 1, 0.94],
      crown: -9,
    };
  },
  'donut-monster': (c, step) => ({
    body: [
      part(ellipse(-11, 27 - (step ? 3 : 0), 7, 4.4) + ellipse(11, 27, 7, 4.4), c.shade, c.edge, 3),
      part('M-14 -18L-20 -30L-5 -22ZM14 -18L20 -30L5 -22Z', '#FFD35A', c.edge, 3),
      part(circle(0, 3, 24.6), '#E2A35B', '#7A430B'),
      part('M0 -21C15 -21 24 -11 24 2C24 9 19 9 16 14C12 20 8 16 3 20C-1 23 -6 18 -9 17C-15 16 -15 10 -20 9C-25 6 -24 -1 -23 -4C-21 -14 -12 -21 0 -21Z', c.base, c.edge),
      stroke('M-17 -8L-14 -12M15 -12L18 -9M19 2V6M-19 2V5M-1 -17H3', '#FFF6A8', 3),
    ],
    face: [0, -3, 0.94],
    crown: -17,
  }),
  snowball: (c, step) => ({
    body: [
      part(ellipse(-10, 27 - (step ? 3 : 0), 7, 4.4) + ellipse(10, 27, 7, 4.4), '#FF7B8E', '#8E1F38', 3),
      part(circle(0, 3, 24.6), c.base, c.edge),
      part('M-23 9C-12 20 12 20 23 9C21 21 12 26.4 0 26.4C-12 26.4 -21 21 -23 9Z', c.shade),
      stroke('M-15 -8C-13 -13 -9 -16 -5 -17', '#FFFFFF', 4),
      part(circle(-23, -2, 6.6) + circle(23, -2, 6.6), '#57A5EE', '#24548F', 3),
      stroke('M-22 -9C-15 -27 15 -27 22 -9', '#24548F', 4.4),
      stroke('M-22 -9C-15 -27 15 -27 22 -9', '#57A5EE', 1.6),
    ],
    face: [0, -1, 0.96],
    crown: -20,
  }),
  bat: (c, step) => ({
    body: [
      part(
        step
          ? 'M-14 0C-22 -20 -32 -22 -34 -20C-34 -12 -30 -8 -31 -2C-26 -4 -24 2 -23 7C-19 6 -15 9 -14 13ZM14 0C22 -20 32 -22 34 -20C34 -12 30 -8 31 -2C26 -4 24 2 23 7C19 6 15 9 14 13Z'
          : 'M-14 -4C-22 -8 -31 -2 -34 8C-29 7 -28 12 -27 16C-23 13 -20 17 -19 21C-15 18 -13 18 -12 16ZM14 -4C22 -8 31 -2 34 8C29 7 28 12 27 16C23 13 20 17 19 21C15 18 13 18 12 16Z',
        c.shade,
        c.edge
      ),
      part('M-19 -8L-18 -30L-4 -18ZM19 -8L18 -30L4 -18Z', c.base, c.edge),
      part('M-14 -14L-14 -23L-7 -17ZM14 -14L14 -23L7 -17Z', '#FF9CC4'),
      part('M0 -19C14 -19 21 -9 21 4C21 19 12 27 0 27C-12 27 -21 19 -21 4C-21 -9 -14 -19 0 -19Z', c.base, c.edge),
      part(ellipse(0, 20, 9, 5), c.light),
    ],
    face: [0, -2, 0.94],
    crown: -15,
  }),
  'storm-cloud': (c, step) => ({
    body: [
      part(step ? 'M-6 18L-13 29H-7L-10 36L2 25H-4L0 18Z' : 'M6 18L-1 29H5L2 36L14 25H8L12 18Z', '#FFD23F', '#855000', 2.8),
      part('M-17 20C-32 20 -33 2 -20 0C-21 -16 -3 -24 6 -14C17 -21 30 -9 24 1C34 5 30 20 18 20Z', c.base, c.edge),
      stroke('M-13 -5C-11 -11 -6 -14 -1 -13', c.light, 4),
      part(ellipse(-15, 11, 3.6, 2.4) + ellipse(17, 11, 3.6, 2.4), '#FF9CB4'),
    ],
    face: [1, 0, 0.94],
    crown: -14,
  }),
  'mini-ufo': (c, step, shy) => ({
    body: [
      part('M-17 2C-17 -31 17 -31 17 2Z', '#D8F6FF', '#1C5F94'),
      part('M0 -21C10 -21 14 -13 14 -4C14 6 8 10 0 10C-8 10 -14 6 -14 -4C-14 -13 -10 -21 0 -21Z', c.base, c.edge, 2.8),
      part('M0 2C18 2 31 8 31 14C31 21 17 25 0 25C-17 25 -31 21 -31 14C-31 8 -18 2 0 2Z', shy ? '#9CC8F7' : '#F2654F', shy ? c.edge : '#7E2014'),
      part('M-29 13C-18 19 18 19 29 13C30 21 16 24 0 24C-16 24 -30 21 -29 13Z', shy ? c.shade : '#CC4632'),
      part([-18, -6, 6, 18].filter((_, i) => i % 2 === step).map((x) => circle(x, 13, 3)).join(''), '#FFF3B0', '#7E2014', 1.8),
      part([-18, -6, 6, 18].filter((_, i) => i % 2 !== step).map((x) => circle(x, 13, 3)).join(''), '#FFC92E', '#7E2014', 1.8),
      stroke('M-11 -13C-9 -18 -6 -20 -3 -21', '#FFFFFF', 3),
    ],
    face: [0, -9, 0.74],
    crown: -24,
  }),
};

const CROWN: Shape[] = [
  part('M-12 4L-15 -11L-6 -4L0 -14L6 -4L15 -11L12 4C6 7 -6 7 -12 4Z', '#FFD23F', '#855000', 2.8),
  part(circle(0, -1, 2.4), '#F2566E'),
];

export function critterShapes(kind: CritterKind, mode: ChaserMode, step: 0 | 1 = 0, boss = false): Shape[] {
  const coat = mode === 'flee' ? SHY : COATS[kind];
  const { body, face: [x, y, k], crown } = BODIES[kind](coat, step, mode === 'flee');
  return [...body, ...face(mode, x, y, k), ...(boss ? placed(CROWN, x, crown - 4, 0.9, 0.9, -0.12) : [])];
}

/** Drawn over a critter's head. */
export const alertBadge = (): Shape[] => [
  part(star(0, 0, 14, 0.72, 9), '#FF5E5E', '#7E1420', 2.6),
  part(box(-2, -8, 4, 9, 2) + circle(0, 5, 2.3), '#FFFFFF'),
];

export const puzzledBadge = (): Shape[] => [
  part(circle(0, 0, 11), '#FFF7E3', '#5A4632', 2.6),
  stroke('M-2 -6C-9 -5 -7 5 0 4C6 3 5 -4 0 -3', '#5A4632', 2.6),
];

export const napShapes = (): Shape[] => {
  const z = (x: number, y: number, s: number) => `M${x} ${y}H${x + s}L${x} ${y + s}H${x + s}`;
  const d = z(-7, -1, 9) + z(4, -12, 6.6);
  return [stroke(d, '#2F4A86', 6.4), stroke(d, '#FFFFFF', 3)];
};

/** Little home each critter returns to for its nap. */
export const nestShapes = (edge: string): Shape[] => [
  { d: ellipse(0, 4, 21, 14), fill: '#C79A62', stroke: edge, width: 2.6 },
  { d: ellipse(0, 3, 14.6, 8.6), fill: '#8C6238' },
  stroke('M-17 6L-10 13M-6 16L3 13M9 15L17 8M-19 1L-14 -5M12 -7L18 -1', '#E7C493', 2.4),
];

export const dashMark = (): Shape[] => [
  part(poly([-6, -16], [12, 0], [-6, 16], [0, 0]), '#FF5E5E', '#7E1420', 2.6),
];
