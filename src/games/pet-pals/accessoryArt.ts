import type { Box, Brush } from './brush';
import { getAccessorySpec } from './catalog';
import { INK, type PetFit } from './petParts';
import { ellipse, heart, mix, placed, star, svgOf, type Shape } from './shapes';

interface Piece {
  box: Box;
  shapes: Shape[];
}

interface AccessoryArt {
  front: Piece;
  /** Goes round the neck and stretches with it; `front` keeps its shape. */
  band?: Piece;
  /** Hangs from a knot and swings. */
  dangle?: Piece & { x: number; y: number };
  /** Lies behind the pet. */
  back?: Piece;
}

const LINE = { stroke: INK, width: 3 } as const;
const sewn = (d: string, color: string, width = 1.8): Shape => ({ d, stroke: color, width, dash: [5, 4.5] });
const pale = (color: string, by = 0.5) => mix(color, '#ffffff', by);
const deep = (color: string, by = 0.28) => mix(color, INK, by);

const HAT_BOX: Box = [-60, -70, 120, 96];
const FACE_BOX: Box = [-86, -36, 172, 84];
const NECK_BOX: Box = [-72, -32, 144, 78];
const BAND_BOX: Box = [-70, -24, 140, 60];
const TAIL_BOX: Box = [-18, -10, 36, 62];

/** A band that follows the front of the neck. */
const BAND = 'M-57 -14C-44 2 -22 9 0 9C22 9 44 2 57 -14C63 -10 65 0 60 6C44 22 22 29 0 29C-22 29 -44 22 -60 6C-65 0 -63 -10 -57 -14Z';
const THIN_BAND = 'M-56 -12C-42 2 -20 8 0 8C20 8 42 2 56 -12C61 -8 62 -3 58 2C42 15 20 21 0 21C-20 21 -42 15 -58 2C-62 -3 -61 -8 -56 -12Z';

const BAND_SEAM = 'M-54 -4C-40 8 -20 14.500 0 14.500C20 14.500 40 8 54 -4';

const temples = (half: number) => `M-50 -3Q${-(50 + half) / 2} -7 ${-half} -4M50 -3Q${(50 + half) / 2} -7 ${half} -4`;

const lenses = (left: string, right: string, frame: string, tint: string, half: number): Shape[] => [
  { d: `${temples(half)}M-13 -2Q0 -9 13 -2`, stroke: INK, width: 8 },
  { d: `${temples(half)}M-13 -2Q0 -9 13 -2`, stroke: frame, width: 4 },
  { d: left + right, fill: tint, alpha: 0.34 },
  { d: left + right, stroke: INK, width: 9 },
  { d: left + right, stroke: frame, width: 5 },
];

const BUILD: Record<string, (a: string, b: string, half: number) => AccessoryArt> = {
  'hat-ribbon': (a, b) => {
    const loops =
      'M-6 2C-16 -18 -42 -26 -48 -14C-53 -2 -52 14 -44 19C-32 24 -14 14 -6 6ZM6 2C16 -18 42 -26 48 -14C53 -2 52 14 44 19C32 24 14 14 6 6Z';
    const tails = 'M-5 6C-10 14 -18 20 -26 24L-14 25L-10 24C-5 20 -1 14 1 8ZM5 6C10 14 18 20 26 24L14 25L10 24C5 20 1 14 -1 8Z';
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: tails, fill: deep(a, 0.16), ...LINE },
          { d: loops, fill: a, ...LINE },
          { d: 'M-12 0C-20 -10 -34 -14 -40 -10M-12 6C-22 8 -32 10 -40 8M12 0C20 -10 34 -14 40 -10M12 6C22 8 32 10 40 8', stroke: deep(a), width: 2.6 },
          sewn('M-42 -12C-46 -2 -45 8 -40 13M42 -12C46 -2 45 8 40 13', b),
          { d: ellipse(0, 3, 9.5, 11), fill: b, ...LINE },
        ],
      },
    };
  },
  'hat-crown': (a, b) => {
    const crown = 'M-33 6L-38 -26C-32 -26 -24 -20 -18 -13C-14 -24 -7 -34 0 -40C7 -34 14 -24 18 -13C24 -20 32 -26 38 -26L33 6Q0 18 -33 6Z';
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: crown, fill: a, ...LINE },
          { d: 'M-34 -4L-38 -26C-32 -26 -24 -20 -18 -13C-14 -24 -7 -34 0 -40V7Q-18 8 -33 1Z', fill: pale(a, 0.4), alpha: 0.7 },
          { d: 'M-34 -4Q0 8 34 -4', stroke: deep(a), width: 2.4 },
          sewn('M-32 1Q0 12.500 32 1', '#fffaf0'),
          { d: ellipse(0, -14, 6, 7.5), fill: b, ...LINE, width: 2 },
          { d: ellipse(-20, -5, 4) + ellipse(20, -5, 4), fill: '#6fb9d6', stroke: INK, width: 1.8 },
          { d: ellipse(-38, -27, 5) + ellipse(0, -42, 5.5) + ellipse(38, -27, 5), fill: b, ...LINE, width: 2.4 },
        ],
      },
    };
  },
  'hat-chef': (a, b) => {
    const puff =
      'M-29 -8C-46 -12 -50 -36 -34 -44C-30 -60 -10 -66 0 -58C10 -66 30 -60 34 -44C50 -36 46 -12 29 -8Z';
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: puff, fill: b, ...LINE },
          { d: 'M-27 -12C-42 -14 -46 -34 -32 -42C-28 -56 -10 -62 -2 -54C8 -60 24 -56 28 -42C36 -36 34 -20 22 -14Z', fill: a, clip: puff },
          { d: 'M-16 -10C-18 -20 -16 -30 -12 -36M4 -10C5 -20 4 -32 1 -40M20 -10C24 -18 24 -26 21 -34', stroke: deep(b, 0.2), width: 2.6 },
          { d: 'M-31 -12Q0 -2 31 -12L32 5Q0 17 -32 5Z', fill: a, ...LINE },
          sewn('M-28 1Q0 11 28 1', '#e07a5f'),
          { d: heart(0, -0.5, 4.6), fill: '#e07a5f' },
        ],
      },
    };
  },
  'hat-flower': (a, b) => {
    let petals = '';
    for (let i = 0; i < 8; i++) {
      const at = (r: number, turn: number) => {
        const angle = (i * Math.PI) / 4 + turn;
        return `${(28 + Math.cos(angle) * r).toFixed(1)} ${(2 + Math.sin(angle) * r).toFixed(1)}`;
      };
      petals += `M${at(6, -0.4)}C${at(18, -0.55)} ${at(27, -0.4)} ${at(25, 0)}C${at(27, 0.4)} ${at(18, 0.55)} ${at(6, 0.4)}Z`;
    }
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: 'M6 10C-10 6 -22 10 -28 18C-14 24 0 22 8 14Z', fill: '#74b581', ...LINE, width: 2.6 },
          { d: 'M4 13Q-10 13 -20 17', stroke: '#3f7c50', width: 2 },
          { d: petals, fill: a, stroke: INK, width: 5.4 },
          { d: petals, fill: a },
          { d: petals, stroke: deep(a, 0.22), width: 1.6 },
          { d: ellipse(28, 2, 9.5), fill: b, ...LINE, width: 2.6 },
          { d: `${ellipse(25, -1, 1.3)}${ellipse(31, -1, 1.3)}${ellipse(28, 3, 1.3)}${ellipse(24, 5, 1.3)}${ellipse(32, 5, 1.3)}`, fill: deep(b, 0.4) },
        ],
      },
    };
  },
  'hat-beret': (a, b) => {
    const top = 'M-46 -2C-54 -20 -30 -36 2 -35C34 -34 56 -18 47 0C42 9 20 10 0 10C-20 10 -40 8 -46 -2Z';
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: 'M4 -34C4 -42 8 -48 14 -50', stroke: INK, width: 8.4 },
          { d: 'M4 -34C4 -42 8 -48 14 -50', stroke: a, width: 3.6 },
          { d: top, fill: deep(a, 0.2), ...LINE },
          { d: 'M-42 -6C-48 -20 -28 -33 2 -32C28 -31 46 -20 42 -8C30 2 -30 2 -42 -6Z', fill: a, clip: top },
          { d: 'M-30 -24C-18 -30 0 -31 12 -30', stroke: pale(a, 0.45), width: 4 },
          { d: 'M-32 2Q0 15 32 2L31 10Q0 22 -31 10Z', fill: b, ...LINE, width: 2.6 },
          sewn('M-27 7.500Q0 17.500 27 7.500', deep(b, 0.45)),
        ],
      },
    };
  },
  'hat-party': (a, b) => {
    const cone = 'M-29 6L-3 -46Q0 -51 3 -46L29 6Q0 18 -29 6Z';
    return {
      front: {
        box: HAT_BOX,
        shapes: [
          { d: cone, fill: a, ...LINE },
          { d: 'M-22 -8Q-4 0 24 -14L29 -3Q0 10 -28 5ZM-13 -26Q0 -22 14 -32L19 -21Q4 -12 -18 -16Z', fill: b, clip: cone },
          { d: 'M16 -20L29 6Q18 11 8 11Z', fill: INK, alpha: 0.14, clip: cone },
          sewn('M-26 2Q0 13 26 2', '#fffaf0'),
          {
            d: 'M0 -62L4 -56L11 -58L10 -51L16 -47L10 -43L11 -36L4 -38L0 -33L-4 -38L-11 -36L-10 -43L-16 -47L-10 -51L-11 -58L-4 -56Z',
            fill: '#ffd166',
            ...LINE,
            width: 2.6,
          },
        ],
      },
    };
  },

  'face-star': (a, b, half) => ({
    front: {
      box: FACE_BOX,
      shapes: [
        ...lenses(star(-31, 1, 27, 0.6), star(31, 1, 27, 0.6), a, b, half),
        { d: 'M-40 -4L-34 -14M22 -4L28 -14', stroke: '#ffffff', width: 3, alpha: 0.8 },
      ],
    },
  }),
  'face-round': (a, b, half) => ({
    front: {
      box: FACE_BOX,
      shapes: [
        ...lenses(ellipse(-31, 1, 21), ellipse(31, 1, 21), a, b, half),
        { d: 'M-44 -3Q-42 -12 -34 -14M18 -3Q20 -12 28 -14', stroke: '#ffffff', width: 3, alpha: 0.85 },
      ],
    },
  }),
  'face-heart': (a, b, half) => ({
    front: {
      box: FACE_BOX,
      shapes: [
        ...lenses(heart(-31, 2, 21), heart(31, 2, 21), a, b, half),
        { d: 'M-45 -6Q-43 -12 -37 -13M17 -6Q19 -12 25 -13', stroke: '#ffffff', width: 3, alpha: 0.85 },
      ],
    },
  }),
  'face-snorkel': (a, b, half) => {
    const mask = 'M-46 -20C-30 -26 30 -26 46 -20C58 -15 60 4 53 13C46 22 24 22 14 17C8 13 -8 13 -14 17C-24 22 -46 22 -53 13C-60 4 -58 -15 -46 -20Z';
    return {
      front: {
        box: FACE_BOX,
        shapes: [
          { d: temples(half), stroke: INK, width: 15 },
          { d: temples(half), stroke: b, width: 9 },
          sewn(temples(half), deep(b, 0.4), 1.6),
          { d: mask, fill: '#d9f5fb', alpha: 0.38 },
          { d: mask, stroke: INK, width: 11 },
          { d: mask, stroke: a, width: 6.5 },
          { d: 'M-44 -6Q-42 -14 -32 -16M16 -14Q24 -16 32 -15', stroke: '#ffffff', width: 3.4, alpha: 0.9 },
        ],
      },
    };
  },
  'face-blush': (a, b) => ({
    front: {
      box: FACE_BOX,
      shapes: [
        { d: star(-57, 27, 13, 0.55, 0.2) + star(57, 27, 13, 0.55, -0.2), fill: b, ...LINE, width: 2.4 },
        { d: star(-57, 27, 7, 0.55, 0.2) + star(57, 27, 7, 0.55, -0.2), fill: pale(b, 0.55) },
        { d: heart(-39, 38, 5) + heart(39, 38, 5) + heart(-71, 15, 4.4) + heart(71, 15, 4.4), fill: a, stroke: INK, width: 1.6 },
      ],
    },
  }),

  'neck-sunny': (a, b) => scarf(a, b, false),
  'neck-rainbow': (a, b) => scarf(a, b, true),
  'neck-bowtie': (a, b) => {
    const bow = 'M-5 9C-16 -8 -32 -10 -36 -5C-40 6 -40 22 -36 30C-30 35 -14 28 -5 17ZM5 9C16 -8 32 -10 36 -5C40 6 40 22 36 30C30 35 14 28 5 17Z';
    return {
      band: { box: BAND_BOX, shapes: [{ d: THIN_BAND, fill: deep(a, 0.2), ...LINE }] },
      front: {
        box: NECK_BOX,
        shapes: [
          { d: bow, fill: a, ...LINE },
          { d: `${ellipse(-26, 4, 2.8)}${ellipse(-28, 19, 2.8)}${ellipse(-17, 13, 2.8)}${ellipse(26, 4, 2.8)}${ellipse(28, 19, 2.8)}${ellipse(17, 13, 2.8)}`, fill: b },
          { d: 'M-9 11Q-18 8 -24 10M9 11Q18 8 24 10', stroke: deep(a), width: 2.2 },
          { d: ellipse(0, 13, 8, 9), fill: b, ...LINE },
        ],
      },
    };
  },
  'neck-bell': (a, b) => {
    const bell = 'M0 14C10 14 14 22 14 30C14 40 8 44 0 44C-8 44 -14 40 -14 30C-14 22 -10 14 0 14Z';
    return {
      band: { box: BAND_BOX, shapes: [{ d: THIN_BAND, fill: a, ...LINE }, sewn(BAND_SEAM, '#ffe3d4')] },
      front: {
        box: NECK_BOX,
        shapes: [
          { d: bell, fill: b, ...LINE },
          { d: 'M-8 24Q-7 19 -2 18', stroke: '#ffffff', width: 3.4, alpha: 0.9 },
          { d: 'M-14 31Q0 35 14 31', stroke: deep(b, 0.45), width: 2.4 },
          { d: 'M0 36V43', stroke: INK, width: 3 },
          { d: ellipse(0, 36, 3.2), fill: INK },
        ],
      },
    };
  },
  'neck-cape': (a, b) => {
    const cape =
      'M-52 -4C-84 24 -104 62 -110 88C-98 98 -88 90 -76 94C-60 101 -52 92 -38 95C-22 99 -14 94 0 96C14 94 22 99 38 95C52 92 60 101 76 94C88 90 98 98 110 88C104 62 84 24 52 -4Z';
    return {
      back: {
        box: [-118, -14, 236, 120],
        shapes: [
          { d: cape, fill: a, ...LINE, width: 3.6 },
          { d: 'M-60 14C-78 38 -86 62 -90 88M60 14C78 38 86 62 90 88', stroke: deep(a, 0.4), width: 3 },
          sewn('M-101 82C-90 88 -84 81 -74 85M101 82C90 88 84 81 74 85', b, 2.2),
        ],
      },
      band: { box: BAND_BOX, shapes: [{ d: THIN_BAND, fill: a, ...LINE }, sewn(BAND_SEAM, b)] },
      front: {
        box: NECK_BOX,
        shapes: [
          { d: star(0, 17, 17, 0.56), fill: b, ...LINE },
          { d: star(0, 17, 9, 0.56), fill: pale(b, 0.55) },
        ],
      },
    };
  },
};

const RAINBOW = ['#e8606b', '#f4a259', '#ffd166', '#5fb98a', '#58aecb', '#9a86d6'];

function scarf(a: string, b: string, rainbow: boolean): AccessoryArt {
  const tail = 'M-12 -4H12L14 38Q0 43 -14 38Z';
  const across = (i: number) => `M${-60 + i * 20} -20h20v52h-20Z`;
  const down = (i: number) => `M-18 ${-6 + i * 8}h36v8h-36Z`;
  const paint = (cut: string, stripe: (i: number) => string): Shape[] =>
    rainbow
      ? RAINBOW.map((fill, i) => ({ d: stripe(i), fill, clip: cut }))
      : [{ d: [1, 3, 5].map(stripe).join(''), fill: b, clip: cut }];
  let ribs = '';
  for (let x = -54; x <= 54; x += 9) {
    const top = (1 - (x / 57) ** 2) * 22 - 13;
    ribs += `M${x} ${(top + 3).toFixed(1)}v13`;
  }
  return {
    dangle: {
      x: 24,
      y: 16,
      box: TAIL_BOX,
      shapes: [
        { d: 'M-12 38V46M-6 40V48M0 40.500V48.500M6 40V48M12 38V46', stroke: INK, width: 5.6 },
        { d: 'M-12 38V46M-6 40V48M0 40.500V48.500M6 40V48M12 38V46', stroke: rainbow ? RAINBOW[5] : a, width: 2.8 },
        { d: tail, fill: a },
        ...paint(tail, down),
        { d: tail, ...LINE },
        sewn('M-8 0V34M8 0V34', '#fffaf0', 1.6),
      ],
    },
    band: {
      box: BAND_BOX,
      shapes: [
        { d: BAND, fill: a },
        ...paint(BAND, across),
        { d: ribs, stroke: INK, width: 1.7, alpha: 0.24 },
        { d: BAND, ...LINE },
        sewn('M-53 -7C-40 8 -20 14 0 14C20 14 40 8 53 -7', '#fffaf0', 1.6),
      ],
    },
    front: {
      box: NECK_BOX,
      shapes: [
        { d: 'M12 5C18 -1 32 -1 37 6C41 14 38 25 32 29C24 32 14 30 11 24C8 17 8 10 12 5Z', fill: rainbow ? RAINBOW[0] : a, ...LINE },
        { d: 'M18 9Q25 14 22 25M31 8Q29 14 32 22', stroke: INK, width: 1.8, alpha: 0.4 },
      ],
    },
  };
}

const built = new Map<string, AccessoryArt>();

/** Glasses reach to the edge of the head they sit on, so they are built once per head width. */
function artOf(id: string, half = 78): AccessoryArt | null {
  const key = `${id} ${half}`;
  let art = built.get(key);
  if (!art) {
    const spec = getAccessorySpec(id);
    const build = BUILD[id];
    if (!spec || !build) return null;
    art = build(spec.primaryColor, spec.secondaryColor, half);
    built.set(key, art);
  }
  return art;
}

const FELT = { felt: true } as const;

export function drawHat(b: Brush, id: string | null, fit: PetFit, sway: number): void {
  const art = id ? artOf(id) : null;
  if (!art) return;
  b.push(fit.hat.x, fit.hat.y, sway, fit.hat.k);
  b.piece(id!, art.front.box, () => art.front.shapes, FELT);
  b.pop();
}

export function drawGlasses(b: Brush, id: string | null, { face }: PetFit): void {
  const half = Math.round(face.half / face.k);
  const art = id ? artOf(id, half) : null;
  if (!art) return;
  b.push(0, face.y, 0, face.k);
  b.piece(`${id} ${half}`, art.front.box, () => art.front.shapes);
  b.pop();
}

export function drawNeckwear(b: Brush, id: string | null, { neck }: PetFit, sway: number): void {
  const art = id ? artOf(id) : null;
  if (!art) return;
  const { dangle, band } = art;
  const k = Math.min(1.12, Math.max(0.9, neck.k));
  if (dangle) {
    b.push(dangle.x * k, neck.y + dangle.y * k, sway, k);
    b.piece(`${id} tail`, dangle.box, () => dangle.shapes, FELT);
    b.pop();
  }
  if (band) {
    b.push(0, neck.y, 0, neck.k, k);
    b.piece(`${id} band`, band.box, () => band.shapes, FELT);
    b.pop();
  }
  b.push(0, neck.y, 0, k);
  b.piece(id!, art.front.box, () => art.front.shapes, FELT);
  b.pop();
}

export function drawCape(b: Brush, id: string | null, fit: PetFit, sway: number): void {
  const art = id ? artOf(id) : null;
  if (!art?.back) return;
  const { back } = art;
  b.push(0, fit.neck.y, 0, 1 + sway, 1);
  b.piece(`${id} back`, back.box, () => back.shapes, { felt: true, rim: 'dark' });
  b.pop();
}

const FRAMES: Record<string, string> = {
  hat: '-54 -66 108 94',
  face: '-64 -38 128 78',
  neck: '-66 -28 132 96',
  'hat-flower': '-32 -30 92 60',
  'face-blush': '32 6 46 42',
  'neck-cape': '-116 -26 232 132',
};

/** The accessory on its own, for the wardrobe cards. A cream edge keeps dark frames readable on dark cards. */
export function accessorySvg(id: string): string {
  const art = artOf(id, 58);
  if (!art) return '';
  const { dangle, back, band } = art;
  const shapes = [
    ...(back ? back.shapes : []),
    ...(dangle ? placed(dangle.shapes, dangle.x, dangle.y) : []),
    ...(band ? band.shapes : []),
    ...art.front.shapes,
  ];
  const edge = shapes
    .filter((s) => s.alpha === undefined && !s.clip && !s.dash)
    .map(({ d, t, stroke, width }): Shape => ({ d, t, stroke: '#fffaf0', width: (stroke ? (width ?? 2.5) : 0) + 4.4 }));
  return svgOf([...edge, ...shapes], FRAMES[id] ?? FRAMES[id.slice(0, id.indexOf('-'))]);
}
