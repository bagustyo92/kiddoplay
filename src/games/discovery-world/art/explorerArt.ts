import type { DiscoveryAvatarGender } from '../../../core/types';
import type { DiscoveryAvatarMood, DiscoveryAvatarZoneMode } from '../types';
import { c, e, g, l, p, r } from './pen';

/** Colours and face of the child explorer, shared by the 3D figure, its badge and the hub card. */
export const SKIN = '#F6C7A0';
export const SKIN_SHADE = '#E3A67C';
const SKIN_EDGE = '#8E5232';
export const HAIR: Record<DiscoveryAvatarGender, { base: string; shine: string; edge: string }> = {
  boy: { base: '#4B2F20', shine: '#6E4932', edge: '#2A170D' },
  girl: { base: '#6B3E23', shine: '#8F5B38', edge: '#3B1F0F' },
};
export const BOW = '#E4573D';

export type OutfitLook = 'explorer' | 'space' | 'construction' | 'rainbow' | 'galaxy' | 'neon';

export interface OutfitPalette {
  torso: string;
  sleeve: string;
  trim: string;
  pants: string;
  badge: string;
  shoe: string;
}

export const OUTFITS: Record<OutfitLook, OutfitPalette> = {
  explorer: { torso: '#D9B27A', sleeve: '#3C8F98', trim: '#E4573D', pants: '#4A5A66', badge: '#F2B544', shoe: '#A65A32' },
  space: { torso: '#F4F6F8', sleeve: '#E3E9EE', trim: '#1F87B8', pants: '#EDF1F4', badge: '#F0833A', shoe: '#1F87B8' },
  construction: { torso: '#F7B52C', sleeve: '#3372C4', trim: '#F26B2B', pants: '#2A4B8C', badge: '#F9EFA6', shoe: '#7A431D' },
  rainbow: { torso: '#FBFBF7', sleeve: '#F07AA8', trim: '#3BA7D4', pants: '#5964C8', badge: '#F6C534', shoe: '#E4573D' },
  galaxy: { torso: '#4238A8', sleeve: '#5E5BD0', trim: '#2FC3DC', pants: '#2F2A7E', badge: '#F7D94C', shoe: '#2FC3DC' },
  neon: { torso: '#86C41F', sleeve: '#F2782E', trim: '#F5F0A0', pants: '#3A4654', badge: '#3BA7D4', shoe: '#E4573D' },
};

export function outfitLook(zoneMode: DiscoveryAvatarZoneMode, outfitId: string): OutfitLook {
  if (outfitId === 'outfit-rainbow-lab') return 'rainbow';
  if (outfitId === 'outfit-galaxy-suit') return 'galaxy';
  if (outfitId === 'outfit-neon-vest') return 'neon';
  if (zoneMode === 'space') return 'space';
  if (zoneMode === 'construction') return 'construction';
  return 'explorer';
}

export interface BotPalette {
  shell: string;
  accent: string;
  glow: string;
  edge: string;
}

const BOTS: Record<string, BotPalette> = {
  'default-buddy': { shell: '#2E9BC6', accent: '#F4F8FA', glow: '#7CE4F2', edge: '#14506B' },
  'buddy-mint-bot': { shell: '#35B98A', accent: '#F0FAF5', glow: '#A9F2CF', edge: '#14614A' },
  'buddy-sunny-bot': { shell: '#F2B033', accent: '#FFF8E6', glow: '#FFE38A', edge: '#875808' },
  'buddy-star-bot': { shell: '#8A55D6', accent: '#FBE27A', glow: '#FFF0A0', edge: '#452380' },
};
export const botPalette = (id: string): BotPalette => BOTS[id] ?? BOTS['default-buddy'];

interface FaceStroke {
  d: string;
  fill?: string;
  stroke?: string;
  w?: number;
  a?: number;
}

const INK = '#33201A';
const oval = (x: number, y: number, rx: number, ry: number): string =>
  `M${x - rx} ${y} A${rx} ${ry} 0 1 0 ${x + rx} ${y} A${rx} ${ry} 0 1 0 ${x - rx} ${y} Z`;

const openEye = (x: number, y: number, size: number): FaceStroke[] => [
  { d: oval(x, y, 17 * size, 20 * size), fill: INK },
  { d: oval(x, y + 6 * size, 11 * size, 10 * size), fill: '#7A4A2C' },
  { d: oval(x, y + 1 * size, 9 * size, 11 * size), fill: INK },
  { d: oval(x - 5 * size, y - 7 * size, 6 * size, 6.6 * size), fill: '#FFFFFF' },
  { d: oval(x + 6 * size, y + 7 * size, 3 * size, 3 * size), fill: '#FFFFFF', a: 0.85 },
];
const brow = (x: number, y: number, tilt: number): FaceStroke => ({
  d: `M${x - 15} ${y + 4 + tilt} Q${x} ${y - 7} ${x + 15} ${y + 4 - tilt}`,
  stroke: '#4B2F20',
  w: 7,
});

const EYES: Record<DiscoveryAvatarMood, FaceStroke[]> = {
  happy: [...openEye(86, 118, 1), ...openEye(170, 118, 1), brow(84, 82, 2), brow(172, 82, -2)],
  excited: [...openEye(86, 116, 1.16), ...openEye(170, 116, 1.16), brow(84, 74, 2), brow(172, 74, -2)],
  oops: [...openEye(86, 118, 1.06), ...openEye(170, 118, 1.06), brow(84, 82, 8), brow(172, 82, -8)],
  sleepy: [
    { d: 'M66 118 Q86 134 106 118', stroke: INK, w: 7.5 },
    { d: 'M150 118 Q170 134 190 118', stroke: INK, w: 7.5 },
    brow(84, 94, 2),
    brow(172, 94, -2),
  ],
  chew: [
    { d: 'M66 124 Q86 102 106 124', stroke: INK, w: 8 },
    { d: 'M150 124 Q170 102 190 124', stroke: INK, w: 8 },
    brow(84, 84, 2),
    brow(172, 84, -2),
  ],
};

const MOUTHS: Record<DiscoveryAvatarMood, FaceStroke[]> = {
  happy: [{ d: 'M104 166 Q128 192 152 166', stroke: INK, w: 7 }],
  excited: [
    { d: 'M98 164 Q128 158 158 164 Q154 204 128 204 Q102 204 98 164 Z', fill: '#8E2A25', stroke: INK, w: 5 },
    { d: 'M108 190 Q128 176 148 190 Q142 202 128 202 Q114 202 108 190 Z', fill: '#F08080' },
    { d: 'M102 166 Q128 161 154 166 L152 175 Q128 171 104 175 Z', fill: '#FFFFFF' },
  ],
  oops: [{ d: oval(128, 180, 12, 14), fill: '#8E2A25', stroke: INK, w: 5 }],
  sleepy: [{ d: oval(128, 176, 8, 7), fill: '#8E2A25', stroke: INK, w: 4.5 }],
  chew: [{ d: 'M102 170 Q115 184 128 172 Q141 184 154 170', stroke: INK, w: 7 }],
};

const cheeks = (mood: DiscoveryAvatarMood): FaceStroke[] => {
  const a = mood === 'excited' || mood === 'chew' ? 0.62 : 0.46;
  return [
    { d: oval(56, 156, 24, 17), fill: '#F08573', a },
    { d: oval(200, 156, 24, 17), fill: '#F08573', a },
  ];
};
const NOSE: FaceStroke[] = [
  { d: 'M119 146 Q128 154 137 146', stroke: SKIN_SHADE, w: 6.5 },
];

export const faceStrokes = (mood: DiscoveryAvatarMood, mouth = true): FaceStroke[] => [
  ...cheeks(mood),
  ...EYES[mood],
  ...NOSE,
  ...(mouth ? MOUTHS[mood] : []),
];

/** Draws the face on a 256 by 256 see-through square. */
export function paintFace(ctx: CanvasRenderingContext2D, mood: DiscoveryAvatarMood, mouth = true): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of faceStrokes(mood, mouth)) {
    const path = new Path2D(s.d);
    ctx.globalAlpha = s.a ?? 1;
    if (s.fill) {
      ctx.fillStyle = s.fill;
      ctx.fill(path);
    }
    if (s.stroke) {
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = s.w ?? 5;
      ctx.stroke(path);
    }
  }
  ctx.globalAlpha = 1;
}

const faceSvg = (mood: DiscoveryAvatarMood): string =>
  faceStrokes(mood)
    .map(
      (s) =>
        `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.w ?? 5}"` : ''}${s.a ? ` opacity="${s.a}"` : ''}/>`
    )
    .join('');

/** Head of the explorer, centred on 0,0 with radius 20. */
function explorerHeadSvg(gender: DiscoveryAvatarGender, mood: DiscoveryAvatarMood = 'happy'): string {
  const h = HAIR[gender];
  const back =
    gender === 'girl'
      ? c(-19.5, -9, 7.6, h.base, h.edge, 1.8) + c(19.5, -9, 7.6, h.base, h.edge, 1.8) +
        l('M-22 -13 Q-19 -14.5 -16.6 -13 M22 -13 Q19 -14.5 16.6 -13', h.shine, 1.8)
      : '';
  const fringe =
    gender === 'girl'
      ? 'M-19.6 2 C-22 -14 -12 -22 0 -22 C12 -22 22 -14 19.6 2 C18.4 -4 16 -7.4 12.4 -9 C9 -7.4 3 -8 0 -11.4 C-3 -8 -9 -7.4 -12.4 -9 C-16 -7.4 -18.4 -4 -19.6 2 Z'
      : 'M-19.8 1 C-22 -13 -13 -21.6 -3 -21.8 C-1 -25.4 5 -26 8.4 -23.4 C7 -22.6 6.4 -21.8 6.4 -21 C16 -19 22 -11 19.8 1 C18.8 -4 17.4 -7 14.8 -9.4 C11 -6.4 5 -6.6 1.6 -9 C-3 -5.4 -10 -5.8 -13.6 -9 C-17 -7 -18.8 -3.4 -19.8 1 Z';
  return (
    back +
    e(-19.6, 2, 3.6, 4.4, SKIN, SKIN_EDGE, 1.6) +
    e(19.6, 2, 3.6, 4.4, SKIN, SKIN_EDGE, 1.6) +
    c(0, 0, 19.6, SKIN, SKIN_EDGE, 1.8) +
    g('translate(-17.4 -16.4) scale(.136)', faceSvg(mood)) +
    p(fringe, h.base, h.edge, 1.8) +
    l(gender === 'girl' ? 'M-12 -15.4 Q-7 -18.6 -2 -18.4' : 'M-13.4 -14 Q-8.6 -18 -3 -18', h.shine, 2.2) +
    (gender === 'girl'
      ? [-1, 1]
          .map((side) =>
            g(`translate(${side * 14.6} -13.4) rotate(${side * 28})`, p('M0 0 L-5 -3.6 V3.6 Z M0 0 L5 -3.6 V3.6 Z', BOW, '#8C2A1A', 1.4), c(0, 0, 1.8, BOW, '#8C2A1A', 1.2))
          )
          .join('')
      : '')
  );
}

/** Head and shoulders, centred on the head, in the everyday explorer clothes. */
export function explorerBustSvg(gender: DiscoveryAvatarGender, mood: DiscoveryAvatarMood = 'happy'): string {
  const o = OUTFITS.explorer;
  return (
    p('M-19 34 C-19 23 -12 18.6 0 18.6 C12 18.6 19 23 19 34 Z', o.sleeve, '#1D4F56', 1.8) +
    p('M-11.4 34 V20.4 L-6 19 L0 25 L6 19 L11.4 20.4 V34 Z', o.torso, '#7E5A27', 1.6) +
    p('M-7.4 18.6 L0 26.4 L7.4 18.6 L5.6 23.4 L2 25.8 L3.6 31 L0 28.6 L-3.6 31 L-2 25.8 L-5.6 23.4 Z', o.trim, '#8C2A1A', 1.4) +
    explorerHeadSvg(gender, mood)
  );
}

/** The little helper robot, centred on its body with radius 14. */
export function botSvg(id: string): string {
  const b = botPalette(id);
  return (
    l('M0 -13 V-19', b.edge, 2.6) +
    c(0, -21, 3.4, b.glow, b.edge, 1.8) +
    r(-20, -4, 7, 11, 3, b.accent, b.edge, 1.8) +
    r(13, -4, 7, 11, 3, b.accent, b.edge, 1.8) +
    c(0, 0, 14.4, b.shell, b.edge, 2) +
    r(-10.4, -7, 20.8, 11, 5, '#1E2E38', b.edge, 1.6) +
    e(-4.8, -1.6, 2.4, 3, b.glow) +
    e(4.8, -1.6, 2.4, 3, b.glow) +
    l('M-10.6 8.6 Q0 13 10.6 8.6', b.accent, 2.4) +
    l('M-9 -9.6 Q-5 -12 -1.4 -12', 'rgba(255,255,255,.6)', 1.8)
  );
}
