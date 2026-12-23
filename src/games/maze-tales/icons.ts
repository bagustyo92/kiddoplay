import { friendShapes, heroShapes, type HeroPose, type Mood } from './castArt';
import { butterflyShapes, PROP_BOX, propShapes } from './propArt';
import { box, circle, ellipse, placed, seeded, shapesToSvg, star, svgOf, type Shape } from './shapes';
import type { FriendId, PropId } from './types';
import type { ProfileId } from '../../core/types';

const control = (body: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;

const SPEAKER =
  '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/>';
const NOTE =
  '<path d="M11.4 23.4V7.6L25 4.4v15.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M11.4 11.4 25 8.2" stroke="currentColor" stroke-width="3.6"/><ellipse cx="7.8" cy="24" rx="4.9" ry="4" fill="currentColor"/><ellipse cx="21.4" cy="20.6" rx="4.9" ry="4" fill="currentColor"/>';

/** Silhouettes in the button's own text colour, on a 32 unit square. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  back: control(
    '<path d="M18 5.4 7.4 16 18 26.6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 16h16.6" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  next: control(
    '<path d="M14 5.4 24.6 16 14 26.6" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 16H6.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  soundOn: control(
    `${SPEAKER}<path d="M22.4 12.2a5.6 5.6 0 0 1 0 7.6M25.8 8.4a11 11 0 0 1 0 15.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
  ),
  soundOff: control(
    `${SPEAKER}<path d="m22.6 12.4 7.2 7.2m0-7.2-7.2 7.2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>`
  ),
  musicOn: control(NOTE),
  musicOff: control(
    `<g opacity="0.55">${NOTE}</g><path d="M5 4.6 27.4 27" stroke="var(--mz-surface)" stroke-width="8"/><path d="M5 4.6 27.4 27" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>`
  ),
  gear: control(
    '<path d="M16 2.8v5M16 24.2v5M2.8 16h5M24.2 16h5M6.7 6.7l3.5 3.5M21.8 21.8l3.5 3.5M25.3 6.7l-3.5 3.5M10.2 21.8l-3.5 3.5" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="16" r="6.8" fill="none" stroke="currentColor" stroke-width="5"/>'
  ),
  replay: control(
    '<path d="M25.6 18.2A10 10 0 1 1 22.2 8.4" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M27.8 4.2v9.4a1 1 0 0 1-1.2 1l-8.6-2.2a1 1 0 0 1-.4-1.7l7.2-7.2a1.8 1.8 0 0 1 3 .7Z" fill="currentColor"/>'
  ),
  play: control(
    '<path d="M8 6.2c0-1.8 2-2.9 3.5-1.9l14.3 9.5a2.6 2.6 0 0 1 0 4.4L11.5 27.7C10 28.7 8 27.6 8 25.8Z" fill="currentColor"/>'
  ),
  stop: control('<rect x="6.6" y="6.6" width="18.8" height="18.8" rx="4.4" fill="currentColor"/>'),
  check: control(
    '<path d="m5.6 17.2 7 7L26.8 8.6" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  close: control('<path d="m7.6 7.6 16.8 16.8m0-16.8L7.6 24.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'),
  lock: control(
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--mz-keyhole, var(--mz-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  dice: control(
    '<g transform="rotate(-12 16 16)"><rect x="4.6" y="4.6" width="22.8" height="22.8" rx="6" fill="currentColor"/><g fill="var(--mz-surface)"><circle cx="11" cy="11" r="2.5"/><circle cx="21" cy="11" r="2.5"/><circle cx="16" cy="16" r="2.5"/><circle cx="11" cy="21" r="2.5"/><circle cx="21" cy="21" r="2.5"/></g></g>'
  ),
  story: control(
    '<path d="M16 8.6C13 6 8 5 3 5.6v19c5-.6 10 .4 13 3 3-2.6 8-3.6 13-3v-19c-5-.6-10 .4-13 3Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M16 9.4v17" stroke="var(--mz-surface)" stroke-width="2.4"/><path d="m20 11.6 5.4 3.6-5.4 3.6Z" fill="var(--mz-surface)" stroke="var(--mz-surface)" stroke-width="1.4" stroke-linejoin="round"/><path d="M7 12.2c2 0 4 .4 5.6 1.2M7 17c2 0 4 .4 5.6 1.2" stroke="var(--mz-surface)" stroke-width="2" stroke-linecap="round" fill="none"/>'
  ),
  rose: control(
    '<path d="M16 1.6 20 12l10.4 4L20 20l-4 10.4L12 20 1.6 16 12 12Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="16" r="3.2" fill="var(--mz-surface)"/>'
  ),
  arrow: control('<path d="M16 5.4c1 0 1.8.5 2.4 1.3l8 11.6c1.4 2-.1 4.7-2.5 4.7H8.1c-2.4 0-3.9-2.7-2.5-4.7l8-11.6c.6-.8 1.4-1.3 2.4-1.3Z" fill="currentColor"/>'),
};

const STAR_D = star(0, 1.4, 21, 0.54);

const BOOK: Shape[] = [
  { d: 'M-17 -20H13C17 -20 19 -18 19 -14V20H-15C-18 20 -20 18 -20 15V-17C-20 -19 -19 -20 -17 -20Z', fill: '#B24A38', stroke: '#4E1A12', width: 3 },
  { d: 'M-15 12H19V20H-15C-20 20 -20 12 -15 12Z', fill: '#FFF6E0', stroke: '#4E1A12', width: 3 },
  { d: 'M-13 -17V9', stroke: '#8A3023', width: 3 },
  { d: star(3, -4, 9), fill: '#FFC92E', stroke: '#855000', width: 2.2 },
  { d: 'M9 12V25L12.6 21.6L16 25V12Z', fill: '#4DA552', stroke: '#1F5A2A', width: 2 },
];

const TOP_HAT: Shape[] = [
  { d: 'M-23 12C-23 6 -12 4 0 4C12 4 23 6 23 12C23 18 12 20 0 20C-12 20 -23 18 -23 12Z', fill: '#6D43BE', stroke: '#35186F', width: 3 },
  { d: 'M-14 11C-11 -2 -8 -14 4 -22C8 -25 15 -22 15 -18C10 -18 8 -15 9 -11C11 -4 12 4 14 11C8 15 -8 15 -14 11Z', fill: '#8E61E6', stroke: '#35186F', width: 3 },
  { d: 'M-13 6C-7 9 7 9 13 6L14 11C8 15 -8 15 -14 11Z', fill: '#FFD84A', stroke: '#855000', width: 2 },
  { d: star(1, -4, 5.4), fill: '#FFD84A' },
];

/** Painted things, in the colours they have in the maze. */
export const OBJECT_ICONS = {
  star: svgOf([{ d: STAR_D, fill: '#FFC92E', stroke: '#9A5B00', width: 3.4 }, { d: star(-1, -0.4, 13.8, 0.56), fill: '#FFE07A' }], PROP_BOX),
  starHollow: `<svg viewBox="${PROP_BOX}" aria-hidden="true"><path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linejoin="round"/></svg>`,
  butterfly: svgOf(butterflyShapes(false), '-25 -23 50 48'),
  book: svgOf(BOOK, PROP_BOX),
  hat: svgOf(TOP_HAT, PROP_BOX),
};

export const propSvg = (id: PropId): string => svgOf(propShapes(id), PROP_BOX);

export const starRow = (earned: number): string =>
  [1, 2, 3].map((n) => `<span class="mz-star">${n <= earned ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`).join('');

export const friendSvg = (id: FriendId, mood?: Mood): string => svgOf(friendShapes(id, mood), '-6 0 132 156');

/** Head and shoulders, for tabs and labels. */
export const friendFaceSvg = (id: FriendId): string => svgOf(friendShapes(id), '0 0 120 112');

/** The head, hat included. */
export const heroFaceSvg = (id: ProfileId, pose: HeroPose): string => svgOf(heroShapes(id, pose), '-2 -28 124 134');

export const heroSvg = (id: ProfileId, pose: HeroPose): string => svgOf(heroShapes(id, pose), '-6 -30 132 186');

function hedge(runs: ReadonlyArray<readonly [x: number, y: number, len: number, upright: boolean]>): Shape[] {
  const rng = seeded(5);
  let body = '';
  let leaves = '';
  for (const [x, y, len, upright] of runs) {
    for (let d = 0; d <= len; d += 9) {
      const px = x + (upright ? 0 : d);
      const py = y + (upright ? d : 0);
      body += circle(px, py, 13 + rng() * 2.4);
      leaves += `M${px - 5} ${py - 4 + rng() * 6}q3 4 6 0`;
    }
  }
  return [
    ...placed([{ d: body, fill: '#1C5227', stroke: '#1C5227', width: 7 }], 0, 12),
    { d: body, fill: '#1C5227', stroke: '#1C5227', width: 7 },
    ...placed([{ d: body, fill: '#2C8039' }], 0, 11),
    { d: body, fill: '#4DB250' },
    { d: leaves, stroke: '#8CDB76', width: 2.4 },
  ];
}

const posy = (x: number, y: number, petal: string): Shape[] => {
  const petals = [0, 1, 2, 3, 4].map((i) => circle(x + Math.sin(i * 1.2566) * 6, y - Math.cos(i * 1.2566) * 6, 5)).join('');
  return [
    { d: petals, fill: petal, stroke: '#4A5C8A', width: 4 },
    { d: petals, fill: petal },
    { d: circle(x, y, 3.6), fill: '#FFD23F' },
  ];
};

let cardArt = '';

/** Hub card: a plate from the storybook, drawn with the game's own hero, hedge and guide. */
export function renderMazeTalesCardArtSvg(): string {
  if (cardArt) return cardArt;
  const mount = (sx: number, sy: number, x: number, y: number) =>
    `<g transform="translate(${x} ${y}) scale(${sx} ${sy})"><path d="M0 0H52L0 52Z" fill="#8A3B2E" stroke="#4E1A12" stroke-width="3" stroke-linejoin="round"/><path d="M37 5 5 37" stroke="#F0B9A6" stroke-width="2.4" stroke-dasharray="4 6" stroke-linecap="round"/></g>`;
  const art: Shape[] = [
    { d: box(0, 0, 360, 220), fill: '#EFD9A3' },
    { d: 'M-20 176H112V110H250V176H380M250 110V52H380', stroke: '#FBF0D0', width: 58 },
    { d: ellipse(168, 190, 5, 3.4) + ellipse(178, 194, 3.4, 2.4) + ellipse(210, 78, 5, 3.4) + ellipse(306, 200, 4, 3), fill: '#CFAE6C' },
    ...hedge([[-4, 8, 374, false], [160, 158, 0, true], [44, 82, 0, true], [-4, 118, 58, false], [54, 60, 58, true], [54, 60, 136, false], [170, 158, 24, false], [182, 158, 74, true], [312, 112, 60, false]]),
    ...posy(190, 60, '#BFD6FF'),
    ...posy(18, 118, '#FFFFFF'),
    ...posy(340, 112, '#BFD6FF'),
    ...posy(182, 176, '#FFFFFF'),
    { d: star(302, 62, 46, 0.8, 12), fill: '#FFE681', alpha: 0.9 },
    ...placed(propShapes('giant-carrot'), 302, 58, 1.62),
    ...placed(propShapes('gold-star'), 236, 138, 0.62),
    ...placed([{ d: star(0, 0, 8, 0.42, 4), fill: '#FFF6C4', stroke: '#D9A21B', width: 2 }], 146, 128),
    ...placed([{ d: star(0, 0, 8, 0.42, 4), fill: '#FFF6C4', stroke: '#D9A21B', width: 2 }], 262, 186, 1.2),
    ...placed(butterflyShapes(false), 206, 104, 0.92, 0.92, 0.2),
    { d: ellipse(100, 203, 34, 8), fill: '#C79F5B' },
    ...placed(heroShapes('dino', { view: 'side', step: 1, hatId: 'carrot-crown' }), 38, 58, 0.96),
  ];
  cardArt = `<svg viewBox="0 0 360 220" aria-hidden="true"><defs><clipPath id="mzCard-clip"><rect width="360" height="220" rx="28"/></clipPath></defs><g clip-path="url(#mzCard-clip)">${shapesToSvg(art)}${mount(1, 1, 0, 0)}${mount(-1, 1, 360, 0)}${mount(1, -1, 0, 220)}${mount(-1, -1, 360, 220)}</g></svg>`;
  return cardArt;
}
