import type { LogicWorldId } from '../../core/types';
import type {
  BilingualText,
  CountryId,
  LogicStageDef,
  LogicWorldDef,
  MusicInstrumentId,
  ShapeKind,
} from './types';

export const TOTAL_LOGIC_LAND_STAGES = 90;

export const LOGIC_WORLDS: readonly LogicWorldDef[] = [
  {
    id: 'numbers',
    index: 0,
    icon: '🔢',
    title: { id: 'Angka', en: 'Numbers' },
    accentColor: '#FF595E',
    gradient: 'linear-gradient(145deg, #FF758F 0%, #FF595E 100%)',
    softBg: '#FFF1F2',
  },
  {
    id: 'letters',
    index: 1,
    icon: '🔤',
    title: { id: 'Huruf', en: 'Letters' },
    accentColor: '#F97316',
    gradient: 'linear-gradient(145deg, #FDBA74 0%, #F97316 100%)',
    softBg: '#FFF7ED',
  },
  {
    id: 'colors',
    index: 2,
    icon: '🎨',
    title: { id: 'Warna', en: 'Colors' },
    accentColor: '#EC4899',
    gradient: 'linear-gradient(145deg, #F472B6 0%, #EC4899 100%)',
    softBg: '#FDF2F8',
  },
  {
    id: 'shapes',
    index: 3,
    icon: '🔷',
    title: { id: 'Bentuk', en: 'Shapes' },
    accentColor: '#0EA5E9',
    gradient: 'linear-gradient(145deg, #7DD3FC 0%, #0EA5E9 100%)',
    softBg: '#F0F9FF',
  },
  {
    id: 'logic',
    index: 4,
    icon: '🧠',
    title: { id: 'Logika', en: 'Logic' },
    accentColor: '#8B5CF6',
    gradient: 'linear-gradient(145deg, #C4B5FD 0%, #8B5CF6 100%)',
    softBg: '#F5F3FF',
  },
  {
    id: 'art',
    index: 5,
    icon: '🖌️',
    title: { id: 'Seni', en: 'Art' },
    accentColor: '#F43F5E',
    gradient: 'linear-gradient(145deg, #FDA4AF 0%, #E11D48 100%)',
    softBg: '#FFF1F2',
  },
  {
    id: 'music',
    index: 6,
    icon: '🎵',
    title: { id: 'Musik', en: 'Music' },
    accentColor: '#14B8A6',
    gradient: 'linear-gradient(145deg, #5EEAD4 0%, #0D9488 100%)',
    softBg: '#F0FDFA',
  },
  {
    id: 'nature',
    index: 7,
    icon: '🌿',
    title: { id: 'Alam', en: 'Nature' },
    accentColor: '#22C55E',
    gradient: 'linear-gradient(145deg, #86EFAC 0%, #16A34A 100%)',
    softBg: '#F0FDF4',
  },
  {
    id: 'countries',
    index: 8,
    icon: '🌍',
    title: { id: 'Negara', en: 'Countries' },
    accentColor: '#3B82F6',
    gradient: 'linear-gradient(145deg, #93C5FD 0%, #2563EB 100%)',
    softBg: '#EFF6FF',
  },
];

export function getLogicWorld(worldId: LogicWorldId): LogicWorldDef {
  return LOGIC_WORLDS.find((w) => w.id === worldId) ?? LOGIC_WORLDS[0];
}

interface StageBlueprint {
  title: BilingualText;
  icon: string;
  mechanicTag: string;
}

const WORLD_STAGE_BLUEPRINTS: Record<LogicWorldId, readonly StageBlueprint[]> = {
  numbers: [
    { title: { id: 'Hitung 1–4', en: 'Count 1–4' }, icon: '🍎', mechanicTag: 'count-easy' },
    { title: { id: 'Jumlah Sama', en: 'Equal Groups' }, icon: '⚖️', mechanicTag: 'equal-groups' },
    { title: { id: 'Kecil vs Besar', en: 'Small vs Big' }, icon: '🧺', mechanicTag: 'sort-size' },
    { title: { id: 'Tangga Angka', en: 'Number Ladder' }, icon: '📶', mechanicTag: 'order-easy' },
    { title: { id: 'Hitung 5–10', en: 'Count 5–10' }, icon: '⭐', mechanicTag: 'count-med' },
    { title: { id: 'Timbangan Angka', en: 'Number Balance' }, icon: '⚖️', mechanicTag: 'balance-num' },
    { title: { id: 'Pola Lompat', en: 'Skip Patterns' }, icon: '🐸', mechanicTag: 'skip-pattern' },
    { title: { id: 'Urut 4 Angka', en: 'Order 1–15' }, icon: '🚀', mechanicTag: 'order-hard' },
    { title: { id: 'Tebak Jumlah', en: 'Block Sum' }, icon: '🧱', mechanicTag: 'block-sum' },
    { title: { id: 'Kotak Ajaib', en: 'Magic Sum 2×2' }, icon: '✨', mechanicTag: 'magic-sum' },
  ],
  letters: [
    { title: { id: 'Besar & Kecil A–J', en: 'Big & Small A–J' }, icon: '🅰️', mechanicTag: 'case-aj' },
    { title: { id: 'Huruf Ganjil', en: 'Odd Letter Out' }, icon: '🔍', mechanicTag: 'odd-letter' },
    { title: { id: 'Besar & Kecil K–Z', en: 'Big & Small K–Z' }, icon: '🔤', mechanicTag: 'case-kz' },
    { title: { id: 'Huruf Awal', en: 'First Letter' }, icon: '🍎', mechanicTag: 'first-letter-easy' },
    { title: { id: 'Sortir Huruf', en: 'Sort Letters' }, icon: '🧺', mechanicTag: 'sort-letters' },
    { title: { id: 'Kereta ABC', en: 'ABC Train' }, icon: '🚂', mechanicTag: 'abc-missing' },
    { title: { id: 'Urut Alfabet', en: 'ABC Order' }, icon: '📶', mechanicTag: 'abc-order' },
    { title: { id: 'Susun Kata 3', en: '3-Letter Words' }, icon: '🧩', mechanicTag: 'word-3' },
    { title: { id: 'Master Huruf A–Z', en: 'A–Z Picture Master' }, icon: '🌟', mechanicTag: 'first-letter-all' },
    { title: { id: 'Susun Kata 4', en: '4-Letter Words' }, icon: '🏆', mechanicTag: 'word-4' },
  ],
  colors: [
    { title: { id: 'Warna Benda', en: 'Object Colors' }, icon: '🍓', mechanicTag: 'object-color' },
    { title: { id: 'Sortir 2 Ember', en: '2-Bucket Sort' }, icon: '🪣', mechanicTag: 'sort-2color' },
    { title: { id: 'Warna Berbeda', en: 'Odd Color Out' }, icon: '🔍', mechanicTag: 'odd-color' },
    { title: { id: 'Pola AB', en: 'AB Color Pattern' }, icon: '🔴', mechanicTag: 'pattern-ab' },
    { title: { id: 'Sortir 3 Ember', en: '3-Bucket Sort' }, icon: '🌈', mechanicTag: 'sort-3color' },
    { title: { id: 'Campur Cat', en: 'Paint Mixer' }, icon: '🧪', mechanicTag: 'mix-forward' },
    { title: { id: 'Pola ABC', en: 'ABC Color Pattern' }, icon: '🟡', mechanicTag: 'pattern-abc' },
    { title: { id: 'Gradasi Warna', en: 'Shade Ladder' }, icon: '📶', mechanicTag: 'shade-order' },
    { title: { id: 'Resep Warna', en: 'Color Recipe' }, icon: '🎨', mechanicTag: 'mix-reverse' },
    { title: { id: 'Matriks Warna', en: 'Color Matrix 2×2' }, icon: '✨', mechanicTag: 'color-matrix' },
  ],
  shapes: [
    { title: { id: 'Bentuk Dasar', en: 'Basic Shapes' }, icon: '🔷', mechanicTag: 'shape-match' },
    { title: { id: 'Bentuk Nyata', en: 'Real-Life Shapes' }, icon: '🍕', mechanicTag: 'real-shapes' },
    { title: { id: 'Tebak Bayangan', en: 'Shadow Match' }, icon: '👤', mechanicTag: 'shadow-match' },
    { title: { id: 'Lengkung vs Lurus', en: 'Curved vs Straight' }, icon: '🧺', mechanicTag: 'sort-shapes' },
    { title: { id: 'Tangram Mini', en: '2-Piece Tangram' }, icon: '🏠', mechanicTag: 'tangram-easy' },
    { title: { id: 'Pola Bentuk', en: 'Shape Pattern' }, icon: '⭐', mechanicTag: 'shape-pattern' },
    { title: { id: 'Bentuk Rahasia', en: 'Hidden Shape' }, icon: '🔎', mechanicTag: 'hidden-shape' },
    { title: { id: 'Hitung Sisi', en: 'Count Sides' }, icon: '📐', mechanicTag: 'count-sides' },
    { title: { id: 'Tangram Master', en: '3-Piece Tangram' }, icon: '🚀', mechanicTag: 'tangram-hard' },
    { title: { id: 'Sudoku Bentuk', en: 'Shape Sudoku 3×3' }, icon: '🧩', mechanicTag: 'shape-sudoku' },
  ],
  logic: [
    { title: { id: 'Bukan Sejenis', en: 'Odd One Out' }, icon: '🔍', mechanicTag: 'odd-easy' },
    { title: { id: 'Pasangan Logis', en: 'Logical Pairs' }, icon: '🔑', mechanicTag: 'logic-pairs' },
    { title: { id: 'Urut Ukuran', en: 'Size Order' }, icon: '📏', mechanicTag: 'size-order' },
    { title: { id: 'Urutan Cerita', en: 'Cause & Effect' }, icon: '🐣', mechanicTag: 'cause-effect' },
    { title: { id: 'Sortir Pintar', en: 'Smart Sort' }, icon: '🧺', mechanicTag: 'logic-sort' },
    { title: { id: 'Detektif Ganjil', en: 'Tricky Odd Out' }, icon: '🕵️', mechanicTag: 'odd-tricky' },
    { title: { id: 'Matriks Pola', en: 'Pattern Matrix' }, icon: '🧩', mechanicTag: 'logic-matrix' },
    { title: { id: 'Timbangan Berat', en: 'Heavy vs Light' }, icon: '⚖️', mechanicTag: 'heavy-balance' },
    { title: { id: 'Sudoku 3×3', en: 'Picture Sudoku 3×3' }, icon: '🍎', mechanicTag: 'sudoku-3' },
    { title: { id: 'Sudoku 4×4', en: 'Master Sudoku 4×4' }, icon: '👑', mechanicTag: 'sudoku-4' },
  ],
  art: [
    { title: { id: 'Lukisan Kembar', en: 'Spot the Twin' }, icon: '🖼️', mechanicTag: 'spot-twin' },
    { title: { id: 'Cocok Tekstur', en: 'Texture Match' }, icon: '🧶', mechanicTag: 'texture-match' },
    { title: { id: 'Cermin Mudah', en: 'Easy Mirror' }, icon: '🦋', mechanicTag: 'mirror-easy' },
    { title: { id: 'Mosaik Ubin', en: 'Tile Mosaic' }, icon: '💠', mechanicTag: 'tile-mosaic' },
    { title: { id: 'Depan & Belakang', en: 'Front & Back' }, icon: '☁️', mechanicTag: 'layers-front' },
    { title: { id: 'Cermin Kreatif', en: 'Creative Mirror' }, icon: '💖', mechanicTag: 'mirror-med' },
    { title: { id: 'Tiru Mosaik 3×3', en: '3×3 Pixel Copy' }, icon: '🎨', mechanicTag: 'mosaic-3' },
    { title: { id: 'Hangat vs Sejuk', en: 'Warm vs Cool' }, icon: '☀️', mechanicTag: 'warm-cool-sort' },
    { title: { id: 'Cermin Master', en: 'Master Mirror' }, icon: '🚀', mechanicTag: 'mirror-hard' },
    { title: { id: 'Mosaik 4×4', en: '4×4 Master Art' }, icon: '👑', mechanicTag: 'mosaic-4' },
  ],
  music: [
    { title: { id: 'Tebak Instrumen', en: 'Guess Instrument' }, icon: '🎹', mechanicTag: 'inst-sound' },
    { title: { id: 'Tinggi vs Rendah', en: 'High vs Low' }, icon: '🐦', mechanicTag: 'high-low' },
    { title: { id: 'Xilofon 2 Nada', en: '2-Note Echo' }, icon: '🌈', mechanicTag: 'echo-2' },
    { title: { id: 'Cepat vs Pelan', en: 'Fast vs Slow' }, icon: '🐇', mechanicTag: 'fast-slow' },
    { title: { id: 'Xilofon 3 Nada', en: '3-Note Echo' }, icon: '🎶', mechanicTag: 'echo-3' },
    { title: { id: 'Jenis Alat Musik', en: 'Sort Instruments' }, icon: '🥁', mechanicTag: 'sort-inst' },
    { title: { id: 'Ritme Drum', en: 'Drum Rhythm' }, icon: '🪘', mechanicTag: 'drum-echo' },
    { title: { id: 'Lengkapi Lagu', en: 'Finish the Song' }, icon: '⭐', mechanicTag: 'song-ending' },
    { title: { id: 'Xilofon 4 Nada', en: '4-Note Echo' }, icon: '🎵', mechanicTag: 'echo-4' },
    { title: { id: 'Maestro 5 Nada', en: '5-Note Maestro' }, icon: '🎼', mechanicTag: 'echo-5' },
  ],
  nature: [
    { title: { id: 'Rumah Hewan', en: 'Animal Habitats' }, icon: '🐳', mechanicTag: 'habitats' },
    { title: { id: 'Induk & Bayi', en: 'Mom & Baby' }, icon: '🐣', mechanicTag: 'mom-baby' },
    { title: { id: 'Makanan Hewan', en: 'Animal Food' }, icon: '🥕', mechanicTag: 'animal-food' },
    { title: { id: 'Darat vs Laut', en: 'Land vs Sea' }, icon: '🧺', mechanicTag: 'sort-land-sea' },
    { title: { id: 'Motif Kulit', en: 'Fur & Patterns' }, icon: '🦓', mechanicTag: 'animal-patterns' },
    { title: { id: 'Cuaca & Musim', en: 'Weather Match' }, icon: '☂️', mechanicTag: 'weather-match' },
    { title: { id: 'Siklus Alam', en: 'Life Cycles' }, icon: '🦋', mechanicTag: 'life-cycles' },
    { title: { id: 'Sortir 3 Habitat', en: '3-Habitat Sort' }, icon: '🌍', mechanicTag: 'sort-3-habitats' },
    { title: { id: 'Siang & Malam', en: 'Day & Night' }, icon: '🌙', mechanicTag: 'day-night' },
    { title: { id: 'Rantai Alam', en: 'Nature Master' }, icon: '🌿', mechanicTag: 'nature-chain' },
  ],
  countries: [
    { title: { id: 'Landmark Ikonik', en: 'Iconic Landmarks' }, icon: '🗼', mechanicTag: 'landmark-easy' },
    { title: { id: 'Hewan Khas', en: 'National Animals' }, icon: '🐼', mechanicTag: 'country-animals' },
    { title: { id: 'Warnai Bendera', en: 'Paint the Flag' }, icon: '🇮🇩', mechanicTag: 'flag-build-easy' },
    { title: { id: 'Kuliner Dunia', en: 'World Foods' }, icon: '🍣', mechanicTag: 'country-foods' },
    { title: { id: 'Detektif Bendera', en: 'Flag Match' }, icon: '🚩', mechanicTag: 'flag-landmark-reverse' },
    { title: { id: 'Sortir Benua', en: 'Continent Sort' }, icon: '🗺️', mechanicTag: 'sort-continent' },
    { title: { id: '15 Landmark Dunia', en: '15 World Wonders' }, icon: '🏛️', mechanicTag: 'landmark-all' },
    { title: { id: 'Suvenir Budaya', en: 'Culture Icons' }, icon: '🎭', mechanicTag: 'country-culture' },
    { title: { id: 'Master Bendera', en: 'Flag Master' }, icon: '🎨', mechanicTag: 'flag-build-hard' },
    { title: { id: 'Keliling Dunia', en: 'World Explorer' }, icon: '✈️', mechanicTag: 'country-grand-mix' },
  ],
};

export const LOGIC_STAGES: readonly LogicStageDef[] = LOGIC_WORLDS.flatMap((world) => {
  const blueprints = WORLD_STAGE_BLUEPRINTS[world.id];
  return blueprints.map((bp, idx) => {
    const stageNumber = idx + 1;
    const tier = stageNumber <= 3 ? 1 : stageNumber <= 7 ? 2 : 3;
    return {
      stageId: world.index * 10 + stageNumber,
      worldId: world.id,
      stageNumber,
      tier,
      title: bp.title,
      icon: bp.icon,
      mechanicTag: bp.mechanicTag,
    } as LogicStageDef;
  });
});

export function getLogicStage(stageId: number): LogicStageDef {
  return LOGIC_STAGES.find((s) => s.stageId === stageId) ?? LOGIC_STAGES[0];
}

export function getStagesForWorld(worldId: LogicWorldId): LogicStageDef[] {
  return LOGIC_STAGES.filter((s) => s.worldId === worldId);
}

// ============================================================
// Curated Educational Datasets (Bilingual ID / EN)
// ============================================================

export interface ColorEntry {
  id: string;
  hex: string;
  name: BilingualText;
  warm: boolean;
  objects: Array<{ glyph: string; label: BilingualText }>;
}

export const COLOR_DATASET: readonly ColorEntry[] = [
  {
    id: 'red',
    hex: '#EF4444',
    name: { id: 'Merah', en: 'Red' },
    warm: true,
    objects: [
      { glyph: '🍓', label: { id: 'Stroberi', en: 'Strawberry' } },
      { glyph: '🍎', label: { id: 'Apel', en: 'Apple' } },
      { glyph: '🚒', label: { id: 'Pemadam', en: 'Fire Truck' } },
      { glyph: '🐞', label: { id: 'Kepik', en: 'Ladybug' } },
    ],
  },
  {
    id: 'yellow',
    hex: '#FACC15',
    name: { id: 'Kuning', en: 'Yellow' },
    warm: true,
    objects: [
      { glyph: '🍌', label: { id: 'Pisang', en: 'Banana' } },
      { glyph: '🌻', label: { id: 'Matahari', en: 'Sunflower' } },
      { glyph: '🐥', label: { id: 'Anak Ayam', en: 'Chick' } },
      { glyph: '🍋', label: { id: 'Lemon', en: 'Lemon' } },
    ],
  },
  {
    id: 'blue',
    hex: '#3B82F6',
    name: { id: 'Biru', en: 'Blue' },
    warm: false,
    objects: [
      { glyph: '🐳', label: { id: 'Paus', en: 'Whale' } },
      { glyph: '🫐', label: { id: 'Bluberi', en: 'Blueberry' } },
      { glyph: '💎', label: { id: 'Berlian', en: 'Gem' } },
      { glyph: '🧢', label: { id: 'Topi', en: 'Cap' } },
    ],
  },
  {
    id: 'green',
    hex: '#22C55E',
    name: { id: 'Hijau', en: 'Green' },
    warm: false,
    objects: [
      { glyph: '🐸', label: { id: 'Katak', en: 'Frog' } },
      { glyph: '🥦', label: { id: 'Brokoli', en: 'Broccoli' } },
      { glyph: '🐢', label: { id: 'Kura-kura', en: 'Turtle' } },
      { glyph: '🍏', label: { id: 'Apel Hijau', en: 'Green Apple' } },
    ],
  },
  {
    id: 'orange',
    hex: '#F97316',
    name: { id: 'Oranye', en: 'Orange' },
    warm: true,
    objects: [
      { glyph: '🍊', label: { id: 'Jeruk', en: 'Orange' } },
      { glyph: '🥕', label: { id: 'Wortel', en: 'Carrot' } },
      { glyph: '🎃', label: { id: 'Labu', en: 'Pumpkin' } },
      { glyph: '🦊', label: { id: 'Rubah', en: 'Fox' } },
    ],
  },
  {
    id: 'purple',
    hex: '#8B5CF6',
    name: { id: 'Ungu', en: 'Purple' },
    warm: false,
    objects: [
      { glyph: '🍇', label: { id: 'Anggur', en: 'Grapes' } },
      { glyph: '🍆', label: { id: 'Terong', en: 'Eggplant' } },
      { glyph: '🐙', label: { id: 'Gurita', en: 'Octopus' } },
      { glyph: '🔮', label: { id: 'Bola Ajaib', en: 'Crystal' } },
    ],
  },
  {
    id: 'pink',
    hex: '#F472B6',
    name: { id: 'Merah Muda', en: 'Pink' },
    warm: true,
    objects: [
      { glyph: '🦩', label: { id: 'Flamingo', en: 'Flamingo' } },
      { glyph: '🐷', label: { id: 'Babi', en: 'Pig' } },
      { glyph: '🌸', label: { id: 'Sakura', en: 'Blossom' } },
      { glyph: '🎀', label: { id: 'Pita', en: 'Ribbon' } },
    ],
  },
];

export interface ColorMixRecipe {
  a: { id: string; color: string; label: BilingualText };
  b: { id: string; color: string; label: BilingualText };
  result: { id: string; color: string; label: BilingualText };
}

export const COLOR_MIX_RECIPES: readonly ColorMixRecipe[] = [
  {
    a: { id: 'red', color: '#EF4444', label: { id: 'Merah', en: 'Red' } },
    b: { id: 'yellow', color: '#FACC15', label: { id: 'Kuning', en: 'Yellow' } },
    result: { id: 'orange', color: '#F97316', label: { id: 'Oranye', en: 'Orange' } },
  },
  {
    a: { id: 'blue', color: '#3B82F6', label: { id: 'Biru', en: 'Blue' } },
    b: { id: 'yellow', color: '#FACC15', label: { id: 'Kuning', en: 'Yellow' } },
    result: { id: 'green', color: '#22C55E', label: { id: 'Hijau', en: 'Green' } },
  },
  {
    a: { id: 'red', color: '#EF4444', label: { id: 'Merah', en: 'Red' } },
    b: { id: 'blue', color: '#3B82F6', label: { id: 'Biru', en: 'Blue' } },
    result: { id: 'purple', color: '#8B5CF6', label: { id: 'Ungu', en: 'Purple' } },
  },
  {
    a: { id: 'red', color: '#EF4444', label: { id: 'Merah', en: 'Red' } },
    b: { id: 'white', color: '#F8FAFC', label: { id: 'Putih', en: 'White' } },
    result: { id: 'pink', color: '#F472B6', label: { id: 'Pink', en: 'Pink' } },
  },
  {
    a: { id: 'blue', color: '#3B82F6', label: { id: 'Biru', en: 'Blue' } },
    b: { id: 'white', color: '#F8FAFC', label: { id: 'Putih', en: 'White' } },
    result: { id: 'sky', color: '#7DD3FC', label: { id: 'Biru Muda', en: 'Sky Blue' } },
  },
  {
    a: { id: 'green', color: '#22C55E', label: { id: 'Hijau', en: 'Green' } },
    b: { id: 'white', color: '#F8FAFC', label: { id: 'Putih', en: 'White' } },
    result: { id: 'mint', color: '#86EFAC', label: { id: 'Hijau Muda', en: 'Mint' } },
  },
];

export interface LetterEntry {
  letter: string;
  glyph: string;
  word: string;
}

export const LETTER_VOCAB_ID: readonly LetterEntry[] = [
  { letter: 'A', glyph: '🍎', word: 'Apel' },
  { letter: 'B', glyph: '⚽', word: 'Bola' },
  { letter: 'C', glyph: '🍒', word: 'Ceri' },
  { letter: 'D', glyph: '🦕', word: 'Dino' },
  { letter: 'E', glyph: '🦅', word: 'Elang' },
  { letter: 'F', glyph: '🦩', word: 'Flamingo' },
  { letter: 'G', glyph: '🐘', word: 'Gajah' },
  { letter: 'H', glyph: '🐯', word: 'Harimau' },
  { letter: 'I', glyph: '🐟', word: 'Ikan' },
  { letter: 'J', glyph: '🍊', word: 'Jeruk' },
  { letter: 'K', glyph: '🐱', word: 'Kucing' },
  { letter: 'L', glyph: '🐝', word: 'Lebah' },
  { letter: 'M', glyph: '🚗', word: 'Mobil' },
  { letter: 'N', glyph: '🍍', word: 'Nanas' },
  { letter: 'O', glyph: '🦧', word: 'Orangutan' },
  { letter: 'P', glyph: '🍌', word: 'Pisang' },
  { letter: 'R', glyph: '🚀', word: 'Roket' },
  { letter: 'S', glyph: '🐄', word: 'Sapi' },
  { letter: 'T', glyph: '🐢', word: 'Tupai' },
  { letter: 'U', glyph: '🐍', word: 'Ular' },
  { letter: 'W', glyph: '🥕', word: 'Wortel' },
  { letter: 'Z', glyph: '🦓', word: 'Zebra' },
];

export const LETTER_VOCAB_EN: readonly LetterEntry[] = [
  { letter: 'A', glyph: '🍎', word: 'Apple' },
  { letter: 'B', glyph: '🐝', word: 'Bee' },
  { letter: 'C', glyph: '🐱', word: 'Cat' },
  { letter: 'D', glyph: '🐶', word: 'Dog' },
  { letter: 'E', glyph: '🐘', word: 'Elephant' },
  { letter: 'F', glyph: '🐟', word: 'Fish' },
  { letter: 'G', glyph: '🦒', word: 'Giraffe' },
  { letter: 'H', glyph: '🏠', word: 'House' },
  { letter: 'I', glyph: '🍦', word: 'Ice Cream' },
  { letter: 'J', glyph: '🪼', word: 'Jellyfish' },
  { letter: 'K', glyph: '🪁', word: 'Kite' },
  { letter: 'L', glyph: '🦁', word: 'Lion' },
  { letter: 'M', glyph: '🌙', word: 'Moon' },
  { letter: 'N', glyph: '🪺', word: 'Nest' },
  { letter: 'O', glyph: '🐙', word: 'Octopus' },
  { letter: 'P', glyph: '🐧', word: 'Penguin' },
  { letter: 'Q', glyph: '👑', word: 'Queen' },
  { letter: 'R', glyph: '🚀', word: 'Rocket' },
  { letter: 'S', glyph: '☀️', word: 'Sun' },
  { letter: 'T', glyph: '🚂', word: 'Train' },
  { letter: 'U', glyph: '☂️', word: 'Umbrella' },
  { letter: 'W', glyph: '🐳', word: 'Whale' },
  { letter: 'Z', glyph: '🦓', word: 'Zebra' },
];

export interface WordBuildEntry {
  word: string;
  glyph: string;
  bg: string;
}

export const WORDS_3_ID: readonly WordBuildEntry[] = [
  { word: 'BUS', glyph: '🚌', bg: '#FEF3C7' },
  { word: 'API', glyph: '🔥', bg: '#FFEDD5' },
  { word: 'TAS', glyph: '🎒', bg: '#DBEAFE' },
  { word: 'JAM', glyph: '⏰', bg: '#FCE7F3' },
  { word: 'KUE', glyph: '🎂', bg: '#FFF1F2' },
  { word: 'AIR', glyph: '💧', bg: '#E0F2FE' },
  { word: 'ES', glyph: '🧊', bg: '#E0F2FE' },
  { word: 'HIU', glyph: '🦈', bg: '#DBEAFE' },
].filter((w) => w.word.length === 3);

export const WORDS_3_EN: readonly WordBuildEntry[] = [
  { word: 'CAT', glyph: '🐱', bg: '#FEF3C7' },
  { word: 'DOG', glyph: '🐶', bg: '#FFEDD5' },
  { word: 'SUN', glyph: '☀️', bg: '#FEF9C3' },
  { word: 'BUS', glyph: '🚌', bg: '#DBEAFE' },
  { word: 'BEE', glyph: '🐝', bg: '#FEF08A' },
  { word: 'CAR', glyph: '🚗', bg: '#FFE4E6' },
  { word: 'OWL', glyph: '🦉', bg: '#EDE9FE' },
  { word: 'PIG', glyph: '🐷', bg: '#FCE7F3' },
];

export const WORDS_4_ID: readonly WordBuildEntry[] = [
  { word: 'BOLA', glyph: '⚽', bg: '#DCFCE7' },
  { word: 'IKAN', glyph: '🐟', bg: '#E0F2FE' },
  { word: 'BUKU', glyph: '📘', bg: '#DBEAFE' },
  { word: 'KUDA', glyph: '🐴', bg: '#FEF3C7' },
  { word: 'APEL', glyph: '🍎', bg: '#FFE4E6' },
  { word: 'SAPI', glyph: '🐄', bg: '#F0FDF4' },
  { word: 'ROTI', glyph: '🍞', bg: '#FFEDD5' },
  { word: 'TOPI', glyph: '🧢', bg: '#E0E7FF' },
];

export const WORDS_4_EN: readonly WordBuildEntry[] = [
  { word: 'STAR', glyph: '⭐', bg: '#FEF9C3' },
  { word: 'FISH', glyph: '🐟', bg: '#E0F2FE' },
  { word: 'CAKE', glyph: '🎂', bg: '#FCE7F3' },
  { word: 'FROG', glyph: '🐸', bg: '#DCFCE7' },
  { word: 'DUCK', glyph: '🦆', bg: '#FEF3C7' },
  { word: 'MOON', glyph: '🌙', bg: '#EDE9FE' },
  { word: 'LION', glyph: '🦁', bg: '#FFEDD5' },
  { word: 'BOAT', glyph: '⛵', bg: '#DBEAFE' },
];

export interface ShapeInfo {
  shape: ShapeKind;
  name: BilingualText;
  color: string;
  curved: boolean;
  sides: number;
  realObject: { glyph: string; label: BilingualText };
}

export const SHAPE_DATASET: readonly ShapeInfo[] = [
  {
    shape: 'circle',
    name: { id: 'Lingkaran', en: 'Circle' },
    color: '#FF595E',
    curved: true,
    sides: 0,
    realObject: { glyph: '⏰', label: { id: 'Jam', en: 'Clock' } },
  },
  {
    shape: 'triangle',
    name: { id: 'Segitiga', en: 'Triangle' },
    color: '#FACC15',
    curved: false,
    sides: 3,
    realObject: { glyph: '🍕', label: { id: 'Pizza', en: 'Pizza' } },
  },
  {
    shape: 'square',
    name: { id: 'Persegi', en: 'Square' },
    color: '#38BDF8',
    curved: false,
    sides: 4,
    realObject: { glyph: '🎁', label: { id: 'Kado', en: 'Gift Box' } },
  },
  {
    shape: 'star',
    name: { id: 'Bintang', en: 'Star' },
    color: '#F97316',
    curved: false,
    sides: 10,
    realObject: { glyph: '⭐', label: { id: 'Bintang', en: 'Star' } },
  },
  {
    shape: 'heart',
    name: { id: 'Hati', en: 'Heart' },
    color: '#EC4899',
    curved: true,
    sides: 0,
    realObject: { glyph: '💖', label: { id: 'Hati', en: 'Heart' } },
  },
  {
    shape: 'diamond',
    name: { id: 'Belah Ketupat', en: 'Diamond' },
    color: '#8B5CF6',
    curved: false,
    sides: 4,
    realObject: { glyph: '🪁', label: { id: 'Layangan', en: 'Kite' } },
  },
  {
    shape: 'hexagon',
    name: { id: 'Segi Enam', en: 'Hexagon' },
    color: '#22C55E',
    curved: false,
    sides: 6,
    realObject: { glyph: '🍯', label: { id: 'Sarang Lebah', en: 'Honeycomb' } },
  },
  {
    shape: 'pentagon',
    name: { id: 'Segi Lima', en: 'Pentagon' },
    color: '#14B8A6',
    curved: false,
    sides: 5,
    realObject: { glyph: '⛺', label: { id: 'Tenda', en: 'Tent' } },
  },
  {
    shape: 'oval',
    name: { id: 'Lonjong', en: 'Oval' },
    color: '#F59E0B',
    curved: true,
    sides: 0,
    realObject: { glyph: '🥚', label: { id: 'Telur', en: 'Egg' } },
  },
  {
    shape: 'crescent',
    name: { id: 'Sabit', en: 'Crescent' },
    color: '#6366F1',
    curved: true,
    sides: 0,
    realObject: { glyph: '🌙', label: { id: 'Bulan', en: 'Moon' } },
  },
];

export interface InstrumentInfo {
  id: MusicInstrumentId;
  name: BilingualText;
  family: 'percussion' | 'melodic';
  demoFreqs: readonly number[];
}

export const INSTRUMENT_DATASET: readonly InstrumentInfo[] = [
  { id: 'piano', name: { id: 'Piano', en: 'Piano' }, family: 'melodic', demoFreqs: [523.25, 659.25, 783.99] },
  { id: 'xylophone', name: { id: 'Xilofon', en: 'Xylophone' }, family: 'percussion', demoFreqs: [587.33, 783.99, 1046.5] },
  { id: 'drum', name: { id: 'Drum', en: 'Drum' }, family: 'percussion', demoFreqs: [165, 165, 220] },
  { id: 'guitar', name: { id: 'Gitar', en: 'Guitar' }, family: 'melodic', demoFreqs: [329.63, 440.0, 523.25] },
  { id: 'trumpet', name: { id: 'Terompet', en: 'Trumpet' }, family: 'melodic', demoFreqs: [523.25, 659.25, 783.99] },
  { id: 'bell', name: { id: 'Lonceng', en: 'Bell' }, family: 'percussion', demoFreqs: [880, 1174.66] },
];

export interface CountryInfo {
  id: CountryId;
  name: BilingualText;
  landmarkName: BilingualText;
  continent: 'asia' | 'europe' | 'americas' | 'other';
  animal: { glyph: string; label: BilingualText };
  food: { glyph: string; label: BilingualText };
  culture: { glyph: string; label: BilingualText };
  /** Simple flag stripe recipe for Flag Builder stages */
  flagRecipe?: {
    orientation: 'horizontal' | 'vertical' | 'japan-circle';
    colors: string[]; // hex colors in order
  };
}

export const COUNTRIES_DATASET: readonly CountryInfo[] = [
  {
    id: 'id',
    name: { id: 'Indonesia', en: 'Indonesia' },
    landmarkName: { id: 'Borobudur', en: 'Borobudur' },
    continent: 'asia',
    animal: { glyph: '🦎', label: { id: 'Komodo', en: 'Komodo' } },
    food: { glyph: '🍢', label: { id: 'Sate', en: 'Satay' } },
    culture: { glyph: '🎋', label: { id: 'Angklung', en: 'Angklung' } },
    flagRecipe: { orientation: 'horizontal', colors: ['#EF2B2D', '#FFFFFF'] },
  },
  {
    id: 'jp',
    name: { id: 'Jepang', en: 'Japan' },
    landmarkName: { id: 'Gunung Fuji', en: 'Mt. Fuji' },
    continent: 'asia',
    animal: { glyph: '🐒', label: { id: 'Monyet Salju', en: 'Snow Monkey' } },
    food: { glyph: '🍣', label: { id: 'Sushi', en: 'Sushi' } },
    culture: { glyph: '👘', label: { id: 'Kimono', en: 'Kimono' } },
    flagRecipe: { orientation: 'japan-circle', colors: ['#FFFFFF', '#BC002D'] },
  },
  {
    id: 'fr',
    name: { id: 'Prancis', en: 'France' },
    landmarkName: { id: 'Menara Eiffel', en: 'Eiffel Tower' },
    continent: 'europe',
    animal: { glyph: '🐓', label: { id: 'Ayam Jago', en: 'Rooster' } },
    food: { glyph: '🥐', label: { id: 'Croissant', en: 'Croissant' } },
    culture: { glyph: '🎨', label: { id: 'Baret Seni', en: 'Paris Art' } },
    flagRecipe: { orientation: 'vertical', colors: ['#0055A4', '#FFFFFF', '#EF4135'] },
  },
  {
    id: 'eg',
    name: { id: 'Mesir', en: 'Egypt' },
    landmarkName: { id: 'Piramida', en: 'Pyramids' },
    continent: 'other',
    animal: { glyph: '🐪', label: { id: 'Unta', en: 'Camel' } },
    food: { glyph: '🫓', label: { id: 'Roti Pita', en: 'Flatbread' } },
    culture: { glyph: '🏺', label: { id: 'Guci Mesir', en: 'Amphora' } },
    flagRecipe: { orientation: 'horizontal', colors: ['#CE1126', '#FFFFFF', '#111827'] },
  },
  {
    id: 'it',
    name: { id: 'Italia', en: 'Italy' },
    landmarkName: { id: 'Menara Pisa', en: 'Tower of Pisa' },
    continent: 'europe',
    animal: { glyph: '🐺', label: { id: 'Serigala', en: 'Wolf' } },
    food: { glyph: '🍕', label: { id: 'Pizza', en: 'Pizza' } },
    culture: { glyph: '🎭', label: { id: 'Topeng Venesia', en: 'Venice Mask' } },
    flagRecipe: { orientation: 'vertical', colors: ['#009246', '#FFFFFF', '#CE2B37'] },
  },
  {
    id: 'us',
    name: { id: 'Amerika', en: 'USA' },
    landmarkName: { id: 'Patung Liberty', en: 'Liberty' },
    continent: 'americas',
    animal: { glyph: '🦅', label: { id: 'Elang Botak', en: 'Bald Eagle' } },
    food: { glyph: '🍔', label: { id: 'Burger', en: 'Burger' } },
    culture: { glyph: '🚀', label: { id: 'Roket NASA', en: 'Space Rocket' } },
  },
  {
    id: 'gb',
    name: { id: 'Inggris', en: 'UK' },
    landmarkName: { id: 'Big Ben', en: 'Big Ben' },
    continent: 'europe',
    animal: { glyph: '🦁', label: { id: 'Singa', en: 'Lion' } },
    food: { glyph: '🫖', label: { id: 'Teh Sore', en: 'Tea Time' } },
    culture: { glyph: '🚌', label: { id: 'Bus London', en: 'London Bus' } },
  },
  {
    id: 'cn',
    name: { id: 'Cina', en: 'China' },
    landmarkName: { id: 'Tembok Besar', en: 'Great Wall' },
    continent: 'asia',
    animal: { glyph: '🐼', label: { id: 'Panda', en: 'Panda' } },
    food: { glyph: '🥟', label: { id: 'Dimsum', en: 'Dumpling' } },
    culture: { glyph: '🏮', label: { id: 'Lampion', en: 'Lantern' } },
  },
  {
    id: 'au',
    name: { id: 'Australia', en: 'Australia' },
    landmarkName: { id: 'Opera Sydney', en: 'Opera House' },
    continent: 'other',
    animal: { glyph: '🦘', label: { id: 'Kanguru', en: 'Kangaroo' } },
    food: { glyph: '🥧', label: { id: 'Pai Daging', en: 'Aussie Pie' } },
    culture: { glyph: '🪃', label: { id: 'Bumerang', en: 'Boomerang' } },
  },
  {
    id: 'br',
    name: { id: 'Brasil', en: 'Brazil' },
    landmarkName: { id: 'Rio', en: 'Rio Peak' },
    continent: 'americas',
    animal: { glyph: '🦜', label: { id: 'Burung Makaw', en: 'Macaw' } },
    food: { glyph: '🥥', label: { id: 'Kelapa', en: 'Coconut' } },
    culture: { glyph: '⚽', label: { id: 'Sepak Bola', en: 'Soccer' } },
  },
  {
    id: 'in',
    name: { id: 'India', en: 'India' },
    landmarkName: { id: 'Taj Mahal', en: 'Taj Mahal' },
    continent: 'asia',
    animal: { glyph: '🦚', label: { id: 'Merak', en: 'Peacock' } },
    food: { glyph: '🍛', label: { id: 'Kari', en: 'Curry' } },
    culture: { glyph: '🪔', label: { id: 'Lampu Diya', en: 'Diya Lamp' } },
    flagRecipe: { orientation: 'horizontal', colors: ['#FF9933', '#FFFFFF', '#138808'] },
  },
  {
    id: 'mx',
    name: { id: 'Meksiko', en: 'Mexico' },
    landmarkName: { id: 'Chichen Itza', en: 'Chichen Itza' },
    continent: 'americas',
    animal: { glyph: '🦎', label: { id: 'Iguana', en: 'Iguana' } },
    food: { glyph: '🌮', label: { id: 'Taco', en: 'Taco' } },
    culture: { glyph: '🪅', label: { id: 'Piñata', en: 'Piñata' } },
    flagRecipe: { orientation: 'vertical', colors: ['#006847', '#FFFFFF', '#CE1126'] },
  },
  {
    id: 'nl',
    name: { id: 'Belanda', en: 'Netherlands' },
    landmarkName: { id: 'Kincir Angin', en: 'Windmill' },
    continent: 'europe',
    animal: { glyph: '🐄', label: { id: 'Sapi Perah', en: 'Dairy Cow' } },
    food: { glyph: '🧀', label: { id: 'Keju', en: 'Cheese' } },
    culture: { glyph: '🌷', label: { id: 'Tulip', en: 'Tulip' } },
    flagRecipe: { orientation: 'horizontal', colors: ['#AE1C28', '#FFFFFF', '#21468B'] },
  },
  {
    id: 'kr',
    name: { id: 'Korea', en: 'Korea' },
    landmarkName: { id: 'Menara Seoul', en: 'Seoul Tower' },
    continent: 'asia',
    animal: { glyph: '🐯', label: { id: 'Harimau', en: 'Tiger' } },
    food: { glyph: '🍜', label: { id: 'Mi Korea', en: 'Noodles' } },
    culture: { glyph: '🪭', label: { id: 'Kipas', en: 'Fan' } },
  },
  {
    id: 'ca',
    name: { id: 'Kanada', en: 'Canada' },
    landmarkName: { id: 'Menara CN', en: 'CN Tower' },
    continent: 'americas',
    animal: { glyph: '🦫', label: { id: 'Berang-berang', en: 'Beaver' } },
    food: { glyph: '🥞', label: { id: 'Panekuk Mapel', en: 'Maple Pancake' } },
    culture: { glyph: '🍁', label: { id: 'Daun Mapel', en: 'Maple Leaf' } },
    flagRecipe: { orientation: 'vertical', colors: ['#FF0000', '#FFFFFF', '#FF0000'] },
  },
];
