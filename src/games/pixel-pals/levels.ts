import type { LevelDef, TwistId, WorldId, WorldTheme } from './types';

export const WORLD_THEMES: readonly WorldTheme[] = [
  {
    id: 1,
    title: 'Sunny Farm',
    emoji: '🌻',
    gradient: 'linear-gradient(180deg, #FFF6C7 0%, #A8E07A 100%)',
    accent: '#3E9B2F',
    bgTop: '#FFF8D9',
    bgBottom: '#D8F3B4',
  },
  {
    id: 2,
    title: 'Ocean Splash',
    emoji: '🐠',
    gradient: 'linear-gradient(180deg, #D3F4FF 0%, #5EC2F0 100%)',
    accent: '#1F7FC2',
    bgTop: '#E4F8FF',
    bgBottom: '#A9E2FA',
  },
  {
    id: 3,
    title: 'Jungle Friends',
    emoji: '🌳',
    gradient: 'linear-gradient(180deg, #DDF7C9 0%, #3FB56A 100%)',
    accent: '#22844A',
    bgTop: '#EAFBE0',
    bgBottom: '#B6E8B0',
  },
  {
    id: 4,
    title: 'Candy Land',
    emoji: '🍭',
    gradient: 'linear-gradient(180deg, #FFE3F2 0%, #FF9ACB 100%)',
    accent: '#D6438B',
    bgTop: '#FFF0F8',
    bgBottom: '#FFC9E3',
  },
  {
    id: 5,
    title: 'Snowy Fun',
    emoji: '❄️',
    gradient: 'linear-gradient(180deg, #F2FBFF 0%, #A6D8F5 100%)',
    accent: '#3C8DC4',
    bgTop: '#F6FCFF',
    bgBottom: '#CFEAFB',
  },
  {
    id: 6,
    title: 'Space Adventure',
    emoji: '🚀',
    gradient: 'linear-gradient(180deg, #5B4BB7 0%, #1E1A4D 100%)',
    accent: '#7C6CF2',
    bgTop: '#3A2F86',
    bgBottom: '#151238',
  },
];

interface LevelSeed {
  pictureId: string;
  twists: TwistId[];
  sparkleCount?: number;
}

/** 6 worlds × 6 pictures. Picture #6 of each world is the Boss. */
const WORLD_LEVELS: Record<WorldId, LevelSeed[]> = {
  1: [
    { pictureId: 'farm-apple', twists: ['classic'] },
    { pictureId: 'farm-chick', twists: ['classic'] },
    { pictureId: 'farm-cow', twists: ['sparkle'], sparkleCount: 3 },
    { pictureId: 'farm-tractor', twists: ['classic'] },
    { pictureId: 'farm-sunflower', twists: ['sparkle'], sparkleCount: 3 },
    { pictureId: 'farm-barn', twists: ['sparkle'], sparkleCount: 4 },
  ],
  2: [
    { pictureId: 'ocean-fish', twists: ['mystery'] },
    { pictureId: 'ocean-crab', twists: ['sparkle'], sparkleCount: 3 },
    { pictureId: 'ocean-octopus', twists: ['mystery'] },
    { pictureId: 'ocean-whale', twists: ['classic'] },
    { pictureId: 'ocean-sailboat', twists: ['sparkle'], sparkleCount: 4 },
    { pictureId: 'ocean-mermaid', twists: ['mystery', 'sparkle'], sparkleCount: 4 },
  ],
  3: [
    { pictureId: 'jungle-monkey', twists: ['mirror'] },
    { pictureId: 'jungle-banana', twists: ['sparkle'], sparkleCount: 3 },
    { pictureId: 'jungle-butterfly', twists: ['mirror'] },
    { pictureId: 'jungle-lion', twists: ['mystery'] },
    { pictureId: 'jungle-frog', twists: ['mirror'] },
    { pictureId: 'jungle-elephant', twists: ['mirror', 'sparkle'], sparkleCount: 4 },
  ],
  4: [
    { pictureId: 'candy-icecream', twists: ['mirror'] },
    { pictureId: 'candy-donut', twists: ['layer'] },
    { pictureId: 'candy-cupcake', twists: ['mystery'] },
    { pictureId: 'candy-lollipop', twists: ['layer'] },
    { pictureId: 'candy-cake', twists: ['sparkle'], sparkleCount: 4 },
    { pictureId: 'candy-castle', twists: ['layer', 'mystery'] },
  ],
  5: [
    { pictureId: 'snow-penguin', twists: ['gradient'] },
    { pictureId: 'snow-snowman', twists: ['layer'] },
    { pictureId: 'snow-polarbear', twists: ['gradient'] },
    { pictureId: 'snow-reindeer', twists: ['mirror'] },
    { pictureId: 'snow-gift', twists: ['sparkle'], sparkleCount: 5 },
    { pictureId: 'snow-icedragon', twists: ['gradient', 'sparkle'], sparkleCount: 5 },
  ],
  6: [
    { pictureId: 'space-rocket', twists: ['mirror'] },
    { pictureId: 'space-planet', twists: ['gradient'] },
    { pictureId: 'space-alien', twists: ['mystery'] },
    { pictureId: 'space-astronaut', twists: ['layer'] },
    { pictureId: 'space-ufo', twists: ['sparkle'], sparkleCount: 5 },
    { pictureId: 'space-robot', twists: ['mirror', 'gradient'] },
  ],
};

export const LEVELS: readonly LevelDef[] = (Object.keys(WORLD_LEVELS) as unknown as string[])
  .map(Number)
  .sort((a, b) => a - b)
  .flatMap((w) => {
    const worldId = w as WorldId;
    return WORLD_LEVELS[worldId].map((seed, i) => ({
      levelId: (worldId - 1) * 6 + i + 1,
      worldId,
      index: i + 1,
      pictureId: seed.pictureId,
      twists: seed.twists,
      isBoss: i === 5,
      sparkleCount: seed.twists.includes('sparkle') ? seed.sparkleCount ?? 3 : 0,
    }));
  });

export const TOTAL_PIXEL_LEVELS = LEVELS.length;
export const LEVELS_PER_WORLD = 6;

export function getLevel(levelId: number): LevelDef {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelId - 1))];
}

export function getWorldTheme(worldId: WorldId): WorldTheme {
  return WORLD_THEMES[worldId - 1];
}

export function getWorldLevels(worldId: WorldId): LevelDef[] {
  return LEVELS.filter((l) => l.worldId === worldId);
}

export const TWIST_BADGES: Record<TwistId, string> = {
  classic: '🎨',
  sparkle: '🌟',
  mystery: '🔮',
  mirror: '🪞',
  layer: '🧩',
  gradient: '🌈',
};
