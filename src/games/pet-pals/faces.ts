import type { Box } from './brush';
import { INK, type PetParts } from './petParts';
import { ellipse, mix, type Shape } from './shapes';
import type { PetPalsState } from './types';

/** What a child reads on the face. Derived from the engine's mood and from what is still to do. */
export type Feeling =
  | 'happy'
  | 'joy'
  | 'tickled'
  | 'eager'
  | 'hungry'
  | 'messy'
  | 'chewing'
  | 'sneeze'
  | 'sleepy'
  | 'asleep'
  | 'brushing';

export function feelingOf(s: PetPalsState): Feeling {
  if (s.chewTimer > 0) return 'chewing';
  switch (s.mood) {
    case 'giggle':
      return 'tickled';
    case 'sparkle':
      return 'joy';
    case 'excited':
      return 'eager';
    case 'sneeze':
      return 'sneeze';
    case 'sleepy':
      return 'sleepy';
    case 'sleeping':
      return 'asleep';
    default:
      break;
  }
  if (s.station === 'care') return 'brushing';
  if (s.station === 'bento' && s.bentoPhase !== 'full') return 'hungry';
  if (s.station === 'bath' && s.dirtSpots.some((d) => d.progress < 1)) return 'messy';
  return 'happy';
}

type EyeKind = 'open' | 'wide' | 'smile' | 'shut' | 'squeeze' | 'half';

const EYES: Record<Feeling, EyeKind> = {
  happy: 'open',
  joy: 'smile',
  tickled: 'smile',
  eager: 'wide',
  hungry: 'wide',
  messy: 'open',
  chewing: 'smile',
  sneeze: 'squeeze',
  sleepy: 'half',
  asleep: 'shut',
  brushing: 'open',
};

export const EYES_BOX: Box = [-60, -80, 120, 70];
export const MOUTH_BOX: Box = [-64, -36, 128, 96];

export const eyeKind = (feeling: Feeling, blinking: boolean): EyeKind => {
  const kind = EYES[feeling];
  return blinking && (kind === 'open' || kind === 'wide') ? 'shut' : kind;
};

/** Open eyes follow the finger; closed ones stay put. */
export const eyesFollow = (kind: EyeKind): boolean => kind === 'open' || kind === 'wide' || kind === 'half';

function openEye(x: number, y: number, k: number, iris: string, ring: string | null): Shape[] {
  return [
    { d: ellipse(x, y, 11.5 * k, 13.5 * k), fill: '#2b1c19', ...(ring ? { stroke: ring, width: 2.4 } : {}) },
    { d: ellipse(x, y + 5 * k, 8.2 * k, 7 * k), fill: iris },
    { d: ellipse(x, y + 0.5 * k, 6.6 * k, 8 * k), fill: '#2b1c19' },
    { d: ellipse(x + 3.8 * k, y - 5.4 * k, 4.4 * k) + ellipse(x - 4.4 * k, y + 5.6 * k, 2.2 * k), fill: '#ffffff' },
  ];
}

export function eyeShapes(parts: PetParts, kind: EyeKind): Shape[] {
  const { x: ex, y: ey, iris, line, lid } = parts.eyes;
  const ring = line === parts.ink ? null : line;
  return [-1, 1].flatMap((side): Shape[] => {
    const x = ex * side;
    switch (kind) {
      case 'open':
        return openEye(x, ey, 1, iris, ring);
      case 'wide':
        return openEye(x, ey - 1, 1.14, iris, ring);
      case 'half': {
        // The lid arches and falls towards the cheek. One that sags in the middle reads as cross.
        const lidLine = `M${x - side * 14} ${ey - 2}Q${x} ${ey - 5} ${x + side * 14} ${ey + 4}`;
        return [
          ...openEye(x, ey, 1, iris, ring),
          { d: `${lidLine}V${ey - 13}Q${x} ${ey - 24} ${x - side * 14} ${ey - 13}Z`, fill: lid },
          { d: lidLine, stroke: line, width: 4.2 },
        ];
      }
      case 'smile':
        return [{ d: `M${x - 11} ${ey + 4}Q${x} ${ey - 13} ${x + 11} ${ey + 4}`, stroke: line, width: 5 }];
      case 'shut':
        return [
          {
            d: `M${x - 11} ${ey - 1}Q${x} ${ey + 10} ${x + 11} ${ey - 1}M${x + side * 9} ${ey + 3}l${side * 5} 3`,
            stroke: line,
            width: 4.4,
          },
        ];
      case 'squeeze':
        return [{ d: `M${x + side * 10} ${ey - 9}L${x - side * 7} ${ey}L${x + side * 10} ${ey + 9}`, stroke: line, width: 5 }];
    }
  });
}

export function browShapes(parts: PetParts, feeling: Feeling): Shape[] {
  const { x: ex, y: ey } = parts.eyes;
  const line = (inner: number, outer: number, lift: number): Shape => ({
    d: [-1, 1]
      .map((s) => `M${s * (ex - 8)} ${ey + inner}Q${s * ex} ${ey + (inner + outer) / 2 - lift} ${s * (ex + 9)} ${ey + outer}`)
      .join(''),
    stroke: parts.brow,
    width: 4.2,
  });
  if (feeling === 'messy') return [line(-25, -18, 1)];
  if (feeling === 'hungry') return [line(-26, -23, 4)];
  if (feeling === 'eager') return [line(-24, -23, 5)];
  if (feeling === 'sneeze') return [line(-15, -21, 1)];
  return [];
}

const THROAT = '#8c2f3d';
const TONGUE = '#f2858f';
const TOOTH = '#fffdf6';

const tongueIn = (mouth: string, x: number, y: number, rx: number, ry: number): Shape => ({
  d: ellipse(x, y, rx, ry),
  fill: TONGUE,
  clip: mouth,
});

const GRIN = 'M-15 -11Q0 -6 15 -11C16 2 9 11 0 11C-9 11 -16 2 -15 -11Z';
const YAWN = 'M0 -12C8 -12 11 -4 10 3C9 10 5 13 0 13C-5 13 -9 10 -10 3C-11 -4 -8 -12 0 -12Z';

function muzzleMouth(parts: PetParts, feeling: Feeling, frame: number): Shape[] {
  const line = { stroke: parts.ink === '#3a2c28' ? INK : parts.ink, width: 3.4 };
  const lip = `M0 -17V-11M-12 -12Q-6 -3 0 -11Q6 -3 12 -12`;
  const front: Shape = { d: 'M-5.500 -8H5.500V-1.500Q5.500 1 3 1H-3Q-5.500 1 -5.500 -1.500ZM0 -8V0', fill: TOOTH, stroke: line.stroke, width: 1.8 };
  const teeth = parts.teeth === 'front';
  switch (feeling) {
    case 'joy':
    case 'tickled':
    case 'eager':
      return [
        { d: GRIN, fill: THROAT },
        tongueIn(GRIN, 0, 9, 10, 7),
        ...(teeth ? [{ d: 'M-5 -8.500H5V-2Q5 0 3 0H-3Q-5 0 -5 -2Z', fill: TOOTH }] : []),
        { d: GRIN, ...line },
      ];
    case 'hungry':
      return [
        { d: lip, ...line },
        { d: 'M2 -8C3 0 3 9 10 10C17 10 17 1 13 -8Q8 -4 2 -8Z', fill: TONGUE, stroke: mix(TONGUE, INK, 0.45), width: 2 },
        { d: 'M9 -4V4', stroke: mix(TONGUE, INK, 0.35), width: 1.8 },
      ];
    case 'messy':
      return [{ d: 'M0 -17V-11M-13 -3Q-8 -10 -3 -5T6 -5T14 -4', ...line }];
    case 'chewing':
      return [
        { d: frame ? 'M0 -17V-11M-13 -7Q-7 0 -1 -6T13 -9' : 'M0 -17V-11M-13 -9Q-6 -1 1 -6T13 -7', ...line },
        { d: ellipse(frame ? 17 : -17, 0, 2.4) + ellipse(frame ? 12 : -13, 5, 1.7), fill: '#c98d4e' },
      ];
    case 'sneeze':
      return [{ d: 'M-7 -4Q-4 -10 0 -8Q5 -11 7 -4Q8 4 0 4Q-8 4 -7 -4Z', fill: THROAT, ...line }];
    case 'sleepy':
      return frame ? [{ d: YAWN, fill: THROAT }, tongueIn(YAWN, 0, 12, 8, 6), { d: YAWN, ...line }] : [{ d: 'M0 -17V-11M-7 -9Q0 -4 7 -9', ...line }];
    case 'asleep':
      return [{ d: 'M0 -17V-11M-7 -10Q0 -5 7 -10', ...line }];
    case 'brushing':
      return [];
    case 'happy':
      return [
        ...(teeth ? [front] : []),
        ...(parts.teeth === 'pant'
          ? [
              { d: 'M-7 -7C-8 4 -5 11 0 11C5 11 8 4 7 -7Q3 -4 0 -9Q-3 -4 -7 -7Z', fill: TONGUE, stroke: mix(TONGUE, INK, 0.45), width: 2 },
              { d: 'M0 -5V4', stroke: mix(TONGUE, INK, 0.35), width: 1.8 },
            ]
          : []),
        { d: lip, ...line },
      ];
  }
}

const BILL = '#f8961e';
const BILL_LIT = '#ffb347';
const BILL_INK = '#8f3d12';
const BILL_TOP = 'M0 -34C10 -34 15 -28 20 -23C28 -20 36 -20 36 -14C35 -7 20 -5 0 -5C-20 -5 -35 -7 -36 -14C-36 -20 -28 -20 -20 -23C-15 -28 -10 -34 0 -34Z';

function billMouth(feeling: Feeling, frame: number): Shape[] {
  const open =
    feeling === 'joy' || feeling === 'tickled' || feeling === 'eager'
      ? 14
      : feeling === 'hungry'
        ? 11
        : feeling === 'sneeze'
          ? 8
          : feeling === 'chewing'
            ? frame * 6
            : feeling === 'sleepy'
              ? frame * 13
              : 0;
  const jaw = `M-24 -12C-20 ${open} -10 ${open + 4} 0 ${open + 4}C10 ${open + 4} 20 ${open} 24 -12Z`;
  const under: Shape[] = open
    ? [
        { d: jaw, fill: THROAT },
        { d: ellipse(0, open + 2, 11, 8), fill: TONGUE, clip: jaw },
        { d: `M-24 -12C-20 ${open} -10 ${open + 4} 0 ${open + 4}C10 ${open + 4} 20 ${open} 24 -12`, stroke: BILL_INK, width: 6.5 },
        { d: `M-24 -12C-20 ${open} -10 ${open + 4} 0 ${open + 4}C10 ${open + 4} 20 ${open} 24 -12`, stroke: BILL, width: 2.5 },
      ]
    : [{ d: 'M-17 -9C-12 1 12 1 17 -9Z', fill: BILL, stroke: BILL_INK, width: 3 }];
  const corner = feeling === 'messy' ? 'M-26 -9Q-13 -16 0 -11Q13 -16 26 -9' : 'M-28 -15Q-15 -7 0 -12Q15 -7 28 -15';
  return [
    ...under,
    { d: BILL_TOP, fill: BILL, stroke: BILL_INK, width: 3.2 },
    { d: 'M0 -30C7 -30 11 -26 15 -21C6 -18 -8 -18 -17 -21C-11 -26 -7 -30 0 -30Z', fill: BILL_LIT },
    { d: 'M-6 -25V-22M6 -25V-22', stroke: BILL_INK, width: 2.4 },
    { d: corner, stroke: BILL_INK, width: 2.2 },
    ...(feeling === 'hungry'
      ? [{ d: 'M8 -5C8 5 10 12 16 12C22 11 22 2 19 -5Z', fill: TONGUE, stroke: mix(TONGUE, INK, 0.45), width: 2 }]
      : []),
    ...(feeling === 'chewing' ? [{ d: ellipse(frame ? 38 : -38, -4, 2.4) + ellipse(frame ? 33 : -33, 3, 1.8), fill: '#c98d4e' }] : []),
  ];
}

const WIDE = 'M-50 4C-34 -7 -16 -4 0 -1C16 -4 34 -7 50 4C58 20 48 40 34 49C22 56 -22 56 -34 49C-48 40 -58 20 -50 4Z';

/** The dentist mouth. The rows leave a gap at the height where the engine puts the sugar bugs. */
export function toothMouth(parts: PetParts, clean: boolean): Shape[] {
  const enamel = clean ? '#ffffff' : '#fff0c2';
  const edge = clean ? '#a9bccb' : '#c9a35c';
  const tooth = (x: number, y: number, w: number, h: number, up: boolean, sharp: boolean): string =>
    up
      ? sharp
        ? `M${x} ${y}H${x + w}L${x + w * 0.68} ${y + h - 2}Q${x + w * 0.5} ${y + h + 3} ${x + w * 0.32} ${y + h - 2}Z`
        : `M${x} ${y}H${x + w}V${y + h - 5}Q${x + w} ${y + h} ${x + w - 5} ${y + h}H${x + 5}Q${x} ${y + h} ${x} ${y + h - 5}Z`
      : `M${x} ${y + h}H${x + w}V${y + 5}Q${x + w} ${y} ${x + w - 5} ${y}H${x + 5}Q${x} ${y} ${x} ${y + 5}Z`;
  const front = parts.teeth === 'front';
  const top = [-47, -28.5, -10, 8.5, 28].map((x, i) =>
    tooth(x, -7, 18.5, front && (i === 2) ? 25 : [20, 21, 22, 21, 20][i], true, !front && !parts.bill && (i === 1 || i === 3))
  );
  const low = [-37, -18.5, 0, 18.5].map((x) => tooth(x, 36, 18.5, 24, false, false));
  const lip = parts.bill
    ? [
        { d: WIDE, stroke: BILL_INK, width: 16 },
        { d: WIDE, stroke: BILL, width: 10 },
      ]
    : [];
  return [
    ...lip,
    { d: WIDE, fill: THROAT },
    { d: ellipse(0, 42, 32, 15), fill: TONGUE, clip: WIDE },
    { d: top.join('') + low.join(''), fill: enamel, stroke: edge, width: 2, clip: WIDE },
    { d: WIDE, stroke: parts.bill ? BILL_INK : INK, width: parts.bill ? 2.4 : 4 },
    ...(parts.bill
      ? [
          { d: 'M0 -34C12 -34 18 -26 26 -19C16 -10 -16 -10 -26 -19C-18 -26 -12 -34 0 -34Z', fill: BILL, stroke: BILL_INK, width: 3.2 },
          { d: 'M-6 -25V-22M6 -25V-22', stroke: BILL_INK, width: 2.4 },
        ]
      : []),
  ];
}

export const mouthShapes = (parts: PetParts, feeling: Feeling, frame: number): Shape[] =>
  parts.bill ? billMouth(feeling, frame) : muzzleMouth(parts, feeling, frame);
