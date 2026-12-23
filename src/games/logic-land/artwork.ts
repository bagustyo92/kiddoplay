import { artFor, picture, placed, shared } from './glyphs';
import { FLAGS } from './glyphs/flags';
import { c, g, l, p, r, shine, starPath } from './glyphs/pen';
import { PLACES } from './glyphs/places';
import { INSTRUMENTS } from './instruments';
import type { CountryId, MusicInstrumentId, ShapeKind, TextureKind, VisualToken } from './types';

const INK = '#1F2F46';

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function mix(hex: string, other: string, amount: number): string {
  const b = channels(other);
  return `#${channels(hex)
    .map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}

function luminance(hex: string): number {
  const [red, green, blue] = channels(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** 5.6:1 on white leaves 4.5:1 on the dimmer tile face of the dark theme. */
const READABLE = 5.6;
const inks = new Map<string, string>();

/** The same hue, dark enough to be read as a printed letter on a tile. Scaling the channels keeps it vivid. */
export function printInk(hex: string): string {
  let ink = inks.get(hex);
  if (!ink) {
    const low = Math.min(...channels(hex)) * 0.6;
    const pure = channels(hex).map((v) => v - low);
    ink = hex;
    for (let k = 1; 1.05 / (luminance(ink) + 0.05) < READABLE && k > 0.1; k -= 0.02) {
      ink = `#${pure.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('')}`;
    }
    inks.set(hex, ink);
  }
  return ink;
}

const SHAPE_PATHS: Readonly<Record<ShapeKind, string>> = {
  circle: 'M50 8 A40 40 0 1 1 49.9 8 Z',
  square: 'M14 12 H86 V84 H14 Z',
  triangle: 'M50 10 L92 84 H8 Z',
  star: starPath(50, 52, 45, 21),
  heart: 'M50 88 C22 68 7 54 8 34 C9 12 38 6 50 28 C62 6 91 12 92 34 C93 54 78 68 50 88 Z',
  diamond: 'M50 4 L86 48 L50 92 L14 48 Z',
  hexagon: 'M50 6 L87 27 V69 L50 90 L13 69 V27 Z',
  pentagon: 'M50 6 L92 37 L76 86 H24 L8 37 Z',
  oval: 'M50 20 A43 28 0 1 1 49.9 20 Z',
  crescent: 'M68 8 A42 42 0 1 0 68 88 A33 33 0 1 1 68 8 Z',
};

/** A solid game piece: thick lower edge, flat face, one bevel line. */
function shapeArt(shape: ShapeKind, color: string, silhouette: boolean): string {
  const d = SHAPE_PATHS[shape];
  if (silhouette) return p(d, 'currentColor', 'currentColor', 5);
  const edge = mix(color, INK, 0.58);
  const inner = shape === 'crescent' ? '' : g('translate(50 48) scale(0.74) translate(-50 -48)', l(d, mix(color, '#FFFFFF', 0.5), 5));
  return g('translate(0 6)', p(d, edge, edge, 5)) + p(d, color, edge, 5) + inner;
}

export function renderShapeSvg(shape: ShapeKind, color = '#38BDF8', silhouette = false): string {
  return shared(`shape/${shape}/${silhouette ? 'dark' : color}`, shapeArt(shape, color, silhouette));
}

export const renderCountryFlagSvg = (id: CountryId): string => shared(`flag/${id}`, FLAGS[id]);
export const renderLandmarkSvg = (id: CountryId): string => shared(`place/${id}`, PLACES[id]);
export const renderInstrumentSvg = (id: MusicInstrumentId): string => shared(`instrument/${id}`, INSTRUMENTS[id]);

function textureArt(texture: TextureKind, color: string, cloth: string): string {
  const edge = mix(color, INK, 0.42);
  const rows = [22, 50, 78];
  const band = (d: string): string => l(d, edge, 15) + l(d, color, 9);
  const pattern: Record<TextureKind, () => string> = {
    polka: () => [[24, 24], [76, 24], [50, 50], [24, 76], [76, 76]].map(([x, y]) => c(x, y, 11, color, edge, 3)).join(''),
    stripes: () => [14, 41, 68].map((y) => r(5, y, 90, 17, 0, color, edge, 3)).join(''),
    checker: () => Array.from({ length: 16 }, (_, i) => ((i + (i >> 2)) % 2 ? '' : r(6 + (i % 4) * 22, 6 + (i >> 2) * 22, 22, 22, 0, color, edge, 2.4))).join(''),
    zigzag: () => rows.map((y) => band(`M12 ${y + 7} L25 ${y - 7} L37.5 ${y + 7} L50 ${y - 7} L62.5 ${y + 7} L75 ${y - 7} L88 ${y + 7}`)).join(''),
    waves: () => rows.map((y) => band(`M12 ${y} C18 ${y - 14} 31 ${y - 14} 37 ${y} C43 ${y + 14} 57 ${y + 14} 63 ${y} C69 ${y - 14} 82 ${y - 14} 88 ${y}`)).join(''),
    stars: () => [[27, 27], [73, 27], [50, 52], [27, 77], [73, 77]].map(([x, y]) => p(starPath(x, y, 15, 7), color, edge, 3)).join(''),
  };
  return r(4, 4, 92, 92, 5, cloth) + pattern[texture]() + r(4, 4, 92, 92, 5, 'none', '#5B6B86', 4);
}

export function renderTextureSvg(texture: TextureKind, color = '#EC4899', cloth = '#FEF3C7'): string {
  return shared(`cloth/${texture}/${color}/${cloth}`, textureArt(texture, color, cloth));
}

/** Four little pictures. Mutation 0 is the original; 1 to 3 each change one clear thing. */
const TWINS: ReadonlyArray<(mutation: number) => string> = [
  (m) => {
    const [roof, roofEdge] = m === 1 ? ['#4E9BE0', '#14508A'] : ['#F0443E', '#7C100C'];
    const [door, doorEdge] = m === 3 ? ['#5CBF4A', '#22661F'] : ['#FFB02E', '#7A4306'];
    return (
      (m === 2 ? '' : r(66, 10, 14, 32, 0, '#C9743A', '#6B3712')) + r(18, 46, 64, 44, 1, '#FFF1CC', '#7A4A20') + p('M50 8 L94 50 H6 Z', roof, roofEdge) +
      p('M41 90 V70 C41 60 59 60 59 70 V90 Z', door, doorEdge) + r(23, 60, 13, 13, 1, '#BFE6F8', '#7A4A20', 3) + r(64, 60, 13, 13, 1, '#BFE6F8', '#7A4A20', 3)
    );
  },
  (m) => {
    const [fin, finEdge] = m === 1 ? ['#5CBF4A', '#22661F'] : ['#F0443E', '#7C100C'];
    const [glass, glassEdge] = m === 2 ? ['#FFD23F', '#8F6200'] : ['#58C4F0', '#14508A'];
    return (
      (m === 3 ? '' : c(16, 20, 9, '#FFD23F', '#8F6200', 3.4)) + p('M36 54 C20 58 14 72 14 86 C24 80 32 78 38 78 Z M64 54 C80 58 86 72 86 86 C76 80 68 78 62 78 Z', fin, finEdge) +
      p('M41 78 H59 C64 88 56 98 50 98 C44 98 36 88 41 78 Z', '#FFA62B', '#B4540A') + p('M50 2 C70 12 74 48 64 80 H36 C26 48 30 12 50 2 Z', '#F5F8FC', '#33425E') + c(50, 42, 13, glass, glassEdge, 5) + l('M36 68 H64', '#A9B8CC', 5)
    );
  },
  (m) => {
    const [left, leftEdge] = m === 1 ? ['#A46BD8', '#4E2280'] : ['#F0443E', '#7C100C'];
    const [right, rightEdge] = m === 2 ? ['#5CBF4A', '#22661F'] : ['#FFD23F', '#8F6200'];
    const [hull, hullEdge] = m === 3 ? ['#4E9BE0', '#14508A'] : ['#C9743A', '#5A2E0E'];
    return (
      l('M50 6 V68', '#5A3614', 6) + p('M45 12 V60 H12 Z', left, leftEdge) + p('M55 18 V60 H86 Z', right, rightEdge) + p('M6 68 H94 C90 82 82 88 74 88 H26 C18 88 10 82 6 68 Z', hull, hullEdge) +
      l('M2 94 C12 88 20 88 28 94 C38 100 46 88 56 94 C66 100 74 88 82 94 C88 97 94 96 98 92', '#2F93DB', 5)
    );
  },
  (m) => {
    const [icing, icingEdge] = m === 1 ? ['#58B8F0', '#14508A'] : ['#FF8AB8', '#8A1C4A'];
    const [cherry, cherryEdge] = m === 2 ? ['#5CBF4A', '#22661F'] : ['#F0443E', '#7C100C'];
    const dots = m === 3 ? '' : [[28, 50, '#FFD23F'], [42, 40, '#FFFFFF'], [58, 50, '#FFD23F'], [72, 46, '#FFFFFF'], [44, 54, '#FFFFFF']].map(([x, y, f]) => c(Number(x), Number(y), 4, String(f))).join('');
    return (
      p('M22 60 H78 L70 94 H30 Z', '#E9A24A', '#6E390C') + l('M36 64 L40 90 M50 64 V90 M64 64 L60 90', '#6E390C', 3.4) + p('M50 24 C70 22 78 32 78 40 C92 42 92 62 78 62 C70 68 62 66 60 62 C54 68 46 68 40 62 C36 66 26 68 22 62 C8 62 8 42 22 40 C22 32 30 22 50 24 Z', icing, icingEdge) + dots +
      c(50, 16, 11, cherry, cherryEdge) + shine(46, 12, 3.4, 2, -30, 0.8)
    );
  },
];

const TWIN_GROUNDS = ['#DDF0FB', '#E4E0FA', '#D8EEFB', '#FFEAF1'];

export function renderTwinArtSvg(variant = 0, mutation = 0): string {
  const v = Math.abs(variant) % TWINS.length;
  return shared(`twin/${v}/${mutation}`, TWINS[v](mutation));
}

const at = (x: number, y: number, size: number, art: string): string => g(`translate(${x} ${y}) scale(${size / 100}) translate(-50 -50)`, art);

/** The later drawing in each pair is the one in front. */
const SCENES: ReadonlyArray<{ ground: string; art: () => string }> = [
  { ground: '#DDF0FB', art: () => at(36, 36, 66, artFor('☀️') ?? '') + at(60, 64, 76, artFor('☁️') ?? '') },
  { ground: '#FFF3CF', art: () => at(38, 38, 66, shapeArt('square', '#38BDF8', false)) + at(62, 60, 70, shapeArt('star', '#EF4444', false)) },
  { ground: '#E0F5E0', art: () => at(40, 44, 84, artFor('🌳') ?? '') + at(66, 66, 58, shapeArt('heart', '#EC4899', false)) },
  { ground: '#EAE4FB', art: () => at(38, 42, 74, shapeArt('crescent', '#8B5CF6', false)) + at(64, 62, 58, shapeArt('circle', '#FACC15', false)) },
];

export function renderLayerSceneSvg(variant = 0): string {
  const v = Math.abs(variant) % SCENES.length;
  return shared(`scene/${v}`, SCENES[v].art());
}

const COUNT_ROWS: Readonly<Record<number, readonly number[]>> = {
  1: [1], 2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 1, 2], 6: [3, 3], 7: [2, 3, 2], 8: [3, 2, 3], 9: [3, 3, 3], 10: [3, 4, 3],
};

export function renderCountDotsSvg(count: number, color = '#FF6B6B', glyph = '●'): string {
  const n = Math.max(1, Math.min(10, count));
  const rows = COUNT_ROWS[n];
  const size = n === 1 ? 70 : n <= 4 ? 42 : n <= 6 ? 31 : n <= 9 ? 29 : 24.5;
  const step = n <= 4 ? 48 : n <= 9 ? 33 : 26;
  const counter = c(50, 50, 42, color, mix(color, INK, 0.58), 9) + c(50, 50, 25, 'none', mix(color, '#FFFFFF', 0.5), 7);
  const lift = rows.length === 3 ? 33 : step;
  const items = rows
    .flatMap((inRow, row) => Array.from({ length: inRow }, (_, i) => [50 + (i - (inRow - 1) / 2) * step, 50 + (row - (rows.length - 1) / 2) * lift]))
    .map(([x, y]) => (glyph === '●' ? placed(`counter/${color}`, counter, x, y, size) : placed(glyph, artFor(glyph) ?? '', x, y, size)))
    .join('');
  return `<svg viewBox="0 0 100 100" class="ll-pic" aria-hidden="true">${items}</svg>`;
}

function patternTileArt(variant: number, one: string, two: string): string {
  const inner = [
    () => p('M6 6 H94 L6 94 Z', one) + p('M94 6 V94 H6 Z', two),
    () => r(6, 6, 88, 88, 0, two) + c(50, 50, 30, one, '#FFFFFF', 4),
    () => r(6, 6, 88, 88, 0, two) + r(6, 6, 44, 44, 0, one) + r(50, 50, 44, 44, 0, one),
    () => r(6, 6, 88, 88, 0, one) + p('M50 14 L86 50 L50 86 L14 50 Z', two, '#FFFFFF', 4),
  ][variant]();
  return inner + r(6, 6, 88, 88, 4, 'none', mix(mix(one, two, 0.5), INK, 0.66), 5);
}

const SPLASH = 'M50 6 C62 4 66 14 76 16 C90 18 88 32 92 42 C98 54 90 62 88 72 C84 88 70 84 60 92 C48 98 40 88 28 88 C12 86 16 72 8 62 C0 50 10 42 10 32 C12 16 28 20 36 12 C40 8 44 6 50 6 Z';

/** A splash of paint, always the same outline so only its colour can be compared. */
export function renderPaint(color: string): string {
  return shared(`paint/${color}`, p(SPLASH, color, mix(color, INK, 0.5), 5) + shine(32, 32, 10, 6, -40, 0.55));
}

/** Printed letters and digits. The game font comes from the stylesheet. */
export function renderPrint(text: string, color = INK): string {
  const up = text.endsWith('↑');
  const word = up ? text.slice(0, -1) : text;
  const size = word.length > 2 ? 48 : word.length === 2 ? 66 : 88;
  return `<svg viewBox="0 0 100 100" class="ll-pic ll-print" aria-hidden="true"><text x="${up ? 40 : 50}" y="${50 + size * 0.35}" text-anchor="middle" font-size="${up ? 54 : size}" fill="${printInk(color)}">${word}</text>${
    up ? `<path d="M84 64 V32 M72 44 L84 31 L96 44" fill="none" stroke="${printInk(color)}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` : ''
  }</svg>`;
}

/** Colour of the printed card face behind a token. */
export function tokenFace(token: VisualToken): string {
  if (token.kind === 'emoji-badge') return token.silhouette ? '#FFFFFF' : (token.color ?? '#FFF8E7');
  if (token.kind === 'twin-art') return TWIN_GROUNDS[Math.abs(token.variant ?? 0) % TWIN_GROUNDS.length];
  if (token.kind === 'layer-scene') return SCENES[Math.abs(token.variant ?? 0) % SCENES.length].ground;
  if (token.kind === 'landmark') return '#DDF0FB';
  if (token.kind === 'instrument') return '#FFF3DC';
  return '#FFFFFF';
}

/** `--face` for a tile, plus the calmer face the dark theme uses. */
export const faceStyle = (token: VisualToken): string => {
  const face = tokenFace(token);
  return `--face:${face};--face-night:${mix(face, '#8FA3CC', 0.26)}`;
};

function tokenArt(token: VisualToken): string {
  switch (token.kind) {
    case 'shape':
      return renderShapeSvg(token.shape ?? 'circle', token.color, token.silhouette);
    case 'flag':
      return renderCountryFlagSvg(token.countryId ?? 'id');
    case 'landmark':
      return renderLandmarkSvg(token.countryId ?? 'id');
    case 'instrument':
      return renderInstrumentSvg(token.instrument ?? 'piano');
    case 'texture':
      return renderTextureSvg(token.texture ?? 'polka', token.color, token.accent);
    case 'twin-art':
      return renderTwinArtSvg(token.variant, token.mutation);
    case 'layer-scene':
      return renderLayerSceneSvg(token.variant);
    case 'tile-pattern': {
      const one = token.color ?? '#EC4899';
      const two = token.accent ?? '#38BDF8';
      const v = Math.abs(token.variant ?? 0) % 4;
      return shared(`mosaic/${v}/${one}/${two}`, patternTileArt(v, one, two));
    }
    case 'count-dots':
      return renderCountDotsSvg(token.count ?? 1, token.color, token.glyph);
    case 'color-swatch':
      return renderPaint(token.color ?? '#EF4444');
    case 'number':
    case 'letter':
      return renderPrint(token.glyph ?? '?', token.color);
    default:
      return picture(token.glyph ?? '⭐', { word: token.label?.en, silhouette: token.silhouette });
  }
}

export function renderTokenSvg(token: VisualToken): string {
  const size = token.scale && token.scale !== 1 ? ` style="transform:scale(${token.scale})"` : '';
  return `<span class="ll-token"${size}>${tokenArt(token)}</span>`;
}
