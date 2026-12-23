import type { PetId } from '../../core/types';
import type { Box } from './brush';
import { getPetSpec } from './catalog';
import { ellipse, inset, mirrored, mix, offsetPoints, seeded, smooth, type Pt, type Shape } from './shapes';

export const INK = '#4a2f2a';

/** A piece that turns around its own origin, which sits at `at` on the pet. */
export interface Limb {
  at: Pt;
  /** Outline path. Limbs without one are painted complete. */
  d: string;
  box: Box;
  shapes: Shape[];
  /** Drawn for the left side and turned over for the right one. */
  mirror?: boolean;
}

export interface PetFit {
  /** Where a hat rests, and how much room the head leaves for it. */
  hat: { x: number; y: number; k: number };
  /** Eye line, scale for glasses made for eyes 60 apart, and where the head ends at that height. */
  face: { y: number; k: number; half: number };
  /** Neck height and scale for neckwear made for a neck 112 wide. */
  neck: { y: number; k: number };
}

export interface PetParts {
  ink: string;
  outline: string;
  /** Head and trunk without the feet, for anything that has to stay on the fur. */
  body: string;
  base: Shape[];
  fluff: { outline: string; shapes: Shape[] };
  /** Left ear, right ear. */
  ears: [Limb, Limb];
  /** Hanging ears lie over the head; standing ears grow out from behind it. */
  earsInFront: boolean;
  tail: Limb | null;
  arms: [Limb, Limb];
  /** Where a full cheek pushes the silhouette out while chewing. */
  puff: { x: number; y: number; r: number; fill: string };
  eyes: { x: number; y: number; iris: string; line: string; lid: string };
  brow: string;
  bill: boolean;
  /** What shows when the mouth is open: two big front teeth, a dog's tongue, or small fangs. */
  teeth: 'front' | 'pant' | 'fangs';
  fit: PetFit;
}

export const BASE_BOX: Box = [-124, -124, 248, 256];
export const FLUFF_BOX: Box = [-140, -142, 280, 290];

interface Fur {
  body: string;
  mark: string;
  belly: string;
  inner: string;
  cheek: string;
  ink: string;
  shade: string;
  thread: string;
}

function furOf(id: PetId): Fur {
  const spec = getPetSpec(id);
  const ink = mix(mix(spec.accentColor, INK, 0.72), INK, 0.3);
  return {
    body: spec.bodyColor,
    mark: spec.secondaryColor,
    belly: spec.bellyColor,
    inner: spec.earInnerColor,
    cheek: spec.cheekColor,
    ink,
    shade: mix(spec.bodyColor, spec.accentColor, 0.24),
    thread: mix(spec.bodyColor, spec.accentColor, 0.62),
  };
}

const STITCH = [6, 5.5] as const;

const seam = (d: string, color: string, width = 2): Shape => ({
  d,
  stroke: color,
  width,
  dash: STITCH,
});

/** Short hairs that all fall the same way, scattered over an oval. */
function hairs(seed: number, count: number, cx: number, cy: number, rx: number, ry: number, len = 7): string {
  const rand = seeded(seed);
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand());
    const x = cx + Math.cos(a) * r * rx;
    const y = cy + Math.sin(a) * r * ry;
    const lean = (x / 90) * 4;
    const l = len * (0.7 + rand() * 0.6);
    d += `M${x.toFixed(1)} ${y.toFixed(1)}q${(lean * 0.2).toFixed(1)} ${(l * 0.6).toFixed(1)} ${lean.toFixed(1)} ${l.toFixed(1)}`;
  }
  return d;
}

/** Rows of small downy scallops. */
function down(rows: ReadonlyArray<readonly [y: number, half: number]>): string {
  let d = '';
  rows.forEach(([y, half], row) => {
    for (let x = -half + (row % 2) * 9; x <= half; x += 18) d += `M${x - 5} ${y}q5 6 10 0`;
  });
  return d;
}

/** Blow-dried fur: even, round puffs along a line just outside the body. */
function puffs(points: readonly Pt[], shade: string, fill: string): { outline: string; shapes: Shape[] } {
  const line = offsetPoints(points, () => -8, 8).map(([x, y]): Pt => [x, Math.min(y, 121)]);
  const step = (i: number) => Math.hypot(line[(i + 1) % line.length][0] - line[i][0], line[(i + 1) % line.length][1] - line[i][1]);
  const around = line.reduce((sum, _, i) => sum + step(i), 0);
  const size = around / Math.round(around / 31);
  const at: Pt[] = [];
  let gone = size;
  for (let i = 0; i < line.length; i++) {
    if (gone >= size) {
      at.push(line[i]);
      gone -= size;
    }
    gone += step(i);
  }
  const [cx, cy] = [0, 10];
  const turn = at.reduce((sum, [x, y], i) => {
    const [nx, ny] = at[(i + 1) % at.length];
    return sum + x * ny - nx * y;
  }, 0) > 0 ? 1 : 0;
  const ring = (k: number, dx: number, dy: number) => {
    const p = at.map(([x, y]): Pt => [cx + (x - cx) * k + dx, cy + (y - cy) * k + dy]);
    return `M${p[0].map((v) => v.toFixed(1)).join(' ')}${p
      .map((_, i) => p[(i + 1) % p.length])
      .map(([x, y]) => `A${(size * 0.58 * k).toFixed(1)} ${(size * 0.58 * k).toFixed(1)} 0 0 ${turn} ${x.toFixed(1)} ${y.toFixed(1)}`)
      .join('')}Z`;
  };
  const outline = ring(1, 0, 0);
  return {
    outline,
    shapes: [
      { d: outline, fill: shade },
      { d: ring(0.965, -3, -3), fill, clip: outline },
      {
        d: at.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}L${(cx + (x - cx) * 0.93).toFixed(1)} ${(cy + (y - cy) * 0.93).toFixed(1)}`).join(''),
        stroke: shade,
        width: 3,
      },
    ],
  };
}

interface SkinArt {
  half: readonly Pt[];
  feet: string;
}

function skin(fur: Fur, { half, feet }: SkinArt, marks: (cut: string) => Shape[], over: Shape[]) {
  const points = mirrored(half);
  const body = smooth(points);
  const outline = feet + body;
  const lit = smooth(points.map(([x, y]): Pt => [x * 0.955 - 3.5, y * 0.97 - 3]));
  const base: Shape[] = [
    { d: outline, fill: fur.shade },
    { d: lit, fill: fur.body, clip: body },
    ...marks(body),
    seam(inset(points, 7), fur.thread),
    ...over,
  ];
  return { outline, body, base, fluff: puffs(points, fur.shade, fur.body) };
}

const pair = (limb: Limb): [Limb, Limb] => [
  limb,
  { ...limb, at: [-limb.at[0], limb.at[1]], mirror: true },
];

const cheeks = (color: string, x: number, y: number, rx = 14, ry = 9.5): Shape[] => [
  { d: ellipse(-x, y, rx, ry) + ellipse(x, y, rx, ry), fill: color, alpha: 0.72 },
  { d: ellipse(-x, y, rx - 3, ry - 3) + ellipse(x, y, rx - 3, ry - 3), stroke: '#ffffff', width: 1.4, dash: [3, 4], alpha: 0.75 },
];

/** Soles that face the child, the way a plush toy sits. */
const soles = (x: number, y: number, pad: string, edge: string): Shape[] =>
  [-1, 1].flatMap((side): Shape[] => [
    { d: ellipse(side * x, y + 2.5, 8.5, 6.5), fill: pad, stroke: edge, width: 1.6 },
    {
      d: ellipse(side * x - 9.5, y - 6, 3.2) + ellipse(side * x, y - 8.5, 3.4) + ellipse(side * x + 9.5, y - 6, 3.2),
      fill: pad,
      stroke: edge,
      width: 1.4,
    },
  ]);

const whiskers = (x: number, y: number, color: string): Shape => ({
  d: [-1, 1]
    .map((s) => `M${s * x} ${y - 4}Q${s * (x + 14)} ${y - 9} ${s * (x + 30)} ${y - 9}M${s * (x + 1)} ${y + 4}Q${s * (x + 16)} ${y + 3} ${s * (x + 31)} ${y + 6}`)
    .join(''),
  stroke: color,
  width: 2.2,
});

const nose = (color: string, edge: string, w: number, h: number, y = -22): Shape[] => [
  {
    d: `M${-w} ${y - h * 0.45}Q0 ${y - h * 1.25} ${w} ${y - h * 0.45}Q${w * 0.9} ${y + h * 0.5} 0 ${y + h}Q${-w * 0.9} ${y + h * 0.5} ${-w} ${y - h * 0.45}Z`,
    fill: color,
    stroke: edge,
    width: 1.8,
  },
  { d: ellipse(-w * 0.3, y - h * 0.4, w * 0.32, h * 0.2), fill: '#ffffff', alpha: 0.85 },
];

const ARM_D = 'M-14 -8C-20 10 -19 32 -9 41C2 49 15 42 17 28C19 12 15 -2 11 -12C4 -19 -8 -17 -14 -8Z';
const ARM_BOX: Box = [-24, -24, 48, 76];

const armsOf = (at: Pt, fill: string, shade: string, ink: string): [Limb, Limb] => pair({
  at,
  d: ARM_D,
  box: ARM_BOX,
  shapes: [
    { d: ARM_D, fill: shade },
    { d: 'M-14 -8C-20 10 -19 32 -10 39C0 44 10 38 12 26C14 11 11 -3 8 -12C3 -18 -8 -17 -14 -8Z', fill, clip: ARM_D },
    { d: 'M-4 43V34M4.5 42.5V34', stroke: ink, width: 2.2 },
  ],
});

function mochi(): PetParts {
  const fur = furOf('mochi');
  const cocoa = '#8a5a44';
  const feet = ellipse(-34, 106, 25, 15) + ellipse(34, 106, 25, 15);
  const parts = skin(
    fur,
    {
      half: [[0, -104], [31, -98], [60, -82], [81, -55], [90, -24], [81, 4], [61, 22], [58, 36], [71, 56], [78, 80], [68, 104], [38, 114], [0, 113]],
      feet,
    },
    (cut) => [
      { d: 'M10 -112C6 -92 16 -70 34 -60C56 -48 82 -40 110 -50V-120Z', fill: fur.mark, clip: cut },
      { d: 'M-96 58C-74 50 -52 62 -50 82C-49 100 -66 112 -100 112Z', fill: cocoa, clip: cut },
      { d: 'M22 -104L30 -86M38 -102L45 -84M54 -96L60 -78', stroke: mix(fur.mark, fur.ink, 0.42), width: 5, clip: cut },
      { d: 'M-7 -106V-90M-22 -104L-18 -89', stroke: fur.mark, width: 5, clip: cut },
      { d: ellipse(0, 72, 40, 34), fill: fur.belly },
      seam(ellipse(0, 72, 35, 29), fur.shade, 1.8),
      { d: hairs(3, 40, 0, -46, 78, 44) + hairs(4, 14, 0, 74, 30, 24), stroke: fur.thread, width: 1.5, alpha: 0.42, clip: cut },
    ],
    [
      { d: ellipse(-34, 106, 22, 12) + ellipse(34, 106, 22, 12), fill: fur.body },
      ...soles(34, 106, fur.inner, mix(fur.inner, fur.ink, 0.45)),
      ...cheeks(fur.cheek, 57, -14),
      ...nose('#f2788d', '#a63d53', 8, 6.5),
      whiskers(56, -18, fur.ink),
    ]
  );
  const ear = 'M-24 24C-30 2 -28 -26 -20 -44C-17 -50 -10 -50 -5 -45C10 -31 24 -14 30 8L20 30Z';
  const earShapes = (fill: string): Shape[] => [
    { d: ear, fill },
    { d: 'M-15 14C-19 -4 -18 -20 -13 -33C-1 -23 10 -10 15 6Z', fill: fur.inner },
    { d: 'M-10 10C-11 2 -11 -6 -9 -14M0 6C0 0 -1 -5 -2 -9', stroke: '#fff4f0', width: 3 },
  ];
  const box: Box = [-34, -54, 70, 88];
  return {
    ...parts,
    ink: fur.ink,
    ears: [
      { at: [-52, -78], d: ear, box, shapes: earShapes(fur.body) },
      { at: [52, -78], d: ear, box, shapes: earShapes(fur.mark), mirror: true },
    ],
    earsInFront: false,
    tail: {
      at: [60, 84],
      d: 'M-14 12C10 24 42 20 54 -4C64 -26 56 -52 44 -66C36 -74 23 -66 28 -55C36 -40 40 -24 32 -12C24 -2 6 -2 -14 -6Z',
      box: [-20, -76, 86, 104],
      shapes: [
        { d: 'M-14 12C10 24 42 20 54 -4C64 -26 56 -52 44 -66C36 -74 23 -66 28 -55C36 -40 40 -24 32 -12C24 -2 6 -2 -14 -6Z', fill: fur.mark },
        { d: 'M28 -55C23 -66 36 -74 44 -66C49 -60 53 -53 55 -46C46 -40 38 -42 32 -46Z', fill: cocoa },
        { d: 'M37 -26L57 -30M33 -10L52 0M20 0L27 17', stroke: mix(fur.mark, fur.ink, 0.42), width: 5 },
      ],
    },
    arms: armsOf([-56, 48], fur.body, fur.shade, fur.ink),
    puff: { x: 74, y: -8, r: 24, fill: fur.body },
    eyes: { x: 31, y: -41, iris: '#6fae5a', line: fur.ink, lid: fur.body },
    brow: mix(fur.mark, fur.ink, 0.5),
    bill: false,
    teeth: 'fangs',
    fit: { hat: { x: 0, y: -94, k: 1 }, face: { y: -41, k: 1.03, half: 86 }, neck: { y: 28, k: 1.06 } },
  };
}

function bobo(): PetParts {
  const fur = furOf('bobo');
  const feet = ellipse(-36, 105, 27, 16) + ellipse(36, 105, 27, 16);
  const patch = mix(fur.mark, '#ffffff', 0.12);
  const parts = skin(
    fur,
    {
      half: [[0, -106], [33, -100], [61, -83], [78, -56], [80, -26], [74, 0], [60, 20], [55, 34], [66, 54], [74, 78], [66, 102], [38, 113], [0, 112]],
      feet,
    },
    (cut) => [
      { d: 'M14 -66C26 -78 50 -74 56 -54C60 -36 48 -18 32 -20C14 -22 4 -50 14 -66Z', fill: patch, clip: cut },
      { d: 'M-11 -108C-13 -80 -9 -60 0 -44C9 -60 13 -80 11 -108Z', fill: fur.belly, clip: cut },
      { d: ellipse(0, 74, 41, 36), fill: fur.belly },
      seam(ellipse(0, 74, 36, 31), fur.shade, 1.8),
      { d: hairs(7, 44, 0, -58, 72, 38) + hairs(8, 16, 0, 78, 30, 24), stroke: fur.thread, width: 1.6, alpha: 0.4, clip: cut },
      { d: 'M0 -40C26 -42 44 -26 43 -6C42 12 22 20 0 20C-22 20 -42 12 -43 -6C-44 -26 -26 -42 0 -40Z', fill: fur.belly, stroke: fur.shade, width: 2 },
      { d: `${ellipse(-24, 0, 2)}${ellipse(-29, -9, 2)}${ellipse(-18, 7, 2)}${ellipse(24, 0, 2)}${ellipse(29, -9, 2)}${ellipse(18, 7, 2)}`, fill: fur.thread, alpha: 0.6 },
    ],
    [
      { d: ellipse(-36, 105, 24, 13) + ellipse(36, 105, 24, 13), fill: fur.body },
      ...soles(36, 105, '#7c5140', '#4d2f24'),
      ...cheeks(fur.cheek, 57, -10, 12, 8.5),
      { d: ellipse(-29, -66, 7, 4) + ellipse(29, -66, 7, 4), fill: fur.belly, alpha: 0.9 },
      ...nose('#3a2420', '#241411', 12, 9, -25),
    ]
  );
  const ear = 'M4 -20C-18 -22 -36 -4 -39 24C-42 50 -34 72 -18 74C0 76 12 52 16 24C18 6 16 -16 4 -20Z';
  const limb: Limb = {
    at: [-67, -73],
    d: ear,
    box: [-48, -28, 72, 110],
    shapes: [
      { d: ear, fill: mix(fur.mark, fur.ink, 0.22) },
      { d: 'M2 -20C-18 -22 -36 -4 -39 24C-41 46 -36 62 -25 64C-8 66 6 46 10 20C12 4 10 -14 2 -20Z', fill: fur.mark, clip: ear },
      seam('M-3 -11C-16 -10 -28 4 -31 26C-33 46 -28 62 -18 65C-6 66 5 46 8 22', mix(fur.mark, '#ffffff', 0.45), 1.9),
      { d: 'M-20 20q-2 8 -4 12M-8 30q-1 8 -4 13M-17 44q-1 6 -3 10', stroke: fur.ink, width: 1.6, alpha: 0.5 },
    ],
  };
  const tail = 'M-10 8C6 16 30 10 40 -8C48 -22 46 -38 36 -44C28 -48 20 -40 20 -31C20 -18 8 -10 -10 -10Z';
  return {
    ...parts,
    ink: fur.ink,
    ears: pair(limb),
    earsInFront: true,
    tail: {
      at: [62, 78],
      d: tail,
      box: [-16, -54, 66, 74],
      shapes: [
        { d: tail, fill: fur.mark },
        { d: 'M20 -31C20 -40 28 -48 36 -44C42 -40 45 -32 44 -24C36 -20 28 -24 20 -31Z', fill: fur.belly },
        { d: 'M6 4q8 -2 12 -6M20 2q8 -6 10 -12', stroke: fur.ink, width: 1.8, alpha: 0.5 },
      ],
    },
    arms: armsOf([-52, 48], fur.body, fur.shade, fur.ink),
    puff: { x: 58, y: 6, r: 24, fill: fur.body },
    eyes: { x: 29, y: -44, iris: '#a0683a', line: fur.ink, lid: fur.body },
    brow: mix(fur.mark, fur.ink, 0.55),
    bill: false,
    teeth: 'pant',
    fit: { hat: { x: 0, y: -96, k: 1.04 }, face: { y: -44, k: 0.98, half: 78 }, neck: { y: 27, k: 1 } },
  };
}

function lulu(): PetParts {
  const fur = furOf('lulu');
  const edge = mix(fur.inner, fur.ink, 0.4);
  const feet = ellipse(-37, 103, 25, 19) + ellipse(37, 103, 25, 19);
  const parts = skin(
    fur,
    {
      half: [[0, -103], [28, -97], [54, -80], [72, -54], [80, -24], [72, 4], [53, 22], [51, 35], [64, 56], [72, 80], [62, 103], [36, 113], [0, 112]],
      feet,
    },
    (cut) => [
      { d: 'M0 -34C30 -36 58 -20 60 2C40 22 20 24 0 24C-20 24 -40 22 -60 2C-58 -20 -30 -36 0 -34Z', fill: fur.belly, clip: cut },
      { d: ellipse(0, 73, 38, 34), fill: fur.belly },
      seam(ellipse(0, 73, 33, 29), fur.mark, 1.8),
      { d: hairs(13, 44, 0, -58, 68, 36) + hairs(14, 16, 0, 76, 28, 24), stroke: fur.thread, width: 1.5, alpha: 0.4, clip: cut },
    ],
    [
      { d: 'M-12 -98C-10 -84 -4 -80 0 -76C-2 -84 2 -88 4 -92C6 -84 10 -80 15 -78C12 -88 12 -94 10 -99Z', fill: fur.belly, stroke: fur.mark, width: 1.8 },
      { d: ellipse(-37, 103, 22, 16) + ellipse(37, 103, 22, 16), fill: fur.belly },
      { d: ellipse(-37, 107, 10, 7) + ellipse(37, 107, 10, 7), fill: fur.mark, stroke: edge, width: 1.6 },
      { d: `${ellipse(-47, 95, 3.4)}${ellipse(-37, 92.5, 3.6)}${ellipse(-27, 95, 3.4)}${ellipse(27, 95, 3.4)}${ellipse(37, 92.5, 3.6)}${ellipse(47, 95, 3.4)}`, fill: fur.mark, stroke: edge, width: 1.4 },
      ...cheeks(fur.cheek, 53, -12, 13, 9),
      ...nose('#ef6f8e', '#a13553', 7.5, 6),
      whiskers(52, -15, fur.ink),
    ]
  );
  const ear = 'M-17 18C-25 -10 -26 -52 -14 -78C-8 -92 8 -92 14 -78C25 -52 24 -10 17 18Z';
  const inner = 'M-9 8C-14 -14 -15 -48 -7 -68C-3 -77 4 -77 8 -68C15 -48 14 -14 9 8Z';
  const bent = 'M-17 18C-23 -4 -25 -30 -16 -52C-8 -70 14 -80 34 -74C50 -69 58 -52 52 -42C46 -33 34 -38 27 -36C18 -32 20 -6 17 18Z';
  const box: Box = [-34, -96, 100, 122];
  return {
    ...parts,
    ink: fur.ink,
    ears: [
      { at: [-31, -88], d: ear, box, shapes: [{ d: ear, fill: fur.body }, { d: inner, fill: fur.inner }, seam(inner, fur.belly, 1.8)] },
      {
        at: [31, -88],
        d: bent,
        box,
        shapes: [
          { d: bent, fill: fur.body },
          { d: 'M-9 8C-13 -10 -14 -30 -8 -46C-3 -58 8 -64 18 -64C10 -54 10 -40 11 -28C12 -14 10 -2 9 8Z', fill: fur.inner },
          { d: 'M18 -64C30 -72 46 -66 50 -54C52 -46 50 -42 47 -41C38 -46 32 -40 26 -37C18 -42 14 -52 18 -64Z', fill: fur.shade },
          seam('M20 -62C16 -52 18 -44 26 -39', fur.thread, 1.8),
        ],
      },
    ],
    earsInFront: false,
    tail: {
      at: [68, 86],
      d: 'M-12 0C-14 -10 -4 -18 4 -16C10 -24 24 -20 25 -10C34 -6 34 8 25 12C22 22 8 24 2 17C-8 18 -14 10 -12 0Z',
      box: [-20, -28, 60, 58],
      shapes: [
        { d: 'M-12 0C-14 -10 -4 -18 4 -16C10 -24 24 -20 25 -10C34 -6 34 8 25 12C22 22 8 24 2 17C-8 18 -14 10 -12 0Z', fill: fur.belly },
        { d: 'M4 -6q8 -4 12 2M2 6q8 4 14 -2', stroke: fur.mark, width: 2.2 },
      ],
    },
    arms: armsOf([-49, 48], fur.body, fur.shade, fur.ink),
    puff: { x: 62, y: -4, r: 25, fill: fur.body },
    eyes: { x: 30, y: -42, iris: '#b0506e', line: fur.ink, lid: fur.body },
    brow: mix(fur.inner, fur.ink, 0.35),
    bill: false,
    teeth: 'front',
    fit: { hat: { x: 0, y: -92, k: 0.86 }, face: { y: -42, k: 1, half: 76 }, neck: { y: 28, k: 0.93 } },
  };
}

function pipi(): PetParts {
  const fur = furOf('pipi');
  const feet = ellipse(-30, 109, 20, 11) + ellipse(30, 109, 20, 11);
  const stripe = mix(fur.mark, fur.ink, 0.3);
  const parts = skin(
    fur,
    {
      half: [[0, -101], [34, -95], [63, -79], [84, -54], [102, -24], [106, 4], [92, 28], [84, 42], [90, 64], [90, 88], [72, 108], [38, 115], [0, 114]],
      feet,
    },
    (cut) => [
      { d: 'M0 -44C16 -30 50 -40 76 -26C102 -12 108 6 92 30C84 42 92 56 92 74C92 100 60 120 0 120C-60 120 -92 100 -92 74C-92 56 -84 42 -92 30C-108 6 -102 -12 -76 -26C-50 -40 -16 -30 0 -44Z', fill: fur.belly, clip: cut },
      { d: 'M-9 -100C-10 -84 -6 -70 0 -58C6 -70 10 -84 9 -100Z', fill: stripe, clip: cut },
      { d: 'M-34 -100C-34 -88 -31 -80 -26 -72M34 -100C34 -88 31 -80 26 -72', stroke: stripe, width: 5, clip: cut },
      { d: 'M-106 58C-92 62 -84 76 -90 98M106 58C92 62 84 76 90 98', stroke: fur.mark, width: 13, clip: cut },
      seam('M-46 56C-54 78 -44 100 -20 104H20C44 100 54 78 46 56', fur.shade, 1.8),
      { d: hairs(21, 34, 0, -68, 72, 26) + hairs(22, 18, 0, 78, 40, 26), stroke: fur.thread, width: 1.5, alpha: 0.42, clip: cut },
    ],
    [
      { d: ellipse(-30, 109, 17, 8) + ellipse(30, 109, 17, 8), fill: '#f8b4c4' },
      { d: 'M-38 112V105M-30 113V104.500M-22 112V105M38 112V105M30 113V104.500M22 112V105', stroke: '#b55c72', width: 2 },
      ...cheeks(fur.cheek, 70, -4, 17, 12),
      ...nose('#ef6f82', '#a13547', 6.5, 5),
      whiskers(64, -20, fur.ink),
    ]
  );
  const ear = 'M-22 16C-30 0 -28 -22 -12 -28C6 -34 24 -20 24 0C24 10 20 18 12 22Z';
  const limb: Limb = {
    at: [-58, -78],
    d: ear,
    box: [-32, -36, 62, 64],
    shapes: [
      { d: ear, fill: fur.mark },
      { d: 'M-14 8C-20 -4 -18 -18 -8 -21C4 -25 14 -14 14 -2C14 5 10 10 5 13Z', fill: fur.inner },
      { d: 'M-8 2C-10 -4 -9 -10 -6 -13', stroke: '#fff0f0', width: 3 },
    ],
  };
  return {
    ...parts,
    ink: fur.ink,
    ears: pair(limb),
    earsInFront: false,
    tail: null,
    arms: armsOf([-54, 60], fur.body, fur.shade, fur.ink),
    puff: { x: 86, y: 6, r: 32, fill: fur.belly },
    eyes: { x: 32, y: -40, iris: '#7a4a33', line: fur.ink, lid: fur.body },
    brow: stripe,
    bill: false,
    teeth: 'front',
    fit: { hat: { x: 0, y: -90, k: 1.02 }, face: { y: -40, k: 1.06, half: 93 }, neck: { y: 34, k: 1.5 } },
  };
}

function koko(): PetParts {
  const fur = { ...furOf('koko'), ink: '#3a2c28', shade: '#e6dccf', thread: '#b7a898' };
  const night = fur.mark;
  const soft = mix(night, '#ffffff', 0.18);
  const feet = ellipse(-37, 103, 28, 19) + ellipse(37, 103, 28, 19);
  const parts = skin(
    fur,
    {
      half: [[0, -107], [37, -100], [69, -81], [88, -50], [90, -16], [77, 12], [60, 28], [62, 42], [78, 62], [84, 84], [70, 106], [38, 115], [0, 114]],
      feet,
    },
    (cut) => [
      { d: 'M-110 18C-60 40 60 40 110 18V56C70 50 50 58 40 66C20 52 -20 52 -40 66C-50 58 -70 50 -110 56Z', fill: night, clip: cut },
      { d: 'M-52 -46C-40 -62 -18 -60 -14 -44C-11 -28 -24 -16 -38 -18C-54 -20 -62 -34 -52 -46Z', fill: night },
      { d: 'M52 -46C40 -62 18 -60 14 -44C11 -28 24 -16 38 -18C54 -20 62 -34 52 -46Z', fill: night },
      seam(ellipse(0, 80, 40, 27), fur.shade, 1.8),
      { d: hairs(31, 40, 0, -64, 78, 34) + hairs(32, 16, 0, 84, 32, 18), stroke: fur.thread, width: 1.5, alpha: 0.5, clip: cut },
      { d: ellipse(0, -10, 27, 19), fill: '#ffffff', stroke: fur.shade, width: 2 },
    ],
    [
      { d: ellipse(-37, 103, 25, 16) + ellipse(37, 103, 25, 16), fill: night },
      ...soles(37, 103, '#a08f86', '#241a17'),
      ...cheeks(fur.cheek, 62, -10, 13, 9),
      ...nose('#332723', '#1f1614', 9, 6.5, -21),
    ]
  );
  const ear = 'M-24 16C-34 -2 -30 -26 -12 -32C8 -38 28 -22 26 2C25 12 20 20 12 24Z';
  const limb: Limb = {
    at: [-62, -82],
    d: ear,
    box: [-36, -42, 68, 72],
    shapes: [
      { d: ear, fill: night },
      { d: 'M-14 6C-20 -6 -17 -19 -7 -22C5 -25 15 -14 14 -1C13 6 9 11 4 13Z', fill: soft },
      seam('M-19 10C-26 -4 -23 -21 -10 -26C5 -30 20 -18 19 0', mix(night, '#ffffff', 0.4), 1.8),
    ],
  };
  return {
    ...parts,
    ink: fur.ink,
    ears: pair(limb),
    earsInFront: false,
    tail: null,
    arms: armsOf([-60, 52], night, mix(night, '#000000', 0.25), soft),
    puff: { x: 74, y: -2, r: 25, fill: fur.body },
    eyes: { x: 31, y: -39, iris: '#8a6a52', line: '#fff6ea', lid: night },
    brow: night,
    bill: false,
    teeth: 'fangs',
    fit: { hat: { x: 0, y: -96, k: 1.06 }, face: { y: -39, k: 1.03, half: 88 }, neck: { y: 32, k: 1.1 } },
  };
}

function dodo(): PetParts {
  const fur = furOf('dodo');
  const beak = fur.inner;
  const beakInk = mix(getPetSpec('dodo').accentColor, INK, 0.5);
  const web = (s: number) =>
    `M${s * 34} 92C${s * 24} 96 ${s * 12} 106 ${s * 10} 113C${s * 16} 117 ${s * 22} 113 ${s * 26} 115C${s * 32} 119 ${s * 38} 119 ${s * 43} 115C${s * 48} 113 ${s * 54} 116 ${s * 59} 111C${s * 54} 102 ${s * 44} 95 ${s * 34} 92Z`;
  const feet = web(-1) + web(1);
  const parts = skin(
    fur,
    {
      half: [[0, -106], [30, -99], [57, -82], [73, -54], [74, -24], [60, 2], [44, 18], [44, 30], [66, 46], [86, 66], [88, 88], [70, 106], [36, 113], [0, 112]],
      feet: '',
    },
    (cut) => [
      { d: 'M0 34C30 34 58 56 56 82C54 104 30 112 0 112C-30 112 -54 104 -56 82C-58 56 -30 34 0 34Z', fill: fur.belly, clip: cut },
      { d: down([[52, 27], [66, 36], [80, 45], [94, 36]]), stroke: fur.mark, width: 2.2 },
      { d: down([[-84, 27], [-70, 45]]), stroke: mix(fur.mark, fur.ink, 0.2), width: 2.2, alpha: 0.8 },
      { d: hairs(41, 24, 0, -50, 62, 38), stroke: fur.thread, width: 1.5, alpha: 0.4, clip: cut },
    ],
    [
      { d: feet, fill: beak, stroke: beakInk, width: 3 },
      { d: 'M-34 97L-38 112M-34 97L-26 111M-34 97L-49 109M34 97L38 112M34 97L26 111M34 97L49 109', stroke: beakInk, width: 2 },
      ...cheeks(fur.cheek, 50, -14, 13, 9),
    ]
  );
  const tuft = 'M-6 14C-26 8 -34 -8 -30 -18C-22 -20 -12 -14 -8 -8C-14 -24 -8 -38 2 -40C10 -34 10 -20 7 -10C12 -20 22 -26 30 -22C32 -10 22 6 8 14Z';
  const limb: Limb = {
    at: [0, -100],
    d: tuft,
    box: [-40, -48, 80, 70],
    shapes: [
      { d: tuft, fill: fur.body },
      { d: 'M0 10C-2 -4 -1 -18 2 -30M-6 8C-12 0 -18 -8 -24 -13M8 8C12 0 18 -8 24 -15', stroke: fur.mark, width: 2.4 },
    ],
  };
  const wing = 'M10 -14C-8 -20 -26 -8 -31 12C-35 28 -34 42 -28 50C-22 48 -20 44 -18 40C-16 47 -12 51 -6 53C-3 48 -2 43 -1 38C4 43 8 44 13 42C19 24 21 -4 10 -14Z';
  const plume = 'M-16 12C6 14 34 0 44 -24C34 -26 26 -22 20 -16C24 -26 24 -36 20 -44C8 -38 -6 -20 -16 -6Z';
  return {
    ...parts,
    outline: parts.outline + feet,
    ink: fur.ink,
    ears: [limb, limb],
    earsInFront: false,
    tail: {
      at: [70, 72],
      d: plume,
      box: [-22, -52, 74, 72],
      shapes: [
        { d: plume, fill: fur.mark },
        { d: 'M-6 2C10 0 24 -10 34 -20M-2 -6C6 -16 14 -26 18 -36', stroke: fur.ink, width: 2, alpha: 0.6 },
      ],
    },
    arms: pair({
      at: [-62, 52],
      d: wing,
      box: [-42, -26, 68, 86],
      shapes: [
        { d: wing, fill: mix(fur.mark, fur.ink, 0.14) },
        { d: 'M8 -14C-8 -20 -26 -8 -31 12C-34 26 -33 38 -29 43C-10 44 6 30 11 8C13 0 12 -10 8 -14Z', fill: fur.mark, clip: wing },
        seam('M4 -7C-8 -12 -20 -2 -24 14C-26 24 -26 30 -24 35', fur.belly, 2),
      ],
    }),
    puff: { x: 56, y: -10, r: 25, fill: fur.body },
    eyes: { x: 31, y: -47, iris: '#4f7f9c', line: fur.ink, lid: fur.body },
    brow: mix(fur.mark, fur.ink, 0.45),
    bill: true,
    teeth: 'fangs',
    fit: { hat: { x: 0, y: -94, k: 0.92 }, face: { y: -47, k: 1.03, half: 73 }, neck: { y: 23, k: 0.82 } },
  };
}

const BUILD: Record<PetId, () => PetParts> = { mochi, bobo, lulu, pipi, koko, dodo };
const built = new Map<PetId, PetParts>();

export function petParts(id: PetId): PetParts {
  let parts = built.get(id);
  if (!parts) {
    parts = BUILD[id]();
    built.set(id, parts);
  }
  return parts;
}
