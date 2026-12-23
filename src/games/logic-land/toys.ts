import { artFor, inSilhouette, shared } from './glyphs';
import { c, e, l, p, r, starPath } from './glyphs/pen';
import { PLACES } from './glyphs/places';
import { DRUM, GUITAR, PIANO, XYLOPHONE } from './glyphs/things';

export const ISLAND =
  p('M2 78 C2 68 98 68 98 78 C98 92 78 98 50 98 C22 98 2 92 2 78 Z', '#4E9BE0', '#14508A') +
  p('M14 76 C18 62 34 58 50 58 C68 58 84 64 86 76 C76 84 24 84 14 76 Z', '#FFE08A', '#8F6200') +
  p('M50 66 C54 50 50 36 44 26 L52 22 C60 36 64 52 60 66 Z', '#C98A4B', '#5A2E0E') + l('M53 38 L58 36 M55 50 L61 49', '#5A2E0E', 3) +
  p('M47 24 C34 12 18 16 12 30 C22 24 28 26 32 30 C24 32 20 40 22 48 C30 38 40 34 47 26 C54 32 66 34 72 46 C76 38 72 30 66 28 C72 24 80 26 86 32 C84 18 66 8 50 20 C52 12 46 4 36 4 C40 10 44 16 47 24 Z', '#5CBF4A', '#22661F') +
  c(45, 29, 4.4, '#8A5A34', '#4A2A10', 2.6) + c(53, 30, 4.4, '#8A5A34', '#4A2A10', 2.6) + l('M20 88 C26 84 32 84 38 88 M60 90 C66 86 72 86 78 90', '#BFE0FA', 4);

const FOUNTAIN =
  l('M50 40 C44 6 12 10 14 62 M50 40 C56 6 88 10 86 62', '#C23A2E', 17) +
  l('M50 40 C44 6 12 10 14 62 M50 40 C56 6 88 10 86 62', '#FF7A6B', 11) +
  l('M50 42 C46 20 24 22 25 62 M50 42 C54 20 76 22 75 62', '#FFD23F', 9) +
  l('M50 44 C48 32 35 34 35 62 M50 44 C52 32 65 34 65 62', '#58C4F0', 8) +
  p('M42 38 H58 L62 72 H38 Z', '#DCE6F5', '#4A586A') + e(50, 38, 13, 5, '#58C4F0', '#4A586A', 3.4) +
  p('M4 64 H96 C94 84 78 94 50 94 C22 94 6 84 4 64 Z', '#C9D6EA', '#4A586A') + e(50, 64, 46, 9, '#58C4F0', '#4A586A') + l('M24 64 C30 61 36 61 42 64 M58 66 C64 63 70 63 76 66', '#FFFFFF', 3.4);

const EASEL =
  l('M50 4 V20 M30 70 L18 98 M70 70 L82 98 M50 70 V96', '#6E390C', 9) + l('M50 5 V20 M30 70 L19 96 M70 70 L81 96 M50 70 V94', '#D99A4E', 3.6) + r(12, 14, 76, 56, 3, '#FFFDF4', '#6E390C') +
  p('M18 62 C28 44 38 44 46 54 C54 40 68 40 82 62 Z', '#5CBF4A') + c(66, 29, 8, '#FFCB3D', '#8F6200', 2.8) + p('M28 34 C28 28 36 26 38 30 C44 28 46 36 40 37 H32 C28 37 27 35 28 34 Z', '#8CC6F5') + r(8, 68, 84, 8, 2, '#D99A4E', '#6E390C', 3.4) +
  l('M22 67 V60', '#F0443E', 5) + l('M32 67 V58', '#4E9BE0', 5);

const PAPER_SWAN =
  p('M96 52 L74 34 L52 56 L58 84 L82 78 Z', '#FFFFFF', '#6B4A8A') + p('M96 52 L52 56 L58 84 Z', '#E6D8F7') + p('M18 12 L30 10 L36 44 L58 84 H34 L16 60 L22 28 Z', '#FFFFFF', '#6B4A8A') + p('M30 10 L36 44 L58 84 L26 58 Z', '#E6D8F7') + p('M18 12 L30 10 L6 26 Z', '#FFB02E', '#8A4A06') + p('M34 84 L58 84 L82 78 L70 92 H42 Z', '#D3BFEE', '#6B4A8A') +
  l('M96 52 L74 34 L52 56 M96 52 L52 56 L58 84 M18 12 L30 10 L36 44 L58 84', '#6B4A8A') + c(24, 17, 2.2, '#1F2A3A');

const BLOSSOM_TREE =
  p('M42 96 C46 80 46 70 32 58 L38 52 L48 60 V44 H56 V58 L68 48 L74 54 C60 66 56 78 62 96 Z', '#A8683A', '#4A2A10') +
  p('M22 60 C6 60 2 44 14 38 C8 22 24 12 34 18 C40 2 62 2 68 16 C82 10 96 22 90 36 C102 44 96 60 80 58 C74 66 62 64 60 58 C54 64 44 64 40 58 C36 64 28 64 22 60 Z', '#FFB1CE', '#9A3565') +
  [[26, 40], [48, 24], [72, 36], [54, 46], [38, 54], [80, 50]].map(([x, y]) => p(starPath(x, y, 6.4, 3.2), '#FFFFFF') + c(x, y, 1.8, '#FFCB3D')).join('');

const PUZZLE_ARCH =
  p('M6 94 V46 C6 18 26 4 50 4 C74 4 94 18 94 46 V94 H68 V50 C68 38 60 32 50 32 C40 32 32 38 32 50 V94 Z', '#5CBF4A', '#22661F') + p('M50 4 C74 4 94 18 94 46 V94 H68 V50 C68 38 60 32 50 32 Z', '#4E9BE0', '#14508A') + p('M6 60 H14 C12 50 26 50 24 60 H32 V94 H6 Z', '#FFCB3D', '#8F6200') + p('M68 60 H76 C74 70 88 70 86 60 H94 V94 H68 Z', '#F0584E', '#8A1A14') +
  p('M50 12 C58 10 58 24 50 22 Z', '#5CBF4A', '#22661F', 3.4);

const on = (glyph: string): string => artFor(glyph) ?? '';

/** Island toys by toy id: the toy itself, standing free, without the badge circle of the old art. */
const TOYS: Readonly<Record<string, string>> = {
  'numbers-rocket': on('🚀'),
  'numbers-castle': on('🏰'),
  'numbers-abacus': on('🧮'),
  'numbers-bot': on('🤖'),
  'letters-train': on('🚂'),
  'letters-balloon': on('🎈'),
  'letters-owl': on('🦉'),
  'letters-books': on('📚'),
  'colors-fountain': FOUNTAIN,
  'colors-ferris': on('🎡'),
  'colors-butterfly': on('🦋'),
  'colors-carousel': on('🎠'),
  'shapes-observatory': on('🔭'),
  'shapes-tent': on('🎪'),
  'shapes-kite': on('🪁'),
  'shapes-gem': on('💎'),
  'logic-knight': on('♞'),
  'logic-gears': on('⚙️'),
  'logic-bulb': on('💡'),
  'logic-puzzle': PUZZLE_ARCH,
  'art-easel': EASEL,
  'art-crown': on('👑'),
  'art-origami': PAPER_SWAN,
  'art-unicorn': on('🦄'),
  'music-piano': PIANO,
  'music-xylophone': XYLOPHONE,
  'music-drum': DRUM,
  'music-guitar': GUITAR,
  'nature-elephant': on('🐘'),
  'nature-sakura': BLOSSOM_TREE,
  'nature-penguin': on('🐧'),
  'nature-whale': on('🐳'),
  'countries-borobudur': PLACES.id,
  'countries-eiffel': PLACES.fr,
  'countries-fuji': PLACES.jp,
  'countries-pyramid': PLACES.eg,
};

export function renderToy(toyId: string, locked = false): string {
  const art = TOYS[toyId] ?? TOYS['numbers-rocket'];
  return shared(`toy/${toyId}${locked ? '/dark' : ''}`, locked ? inSilhouette(art) : art);
}

export const renderIsland = (): string => shared('island', ISLAND);
