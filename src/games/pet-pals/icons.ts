import { itemShapes } from './itemArt';
import { INK } from './petParts';
import { petShapes } from './petArt';
import { box, ellipse, heart, placed, shapesToSvg, star, type Shape } from './shapes';

const control = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;

const SPEAKER =
  '<path d="M4.4 12h4.400l6.800-5.800c1-.9 2.600-.2 2.600 1.200v17.200c0 1.400-1.600 2.100-2.600 1.200L8.800 20H4.400A2.200 2.200 0 0 1 2.200 17.800v-3.600A2.200 2.200 0 0 1 4.400 12Z" fill="currentColor"/>';

/** Silhouettes in the button's own text colour, on a 32 unit square. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.200 4.200a2.800 2.800 0 0 1 3.600 0L28 13.200c1.600 1.400.7 3.900-1.400 3.900H26v7.700a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3v-7.700h-.6C3.300 17.100 2.400 14.600 4 13.200Z" fill="currentColor"/><path d="M16 24.200c-3.300-2.200-4.700-3.900-4.700-5.700 0-2.500 3.300-3.200 4.700-.8 1.400-2.400 4.700-1.700 4.700.8 0 1.800-1.400 3.500-4.700 5.700Z" fill="var(--pet-surface)"/>'
  ),
  soundOn: control(
    `${SPEAKER}<path d="M22.400 12.200a5.600 5.600 0 0 1 0 7.600M25.800 8.400a11 11 0 0 1 0 15.200" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/>`
  ),
  soundOff: control(
    `${SPEAKER}<path d="m22.600 12.400 7.200 7.200m0-7.200-7.200 7.200" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>`
  ),
  gear: control(
    '<path d="M16 3v4.500M16 24.500V29M3 16h4.500M24.500 16H29M6.800 6.800 10 10M22 22l3.200 3.200M25.200 6.800 22 10M10 22l-3.200 3.200" stroke="currentColor" stroke-width="5.200" stroke-linecap="round"/><circle cx="16" cy="16" r="6.600" fill="none" stroke="currentColor" stroke-width="5.400"/>'
  ),
  close: control('<path d="m8 8 16 16m0-16L8 24" stroke="currentColor" stroke-width="5.200" stroke-linecap="round"/>'),
  play: control(
    '<path d="M8.400 6.600c0-2 2.200-3.200 3.900-2.100l13.600 9.100a2.900 2.900 0 0 1 0 4.800l-13.600 9.100c-1.700 1.100-3.900-.1-3.900-2.100Z" fill="currentColor"/>'
  ),
  lock: control(
    '<path d="M9.800 14.600v-4.400a6.200 6.200 0 0 1 12.400 0v4.400" fill="none" stroke="currentColor" stroke-width="3.800" stroke-linecap="round"/><rect x="5" y="13.400" width="22" height="15.200" rx="4.400" fill="currentColor"/><path d="M16 19.200v3.400" stroke="var(--pet-surface)" stroke-width="3.600" stroke-linecap="round"/>'
  ),
  check: control(
    '<path d="m6 17 6.600 6.600L26.200 9" fill="none" stroke="currentColor" stroke-width="5.600" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  heart: `<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="${heart(0, 0, 13)}"/></svg>`,
  star: `<svg viewBox="-16 -16 32 32" aria-hidden="true"><path d="${star(0, 1, 14, 0.56)}"/></svg>`,
};

const bubble = (x: number, y: number, r: number): Shape[] => [
  { d: ellipse(x, y, r), fill: '#ffffff', alpha: 0.62 },
  { d: ellipse(x, y, r), stroke: '#5a9fbb', width: 2.4 },
  { d: `M${x - r * 0.6} ${y - r * 0.2}Q${x - r * 0.55} ${y - r * 0.6} ${x - r * 0.15} ${y - r * 0.65}`, stroke: '#ffffff', width: 3 },
];

/** Hub card: two of the real pets on the nursery rug. */
export function renderPetPalsCardArtSvg(): string {
  const wall = box(0, 0, 360, 220, 28);
  const hill = 'M-10 128Q60 72 150 116Q250 62 370 122V230H-10Z';
  const shapes: Shape[] = [
    { d: wall, fill: '#fadccf' },
    { d: hill, fill: '#f5c9ba', clip: wall },
    { d: hill, stroke: '#fff6f0', width: 2.2, dash: [8, 7], clip: wall },
    { d: 'M-10 158H370V230H-10Z', fill: '#e6bd93', clip: wall },
    { d: 'M-10 158H370', stroke: '#9a6b52', width: 3, clip: wall },
    { d: 'M-10 166H370', stroke: '#fff0dc', width: 2, dash: [8, 7], clip: wall },
    { d: ellipse(180, 194, 156, 34), fill: '#7cc0ad', stroke: INK, width: 3 },
    { d: ellipse(180, 193, 142, 26), stroke: '#dff5ec', width: 2.2, dash: [8, 7] },
    ...placed(itemShapes('star'), 42, 44, -0.2, 0.72),
    ...placed(itemShapes('heart'), 184, 36, 0.12, 0.72),
    ...bubble(322, 42, 15),
    ...bubble(296, 24, 8),
    ...placed(petShapes('lulu', 'happy', { equipped: { hat: 'hat-flower', face: null, neck: null } }), 258, 138, 0.03, 0.54),
    ...placed(petShapes('mochi', 'joy', { equipped: { hat: null, face: null, neck: 'neck-bell' } }), 116, 134, -0.03, 0.62),
  ];
  return `<svg viewBox="0 0 360 220" aria-hidden="true">${shapesToSvg(shapes)}</svg>`;
}
