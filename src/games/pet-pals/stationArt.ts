import type { Box, Brush } from './brush';
import { itemShapes } from './itemArt';
import { INK } from './petParts';
import { box, ellipse, mix, placed, star, type Shape } from './shapes';
import type { DirtSpot } from './types';

/** Things that stand in front of the pet. Sizes and places match what the engine tests against. */

const LINE = { stroke: INK, width: 3.4 } as const;
const PROP = { felt: true, rim: 'dark' } as const;

const TUB_D = 'M-194 -36H194L170 60C164 82 148 88 126 88H-126C-148 88 -164 82 -170 60Z';

export function drawTub(b: Brush): void {
  b.piece('tub', [-222, -58, 444, 172], () => [
    { d: 'M-128 82L-140 106C-132 112 -120 111 -112 104L-104 84ZM128 82L140 106C132 112 120 111 112 104L104 84Z', fill: '#e5a765', ...LINE },
    { d: TUB_D, fill: '#5fb39c' },
    { d: 'M-200 -40H186L160 52C154 72 140 78 118 78H-126C-146 78 -160 72 -166 54Z', fill: '#83cfba', clip: TUB_D },
    { d: 'M-190 30C-160 14 -140 14 -112 30S-64 46 -36 30S12 14 40 30S88 46 116 30S164 14 192 30V96H-192Z', fill: '#6dc0aa', clip: TUB_D },
    { d: 'M-178 28C-154 14 -138 16 -112 30S-64 46 -36 30S12 14 40 30S88 46 116 30S154 14 176 26', stroke: '#e8fbf4', width: 2.6, dash: [9, 8] },
    { d: `${star(-76, 4, 11)}${star(78, 60, 11)}`, fill: '#ffe08a', stroke: '#b98a2c', width: 2 },
    { d: TUB_D, ...LINE, width: 4.2 },
    { d: box(-208, -50, 416, 26, 13), fill: '#fff6e6', ...LINE, width: 4.2 },
    { d: 'M-196 -33H196', stroke: '#e6cfae', width: 5 },
    { d: 'M-194 -42H194', stroke: '#d99a86', width: 2.2, dash: [9, 8] },
  ], PROP);
}

export function drawDuckling(b: Brush): void {
  b.piece('duckling', [-30, -28, 60, 52], () => {
    const body = 'M-13 -8C-14 -22 6 -24 8 -10C8 -5 6 -3 8 -2C14 -2 18 -7 24 -8C25 6 18 19 2 19C-14 19 -21 8 -15 0C-13 -2 -13 -5 -13 -8Z';
    return [
      { d: body, fill: '#ffc93f', stroke: INK, width: 3 },
      { d: 'M-1 4C6 0 12 3 13 9C8 13 1 12 -1 4Z', fill: '#ffe28a', stroke: '#b98a2c', width: 2 },
      { d: 'M-13 -12C-21 -14 -26 -10 -25 -7C-21 -4 -16 -4 -12 -6Z', fill: '#f08030', stroke: INK, width: 2.4 },
      { d: ellipse(-6, -13, 2.3), fill: INK },
      { d: ellipse(-6.8, -13.8, 0.8), fill: '#ffffff' },
    ];
  }, { rim: 'dark' });
}

const SPLAT = 'M-20 -4C-22 -14 -8 -20 0 -16C6 -22 20 -16 18 -5C25 -3 24 8 16 9C13 18 1 19 -4 13C-12 19 -23 12 -19 5C-22 3 -22 -1 -20 -4Z';

const DIRT: Record<DirtSpot['kind'], () => Shape[]> = {
  mud: () => [
    { d: SPLAT, fill: '#7d5238', stroke: '#4d2f22', width: 2.4 },
    { d: 'M-15 -5C-15 -12 -5 -14 0 -11C-6 -9 -9 -4 -9 2C-13 2 -15 -1 -15 -5Z', fill: '#a87652' },
    { d: `${ellipse(25, 14, 3)}${ellipse(-24, 13, 2.4)}`, fill: '#7d5238', stroke: '#4d2f22', width: 1.8 },
  ],
  leaf: () => [
    { d: 'M-22 3C-14 -14 8 -16 21 -5C12 13 -8 16 -22 3Z', fill: '#4f9b62', stroke: INK, width: 2.6 },
    { d: 'M-18 1C-10 -11 6 -13 16 -6C6 -5 -8 -2 -18 1Z', fill: '#7cc489' },
    { d: 'M-28 6L-20 3C-8 -2 4 -5 15 -5M-8 -2l3 -7M2 -4l4 6M-9 -1l3 7', stroke: '#2b5c39', width: 2.2 },
  ],
  twig: () => [
    { d: 'M-23 6L20 -5M-3 1L9 -16M4 -1L14 9', stroke: INK, width: 9 },
    { d: 'M-23 6L20 -5M-3 1L9 -16M4 -1L14 9', stroke: '#a0683f', width: 4.4 },
    { d: 'M9 -16C6 -24 12 -27 17 -25C18 -19 14 -15 9 -16Z', fill: '#7cc489', stroke: INK, width: 2.2 },
  ],
};

export function drawDirt(b: Brush, kind: DirtSpot['kind'], radius: number): void {
  b.push(0, 0, 0, kind === 'mud' ? radius / 21 : 1);
  b.piece(`dirt ${kind}`, [-32, -30, 64, 56], DIRT[kind]);
  b.pop();
}

export function drawFoam(b: Brush, radius: number): void {
  b.push(0, 0, 0, radius / 20);
  b.piece('foam', [-25, -25, 50, 50], () => {
    const puff = 'M-17 6C-23 -3 -16 -14 -8 -13C-4 -21 9 -20 11 -11C20 -10 23 1 17 7C15 16 3 20 -3 15C-9 19 -16 14 -17 6Z';
    return [
      { d: puff, fill: '#d6eef6', stroke: '#5a9fbb', width: 2.4 },
      { d: 'M-15 4C-20 -4 -14 -11 -8 -10C-3 -17 7 -16 9 -8C16 -7 18 1 13 5C10 11 2 14 -3 10C-8 13 -14 10 -15 4Z', fill: '#ffffff' },
      { d: 'M-9 -2q0 -5 5 -5M3 5q5 0 6 -4', stroke: '#b9e2f0', width: 2.6 },
    ];
  });
  b.pop();
}

const HUES = 12;

/** Soap bubble. The engine's hue is rounded to twelve steps so each colour is painted once. */
export function drawBubble(b: Brush, hue: number, radius: number): void {
  const step = Math.round((hue / 360) * HUES) % HUES;
  b.push(0, 0, 0, radius / 24);
  b.piece(`bubble ${step}`, [-28, -28, 56, 56], () => {
    const h = step * (360 / HUES);
    return [
      { d: ellipse(0, 0, 24), fill: `hsl(${h}, 80%, 86%)`, alpha: 0.42 },
      { d: 'M-14 15A20 20 0 0 0 20 6A22 22 0 0 1 -14 15Z', fill: `hsl(${(h + 70) % 360}, 85%, 78%)`, alpha: 0.7 },
      { d: ellipse(0, 0, 24), stroke: `hsl(${h}, 52%, 52%)`, width: 2.6 },
      { d: 'M-15 -5Q-14 -14 -5 -16', stroke: '#ffffff', width: 4.4 },
      { d: ellipse(-16, 3, 2), fill: '#ffffff' },
    ];
  });
  b.pop();
}

export const BENTO_BOX = { x: 166, y: 378, w: 468, h: 148, slot: 100, gap: 12, pad: 16, top: 18, deep: 112 } as const;

export function drawBentoBox(b: Brush): void {
  const { w, h, slot, gap, pad, top, deep } = BENTO_BOX;
  b.piece('bento box', [-w / 2 - 8, -h / 2 - 8, w + 16, h + 16], () => {
    const wells = [0, 1, 2, 3].map((i) => box(-w / 2 + pad + i * (slot + gap), -h / 2 + top, slot, deep, 18));
    return [
      { d: box(-w / 2, -h / 2, w, h, 28), fill: '#c9543f', ...LINE, width: 4.4 },
      { d: box(-w / 2 + 2, -h / 2 + 2, w - 4, h - 9, 26), fill: '#e9755c' },
      { d: box(-w / 2 + 7.500, -h / 2 + 7.500, w - 15, h - 20, 21), stroke: '#ffd9c9', width: 2.2, dash: [8, 7] },
      ...wells.flatMap((d, i): Shape[] => [
        { d, fill: '#d9b48c', stroke: INK, width: 3 },
        { d: box(-w / 2 + pad + 2 + i * (slot + gap), -h / 2 + top + 7, slot - 4, deep - 9, 15), fill: ['#fff3dc', '#fdeadf', '#eef6e4', '#e6f3f6'][i] },
      ]),
    ];
  }, PROP);
}

const CLOUD =
  'M-92 6C-112 -4 -108 -38 -84 -40C-78 -62 -44 -70 -28 -56C-12 -74 30 -72 40 -56C62 -68 92 -52 88 -34C110 -28 112 4 92 12C90 38 58 48 40 38C22 54 -20 54 -34 40C-54 52 -90 38 -92 6Z';

export function drawThought(b: Brush): void {
  b.piece('thought', [-114, -76, 228, 134], () => [
    { d: CLOUD, fill: '#fffaf0', ...LINE },
    { d: 'M-84 6C-100 -6 -96 -30 -78 -32C-72 -50 -44 -58 -28 -46C-12 -62 26 -60 36 -46C56 -56 80 -44 78 -28C96 -20 98 0 82 8C80 28 56 36 40 28C22 42 -18 42 -32 30C-50 40 -80 30 -84 6Z', stroke: '#dbb79a', width: 2, dash: [7, 6.5] },
  ], { rim: 'dark' });
}

export function drawThoughtDot(b: Brush, radius: number): void {
  b.push(0, 0, 0, radius / 10);
  b.piece('thought dot', [-14, -14, 28, 28], () => [{ d: ellipse(0, 0, 10), fill: '#fffaf0', stroke: INK, width: 3.4 }], { rim: 'dark' });
  b.pop();
}

/** Tooth bug: silly, not scary. */
export function drawBug(b: Brush, color: string): void {
  b.piece(`bug ${color}`, [-20, -24, 40, 42], () => {
    const body = 'M-12 -1C-13 -11 -5 -15 0 -14C5 -15 13 -11 12 -1C14 4 11 11 7 9C5 14 -1 13 -1 10C-4 14 -9 12 -8 8C-13 10 -14 3 -12 -1Z';
    return [
      { d: 'M-5 -13Q-8 -20 -12 -20M5 -13Q8 -20 12 -20', stroke: INK, width: 2.6 },
      { d: `${ellipse(-12, -20, 2.4)}${ellipse(12, -20, 2.4)}`, fill: color, stroke: INK, width: 1.8 },
      { d: body, fill: color, stroke: INK, width: 2.6 },
      { d: 'M-8 -5Q-7 -11 -1 -11', stroke: mix(color, '#ffffff', 0.6), width: 2.4 },
      { d: `${ellipse(-4.2, -4, 3.8)}${ellipse(4.2, -4, 3.8)}`, fill: '#ffffff', stroke: INK, width: 1.4 },
      { d: `${ellipse(-3.4, -3.4, 1.7)}${ellipse(3.4, -3.4, 1.7)}`, fill: INK },
      { d: 'M-4 4Q0 8 4 4', stroke: INK, width: 2 },
    ];
  });
}

export function drawSmudge(b: Brush, radius: number): void {
  b.push(0, 0, 0, radius / 17);
  b.piece('smudge', [-26, -22, 56, 46], () => [
    { d: 'M-17 -3C-19 -13 -5 -17 2 -12C11 -17 23 -9 20 1C25 9 14 17 6 12C-2 18 -15 13 -14 5C-17 3 -18 0 -17 -3Z', fill: '#a4633a', alpha: 0.88 },
    { d: 'M-11 -4Q-9 -10 -2 -9M4 6Q10 7 13 2', stroke: '#d29a6b', width: 3.4 },
  ]);
  b.pop();
}

export function drawScratch(b: Brush): void {
  b.piece('scratch', [-18, -16, 36, 32], () => [
    { d: ellipse(0, 0, 14, 11), fill: '#f4a3a0', alpha: 0.6 },
    { d: 'M-10 -4L10 4M-8 6L8 -5', stroke: '#b3202f', width: 4.4 },
  ]);
}

const QUILT = 'M-104 -10C-70 -22 -34 -12 0 -18C34 -24 70 -12 104 -14C112 -12 114 -4 112 6L114 78C114 90 106 96 94 96H-94C-106 96 -114 90 -114 78L-112 2C-113 -4 -110 -9 -104 -10Z';

export function drawQuilt(b: Brush): void {
  b.piece('quilt', [-122, -32, 244, 136], () => [
    { d: QUILT, fill: '#6f7fbf' },
    { d: 'M-116 -30H-58V22H-116ZM0 -30H58V22H0ZM-58 22H0V60H-58ZM58 22H116V60H58ZM-116 60H-58V100H-116ZM0 60H58V100H0Z', fill: '#8c9ad4', clip: QUILT },
    { d: 'M-58 -20V96M0 -24V96M58 -20V96M-114 22H114M-114 60H114', stroke: '#dfe4ff', width: 2, dash: [7, 6] },
    { d: `${star(-86, 42, 13, 0.55, 0.2)}${star(30, 4, 13, 0.55, -0.1)}${star(86, 78, 12, 0.55, 0.3)}${star(-28, 78, 12)}`, fill: '#ffe08a', stroke: '#b98a2c', width: 2 },
    { d: 'M-104 -10C-70 -22 -34 -12 0 -18C34 -24 70 -12 104 -14C112 -12 114 -2 112 6C74 4 36 -6 0 0C-34 6 -74 0 -112 8C-114 0 -112 -8 -104 -10Z', fill: '#fff6e6', stroke: INK, width: 3 },
    { d: QUILT, ...LINE, width: 4 },
  ], PROP);
}

export function drawTwinkle(b: Brush): void {
  b.piece('twinkle', [-14, -14, 28, 28], () => [
    { d: star(0, 0, 11, 0.5), fill: '#ffeaa6', stroke: '#c79a45', width: 1.6 },
  ]);
}

export function drawHeldTool(b: Brush, id: string, size: number): void {
  const box48: Box = [-30, -30, 60, 60];
  b.push(0, 0, 0, size / 48);
  b.piece(`held ${id}`, box48, () => itemShapes(id), { rim: 'always' });
  b.pop();
}

/** Small speech cloud with the tooth and the brush: sweets were eaten, time to clean. */
export function drawBrushReminder(b: Brush): void {
  b.piece('brush reminder', [-66, -46, 132, 92], () => [
    { d: 'M-54 4C-62 -14 -48 -34 -28 -32C-18 -42 18 -42 28 -32C50 -34 62 -14 54 4C54 24 38 34 24 30C12 38 -12 38 -24 30C-40 34 -54 24 -54 4Z', fill: '#fffaf0', stroke: '#b4483c', width: 3.6 },
    ...placed(itemShapes('tooth'), -20, -1, 0, 0.92),
    ...placed(itemShapes('toothbrush'), 24, -1, 0, 0.86),
  ], { rim: 'dark' });
}
