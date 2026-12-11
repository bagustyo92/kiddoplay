import type { PetId, PetLabelLang, PetStationId } from '../../core/types';
import type {
  ActiveToolId,
  FoodItemSpec,
  LocalizedLabel,
  PetAccessorySpec,
  PetSpec,
  ToolSpec,
} from './types';

export const PET_PALS_PETS: readonly PetSpec[] = [
  {
    id: 'mochi',
    name: 'Mochi',
    emoji: '🐱',
    unlockAtStars: 0,
    bodyColor: '#FFF7EB',
    secondaryColor: '#F4A261',
    bellyColor: '#FFFFFF',
    earInnerColor: '#F7B2BD',
    cheekColor: '#F7A8B8',
    accentColor: '#E76F51',
    favoriteFoodId: 'fish',
    speciesLabel: { id: 'Kucing', en: 'Cat' },
  },
  {
    id: 'bobo',
    name: 'Bobo',
    emoji: '🐶',
    unlockAtStars: 0,
    bodyColor: '#F4C58D',
    secondaryColor: '#C68642',
    bellyColor: '#FFF4E0',
    earInnerColor: '#E2A368',
    cheekColor: '#F4978E',
    accentColor: '#A8642A',
    favoriteFoodId: 'onigiri',
    speciesLabel: { id: 'Anjing', en: 'Puppy' },
  },
  {
    id: 'lulu',
    name: 'Lulu',
    emoji: '🐰',
    unlockAtStars: 3,
    bodyColor: '#FFE5EC',
    secondaryColor: '#FFB3C6',
    bellyColor: '#FFF8FA',
    earInnerColor: '#FF8FAB',
    cheekColor: '#FF8FAB',
    accentColor: '#E06B8B',
    favoriteFoodId: 'carrot',
    speciesLabel: { id: 'Kelinci', en: 'Bunny' },
  },
  {
    id: 'pipi',
    name: 'Pipi',
    emoji: '🐹',
    unlockAtStars: 6,
    bodyColor: '#F6C28B',
    secondaryColor: '#E29558',
    bellyColor: '#FFF9F0',
    earInnerColor: '#F8B4C4',
    cheekColor: '#FF9E9E',
    accentColor: '#C2713A',
    favoriteFoodId: 'strawberry',
    speciesLabel: { id: 'Hamster', en: 'Hamster' },
  },
  {
    id: 'koko',
    name: 'Koko',
    emoji: '🐼',
    unlockAtStars: 10,
    bodyColor: '#FFFDF8',
    secondaryColor: '#4A4441',
    bellyColor: '#FFFFFF',
    earInnerColor: '#6D6560',
    cheekColor: '#F7A8B8',
    accentColor: '#52B788',
    favoriteFoodId: 'broccoli',
    speciesLabel: { id: 'Panda', en: 'Panda' },
  },
  {
    id: 'dodo',
    name: 'Dodo',
    emoji: '🦆',
    unlockAtStars: 15,
    bodyColor: '#FFE169',
    secondaryColor: '#F9C74F',
    bellyColor: '#FFF8D6',
    earInnerColor: '#F8961E',
    cheekColor: '#FFA69E',
    accentColor: '#F3722C',
    favoriteFoodId: 'banana',
    speciesLabel: { id: 'Bebek', en: 'Duckling' },
  },
] as const;

export const PET_PALS_FOODS: readonly FoodItemSpec[] = [
  // Main / Carbs
  {
    id: 'onigiri',
    category: 'main',
    emoji: '🍙',
    color: '#FFFDF8',
    accent: '#4A3528',
    label: { id: 'Nasi Onigiri', en: 'Rice Ball' },
  },
  {
    id: 'toast',
    category: 'main',
    emoji: '🍞',
    color: '#F4C58D',
    accent: '#C68642',
    label: { id: 'Roti Gandum', en: 'Toast' },
  },
  // Protein
  {
    id: 'fish',
    category: 'protein',
    emoji: '🐟',
    color: '#89C9DF',
    accent: '#4A7C9B',
    label: { id: 'Ikan Panggang', en: 'Fish' },
  },
  {
    id: 'egg',
    category: 'protein',
    emoji: '🍳',
    color: '#FFFDF8',
    accent: '#FFB703',
    label: { id: 'Telur Mata Sapi', en: 'Egg' },
  },
  {
    id: 'cheese',
    category: 'protein',
    emoji: '🧀',
    color: '#FFD166',
    accent: '#E09F24',
    label: { id: 'Keju', en: 'Cheese' },
  },
  // Veggies & Fruit
  {
    id: 'broccoli',
    category: 'produce',
    emoji: '🥦',
    color: '#52B788',
    accent: '#2D6A4F',
    label: { id: 'Brokoli', en: 'Broccoli' },
  },
  {
    id: 'carrot',
    category: 'produce',
    emoji: '🥕',
    color: '#F4845F',
    accent: '#52B788',
    label: { id: 'Wortel', en: 'Carrot' },
  },
  {
    id: 'strawberry',
    category: 'produce',
    emoji: '🍓',
    color: '#FF5D73',
    accent: '#52B788',
    label: { id: 'Stroberi', en: 'Strawberry' },
  },
  {
    id: 'apple',
    category: 'produce',
    emoji: '🍎',
    color: '#E63946',
    accent: '#74C69D',
    label: { id: 'Apel', en: 'Apple' },
  },
  {
    id: 'banana',
    category: 'produce',
    emoji: '🍌',
    color: '#FFE066',
    accent: '#D4A017',
    label: { id: 'Pisang', en: 'Banana' },
  },
  // Drinks
  {
    id: 'milk',
    category: 'drink',
    emoji: '🥛',
    color: '#F0F9FF',
    accent: '#90E0EF',
    label: { id: 'Susu Hangat', en: 'Milk' },
  },
  {
    id: 'water',
    category: 'drink',
    emoji: '💧',
    color: '#ADE8F4',
    accent: '#0096C7',
    label: { id: 'Air Putih', en: 'Water' },
  },
  // Cheeky Sweet Treats (triggers playful "sticky teeth!" link to Sparkle Smile)
  {
    id: 'donut',
    category: 'sweet',
    emoji: '🍩',
    color: '#FF8FAB',
    accent: '#D4A373',
    label: { id: 'Donat Manis', en: 'Donut' },
  },
  {
    id: 'candy',
    category: 'sweet',
    emoji: '🍬',
    color: '#C77DFF',
    accent: '#FFD166',
    label: { id: 'Permen', en: 'Candy' },
  },
] as const;

export const PET_PALS_ACCESSORIES: readonly PetAccessorySpec[] = [
  // Hats (6)
  {
    id: 'hat-ribbon',
    slot: 'hat',
    emoji: '🎀',
    primaryColor: '#FF758F',
    secondaryColor: '#FFB3C6',
    label: { id: 'Pita Pink', en: 'Pink Bow' },
  },
  {
    id: 'hat-crown',
    slot: 'hat',
    emoji: '👑',
    primaryColor: '#FFD166',
    secondaryColor: '#FF5D73',
    label: { id: 'Mahkota', en: 'Crown' },
  },
  {
    id: 'hat-chef',
    slot: 'hat',
    emoji: '👨‍🍳',
    primaryColor: '#FFFDF8',
    secondaryColor: '#E8DFD1',
    label: { id: 'Topi Koki', en: 'Chef Hat' },
  },
  {
    id: 'hat-flower',
    slot: 'hat',
    emoji: '🌼',
    primaryColor: '#FFE066',
    secondaryColor: '#FF9F1C',
    label: { id: 'Bunga Ceria', en: 'Daisy' },
  },
  {
    id: 'hat-beret',
    slot: 'hat',
    emoji: '🎨',
    primaryColor: '#E07A5F',
    secondaryColor: '#F2CC8F',
    label: { id: 'Topi Baret', en: 'Cozy Beret' },
  },
  {
    id: 'hat-party',
    slot: 'hat',
    emoji: '🎉',
    primaryColor: '#80ED99',
    secondaryColor: '#FF758F',
    label: { id: 'Topi Pesta', en: 'Party Hat' },
  },
  // Face / Glasses (5)
  {
    id: 'face-star',
    slot: 'face',
    emoji: '⭐',
    primaryColor: '#FFD166',
    secondaryColor: '#FFF3B0',
    label: { id: 'Kacamata Bintang', en: 'Star Shades' },
  },
  {
    id: 'face-round',
    slot: 'face',
    emoji: '👓',
    primaryColor: '#6D597A',
    secondaryColor: '#ADE8F4',
    label: { id: 'Kacamata Pintar', en: 'Smart Glasses' },
  },
  {
    id: 'face-heart',
    slot: 'face',
    emoji: '💖',
    primaryColor: '#FF5D8F',
    secondaryColor: '#FFC2D4',
    label: { id: 'Kacamata Hati', en: 'Heart Shades' },
  },
  {
    id: 'face-snorkel',
    slot: 'face',
    emoji: '🥽',
    primaryColor: '#48CAE4',
    secondaryColor: '#FFD166',
    label: { id: 'Kacamata Renang', en: 'Bubble Goggles' },
  },
  {
    id: 'face-blush',
    slot: 'face',
    emoji: '✨',
    primaryColor: '#FFB3C6',
    secondaryColor: '#FFD166',
    label: { id: 'Stiker Pipi', en: 'Cheek Stars' },
  },
  // Neck / Scarves & Collars (5)
  {
    id: 'neck-sunny',
    slot: 'neck',
    emoji: '🧣',
    primaryColor: '#F4A261',
    secondaryColor: '#FFE066',
    label: { id: 'Syal Hangat', en: 'Sunny Scarf' },
  },
  {
    id: 'neck-bowtie',
    slot: 'neck',
    emoji: '🎀',
    primaryColor: '#52B788',
    secondaryColor: '#B7E4C7',
    label: { id: 'Dasi Kupu', en: 'Bow Tie' },
  },
  {
    id: 'neck-bell',
    slot: 'neck',
    emoji: '🔔',
    primaryColor: '#E76F51',
    secondaryColor: '#FFD166',
    label: { id: 'Kalung Lonceng', en: 'Bell Collar' },
  },
  {
    id: 'neck-rainbow',
    slot: 'neck',
    emoji: '🌈',
    primaryColor: '#FF758F',
    secondaryColor: '#72EFDD',
    label: { id: 'Syal Pelangi', en: 'Rainbow Scarf' },
  },
  {
    id: 'neck-cape',
    slot: 'neck',
    emoji: '🦸',
    primaryColor: '#7B66D8',
    secondaryColor: '#FFD166',
    label: { id: 'Jubah Super', en: 'Hero Cape' },
  },
] as const;

export const ALL_PET_ACCESSORY_IDS: readonly string[] = PET_PALS_ACCESSORIES.map((a) => a.id);

export const PET_PALS_TOOLS: readonly ToolSpec[] = [
  // Bath
  {
    id: 'hand',
    station: 'bath',
    emoji: '🧤',
    color: '#FFE5B4',
    label: { id: 'Bersihkan', en: 'Pick Off' },
  },
  {
    id: 'shower',
    station: 'bath',
    emoji: '🚿',
    color: '#BEE9F7',
    label: { id: 'Pancuran', en: 'Shower' },
  },
  {
    id: 'soap',
    station: 'bath',
    emoji: '🧼',
    color: '#FFD6E0',
    label: { id: 'Sabun Busa', en: 'Soap' },
  },
  {
    id: 'towel',
    station: 'bath',
    emoji: '🧣',
    color: '#D8F3DC',
    label: { id: 'Handuk', en: 'Towel' },
  },
  {
    id: 'dryer',
    station: 'bath',
    emoji: '💨',
    color: '#FFF0B8',
    label: { id: 'Pengering', en: 'Dryer' },
  },
  {
    id: 'brush',
    station: 'bath',
    emoji: '🪮',
    color: '#E7D8F7',
    label: { id: 'Sisir', en: 'Brush' },
  },
  // Care
  {
    id: 'toothbrush',
    station: 'care',
    emoji: '🪥',
    color: '#C7F2FF',
    label: { id: 'Sikat Gigi', en: 'Toothbrush' },
  },
  {
    id: 'cloth',
    station: 'care',
    emoji: '🧽',
    color: '#FFE5EC',
    label: { id: 'Lap Wajah', en: 'Washcloth' },
  },
  {
    id: 'bandaid',
    station: 'care',
    emoji: '🩹',
    color: '#FFF0B8',
    label: { id: 'Plester', en: 'Band-Aid' },
  },
  {
    id: 'stethoscope',
    station: 'care',
    emoji: '🩺',
    color: '#D8F3DC',
    label: { id: 'Cek Jantung', en: 'Heartbeat' },
  },
  // Play
  {
    id: 'ball',
    station: 'play',
    emoji: '🏀',
    color: '#FFD6A5',
    label: { id: 'Lempar Bola', en: 'Ball' },
  },
  {
    id: 'bubbles',
    station: 'play',
    emoji: '🫧',
    color: '#CAEEFF',
    label: { id: 'Gelembung', en: 'Bubbles' },
  },
  {
    id: 'petting',
    station: 'play',
    emoji: '🤗',
    color: '#FFD6E0',
    label: { id: 'Usap Sayang', en: 'Cuddle' },
  },
  {
    id: 'lamp',
    station: 'play',
    emoji: '🌙',
    color: '#E0D7FF',
    label: { id: 'Lampu Tidur', en: 'Night Lamp' },
  },
] as const;

export const STATION_META: Record<
  PetStationId,
  { emoji: string; accent: string; label: LocalizedLabel }
> = {
  bath: { emoji: '🛁', accent: '#62C2DC', label: { id: 'Mandi Busa', en: 'Bubble Bath' } },
  bento: { emoji: '🍱', accent: '#F4A261', label: { id: 'Bekal Sehat', en: 'Bento Box' } },
  care: { emoji: '🪥', accent: '#72B986', label: { id: 'Gosok Gigi', en: 'Sparkle Care' } },
  play: { emoji: '🎾', accent: '#E07AB5', label: { id: 'Main & Dandan', en: 'Play & Dress' } },
};

export function getPetSpec(id: PetId): PetSpec {
  return PET_PALS_PETS.find((p) => p.id === id) ?? PET_PALS_PETS[0];
}

export function getFoodSpec(id: string): FoodItemSpec {
  return PET_PALS_FOODS.find((f) => f.id === id) ?? PET_PALS_FOODS[0];
}

export function getAccessorySpec(id: string): PetAccessorySpec | null {
  return PET_PALS_ACCESSORIES.find((a) => a.id === id) ?? null;
}

export function getToolSpec(id: ActiveToolId): ToolSpec {
  return PET_PALS_TOOLS.find((t) => t.id === id) ?? PET_PALS_TOOLS[0];
}

export function formatPetLabel(label: LocalizedLabel, lang: PetLabelLang): string {
  if (lang === 'off') return '';
  return lang === 'en' ? label.en : label.id;
}
