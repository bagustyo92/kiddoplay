import type { LogicLandProgress, LogicWorldId } from '../../core/types';
import type { LogicAchievementDef } from './types';

export const LOGIC_ACHIEVEMENTS: readonly LogicAchievementDef[] = [
  // ---- General Milestones ----
  {
    id: 'first-puzzle',
    icon: '✨',
    title: { id: 'Percikan Pertama', en: 'First Spark' },
    description: { id: 'Selesaikan puzzle pertamamu!', en: 'Solve your very first puzzle!' },
    accentColor: '#F59E0B',
    category: 'milestone',
  },
  {
    id: 'first-stage',
    icon: '🚩',
    title: { id: 'Petualang Cilik', en: 'Trailblazer' },
    description: { id: 'Tamatkan 1 stage penuh!', en: 'Complete your first full stage!' },
    accentColor: '#10B981',
    category: 'milestone',
  },
  {
    id: 'perfect-stage',
    icon: '🌟',
    title: { id: 'Bintang Sempurna', en: 'Shining 3★' },
    description: { id: 'Raih 3 bintang di satu stage!', en: 'Earn 3 stars on any stage!' },
    accentColor: '#EAB308',
    category: 'milestone',
  },
  {
    id: 'streak-5',
    icon: '🔥',
    title: { id: 'Streak 5 Hebat', en: 'Hot Streak 5' },
    description: { id: '5 jawaban benar beruntun langsung!', en: '5 first-try answers in a row!' },
    accentColor: '#EF4444',
    category: 'streak',
  },
  {
    id: 'streak-15',
    icon: '⚡',
    title: { id: 'Otak Super 15', en: 'Super Brain 15' },
    description: { id: '15 jawaban benar beruntun langsung!', en: '15 first-try answers in a row!' },
    accentColor: '#8B5CF6',
    category: 'streak',
  },
  {
    id: 'mix-explorer',
    icon: '🎲',
    title: { id: 'Penjelajah Mix', en: 'Mix Explorer' },
    description: { id: 'Selesaikan 1 Mix Adventure!', en: 'Finish 1 Mix Adventure!' },
    accentColor: '#EC4899',
    category: 'milestone',
  },
  {
    id: 'mix-master',
    icon: '🎪',
    title: { id: 'Juara Mix', en: 'Mix Master' },
    description: { id: 'Selesaikan 5 Mix Adventure!', en: 'Finish 5 Mix Adventures!' },
    accentColor: '#DB2777',
    category: 'milestone',
  },
  {
    id: 'world-sampler',
    icon: '🧭',
    title: { id: 'Penjelajah 5 Dunia', en: 'Curious Explorer' },
    description: { id: 'Selesaikan stage di 5 dunia berbeda!', en: 'Clear a stage in 5 different worlds!' },
    accentColor: '#0EA5E9',
    category: 'milestone',
  },
  {
    id: 'all-worlds-visited',
    icon: '🌍',
    title: { id: 'Keliling 9 Dunia', en: 'World Traveler' },
    description: { id: 'Selesaikan stage di semua 9 dunia!', en: 'Clear a stage in all 9 worlds!' },
    accentColor: '#2563EB',
    category: 'milestone',
  },
  {
    id: 'stages-10',
    icon: '🎈',
    title: { id: '10 Stage Hebat', en: 'Rising Star 10' },
    description: { id: 'Selesaikan 10 stage berbeda!', en: 'Complete 10 unique stages!' },
    accentColor: '#F97316',
    category: 'milestone',
  },
  {
    id: 'stages-30',
    icon: '🚀',
    title: { id: '30 Stage Pintar', en: 'Brainy Builder 30' },
    description: { id: 'Selesaikan 30 stage berbeda!', en: 'Complete 30 unique stages!' },
    accentColor: '#6366F1',
    category: 'milestone',
  },
  {
    id: 'stages-60',
    icon: '🎓',
    title: { id: '60 Stage Cendekia', en: 'Wonder Scholar 60' },
    description: { id: 'Selesaikan 60 stage berbeda!', en: 'Complete 60 unique stages!' },
    accentColor: '#9333EA',
    category: 'milestone',
  },
  {
    id: 'stages-90',
    icon: '🏆',
    title: { id: 'Juara Agung Logic Land', en: 'Grand Champion' },
    description: { id: 'Tamatkan seluruh 90 stage!', en: 'Complete all 90 stages!' },
    accentColor: '#D97706',
    category: 'milestone',
  },
  {
    id: 'stars-50',
    icon: '💫',
    title: { id: '50 Bintang Berkilau', en: 'Star Catcher 50' },
    description: { id: 'Kumpulkan 50 bintang!', en: 'Collect 50 total stars!' },
    accentColor: '#FBBF24',
    category: 'milestone',
  },
  {
    id: 'stars-150',
    icon: '🌌',
    title: { id: '150 Bintang Galaksi', en: 'Galaxy Collector' },
    description: { id: 'Kumpulkan 150 bintang!', en: 'Collect 150 total stars!' },
    accentColor: '#7C3AED',
    category: 'milestone',
  },
  // ---- Wonder Island Milestones ----
  {
    id: 'island-5',
    icon: '🌴',
    title: { id: 'Tunas Pulau Ajaib', en: 'Island Sprout' },
    description: { id: 'Buka 5 mainan Wonder Island!', en: 'Unlock 5 Wonder Island toys!' },
    accentColor: '#22C55E',
    category: 'island',
  },
  {
    id: 'island-18',
    icon: '🏰',
    title: { id: 'Arsitek Pulau', en: 'Island Architect' },
    description: { id: 'Buka 18 mainan Wonder Island!', en: 'Unlock 18 Wonder Island toys!' },
    accentColor: '#14B8A6',
    category: 'island',
  },
  {
    id: 'island-36',
    icon: '👑',
    title: { id: 'Raja Pulau Ajaib', en: 'Wonder Island Royalty' },
    description: { id: 'Koleksi semua 36 mainan pulau!', en: 'Collect all 36 island toys!' },
    accentColor: '#EAB308',
    category: 'island',
  },
  // ---- 9 World Master Crowns ----
  {
    id: 'crown-numbers',
    icon: '🔢',
    title: { id: 'Mahkota Angka', en: 'Numbers Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Angka!', en: 'Complete all 10 Numbers stages!' },
    accentColor: '#FF6B6B',
    category: 'crown',
    worldId: 'numbers',
  },
  {
    id: 'crown-letters',
    icon: '🔤',
    title: { id: 'Mahkota Huruf', en: 'Letters Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Huruf!', en: 'Complete all 10 Letters stages!' },
    accentColor: '#FF9F43',
    category: 'crown',
    worldId: 'letters',
  },
  {
    id: 'crown-colors',
    icon: '🎨',
    title: { id: 'Mahkota Warna', en: 'Colors Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Warna!', en: 'Complete all 10 Colors stages!' },
    accentColor: '#EC4899',
    category: 'crown',
    worldId: 'colors',
  },
  {
    id: 'crown-shapes',
    icon: '🔷',
    title: { id: 'Mahkota Bentuk', en: 'Shapes Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Bentuk!', en: 'Complete all 10 Shapes stages!' },
    accentColor: '#38BDF8',
    category: 'crown',
    worldId: 'shapes',
  },
  {
    id: 'crown-logic',
    icon: '🧠',
    title: { id: 'Mahkota Logika', en: 'Logic Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Logika!', en: 'Complete all 10 Logic stages!' },
    accentColor: '#8B5CF6',
    category: 'crown',
    worldId: 'logic',
  },
  {
    id: 'crown-art',
    icon: '🖌️',
    title: { id: 'Mahkota Seni', en: 'Art Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Seni!', en: 'Complete all 10 Art stages!' },
    accentColor: '#F43F5E',
    category: 'crown',
    worldId: 'art',
  },
  {
    id: 'crown-music',
    icon: '🎵',
    title: { id: 'Mahkota Musik', en: 'Music Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Musik!', en: 'Complete all 10 Music stages!' },
    accentColor: '#14B8A6',
    category: 'crown',
    worldId: 'music',
  },
  {
    id: 'crown-nature',
    icon: '🌿',
    title: { id: 'Mahkota Alam', en: 'Nature Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Alam!', en: 'Complete all 10 Nature stages!' },
    accentColor: '#22C55E',
    category: 'crown',
    worldId: 'nature',
  },
  {
    id: 'crown-countries',
    icon: '🌍',
    title: { id: 'Mahkota Dunia', en: 'Countries Crown' },
    description: { id: 'Tamatkan 10 stage Dunia Negara!', en: 'Complete all 10 Countries stages!' },
    accentColor: '#3B82F6',
    category: 'crown',
    worldId: 'countries',
  },
];

const WORLD_ORDER: readonly LogicWorldId[] = [
  'numbers',
  'letters',
  'colors',
  'shapes',
  'logic',
  'art',
  'music',
  'nature',
  'countries',
];

export function getLogicAchievement(id: string): LogicAchievementDef | undefined {
  return LOGIC_ACHIEVEMENTS.find((a) => a.id === id);
}

/** Pure evaluator returning every achievement ID earned by current progress that isn't unlocked yet. */
export function evaluateNewLogicAchievements(progress: LogicLandProgress): string[] {
  const owned = new Set(progress.unlockedAchievementIds);
  const newlyEarned: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !owned.has(id)) {
      newlyEarned.push(id);
    }
  };

  const totalAnswered = Object.values(progress.statsByWorld).reduce((s, w) => s + w.answered, 0);
  const stageEntries = Object.entries(progress.starsByStage);
  const uniqueStagesCompleted = stageEntries.length;
  const totalStars = stageEntries.reduce((sum, [, stars]) => sum + stars, 0);
  const hasPerfectStage = stageEntries.some(([, stars]) => stars >= 3);

  const clearedPerWorld: Record<LogicWorldId, number> = {
    numbers: 0,
    letters: 0,
    colors: 0,
    shapes: 0,
    logic: 0,
    art: 0,
    music: 0,
    nature: 0,
    countries: 0,
  };
  for (const [stageStr, stars] of stageEntries) {
    if (stars < 1) continue;
    const stageId = Number(stageStr);
    const wIdx = Math.floor((stageId - 1) / 10);
    const worldId = WORLD_ORDER[wIdx];
    if (worldId) clearedPerWorld[worldId]++;
  }

  const worldsVisited = WORLD_ORDER.filter((w) => clearedPerWorld[w] >= 1).length;

  check('first-puzzle', totalAnswered >= 1);
  check('first-stage', progress.totalStagesCompleted >= 1);
  check('perfect-stage', hasPerfectStage);
  check('streak-5', progress.bestFirstTryStreak >= 5);
  check('streak-15', progress.bestFirstTryStreak >= 15);
  check('mix-explorer', progress.mixCompletedCount >= 1);
  check('mix-master', progress.mixCompletedCount >= 5);
  check('world-sampler', worldsVisited >= 5);
  check('all-worlds-visited', worldsVisited >= 9);
  check('stages-10', uniqueStagesCompleted >= 10);
  check('stages-30', uniqueStagesCompleted >= 30);
  check('stages-60', uniqueStagesCompleted >= 60);
  check('stages-90', uniqueStagesCompleted >= 90);
  check('stars-50', totalStars >= 50);
  check('stars-150', totalStars >= 150);

  check('island-5', progress.unlockedToyIds.length >= 5);
  check('island-18', progress.unlockedToyIds.length >= 18);
  check('island-36', progress.unlockedToyIds.length >= 36);

  for (const w of WORLD_ORDER) {
    check(`crown-${w}`, clearedPerWorld[w] >= 10);
  }

  return newlyEarned;
}
