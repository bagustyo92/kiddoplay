import { ANIMALS, DUCKLING, FROGSPAWN, IGUANA, SQUIRREL } from './animals';
import { FLAGS } from './flags';
import { FOOD, HONEYCOMB } from './food';
import { NATURE } from './nature';
import { SIGNS } from './signs';
import { ANGKLUNG, BERET, DOUGH, LONDON_BUS, THINGS } from './things';

const bare = (glyph: string): string => glyph.replace(/\uFE0F/g, '');

const PICTURES = new Map(
  [ANIMALS, FOOD, NATURE, SIGNS, THINGS, { '🇮🇩': FLAGS.id }].flatMap((set) => Object.entries(set).map(([glyph, art]) => [bare(glyph), art] as const))
);

/** The question data sometimes pairs a word with a near miss (a turtle called "Tupai"). The word wins. */
const PICTURE_BY_WORD: Readonly<Record<string, string>> = {
  Tupai: SQUIRREL,
  Iguana: IGUANA,
  Duckling: DUCKLING,
  'Frog Egg': FROGSPAWN,
  Honeycomb: HONEYCOMB,
  Dough: DOUGH,
  Angklung: ANGKLUNG,
  'Paris Art': BERET,
  'London Bus': LONDON_BUS,
};

const ROUND = 'stroke-linejoin="round" stroke-linecap="round"';

let sheet: SVGSVGElement | null = null;
const onSheet = new Map<string, string>();

/** One hidden sheet holds each drawing once; every place that shows it points there. */
export function openPictureSheet(): () => void {
  const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.appendChild(host);
  sheet = host;
  return () => {
    host.remove();
    onSheet.clear();
    if (sheet === host) sheet = null;
  };
}

/** The drawing through the shared sheet, or in place when no sheet is open (the hub card). */
function drawn(key: string, art: string, move = ''): string {
  const where = move && ` transform="${move}"`;
  if (!sheet) return `<g ${ROUND}${where}>${art}</g>`;
  let id = onSheet.get(key);
  if (!id) {
    id = `ll-art-${onSheet.size}`;
    onSheet.set(key, id);
    sheet.insertAdjacentHTML('beforeend', `<g id="${id}" ${ROUND}>${art}</g>`);
  }
  return `<use href="#${id}"${where}/>`;
}

export function shared(key: string, art: string, box = '0 0 100 100', className = 'll-pic'): string {
  return `<svg viewBox="${box}" class="${className}" aria-hidden="true">${drawn(key, art)}</svg>`;
}

/** A drawing centred on (x, y) inside a larger picture. */
export function placed(key: string, art: string, x: number, y: number, size: number): string {
  return drawn(key, art, `translate(${x} ${y}) scale(${size / 100}) translate(-50 -50)`);
}

export const inSilhouette = (art: string): string => art.replace(/#[0-9A-Fa-f]{6}\b/g, 'currentColor').replace(/ opacity="[^"]*"/g, '');

export function hasPicture(glyph: string): boolean {
  return PICTURES.has(bare(glyph));
}

export interface PictureLook {
  /** English caption that goes with the picture. */
  word?: string;
  silhouette?: boolean;
}

export function artFor(glyph: string, word?: string): string | undefined {
  return (word && PICTURE_BY_WORD[word]) || PICTURES.get(bare(glyph));
}

export function picture(glyph: string, { word, silhouette = false }: PictureLook = {}): string {
  const art = artFor(glyph, word);
  if (!art) return `<svg viewBox="0 0 100 100" class="ll-pic" aria-hidden="true"><text x="50" y="79" text-anchor="middle" font-size="80">${glyph}</text></svg>`;
  const key = `${word && PICTURE_BY_WORD[word] ? word : bare(glyph)}${silhouette ? '/dark' : ''}`;
  return shared(key, silhouette ? inSilhouette(art) : art);
}

const PIECES = /\p{Extended_Pictographic}\uFE0F?|[→≠|]|[^\p{Extended_Pictographic}→≠|\s]+/gu;

/** Turns a hint string from the question data, such as "🐼 → 🚩" or "3×3 🧩", into drawn pieces. */
export function pictureLine(text: string): string {
  return (text.match(PIECES) ?? [])
    .map((piece) => {
      if (piece === '|') return '<span class="ll-line-bar"></span>';
      if (piece === '→') return `<span class="ll-line-pic is-arrow">${picture('➡️')}</span>`;
      if (hasPicture(piece)) return `<span class="ll-line-pic">${picture(piece)}</span>`;
      return `<span class="ll-line-text">${piece}</span>`;
    })
    .join('');
}

const STRAY_SIGNS = /\s*[\u{1F1E6}-\u{1F1FF}\p{Extended_Pictographic}\uFE0F]+/gu;

/** Titles in the locked data may end in a flag emoji; the picture beside them already says it. */
export const plainTitle = (title: string): string => title.replace(STRAY_SIGNS, '').trim();
