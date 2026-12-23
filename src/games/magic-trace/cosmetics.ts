import type {
  CharacterGuideDef,
  CharacterGuideId,
  MagicBrushDef,
  MagicBrushId,
  MagicTraceUnlockReward,
} from './types';

export const MAGIC_BRUSHES: readonly MagicBrushDef[] = [
  {
    id: 'rainbow',
    label: 'Rainbow',
    emoji: '🌈',
    swatchGradient: 'linear-gradient(135deg, #FF595E, #FFCA3A, #8AC926, #1982C4, #A855F7)',
    primaryColor: '#FF595E',
    tintable: false,
  },
  {
    id: 'sparkles',
    label: 'Starlight',
    emoji: '✨',
    swatchGradient: 'linear-gradient(135deg, #FFF3B0, #FFD166, #F59E0B)',
    primaryColor: '#F59E0B',
    tintable: true,
  },
  {
    id: 'crayon',
    label: 'Crayon',
    emoji: '🖍️',
    swatchGradient: 'linear-gradient(135deg, #FF758F, #FF4D6D)',
    primaryColor: '#FF4D6D',
    tintable: true,
  },
  {
    id: 'candy',
    label: 'Candy',
    emoji: '🍬',
    swatchGradient:
      'repeating-linear-gradient(45deg, #FF5D8F, #FF5D8F 6px, #FFFFFF 6px, #FFFFFF 12px)',
    primaryColor: '#FF5D8F',
    tintable: false,
  },
  {
    id: 'bubbles',
    label: 'Bubbles',
    emoji: '🫧',
    swatchGradient: 'linear-gradient(135deg, #BAE6FD, #38BDF8, #818CF8)',
    primaryColor: '#38BDF8',
    tintable: false,
  },
  {
    id: 'flame',
    label: 'Rocket Flame',
    emoji: '🔥',
    swatchGradient: 'linear-gradient(135deg, #FEF08A, #FB923C, #EF4444)',
    primaryColor: '#FB923C',
    tintable: false,
  },
  {
    id: 'blossom',
    label: 'Blossom',
    emoji: '🌸',
    swatchGradient: 'linear-gradient(135deg, #FBCFE8, #F472B6, #4ADE80)',
    primaryColor: '#F472B6',
    tintable: false,
  },
  {
    id: 'neon',
    label: 'Galaxy Neon',
    emoji: '⚡',
    swatchGradient: 'linear-gradient(135deg, #22D3EE, #A855F7, #EC4899)',
    primaryColor: '#A855F7',
    tintable: false,
  },
];

export const CHARACTER_GUIDES: readonly CharacterGuideDef[] = [
  {
    id: 'star',
    label: 'Shooting Star',
    emoji: '⭐',
    accent: '#F59E0B',
    softBg: '#FEF3C7',
  },
  {
    id: 'bee',
    label: 'Buzzy Bee',
    emoji: '🐝',
    accent: '#EAB308',
    softBg: '#FEF9C3',
  },
  {
    id: 'rocket',
    label: 'Tiny Rocket',
    emoji: '🚀',
    accent: '#EF4444',
    softBg: '#FEE2E2',
  },
  {
    id: 'train',
    label: 'Mini Train',
    emoji: '🚂',
    accent: '#2563EB',
    softBg: '#DBEAFE',
  },
  {
    id: 'butterfly',
    label: 'Butterfly',
    emoji: '🦋',
    accent: '#EC4899',
    softBg: '#FCE7F3',
  },
  {
    id: 'car',
    label: 'Zippy Car',
    emoji: '🚗',
    accent: '#10B981',
    softBg: '#D1FAE5',
  },
];

export const ALL_MAGIC_BRUSH_IDS: readonly MagicBrushId[] = MAGIC_BRUSHES.map((b) => b.id);
export const ALL_CHARACTER_GUIDE_IDS: readonly CharacterGuideId[] = CHARACTER_GUIDES.map((g) => g.id);

/** Alternating fair unlock sequence for Surprise Chests (every 4 completed sheets) */
export const CHEST_UNLOCK_ORDER: readonly MagicTraceUnlockReward[] = [
  { kind: 'guide', id: 'bee' },
  { kind: 'brush', id: 'sparkles' },
  { kind: 'guide', id: 'rocket' },
  { kind: 'brush', id: 'crayon' },
  { kind: 'guide', id: 'train' },
  { kind: 'brush', id: 'candy' },
  { kind: 'guide', id: 'butterfly' },
  { kind: 'brush', id: 'bubbles' },
  { kind: 'guide', id: 'car' },
  { kind: 'brush', id: 'flame' },
  { kind: 'brush', id: 'blossom' },
  { kind: 'brush', id: 'neon' },
];

export function getBrushDef(id: string): MagicBrushDef {
  return MAGIC_BRUSHES.find((b) => b.id === id) ?? MAGIC_BRUSHES[0];
}

export function getGuideDef(id: string): CharacterGuideDef {
  return CHARACTER_GUIDES.find((g) => g.id === id) ?? CHARACTER_GUIDES[0];
}

export const RAINBOW_STOPS = [
  '#FF595E',
  '#FF924C',
  '#FFCA3A',
  '#8AC926',
  '#1982C4',
  '#6A4C93',
  '#EC4899',
];
