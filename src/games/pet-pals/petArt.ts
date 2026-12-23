import type { PetEquippedAccessories, PetId } from '../../core/types';
import { drawCape, drawGlasses, drawHat, drawNeckwear } from './accessoryArt';
import { RIM, ShapeBrush, type Box, type Brush } from './brush';
import { browShapes, eyeKind, eyeShapes, eyesFollow, EYES_BOX, MOUTH_BOX, mouthShapes, toothMouth, type Feeling } from './faces';
import { BASE_BOX, FLUFF_BOX, petParts, type Limb, type PetParts } from './petParts';
import { ellipse, type Shape } from './shapes';

export interface PetPose {
  petId: PetId;
  feeling: Feeling;
  blinking: boolean;
  /** Where the eyes point, in stage units from straight ahead. */
  gazeX: number;
  gazeY: number;
  /** Seconds for the idle movements; 0 holds the pet still. */
  time: number;
  /** Seconds for movements that answer the child, such as chewing. */
  beat: number;
  wetness: number;
  fluffiness: number;
  /** Set at the tooth-brushing station: the mouth stays wide open and the paws stay out of it. */
  teeth: 'clean' | 'dirty' | null;
  equipped: PetEquippedAccessories;
}

const LINE = 8;
const RIM_LINE = 13;
const FELT = { felt: true } as const;
const SHADOW_BOX: Box = [-100, 90, 200, 42];
const PUFF_R = 26;
const PUFF = ellipse(0, 0, PUFF_R);
const PUFF_BOX: Box = [-27, -27, 54, 54];

function limb(b: Brush, key: string, part: Limb, turn: number, ink: string, line = LINE): void {
  b.push(part.at[0], part.at[1], part.mirror ? -turn : turn, part.mirror ? -1 : 1, 1);
  b.edge(part.d, ink, line);
  b.piece(key, part.box, () => part.shapes, FELT);
  b.pop();
}

function limbEdge(b: Brush, part: Limb, turn: number, color: string, width: number): void {
  b.push(part.at[0], part.at[1], part.mirror ? -turn : turn, part.mirror ? -1 : 1, 1);
  b.edge(part.d, color, width);
  b.pop();
}

/** Arm turn: 0 hangs down, negative swings the paw inwards and up. */
function armTurn(id: PetId, feeling: Feeling, time: number, beat: number): number {
  switch (feeling) {
    case 'brushing':
      return 0.06;
    case 'tickled':
      return -2.25 + Math.sin(beat * 17) * 0.16;
    case 'joy':
    case 'eager':
      return 2.15 + Math.sin(beat * 9) * 0.18;
    case 'chewing':
      return -2.2 + Math.sin(beat * 18) * 0.06;
    case 'hungry':
      return -0.95 + Math.sin(time * 3) * 0.08;
    case 'sneeze':
      return -2.35;
    default:
      return (id === 'pipi' ? -0.8 : id === 'dodo' ? 0.1 : -0.16) + Math.sin(time * 2.7) * 0.03;
  }
}

const TAIL_WAG: Record<PetId, readonly [speed: number, reach: number]> = {
  mochi: [2.6, 0.14],
  bobo: [9, 0.26],
  lulu: [5, 0.06],
  pipi: [0, 0],
  koko: [0, 0],
  dodo: [6, 0.12],
};

function wetShapes(parts: PetParts): Shape[] {
  const drop = (x: number, y: number, r: number) =>
    `M${x} ${y - r * 1.7}C${x + r * 0.5} ${y - r * 0.7} ${x + r} ${y - r * 0.2} ${x + r} ${y + r * 0.3}A${r} ${r} 0 0 1 ${x - r} ${y + r * 0.3}C${x - r} ${y - r * 0.2} ${x - r * 0.5} ${y - r * 0.7} ${x} ${y - r * 1.7}Z`;
  return [
    { d: parts.body, fill: '#3f7d9c', alpha: 0.07 },
    {
      d: 'M-30 -106C-32 -88 -26 -78 -34 -66C-24 -70 -18 -80 -18 -90C-16 -78 -14 -70 -8 -64C-6 -74 -6 -84 -4 -92C0 -80 4 -72 12 -66C12 -78 12 -86 14 -94C18 -82 26 -76 36 -72C30 -84 30 -96 28 -106Z',
      fill: parts.ink,
      alpha: 0.42,
      clip: parts.body,
    },
    {
      d: 'M-70 34q-4 10 0 18M-58 44q-4 12 1 20M70 34q4 10 0 18M58 44q4 12 -1 20M-84 -34q-2 8 1 14M84 -34q2 8 -1 14',
      stroke: parts.ink,
      width: 2.6,
      alpha: 0.4,
      clip: parts.body,
    },
    {
      d: drop(-62, -60, 5) + drop(50, -72, 4.4) + drop(74, -36, 5) + drop(-78, -8, 4.4) + drop(-40, 42, 4.6) + drop(46, 52, 5),
      fill: '#8fdcf5',
      stroke: '#3f8fb0',
      width: 1.8,
    },
  ];
}

/**
 * The one drawing of a pet, around the engine's pet position. Playfield, wardrobe, polaroid,
 * pet chips and hub card all call it.
 */
export function drawPet(b: Brush, pose: PetPose): void {
  const { petId, feeling, equipped, time, beat, teeth } = pose;
  const parts = petParts(petId);
  const { ink, fit } = parts;
  const [wagSpeed, wagReach] = TAIL_WAG[petId];
  const wag = Math.sin(time * wagSpeed) * wagReach;
  const droop = pose.wetness * 0.22 + (feeling === 'messy' || feeling === 'sleepy' || feeling === 'asleep' ? 0.12 : 0);
  const earTurn = -(Math.sin(time * 3.4) * 0.05) - droop;
  const earFall = -earTurn - 0.06;
  const wiggle = feeling === 'tickled' ? Math.sin(beat * 21) * 0.022 : 0;
  const fluff = pose.fluffiness > 0.06 ? 0.9 + pose.fluffiness * 0.1 : 0;
  const [leftEar, rightEar] = parts.ears;

  b.piece('shadow', SHADOW_BOX, () => [
    { d: ellipse(0, 110, 92, 17), fill: '#3a1f18', alpha: 0.1 },
    { d: ellipse(0, 110, 76, 12), fill: '#3a1f18', alpha: 0.13 },
  ]);
  b.push(0, 0, wiggle);

  drawCape(b, equipped.neck, fit, Math.sin(time * 2.4) * 0.03);
  if (parts.tail) {
    if (b.dark) limbEdge(b, parts.tail, wag, RIM, RIM_LINE);
    limb(b, `${petId} tail`, parts.tail, wag, ink);
  }

  const hatHidesTuft = petId === 'dodo' && equipped.hat !== null && equipped.hat !== 'hat-flower';
  const ears = hatHidesTuft ? [] : leftEar === rightEar ? [leftEar] : parts.ears;
  const armSwing = armTurn(petId, teeth ? 'brushing' : feeling, time, beat);
  const chew = feeling === 'chewing' ? Math.sin(beat * 18) : 0;
  const puffs = (paint: () => void) => {
    if (feeling !== 'chewing') return;
    for (const side of [-1, 1]) {
      b.push(side * parts.puff.x, parts.puff.y, 0, (parts.puff.r / PUFF_R) * (1 + side * chew * 0.14));
      paint();
      b.pop();
    }
  };

  // Outlines first, then the felt: ears, cheeks, fur and body read as one cut-out.
  const outline = (color: string, width: number, limbs: boolean) => {
    if (limbs) for (const arm of parts.arms) limbEdge(b, arm, armSwing, color, width);
    if (limbs || !parts.earsInFront) {
      for (const ear of ears) limbEdge(b, ear, parts.earsInFront ? earFall : earTurn, color, width);
    }
    puffs(() => b.edge(PUFF, color, (width * PUFF_R) / parts.puff.r));
    if (fluff) {
      b.push(0, 0, 0, fluff);
      b.edge(parts.fluff.outline, color, width);
      b.pop();
    }
    b.edge(parts.outline, color, width);
  };
  if (b.dark) outline(RIM, RIM_LINE, true);
  outline(ink, LINE, false);

  if (!parts.earsInFront) {
    for (const ear of ears) {
      b.push(ear.at[0], ear.at[1], ear.mirror ? -earTurn : earTurn, ear.mirror ? -1 : 1, 1);
      b.piece(`${petId} ear ${ear === leftEar ? 'l' : 'r'}`, ear.box, () => ear.shapes, FELT);
      b.pop();
    }
  }
  puffs(() => b.piece(`${petId} puff`, PUFF_BOX, () => [{ d: PUFF, fill: parts.puff.fill }], FELT));
  if (fluff) {
    b.push(0, 0, 0, fluff);
    b.piece(`${petId} fluff`, FLUFF_BOX, () => parts.fluff.shapes, FELT);
    b.pop();
  }
  b.piece(`${petId} base`, BASE_BOX, () => parts.base, FELT);

  if (pose.wetness > 0.04) {
    b.push(0, 0);
    b.fade(Math.min(1, pose.wetness * 1.2));
    b.piece(`${petId} wet`, BASE_BOX, () => wetShapes(parts));
    b.pop();
  }

  if (teeth) {
    b.piece(`${petId} teeth ${teeth}`, MOUTH_BOX, () => toothMouth(parts, teeth === 'clean'));
  } else {
    const frame = feeling === 'chewing' ? (Math.sin(beat * 18) > 0 ? 1 : 0) : feeling === 'sleepy' ? (Math.sin(time * 1.1) > 0.35 ? 1 : 0) : 0;
    b.piece(`${petId} mouth ${feeling} ${frame}`, MOUTH_BOX, () => mouthShapes(parts, feeling, frame));
  }

  const eyes = eyeKind(feeling, pose.blinking);
  if (eyesFollow(eyes)) {
    b.push(pose.gazeX, pose.gazeY);
    b.piece(`${petId} eyes ${eyes}`, EYES_BOX, () => eyeShapes(parts, eyes));
    b.pop();
  } else {
    b.piece(`${petId} eyes ${eyes}`, EYES_BOX, () => eyeShapes(parts, eyes));
  }
  if (feeling === 'messy' || feeling === 'hungry' || feeling === 'eager' || feeling === 'sneeze') {
    b.piece(`${petId} brows ${feeling}`, EYES_BOX, () => browShapes(parts, feeling));
  }

  drawNeckwear(b, equipped.neck, fit, Math.sin(time * 3) * 0.07);
  for (const arm of parts.arms) limb(b, `${petId} arm`, arm, armSwing, ink, 6);

  drawGlasses(b, equipped.face, fit);
  if (parts.earsInFront) {
    for (const ear of ears) limb(b, `${petId} ear`, ear, earFall, ink);
  }
  drawHat(b, equipped.hat, fit, Math.sin(time * 2.5) * 0.02);
  b.pop();
}

const BARE: PetEquippedAccessories = { hat: null, face: null, neck: null };

export function petShapes(petId: PetId, feeling: Feeling = 'happy', more: Partial<PetPose> = {}): Shape[] {
  const brush = new ShapeBrush();
  drawPet(brush, {
    petId,
    feeling,
    blinking: false,
    gazeX: 0,
    gazeY: 0,
    time: 0,
    beat: 0,
    wetness: 0,
    fluffiness: 0,
    teeth: null,
    equipped: BARE,
    ...more,
  });
  return brush.shapes;
}

/** The square around each head, ears included. */
export const FACE_BOX: Record<PetId, Box> = {
  mochi: [-104, -142, 208, 208],
  bobo: [-108, -134, 216, 216],
  lulu: [-116, -186, 232, 232],
  pipi: [-108, -132, 216, 216],
  koko: [-104, -134, 208, 208],
  dodo: [-104, -150, 208, 208],
};
