import { artFor } from './glyphs';
import { e, g, l, p, r, starPath } from './glyphs/pen';
import { pawnArt } from './pawn';

const icon = (body: string): string => `<svg viewBox="0 0 32 32" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const line = (d: string, width = 3.4): string => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}"/>`;
const solid = (d: string, width = 2.4): string => `<path d="${d}" fill="currentColor" stroke="currentColor" stroke-width="${width}"/>`;

const SPEAKER = solid('M4.5 12.5 H9.5 L16 6.5 V25.5 L9.5 19.5 H4.5 Z');
const TEETH = Array.from({ length: 8 }, (_, i) => `<rect x="13.2" y="2.6" width="5.6" height="7" rx="1.4" fill="currentColor" transform="rotate(${i * 45} 16 16)"/>`).join('');

/** Control icons follow the text colour of the button they sit on. */
export const CONTROLS = {
  home: icon(solid('M4.5 15.5 L16 5 L27.5 15.5 M7.5 14 V26.5 H13 V19.5 H19 V26.5 H24.5 V14 L16 6.6 Z')),
  back: icon(line('M20 6 L9.5 16 L20 26', 5)),
  next: icon(solid('M10 5.5 L25.5 16 L10 26.5 Z', 3)),
  replay: icon(line('M24.6 11 A10 10 0 1 0 26 17.4', 4) + solid('M27 4.5 V12.6 H18.9 Z', 1.6)),
  close: icon(line('M8 8 L24 24 M24 8 L8 24', 5)),
  soundOn: icon(SPEAKER + line('M20.6 12 C22.6 14.4 22.6 17.6 20.6 20 M24.8 8 C29 12.6 29 19.4 24.8 24', 2.8)),
  soundOff: icon(SPEAKER + line('M21.5 12.5 L28.5 19.5 M28.5 12.5 L21.5 19.5', 3)),
  gear: icon(`${TEETH}<path fill-rule="evenodd" fill="currentColor" d="M16 6.4 A9.6 9.6 0 1 0 16 25.6 A9.6 9.6 0 1 0 16 6.4 Z M16 12 A4 4 0 1 1 16 20 A4 4 0 1 1 16 12 Z"/>`),
  tidy: icon(line('M25.5 4 L16.6 15.4', 3.4) + solid('M12.6 13.4 L19.4 18.8 L16.6 27.4 C11.4 27.6 7 25.4 4.6 21.4 C8.2 20 10.8 17.4 12.6 13.4 Z', 2) + '<path d="M9.4 21.4 L8.6 23.6 M13.4 22.6 L12.8 26" fill="none" stroke="var(--ll-surface)" stroke-width="1.8"/>'),
} as const;

const STAR = starPath(16, 17, 13.4, 6.4);

/** A won star is gold and filled. A missing one is only an outline, so the two differ without colour. */
export const star = (won = true): string =>
  `<svg viewBox="0 0 32 32" class="ll-star" aria-hidden="true"><path d="${STAR}" fill="${won ? '#FFC23D' : 'none'}" stroke="${won ? '#8F6200' : 'currentColor'}" stroke-width="2.4" stroke-linejoin="round"/>${won ? '<path d="M9.6 14.2 L13.6 13.4" stroke="#FFF3C4" stroke-width="2.2" stroke-linecap="round"/>' : ''}</svg>`;

export const starRow = (won: number): string => [1, 2, 3].map((i) => star(won >= i)).join('');

const CARD_LINE = '#1F2F46';

const boardTile = (x: number, y: number, size: number, band: string, face: string, art: string): string =>
  g(
    `translate(${x} ${y})`,
    r(0, 7, size, size, 10, CARD_LINE), r(0, 0, size, size, 10, face, CARD_LINE, 4), p(`M2 ${size * 0.2} V10 C2 5 5 2 10 2 H${size - 10} C${size - 5} 2 ${size - 2} 5 ${size - 2} 10 V${size * 0.2} Z`, band), l(`M2 ${size * 0.2} H${size - 2}`, CARD_LINE, 3),
    g(`translate(${size * 0.19} ${size * 0.28}) scale(${(size * 0.62) / 100})`, art)
  );

/** Hub card: the child's pawn walking over the same tiles, crests and die as the map inside. */
export function renderLogicLandCardArtSvg(): string {
  const crest = (glyph: string): string => artFor(glyph) ?? '';
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    ${r(0, 0, 360, 220, 0, '#BFE3D0')}
    ${p('M0 0 H360 V54 C300 84 250 30 180 48 C110 66 60 30 0 60 Z', '#D3EEDF')}
    ${l('M-10 176 H96 M96 176 H190 V150 H300 V66 H380', '#FFF8E8', 30)}
    ${boardTile(-34, 122, 92, '#D8423A', '#FBE3E1', crest('🔢'))}
    ${boardTile(84, 122, 92, '#1D86C6', '#DDEDF8', '')}
    ${boardTile(202, 112, 92, '#D4438A', '#FAE3EE', crest('🎨'))}
    ${boardTile(258, -4, 92, '#3C8F34', '#E2F0E0', crest('🌍'))}
    ${g('translate(16 14) rotate(-8 40 40) scale(0.8)', crest('🎲'))}
    ${e(130, 194, 40, 9, '#9DB9CE')}
    ${g('translate(78 46) scale(1.06)', pawnArt('dino', 'happy'))}
  </svg>`;
}
