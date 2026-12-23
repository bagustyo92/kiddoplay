import { box, circle, ellipse, heart, mix, paintShapes, placed, poly, seeded, star, type Shape } from './shapes';
import type { ChapterId } from './types';

/**
 * One landscape per chapter: story stage, map plates, album theatre and the page behind the maze.
 * The picture is 100 units tall and as wide as its frame, so a phone sees a slice, never a squash.
 */
interface Air {
  top: string;
  bottom: string;
}

const AIR: Record<ChapterId, { day: Air; night: Air }> = {
  1: { day: { top: '#8FD8F5', bottom: '#E9F8D2' }, night: { top: '#26305E', bottom: '#5A5C86' } },
  2: { day: { top: '#FFD98A', bottom: '#FFF1C9' }, night: { top: '#33264F', bottom: '#7A4F62' } },
  3: { day: { top: '#5FCBF0', bottom: '#BFF0F2' }, night: { top: '#132F52', bottom: '#2C6780' } },
  4: { day: { top: '#FFC2DE', bottom: '#FFF0D9' }, night: { top: '#46285A', bottom: '#8A4E78' } },
  5: { day: { top: '#9CD4FA', bottom: '#EAF7FF' }, night: { top: '#1E2F5C', bottom: '#4F6D9E' } },
  6: { day: { top: '#3E3488', bottom: '#8A6FD0' }, night: { top: '#1E1850', bottom: '#5A4698' } },
  7: { day: { top: '#8CCDF8', bottom: '#FBDCF3' }, night: { top: '#2A2E68', bottom: '#7D5E9C' } },
  8: { day: { top: '#1D2460', bottom: '#4E58AE' }, night: { top: '#131742', bottom: '#38408A' } },
};

const s = (d: string, fill: string, stroke?: string, width = 0.7): Shape => ({ d, fill, ...(stroke ? { stroke, width } : {}) });
const l = (d: string, color: string, width = 0.7): Shape => ({ d, stroke: color, width });

const cloud = (color: string, shade: string): Shape[] => [
  s('M-12 5C-20 5 -19 -5 -11 -4C-10 -11 0 -12 3 -7C9 -11 17 -5 13 0C18 1 18 5 12 5Z', color),
  s('M-12 5C-16.6 5 -18 2.4 -17.2 0C-10 3 8 3 15.8 1.8C16.4 3.6 15 5 12 5Z', shade),
];

const hill = (from: number, to: number, y: number, lift: number): string => {
  const w = to - from;
  return `M${from} ${y}C${from + w * 0.25} ${y - lift} ${from + w * 0.72} ${y - lift * 1.05} ${to} ${y}V170H${from}Z`;
};

const tuft = (c: string): Shape[] => [
  s('M-2.4 2C-2.4 -1 -3.4 -3.4 -6 -4.4C-3.4 -5.6 -1.8 -4 -1.2 -2C-1.2 -5 -0.6 -7.4 1.4 -9C1.4 -6 1.2 -3.4 1 -1.4C1.8 -3.4 3.6 -4.6 5.8 -4.2C3.8 -2.6 2.6 -0.4 2.6 2Z', c),
];

const bloom = (petal: string, edge: string, tall = 9): Shape[] => [
  l(`M0 ${tall}V0`, '#2F8A3E', 1.3),
  s(`M0 ${tall * 0.7}C-4 ${tall * 0.7} -5 ${tall * 0.4} -5 ${tall * 0.3}C-2 ${tall * 0.3} 0 ${tall * 0.45} 0 ${tall * 0.7}Z`, '#4DB250'),
  s([0, 1, 2, 3, 4, 5].map((i) => circle(Math.sin(i * 1.0472) * 3.3, -Math.cos(i * 1.0472) * 3.3, 2.3)).join(''), petal, edge, 1.3),
  s([0, 1, 2, 3, 4, 5].map((i) => circle(Math.sin(i * 1.0472) * 3.2, -Math.cos(i * 1.0472) * 3.2, 2.2)).join(''), petal),
  s(circle(0, 0, 2.1), '#FFC92E', '#9A5B00', 0.6),
];

const pine = (green: string, dark: string, snow?: string): Shape[] => [
  s('M-1.6 0H1.6V6H-1.6Z', '#7A4A24', dark),
  s('M0 -26L8 -12H4.6L11 -3H6.6L13 4H-13L-6.6 -3H-11L-4.6 -12H-8Z', green, dark, 1),
  ...(snow ? [s('M0 -26L8 -12C5 -14 3 -11 0 -13C-3 -11 -5 -14 -8 -12ZM4.6 -12L11 -3C7 -5 4 -2 0 -4C-4 -2 -7 -5 -11 -3L-4.6 -12C-2 -9 2 -9 4.6 -12Z', snow)] : []),
];

const mushroom = (cap: string, edge: string, dots = '#FFFFFF'): Shape[] => [
  s('M-2.4 0C-2 -4 -2 -6 -1.6 -8H1.6C2 -6 2 -4 2.4 0C1 1 -1 1 -2.4 0Z', '#FFF1D8', edge, 0.8),
  s('M-7 -7C-7 -16 7 -16 7 -7C4 -5 -4 -5 -7 -7Z', cap, edge, 0.9),
  s(circle(-3, -10, 1.3) + circle(2.6, -11, 1.1) + circle(0.6, -7.8, 0.9), dots),
];

const kelp = (c: string, dark: string, h: number): Shape[] => {
  const d = `M0 0C-5 ${-h * 0.25} 5 ${-h * 0.45} 0 ${-h * 0.7}C-2 ${-h * 0.85} 1 ${-h * 0.95} 2 ${-h}`;
  return [l(d, dark, 4.4), l(d, c, 2.8)];
};

const fan = (c: string, dark: string): Shape[] => {
  const d = 'M0 0V-9M0 -4C-6 -6 -8 -11 -7 -17M0 -4C6 -6 8 -11 7 -17M0 -8C-2 -12 -3 -16 -2 -21M0 -8C2 -12 4 -15 3 -20';
  return [l(d, dark, 4.6), l(d, c, 2.9)];
};

const lolly = (a: string, b: string, edge: string): Shape[] => [
  l('M0 0V-18', edge, 3),
  l('M0 0V-18', '#FFF8EE', 1.6),
  s(circle(0, -25, 9), a, edge, 1.1),
  l('M0 -25C2 -28 6 -26 5 -22C3 -18 -5 -19 -6 -25C-6 -31 3 -33 7 -29', b, 2.2),
];

const gumdrop = (c: string, light: string, edge: string): Shape[] => [
  s('M-7 0C-7 -16 7 -16 7 0C4 2 -4 2 -7 0Z', c, edge, 1),
  l('M-3.6 -6C-3 -9 -1.6 -10 0 -10.4', light, 1.4),
];

const crystal = (a: string, b: string, edge: string): Shape[] => [
  s(poly([-6, 0], [-9, -7], [-5, -12], [-2, -6], [-1, 0]), b, edge, 0.9),
  s(poly([-3, 0], [-4, -11], [1, -19], [5, -11], [4, 0]), a, edge, 0.9),
  s(poly([1, -19], [-4, -11], [0.6, -9]), '#FFFFFF'),
];

const twinkle = (x: number, y: number, r: number, c: string): Shape => s(star(x, y, r, 0.36, 4), c);

function scatter(seed: number, n: number, w: number, y0: number, y1: number, make: (x: number, y: number, i: number) => Shape[]): Shape[] {
  const rng = seeded(seed);
  return Array.from({ length: n }, (_, i) => make(((i + rng() * 0.8 + 0.1) / n) * w, y0 + rng() * (y1 - y0), i)).flat();
}

const stars = (w: number, seed: number, y1: number, top: number): Shape[] =>
  scatter(seed, Math.max(9, Math.round((w * (y1 - top)) / 420)), w, top + 5, y1, (x, y, i) => [
    i % 3 === 0 ? twinkle(x, y, 1.9, '#FFF1B0') : s(circle(x, y, 0.55), '#FFFFFF'),
  ]);

const SCENES: Record<ChapterId, (w: number, night: boolean, top: number) => Shape[]> = {
  1: (w, night, top) => [
    ...(night ? [...stars(w, 4, 34, top), s(circle(w * 0.8, 19 + top * 0.7, 8), '#FFF3C4FF')] : [s(circle(w * 0.82, 20 + top * 0.7, 14), '#FFF7CC'), s(circle(w * 0.82, 20 + top * 0.7, 9), '#FFDB57')]),
    ...placed(cloud('#FFFFFF', '#D8F0F7'), w * 0.2, 17 + top * 0.7, 0.9),
    ...placed(cloud('#FFFFFF', '#D8F0F7'), w * 0.56, 28 + top * 0.7, 0.6),
    s(hill(-10, w * 0.62, 62, 24), '#A9DF86'),
    s(hill(w * 0.36, w + 14, 64, 28), '#8FD073'),
    ...[0.1, 0.17, 0.68, 0.9].flatMap((x, i) => placed([s('M-1.4 0H1.4V8H-1.4Z', '#8A5B33'), s(circle(0, -4, 7.4) + circle(-5, 0, 5) + circle(5, 0, 5), '#5DB857', '#2F7A38', 1.8), s(circle(0, -4, 7.4) + circle(-5, 0, 5) + circle(5, 0, 5), '#5DB857'), s(circle(-2, -7, 1.2) + circle(3, -2, 1.2), '#F2566E')], w * x, 49 + (i % 2) * 3, 0.82)),
    s(hill(-20, w + 20, 71, 9), '#73C45A'),
    ...Array.from({ length: Math.ceil(w / 7) + 1 }, (_, i) => s(`M${i * 7} 74V62L${i * 7 + 2.2} 59.4L${i * 7 + 4.4} 62V74Z`, '#FFFDF4', '#A9977A', 0.7)),
    s(box(-2, 65, w + 4, 2.4), '#FFFDF4', '#A9977A', 0.7),
    s(`M-2 74C${w * 0.3} 70 ${w * 0.7} 71 ${w + 2} 75V170H-2Z`, '#5DB44C'),
    s(`M-2 85C${w * 0.3} 80 ${w * 0.7} 80 ${w + 2} 86V170H-2Z`, '#E9C98C'),
    s(`M-2 95C${w * 0.3} 91 ${w * 0.7} 92 ${w + 2} 96V170H-2Z`, '#D9B26E'),
    ...scatter(7, Math.max(4, Math.round(w / 22)), w, 76, 79, (x, y, i) => placed(bloom(['#FF9CC4', '#FFFFFF', '#FFB25C'][i % 3], ['#97286B', '#7A8A6A', '#A34E05'][i % 3], 5), x, y, 0.95)),
    ...placed(bloom('#FFC92E', '#A35B00', 16), 6, 80, 1.7),
    ...placed(bloom('#FF9CC4', '#97286B', 14), w - 7, 82, 1.6),
    ...scatter(11, Math.round(w / 14), w, 93, 99, (x, y) => placed(tuft('#4B9A3E'), x, y, 1)),
  ],
  2: (w, night, top) => {
    const trunk = (x: number, k: number, c: string, e: string) => [
      s(`M${x - 4 * k} 80C${x - 2.4 * k} 60 ${x - 3 * k} 20 ${x - 3 * k} ${top - 4}H${x + 3 * k}C${x + 3 * k} 20 ${x + 2.4 * k} 60 ${x + 5 * k} 80Z`, c, e, 0.9),
      l(`M${x - 0.8 * k} 20V34M${x + 1 * k} 44V58M${x - 1 * k} 62V70`, e, 0.8),
    ];
    return [
      ...(night ? stars(w, 9, 30, top) : [s(circle(w * 0.5, 42, 24), '#FFF7DA'), s(circle(w * 0.5, 42, 15), '#FFE9A0')]),
      ...scatter(3, Math.round(w / 9), w, 0, 1, (x) => [s(`M${x - 1.6} 72L${x - 1} ${top - 2}H${x + 1}L${x + 1.6} 72Z`, '#EBBE77')]),
      s(hill(-10, w * 0.7, 72, 20), '#E0A956'),
      s(hill(w * 0.4, w + 12, 74, 24), '#D59A45'),
      ...trunk(w * 0.13, 1.5, '#A96C38', '#5E3214'),
      ...trunk(w * 0.88, 1.8, '#9A5F2F', '#5E3214'),
      ...(w > 90 ? trunk(w * 0.33, 0.9, '#B87A44', '#6B3A12') : []),
      ...(w > 90 ? trunk(w * 0.7, 1, '#B87A44', '#6B3A12') : []),
      s(ellipse(w * 0.88, 49, 5, 6.6), '#4E2A10', '#FFC44A', 1.1),
      s(`M${w * 0.88 - 3} 53C${w * 0.88 - 2} 62 ${w * 0.88 + 1} 60 ${w * 0.88 + 1} 55Z`, '#FFB92E', '#8A5000', 0.7),
      ...placed([s(`M-2 -2H${w + 2}V9C${w * 0.94} 17 ${w * 0.86} 11 ${w * 0.78} 14C${w * 0.7} 18 ${w * 0.62} 9 ${w * 0.54} 11C${w * 0.44} 14 ${w * 0.38} 8 ${w * 0.3} 13C${w * 0.22} 18 ${w * 0.12} 12 ${w * 0.06} 16C${w * 0.03} 18 -1 16 -2 14Z`, '#7CB64A', '#3E6E22', 1),
        ...scatter(13, Math.round(w / 11), w, 3, 9, (x, y) => [l(`M${x - 2} ${y}Q${x} ${y + 2.6} ${x + 2} ${y}`, '#A9D670', 1)]),
      ], 0, top),
      s(`M-2 77C${w * 0.3} 72 ${w * 0.7} 73 ${w + 2} 78V170H-2Z`, '#86AE45'),
      s(`M-2 86C${w * 0.3} 81 ${w * 0.7} 82 ${w + 2} 87V170H-2Z`, '#E3B26A'),
      s(`M-2 96C${w * 0.3} 92 ${w * 0.7} 93 ${w + 2} 97V170H-2Z`, '#CF9748'),
      ...placed(mushroom('#EF4F5E', '#8E1F38'), 7, 88, 1.35),
      ...placed(mushroom('#F0963C', '#8A4300'), 15, 91, 0.85),
      ...placed(mushroom('#EF4F5E', '#8E1F38'), w - 9, 91, 1.1),
      ...scatter(17, Math.round(w / 12), w, 88, 98, (x, y, i) => placed([s('M-2.6 1C-2 -2 2 -3 3 -2C3 1 0 3 -2.6 1Z', i % 2 ? '#E58A3C' : '#C8541F')], x, y, 0.9, 0.9, i)),
    ];
  },
  3: (w, night, top) => [
    ...[0.12, 0.34, 0.6, 0.86].map((x, i): Shape => ({ d: poly([w * x - 4, top - 2], [w * x + 5, top - 2], [w * x + 15 + i * 2, 80], [w * x - 7, 80]), fill: '#FFFFFF', alpha: night ? 0.06 : 0.2 })),
    s(`M-2 62C${w * 0.12} 44 ${w * 0.2} 56 ${w * 0.3} 52C${w * 0.42} 46 ${w * 0.5} 62 ${w * 0.62} 56C${w * 0.76} 46 ${w * 0.86} 42 ${w + 2} 58V170H-2Z`, '#4FB3D6'),
    s(`M-2 72C${w * 0.14} 60 ${w * 0.26} 66 ${w * 0.4} 70C${w * 0.6} 74 ${w * 0.76} 58 ${w + 2} 68V170H-2Z`, '#3A9CC4'),
    ...[0.2, 0.5, 0.74].flatMap((x, i) => placed([s('M-5 0C-3 -4 3 -4 5 0C3 4 -3 4 -5 0ZM4 0L8 -3V3Z', ['#FFC83D', '#FF8FA8', '#FF9A4D'][i], ['#8A5000', '#97285F', '#8A3A05'][i], 0.8), s(circle(-2.4, -0.8, 0.7), '#2A1C22')], w * x, [30, 20, 38][i], i === 1 ? -0.9 : 0.9, 0.9)),
    ...scatter(23, Math.round(w / 9), w, top + 8, 58, (x, y, i) => [{ d: circle(x, y, 1 + (i % 3) * 0.8), stroke: '#FFFFFF', width: 0.7, alpha: 0.8 }]),
    ...placed(fan('#FF7F92', '#97283F'), w * 0.1, 82, 1.7),
    ...placed(kelp('#4FC79A', '#176E5B', 34), w * 0.2, 82, 1),
    ...placed(kelp('#6FDCA9', '#176E5B', 25), w * 0.24, 82, 1),
    ...placed(fan('#B08BF0', '#50299A'), w * 0.9, 82, 1.8),
    ...placed(kelp('#4FC79A', '#176E5B', 30), w * 0.81, 82, 1),
    s(`M-2 80C${w * 0.3} 75 ${w * 0.7} 76 ${w + 2} 81V170H-2Z`, '#F3DDA6'),
    s(`M-2 93C${w * 0.3} 89 ${w * 0.7} 90 ${w + 2} 94V170H-2Z`, '#E2C27E'),
    ...scatter(29, Math.round(w / 16), w, 84, 90, (x, y) => [l(`M${x - 4} ${y}Q${x - 2} ${y - 1.6} ${x} ${y}T${x + 4} ${y}`, '#D4B06A', 0.9)]),
    ...placed([s(star(0, 0, 5, 0.52), '#FF8A4D', '#8A3A05', 0.9)], w * 0.14, 92, 1.1, 1.1, 0.3),
    ...placed([s('M0 -5C5 -5 6 0 3 4H-3C-6 0 -5 -5 0 -5Z', '#FFF0F4', '#9E3F6F', 0.9), l('M0 3V-3M-2 3L-3 -2M2 3L3 -2', '#F0A3C0', 0.8)], w * 0.87, 93, 1),
  ],
  4: (w, night, top) => [
    ...(night ? stars(w, 6, 30, top) : []),
    ...placed(cloud('#FFFFFF', '#FFDCEC'), w * 0.22, 18 + top * 0.7, 1),
    ...placed(cloud('#FFF3FA', '#FFD0E4'), w * 0.72, 26 + top * 0.7, 0.8),
    s(hill(-12, w * 0.5, 66, 32), '#FFB5D3'),
    s(hill(w * 0.3, w * 0.86, 68, 24), '#FFCFA3'),
    s(hill(w * 0.62, w + 16, 68, 36), '#C9B2F4'),
    ...scatter(31, Math.round(w / 7), w, 46, 62, (x, y, i) => [l(`M${x} ${y}L${x + 1.8} ${y - 1}`, ['#FFFFFF', '#FFE27A', '#8BE0D0'][i % 3], 1.2)]),
    ...placed([
      s('M-12 0V-15H12V0Z', '#D9995A', '#6E3A12', 1.1),
      s('M-15 -14L0 -28L15 -14C12 -11 10 -15 7 -12C4 -9 2 -14 0 -12C-2 -10 -4 -14 -7 -12C-10 -10 -12 -14 -15 -14Z', '#FF97C0', '#8A2354', 1.1),
      s('M-3.6 0V-7C-3.6 -11 3.6 -11 3.6 -7V0Z', '#8A4A20', '#6E3A12', 0.8),
      s(circle(-8, -8, 2) + circle(8, -8, 2), '#FFF6C9', '#6E3A12', 0.8),
      s(heart(0, -18, 2.4), '#F0445E'),
    ], w * 0.24, 76, 1.15),
    ...placed(lolly('#8BE0D0', '#FFFFFF', '#17675C'), w * 0.07, 82, 1.2),
    ...placed(lolly('#FF86B4', '#FFFFFF', '#8A2354'), w * 0.92, 84, 1.4),
    ...placed(lolly('#FFD35A', '#FFFFFF', '#8A5000'), w * 0.79, 78, 0.9),
    s(`M-2 76C${w * 0.3} 72 ${w * 0.7} 73 ${w + 2} 78V170H-2Z`, '#FFF4E6'),
    s(`M-2 84C${w * 0.06} 88 ${w * 0.14} 81 ${w * 0.22} 85C${w * 0.32} 89 ${w * 0.42} 82 ${w * 0.52} 85C${w * 0.62} 89 ${w * 0.72} 82 ${w * 0.82} 86C${w * 0.9} 89 ${w * 0.96} 84 ${w + 2} 86V170H-2Z`, '#F7A9C8'),
    ...placed(gumdrop('#7CC653', '#D5F5BE', '#2F6B26'), w * 0.15, 90, 0.8),
    ...placed(gumdrop('#F0A83C', '#FFE3B0', '#8A4300'), w * 0.88, 92, 0.95),
    ...scatter(37, Math.round(w / 8), w, 90, 99, (x, y, i) => [l(`M${x} ${y}L${x + 2} ${y - 1.2}`, ['#FFFFFF', '#FFE27A', '#8BE0D0', '#C04880'][i % 4], 1.3)]),
  ],
  5: (w, night, top) => [
    ...(night ? [...stars(w, 8, 34, top), s(circle(w * 0.2, 18 + top * 0.7, 7), '#FFF3C4FF')] : [s(circle(w * 0.2, 20 + top * 0.7, 12), '#FFFFFF'), s(circle(w * 0.2, 20 + top * 0.7, 7.4), '#FFE9A0')]),
    s(poly([w * 0.08, 70], [w * 0.36, 22], [w * 0.64, 70]), '#8FB8E8'),
    s(poly([w * 0.36, 22], [w * 0.47, 41], [w * 0.41, 38], [w * 0.36, 44], [w * 0.31, 38], [w * 0.25, 41]), '#FFFFFF'),
    s(poly([w * 0.44, 72], [w * 0.75, 12], [w * 1.06, 72]), '#7AA6DD'),
    s(poly([w * 0.75, 12], [w * 0.88, 37], [w * 0.81, 33], [w * 0.75, 41], [w * 0.69, 34], [w * 0.62, 37]), '#FFFFFF'),
    s(hill(-10, w * 0.7, 72, 14), '#D3E9FA'),
    s(hill(w * 0.3, w + 12, 72, 16), '#C4E0F6'),
    ...[0.06, 0.16, 0.82, 0.95].flatMap((x, i) => placed(pine('#3F9C7C', '#17523F', '#FFFFFF'), w * x, 70 + (i % 2) * 4, 0.95 + (i % 2) * 0.2)),
    ...placed([s('M-14 0C-14 -19 14 -19 14 0Z', '#EAF6FF', '#2F6390', 1.1), l('M-13 -5H13M-10 -10H10M-6 -14.4H6M-4 -5V-10M5 -5V-10M0 -10V-14', '#9CC6E8', 0.9), s('M-5 0V-4C-5 -9 5 -9 5 -4V0Z', '#2F5A86', '#2F6390', 0.9)], w * 0.32, 76, 1.05),
    s(`M-2 77C${w * 0.3} 72 ${w * 0.7} 74 ${w + 2} 78V170H-2Z`, '#FBFDFF'),
    s(`M-2 91C${w * 0.3} 86 ${w * 0.7} 88 ${w + 2} 92V170H-2Z`, '#D2E7F8'),
    ...scatter(41, Math.round(w / 15), w, 82, 97, (x, y) => [l(`M${x - 4} ${y}Q${x} ${y - 2} ${x + 4} ${y}`, '#B5D6F0', 0.9)]),
    ...scatter(43, Math.round((w * (66 - top)) / 380), w, top + 4, 66, (x, y, i) => [s(circle(x, y, 0.6 + (i % 3) * 0.3), '#FFFFFF')]),
  ],
  6: (w, _, top) => [
    ...stars(w, 12, 40, top),
    s(circle(w * 0.76, 21 + top * 0.7, 13), '#7C66C8'),
    s(circle(w * 0.76, 21 + top * 0.7, 9.4), '#FFF1B8FF'),
    s(circle(w * 0.76 - 3, 19 + top * 0.7, 1.7) + circle(w * 0.76 + 3, 24 + top * 0.7, 1.3), '#EBD98EFF'),
    s(hill(-10, w * 0.6, 68, 24), '#6250B0'),
    s(hill(w * 0.36, w + 12, 68, 28), '#56459F'),
    s(`M${w * 0.02} 82C${w * 0.02 + 5} 60 ${w * 0.02 - 1} 34 ${w * 0.02 - 6} 20L${w * 0.02 + 4} 26L${w * 0.02 + 8} 12L${w * 0.02 + 11} 28L${w * 0.02 + 21} 22C${w * 0.02 + 13} 40 ${w * 0.02 + 14} 62 ${w * 0.02 + 20} 82Z`, '#3A2B78', '#1F1450', 1),
    s(ellipse(w * 0.02 + 8.6, 48, 3.6, 5), '#FFD96BFF', '#1F1450', 1),
    s(`M${w - 17} 82C${w - 11} 62 ${w - 13} 42 ${w - 20} 30L${w - 10} 34L${w - 6} 16L${w - 3} 34L${w + 6} 26V82Z`, '#3A2B78', '#1F1450', 1),
    ...placed(crystal('#74E6F2', '#3FBCEB', '#0F4F6E'), w * 0.29, 78, 0.95),
    ...placed(crystal('#FF9BE4', '#D96FC4', '#7A2468'), w * 0.71, 79, 1.05),
    s(`M-2 77C${w * 0.3} 73 ${w * 0.7} 74 ${w + 2} 79V170H-2Z`, '#7D69C4'),
    s(`M-2 92C${w * 0.3} 87 ${w * 0.7} 89 ${w + 2} 93V170H-2Z`, '#66539F'),
    ...placed(mushroom('#5FE0DC', '#155E6B', '#E8FFFE'), w * 0.15, 88, 1.2),
    ...placed(mushroom('#5FE0DC', '#155E6B', '#E8FFFE'), w * 0.21, 91, 0.75),
    ...placed(mushroom('#FF9BE4', '#7A2468', '#FFF0FB'), w * 0.88, 91, 1.1),
    ...scatter(47, Math.round(w / 11), w, 28, 72, (x, y, i) => [{ d: circle(x, y, 2.6), fill: '#FFEF7A', alpha: 0.3 }, s(circle(x, y, 0.9 + (i % 2) * 0.3), '#FFF6B8')]),
  ],
  7: (w, night, top) => {
    const bow = (r: number, c: string): Shape => ({ d: `M${w * 0.5 - r} 76A${r} ${r} 0 0 1 ${w * 0.5 + r} 76`, stroke: c, width: 4.2 });
    const reach = Math.min(58, Math.max(40, w * 0.44));
    return [
      ...(night ? stars(w, 14, 40, top) : []),
      ...['#FF8A94', '#FFC46B', '#FFE57A', '#8FDD93', '#86C3F8', '#C3A2F5'].map((c, i) => bow(reach - i * 4, c)),
      ...placed(cloud('#FFFFFF', '#E3E4FA'), w * 0.16, 20 + top * 0.7, 1),
      ...placed(cloud('#FFFFFF', '#E3E4FA'), w * 0.86, 30 + top * 0.7, 0.9),
      ...placed([
        s('M-13 0V-15H-7V-11H-3V-22H3V-11H7V-15H13V0Z', '#FFF3FA', '#7D5AA8', 1.1),
        s('M-14.6 -15L-10 -24L-5.4 -15ZM5.4 -15L10 -24L14.6 -15ZM-4.6 -22L0 -34L4.6 -22Z', '#B08BF0', '#50299A', 1.1),
        s('M-3 0V-5C-3 -9 3 -9 3 -5V0Z', '#F28FC2', '#7D5AA8', 0.9),
        s(circle(0, -16, 1.6) + circle(-10, -9, 1.3) + circle(10, -9, 1.3), '#FFD96B', '#7D5AA8', 0.7),
        s('M0 -34V-40L6 -37.6L0 -35.6Z', '#FF7F92', '#97283F', 0.8),
      ], w * 0.8, 72, 1),
      s(`M-2 72C${w * 0.05} 62 ${w * 0.16} 66 ${w * 0.18} 71C${w * 0.26} 64 ${w * 0.36} 67 ${w * 0.38} 72C${w * 0.48} 65 ${w * 0.58} 68 ${w * 0.6} 72C${w * 0.68} 64 ${w * 0.8} 65 ${w * 0.82} 71C${w * 0.9} 64 ${w * 0.98} 66 ${w + 2} 71V170H-2Z`, '#DCE4FB'),
      s(`M-2 79C${w * 0.08} 71 ${w * 0.2} 73 ${w * 0.25} 78C${w * 0.36} 72 ${w * 0.48} 73 ${w * 0.52} 78C${w * 0.62} 72 ${w * 0.74} 73 ${w * 0.78} 78C${w * 0.88} 72 ${w * 0.96} 74 ${w + 2} 78V170H-2Z`, '#FFFFFF'),
      s(`M-2 92C${w * 0.1} 86 ${w * 0.22} 88 ${w * 0.28} 92C${w * 0.42} 86 ${w * 0.56} 88 ${w * 0.62} 92C${w * 0.76} 86 ${w * 0.9} 87 ${w + 2} 92V170H-2Z`, '#E1E8FC'),
      ...scatter(53, Math.round(w / 11), w, top + 8, 60, (x, y, i) => [twinkle(x, y, 1.6 + (i % 2), '#FFFFFF')]),
      ...placed([s(star(0, 0, 4.4, 0.54), '#FFD23F', '#9A5B00', 0.9)], w * 0.1, 84, 1.1, 1.1, -0.2),
      ...placed([s(star(0, 0, 4.4, 0.54), '#FFD23F', '#9A5B00', 0.9)], w * 0.91, 87, 0.9, 0.9, 0.2),
    ];
  },
  8: (w, _, top) => [
    ...stars(w, 19, 64, top),
    ...placed([
      s(circle(0, 0, 11), '#F0A35C', '#7A3A10', 1.1),
      s('M-10.4 -3C-4 0 5 -1 10.6 -3.4C11 0 11 2 10 4C4 6 -5 6 -10.4 3.4C-11 1 -11 -1 -10.4 -3Z', '#FFC583'),
      l('M-17 5C-20 9 -8 8 2 4C12 0 20 -6 17 -7.6', '#7A3A10', 3.6),
      l('M-17 5C-20 9 -8 8 2 4C12 0 20 -6 17 -7.6', '#FFE3B0', 1.9),
    ], w * 0.2, 25 + top * 0.7, 1.05),
    ...placed([s(circle(0, 0, 8), '#58BDEB', '#123F66', 1), s('M-6 -4C-3 -7 1 -6 1 -3C-1 0 -5 0 -6 -4ZM1 2C4 0 7 1 6 4C4 7 1 6 1 2Z', '#6FD08A')], w * 0.8, 18 + top * 0.7, 1),
    s(circle(w * 0.56, 40, 3.4), '#C9A6F5', '#50299A', 0.8),
    l(`M${w * 0.42} 14L${w * 0.36} 20`, '#FFF1B0', 1.2),
    s(hill(-10, w * 0.55, 74, 16), '#5B66B4'),
    s(hill(w * 0.4, w + 12, 74, 20), '#505AA6'),
    ...placed([
      s('M-7 2L-13 9V13L-6 10ZM7 2L13 9V13L6 10Z', '#F2654F', '#8C2417', 1),
      s('M0 -20C8 -12 9 -2 7 11H-7C-9 -2 -8 -12 0 -20Z', '#EEF2F8', '#2F3E63', 1.1),
      s('M0 -20C4 -16 6 -12 7 -8H-7C-6 -12 -4 -16 0 -20Z', '#F2654F', '#8C2417', 1),
      s(circle(0, -1, 3.4), '#46BDEB', '#14618F', 1),
    ], w * 0.87, 66, 1),
    s(`M-2 79C${w * 0.3} 73 ${w * 0.7} 75 ${w + 2} 80V170H-2Z`, '#A9B2DE'),
    s(`M-2 93C${w * 0.3} 88 ${w * 0.7} 90 ${w + 2} 94V170H-2Z`, '#8E98CC'),
    ...scatter(59, Math.max(4, Math.round(w / 24)), w, 84, 95, (x, y, i) => [s(ellipse(x, y, 5 + (i % 2) * 2, 1.9 + (i % 2) * 0.5), '#7F89BF'), s(ellipse(x + 0.6, y + 0.5, 4 + (i % 2) * 2, 1.2 + (i % 2) * 0.4), '#98A2D4')]),
  ],
};

/**
 * Night keeps the drawing and lowers the lamp. Chapters 6 and 8 are nights already.
 * Lights written with 8 hex digits (moon, windows) are left burning.
 */
function lowered(shape: Shape, by: number): Shape {
  return {
    ...shape,
    fill: shape.fill && shape.fill.length === 7 ? mix(shape.fill, '#1E1840', by) : shape.fill,
    stroke: shape.stroke && shape.stroke.length === 7 ? mix(shape.stroke, '#1E1840', by) : shape.stroke,
  };
}

/** How the picture sits in a frame: narrow frames get more sky and more ground, not bigger flowers. */
function fit(w: number, h: number): { k: number; top: number } {
  const k = Math.min(h / 100, w / 72);
  return { k, top: (h - 100 * k) * 0.72 };
}

/** Where somebody stands in the picture, in frame pixels. */
export function standingLine(w: number, h: number): number {
  const { k, top } = fit(w, h);
  return top + 90 * k;
}

export function paintScenery(ctx: CanvasRenderingContext2D, w: number, h: number, chapterId: ChapterId, night: boolean): void {
  const air = AIR[chapterId][night ? 'night' : 'day'];
  const { k, top } = fit(w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, top + 78 * k);
  sky.addColorStop(0, air.top);
  sky.addColorStop(1, air.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const shapes = SCENES[chapterId](w / k, night, -top / k);
  const dim = night ? (chapterId === 6 || chapterId === 8 ? 0.2 : 0.38) : 0;
  ctx.save();
  ctx.translate(0, top);
  ctx.scale(k, k);
  paintShapes(ctx, dim ? shapes.map((shape) => lowered(shape, dim)) : shapes, { once: true });
  ctx.restore();
}
