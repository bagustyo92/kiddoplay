import type { SnakeHat, SnakeSkin } from './types';

export const SNAKE_SKINS: readonly SnakeSkin[] = [
  {
    id: 'sunny',
    name: 'Sunny Leaf',
    unlockAtLevel: 1,
    bodyColors: ['#58D68D', '#2ECC71'],
    outlineColor: '#1E8E49',
    cheekColor: '#FF8FA3',
    pattern: 'stripe',
  },
  {
    id: 'tangerine',
    name: 'Mango Pop',
    unlockAtLevel: 1,
    bodyColors: ['#FFB347', '#FF8C42'],
    outlineColor: '#C85A17',
    cheekColor: '#FF6B8B',
    pattern: 'spots',
  },
  {
    id: 'berry',
    name: 'Berry Swirl',
    unlockAtLevel: 2,
    bodyColors: ['#FF8FAB', '#FF5D8F'],
    outlineColor: '#C92A5B',
    cheekColor: '#FFE066',
    pattern: 'stripe',
  },
  {
    id: 'ocean',
    name: 'Ocean Bubble',
    unlockAtLevel: 3,
    bodyColors: ['#64DFDF', '#48BFE3'],
    outlineColor: '#1E7EA8',
    cheekColor: '#FF9EBB',
    pattern: 'spots',
  },
  {
    id: 'dino',
    name: 'Candy Dino',
    unlockAtLevel: 5,
    bodyColors: ['#B388EB', '#8093F1'],
    outlineColor: '#5B42A6',
    cheekColor: '#FF99C8',
    pattern: 'stripe',
  },
  {
    id: 'rainbow',
    name: 'Starry Rainbow',
    unlockAtLevel: 7,
    bodyColors: ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#C77DFF'],
    outlineColor: '#5B42A6',
    cheekColor: '#FF8FA3',
    pattern: 'rainbow',
  },
] as const;

export const SNAKE_HATS: readonly SnakeHat[] = [
  { id: 'none', name: 'No Hat', unlockAtLevel: 1, kind: 'none' },
  { id: 'sunhat', name: 'Sunhat', unlockAtLevel: 2, kind: 'sunhat' },
  { id: 'bow', name: 'Ribbon Bow', unlockAtLevel: 3, kind: 'bow' },
  { id: 'party', name: 'Party Hat', unlockAtLevel: 5, kind: 'party' },
  { id: 'crown', name: 'Royal Crown', unlockAtLevel: 7, kind: 'crown' },
  { id: 'astro', name: 'Space Helmet', unlockAtLevel: 8, kind: 'astro' },
] as const;

export const RIVAL_SKINS: readonly SnakeSkin[] = [
  {
    id: 'rival-coral',
    name: 'Coral',
    unlockAtLevel: 1,
    bodyColors: ['#FF8A80', '#FF5252'],
    outlineColor: '#B71C1C',
    cheekColor: '#FFD180',
    pattern: 'stripe',
  },
  {
    id: 'rival-sky',
    name: 'Sky',
    unlockAtLevel: 1,
    bodyColors: ['#81D4FA', '#29B6F6'],
    outlineColor: '#0277BD',
    cheekColor: '#FF8FA3',
    pattern: 'spots',
  },
  {
    id: 'rival-grape',
    name: 'Grape',
    unlockAtLevel: 1,
    bodyColors: ['#CE93D8', '#AB47BC'],
    outlineColor: '#6A1B9A',
    cheekColor: '#FFCC80',
    pattern: 'stripe',
  },
  {
    id: 'rival-lemon',
    name: 'Lemon',
    unlockAtLevel: 1,
    bodyColors: ['#FFF176', '#FFD54F'],
    outlineColor: '#D48A00',
    cheekColor: '#FF8A80',
    pattern: 'spots',
  },
  {
    id: 'rival-peach',
    name: 'Peach',
    unlockAtLevel: 1,
    bodyColors: ['#FFAB91', '#FF7043'],
    outlineColor: '#BF360C',
    cheekColor: '#FFF59D',
    pattern: 'stripe',
  },
] as const;

export function getSkinById(id: string): SnakeSkin {
  return SNAKE_SKINS.find((s) => s.id === id) ?? SNAKE_SKINS[0];
}

export function getHatById(id: string): SnakeHat {
  return SNAKE_HATS.find((h) => h.id === id) ?? SNAKE_HATS[0];
}
