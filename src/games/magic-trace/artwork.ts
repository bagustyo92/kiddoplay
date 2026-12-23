import {
  INK,
  heartD,
  line,
  mark,
  mirrored,
  mix,
  outline,
  oval,
  placed,
  poly,
  puff,
  slab,
  soft,
  solid,
  starD,
  tube,
  type Shape,
} from './shapes';
import type { CharacterGuideId } from './types';

/**
 * Every picture of the game, on a 100 unit square that matches the 0..1 square of the catalog:
 * a picture whose sheet is traced lies on top of its own guide path.
 */
export type Motion =
  | { kind: 'sway'; x: number; y: number; amp: number; speed: number; phase?: number }
  | { kind: 'flap'; x: number; y: number; amp: number; speed: number; axis?: 'x' | 'y' }
  | { kind: 'beat'; x: number; y: number; amp: number; speed: number }
  | { kind: 'spin'; x: number; y: number; speed: number }
  | { kind: 'float'; dx: number; dy: number; speed: number; phase?: number }
  | { kind: 'rise'; dy: number; speed: number; phase?: number };

export interface Part {
  shapes: Shape[];
  /** The same part with its eyes closed. */
  shut?: Shape[];
  move?: Motion;
}

export type SceneId = 'meadow' | 'sea' | 'sky' | 'night' | 'table' | 'road' | 'snow' | 'party';

export interface Picture {
  parts: Part[];
  scene: SceneId;
}

const WHITE = '#ffffff';
const GOLD = '#ffc933';

/* ---- faces ---- */

type Look = 'smile' | 'grin' | 'eyes' | 'sleepy';

/** `s` is half the distance between the eyes; everything else follows from it. */
function face(x: number, y: number, s: number, look: Look = 'grin'): Part {
  const eye = (side: number) => [
    mark(oval(x + side * s, y, s * 0.35, s * 0.46), INK),
    mark(oval(x + side * s - s * 0.11, y - s * 0.17, s * 0.14), WHITE),
  ];
  const lid = (side: number) =>
    line(
      `M${x + side * s - s * 0.4} ${y + s * 0.04}q${s * 0.4} ${s * 0.36} ${s * 0.8} 0`,
      INK,
      Math.max(1.1, s * 0.2)
    );
  const cheeks = [
    soft(oval(x - s * 1.66, y + s * 0.62, s * 0.4, s * 0.27), '#ff5d7c', 0.45),
    soft(oval(x + s * 1.66, y + s * 0.62, s * 0.4, s * 0.27), '#ff5d7c', 0.45),
  ];
  const mouth =
    look === 'eyes'
      ? []
      : look === 'grin'
        ? [
            mark(
              `M${x - s * 0.52} ${y + s * 0.5}H${x + s * 0.52}C${x + s * 0.5} ${y + s * 1.24} ${x - s * 0.5} ${y + s * 1.24} ${x - s * 0.52} ${y + s * 0.5}Z`,
              '#7b2140'
            ),
            mark(oval(x, y + s * 0.92, s * 0.27, s * 0.13), '#ff8696'),
          ]
        : [line(`M${x - s * 0.46} ${y + s * 0.55}q${s * 0.46} ${s * 0.52} ${s * 0.92} 0`, INK, Math.max(1.1, s * 0.2))];
  const shut = [...cheeks, lid(-1), lid(1), ...mouth];
  return look === 'sleepy' ? { shapes: shut } : { shapes: [...cheeks, ...eye(-1), ...eye(1), ...mouth], shut };
}

/** Two waving arms and two shoes: what a plain shape grows when it comes alive. */
function limbs(left: number, right: number, armY: number, footY: number, color: string): Part[] {
  const dark = outline(color);
  const arm = (x: number, side: number): Part => ({
    shapes: [
      line(`M${x} ${armY}q${side * 7} 1 ${side * 9} -9`, dark, 5.4),
      line(`M${x} ${armY}q${side * 7} 1 ${side * 9} -9`, color, 2.2),
      solid(oval(x + side * 9.4, armY - 10.5, 3.6), WHITE, 0, 2),
    ],
    move: { kind: 'sway', x, y: armY, amp: 0.34, speed: 6, phase: side > 0 ? 0 : 1.4 },
  });
  const shoe = (x: number, side: number): Part => ({
    shapes: [
      line(`M${x} ${footY}v7`, dark, 5),
      solid(`M${x - 5} ${footY + 11}q0 -6 6 -6q8 0 ${7} 6Z`, '#e8453c', 0, 2),
    ].map((s) => (side < 0 ? { ...s, m: [-1, 0, 0, 1, x * 2, 0] as const } : s)),
    move: { kind: 'float', dx: 0, dy: 1, speed: 6, phase: side > 0 ? 0 : 3.1 },
  });
  return [arm(left, -1), arm(right, 1), shoe(left + (right - left) * 0.3, -1), shoe(left + (right - left) * 0.7, 1)];
}

const still = (...shapes: Array<Shape | Shape[]>): Part => ({ shapes: shapes.flat() });
const moving = (move: Motion, ...shapes: Array<Shape | Shape[]>): Part => ({ shapes: shapes.flat(), move });

const twinkle = (x: number, y: number, r: number, color = GOLD): Part =>
  moving({ kind: 'beat', x, y, amp: 0.3, speed: 4 + (x % 3) }, solid(starD(x, y, r, r * 0.42, 4), color, 0, 1.6));

const wheel = (x: number, y: number, r: number, hub: string): Part =>
  moving(
    { kind: 'spin', x, y, speed: 5 },
    solid(oval(x, y, r), '#4a4670', 1.4),
    solid(oval(x, y, r * 0.52), hub, 0, 1.8),
    line(`M${x - r * 0.3} ${y}h${r * 0.6}M${x} ${y - r * 0.3}v${r * 0.6}`, outline(hub), 1.5)
  );

const bubble = (x: number, y: number, r: number): Shape[] => [
  { d: oval(x, y, r), fill: '#d9f3ff', stroke: '#2f86b8', width: 1.8 },
  soft(oval(x - r * 0.35, y - r * 0.38, r * 0.3, r * 0.2), WHITE, 0.95),
];

export const bubbleShapes: Shape[] = [
  { d: oval(50, 50, 38), fill: '#d9f3ff', stroke: '#2f86b8', width: 4 },
  soft('M20 52A30 30 0 0 0 58 79A34 34 0 0 1 20 52Z', '#ff9ce0', 0.6),
  soft('M24 44C24 32 32 24 42 22C36 29 33 36 33 45C31 49 24 49 24 44Z', WHITE, 1),
  soft(oval(66, 68, 5), WHITE, 0.9),
];

const cloudD = (x: number, y: number, s: number): string =>
  oval(x - 15 * s, y + 3 * s, 11 * s) +
  oval(x, y - 5 * s, 14.5 * s) +
  oval(x + 15 * s, y + 2 * s, 12 * s) +
  slab(x - 15 * s, y, 30 * s, 14 * s, 5 * s);

/* ---- star, heart and other small things that are also counted ---- */

export const plumpStar = (fill: string, outer = 33): Shape[] => [
  ...puff(starD(50, 53, outer, outer * 0.53), fill, 5, 0),
  { d: starD(50, 52.4, outer * 0.78, outer * 0.43), fill: mix(fill, WHITE, 0.3), stroke: mix(fill, WHITE, 0.3), width: 3, fused: true },
];
const STAR: Shape[] = plumpStar(GOLD);
const BIG_HEART = 'M50 34C40 13 15 20 19 46C23 64 42 76 50 85C58 76 77 64 81 46C85 20 60 13 50 34Z';

const BALLOON = (fill: string): Shape[] => [
  line('M50 72C44 80 56 86 49 96', '#6b6790', 2),
  solid('M50 12C68 12 76 26 76 40C76 56 62 70 50 70C38 70 24 56 24 40C24 26 32 12 50 12Z', fill, 3.4),
  solid(poly(50, 69, 56, 76, 44, 76), fill, 0, 2),
  soft('M34 38C33 28 38 21 45 20C42 26 40 32 40 40Z', WHITE, 0.7),
];

const APPLE_BODY: Shape[] = [
  line('M50 38C50 30 52 24 56 18', '#7a4a25', 5),
  solid(
    'M50 36C42 27 22 27 19 47C16 68 32 86 42 86C46 86 48 84 50 84C52 84 54 86 58 86C68 86 84 68 81 47C78 27 58 27 50 36Z',
    '#ee4a40',
    4
  ),
  soft('M27 50C27 42 31 37 37 36C34 41 32 46 32 53C30 54 27 53 27 50Z', WHITE, 0.65),
];
const APPLE_LEAF: Shape[] = [
  solid('M53 28C56 15 70 10 81 15C78 28 65 34 53 28Z', '#57b947', 2),
  line('M58 26C64 23 69 20 74 18', '#2e7d32', 1.6),
];

/** A small blossom that keeps its look at 20 pixels. */
export const flowerShapes = (fill: string): Shape[] => [
  ...[0, 1, 2, 3, 4].map((i) => solid(oval(50 + Math.sin(i * 1.2566) * 26, 50 - Math.cos(i * 1.2566) * 26, 18), fill, 0, 6)),
  solid(oval(50, 50, 15), fill === '#ffd84d' ? '#ff9a3d' : GOLD, 0, 5),
];

const petal = (x: number, y: number, fill: string) => solid(oval(x, y, 11.5), fill, 2.4);
const PETALS: Shape[] = [
  petal(50, 20.5, '#ff8fb8'),
  petal(66.5, 32.5, '#ff78a9'),
  petal(60.5, 52, '#ff8fb8'),
  petal(39.5, 52, '#ff78a9'),
  petal(33.5, 32.5, '#ff9dc2'),
  solid(oval(50, 38, 12.5), GOLD, 2.4),
];

const FISH_BODY: Shape[] = [
  solid('M36 32C42 18 56 18 62 33Z', '#ffb02e', 2),
  solid('M18 50C18 38 30 29 44 29C58 29 70 40 70 50C70 60 58 71 44 71C30 71 18 62 18 50Z', '#37a9ee', 3.4),
  mark('M47 29.4C52 38 52 62 47 70.6C51 70.4 54.6 69 57.6 67C61 56 61 44 57.6 33C54.4 30.8 51 29.8 47 29.4Z', '#ffd84d'),
  solid('M44 52C50 48 57 50 58 56C54 61 47 60 44 52Z', '#ffb02e', 1.6, 2),
];
const FISH_TAIL = solid('M68 50C74 40 82 33 88 32C91 38 88 45 84 50C88 55 91 62 88 68C82 67 74 60 68 50Z', '#ffb02e', 2.4);

const BEE_WINGS: Shape[] = [
  { d: 'M46 41C32 36 28 18 40 13C52 10 56 28 52 40Z', fill: '#e3f6ff', stroke: '#3f86b4', width: 2.4 },
  { d: 'M54 40C54 24 64 9 74 15C84 23 70 37 57 41Z', fill: '#f3fbff', stroke: '#3f86b4', width: 2.4 },
];
const BEE_BODY: Shape[] = [
  solid(poly(27, 51, 15, 57, 27, 62), '#6b5b8c', 0, 2.2),
  line('M68 40C69 31 74 28 78 28M75 43C78 37 83 35 87 36', INK, 2.4),
  mark(oval(79, 27.6, 2.8) + oval(88, 36, 2.8), INK),
  solid(oval(53, 57, 29, 21), '#ffcb2e', 3.4),
  mark('M32 42.6C35 40.4 37.4 39.2 40 38.2C37 50 37 64 40 75.8C37.4 74.8 35 73.6 32 71.4C29.4 61 29.4 53 32 42.6Z', '#4b3a63'),
  mark('M46 36.8C49 36.2 51.6 36 54 36C51 48 51 66 54 78C51.6 78 49 77.8 46 77.2C43 64 43 50 46 36.8Z', '#4b3a63'),
];

const BUTTERFLY_WING: Shape[] = [
  solid('M50 46C30 14 8 30 14 46C17 56 28 60 38 57C44 55 48 52 50 48Z', '#ff7fb4', 3),
  solid('M50 52C38 52 25 58 24 68C24 80 42 82 50 64Z', '#a884f5', 2.6),
  mark(oval(27, 41, 6.4, 6), '#ffe06b'),
  mark(oval(34, 67, 4.6, 4.2), '#ffd1ea'),
  mark(oval(38, 48, 2.8), '#ffe06b'),
];

/* ---- pictures ---- */

const PICTURES: Record<string, () => Picture> = {
  'art-shape-circle': () => ({
    scene: 'meadow',
    parts: [
      ...limbs(22, 78, 56, 76, '#37a9ee'),
      still(
        solid(oval(50, 50, 30), '#4db8f5', 4),
        mark('M34 24.6C26 40 26 60 34 75.4C30 73 27.4 70 25 66.6C21 56 21 44 25 33.4C27.4 30 30 27 34 24.6Z', '#ffd84d'),
        mark('M66 24.6C74 40 74 60 66 75.4C70 73 72.6 70 75 66.6C79 56 79 44 75 33.4C72.6 30 70 27 66 24.6Z', '#ff7a6b'),
        { d: oval(50, 50, 30), stroke: outline('#4db8f5'), width: 2.6 },
        soft(oval(42, 29, 6, 3), WHITE, 0.75)
      ),
      face(50, 49, 9),
    ],
  }),

  'art-shape-square': () => ({
    scene: 'party',
    parts: [
      ...limbs(22, 78, 54, 77, '#ff9a3d'),
      still(
        solid(slab(22, 22, 56, 56, 8), '#ff9a3d', 4),
        solid(slab(29, 29, 42, 42, 6), '#ffc069', 0, 2),
        mark(oval(26, 26, 1.7) + oval(74, 26, 1.7) + oval(26, 74, 1.7) + oval(74, 74, 1.7), '#8f4a1e')
      ),
      face(50, 48, 9.5),
    ],
  }),

  'art-shape-triangle': () => ({
    scene: 'meadow',
    parts: [
      ...limbs(25, 75, 64, 77, '#3fbf6a'),
      still(
        puff('M50 20L80 76H20Z', '#4fcf78', 4, 3.6),
        mark('M41.4 36L50 20L58.6 36C55 40 45 40 41.4 36Z', '#ffd84d'),
        mark(oval(33, 70, 2.4) + oval(67, 70, 2.4) + oval(50, 45, 2), '#2f9e55')
      ),
      face(50, 59, 8),
    ],
  }),

  'art-star': () => ({
    scene: 'night',
    parts: [
      still(STAR, soft('M44 31L50 22L52 31C49 32 46 33 44 36Z', WHITE, 0.6)),
      face(50, 52, 7.6),
      twinkle(18, 26, 6, '#ffe27a'),
      twinkle(84, 24, 7.5, '#ffe27a'),
      twinkle(86, 74, 5, '#ffe27a'),
    ],
  }),

  'art-heart': () => ({
    scene: 'party',
    parts: [
      moving(
        { kind: 'beat', x: 50, y: 52, amp: 0.045, speed: 6 },
        solid(BIG_HEART, '#ff5f7e', 4.4),
        soft('M27 44C26 34 31 28 38 27C34 32 32 38 33 45C31 47 28 47 27 44Z', WHITE, 0.7)
      ),
      face(50, 48, 9.5),
      moving({ kind: 'float', dx: 0, dy: 2.4, speed: 3 }, solid(heartD(14, 24, 6), '#ff9db4', 0, 2)),
      moving({ kind: 'float', dx: 0, dy: 2.4, speed: 3, phase: 2 }, solid(heartD(87, 68, 5), '#ff9db4', 0, 2)),
    ],
  }),

  'art-moon': () => ({
    scene: 'night',
    parts: [
      still(
        solid('M69 24A31 32 0 1 0 69 76C54 74 45 63 45 50C45 37 54 26 69 24Z', '#ffd75a', 3.6),
        mark(oval(29, 66, 3) + oval(38, 73, 2) + oval(27, 40, 2.2), '#eab63c')
      ),
      still(face(33.5, 51, 5, 'sleepy').shapes),
      moving(
        { kind: 'sway', x: 58, y: 22, amp: 0.1, speed: 2 },
        solid('M34 27C40 15 54 9 68 17C78 22 82 32 80 42C73 34 68 30 60 30C51 27 42 27 34 27Z', '#5d7df0', 2.4),
        line('M46 27.4C48 21 51 17 55 14M60 30C62 24 64 21 67 17', '#c9d5ff', 2.6),
        solid('M30 28C38 22 52 23 62 30C64 33 61 36 58 35C50 30 40 30 34 33C30 34 27 31 30 28Z', WHITE, 0, 2),
        solid(oval(80, 45, 4.6), WHITE, 0, 2)
      ),
      twinkle(72, 60, 6),
      twinkle(84, 74, 4.4),
      twinkle(62, 50, 3.4),
    ],
  }),

  'art-diamond': () => ({
    scene: 'party',
    parts: [
      still(
        solid(poly(50, 16, 80, 50, 50, 84, 20, 50), '#39c9e0', 0, 3),
        mark(poly(50, 16, 36, 50, 20, 50), '#8ff0f7'),
        mark(poly(50, 16, 64, 50, 36, 50), '#63dcec'),
        mark(poly(20, 50, 36, 50, 50, 84), '#2bb2cb'),
        mark(poly(80, 50, 64, 50, 50, 84), '#1f93ad'),
        line('M50 16L36 50L50 84L64 50ZM20 50H80', '#157489', 1.6),
        line(poly(50, 16, 80, 50, 50, 84, 20, 50), outline('#39c9e0'), 2.8),
        soft('M45 26L30 43L34 45L46 31Z', WHITE, 0.75)
      ),
      face(50, 56, 7.4),
      twinkle(20, 24, 7, WHITE),
      twinkle(82, 27, 5.4, WHITE),
      twinkle(78, 78, 6, WHITE),
    ],
  }),

  'art-cloud': () => ({
    scene: 'sky',
    parts: [
      moving(
        { kind: 'rise', dy: 13, speed: 0.9 },
        solid('M33 76C36 80 37 82 37 84A4 4 0 0 1 29 84C29 82 30 80 33 76Z', '#4db8f5', 0, 1.8),
        solid('M52 80C55 84 56 86 56 88A4 4 0 0 1 48 88C48 86 49 84 52 80Z', '#4db8f5', 0, 1.8),
        solid('M70 76C73 80 74 82 74 84A4 4 0 0 1 66 84C66 82 67 80 70 76Z', '#4db8f5', 0, 1.8)
      ),
      still(
        puff(oval(33, 58, 15.5) + oval(48, 44, 19) + oval(68, 56, 16.5) + slab(32, 52, 37, 21, 9), '#f4fbff', 0, 3.4),
        soft('M34 38C37 31 43 28 49 28C44 32 40 37 39 43C36 43 34 41 34 38Z', WHITE, 1)
      ),
      face(50, 56, 9.5),
    ],
  }),

  'art-sun': () => {
    const rays: Shape[] = [];
    for (let i = 0; i < 8; i++) {
      const long = i % 2 === 0;
      const ray = solid(`M44.6 25.5C46 ${long ? 13 : 18} 54 ${long ? 13 : 18} 55.4 25.5Z`, long ? '#ff9b2f' : '#ffb84a', 0, 2.2);
      rays.push(...placed([ray], 50, 50, 1, (i * Math.PI) / 4));
    }
    return {
      scene: 'sky',
      parts: [
        moving({ kind: 'sway', x: 50, y: 50, amp: 0.2, speed: 1.6 }, rays),
        still(solid(oval(50, 50, 22), '#ffd23f', 3.4), soft(oval(41, 37, 6, 3.4), WHITE, 0.7)),
        face(50, 49, 8.6),
      ],
    };
  },

  'art-house': () => ({
    scene: 'meadow',
    parts: [
      moving({ kind: 'rise', dy: -13, speed: 0.55 }, solid(oval(67, 13, 4.6), '#eef1fb', 0, 1.8), solid(oval(73, 5, 3.2), '#eef1fb', 0, 1.8)),
      still(
        solid(slab(61, 19, 11, 22, 1.5), '#c9604a', 1.6),
        solid(slab(59, 17, 15, 5.5, 2), '#e98a6d', 0, 2),
        solid('M26 46H74V82H26Z', '#ffe9b8', 3),
        solid('M42 82V66C42 57 58 57 58 66V82Z', '#c46a3a', 2),
        mark(oval(54.4, 72, 1.7), GOLD),
        solid(slab(29.6, 56, 9.4, 10.6, 2), '#8fdcff', 0, 2),
        solid(slab(61, 56, 9.4, 10.6, 2), '#8fdcff', 0, 2),
        line('M34.3 56V66.6M29.6 61.3H39M65.7 56V66.6M61 61.3H70.4', '#a86a33', 1.5),
        puff('M20 47L50 19L80 47Z', '#f0643c', 4, 3),
        line('M36 38.5H64M29.5 45H70.5M43.5 32H56.5', '#c54a28', 1.8),
        solid(heartD(50, 38.6, 4.6), '#ffd84d', 0, 1.8)
      ),
      moving(
        { kind: 'sway', x: 50, y: 86, amp: 0.05, speed: 3 },
        [20, 29, 71, 80].flatMap((x, i) => [
          line(`M${x} 86V78`, '#3b8f3e', 2.2),
          solid(oval(x, 76.6, 3.5), i % 2 ? '#ff7fb4' : '#fff0a8', 0, 1.6),
        ])
      ),
    ],
  }),

  'art-fish': () => ({
    scene: 'sea',
    parts: [
      moving({ kind: 'sway', x: 69, y: 50, amp: 0.26, speed: 7 }, FISH_TAIL),
      still(FISH_BODY, line('M22 55Q26 60 31 57', INK, 2)),
      {
        shapes: [
          solid(oval(32, 45, 6.4), WHITE, 0, 1.8),
          mark(oval(30.8, 45.4, 3.4, 3.9), INK),
          mark(oval(29.8, 43.8, 1.2), WHITE),
          soft(oval(35, 56, 3.6, 2.4), '#ff5d7c', 0.45),
        ],
        shut: [line('M26 45q6 5 12 0', INK, 2.2), soft(oval(35, 56, 3.6, 2.4), '#ff5d7c', 0.45)],
      },
      moving({ kind: 'rise', dy: -14, speed: 0.5 }, bubble(13, 34, 3.6), bubble(19, 24, 2.4), bubble(9, 22, 2)),
    ],
  }),

  'art-butterfly': () => ({
    scene: 'meadow',
    parts: [
      moving({ kind: 'flap', x: 50, y: 50, amp: 0.2, speed: 8 }, BUTTERFLY_WING, mirrored(BUTTERFLY_WING)),
      still(
        line('M47 25C45 15 40 12 36 13M53 25C55 15 60 12 64 13', INK, 2.2),
        mark(oval(35, 13.4, 2.6) + oval(65, 13.4, 2.6), INK),
        solid('M50 34C55 34 56 42 55.4 54C55 66 53 76 50 77C47 76 45 66 44.6 54C44 42 45 34 50 34Z', '#6b5bb5', 1.8),
        line('M45.4 48H54.6M45.6 57H54.4M46.6 66H53.4', '#463a86', 1.8),
        solid(oval(50, 29, 9.4), '#8a77d6', 2.2)
      ),
      face(50, 28, 4),
    ],
  }),

  'art-car': () => ({
    scene: 'road',
    parts: [
      moving({ kind: 'rise', dy: -5, speed: 1.2 }, solid(oval(10, 62, 3.4), '#eef1fb', 0, 1.6), solid(oval(4, 57, 2.4), '#eef1fb', 0, 1.6)),
      still(
        solid(
          'M16 64V53C16 49.6 18 48 21 48H29L36.4 33.4C37.6 31 39 30 42 30H60C63 30 64.8 31 66 33.4L73 48H79C82.6 48 84 50 84 53V64C84 67 82.6 68 80 68H20C17.4 68 16 67 16 64Z',
          '#2fbf8a',
          3.4
        ),
        mark('M16 58H84V63H16Z', '#fff2c4'),
        solid('M35 47L41 35.4C41.4 34.6 42 34.4 43 34.4H48V47Z', '#d6f3ff', 0, 1.8),
        solid('M51.6 34.4H60C61.4 34.4 62 34.8 62.6 36L68.4 47H51.6Z', '#f4fcff', 0, 1.8),
        solid(slab(78.6, 50, 7, 7, 3), '#ffe06b', 0, 1.8),
        line('M46 53H50', '#157457', 2),
        line('M71 63.4q4 3 8 -.6', INK, 2)
      ),
      {
        shapes: [
          mark(oval(56, 42, 2.2, 3) + oval(63, 42, 2.2, 3), INK),
          mark(oval(55.4, 40.8, 0.9) + oval(62.4, 40.8, 0.9), WHITE),
        ],
        shut: [line('M53.6 42.4q2.4 2 4.8 0M60.6 42.4q2.4 2 4.8 0', INK, 1.7)],
      },
      wheel(32, 69, 9.4, '#f4f4fb'),
      wheel(68, 69, 9.4, '#f4f4fb'),
    ],
  }),

  'art-rocket': () => ({
    scene: 'night',
    parts: [
      moving(
        { kind: 'flap', x: 50, y: 70, amp: 0.2, speed: 17, axis: 'y' },
        solid('M40 69H60C62 78 56 84 50 93C44 84 38 78 40 69Z', '#ff8a2f', 0, 2.2),
        mark('M44.5 69H55.5C56 75 53 79 50 84C47 79 44 75 44.5 69Z', '#ffe06b')
      ),
      still(
        solid('M37 52C27 56 21 66 21 79C27 74 33 72 40 71Z', '#ff5a4a', 2),
        solid('M63 52C73 56 79 66 79 79C73 74 67 72 60 71Z', '#ff5a4a', 2),
        solid('M50 13C62 24 66 38 64.4 54C64 61 63 66 61 71H39C37 66 36 61 35.6 54C34 38 38 24 50 13Z', '#f7f8ff', 3.4),
        mark('M50 13C56.4 19 60.6 25.6 62.8 33H37.2C39.4 25.6 43.6 19 50 13Z', '#ff5a4a'),
        mark('M37 62.6H63L61 71H39Z', '#4d6df0'),
        line('M50 13C62 24 66 38 64.4 54C64 61 63 66 61 71H39C37 66 36 61 35.6 54C34 38 38 24 50 13Z', outline('#c9cdf0'), 2.6),
        solid(oval(50, 46.6, 10.6), '#ffd84d', 0, 2.2),
        solid(oval(50, 46.6, 7.8), '#7fd8ff', 0, 1.8)
      ),
      {
        shapes: [
          mark(oval(47, 46, 1.6, 2.2) + oval(53, 46, 1.6, 2.2), INK),
          line('M47.6 50q2.4 2 4.8 0', INK, 1.4),
        ],
        shut: [line('M45.4 46.4q1.6 1.4 3.2 0M51.4 46.4q1.6 1.4 3.2 0M47.6 50q2.4 2 4.8 0', INK, 1.4)],
      },
      twinkle(17, 28, 5.4, '#ffe27a'),
      twinkle(84, 38, 6.4, '#ffe27a'),
    ],
  }),

  'art-flower': () => ({
    scene: 'meadow',
    parts: [
      still(
        tube('M50 50C49 62 51 74 50 88', '#57b947', 3.4),
        solid('M50 76C40 64 28 64 22 70C28 80 40 82 50 76Z', '#6bcf58', 2),
        solid('M50 82C58 70 70 68 78 73C73 83 61 88 50 82Z', '#57b947', 2)
      ),
      moving({ kind: 'sway', x: 50, y: 38, amp: 0.12, speed: 2.6 }, PETALS),
      face(50, 37, 5.6),
    ],
  }),

  'art-icecream': () => ({
    scene: 'party',
    parts: [
      still(
        solid('M30 48H70L52 86C51 88 49 88 48 86Z', '#f0b062', 3),
        line('M37 50L56 78M48 50L61 68M60 50L41 72M50 50L36 62', '#b8742f', 1.7),
        solid('M50 7.4C54.6 7.4 57.4 10.6 57.4 14.6C57.4 18.8 54.4 21.8 50 21.8C45.6 21.8 42.6 18.8 42.6 14.6C42.6 10.6 45.4 7.4 50 7.4Z', '#ee4a40', 1.8),
        solid(
          'M26 48C25 30 36 20 50 20C64 20 75 30 74 48C74 55 67 55 65 50C63 57 56 57 54 51C52 58 45 58 43 51C41 56 35 56 33 50C31 54 26 53 26 48Z',
          '#ff9cc4',
          3.8
        ),
        line('M33 34l3 -3M66 32l3 3M58 25l3 1M41 26l-3 -1M69 42l2 -3M31 43l-1 -3', '#fff6d2', 2.4),
        soft('M34 38C34 31 38 27 43 25C40 30 39 34 39 40C37 41 34 41 34 38Z', WHITE, 0.7)
      ),
      face(50, 38, 8),
      twinkle(18, 24, 5),
      twinkle(83, 30, 6),
    ],
  }),

  'art-cat': () => ({
    scene: 'party',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 60, amp: 0.035, speed: 5 },
        solid('M27 46C22 36 21 26 23 18C32 20 40 26 46 34Z', '#ff9d3f', 2.4),
        solid('M73 46C78 36 79 26 77 18C68 20 60 26 54 34Z', '#ff9d3f', 2.4),
        mark('M29 38C27 32 27 28 28 25C32 27 36 30 39 34Z', '#ffc0c8'),
        mark('M71 38C73 32 73 28 72 25C68 27 64 30 61 34Z', '#ffc0c8')
      ),
      still(
        solid('M50 31C68 31 77 42 77 56C77 72 66 81 50 81C34 81 23 72 23 56C23 42 32 31 50 31Z', '#ffab4f', 4),
        mark('M46 31.4H54L52.6 41H47.4ZM38 33.4L43 31.8L43.4 39.4ZM62 33.4L57 31.8L56.6 39.4Z', '#e0762a'),
        mark(oval(50, 67, 12.6, 9.4), '#fff1da'),
        line('M12 58L28 61M12 69L28 67M88 58L72 61M88 69L72 67', '#7c4a2a', 1.8),
        mark('M46 61.4H54C54 64 52 66 50 66C48 66 46 64 46 61.4Z', '#f2647e')
      ),
      face(50, 54, 11, 'eyes'),
      still(line('M42.6 68C44 72 49 72 50 66.4C51 72 56 72 57.4 68', INK, 2.2)),
      moving(
        { kind: 'sway', x: 50, y: 82, amp: 0.12, speed: 4 },
        solid('M50 86C42 78 33 78 32 82C31 90 34 95 38 94C43 93 47 90 50 87Z', '#4d8df0', 0, 2.2),
        solid('M50 86C58 78 67 78 68 82C69 90 66 95 62 94C57 93 53 90 50 87Z', '#4d8df0', 0, 2.2),
        solid(oval(50, 86.6, 4), GOLD, 0, 2)
      ),
    ],
  }),

  'art-boat': () => ({
    scene: 'sea',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 78, amp: 0.05, speed: 2.4 },
        line('M48 62V14', '#8a5a30', 4.4),
        solid('M50 16L79 53C70 57 59 57 50 54Z', '#ff6b5c', 3),
        mark('M50 35L64.6 35L73 45.6C66 47 58 47 50 45.4Z', '#fff2dc'),
        solid('M45 25C38 38 31 47 22 53C30 57 38 57 45 54Z', '#ffd84d', 2.4),
        solid('M48 6L62 10L48 15Z', '#4d8df0', 0, 2),
        solid('M16 62H84C82 72 77 80 70 82H30C23 80 18 72 16 62Z', '#3e7fe0', 3.2),
        mark('M16.6 65H83.4L82.4 69.4H17.6Z', '#fff2dc')
      ),
      { ...face(50, 73, 6), move: { kind: 'sway', x: 50, y: 78, amp: 0.05, speed: 2.4 } },
      moving(
        { kind: 'float', dx: 3, dy: 1, speed: 2.4 },
        solid('M6 84C11 77 18 77 22 83C27 77 34 77 38 83C43 77 50 77 54 83C59 77 66 77 70 83C75 77 82 77 86 83C89 79 92 79 95 82V93H6Z', '#5cc4f2', 2),
        line('M16 88q4 -3 8 0M46 89q4 -3 8 0M74 88q4 -3 8 0', WHITE, 2)
      ),
    ],
  }),

  'art-tree': () => ({
    scene: 'snow',
    parts: [
      still(
        solid('M43 70H57V87H43Z', '#a0683a', 2),
        puff('M34 47L19 71H81L66 47Z', '#33a35a', 4, 3.4),
        puff('M50 18L73 46H27Z', '#46bd6c', 4, 3.4),
        mark('M50 18L58.6 28.4C54 32 50 27 47 31C45 33 42 31 41.4 28.4Z', '#f4fbff'),
        mark('M20.6 69L25.4 61.4C30 66 34 60 38 65C42 70 46 62 51 66C55 69 59 61 64 65C68 69 72 63 74.6 61.4L79.4 69C79 71 76 71 75 71H25C22 71 20 71 20.6 69Z', '#f4fbff'),
        mark(oval(36, 42, 2.7) + oval(62.6, 41, 2.7) + oval(32, 57, 2.5) + oval(68, 56.4, 2.5), '#ee4a40')
      ),
      face(50, 53, 7),
      moving({ kind: 'beat', x: 50, y: 14, amp: 0.12, speed: 4 }, puff(starD(50, 13.6, 7.4, 3.6), GOLD, 1.4, 0)),
      moving(
        { kind: 'float', dx: 2, dy: 4, speed: 1.7 },
        [14, 27, 80, 88].map((x, i) => solid(oval(x, 24 + ((i * 17) % 34), 2.2), WHITE, 0, 1.3))
      ),
    ],
  }),

  'art-dino': () => ({
    scene: 'meadow',
    parts: [
      still(
        solid(slab(47, 66, 10, 19, 4), '#3aa55a', 0),
        solid(slab(66, 64, 10, 20, 4), '#3aa55a', 0),
        solid(slab(35, 68, 11.4, 19, 4.4), '#54c873', 1.6),
        solid(slab(58, 68, 11.4, 19, 4.4), '#54c873', 1.6),
        solid(poly(48, 37, 56, 41, 50, 46), '#ff9d3f', 0, 2),
        solid(poly(51, 46, 60, 45, 58, 53), '#ff9d3f', 0, 2),
        solid(poly(61, 48, 70, 48, 67, 56), '#ff9d3f', 0, 2),
        solid(
          'M22.6 30C20 19 30 14.6 38 15.4C47 16.4 50.6 23 50 32C49.4 40 48.6 46 51 50.4C66 47 77 56 82 66C84.6 71 88 73 91.6 74.6C89.4 80 82 80 77 76.6C74 78 70 78.6 66 78.6H40C31 78.6 28 71 29.6 62C31 54 32.6 48 33 41C28 41 23.6 36.6 22.6 30Z',
          '#5fd47d',
          4
        ),
        mark('M34.6 60C37 54 36.4 47 36.4 42C41 48 40.6 60 46 68C50 74 45 77 41 77C34 77 32 68 34.6 60Z', '#d8f7c6'),
        mark(oval(62, 60, 4.2) + oval(73, 66, 3) + oval(60, 69.6, 2.4), '#38a85c')
      ),
      {
        shapes: [
          mark(oval(30.6, 26, 2.9, 3.7) + oval(41, 26, 2.9, 3.7), INK),
          mark(oval(29.8, 24.6, 1.2) + oval(40.2, 24.6, 1.2), WHITE),
          soft(oval(26, 32, 2.7, 1.9) + oval(46, 32, 2.7, 1.9), '#ff5d7c', 0.5),
          line('M31.6 32.6q4 4 8 0', INK, 2),
        ],
        shut: [
          line('M27.4 26.6q3.2 2.6 6.4 0M37.8 26.6q3.2 2.6 6.4 0M31.6 32.6q4 4 8 0', INK, 2),
          soft(oval(26, 32, 2.7, 1.9) + oval(46, 32, 2.7, 1.9), '#ff5d7c', 0.5),
        ],
      },
    ],
  }),

  'art-rainbow': () => {
    const bands = ['#ee4a40', '#ff9a3d', '#ffd23f', '#54c873', '#4db8f5', '#8f7af0'];
    const arch = (r: number) => `M${50 - r} 70A${r} ${r * 1.05} 0 0 1 ${50 + r} 70`;
    const cloud = (x: number): Shape[] => puff(cloudD(x, 73, 0.8), '#f6fbff', 0, 2.4);
    return {
      scene: 'sky',
      parts: [
        still(
          line(arch(39.4) + arch(11.4), outline('#8f7af0'), 2.6),
          bands.map((c, i) => line(arch(36 - i * 4.24), c, 4.6))
        ),
        moving({ kind: 'float', dx: 1.4, dy: 0.6, speed: 2 }, cloud(24)),
        moving({ kind: 'float', dx: -1.4, dy: 0.6, speed: 2 }, cloud(76)),
        { ...face(24, 74, 5), move: { kind: 'float', dx: 1.4, dy: 0.6, speed: 2 } },
        { ...face(76, 74, 5), move: { kind: 'float', dx: -1.4, dy: 0.6, speed: 2 } },
        twinkle(50, 62, 6.4),
      ],
    };
  },

  'art-crown': () => ({
    scene: 'party',
    parts: [
      still(
        solid('M24 58C26 44 40 40 50 40C60 40 74 44 76 58V72H24Z', '#d8425e', 0, 2),
        solid('M18 74V36L35.6 54L50 26L64.4 54L82 36V74C72 78.6 28 78.6 18 74Z', '#ffcb2e', 3.8),
        mark('M18 65C28 69.6 72 69.6 82 65V74C72 78.6 28 78.6 18 74Z', '#f5a623'),
        line('M18 74V36L35.6 54L50 26L64.4 54L82 36V74C72 78.6 28 78.6 18 74Z', outline('#ffcb2e'), 2.6),
        solid(oval(18, 32, 5), '#4db8f5', 1.2, 2.2),
        solid(oval(50, 21, 5.6), '#ff5f7e', 1.2, 2.2),
        solid(oval(82, 32, 5), '#54c873', 1.2, 2.2),
        solid(oval(30, 71.6, 3), '#ff5f7e', 0, 1.6),
        solid(poly(50, 69, 54, 73, 50, 77, 46, 73), '#4db8f5', 0, 1.6),
        solid(oval(70, 71.6, 3), '#ff5f7e', 0, 1.6)
      ),
      face(50, 57, 7),
      twinkle(32, 24, 5.4, '#fff3b8'),
      twinkle(69, 22, 4.4, '#fff3b8'),
      twinkle(90, 54, 5, '#fff3b8'),
    ],
  }),

  'art-cupcake': () => ({
    scene: 'party',
    parts: [
      still(
        solid('M26 52H74L67 80C66.4 82.4 65 83 63 83H37C35 83 33.6 82.4 33 80Z', '#4db8f5', 3),
        line('M36 56L40 81M45.4 56L47 82M54.6 56L53 82M64 56L60 81', '#2a86c4', 2),
        solid(
          'M24 55C17 52 19 42 27 42C24 33 32 28 38 30C39 21 61 21 62 30C68 28 76 33 73 42C81 42 83 52 76 55C70 59 64 54 60 56C54 60 46 60 40 56C36 54 30 59 24 55Z',
          '#ffa3c7',
          3.8
        ),
        line('M29 42C38 47 62 47 71 42M38 31C44 35 56 35 62 31', '#e46f9f', 2),
        line('M31 50l3 -2M44 50l3 1M56 50l3 -2M67 49l3 1M36 38l2 2M51 40l3 -1M63 37l2 2', '#fff6d2', 2.4),
        solid(oval(50, 20, 6.6), '#ee4a40', 2, 2.4),
        line('M51 14C51 10 54 7 58 6', '#4d7f36', 2.2),
        soft(oval(47.6, 17.6, 1.9, 1.3), WHITE, 0.9)
      ),
      face(50, 67, 7),
      twinkle(16, 26, 5),
      twinkle(85, 28, 6),
    ],
  }),

  'art-ladybug': () => ({
    scene: 'meadow',
    parts: [
      still(
        line('M26 50L16 45M25 60L14 61M29 71L20 78M74 50L84 45M75 60L86 61M71 71L80 78', INK, 3.4),
        line('M43 22C41 14 37 12 33 13M57 22C59 14 63 12 67 13', INK, 2.4),
        mark(oval(32, 13.4, 2.6) + oval(68, 13.4, 2.6), INK),
        solid('M50 19C61 19 66 26 66 35H34C34 26 39 19 50 19Z', '#58508a', 2),
        solid('M50 30C66 30 75 41 75 56C75 72 64 82 50 82C36 82 25 72 25 56C25 41 34 30 50 30Z', '#ee4a40', 4),
        line('M50 40V82', '#7b2140', 2.4),
        mark(oval(37, 50, 5) + oval(63, 50, 5) + oval(34, 65, 4.2) + oval(66, 65, 4.2) + oval(43, 73, 3) + oval(57, 73, 3), '#4b2145'),
        soft('M32 44C35 38 40 35 45 34C41 38 38 42 36 46Z', WHITE, 0.6)
      ),
      {
        shapes: [
          solid(oval(43, 27, 5), WHITE, 0, 1.6),
          solid(oval(57, 27, 5), WHITE, 0, 1.6),
          mark(oval(43.6, 27.6, 2.4, 2.9) + oval(56.4, 27.6, 2.4, 2.9), INK),
          mark(oval(42.8, 26.2, 1) + oval(55.6, 26.2, 1), WHITE),
        ],
        shut: [line('M38.6 27q4.4 3.4 8.8 0M52.6 27q4.4 3.4 8.8 0', WHITE, 2)],
      },
    ],
  }),

  'art-apple': () => ({
    scene: 'table',
    parts: [
      moving({ kind: 'sway', x: 53, y: 28, amp: 0.14, speed: 3 }, APPLE_LEAF),
      still(APPLE_BODY),
      face(50, 57, 9.5),
    ],
  }),

  'art-bee': () => ({
    scene: 'meadow',
    parts: [
      moving({ kind: 'flap', x: 52, y: 41, amp: 0.2, speed: 22, axis: 'y' }, BEE_WINGS),
      still(BEE_BODY),
      face(68, 54, 5.6),
    ],
  }),

  'art-raindrop': () => ({
    scene: 'sky',
    parts: [
      still(
        solid('M50 13C62 34 76 47 76 62C76 77 64 87 50 87C36 87 24 77 24 62C24 47 38 34 50 13Z', '#4db8f5', 4.4),
        soft('M33 62C33 53 38 46 43 40C40 48 39 54 40 62C39 66 34 66 33 62Z', WHITE, 0.7)
      ),
      face(51, 62, 8.6),
      moving(
        { kind: 'rise', dy: 12, speed: 0.9 },
        solid('M18 24C21 29 23 31 23 34A5 5 0 0 1 13 34C13 31 15 29 18 24Z', '#8fd6fb', 0, 1.8),
        solid('M83 36C85.6 40 87 42 87 44A4 4 0 0 1 79 44C79 42 80.4 40 83 36Z', '#8fd6fb', 0, 1.8)
      ),
    ],
  }),

  'art-carrot': () => ({
    scene: 'meadow',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 32, amp: 0.1, speed: 3.2 },
        solid('M47 33C36 27 30 16 33 9C42 12 48 20 50 31Z', '#46bd6c', 1.8),
        solid('M53 33C64 27 70 16 67 9C58 12 52 20 50 31Z', '#46bd6c', 1.8),
        solid('M50 33C43 22 44 11 50 4C56 11 57 22 50 33Z', '#6bd985', 1.8)
      ),
      still(
        solid('M30 36C36 27 64 27 70 36C75 45 62 72 53 88C51.4 91 48.6 91 47 88C38 72 25 45 30 36Z', '#ff9136', 4),
        line('M31 45q5 3 9 1M66 60q-5 3 -9 1M40 68q4 2 7 .6M57 75q-3 1.6 -6 .6', '#d2641a', 2.2)
      ),
      face(50, 47, 7.6),
    ],
  }),

  'art-train': () => ({
    scene: 'road',
    parts: [
      moving(
        { kind: 'rise', dy: -12, speed: 0.7 },
        solid(oval(70, 13, 5.4), '#f4f6ff', 0, 1.8),
        solid(oval(62, 5, 4), '#f4f6ff', 0, 1.8)
      ),
      still(
        solid(slab(13, 22, 36, 8, 3), '#ffd23f', 1.4),
        solid(slab(17, 28, 28, 42, 3), '#4d7df0', 3),
        solid(slab(23, 35, 16, 14, 3), '#d6f3ff', 0, 2),
        solid('M64 42V31C61 30 60 28 60 25H80C80 28 79 30 76 31V42Z', '#ffd23f', 1.6),
        solid('M43 42H76C84 42 88 48 88 56C88 65 84 70 76 70H43Z', '#ff5a4a', 3.4),
        solid('M82 70H91L95 80H80Z', '#ffd23f', 0, 2.2),
        mark('M43 64H86C85 67 83 69.4 79 70H43Z', '#c93a36')
      ),
      face(66, 53, 6.2),
      wheel(30, 74, 10.6, '#ffd23f'),
      wheel(54, 76, 8.4, '#ffd23f'),
      wheel(73, 76, 8.4, '#ffd23f'),
    ],
  }),

  'art-snail': () => ({
    scene: 'meadow',
    parts: [
      still(
        tube('M24 50C22 42 21 36 18 32M32 50C33 42 35 37 38 33', '#9be08a', 2.4),
        solid('M16 62C15 52 22 46 30 48C38 50 39 58 42 64C54 70 74 68 90 76C93 78 92 82 88 82H28C20 82 17 74 16 62Z', '#9be08a', 3)
      ),
      moving(
        { kind: 'sway', x: 60, y: 72, amp: 0.05, speed: 3 },
        solid(oval(61, 49, 25), '#ff8a5c', 4),
        line('M61 50C61 45 68 46 68 52C68 60 55 61 52 53C49 42 60 35 69 39C80 44 79 59 71 66', '#c4452e', 4.4),
        line('M61 50C61 45 68 46 68 52C68 60 55 61 52 53C49 42 60 35 69 39C80 44 79 59 71 66', '#ffd7a8', 1.8)
      ),
      {
        shapes: [
          solid(oval(17.6, 30, 5), WHITE, 0, 1.8),
          solid(oval(38.6, 31, 5), WHITE, 0, 1.8),
          mark(oval(17, 30.6, 2.3, 2.8) + oval(38, 31.6, 2.3, 2.8), INK),
          mark(oval(16.4, 29.4, 0.9) + oval(37.4, 30.4, 0.9), WHITE),
          line('M22 62q5 5 10 0', INK, 2.2),
          soft(oval(19.6, 60, 2.6, 1.9) + oval(35, 60, 2.6, 1.9), '#ff5d7c', 0.5),
        ],
        shut: [
          line('M13.4 30.4q4.2 3 8.4 0M34.4 31.4q4.2 3 8.4 0M22 62q5 5 10 0', INK, 2.2),
          soft(oval(19.6, 60, 2.6, 1.9) + oval(35, 60, 2.6, 1.9), '#ff5d7c', 0.5),
        ],
      },
    ],
  }),

  'art-whale': () => ({
    scene: 'sea',
    parts: [
      moving(
        { kind: 'flap', x: 44, y: 33, amp: 0.16, speed: 4, axis: 'y' },
        line('M44 33C44 22 38 17 30 19M44 33C44 22 50 15 58 18', '#2f86c4', 6.4),
        line('M44 33C44 22 38 17 30 19M44 33C44 22 50 15 58 18', '#a8e4ff', 3)
      ),
      moving({ kind: 'sway', x: 76, y: 55, amp: 0.12, speed: 3.4 }, solid('M72 56C78 52 81 46 80 38C74 38 70 33 71 27C78 26 84 30 86 35C90 30 95 28 98 30C99 37 95 42 90 43C90 56 84 66 76 70Z', '#3e97e0', 2.4)),
      still(
        solid('M12 57C12 40 27 32 44 32C64 32 76 42 82 56C80 72 66 83 46 83C25 83 12 73 12 57Z', '#4aa8ee', 4.4),
        mark('M13.4 63C22 70 36 72 50 71C62 70 70 66 77 68C70 78 60 83 46 83C28 83 16 75 13.4 63Z', '#dff3ff'),
        line('M26 73.4q2 5 6 7M38 74q1 5 4 8M50 73.6q0 5 2 8M61 72q-1 4 1 7', '#8fc4e8', 1.8),
        solid('M54 66C60 66 66 72 66 79C59 80 52 75 50 68Z', '#3e97e0', 1.6, 2.2)
      ),
      face(31, 55, 8, 'smile'),
    ],
  }),

  'art-elephant': () => ({
    scene: 'party',
    parts: [
      moving(
        { kind: 'flap', x: 50, y: 46, amp: 0.05, speed: 4 },
        solid('M33 30C18 16 3 26 5 46C7 64 20 72 34 62Z', '#8fa8d6', 3),
        mark('M29 34C19 26 10 32 11 46C12 57 20 62 29 57Z', '#ffb7c6'),
        mirrored([
          solid('M33 30C18 16 3 26 5 46C7 64 20 72 34 62Z', '#8fa8d6', 0),
          mark('M29 34C19 26 10 32 11 46C12 57 20 62 29 57Z', '#ffb7c6'),
        ])
      ),
      still(solid('M50 20C66 20 76 31 75 46C74 62 64 70 50 70C36 70 26 62 25 46C24 31 34 20 50 20Z', '#a9bfe8', 4)),
      moving(
        { kind: 'sway', x: 50, y: 58, amp: 0.12, speed: 2.6 },
        solid('M41 54C41 70 42 90 58 92C68 92 72 84 69 79C66 76 62 79 62 82C58 83 57 78 57 72C57 66 58 60 59 54C54 50 46 50 41 54Z', '#a9bfe8', 2.6),
        line('M44 66h9M44.6 73h9M46.6 80h9', '#7d95c6', 1.9)
      ),
      face(50, 43, 11, 'eyes'),
      still(line('M36 58q3 3 6 1M64 58q-3 3 -5 1', INK, 2)),
      moving({ kind: 'sway', x: 50, y: 22, amp: 0.05, speed: 3 }, solid(poly(40, 21, 50, 2, 60, 21), '#ff6b8f', 2, 2.2), mark(oval(48, 15, 2) + oval(53, 11, 1.6) + oval(54, 18, 1.7), '#ffe06b'), solid(oval(50, 3, 3.4), '#ffe06b', 0, 1.8)),
    ],
  }),

  'art-giraffe': () => ({
    scene: 'meadow',
    parts: [
      still(
        solid('M41 52H60C61 66 63 80 67 96H36C40 80 41 66 41 52Z', '#ffcb4a', 3),
        mark('M44 64h6v6h-7ZM54 72h7l1 7h-8ZM43 80h7l-1 7h-7ZM55 58h5v6h-5ZM55 86h8l2 7h-10Z', '#c97a2e')
      ),
      moving(
        { kind: 'sway', x: 50, y: 58, amp: 0.05, speed: 2.2 },
        tube('M42 22L39 9M58 22L61 9', '#ffcb4a', 2.6),
        solid(oval(39, 8, 4) + oval(61, 8, 4), '#a45c28', 0, 2),
        solid('M34 30C24 22 15 24 12 31C18 39 28 40 35 37Z', '#ffcb4a', 1.8),
        solid('M66 30C76 22 85 24 88 31C82 39 72 40 65 37Z', '#ffcb4a', 1.8),
        solid('M50 18C62 18 68 26 67 38C66 48 64 60 50 60C36 60 34 48 33 38C32 26 38 18 50 18Z', '#ffd663', 3.6),
        mark('M37 24l6 -3l1 6l-6 3ZM63 24l-6 -3l-1 6l6 3Z', '#c97a2e'),
        solid(oval(50, 51.6, 14.6, 10.4), '#fff0cf', 2, 2.2),
        mark(oval(45, 47.4, 1.5, 2) + oval(55, 47.4, 1.5, 2), '#8a5a30'),
        line('M44 54q6 5 12 0', INK, 2.2)
      ),
      { ...face(50, 35, 9.4, 'eyes'), move: { kind: 'sway', x: 50, y: 58, amp: 0.05, speed: 2.2 } },
    ],
  }),

  'art-jellyfish': () => ({
    scene: 'sea',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 50, amp: 0.11, speed: 2.6 },
        tube('M32 54C26 64 38 70 32 82M44 56C40 66 50 74 44 88M56 56C60 66 50 74 56 88M68 54C74 64 62 70 68 82', '#c69bff', 3)
      ),
      moving(
        { kind: 'flap', x: 50, y: 50, amp: 0.05, speed: 3.6 },
        solid(
          'M21 52C20 29 34 16 50 16C66 16 80 29 79 52C79 59 72 59 70 54C67 60 60 60 58 55C55 61 45 61 42 55C40 60 33 60 30 54C28 59 21 59 21 52Z',
          '#ec8cf2',
          4.2
        ),
        mark(oval(36, 27, 3.4) + oval(63, 25.6, 2.8) + oval(50, 22.6, 2.2) + oval(70, 35, 2.4), '#ffd6fb'),
        soft('M28 44C28 35 32 29 38 25C35 31 33 37 33 45Z', WHITE, 0.6)
      ),
      face(50, 40, 8.6),
      moving({ kind: 'rise', dy: -14, speed: 0.5 }, bubble(12, 40, 3.4), bubble(88, 30, 4), bubble(84, 60, 2.4)),
    ],
  }),

  'art-kite': () => ({
    scene: 'sky',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 70, amp: 0.2, speed: 3 },
        line('M50 70C58 78 42 84 52 95', '#8a5a30', 2.4),
        solid('M54 78L64 74L63 83ZM54 78L45 73L46 83Z', '#ffd84d', 0, 1.8),
        solid('M48 87L58 84L56 93ZM48 87L38 83L40 92Z', '#ff7fb4', 0, 1.8)
      ),
      still(
        solid(poly(50, 12, 80, 40, 50, 72, 20, 40), '#25b8a6', 0, 3),
        mark(poly(50, 12, 50, 40, 20, 40), '#ffd84d'),
        mark(poly(50, 40, 80, 40, 50, 72), '#ff8a5c'),
        mark(poly(50, 40, 20, 40, 50, 72), '#33cdb9'),
        line('M50 12V72M20 40H80', '#8a5a30', 2.2),
        line(poly(50, 12, 80, 40, 50, 72, 20, 40), outline('#25b8a6'), 2.8),
        soft('M46 20L30 35L33 37L46 26Z', WHITE, 0.7)
      ),
      face(50, 38, 8.4),
      moving({ kind: 'float', dx: 3, dy: 0, speed: 1.2 }, puff(cloudD(14, 72, 0.4), '#f6fbff', 0, 1.6), puff(cloudD(88, 20, 0.36), '#f6fbff', 0, 1.6)),
    ],
  }),

  'art-lion': () => {
    let mane = '';
    for (let i = 0; i < 12; i++) mane += oval(50 + Math.cos((i * Math.PI) / 6) * 27, 50 + Math.sin((i * Math.PI) / 6) * 27, 10.6);
    return {
      scene: 'meadow',
      parts: [
        moving({ kind: 'sway', x: 50, y: 50, amp: 0.06, speed: 2.6 }, puff(mane + oval(50, 50, 28), '#e0702a', 0, 3.2)),
        still(
          solid(oval(30, 29, 7), '#ffbf52', 0, 2.4),
          solid(oval(70, 29, 7), '#ffbf52', 0, 2.4),
          mark(oval(30, 30, 3.4) + oval(70, 30, 3.4), '#e58a4a'),
          solid('M50 25C66 25 75 36 74 50C73 66 63 75 50 75C37 75 27 66 26 50C25 36 34 25 50 25Z', '#ffcb5e', 3.8),
          solid(oval(50, 62, 13.6, 9.6), '#fff3da', 0, 2),
          mark('M44.6 54H55.4C55 58 52.6 60 50 60C47.4 60 45 58 44.6 54Z', '#7b3a2a'),
          line('M50 60V63M44 64.4C46 67.6 49 67 50 63C51 67 54 67.6 56 64.4', INK, 2.2)
        ),
        face(50, 47, 10, 'eyes'),
      ],
    };
  },

  'art-bird': () => ({
    scene: 'meadow',
    parts: [
      moving(
        { kind: 'float', dx: 0, dy: 1.6, speed: 4.4 },
        solid('M80 52C88 46 96 47 98 51C94 58 86 60 80 60Z', '#3a8fdc', 1.6),
        solid('M46 19C44 12 48 8 52 9C51 12 53 14 56 13C56 17 53 21 50 21Z', '#3a8fdc', 0, 2.2),
        solid('M50 17C68 17 82 32 82 52C82 68 68 78 50 78C32 78 18 68 18 52C18 32 32 17 50 17Z', '#5cb6f5', 4),
        mark('M50 42C64 42 70 54 68 66C62 74 38 74 32 66C30 54 36 42 50 42Z', '#fff4dc'),
        solid('M43 45H57C56 51 53 54 50 54C47 54 44 51 43 45Z', '#ffab2e', 0, 2),
        solid('M74 44C84 48 86 60 80 68C72 66 68 56 70 47Z', '#3a8fdc', 1.8, 2.4)
      ),
      { ...face(50, 38, 11, 'eyes'), move: { kind: 'float', dx: 0, dy: 1.6, speed: 4.4 } },
      still(
        solid('M18 66C15 56 22 52 27 52C33 52 38 58 36 67Z', '#fff4dc', 2, 2.4),
        mark(oval(24, 60, 1.7) + oval(30, 57.6, 1.4) + oval(30, 63, 1.5), '#e3a45c'),
        solid('M8 66C20 62 34 70 50 66C66 70 80 62 92 66C92 82 74 92 50 92C26 92 8 82 8 66Z', '#b8803f', 3.4),
        line('M14 74C30 80 44 74 60 80C70 83 80 78 87 75M22 84C36 78 50 88 66 83M30 70C40 74 56 70 70 72', '#7d5021', 2.3),
        line('M8 68L2 62M92 68L98 63M88 80L95 82M13 80L6 83', '#8f5f2a', 2.6)
      ),
    ],
  }),

  'art-octopus': () => ({
    scene: 'sea',
    parts: [
      moving(
        { kind: 'sway', x: 42, y: 56, amp: 0.09, speed: 2.8 },
        tube('M36 56C28 66 20 66 15 60M38 62C32 74 26 80 17 78M45 64C44 76 40 84 32 90', '#ff7fb4', 7.4),
        mark(oval(24, 65, 1.6) + oval(26, 78, 1.6) + oval(38, 83, 1.6), '#ffd1e6')
      ),
      moving(
        { kind: 'sway', x: 58, y: 56, amp: -0.09, speed: 2.8 },
        tube('M64 56C72 66 80 66 85 60M62 62C68 74 74 80 83 78M55 64C56 76 60 84 68 90', '#ff7fb4', 7.4),
        mark(oval(76, 65, 1.6) + oval(74, 78, 1.6) + oval(62, 83, 1.6), '#ffd1e6')
      ),
      still(
        solid('M50 12C68 12 77 25 76 41C75 52 70 58 68 66C62 72 38 72 32 66C30 58 25 52 24 41C23 25 32 12 50 12Z', '#ff8fbe', 4.4),
        mark(oval(38, 22, 3) + oval(61, 20, 2.4) + oval(66, 28, 2), '#ffd1e6'),
        soft('M30 40C30 32 33 26 37 22C35 28 35 34 35 41Z', WHITE, 0.6)
      ),
      face(50, 43, 9.6),
    ],
  }),

  'art-penguin': () => ({
    scene: 'snow',
    parts: [
      moving({ kind: 'sway', x: 28, y: 46, amp: 0.2, speed: 5 }, solid('M30 42C20 48 13 58 14 68C22 68 29 62 32 54Z', '#3f4d7a', 2)),
      moving({ kind: 'sway', x: 72, y: 46, amp: -0.2, speed: 5 }, solid('M70 42C80 48 87 58 86 68C78 68 71 62 68 54Z', '#3f4d7a', 2)),
      still(
        solid('M30 86C30 80 38 80 44 84V90H26C25 88 27 86 30 86ZM70 86C70 80 62 80 56 84V90H74C75 88 73 86 70 86Z', '#ffab2e', 0, 2.2),
        solid('M50 10C66 10 74 22 74 38C74 46 78 54 78 64C78 78 66 87 50 87C34 87 22 78 22 64C22 54 26 46 26 38C26 22 34 10 50 10Z', '#4a5a8c', 4),
        mark('M50 30C45 22 33 23 33 35C33 43 31 52 31 62C31 75 39 82 50 82C61 82 69 75 69 62C69 52 67 43 67 35C67 23 55 22 50 30Z', '#fbfcff'),
        solid('M43 41.6C46 39 54 39 57 41.6C56 46 53 49 50 49C47 49 44 46 43 41.6Z', '#ffab2e', 0, 2),
        solid('M27 52C40 58 60 58 73 52C75 55 75 58 74 60C60 66 40 66 26 60C25 58 25 55 27 52Z', '#ee4a40', 0, 2.2),
        solid('M58 60H68L69 76H58Z', '#ee4a40', 0, 2.2),
        line('M59 72H68M59 66H67', '#ffd84d', 2)
      ),
      face(50, 35, 8.6, 'eyes'),
    ],
  }),

  'art-umbrella': () => ({
    scene: 'sky',
    parts: [
      moving(
        { kind: 'rise', dy: 16, speed: 0.8 },
        [
          [14, 60],
          [28, 68],
          [74, 66],
          [88, 58],
        ].map(([x, y]) => solid(`M${x} ${y}C${x + 3} ${y + 5} ${x + 4} ${y + 7} ${x + 4} ${y + 9}A4 4 0 0 1 ${x - 4} ${y + 9}C${x - 4} ${y + 7} ${x - 3} ${y + 5} ${x} ${y}Z`, '#6cc8f7', 0, 1.8))
      ),
      still(
        tube('M50 16V82C50 92 36 92 36 83', '#c98a4a', 3.4),
        line('M50 18V9', outline('#c98a4a'), 5),
        solid('M14 54C15 31 30 16 50 16C70 16 85 31 86 54C80 47 72 47 68 54C62 47 55 47 50 54C45 47 38 47 32 54C28 47 20 47 14 54Z', '#ff6b8f', 4),
        mark('M50 16C38 24 32 38 32 54C38 47 45 47 50 54C55 47 62 47 68 54C68 38 62 24 50 16Z', '#ffd84d'),
        line('M50 16C38 24 32 38 32 54M50 16C62 24 68 38 68 54', '#b5476a', 2),
        line('M14 54C15 31 30 16 50 16C70 16 85 31 86 54C80 47 72 47 68 54C62 47 55 47 50 54C45 47 38 47 32 54C28 47 20 47 14 54Z', outline('#ff6b8f'), 2.6)
      ),
      face(50, 36, 7),
    ],
  }),

  'art-xylophone': () => {
    const bars = ['#ee4a40', '#ff9a3d', '#ffd23f', '#54c873', '#4db8f5', '#8f7af0'];
    return {
      scene: 'party',
      parts: [
        still(
          solid('M9 36L91 44V52L9 46Z', '#b8803f', 0, 2.4),
          solid('M9 66L91 58V66L9 76Z', '#b8803f', 0, 2.4),
          bars.flatMap((c, i) => {
            const h = 62 - i * 6;
            const x = 12.6 + i * 12.8;
            return [
              solid(slab(x, 54 - h / 2, 10.8, h, 3.4), c, 2.2),
              mark(oval(x + 5.4, 54 - h / 2 + 6, 1.7) + oval(x + 5.4, 54 + h / 2 - 6, 1.7), WHITE),
            ];
          })
        ),
        moving(
          { kind: 'sway', x: 92, y: 14, amp: 0.2, speed: 7 },
          tube('M94 12L62 38', '#e0b070', 2.6),
          solid(oval(60, 39.6, 6), '#ff5f7e', 2, 2.4)
        ),
        moving(
          { kind: 'sway', x: 96, y: 92, amp: -0.2, speed: 7 },
          tube('M94 92L48 72', '#e0b070', 2.6),
          solid(oval(45, 70.6, 6), '#ff5f7e', 2, 2.4)
        ),
      ],
    };
  },

  'art-zebra': () => ({
    scene: 'meadow',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 50, amp: 0.045, speed: 3.4 },
        solid('M32 30C22 26 17 16 20 7C30 8 38 16 40 26Z', '#f6f7ff', 1.8),
        solid('M68 30C78 26 83 16 80 7C70 8 62 16 60 26Z', '#f6f7ff', 1.8),
        mark('M30 24C26 20 24 16 24.4 12C30 14 34 18 36 24Z', '#ffc0cf'),
        mark('M70 24C74 20 76 16 75.6 12C70 14 66 18 64 24Z', '#ffc0cf')
      ),
      still(
        solid('M50 18C65 18 73 28 71 42C70 52 66 60 66 70C66 84 60 90 50 90C40 90 34 84 34 70C34 60 30 52 29 42C27 28 35 18 50 18Z', '#fbfbff', 4),
        solid('M42 24C40 13 46 6 50 4C54 6 60 13 58 24C56 31 44 31 42 24Z', '#3f3a63', 1.6),
        mark('M29.2 35L41 39L29.4 42ZM30.4 47L41 48.6L33 54ZM70.8 35L59 39L70.6 42ZM69.6 47L59 48.6L67 54ZM46 34L50 45L54 34C52 32.6 48 32.6 46 34Z', '#3f3a63'),
        solid('M50 64C62 64 67 70 66 78C65 86 59 90 50 90C41 90 35 86 34 78C33 70 38 64 50 64Z', '#8d88b0', 2.4, 2.2),
        mark(oval(44, 73, 2, 2.6) + oval(56, 73, 2, 2.6), '#3f3a63'),
        line('M43 81q7 5 14 0', INK, 2.2)
      ),
      face(50, 53, 11, 'eyes'),
    ],
  }),

  'art-hat': () => ({
    scene: 'party',
    parts: [
      moving(
        { kind: 'sway', x: 80, y: 74, amp: 0.12, speed: 4 },
        tube('M93 58L68 90', '#4b3a63', 3.6),
        line('M93 58L89 63', WHITE, 3.6)
      ),
      moving({ kind: 'sway', x: 48, y: 76, amp: 0.05, speed: 3 },
        solid('M10 74C10 66 28 64 48 64C68 64 86 66 86 74C86 82 68 85 48 85C28 85 10 82 10 74Z', '#6f4bd0', 2.4),
        solid('M26 74C28 56 26 36 24 24C34 17 62 17 72 24C70 36 68 56 70 74C60 80 36 80 26 74Z', '#8a63ea', 4),
        solid(oval(48, 23.6, 24, 7), '#4a2f9c', 0, 2.6),
        mark('M26.4 62C40 67 56 67 69.6 62L70 74C60 80 36 80 26 74Z', '#ffd23f')
      ),
      { ...face(48, 44, 9), move: { kind: 'sway', x: 48, y: 76, amp: 0.05, speed: 3 } },
      twinkle(30, 9, 6),
      twinkle(50, 6, 7.4),
      twinkle(69, 10, 5.4),
      twinkle(91, 46, 6, '#ffe27a'),
    ],
  }),

  /* ---- start and goal pictures on the line sheets ---- */

  wave: () => ({
    scene: 'sea',
    parts: [
      still(
        solid('M8 84C8 48 28 20 58 20C80 20 92 36 88 50C82 40 70 40 66 50C62 62 74 70 92 68V84Z', '#4aa8ee', 4),
        solid('M58 20C72 14 90 22 90 40C90 46 88 50 86 52C84 42 78 34 66 34C56 34 48 30 58 20Z', '#f4fbff', 0, 2.4),
        line('M22 78C22 60 30 46 42 38M36 80C36 68 42 56 50 50', '#cdeaff', 3)
      ),
      face(34, 64, 6),
    ],
  }),
  planet: () => ({
    scene: 'night',
    parts: [
      still(
        solid(oval(50, 50, 27), '#ffb45c', 4),
        mark('M26 40C38 46 60 46 74 40C76 44 77 47 77 50C60 56 38 56 23 50C23 47 24 43 26 40Z', '#ff8f4a'),
        tube('M22 58C4 68 4 78 20 74C40 70 74 54 90 40C100 30 94 24 78 32', '#a884f5', 4)
      ),
      face(49, 42, 7),
    ],
  }),
  map: () => ({
    scene: 'table',
    parts: [
      still(
        solid('M12 26L36 18L64 28L88 20V74L64 82L36 72L12 80Z', '#ffe2a6', 3),
        line('M36 18V72M64 28V82', '#c99a4c', 2),
        mark('M12 60C22 54 28 62 36 58V72L12 80Z', '#8fdcff'),
        line('M22 36C32 34 32 48 44 46C54 44 52 58 62 56', '#c4452e', 3.2),
        line('M68 46L80 60M80 46L68 60', '#ee4a40', 5)
      ),
    ],
  }),
  island: () => ({
    scene: 'sea',
    parts: [
      still(
        solid('M12 78C20 62 34 56 50 56C66 56 80 62 88 78Z', '#ffdf96', 3),
        tube('M52 60C50 46 52 36 58 28', '#b8803f', 4.6)
      ),
      moving(
        { kind: 'sway', x: 58, y: 28, amp: 0.06, speed: 2.4 },
        solid('M58 28C46 16 32 18 26 28C38 26 48 28 58 30ZM58 28C70 14 84 18 90 30C78 26 68 28 58 30ZM58 28C44 28 36 36 36 48C44 38 52 34 58 30ZM58 28C74 30 80 40 78 50C72 40 66 34 58 30Z', '#46bd6c', 0, 2.4),
        solid(oval(55, 33, 3.6) + oval(62, 34, 3.6), '#8a5a30', 0, 1.6)
      ),
      still(solid('M4 80C14 74 22 74 30 80C38 74 46 74 54 80C62 74 70 74 78 80C84 75 90 75 96 78V92H4Z', '#4db8f5', 2)),
    ],
  }),
  bunny: () => ({
    scene: 'meadow',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 40, amp: 0.05, speed: 4 },
        solid('M38 40C28 24 28 6 36 4C46 4 48 24 47 38Z', '#f1e9f7', 2.4),
        solid('M62 40C72 24 72 6 64 4C54 4 52 24 53 38Z', '#f1e9f7', 2.4),
        mark('M39 32C34 22 34 13 37 11C42 14 44 24 43.6 32ZM61 32C66 22 66 13 63 11C58 14 56 24 56.4 32Z', '#ffb3c6')
      ),
      still(
        solid('M50 32C70 32 80 46 79 62C78 78 66 88 50 88C34 88 22 78 21 62C20 46 30 32 50 32Z', '#f8f3fc', 4),
        mark('M45.6 62H54.4C54 65.6 52 67.4 50 67.4C48 67.4 46 65.6 45.6 62Z', '#ff7f9c'),
        line('M50 67.4V70.6M42.6 71C45 75 49 74 50 70.6C51 74 55 75 57.4 71', INK, 2.2),
        solid('M46.4 74.6H53.6V81H46.4Z', WHITE, 0, 1.6)
      ),
      face(50, 57, 12, 'eyes'),
    ],
  }),
  coral: () => ({
    scene: 'sea',
    parts: [
      moving(
        { kind: 'sway', x: 50, y: 88, amp: 0.05, speed: 2 },
        tube('M50 88V30M50 66C38 62 32 52 32 40M50 58C64 54 70 44 70 30M32 54C24 50 20 44 20 36M70 46C80 42 84 36 84 28M50 42C44 38 42 30 42 22', '#ff7a6b', 8.8),
        mark(oval(42, 22, 2) + oval(70, 31, 2) + oval(32, 41, 2) + oval(50, 54, 2) + oval(50, 72, 2), '#ffd0c4')
      ),
      still(solid('M20 92C24 82 76 82 80 92Z', '#ffdf96', 0, 2.4)),
    ],
  }),
  honey: () => ({
    scene: 'table',
    parts: [
      still(
        solid('M24 34H76C84 46 86 70 76 84C74 88 70 88 66 88H34C30 88 26 88 24 84C14 70 16 46 24 34Z', '#ffb42e', 4),
        solid(slab(22, 24, 56, 11, 4), '#ffe9b8', 1.6),
        solid('M50 30C60 30 60 38 60 44A5 5 0 0 1 50 45A5 5 0 0 1 40 44C38 38 40 30 50 30Z', '#ffd84d', 0, 2.2),
        solid(slab(41, 12, 18, 12, 4), '#c98a4a', 1.6)
      ),
      face(50, 62, 9.5),
    ],
  }),
  mountain: () => ({
    scene: 'snow',
    parts: [
      still(
        solid('M54 84L76 40L98 84Z', '#8f9ad0', 3),
        solid('M4 84L42 16L80 84Z', '#7a86c8', 4),
        mark('M42 16L58.8 46C54 52 50 42 45 48C40 54 34 44 26 46Z', '#ffffff'),
        mark('M76 40L85 58C81 61 78 55 75 58C72 61 70 56 67 58Z', '#ffffff'),
        line('M4 84L42 16L80 84Z', outline('#7a86c8'), 2.6)
      ),
      face(42, 64, 8),
    ],
  }),
  plane: () => ({
    scene: 'sky',
    parts: [
      still(
        solid('M18 46L8 26H20L34 42Z', '#ff6b5c', 1.6),
        solid('M10 52C14 42 30 40 50 40H74C86 40 94 46 94 54C94 62 84 66 72 66H40C24 66 12 62 10 52Z', '#f7f8ff', 3.6),
        mark('M12 56C30 60 70 60 93.6 56C92 62 84 66 72 66H40C26 66 15 63 12 56Z', '#4d8df0'),
        solid('M44 56H64L50 82H36Z', '#ff6b5c', 2),
        solid('M78 40C88 41 93 47 94 52H80Z', '#8fdcff', 0, 2)
      ),
      face(64, 49, 5.4),
    ],
  }),
  castle: () => ({
    scene: 'meadow',
    parts: [
      moving({ kind: 'sway', x: 50, y: 22, amp: 0.12, speed: 4 }, line('M50 26V6', '#8a5a30', 3), solid('M50 6L68 11L50 17Z', '#ff6b8f', 0, 2)),
      still(
        solid('M12 86V40H18V46H24V40H30V46H36V40H40V86Z', '#c5b3f2', 2),
        solid('M88 86V40H82V46H76V40H70V46H64V40H60V86Z', '#c5b3f2', 2),
        solid('M32 86V34H32V24H40V31H46V24H54V31H60V24H68V86Z', '#dccffb', 3),
        solid('M42 86V70C42 60 58 60 58 70V86Z', '#8a5a30', 0, 2.2),
        solid(slab(18, 56, 9, 12, 4), '#7fd8ff', 0, 1.8),
        solid(slab(73, 56, 9, 12, 4), '#7fd8ff', 0, 1.8)
      ),
      face(50, 47, 7),
    ],
  }),
  leaf: () => ({
    scene: 'meadow',
    parts: [
      moving(
        { kind: 'sway', x: 22, y: 84, amp: 0.07, speed: 2.4 },
        line('M16 92C22 82 28 74 36 66', '#2e7d32', 5),
        solid('M26 74C14 40 44 10 88 12C92 56 62 88 26 74Z', '#6bcf58', 4),
        line('M28 72C44 54 60 36 78 22M46 54L44 36M60 40L58 25M44 56L64 58M57 43L76 42', '#2e8b3d', 2.6)
      ),
    ],
  }),
  duck: () => ({
    scene: 'sea',
    parts: [
      still(
        solid('M20 60C30 66 40 54 42 48C32 40 34 18 54 18C72 18 78 36 70 48C82 50 92 58 90 70C88 82 72 86 54 86C32 86 18 78 20 60Z', '#ffd84d', 4),
        solid('M46 62C56 56 70 60 74 70C64 78 50 76 46 62Z', '#ffbf2e', 1.6, 2.2),
        solid('M30 33C38 30 44 34 45 38C42 44 34 45 27 42C25 38 26 34 30 33Z', '#ff8a2f', 0, 2.2)
      ),
      { shapes: [mark(oval(53, 32, 3, 4), INK), mark(oval(52, 30.4, 1.3), WHITE), soft(oval(58, 41, 4, 2.8), '#ff5d7c', 0.45)], shut: [line('M49 32.6q4 3 8 0', INK, 2.2)] },
      moving({ kind: 'float', dx: 3, dy: 0, speed: 2.4 }, solid('M6 82C14 76 22 76 30 82C38 76 46 76 54 82C62 76 70 76 78 82C84 77 90 77 96 80V92H6Z', '#5cc4f2', 2)),
    ],
  }),
  lily: () => ({
    scene: 'sea',
    parts: [
      still(
        solid('M50 88C22 88 8 80 8 72C8 64 26 58 50 58C74 58 92 64 92 72C92 80 78 88 50 88Z', '#4fb768', 3),
        line('M50 72L50 88M50 72L20 80M50 72L82 79M50 72L16 68', '#2f8a48', 2)
      ),
      moving(
        { kind: 'beat', x: 50, y: 66, amp: 0.04, speed: 3 },
        solid('M50 70C28 66 22 52 24 40C36 42 46 54 50 70Z', '#ff9dc2', 2),
        solid('M50 70C72 66 78 52 76 40C64 42 54 54 50 70Z', '#ff9dc2', 2),
        solid('M50 72C34 62 32 42 38 28C48 36 52 54 50 72Z', '#ffb7d3', 2),
        solid('M50 72C66 62 68 42 62 28C52 36 48 54 50 72Z', '#ffb7d3', 2),
        solid('M50 72C40 58 40 36 50 22C60 36 60 58 50 72Z', '#ffd3e4', 2.4)
      ),
      face(50, 54, 4.4),
    ],
  }),
};

/* ---- counted things: the number is the picture ---- */

const COUNTED: Record<number, () => Shape[]> = {
  1: () => [...STAR, ...face(50, 52, 7.6).shapes],
  2: () => [...APPLE_LEAF, ...APPLE_BODY, ...face(50, 57, 9.5).shapes],
  3: () => [...placed(PETALS, 50, 50, 1.3, 0, 50, 38), ...placed(face(50, 37, 5.6).shapes, 50, 50, 1.3, 0, 50, 38)],
  4: () => [FISH_TAIL, ...FISH_BODY, mark(oval(31, 46, 4.4, 5.2), INK), mark(oval(29.6, 44, 1.8), WHITE), line('M22 55Q26 60 31 57', INK, 2.4)],
  5: () => [solid(BIG_HEART, '#ff5f7e', 4.4), ...face(50, 48, 9.5).shapes],
  6: () => [...BEE_WINGS, ...BEE_BODY, ...face(68, 54, 5.6).shapes],
  7: () => BALLOON('#33cdb9'),
  8: () => bubbleShapes,
  9: () => [...plumpStar('#9d8cf7'), ...face(50, 52, 7.6).shapes],
};

const ROWS: Record<number, readonly number[]> = {
  1: [1],
  2: [2],
  3: [1, 2],
  4: [2, 2],
  5: [3, 2],
  6: [3, 3],
  7: [2, 3, 2],
  8: [3, 2, 3],
  9: [3, 3, 3],
};

function counted(amount: number): Picture {
  if (amount === 0) return PICTURES['art-hat']();
  const one = COUNTED[amount]();
  const rows = ROWS[amount];
  const cell = Math.min(98 / Math.max(...rows), 98 / rows.length, 90);
  const parts: Part[] = [];
  rows.forEach((inRow, row) => {
    for (let i = 0; i < inRow; i++) {
      const x = 50 + (i - (inRow - 1) / 2) * cell;
      const y = 50 + (row - (rows.length - 1) / 2) * cell;
      parts.push({
        shapes: placed(one, x, y, (cell * 1.12) / 100),
        move: { kind: 'sway', x, y: y + cell / 2, amp: 0.13, speed: 4, phase: parts.length * 0.7 },
      });
    }
  });
  return { scene: 'party', parts };
}

export function pictureOf(artworkId: string): Picture {
  if (artworkId.startsWith('art-count-')) {
    return counted(Math.max(0, Math.min(9, Number(artworkId.slice(10)) || 0)));
  }
  return (PICTURES[artworkId] ?? PICTURES['art-star'])();
}

/** All shapes of a picture at rest, in drawing order. */
export const shapesOf = (artworkId: string): Shape[] => pictureOf(artworkId).parts.flatMap((p) => p.shapes);

/* ---- who stands at the start and the end of a line sheet ---- */

/** The catalog names its actors with emoji. This is the drawn cast that stands in for them. */
const ACTORS: Record<string, string> = {
  '\u{1F4A7}': 'art-raindrop',
  '\u{1F30A}': 'wave',
  '\u{1F697}': 'art-car',
  '\u{1F3E0}': 'art-house',
  '\u2B50': 'art-star',
  '\u2601': 'art-cloud',
  '\u{1F680}': 'art-rocket',
  '\u{1FA90}': 'planet',
  '\u{1F33C}': 'art-flower',
  '\u2600': 'art-sun',
  '\u{1F5FA}': 'map',
  '\u{1F48E}': 'art-diamond',
  '\u{1F98B}': 'art-butterfly',
  '\u{1F338}': 'art-flower',
  '\u26F5': 'art-boat',
  '\u{1F3DD}': 'island',
  '\u{1F430}': 'bunny',
  '\u{1F955}': 'art-carrot',
  '\u{1F420}': 'art-fish',
  '\u{1FAB8}': 'coral',
  '\u{1F41D}': 'art-bee',
  '\u{1F36F}': 'honey',
  '\u{1F682}': 'art-train',
  '\u{1F3D4}': 'mountain',
  '\u2708': 'plane',
  '\u{1F451}': 'art-crown',
  '\u{1F3F0}': 'castle',
  '\u{1F40C}': 'art-snail',
  '\u{1F343}': 'leaf',
  '\u{1F986}': 'duck',
  '\u{1FAB7}': 'lily',
};

export const actorArt = (name: string): string => ACTORS[name.replace(/\uFE0F/g, '')] ?? 'art-star';

/* ---- guides ---- */

export interface GuideLook {
  artworkId: string;
  /** Middle and half size of the character inside its picture. */
  x: number;
  y: number;
  reach: number;
  /** Follows the path with its nose instead of only facing left or right. */
  turns: boolean;
}

/** A guide is the character of the same picture, without its sparkles and smoke. */
export const GUIDE_LOOKS: Record<CharacterGuideId, GuideLook> = {
  star: { artworkId: 'art-star', x: 50, y: 52, reach: 36, turns: false },
  bee: { artworkId: 'art-bee', x: 52, y: 46, reach: 38, turns: false },
  rocket: { artworkId: 'art-rocket', x: 50, y: 48, reach: 41, turns: true },
  train: { artworkId: 'art-train', x: 53, y: 53, reach: 41, turns: false },
  butterfly: { artworkId: 'art-butterfly', x: 50, y: 46, reach: 38, turns: false },
  car: { artworkId: 'art-car', x: 50, y: 53, reach: 37, turns: false },
};

const isLoose = (part: Part) => part.move?.kind === 'beat' || part.move?.kind === 'rise';

export const guideParts = (id: CharacterGuideId): Part[] =>
  pictureOf(GUIDE_LOOKS[id].artworkId).parts.filter((p) => !isLoose(p));

/** Colour of a balloon or paper star, given by the engine. */
export const balloonShapes = BALLOON;
export const paperStarShapes = (fill: string): Shape[] => [
  ...plumpStar(fill, 36),
  soft('M42 32L50 22L52 32C49 33 46 34 44 37Z', WHITE, 0.6),
];
