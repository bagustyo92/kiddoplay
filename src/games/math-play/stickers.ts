import type { MathPlayBackdropId } from '../../core/types';
import { STICKER_ART } from './stickerArt';
import { cutoutMarkup } from './toys';
import type { StickerDef } from './types';

const svg = (inner: string) => `<svg viewBox="-3 -3 70 70" aria-hidden="true">${inner}</svg>`;

const sticker = (id: string, theme: MathPlayBackdropId, label: string, boopVariant: number): StickerDef => ({
  id,
  theme,
  label,
  boopVariant,
  renderSvg: () => svg(cutoutMarkup(STICKER_ART[id])),
});

export const MATH_STICKERS: readonly StickerDef[] = [
  sticker('meadow-sun', 'meadow', 'Happy Sun', 0),
  sticker('meadow-dino', 'meadow', 'Baby Dino', 1),
  sticker('meadow-bunny', 'meadow', 'Happy Bunny', 2),
  sticker('meadow-butterfly', 'meadow', 'Butterfly', 3),
  sticker('meadow-strawberry', 'meadow', 'Berry', 4),
  sticker('meadow-rainbow', 'meadow', 'Rainbow', 0),
  sticker('meadow-flower', 'meadow', 'Daisy', 1),
  sticker('meadow-bee', 'meadow', 'Buzzy Bee', 2),
  sticker('meadow-mushroom', 'meadow', 'Mushroom', 3),
  sticker('meadow-cupcake', 'meadow', 'Cupcake', 4),
  sticker('meadow-fox', 'meadow', 'Foxy', 0),
  sticker('meadow-tree', 'meadow', 'Apple Tree', 1),

  sticker('ocean-fish', 'ocean', 'Clownfish', 2),
  sticker('ocean-octopus', 'ocean', 'Octo Buddy', 3),
  sticker('ocean-whale', 'ocean', 'Happy Whale', 4),
  sticker('ocean-crab', 'ocean', 'Snappy Crab', 0),
  sticker('ocean-starfish', 'ocean', 'Starfish', 1),
  sticker('ocean-turtle', 'ocean', 'Sea Turtle', 2),
  sticker('ocean-jellyfish', 'ocean', 'Jellyfish', 3),
  sticker('ocean-shell', 'ocean', 'Pearl Shell', 4),
  sticker('ocean-submarine', 'ocean', 'Mini Sub', 0),
  sticker('ocean-dolphin', 'ocean', 'Dolphin', 1),
  sticker('ocean-seahorse', 'ocean', 'Seahorse', 2),
  sticker('ocean-coral', 'ocean', 'Coral', 3),

  sticker('space-star', 'space', 'Super Star', 4),
  sticker('space-rocket', 'space', 'Rocket', 0),
  sticker('space-planet', 'space', 'Ring Planet', 1),
  sticker('space-ufo', 'space', 'Friendly UFO', 2),
  sticker('space-moon', 'space', 'Sleepy Moon', 3),
  sticker('space-alien', 'space', 'Green Alien', 4),
  sticker('space-comet', 'space', 'Comet', 0),
  sticker('space-astronaut', 'space', 'Astro Kid', 1),
  sticker('space-crystal', 'space', 'Star Gem', 2),
  sticker('space-satellite', 'space', 'Satellite', 3),
  sticker('space-earth', 'space', 'Mini Earth', 4),
  sticker('space-crown', 'space', 'Star Crown', 0),
];

export const ALL_MATH_STICKER_IDS: readonly string[] = MATH_STICKERS.map((s) => s.id);

export function getMathSticker(id: string): StickerDef {
  return MATH_STICKERS.find((s) => s.id === id) ?? MATH_STICKERS[0];
}

/** The empty place a sticker leaves on the board until it is found. */
export function renderStickerShape(id: string): string {
  // One path per part: overlapping parts drawn in opposite directions would cut holes in a single path.
  const parts = STICKER_ART[id].edge.split(/(?=M)/);
  return svg(
    `<g fill="currentColor" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${parts.map((d) => `<path d="${d}"/>`).join('')}</g>`
  );
}

const WATER_DEPTHS = ['#8FD8EA', '#62C0DC', '#3FA3C9'];

/** Paper diorama scenes: flat cut layers with an outline, like the felt scenery on the play board. */
const BACKDROPS: Record<MathPlayBackdropId, string> = {
  meadow:
    '<rect width="600" height="340" fill="#BFE6F5"/><circle cx="96" cy="64" r="34" fill="#FFD75E" stroke="#B37A12" stroke-width="3"/>' +
    '<path d="M214 78C214 60 238 54 248 66C256 44 292 46 296 70C316 66 326 90 308 96H224C208 96 202 82 214 78ZM446 116C446 102 464 97 472 107C478 90 508 91 511 110C527 107 535 126 520 130H454C441 130 436 119 446 116Z" fill="#FFFDF4" stroke="#6B95AD" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M-6 190C80 128 170 142 262 186C360 120 480 118 606 176V346H-6Z" fill="#A9D98A" stroke="#4E8C46" stroke-width="3"/>' +
    '<path d="M-6 244C110 196 224 222 330 246C430 214 520 214 606 238V346H-6Z" fill="#84C46A" stroke="#4E8C46" stroke-width="3"/>' +
    '<path d="M330 246C300 270 352 292 330 346H398C416 300 350 276 356 240Z" fill="#F3DCAE" stroke="#A9824A" stroke-width="3"/>' +
    '<path d="M-6 306C120 286 220 302 326 312M404 312C480 300 540 300 606 306" fill="none" stroke="#5FA557" stroke-width="4" stroke-linecap="round"/>' +
    '<g fill="none" stroke="#4E8C46" stroke-width="4" stroke-linecap="round"><path d="M60 280l-6-14M66 280v-17M72 280l6-14M498 284l-6-14M504 284v-17M510 284l6-14M214 270l-5-11M219 270v-13M224 270l5-11"/></g>' +
    [[132, 266, '#F98DB9'], [448, 262, '#FFFDF4'], [560, 292, '#F98DB9'], [30, 322, '#FFFDF4'], [250, 320, '#FFD75E']]
      .map(([x, y, c]) => `<g transform="translate(${x} ${y})"><path d="M0 4V20" stroke="#4E8C46" stroke-width="4" stroke-linecap="round"/><path d="M0 -10A5 5 0 0 1 7 -3A5 5 0 0 1 4 6A5 5 0 0 1 -4 6A5 5 0 0 1 -7 -3A5 5 0 0 1 0 -10Z" fill="${c}" stroke="#8A5A3C" stroke-width="2"/><circle r="3" fill="#F0A92E"/></g>`)
      .join(''),
  ocean:
    `<rect width="600" height="340" fill="${WATER_DEPTHS[0]}"/>` +
    `<path d="M-6 92C90 70 180 112 290 90C400 70 500 112 606 88V346H-6Z" fill="${WATER_DEPTHS[1]}"/><path d="M-6 184C110 160 210 204 320 180C430 160 520 200 606 178V346H-6Z" fill="${WATER_DEPTHS[2]}"/>` +
    '<path d="M150 -4L96 210H170L206 -4ZM352 -4L346 190H420L402 -4Z" fill="#FFFFFF" fill-opacity=".13"/>' +
    '<path d="M-6 268C60 226 96 236 140 270C190 262 214 280 230 300L-6 346ZM606 252C560 212 506 230 470 276C440 274 420 286 408 304L606 346Z" fill="#6E8FB5" stroke="#2C4F78" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M-6 304C120 276 260 300 372 292C470 286 540 298 606 290V346H-6Z" fill="#F5DDA6" stroke="#A9824A" stroke-width="3"/>' +
    '<g fill="none" stroke-linecap="round"><path d="M46 306C34 280 56 262 44 232M70 306C60 286 78 268 68 246M536 300C524 272 548 252 534 220M562 300C552 280 570 262 560 238" stroke="#1F5A3B" stroke-width="13"/><path d="M46 306C34 280 56 262 44 232M70 306C60 286 78 268 68 246M536 300C524 272 548 252 534 220M562 300C552 280 570 262 560 238" stroke="#57B177" stroke-width="7"/></g>' +
    '<g fill="none" stroke="#E9FBFF" stroke-width="3"><circle cx="98" cy="196" r="8"/><circle cx="112" cy="166" r="5"/><circle cx="500" cy="176" r="8"/><circle cx="484" cy="148" r="5"/><circle cx="508" cy="124" r="4"/></g>' +
    '<g fill="none" stroke="#C9A868" stroke-width="3" stroke-linecap="round"><path d="M160 318q10-6 20 0M300 326q10-6 20 0M420 316q10-6 20 0"/></g>',
  space:
    '<rect width="600" height="340" fill="#2B2C5E"/><path d="M-6 120C100 60 220 150 330 90C440 40 520 90 606 60V-6H-6Z" fill="#232350"/><path d="M-6 214C110 170 240 250 370 200C470 160 540 190 606 170V346H-6Z" fill="#3A3878"/>' +
    '<g fill="#FFE9A8"><path d="M70 50l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM250 110l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4ZM540 128l3 7 7 3-7 3-3 7-3-7-7-3 7-3ZM404 36l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4Z"/><circle cx="150" cy="80" r="2.6"/><circle cx="196" cy="40" r="2.2"/><circle cx="318" cy="60" r="2.6"/><circle cx="350" cy="140" r="2.2"/><circle cx="110" cy="164" r="2.4"/><circle cx="470" cy="150" r="2.6"/><circle cx="574" cy="30" r="2.4"/><circle cx="28" cy="116" r="2.2"/></g>' +
    '<circle cx="490" cy="76" r="32" fill="#E98A5A" stroke="#14143A" stroke-width="3"/><path d="M461 88C474 94 500 92 519 84M462 66C478 72 500 70 516 60" fill="none" stroke="#F9B88E" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M-6 282C90 240 210 252 310 274C420 246 520 248 606 270V346H-6Z" fill="#8C86C9" stroke="#14143A" stroke-width="3"/>' +
    '<g fill="#736CB3" stroke="#14143A" stroke-width="2.4"><ellipse cx="112" cy="296" rx="38" ry="11"/><ellipse cx="446" cy="302" rx="46" ry="13"/><ellipse cx="270" cy="318" rx="24" ry="7"/><ellipse cx="560" cy="318" rx="20" ry="6"/></g>',
};

export const renderBackdropSvg = (backdropId: MathPlayBackdropId): string =>
  `<svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${BACKDROPS[backdropId]}</svg>`;
