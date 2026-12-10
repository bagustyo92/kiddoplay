import type { LogicWorldId } from '../../core/types';
import { renderCountryFlagSvg, renderInstrumentSvg, renderLandmarkSvg } from './artwork';
import type { WonderToyDef } from './types';

function makeBadgeToySvg(bg: string, accent: string, emoji: string, extra = ''): string {
  return `<svg viewBox="0 0 100 100" class="ll-toy-svg" aria-hidden="true">
    <defs>
      <radialGradient id="toyGlow-${bg.replace('#', '')}" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="${bg}"/>
      </radialGradient>
    </defs>
    <ellipse cx="50" cy="87" rx="28" ry="8" fill="rgba(15,23,42,0.16)"/>
    <circle cx="50" cy="50" r="39" fill="url(#toyGlow-${bg.replace('#', '')})" stroke="${accent}" stroke-width="5"/>
    <circle cx="50" cy="50" r="32" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="6 5" opacity="0.7"/>
    ${extra}
    <text x="50" y="64" text-anchor="middle" font-size="42">${emoji}</text>
  </svg>`;
}

/**
 * 36 Interactive Wonder Island Toys (4 per World).
 * Every toy is draggable onto the shared Wonder Island and dances + plays procedural SFX on tap!
 */
export const WONDER_TOYS: readonly WonderToyDef[] = [
  // ---- 1. Numbers (4) ----
  {
    id: 'numbers-rocket',
    worldId: 'numbers',
    title: { id: 'Roket 1-2-3', en: '1-2-3 Rocket' },
    soundVariant: 7,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#FFE4E6', '#FF595E', '🚀'),
  },
  {
    id: 'numbers-castle',
    worldId: 'numbers',
    title: { id: 'Istana Balok', en: 'Block Castle' },
    soundVariant: 1,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#FEE2E2', '#EF4444', '🏰'),
  },
  {
    id: 'numbers-abacus',
    worldId: 'numbers',
    title: { id: 'Pohon Sempoa', en: 'Abacus Tree' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FEF3C7', '#F59E0B', '🧮'),
  },
  {
    id: 'numbers-bot',
    worldId: 'numbers',
    title: { id: 'Robot Hitung', en: 'Count Bot' },
    soundVariant: 4,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#FCE7F3', '#EC4899', '🤖'),
  },

  // ---- 2. Letters (4) ----
  {
    id: 'letters-train',
    worldId: 'letters',
    title: { id: 'Kereta ABC', en: 'ABC Train' },
    soundVariant: 4,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#FFEDD5', '#F97316', '🚂'),
  },
  {
    id: 'letters-balloon',
    worldId: 'letters',
    title: { id: 'Balon Huruf', en: 'Letter Balloon' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FEF9C3', '#EAB308', '🎈'),
  },
  {
    id: 'letters-owl',
    worldId: 'letters',
    title: { id: 'Burung Hantu Buku', en: 'Book Owl' },
    soundVariant: 7,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#FDE68A', '#D97706', '🦉'),
  },
  {
    id: 'letters-books',
    worldId: 'letters',
    title: { id: 'Menara Cerita', en: 'Story Tower' },
    soundVariant: 0,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#FFEDD5', '#EA580C', '📚'),
  },

  // ---- 3. Colors (4) ----
  {
    id: 'colors-fountain',
    worldId: 'colors',
    title: { id: 'Air Mancur Pelangi', en: 'Rainbow Fountain' },
    soundVariant: 6,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FDF2F8', '#EC4899', '🌈'),
  },
  {
    id: 'colors-ferris',
    worldId: 'colors',
    title: { id: 'Bianglala Warna', en: 'Color Wheel' },
    soundVariant: 1,
    animStyle: 'spin',
    renderSvg: () => makeBadgeToySvg('#FCE7F3', '#DB2777', '🎡'),
  },
  {
    id: 'colors-butterfly',
    worldId: 'colors',
    title: { id: 'Kupu-kupu Prisma', en: 'Prism Butterfly' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FAE8FF', '#C026D3', '🦋'),
  },
  {
    id: 'colors-carousel',
    worldId: 'colors',
    title: { id: 'Komidi Putar', en: 'Candy Carousel' },
    soundVariant: 0,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#FFE4E6', '#F43F5E', '🎠'),
  },

  // ---- 4. Shapes (4) ----
  {
    id: 'shapes-observatory',
    worldId: 'shapes',
    title: { id: 'Teleskop Bintang', en: 'Star Telescope' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#E0F2FE', '#0EA5E9', '🔭'),
  },
  {
    id: 'shapes-tent',
    worldId: 'shapes',
    title: { id: 'Tenda Segitiga', en: 'Triangle Tent' },
    soundVariant: 2,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#BAE6FD', '#0284C7', '🎪'),
  },
  {
    id: 'shapes-kite',
    worldId: 'shapes',
    title: { id: 'Layangan Berlian', en: 'Diamond Kite' },
    soundVariant: 6,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#DBEAFE', '#3B82F6', '🪁'),
  },
  {
    id: 'shapes-gem',
    worldId: 'shapes',
    title: { id: 'Kristal Ajaib', en: 'Magic Crystal' },
    soundVariant: 3,
    animStyle: 'spin',
    renderSvg: () => makeBadgeToySvg('#E0F2FE', '#06B6D4', '💎'),
  },

  // ---- 5. Logic (4) ----
  {
    id: 'logic-knight',
    worldId: 'logic',
    title: { id: 'Kuda Catur', en: 'Chess Knight' },
    soundVariant: 0,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#EDE9FE', '#8B5CF6', '♞'),
  },
  {
    id: 'logic-gears',
    worldId: 'logic',
    title: { id: 'Menara Roda Gigi', en: 'Gear Tower' },
    soundVariant: 2,
    animStyle: 'spin',
    renderSvg: () => makeBadgeToySvg('#F3E8FF', '#7C3AED', '⚙️'),
  },
  {
    id: 'logic-bulb',
    worldId: 'logic',
    title: { id: 'Lampu Ide Ajaib', en: 'Idea Lamp' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FEF3C7', '#8B5CF6', '💡'),
  },
  {
    id: 'logic-puzzle',
    worldId: 'logic',
    title: { id: 'Gerbang Puzzle', en: 'Puzzle Arch' },
    soundVariant: 1,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#E0E7FF', '#6366F1', '🧩'),
  },

  // ---- 6. Art (4) ----
  {
    id: 'art-easel',
    worldId: 'art',
    title: { id: 'Studio Lukis', en: 'Art Easel' },
    soundVariant: 6,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#FFF1F2', '#F43F5E', '🎨'),
  },
  {
    id: 'art-crown',
    worldId: 'art',
    title: { id: 'Patung Mahkota', en: 'Golden Crown' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FEF9C3', '#EAB308', '👑'),
  },
  {
    id: 'art-origami',
    worldId: 'art',
    title: { id: 'Kolam Origami', en: 'Origami Swan' },
    soundVariant: 5,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FCE7F3', '#EC4899', '🦢'),
  },
  {
    id: 'art-unicorn',
    worldId: 'art',
    title: { id: 'Patung Unicorn', en: 'Unicorn Statue' },
    soundVariant: 3,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#FAE8FF', '#A855F7', '🦄'),
  },

  // ---- 7. Music (4 — Real playable instruments!) ----
  {
    id: 'music-piano',
    worldId: 'music',
    title: { id: 'Grand Piano', en: 'Grand Piano' },
    soundVariant: 0,
    animStyle: 'bounce',
    renderSvg: () => renderInstrumentSvg('piano'),
  },
  {
    id: 'music-xylophone',
    worldId: 'music',
    title: { id: 'Xilofon Pelangi', en: 'Rainbow Xylophone' },
    soundVariant: 1,
    animStyle: 'wiggle',
    renderSvg: () => renderInstrumentSvg('xylophone'),
  },
  {
    id: 'music-drum',
    worldId: 'music',
    title: { id: 'Panggung Drum', en: 'Drum Stage' },
    soundVariant: 2,
    animStyle: 'bounce',
    renderSvg: () => renderInstrumentSvg('drum'),
  },
  {
    id: 'music-guitar',
    worldId: 'music',
    title: { id: 'Gitar Ceria', en: 'Happy Guitar' },
    soundVariant: 5,
    animStyle: 'wiggle',
    renderSvg: () => renderInstrumentSvg('guitar'),
  },

  // ---- 8. Natural World (4) ----
  {
    id: 'nature-elephant',
    worldId: 'nature',
    title: { id: 'Gajah Ceria', en: 'Happy Elephant' },
    soundVariant: 4,
    animStyle: 'bounce',
    renderSvg: () => makeBadgeToySvg('#DCFCE7', '#22C55E', '🐘'),
  },
  {
    id: 'nature-sakura',
    worldId: 'nature',
    title: { id: 'Pohon Sakura', en: 'Blossom Tree' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#FCE7F3', '#EC4899', '🌸'),
  },
  {
    id: 'nature-penguin',
    worldId: 'nature',
    title: { id: 'Penguin Kutub', en: 'Arctic Penguin' },
    soundVariant: 7,
    animStyle: 'wiggle',
    renderSvg: () => makeBadgeToySvg('#E0F2FE', '#0EA5E9', '🐧'),
  },
  {
    id: 'nature-whale',
    worldId: 'nature',
    title: { id: 'Paus Sahabat', en: 'Friendly Whale' },
    soundVariant: 6,
    animStyle: 'float',
    renderSvg: () => makeBadgeToySvg('#DBEAFE', '#2563EB', '🐳'),
  },

  // ---- 9. Countries (4 — Iconic Landmarks!) ----
  {
    id: 'countries-borobudur',
    worldId: 'countries',
    title: { id: 'Candi Borobudur', en: 'Borobudur 🇮🇩' },
    soundVariant: 1,
    animStyle: 'bounce',
    renderSvg: () => renderLandmarkSvg('id'),
  },
  {
    id: 'countries-eiffel',
    worldId: 'countries',
    title: { id: 'Menara Eiffel', en: 'Eiffel Tower 🇫🇷' },
    soundVariant: 0,
    animStyle: 'wiggle',
    renderSvg: () => renderLandmarkSvg('fr'),
  },
  {
    id: 'countries-fuji',
    worldId: 'countries',
    title: { id: 'Gunung Fuji', en: 'Mt. Fuji 🇯🇵' },
    soundVariant: 3,
    animStyle: 'float',
    renderSvg: () => renderLandmarkSvg('jp'),
  },
  {
    id: 'countries-pyramid',
    worldId: 'countries',
    title: { id: 'Piramida Mesir', en: 'Pyramids 🇪🇬' },
    soundVariant: 4,
    animStyle: 'bounce',
    renderSvg: () => renderLandmarkSvg('eg'),
  },
];

export const ALL_WONDER_TOY_IDS: readonly string[] = WONDER_TOYS.map((t) => t.id);

export function getWonderToy(toyId: string): WonderToyDef {
  return WONDER_TOYS.find((t) => t.id === toyId) ?? WONDER_TOYS[0];
}

export function getWonderToyIdsForWorld(worldId: LogicWorldId): string[] {
  return WONDER_TOYS.filter((t) => t.worldId === worldId).map((t) => t.id);
}

/** Scenic panoramic Wonder Island SVG backdrop where kids place all 36 living toys */
export function renderWonderIslandBackdropSvg(): string {
  return `<svg viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" class="ll-island-bg-svg" aria-hidden="true">
    <defs>
      <linearGradient id="llIslandSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#60D5FF"/>
        <stop offset="56%" stop-color="#C8F4FF"/>
        <stop offset="100%" stop-color="#FFF7D6"/>
      </linearGradient>
      <linearGradient id="llIslandSea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0284C7"/>
      </linearGradient>
      <linearGradient id="llIslandGrass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#86EFAC"/>
        <stop offset="100%" stop-color="#22C55E"/>
      </linearGradient>
    </defs>
    <!-- Sky -->
    <rect width="800" height="460" fill="url(#llIslandSky)"/>
    <!-- Smiling sun -->
    <circle cx="105" cy="76" r="40" fill="#FDE047" opacity="0.45"/>
    <circle cx="105" cy="76" r="28" fill="#FACC15"/>
    <!-- Soft pastel rainbow -->
    <path d="M180 280 A230 200 0 0 1 620 280" fill="none" stroke="#FF8FAB" stroke-width="14" opacity="0.35"/>
    <path d="M196 280 A214 184 0 0 1 604 280" fill="none" stroke="#FDE047" stroke-width="14" opacity="0.4"/>
    <path d="M212 280 A198 168 0 0 1 588 280" fill="none" stroke="#7DD3FC" stroke-width="14" opacity="0.4"/>
    <!-- Fluffy clouds -->
    <g fill="#FFFFFF" opacity="0.9">
      <circle cx="230" cy="72" r="22"/><circle cx="258" cy="64" r="28"/><circle cx="288" cy="74" r="20"/>
      <circle cx="620" cy="86" r="20"/><circle cx="648" cy="78" r="26"/><circle cx="676" cy="88" r="19"/>
    </g>
    <!-- Sparkling ocean -->
    <rect x="0" y="295" width="800" height="165" fill="url(#llIslandSea)"/>
    <path d="M24 340 Q64 330 104 340 T184 340 M600 356 Q640 346 680 356 T760 356 M340 428 Q390 418 440 428 T540 428" fill="none" stroke="#BAE6FD" stroke-width="5" stroke-linecap="round" opacity="0.65"/>
    <!-- Sandy beach rim -->
    <ellipse cx="400" cy="348" rx="340" ry="76" fill="#FDE68A"/>
    <!-- Main lush Wonder Island meadow hills -->
    <ellipse cx="400" cy="322" rx="310" ry="78" fill="url(#llIslandGrass)"/>
    <ellipse cx="240" cy="280" rx="145" ry="62" fill="#4ADE80"/>
    <ellipse cx="565" cy="285" rx="150" ry="66" fill="#34D399"/>
    <ellipse cx="400" cy="296" rx="185" ry="54" fill="#86EFAC"/>
    <!-- Cute winding stone path -->
    <path d="M210 345 Q310 310 400 325 T585 335" fill="none" stroke="#FEF3C7" stroke-width="18" stroke-linecap="round" stroke-dasharray="2 28"/>
    <!-- Little decorative daisies -->
    <circle cx="165" cy="315" r="5" fill="#FFFDF5"/>
    <circle cx="635" cy="318" r="5" fill="#FF9EBB"/>
    <circle cx="480" cy="265" r="4.5" fill="#FDE047"/>
    <circle cx="315" cy="262" r="4.5" fill="#FFFDF5"/>
  </svg>`;
}

// Keep unused import check satisfied if country flag helper is leveraged in future
export const _flagRef = renderCountryFlagSvg;
