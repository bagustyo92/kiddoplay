import type {
  AppStorageState,
  AudioSettings,
  BrickBlitzMode,
  BrickBlitzProgress,
  BrickBlitzRunCheckpoint,
  BrickBlitzSettings,
  CosmoGulpDifficulty,
  CosmoGulpProgress,
  CosmoGulpSettings,
  DiscoveryAvatarGender,
  DiscoveryCosmeticSlot,
  DiscoveryEquippedCosmetics,
  DiscoveryLabelLang,
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
  DiscoveryZoneId,
  IceBonkProgress,
  IceBonkSettings,
  JellyBlocksMode,
  JellyBlocksProgress,
  LogicIslandPlacement,
  LogicLabelLang,
  LogicLandProgress,
  LogicLandSettings,
  LogicWorldId,
  LogicWorldStats,
  MagicTraceProgress,
  MagicTraceTrackWidth,
  MagicTraceUnlockReward,
  MathPlayBackdropId,
  MathPlayProgress,
  MathPlaySettings,
  MathPlaySkillId,
  MathPlaySkillStats,
  MathPlayStickerPlacement,
  MazeTalesProgress,
  PetAccessorySlot,
  PetEquippedAccessories,
  PetId,
  PetLabelLang,
  PetPalsProgress,
  PetPalsSettings,
  PetPhotoEntry,
  PetStationId,
  PixelPalsPowerUpKind,
  PixelPalsProgress,
  PixelPalsSnapshot,
  ProfileData,
  ProfileId,
  RollProgress,
  SnakeProgress,
  StarPopProgress,
  StorageLike,
  TankRoyaleId,
  TankRoyaleProgress,
  TankRoyaleSettings,
  TankRoyaleUpgradeKey,
  TinyTurboDifficulty,
  TinyTurboProgress,
} from './types';
import {
  createBrowserBackupAdapter,
  decodeCoreCookie,
  encodeCoreCookie,
  type StorageBackupAdapter,
} from './storageBackup';

export type { StorageBackupAdapter } from './storageBackup';

const STORAGE_KEY = 'kiddoplay_state_v1';
const CURRENT_VERSION = 18;

/**
 * Legacy mini-games shipped before the New Game announcement system.
 * Any game appended to MINI_GAMES after these (starting with 'logic-land' and future games #11+)
 * automatically triggers the New Game announcement per profile until opened.
 */
export const BASELINE_SEEN_GAME_IDS: readonly string[] = [
  'snake-journey',
  'star-pop',
  'bouncy-roll',
  'jelly-blocks',
  'tiny-turbo',
  'math-play',
  'maze-tales',
  'pixel-pals',
  'magic-trace',
];

export const LOGIC_WORLD_IDS: readonly LogicWorldId[] = [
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
export const LOGIC_LAND_CHEST_CADENCE = 2;
export const DEFAULT_LOGIC_STARTER_TOYS: readonly string[] = ['colors-fountain'];

export const PET_IDS: readonly PetId[] = ['mochi', 'bobo', 'lulu', 'pipi', 'koko', 'dodo'];
export const DEFAULT_PET_UNLOCKED_IDS: readonly PetId[] = ['mochi', 'bobo'];
export const DEFAULT_PET_STARTER_ACCESSORIES: readonly string[] = ['hat-ribbon', 'neck-sunny'];
export const PET_UNLOCK_STARS: Record<PetId, number> = {
  mochi: 0,
  bobo: 0,
  lulu: 3,
  pipi: 6,
  koko: 10,
  dodo: 15,
};
export const MAX_PET_PHOTOS = 18;

export const TANK_ROYALE_IDS: readonly TankRoyaleId[] = [
  'scout',
  'frosty',
  'blazer',
  'boing',
  'volt',
  'nova',
];
export const TANK_ROYALE_UPGRADE_KEYS: readonly TankRoyaleUpgradeKey[] = [
  'cannon',
  'armor',
  'engine',
  'radar',
];
export const DEFAULT_TANK_ROYALE_SKIN_ID = 'cobalt';
export const MAX_TANK_ROYALE_UPGRADE_LEVEL = 5;
export const TOTAL_TANK_ROYALE_STAGES = 20;

export const DISCOVERY_ZONE_IDS: readonly DiscoveryZoneId[] = [
  'human-body',
  'solar-system',
  'space-station',
  'construction',
];
export const DEFAULT_DISCOVERY_COSMETICS: DiscoveryEquippedCosmetics = {
  head: 'default-head',
  outfit: 'default-outfit',
  buddy: 'default-buddy',
  vehiclePaint: 'default-paint',
};
export const DISCOVERY_STAR_MILESTONE_COSMETICS: readonly string[] = [
  'head-astro-star',      // 2 ★
  'outfit-rainbow-lab',   // 4 ★
  'buddy-mint-bot',       // 6 ★
  'head-gold-hardhat',    // 8 ★
  'outfit-galaxy-suit',   // 10 ★
  'paint-firetruck',      // 12 ★
  'head-explorer-cap',    // 14 ★
  'buddy-sunny-bot',      // 16 ★
  'outfit-neon-vest',     // 18 ★
  'head-crown-scientist', // 20 ★
  'paint-galaxy',         // 22 ★
  'buddy-star-bot',       // 24 ★
];

export const TOTAL_BRICK_BLITZ_SEGMENTS = 8;
export const TOTAL_BRICK_BLITZ_LEVELS_COUNT = 80;
export const DEFAULT_BRICK_BLITZ_PADDLE_ID = 'vault-terracotta';
export const DEFAULT_BRICK_BLITZ_TRAIL_ID = 'kinetic-white';

export const BRICK_BLITZ_SEGMENT_PADDLES: readonly string[] = [
  'vault-terracotta',
  'prism-cyan',
  'foundry-brass',
  'arcade-crimson',
  'cyber-titanium',
  'portal-alloy',
  'gravity-obsidian',
  'citadel-imperial',
];

export const BRICK_BLITZ_TRAIL_MILESTONES: ReadonlyArray<{ id: string; stars: number }> = [
  { id: 'kinetic-white', stars: 0 },
  { id: 'prism-beam', stars: 15 },
  { id: 'ember-spark', stars: 35 },
  { id: 'marquee-gold', stars: 60 },
  { id: 'cyber-pulse', stars: 90 },
  { id: 'ion-ribbon', stars: 125 },
  { id: 'solar-comet', stars: 165 },
  { id: 'citadel-crown', stars: 210 },
];

export const TOTAL_ICE_BONK_CUP_ROUNDS = 5;
export const ICE_BONK_SKATER_IDS: readonly string[] = [
  'pip',
  'bibi',
  'foxy',
  'bubu',
  'koko',
  'mimi',
  'pogo',
  'robo',
  'yeti',
  'rexy',
];
export const ICE_BONK_GOALIE_IDS: readonly string[] = [
  'wally',
  'frosty',
  'ollie',
  'santa',
  'tux',
  'bobo',
];
export const ICE_BONK_ARENA_IDS: readonly string[] = [
  'toybox-stadium',
  'pinewood-pond',
  'candy-carnival',
  'polar-igloo',
  'starlight-dome',
];
export const ICE_BONK_AMBIENCE_IDS: readonly string[] = ['sunny', 'sunset', 'aurora', 'snowy'];
export const ICE_BONK_MILESTONE_IDS: readonly string[] = [
  'first-bonk-win',
  'hat-trick',
  'cup-champion',
  'two-player-match',
];
export const DEFAULT_ICE_BONK_UNLOCKED_SKATERS: readonly string[] = [
  'pip',
  'bibi',
  'foxy',
  'bubu',
  'koko',
  'mimi',
];
export const DEFAULT_ICE_BONK_UNLOCKED_GOALIES: readonly string[] = [
  'wally',
  'frosty',
  'ollie',
  'santa',
];
const ICE_BONK_SKATER_UNLOCKS: ReadonlyArray<{ id: string; cupRound: number; stars: number }> = [
  { id: 'pip', cupRound: 0, stars: 0 },
  { id: 'bibi', cupRound: 0, stars: 0 },
  { id: 'foxy', cupRound: 0, stars: 0 },
  { id: 'bubu', cupRound: 0, stars: 0 },
  { id: 'koko', cupRound: 0, stars: 0 },
  { id: 'mimi', cupRound: 0, stars: 0 },
  { id: 'pogo', cupRound: 2, stars: 3 },
  { id: 'robo', cupRound: 3, stars: 6 },
  { id: 'yeti', cupRound: 4, stars: 9 },
  { id: 'rexy', cupRound: 5, stars: 12 },
];
const ICE_BONK_GOALIE_UNLOCKS: ReadonlyArray<{ id: string; cupRound: number; stars: number }> = [
  { id: 'wally', cupRound: 0, stars: 0 },
  { id: 'frosty', cupRound: 0, stars: 0 },
  { id: 'ollie', cupRound: 0, stars: 0 },
  { id: 'santa', cupRound: 0, stars: 0 },
  { id: 'tux', cupRound: 3, stars: 5 },
  { id: 'bobo', cupRound: 4, stars: 9 },
];

export const TOTAL_COSMO_GULP_LEVELS = 20;
export const COSMO_GULP_CHAPTER_IDS: readonly string[] = [
  'sunny-toytown',
  'golden-farmstead',
  'coral-boardwalk',
  'candy-carnival',
  'starlight-metro',
];
export const COSMO_GULP_PILOT_IDS: readonly string[] = [
  'zib',
  'luma',
  'bloop',
  'kiki',
  'boto',
  'nova',
];
export const COSMO_GULP_RING_IDS: readonly string[] = [
  'brass-obs',
  'mint-saucer',
  'farm-hoop',
  'coral-reef',
  'candy-swirl',
  'aurora-halo',
];
export const COSMO_GULP_TRAIL_IDS: readonly string[] = [
  'teal-ripple',
  'solar-spark',
  'meadow-petals',
  'ocean-bubbles',
  'confetti-twist',
  'starlight-comet',
];
export const COSMO_GULP_VORTEX_IDS: readonly string[] = [
  'cosmic-nebula',
  'solar-flare',
  'molten-lava',
  'candy-portal',
  'cyber-grid',
  'ocean-abyss',
];
export const COSMO_GULP_BURST_IDS: readonly string[] = [
  'classic-star',
  'confetti-pop',
  'pixel-cubes',
  'bubble-pop',
  'lightning-zap',
  'rainbow-nova',
];
export const DEFAULT_COSMO_GULP_PILOTS: readonly string[] = ['zib', 'luma'];
export const DEFAULT_COSMO_GULP_RINGS: readonly string[] = ['brass-obs', 'mint-saucer'];
export const DEFAULT_COSMO_GULP_TRAILS: readonly string[] = ['teal-ripple', 'solar-spark'];
export const DEFAULT_COSMO_GULP_VORTICES: readonly string[] = ['cosmic-nebula', 'solar-flare'];
export const DEFAULT_COSMO_GULP_BURSTS: readonly string[] = ['classic-star', 'confetti-pop'];
const VALID_COSMO_GULP_DIFFS: readonly CosmoGulpDifficulty[] = ['cozy', 'arcade', 'turbo'];

export const DEFAULT_PIXEL_EFFECT_ID = 'classic';
export const DEFAULT_MAGIC_TRACE_BRUSH_ID = 'rainbow';
export const DEFAULT_MAGIC_TRACE_GUIDE_ID = 'star';
export const MAGIC_TRACE_CHEST_CADENCE = 4;
const VALID_PIXEL_POWERUPS: readonly PixelPalsPowerUpKind[] = ['bucket', 'row', 'bomb', 'rainbow'];

export const ROLL_CAPSULE_COST = 85;
export const DEFAULT_ROLL_UNLOCKED_SKINS: readonly string[] = ['rainbow', 'watermelon'];

export const DEFAULT_TURBO_UNLOCKED_CARS: readonly string[] = ['classic', 'fire-truck'];
export const DEFAULT_TURBO_CAR_ID = 'classic';
export const DEFAULT_TURBO_PAINT_ID = 'sunny-red';
export const DEFAULT_TURBO_TRAIL_ID = 'rainbow';

export const DEFAULT_MATH_STARTER_STICKERS: readonly string[] = [
  'meadow-sun',
  'ocean-fish',
  'space-star',
];

export const MATH_PLAY_SKILLS: readonly MathPlaySkillId[] = [
  'counting',
  'compare',
  'addition',
  'subtraction',
  'sequence',
  'tracing',
];

const VALID_MATH_BACKDROPS: readonly MathPlayBackdropId[] = ['meadow', 'ocean', 'space'];

export function createDefaultSnakeProgress(): SnakeProgress {
  return {
    highestUnlockedLevel: 1,
    starsByLevel: {},
    highScoresByLevel: {},
    selectedSkinId: 'sunny',
    selectedHatId: 'none',
  };
}

export function createDefaultRollProgress(): RollProgress {
  return {
    highestUnlockedLevel: 1,
    starsByLevel: {},
    highScoresByLevel: {},
    coinBank: 0,
    totalCoinsEarned: 0,
    unlockedSkinIds: [...DEFAULT_ROLL_UNLOCKED_SKINS],
    selectedSkinId: 'rainbow',
  };
}

export function createDefaultStarPopProgress(): StarPopProgress {
  return {
    highestUnlockedLevel: 1,
    starsByLevel: {},
    highScoresByLevel: {},
    selectedShipId: 'star-rocket',
    selectedShotId: 'starlight',
  };
}

export function createDefaultJellyBlocksProgress(): JellyBlocksProgress {
  return {
    bestScoreFalling: 0,
    bestScorePlacement: 0,
    starsFalling: 0,
    starsPlacement: 0,
  };
}

export function createDefaultTinyTurboProgress(): TinyTurboProgress {
  return {
    highestUnlockedLevel: 1,
    starsByLevel: {},
    highScoresByLevel: {},
    coinBank: 0,
    totalCoinsEarned: 0,
    unlockedCarIds: [...DEFAULT_TURBO_UNLOCKED_CARS],
    selectedCarId: DEFAULT_TURBO_CAR_ID,
    selectedPaintId: DEFAULT_TURBO_PAINT_ID,
    selectedTrailId: DEFAULT_TURBO_TRAIL_ID,
  };
}

export function createDefaultMathPlayProgress(): MathPlayProgress {
  return {
    unlockedStageByWorld: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
    starsByStage: {},
    unlockedStickerIds: [...DEFAULT_MATH_STARTER_STICKERS],
    stickerPlacements: [],
    pickAndTraceEnabled: false,
    statsBySkill: {
      counting: { answered: 0, firstTryCorrect: 0 },
      compare: { answered: 0, firstTryCorrect: 0 },
      addition: { answered: 0, firstTryCorrect: 0 },
      subtraction: { answered: 0, firstTryCorrect: 0 },
      sequence: { answered: 0, firstTryCorrect: 0 },
      tracing: { answered: 0, firstTryCorrect: 0 },
    },
    totalEggsHatched: 0,
    unseenStickerIds: [],
  };
}

export function createDefaultMathPlaySettings(): MathPlaySettings {
  return {
    voiceLang: 'id',
    maxNumber: 10,
    allowWritingToggle: true,
  };
}

export function createDefaultMazeTalesProgress(): MazeTalesProgress {
  return {
    unlockedEpisodeByChapter: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 },
    starsByLevel: {},
    unlockedHatIds: [],
    selectedHatId: 'none',
    dpadEnabled: false,
  };
}

export function createDefaultPixelPalsProgress(): PixelPalsProgress {
  return {
    highestUnlockedLevel: 1,
    starsByLevel: {},
    bestScoreByLevel: {},
    bestTimeByLevel: {},
    snapshotsByLevel: {},
    unlockedEffectIds: [DEFAULT_PIXEL_EFFECT_ID],
    selectedEffectId: DEFAULT_PIXEL_EFFECT_ID,
  };
}

export function createDefaultMagicTraceProgress(): MagicTraceProgress {
  return {
    completedSheetIds: [],
    totalCompletions: 0,
    chestProgress: 0,
    unlockedBrushIds: [DEFAULT_MAGIC_TRACE_BRUSH_ID],
    selectedBrushId: DEFAULT_MAGIC_TRACE_BRUSH_ID,
    unlockedGuideIds: [DEFAULT_MAGIC_TRACE_GUIDE_ID],
    selectedGuideId: DEFAULT_MAGIC_TRACE_GUIDE_ID,
    unseenStickerIds: [],
  };
}

export function createDefaultLogicLandProgress(): LogicLandProgress {
  return {
    unlockedStageByWorld: {
      numbers: 1,
      letters: 1,
      colors: 1,
      shapes: 1,
      logic: 1,
      art: 1,
      music: 1,
      nature: 1,
      countries: 1,
    },
    starsByStage: {},
    statsByWorld: {
      numbers: { answered: 0, firstTryCorrect: 0 },
      letters: { answered: 0, firstTryCorrect: 0 },
      colors: { answered: 0, firstTryCorrect: 0 },
      shapes: { answered: 0, firstTryCorrect: 0 },
      logic: { answered: 0, firstTryCorrect: 0 },
      art: { answered: 0, firstTryCorrect: 0 },
      music: { answered: 0, firstTryCorrect: 0 },
      nature: { answered: 0, firstTryCorrect: 0 },
      countries: { answered: 0, firstTryCorrect: 0 },
    },
    unlockedToyIds: [...DEFAULT_LOGIC_STARTER_TOYS],
    unseenToyIds: [],
    islandPlacements: [
      {
        instanceId: 'starter-fountain',
        toyId: 'colors-fountain',
        xPct: 50,
        yPct: 58,
      },
    ],
    unlockedAchievementIds: [],
    unseenAchievementIds: [],
    totalStagesCompleted: 0,
    mixCompletedCount: 0,
    chestProgress: 0,
    currentFirstTryStreak: 0,
    bestFirstTryStreak: 0,
  };
}

export function createDefaultLogicLandSettings(): LogicLandSettings {
  return {
    labelLang: 'id',
    toddlerAssist: true,
    bgmEnabled: true,
  };
}

function createEmptyPetEquipped(): PetEquippedAccessories {
  return { hat: null, face: null, neck: null };
}

export function createDefaultPetPalsProgress(): PetPalsProgress {
  return {
    selectedPetId: 'mochi',
    unlockedPetIds: [...DEFAULT_PET_UNLOCKED_IDS],
    starsByPet: {
      mochi: 0,
      bobo: 0,
      lulu: 0,
      pipi: 0,
      koko: 0,
      dodo: 0,
    },
    totalStarsEarned: 0,
    totalCareCycles: 0,
    unlockedAccessoryIds: [...DEFAULT_PET_STARTER_ACCESSORIES],
    unseenAccessoryIds: [],
    equippedByPet: {
      mochi: createEmptyPetEquipped(),
      bobo: createEmptyPetEquipped(),
      lulu: createEmptyPetEquipped(),
      pipi: createEmptyPetEquipped(),
      koko: createEmptyPetEquipped(),
      dodo: createEmptyPetEquipped(),
    },
    photos: [],
  };
}

export function createDefaultPetPalsSettings(): PetPalsSettings {
  return {
    labelLang: 'off',
    bgmEnabled: true,
  };
}

export function createDefaultTankRoyaleProgress(): TankRoyaleProgress {
  return {
    highestUnlockedStage: 1,
    starsByStage: {},
    pointBank: 0,
    totalPointsEarned: 0,
    unlockedTankIds: ['scout'],
    selectedTankId: 'scout',
    selectedSkinId: DEFAULT_TANK_ROYALE_SKIN_ID,
    globalUpgrades: {
      cannon: 1,
      armor: 1,
      engine: 1,
      radar: 1,
    },
    specialLevelByTank: {
      scout: 1,
      frosty: 1,
      blazer: 1,
      boing: 1,
      volt: 1,
      nova: 1,
    },
    bestExpeditionWave: 0,
    totalKOs: 0,
    cameraTutorialSeen: false,
  };
}

export function createDefaultTankRoyaleSettings(): TankRoyaleSettings {
  return {
    easyAim: false,
    bgmEnabled: false,
  };
}

export function createDefaultDiscoveryWorldProgress(): DiscoveryWorldProgress {
  return {
    avatarGender: 'boy',
    earnedStarIds: [],
    unlockedCosmeticIds: [],
    unseenExperimentIds: [],
    unseenCosmeticIds: [],
    equipped: { ...DEFAULT_DISCOVERY_COSMETICS },
    completedProjects: [],
  };
}

export function createDefaultDiscoveryWorldSettings(): DiscoveryWorldSettings {
  return {
    labelLang: 'id',
    bgmEnabled: true,
    toddlerAssist: true,
  };
}

export function createDefaultBrickBlitzProgress(): BrickBlitzProgress {
  return {
    highestUnlockedSegment: 1,
    starsByLevel: {},
    bestScoreBySegment: {},
    bestCampaignScore: 0,
    bestIronmanLevel: 0,
    bestIronmanScore: 0,
    maxSimultaneousBalls: 0,
    totalBricksSmashed: 0,
    unlockedPaddleIds: [DEFAULT_BRICK_BLITZ_PADDLE_ID],
    selectedPaddleId: DEFAULT_BRICK_BLITZ_PADDLE_ID,
    unlockedTrailIds: [DEFAULT_BRICK_BLITZ_TRAIL_ID],
    selectedTrailId: DEFAULT_BRICK_BLITZ_TRAIL_ID,
    checkpoint: null,
  };
}

export function createDefaultBrickBlitzSettings(): BrickBlitzSettings {
  return {
    kidsAssist: false,
    bgmEnabled: true,
  };
}

export function createDefaultIceBonkProgress(): IceBonkProgress {
  return {
    highestCupRound: 1,
    cupStarsByRound: {},
    wonArenaIds: [],
    milestoneIds: [],
    unlockedSkaterIds: [...DEFAULT_ICE_BONK_UNLOCKED_SKATERS],
    unlockedGoalieIds: [...DEFAULT_ICE_BONK_UNLOCKED_GOALIES],
    selectedSkaterId: 'pip',
    selectedGoalieId: 'wally',
    selectedArenaId: 'toybox-stadium',
    selectedAmbienceId: 'sunny',
    totalGoals: 0,
    totalBonks: 0,
    totalWins: 0,
  };
}

export function createDefaultIceBonkSettings(): IceBonkSettings {
  return {
    kidsAssist: false,
    bgmEnabled: true,
  };
}

export function getIceBonkTotalStars(progress: IceBonkProgress): number {
  const cupStars = Object.values(progress.cupStarsByRound).reduce((sum, n) => sum + n, 0);
  return Math.min(24, cupStars + progress.wonArenaIds.length + progress.milestoneIds.length);
}

export function createDefaultCosmoGulpProgress(): CosmoGulpProgress {
  return {
    tutorialSeen: false,
    highestUnlockedLevel: 1,
    starsByLevel: {},
    highScoresByLevel: {},
    relicsByLevel: {},
    wonRivalChapters: [],
    relicMasterChapters: [],
    coinBank: 0,
    totalCoinsEarned: 0,
    unlockedPilotIds: [...DEFAULT_COSMO_GULP_PILOTS],
    unlockedRingIds: [...DEFAULT_COSMO_GULP_RINGS],
    unlockedTrailIds: [...DEFAULT_COSMO_GULP_TRAILS],
    unlockedVortexIds: [...DEFAULT_COSMO_GULP_VORTICES],
    unlockedBurstIds: [...DEFAULT_COSMO_GULP_BURSTS],
    selectedPilotId: 'zib',
    selectedRingId: 'brass-obs',
    selectedTrailId: 'teal-ripple',
    selectedVortexId: 'cosmic-nebula',
    selectedBurstId: 'classic-star',
    selectedDifficulty: 'cozy',
    totalSwallowed: 0,
    bestCombo: 1,
  };
}

export function createDefaultCosmoGulpSettings(): CosmoGulpSettings {
  return {
    kidsAssist: true,
    bgmEnabled: true,
  };
}

export function getCosmoGulpTotalStars(progress: CosmoGulpProgress): number {
  const campaignStars = Object.values(progress.starsByLevel).reduce((sum, n) => sum + n, 0);
  return Math.min(
    70,
    campaignStars + progress.wonRivalChapters.length + progress.relicMasterChapters.length
  );
}

export function createDefaultProfileData(id: ProfileId): ProfileData {
  return {
    id,
    seenGameIds: [...BASELINE_SEEN_GAME_IDS],
    dismissedAnnouncementIds: [],
    snake: createDefaultSnakeProgress(),
    roll: createDefaultRollProgress(),
    starPop: createDefaultStarPopProgress(),
    jellyBlocks: createDefaultJellyBlocksProgress(),
    turbo: createDefaultTinyTurboProgress(),
    mathPlay: createDefaultMathPlayProgress(),
    mazeTales: createDefaultMazeTalesProgress(),
    pixelPals: createDefaultPixelPalsProgress(),
    magicTrace: createDefaultMagicTraceProgress(),
    logicLand: createDefaultLogicLandProgress(),
    petPals: createDefaultPetPalsProgress(),
    tankRoyale: createDefaultTankRoyaleProgress(),
    discoveryWorld: createDefaultDiscoveryWorldProgress(),
    brickBlitz: createDefaultBrickBlitzProgress(),
    iceBonk: createDefaultIceBonkProgress(),
    cosmoGulp: createDefaultCosmoGulpProgress(),
  };
}

export function createDefaultState(): AppStorageState {
  return {
    version: CURRENT_VERSION,
    activeProfileId: null,
    audio: {
      muted: false,
      sfxEnabled: true,
      musicEnabled: false,
    },
    starPopToddlerMode: false,
    tinyTurboDifficulty: 'arcade',
    tinyTurboToddlerAssist: false,
    mathPlaySettings: createDefaultMathPlaySettings(),
    mazeTalesToddlerAssist: true,
    mazeTalesCompactMazes: false,
    mazeTalesStoryMusic: true,
    mazeTalesPeacefulMode: false,
    pixelPalsHintTint: true,
    pixelPalsWorldMusic: true,
    pixelPalsAutoHint: true,
    magicTraceTrackWidth: 'toddler',
    logicLandSettings: createDefaultLogicLandSettings(),
    petPalsSettings: createDefaultPetPalsSettings(),
    tankRoyaleSettings: createDefaultTankRoyaleSettings(),
    discoveryWorldSettings: createDefaultDiscoveryWorldSettings(),
    brickBlitzSettings: createDefaultBrickBlitzSettings(),
    iceBonkSettings: createDefaultIceBonkSettings(),
    cosmoGulpSettings: createDefaultCosmoGulpSettings(),
    profiles: {
      dino: createDefaultProfileData('dino'),
      bunny: createDefaultProfileData('bunny'),
      fox: createDefaultProfileData('fox'),
    },
  };
}

function sanitizeNumberMap(
  raw: unknown,
  validator: (levelNum: number, val: number) => number | null
): Record<number, number> {
  const out: Record<number, number> = {};
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      const levelNum = Number(k);
      const valNum = Number(v);
      const clean = validator(levelNum, valNum);
      if (clean !== null) {
        out[levelNum] = clean;
      }
    }
  }
  return out;
}

function sanitizeSnakeProgress(raw: unknown): SnakeProgress {
  const def = createDefaultSnakeProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<SnakeProgress>;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && val >= 1 && val <= 3 ? Math.round(val) : null
  );

  const highScoresByLevel = sanitizeNumberMap(obj.highScoresByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && Number.isFinite(val) && val > 0 ? Math.floor(val) : null
  );

  return {
    highestUnlockedLevel:
      typeof obj.highestUnlockedLevel === 'number' && obj.highestUnlockedLevel >= 1
        ? Math.floor(obj.highestUnlockedLevel)
        : 1,
    starsByLevel,
    highScoresByLevel,
    selectedSkinId: typeof obj.selectedSkinId === 'string' ? obj.selectedSkinId : def.selectedSkinId,
    selectedHatId: typeof obj.selectedHatId === 'string' ? obj.selectedHatId : def.selectedHatId,
  };
}

function sanitizeRollProgress(raw: unknown): RollProgress {
  const def = createDefaultRollProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<RollProgress>;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && val >= 1 && val <= 3 ? Math.round(val) : null
  );

  const highScoresByLevel = sanitizeNumberMap(obj.highScoresByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && Number.isFinite(val) && val > 0 ? Math.floor(val) : null
  );

  const unlockedSet = new Set<string>(DEFAULT_ROLL_UNLOCKED_SKINS);
  if (Array.isArray(obj.unlockedSkinIds)) {
    for (const id of obj.unlockedSkinIds) {
      if (typeof id === 'string' && id.length > 0) {
        unlockedSet.add(id);
      }
    }
  }
  const unlockedSkinIds = Array.from(unlockedSet);

  const selectedSkinId =
    typeof obj.selectedSkinId === 'string' && unlockedSet.has(obj.selectedSkinId)
      ? obj.selectedSkinId
      : def.selectedSkinId;

  return {
    highestUnlockedLevel:
      typeof obj.highestUnlockedLevel === 'number' && obj.highestUnlockedLevel >= 1
        ? Math.floor(obj.highestUnlockedLevel)
        : 1,
    starsByLevel,
    highScoresByLevel,
    coinBank:
      typeof obj.coinBank === 'number' && Number.isFinite(obj.coinBank) && obj.coinBank >= 0
        ? Math.floor(obj.coinBank)
        : 0,
    totalCoinsEarned:
      typeof obj.totalCoinsEarned === 'number' &&
      Number.isFinite(obj.totalCoinsEarned) &&
      obj.totalCoinsEarned >= 0
        ? Math.floor(obj.totalCoinsEarned)
        : 0,
    unlockedSkinIds,
    selectedSkinId,
  };
}

function sanitizeStarPopProgress(raw: unknown): StarPopProgress {
  const def = createDefaultStarPopProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<StarPopProgress>;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && val >= 1 && val <= 3 ? Math.round(val) : null
  );

  const highScoresByLevel = sanitizeNumberMap(obj.highScoresByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && Number.isFinite(val) && val > 0 ? Math.floor(val) : null
  );

  return {
    highestUnlockedLevel:
      typeof obj.highestUnlockedLevel === 'number' && obj.highestUnlockedLevel >= 1
        ? Math.floor(obj.highestUnlockedLevel)
        : 1,
    starsByLevel,
    highScoresByLevel,
    selectedShipId: typeof obj.selectedShipId === 'string' ? obj.selectedShipId : def.selectedShipId,
    selectedShotId: typeof obj.selectedShotId === 'string' ? obj.selectedShotId : def.selectedShotId,
  };
}

function sanitizeJellyBlocksProgress(raw: unknown): JellyBlocksProgress {
  const def = createDefaultJellyBlocksProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<JellyBlocksProgress>;

  const cleanScore = (val: unknown): number =>
    typeof val === 'number' && Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  const cleanStars = (val: unknown): number =>
    typeof val === 'number' && Number.isFinite(val) && val > 0
      ? Math.min(3, Math.max(0, Math.round(val)))
      : 0;

  return {
    bestScoreFalling: cleanScore(obj.bestScoreFalling),
    bestScorePlacement: cleanScore(obj.bestScorePlacement),
    starsFalling: cleanStars(obj.starsFalling),
    starsPlacement: cleanStars(obj.starsPlacement),
  };
}

function sanitizeTinyTurboProgress(raw: unknown): TinyTurboProgress {
  const def = createDefaultTinyTurboProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<TinyTurboProgress>;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && val >= 1 && val <= 3 ? Math.round(val) : null
  );

  const highScoresByLevel = sanitizeNumberMap(obj.highScoresByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && Number.isFinite(val) && val > 0 ? Math.floor(val) : null
  );

  const cleanCount = (val: unknown): number =>
    typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;

  const unlockedSet = new Set<string>(DEFAULT_TURBO_UNLOCKED_CARS);
  if (Array.isArray(obj.unlockedCarIds)) {
    for (const id of obj.unlockedCarIds) {
      if (typeof id === 'string' && id.length > 0) {
        unlockedSet.add(id);
      }
    }
  }

  const selectedCarId =
    typeof obj.selectedCarId === 'string' && unlockedSet.has(obj.selectedCarId)
      ? obj.selectedCarId
      : def.selectedCarId;

  return {
    highestUnlockedLevel:
      typeof obj.highestUnlockedLevel === 'number' && obj.highestUnlockedLevel >= 1
        ? Math.floor(obj.highestUnlockedLevel)
        : 1,
    starsByLevel,
    highScoresByLevel,
    coinBank: cleanCount(obj.coinBank),
    totalCoinsEarned: cleanCount(obj.totalCoinsEarned),
    unlockedCarIds: Array.from(unlockedSet),
    selectedCarId,
    selectedPaintId:
      typeof obj.selectedPaintId === 'string' && obj.selectedPaintId.length > 0
        ? obj.selectedPaintId
        : def.selectedPaintId,
    selectedTrailId:
      typeof obj.selectedTrailId === 'string' && obj.selectedTrailId.length > 0
        ? obj.selectedTrailId
        : def.selectedTrailId,
  };
}

function sanitizeMathPlaySettings(raw: unknown): MathPlaySettings {
  const def = createDefaultMathPlaySettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<MathPlaySettings>;
  const voiceLang =
    obj.voiceLang === 'id' || obj.voiceLang === 'en' || obj.voiceLang === 'off'
      ? obj.voiceLang
      : def.voiceLang;
  const maxNumber = obj.maxNumber === 5 || obj.maxNumber === 10 ? obj.maxNumber : def.maxNumber;
  const allowWritingToggle =
    typeof obj.allowWritingToggle === 'boolean' ? obj.allowWritingToggle : def.allowWritingToggle;
  return { voiceLang, maxNumber, allowWritingToggle };
}

function sanitizeMathPlayProgress(raw: unknown): MathPlayProgress {
  const def = createDefaultMathPlayProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<MathPlayProgress>;

  const unlockedStageByWorld: Record<number, number> = { ...def.unlockedStageByWorld };
  if (obj.unlockedStageByWorld && typeof obj.unlockedStageByWorld === 'object') {
    for (let w = 1; w <= 6; w++) {
      const val = Number((obj.unlockedStageByWorld as Record<string, unknown>)[w]);
      if (Number.isFinite(val) && val >= 1) {
        unlockedStageByWorld[w] = Math.min(5, Math.floor(val));
      }
    }
  }

  const starsByStage = sanitizeNumberMap(obj.starsByStage, (stageId, val) =>
    Number.isInteger(stageId) && stageId >= 1 && stageId <= 30 && val >= 1 && val <= 3
      ? Math.round(val)
      : null
  );

  const unlockedSet = new Set<string>(DEFAULT_MATH_STARTER_STICKERS);
  if (Array.isArray(obj.unlockedStickerIds)) {
    for (const id of obj.unlockedStickerIds) {
      if (typeof id === 'string' && id.length > 0) {
        unlockedSet.add(id);
      }
    }
  }

  const stickerPlacements: MathPlayStickerPlacement[] = [];
  if (Array.isArray(obj.stickerPlacements)) {
    for (const rawItem of obj.stickerPlacements) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Partial<MathPlayStickerPlacement>;
      if (
        typeof item.instanceId === 'string' &&
        item.instanceId.length > 0 &&
        typeof item.stickerId === 'string' &&
        unlockedSet.has(item.stickerId) &&
        typeof item.backdropId === 'string' &&
        (VALID_MATH_BACKDROPS as readonly string[]).includes(item.backdropId) &&
        typeof item.xPct === 'number' &&
        Number.isFinite(item.xPct) &&
        typeof item.yPct === 'number' &&
        Number.isFinite(item.yPct)
      ) {
        stickerPlacements.push({
          instanceId: item.instanceId,
          stickerId: item.stickerId,
          backdropId: item.backdropId as MathPlayBackdropId,
          xPct: Math.max(8, Math.min(92, item.xPct)),
          yPct: Math.max(12, Math.min(88, item.yPct)),
        });
      }
      if (stickerPlacements.length >= 60) break;
    }
  }

  const statsBySkill = { ...def.statsBySkill };
  if (obj.statsBySkill && typeof obj.statsBySkill === 'object') {
    for (const skill of MATH_PLAY_SKILLS) {
      const s = (obj.statsBySkill as Partial<Record<MathPlaySkillId, Partial<MathPlaySkillStats>>>)[
        skill
      ];
      if (s && typeof s === 'object') {
        const answered =
          typeof s.answered === 'number' && Number.isFinite(s.answered) && s.answered >= 0
            ? Math.floor(s.answered)
            : 0;
        const firstTryCorrect =
          typeof s.firstTryCorrect === 'number' &&
          Number.isFinite(s.firstTryCorrect) &&
          s.firstTryCorrect >= 0
            ? Math.min(answered, Math.floor(s.firstTryCorrect))
            : 0;
        statsBySkill[skill] = { answered, firstTryCorrect };
      }
    }
  }

  const unseenStickerIds: string[] = [];
  if (Array.isArray(obj.unseenStickerIds)) {
    for (const id of obj.unseenStickerIds) {
      if (typeof id === 'string' && unlockedSet.has(id) && !unseenStickerIds.includes(id)) {
        unseenStickerIds.push(id);
      }
    }
  }

  return {
    unlockedStageByWorld,
    starsByStage,
    unlockedStickerIds: Array.from(unlockedSet),
    stickerPlacements,
    pickAndTraceEnabled: Boolean(obj.pickAndTraceEnabled ?? false),
    statsBySkill,
    totalEggsHatched:
      typeof obj.totalEggsHatched === 'number' &&
      Number.isFinite(obj.totalEggsHatched) &&
      obj.totalEggsHatched >= 0
        ? Math.floor(obj.totalEggsHatched)
        : 0,
    unseenStickerIds,
  };
}

function sanitizeMazeTalesProgress(raw: unknown): MazeTalesProgress {
  const def = createDefaultMazeTalesProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<MazeTalesProgress>;

  const unlockedEpisodeByChapter: Record<number, number> = { ...def.unlockedEpisodeByChapter };
  if (obj.unlockedEpisodeByChapter && typeof obj.unlockedEpisodeByChapter === 'object') {
    for (let ch = 1; ch <= 8; ch++) {
      const val = Number((obj.unlockedEpisodeByChapter as Record<string, unknown>)[ch]);
      if (Number.isFinite(val) && val >= 1) {
        unlockedEpisodeByChapter[ch] = Math.min(5, Math.floor(val));
      }
    }
  }

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= 40 && val >= 1 && val <= 3 ? Math.round(val) : null
  );

  const unlockedSet = new Set<string>();
  if (Array.isArray(obj.unlockedHatIds)) {
    for (const id of obj.unlockedHatIds) {
      if (typeof id === 'string' && id.length > 0) {
        unlockedSet.add(id);
      }
    }
  }
  const unlockedHatIds = Array.from(unlockedSet);

  const selectedHatId =
    typeof obj.selectedHatId === 'string' &&
    (obj.selectedHatId === 'none' || unlockedSet.has(obj.selectedHatId))
      ? obj.selectedHatId
      : 'none';

  return {
    unlockedEpisodeByChapter,
    starsByLevel,
    unlockedHatIds,
    selectedHatId,
    dpadEnabled: Boolean(obj.dpadEnabled ?? false),
  };
}

function sanitizePixelSnapshot(raw: unknown, expectedLevelId: number): PixelPalsSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<PixelPalsSnapshot>;
  if (typeof s.painted !== 'string' || s.painted.length === 0 || s.painted.length > 600) {
    return null;
  }
  const cleanNum = (v: unknown, min = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : min;
  const powerUps: PixelPalsPowerUpKind[] = Array.isArray(s.powerUps)
    ? s.powerUps
        .filter((p): p is PixelPalsPowerUpKind =>
          typeof p === 'string' && (VALID_PIXEL_POWERUPS as readonly string[]).includes(p)
        )
        .slice(0, 2)
    : [];
  const sparkleFound = Array.isArray(s.sparkleFound)
    ? s.sparkleFound.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0)
    : [];

  return {
    levelId: expectedLevelId,
    painted: s.painted,
    stage: s.stage === 2 ? 2 : 1,
    selectedColor: Math.floor(cleanNum(s.selectedColor, 0)),
    streak: Math.floor(cleanNum(s.streak, 0)),
    bestStreak: Math.floor(cleanNum(s.bestStreak, 0)),
    cellPoints: Math.floor(cleanNum(s.cellPoints, 0)),
    colorClearPoints: Math.floor(cleanNum(s.colorClearPoints, 0)),
    sparklePoints: Math.floor(cleanNum(s.sparklePoints, 0)),
    sparkleFound,
    mistakes: Math.floor(cleanNum(s.mistakes, 0)),
    magnifierUses: Math.floor(cleanNum(s.magnifierUses, 0)),
    comboMeter: Math.floor(cleanNum(s.comboMeter, 0)),
    powerUps,
    elapsed: cleanNum(s.elapsed, 0),
    mysteryRevealed: Boolean(s.mysteryRevealed),
    rngState: Math.floor(cleanNum(s.rngState, 0)),
  };
}

function sanitizePixelPalsProgress(raw: unknown): PixelPalsProgress {
  const def = createDefaultPixelPalsProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<PixelPalsProgress>;

  const highestUnlockedLevel =
    typeof obj.highestUnlockedLevel === 'number' &&
    Number.isFinite(obj.highestUnlockedLevel) &&
    obj.highestUnlockedLevel >= 1
      ? Math.min(36, Math.floor(obj.highestUnlockedLevel))
      : 1;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= 36 && val >= 1 && val <= 3 ? Math.round(val) : null
  );
  const bestScoreByLevel = sanitizeNumberMap(obj.bestScoreByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= 36 && Number.isFinite(val) && val > 0
      ? Math.floor(val)
      : null
  );
  const bestTimeByLevel = sanitizeNumberMap(obj.bestTimeByLevel, (lvl, val) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= 36 && Number.isFinite(val) && val > 0
      ? Math.round(val * 10) / 10
      : null
  );

  const snapshotsByLevel: Record<number, PixelPalsSnapshot> = {};
  if (obj.snapshotsByLevel && typeof obj.snapshotsByLevel === 'object') {
    for (const [k, v] of Object.entries(obj.snapshotsByLevel)) {
      const lvl = Number(k);
      if (!Number.isInteger(lvl) || lvl < 1 || lvl > 36) continue;
      const clean = sanitizePixelSnapshot(v, lvl);
      if (clean) snapshotsByLevel[lvl] = clean;
    }
  }

  const unlockedSet = new Set<string>([DEFAULT_PIXEL_EFFECT_ID]);
  if (Array.isArray(obj.unlockedEffectIds)) {
    for (const id of obj.unlockedEffectIds) {
      if (typeof id === 'string' && id.length > 0) unlockedSet.add(id);
    }
  }
  const unlockedEffectIds = Array.from(unlockedSet);
  const selectedEffectId =
    typeof obj.selectedEffectId === 'string' && unlockedSet.has(obj.selectedEffectId)
      ? obj.selectedEffectId
      : DEFAULT_PIXEL_EFFECT_ID;

  return {
    highestUnlockedLevel,
    starsByLevel,
    bestScoreByLevel,
    bestTimeByLevel,
    snapshotsByLevel,
    unlockedEffectIds,
    selectedEffectId,
  };
}

function sanitizeMagicTraceProgress(raw: unknown): MagicTraceProgress {
  const def = createDefaultMagicTraceProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<MagicTraceProgress>;

  const completedSet = new Set<string>();
  if (Array.isArray(obj.completedSheetIds)) {
    for (const id of obj.completedSheetIds) {
      if (typeof id === 'string' && id.length > 0) completedSet.add(id);
    }
  }
  const completedSheetIds = Array.from(completedSet);

  const totalCompletions =
    typeof obj.totalCompletions === 'number' &&
    Number.isFinite(obj.totalCompletions) &&
    obj.totalCompletions >= 0
      ? Math.max(completedSheetIds.length, Math.floor(obj.totalCompletions))
      : completedSheetIds.length;

  const chestProgress =
    typeof obj.chestProgress === 'number' &&
    Number.isFinite(obj.chestProgress) &&
    obj.chestProgress >= 0
      ? Math.floor(obj.chestProgress) % MAGIC_TRACE_CHEST_CADENCE
      : 0;

  const brushSet = new Set<string>([DEFAULT_MAGIC_TRACE_BRUSH_ID]);
  if (Array.isArray(obj.unlockedBrushIds)) {
    for (const id of obj.unlockedBrushIds) {
      if (typeof id === 'string' && id.length > 0) brushSet.add(id);
    }
  }
  const unlockedBrushIds = Array.from(brushSet);
  const selectedBrushId =
    typeof obj.selectedBrushId === 'string' && brushSet.has(obj.selectedBrushId)
      ? obj.selectedBrushId
      : DEFAULT_MAGIC_TRACE_BRUSH_ID;

  const guideSet = new Set<string>([DEFAULT_MAGIC_TRACE_GUIDE_ID]);
  if (Array.isArray(obj.unlockedGuideIds)) {
    for (const id of obj.unlockedGuideIds) {
      if (typeof id === 'string' && id.length > 0) guideSet.add(id);
    }
  }
  const unlockedGuideIds = Array.from(guideSet);
  const selectedGuideId =
    typeof obj.selectedGuideId === 'string' && guideSet.has(obj.selectedGuideId)
      ? obj.selectedGuideId
      : DEFAULT_MAGIC_TRACE_GUIDE_ID;

  const unseenSet = new Set<string>();
  if (Array.isArray(obj.unseenStickerIds)) {
    for (const id of obj.unseenStickerIds) {
      if (typeof id === 'string' && completedSet.has(id)) unseenSet.add(id);
    }
  }

  return {
    completedSheetIds,
    totalCompletions,
    chestProgress,
    unlockedBrushIds,
    selectedBrushId,
    unlockedGuideIds,
    selectedGuideId,
    unseenStickerIds: Array.from(unseenSet),
  };
}

function sanitizeLogicLandSettings(raw: unknown): LogicLandSettings {
  const def = createDefaultLogicLandSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<LogicLandSettings>;
  const labelLang: LogicLabelLang =
    obj.labelLang === 'id' || obj.labelLang === 'en' || obj.labelLang === 'off'
      ? obj.labelLang
      : def.labelLang;
  const toddlerAssist =
    typeof obj.toddlerAssist === 'boolean' ? obj.toddlerAssist : def.toddlerAssist;
  const bgmEnabled = typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled;
  return { labelLang, toddlerAssist, bgmEnabled };
}

function sanitizeLogicLandProgress(raw: unknown): LogicLandProgress {
  const def = createDefaultLogicLandProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<LogicLandProgress>;

  const unlockedStageByWorld: Record<LogicWorldId, number> = { ...def.unlockedStageByWorld };
  if (obj.unlockedStageByWorld && typeof obj.unlockedStageByWorld === 'object') {
    for (const w of LOGIC_WORLD_IDS) {
      const val = Number((obj.unlockedStageByWorld as Record<string, unknown>)[w]);
      if (Number.isFinite(val) && val >= 1) {
        unlockedStageByWorld[w] = Math.min(10, Math.floor(val));
      }
    }
  }

  const starsByStage = sanitizeNumberMap(obj.starsByStage, (stageId, val) =>
    Number.isInteger(stageId) && stageId >= 1 && stageId <= 90 && val >= 1 && val <= 3
      ? Math.round(val)
      : null
  );

  const statsByWorld: Record<LogicWorldId, LogicWorldStats> = {
    numbers: { answered: 0, firstTryCorrect: 0 },
    letters: { answered: 0, firstTryCorrect: 0 },
    colors: { answered: 0, firstTryCorrect: 0 },
    shapes: { answered: 0, firstTryCorrect: 0 },
    logic: { answered: 0, firstTryCorrect: 0 },
    art: { answered: 0, firstTryCorrect: 0 },
    music: { answered: 0, firstTryCorrect: 0 },
    nature: { answered: 0, firstTryCorrect: 0 },
    countries: { answered: 0, firstTryCorrect: 0 },
  };
  if (obj.statsByWorld && typeof obj.statsByWorld === 'object') {
    for (const w of LOGIC_WORLD_IDS) {
      const s = (obj.statsByWorld as Partial<Record<LogicWorldId, Partial<LogicWorldStats>>>)[w];
      if (s && typeof s === 'object') {
        const answered =
          typeof s.answered === 'number' && Number.isFinite(s.answered) && s.answered >= 0
            ? Math.floor(s.answered)
            : 0;
        const firstTryCorrect =
          typeof s.firstTryCorrect === 'number' &&
          Number.isFinite(s.firstTryCorrect) &&
          s.firstTryCorrect >= 0
            ? Math.min(answered, Math.floor(s.firstTryCorrect))
            : 0;
        statsByWorld[w] = { answered, firstTryCorrect };
      }
    }
  }

  const toySet = new Set<string>(DEFAULT_LOGIC_STARTER_TOYS);
  if (Array.isArray(obj.unlockedToyIds)) {
    for (const id of obj.unlockedToyIds) {
      if (typeof id === 'string' && id.length > 0) toySet.add(id);
    }
  }

  const unseenToySet = new Set<string>();
  if (Array.isArray(obj.unseenToyIds)) {
    for (const id of obj.unseenToyIds) {
      if (typeof id === 'string' && toySet.has(id)) unseenToySet.add(id);
    }
  }

  const islandPlacements: LogicIslandPlacement[] = [];
  if (Array.isArray(obj.islandPlacements)) {
    for (const rawItem of obj.islandPlacements) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Partial<LogicIslandPlacement>;
      if (
        typeof item.instanceId === 'string' &&
        item.instanceId.length > 0 &&
        typeof item.toyId === 'string' &&
        toySet.has(item.toyId) &&
        typeof item.xPct === 'number' &&
        Number.isFinite(item.xPct) &&
        typeof item.yPct === 'number' &&
        Number.isFinite(item.yPct)
      ) {
        islandPlacements.push({
          instanceId: item.instanceId,
          toyId: item.toyId,
          xPct: Math.max(8, Math.min(92, item.xPct)),
          yPct: Math.max(14, Math.min(88, item.yPct)),
        });
      }
      if (islandPlacements.length >= 60) break;
    }
  } else if (obj.islandPlacements === undefined) {
    islandPlacements.push(...def.islandPlacements);
  }

  const achievementSet = new Set<string>();
  if (Array.isArray(obj.unlockedAchievementIds)) {
    for (const id of obj.unlockedAchievementIds) {
      if (typeof id === 'string' && id.length > 0) achievementSet.add(id);
    }
  }

  const unseenAchievementSet = new Set<string>();
  if (Array.isArray(obj.unseenAchievementIds)) {
    for (const id of obj.unseenAchievementIds) {
      if (typeof id === 'string' && achievementSet.has(id)) unseenAchievementSet.add(id);
    }
  }

  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const currentFirstTryStreak = cleanNonNeg(obj.currentFirstTryStreak);
  const bestFirstTryStreak = Math.max(currentFirstTryStreak, cleanNonNeg(obj.bestFirstTryStreak));

  return {
    unlockedStageByWorld,
    starsByStage,
    statsByWorld,
    unlockedToyIds: Array.from(toySet),
    unseenToyIds: Array.from(unseenToySet),
    islandPlacements,
    unlockedAchievementIds: Array.from(achievementSet),
    unseenAchievementIds: Array.from(unseenAchievementSet),
    totalStagesCompleted: cleanNonNeg(obj.totalStagesCompleted),
    mixCompletedCount: cleanNonNeg(obj.mixCompletedCount),
    chestProgress: cleanNonNeg(obj.chestProgress) % LOGIC_LAND_CHEST_CADENCE,
    currentFirstTryStreak,
    bestFirstTryStreak,
  };
}

function sanitizeStringIdList(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) return [...fallback];
  const out = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0) out.add(item);
  }
  return Array.from(out);
}

function sanitizePetPalsSettings(raw: unknown): PetPalsSettings {
  const def = createDefaultPetPalsSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<PetPalsSettings>;
  const validLangs: readonly PetLabelLang[] = ['off', 'id', 'en'];
  const labelLang: PetLabelLang =
    typeof obj.labelLang === 'string' && (validLangs as readonly string[]).includes(obj.labelLang)
      ? (obj.labelLang as PetLabelLang)
      : def.labelLang;
  return {
    labelLang,
    bgmEnabled: typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled,
  };
}

function sanitizePetPalsProgress(raw: unknown): PetPalsProgress {
  const def = createDefaultPetPalsProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<PetPalsProgress>;

  const unlockedPets = new Set<PetId>(DEFAULT_PET_UNLOCKED_IDS);
  if (Array.isArray(obj.unlockedPetIds)) {
    for (const id of obj.unlockedPetIds) {
      if (typeof id === 'string' && (PET_IDS as readonly string[]).includes(id)) {
        unlockedPets.add(id as PetId);
      }
    }
  }

  const starsByPet: Record<PetId, number> = { ...def.starsByPet };
  let sumStars = 0;
  if (obj.starsByPet && typeof obj.starsByPet === 'object') {
    for (const pid of PET_IDS) {
      const val = Number((obj.starsByPet as Record<string, unknown>)[pid]);
      if (Number.isFinite(val) && val >= 0) {
        starsByPet[pid] = Math.min(3, Math.floor(val));
        sumStars += starsByPet[pid];
      }
    }
  }

  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const totalStarsEarned = Math.max(sumStars, cleanNonNeg(obj.totalStarsEarned));
  const totalCareCycles = Math.max(totalStarsEarned, cleanNonNeg(obj.totalCareCycles));

  for (const pid of PET_IDS) {
    if (totalStarsEarned >= PET_UNLOCK_STARS[pid]) {
      unlockedPets.add(pid);
    }
  }

  const selectedPetId: PetId =
    typeof obj.selectedPetId === 'string' && unlockedPets.has(obj.selectedPetId as PetId)
      ? (obj.selectedPetId as PetId)
      : 'mochi';

  const accSet = new Set<string>(DEFAULT_PET_STARTER_ACCESSORIES);
  if (Array.isArray(obj.unlockedAccessoryIds)) {
    for (const id of obj.unlockedAccessoryIds) {
      if (typeof id === 'string' && id.length > 0) accSet.add(id);
    }
  }

  const unseenAccSet = new Set<string>();
  if (Array.isArray(obj.unseenAccessoryIds)) {
    for (const id of obj.unseenAccessoryIds) {
      if (typeof id === 'string' && accSet.has(id)) unseenAccSet.add(id);
    }
  }

  const equippedByPet: Record<PetId, PetEquippedAccessories> = {
    mochi: createEmptyPetEquipped(),
    bobo: createEmptyPetEquipped(),
    lulu: createEmptyPetEquipped(),
    pipi: createEmptyPetEquipped(),
    koko: createEmptyPetEquipped(),
    dodo: createEmptyPetEquipped(),
  };
  if (obj.equippedByPet && typeof obj.equippedByPet === 'object') {
    for (const pid of PET_IDS) {
      const rawEq = (obj.equippedByPet as Record<string, unknown>)[pid];
      if (!rawEq || typeof rawEq !== 'object') continue;
      const eq = rawEq as Partial<PetEquippedAccessories>;
      equippedByPet[pid] = {
        hat: typeof eq.hat === 'string' && accSet.has(eq.hat) ? eq.hat : null,
        face: typeof eq.face === 'string' && accSet.has(eq.face) ? eq.face : null,
        neck: typeof eq.neck === 'string' && accSet.has(eq.neck) ? eq.neck : null,
      };
    }
  }

  const validStations: readonly PetStationId[] = ['bath', 'bento', 'care', 'play'];
  const photos: PetPhotoEntry[] = [];
  if (Array.isArray(obj.photos)) {
    for (const rawPhoto of obj.photos) {
      if (!rawPhoto || typeof rawPhoto !== 'object') continue;
      const ph = rawPhoto as Partial<PetPhotoEntry>;
      if (
        typeof ph.id === 'string' &&
        ph.id.length > 0 &&
        typeof ph.petId === 'string' &&
        (PET_IDS as readonly string[]).includes(ph.petId) &&
        typeof ph.station === 'string' &&
        (validStations as readonly string[]).includes(ph.station) &&
        typeof ph.dataUrl === 'string' &&
        ph.dataUrl.startsWith('data:image/') &&
        ph.dataUrl.length < 240_000
      ) {
        photos.push({
          id: ph.id,
          petId: ph.petId as PetId,
          station: ph.station as PetStationId,
          dataUrl: ph.dataUrl,
          createdAt: cleanNonNeg(ph.createdAt),
        });
      }
      if (photos.length >= MAX_PET_PHOTOS) break;
    }
  }

  return {
    selectedPetId,
    unlockedPetIds: PET_IDS.filter((p) => unlockedPets.has(p)),
    starsByPet,
    totalStarsEarned,
    totalCareCycles,
    unlockedAccessoryIds: Array.from(accSet),
    unseenAccessoryIds: Array.from(unseenAccSet),
    equippedByPet,
    photos,
  };
}

function sanitizeTankRoyaleSettings(raw: unknown): TankRoyaleSettings {
  const def = createDefaultTankRoyaleSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<TankRoyaleSettings>;
  return {
    easyAim: typeof obj.easyAim === 'boolean' ? obj.easyAim : def.easyAim,
    bgmEnabled: typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled,
  };
}

function sanitizeTankRoyaleProgress(raw: unknown): TankRoyaleProgress {
  const def = createDefaultTankRoyaleProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<TankRoyaleProgress>;

  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const highestUnlockedStage =
    typeof obj.highestUnlockedStage === 'number' &&
    Number.isFinite(obj.highestUnlockedStage) &&
    obj.highestUnlockedStage >= 1
      ? Math.min(TOTAL_TANK_ROYALE_STAGES, Math.floor(obj.highestUnlockedStage))
      : 1;

  const starsByStage = sanitizeNumberMap(obj.starsByStage, (stageId, val) =>
    Number.isInteger(stageId) &&
    stageId >= 1 &&
    stageId <= TOTAL_TANK_ROYALE_STAGES &&
    val >= 1 &&
    val <= 3
      ? Math.round(val)
      : null
  );

  const pointBank = cleanNonNeg(obj.pointBank);
  const totalPointsEarned = Math.max(pointBank, cleanNonNeg(obj.totalPointsEarned));

  const unlockedSet = new Set<TankRoyaleId>(['scout']);
  if (Array.isArray(obj.unlockedTankIds)) {
    for (const id of obj.unlockedTankIds) {
      if (typeof id === 'string' && (TANK_ROYALE_IDS as readonly string[]).includes(id)) {
        unlockedSet.add(id as TankRoyaleId);
      }
    }
  }
  const unlockedTankIds = TANK_ROYALE_IDS.filter((id) => unlockedSet.has(id));

  const selectedTankId: TankRoyaleId =
    typeof obj.selectedTankId === 'string' && unlockedSet.has(obj.selectedTankId as TankRoyaleId)
      ? (obj.selectedTankId as TankRoyaleId)
      : 'scout';

  const selectedSkinId =
    typeof obj.selectedSkinId === 'string' && obj.selectedSkinId.length > 0
      ? obj.selectedSkinId
      : DEFAULT_TANK_ROYALE_SKIN_ID;

  const globalUpgrades: Record<TankRoyaleUpgradeKey, number> = { ...def.globalUpgrades };
  if (obj.globalUpgrades && typeof obj.globalUpgrades === 'object') {
    for (const k of TANK_ROYALE_UPGRADE_KEYS) {
      const val = Number((obj.globalUpgrades as Record<string, unknown>)[k]);
      if (Number.isFinite(val) && val >= 1) {
        globalUpgrades[k] = Math.min(MAX_TANK_ROYALE_UPGRADE_LEVEL, Math.floor(val));
      }
    }
  }

  const specialLevelByTank: Record<TankRoyaleId, number> = { ...def.specialLevelByTank };
  if (obj.specialLevelByTank && typeof obj.specialLevelByTank === 'object') {
    for (const tid of TANK_ROYALE_IDS) {
      const val = Number((obj.specialLevelByTank as Record<string, unknown>)[tid]);
      if (Number.isFinite(val) && val >= 1) {
        specialLevelByTank[tid] = Math.min(MAX_TANK_ROYALE_UPGRADE_LEVEL, Math.floor(val));
      }
    }
  }

  return {
    highestUnlockedStage,
    starsByStage,
    pointBank,
    totalPointsEarned,
    unlockedTankIds,
    selectedTankId,
    selectedSkinId,
    globalUpgrades,
    specialLevelByTank,
    bestExpeditionWave: cleanNonNeg(obj.bestExpeditionWave),
    totalKOs: cleanNonNeg(obj.totalKOs),
    cameraTutorialSeen: Boolean(obj.cameraTutorialSeen ?? false),
  };
}

function sanitizeDiscoveryWorldSettings(raw: unknown): DiscoveryWorldSettings {
  const def = createDefaultDiscoveryWorldSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<DiscoveryWorldSettings>;
  const labelLang: DiscoveryLabelLang =
    obj.labelLang === 'id' || obj.labelLang === 'en' || obj.labelLang === 'off'
      ? obj.labelLang
      : def.labelLang;
  const bgmEnabled = typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled;
  const toddlerAssist =
    typeof obj.toddlerAssist === 'boolean' ? obj.toddlerAssist : def.toddlerAssist;
  return { labelLang, bgmEnabled, toddlerAssist };
}

function sanitizeDiscoveryWorldProgress(raw: unknown): DiscoveryWorldProgress {
  const def = createDefaultDiscoveryWorldProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<DiscoveryWorldProgress>;

  const avatarGender: DiscoveryAvatarGender = obj.avatarGender === 'girl' ? 'girl' : 'boy';
  const earnedStarIds = sanitizeStringIdList(obj.earnedStarIds, []);
  const earnedStarSet = new Set<string>(earnedStarIds);

  const unlockedSet = new Set<string>(sanitizeStringIdList(obj.unlockedCosmeticIds, []));
  const milestoneCount = Math.min(
    DISCOVERY_STAR_MILESTONE_COSMETICS.length,
    Math.floor(earnedStarIds.length / 2)
  );
  for (let i = 0; i < milestoneCount; i++) {
    unlockedSet.add(DISCOVERY_STAR_MILESTONE_COSMETICS[i]);
  }

  const unseenExperimentIds = sanitizeStringIdList(obj.unseenExperimentIds, []).filter((id) =>
    earnedStarSet.has(id)
  );
  const unseenCosmeticIds = sanitizeStringIdList(obj.unseenCosmeticIds, []).filter((id) =>
    unlockedSet.has(id)
  );

  const rawEquipped =
    obj.equipped && typeof obj.equipped === 'object'
      ? (obj.equipped as Partial<DiscoveryEquippedCosmetics>)
      : {};
  const pickEquipped = (slot: DiscoveryCosmeticSlot): string => {
    const val = rawEquipped[slot];
    if (
      typeof val === 'string' &&
      (val === DEFAULT_DISCOVERY_COSMETICS[slot] || unlockedSet.has(val))
    ) {
      return val;
    }
    return DEFAULT_DISCOVERY_COSMETICS[slot];
  };

  const equipped: DiscoveryEquippedCosmetics = {
    head: pickEquipped('head'),
    outfit: pickEquipped('outfit'),
    buddy: pickEquipped('buddy'),
    vehiclePaint: pickEquipped('vehiclePaint'),
  };

  const completedProjects = sanitizeStringIdList(obj.completedProjects, []);

  return {
    avatarGender,
    earnedStarIds,
    unlockedCosmeticIds: Array.from(unlockedSet),
    unseenExperimentIds,
    unseenCosmeticIds,
    equipped,
    completedProjects,
  };
}

function sanitizeBrickBlitzSettings(raw: unknown): BrickBlitzSettings {
  const def = createDefaultBrickBlitzSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<BrickBlitzSettings>;
  return {
    kidsAssist: typeof obj.kidsAssist === 'boolean' ? obj.kidsAssist : def.kidsAssist,
    bgmEnabled: typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled,
  };
}

function sanitizeBrickBlitzCheckpoint(raw: unknown): BrickBlitzRunCheckpoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<BrickBlitzRunCheckpoint>;
  const mode: BrickBlitzMode | null =
    obj.mode === 'campaign' || obj.mode === 'ironman' ? obj.mode : null;
  if (!mode) return null;
  const seg = Number(obj.segmentIndex);
  const lvl = Number(obj.levelInSegment);
  if (
    !Number.isInteger(seg) ||
    seg < 0 ||
    seg >= TOTAL_BRICK_BLITZ_SEGMENTS ||
    !Number.isInteger(lvl) ||
    lvl < 0 ||
    lvl > 9
  ) {
    return null;
  }
  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  const maxHearts = mode === 'ironman' ? 1 : 3;
  const hearts = Math.max(1, Math.min(maxHearts, cleanNonNeg(obj.hearts) || maxHearts));
  return {
    mode,
    segmentIndex: seg,
    levelInSegment: lvl,
    hearts,
    score: cleanNonNeg(obj.score),
    streak: cleanNonNeg(obj.streak),
    nextLaunchBalls: Math.max(1, Math.min(3, cleanNonNeg(obj.nextLaunchBalls) || 1)),
    bricksBrokenInRun: cleanNonNeg(obj.bricksBrokenInRun),
    peakBallsInRun: cleanNonNeg(obj.peakBallsInRun),
    levelsClearedInRun: cleanNonNeg(obj.levelsClearedInRun),
  };
}

function computeBrickBlitzEarnedCosmetics(
  highestUnlockedSegment: number,
  starsByLevel: Record<number, number>,
  existingPaddles: readonly string[],
  existingTrails: readonly string[]
): { paddles: string[]; trails: string[] } {
  const paddleSet = new Set<string>([DEFAULT_BRICK_BLITZ_PADDLE_ID, ...existingPaddles]);
  const unlockedSegCount = Math.max(1, Math.min(TOTAL_BRICK_BLITZ_SEGMENTS, highestUnlockedSegment));
  for (let i = 0; i < unlockedSegCount; i++) {
    const pid = BRICK_BLITZ_SEGMENT_PADDLES[i];
    if (pid) paddleSet.add(pid);
  }
  if ((starsByLevel[TOTAL_BRICK_BLITZ_LEVELS_COUNT] ?? 0) > 0) {
    paddleSet.add(BRICK_BLITZ_SEGMENT_PADDLES[TOTAL_BRICK_BLITZ_SEGMENTS - 1]);
  }

  let totalStars = 0;
  for (const v of Object.values(starsByLevel)) {
    totalStars += v;
  }
  const trailSet = new Set<string>([DEFAULT_BRICK_BLITZ_TRAIL_ID, ...existingTrails]);
  for (const milestone of BRICK_BLITZ_TRAIL_MILESTONES) {
    if (totalStars >= milestone.stars) {
      trailSet.add(milestone.id);
    }
  }
  return {
    paddles: Array.from(paddleSet),
    trails: Array.from(trailSet),
  };
}

function sanitizeBrickBlitzProgress(raw: unknown): BrickBlitzProgress {
  const def = createDefaultBrickBlitzProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<BrickBlitzProgress>;

  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const highestUnlockedSegment =
    typeof obj.highestUnlockedSegment === 'number' &&
    Number.isFinite(obj.highestUnlockedSegment) &&
    obj.highestUnlockedSegment >= 1
      ? Math.min(TOTAL_BRICK_BLITZ_SEGMENTS, Math.floor(obj.highestUnlockedSegment))
      : 1;

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, val) =>
    Number.isInteger(lvl) &&
    lvl >= 1 &&
    lvl <= TOTAL_BRICK_BLITZ_LEVELS_COUNT &&
    val >= 1 &&
    val <= 3
      ? Math.round(val)
      : null
  );

  const bestScoreBySegment = sanitizeNumberMap(obj.bestScoreBySegment, (seg, val) =>
    Number.isInteger(seg) &&
    seg >= 1 &&
    seg <= TOTAL_BRICK_BLITZ_SEGMENTS &&
    Number.isFinite(val) &&
    val > 0
      ? Math.floor(val)
      : null
  );

  const rawPaddles = sanitizeStringIdList(obj.unlockedPaddleIds, [DEFAULT_BRICK_BLITZ_PADDLE_ID]);
  const rawTrails = sanitizeStringIdList(obj.unlockedTrailIds, [DEFAULT_BRICK_BLITZ_TRAIL_ID]);
  const { paddles, trails } = computeBrickBlitzEarnedCosmetics(
    highestUnlockedSegment,
    starsByLevel,
    rawPaddles,
    rawTrails
  );

  const selectedPaddleId =
    typeof obj.selectedPaddleId === 'string' && paddles.includes(obj.selectedPaddleId)
      ? obj.selectedPaddleId
      : DEFAULT_BRICK_BLITZ_PADDLE_ID;

  const selectedTrailId =
    typeof obj.selectedTrailId === 'string' && trails.includes(obj.selectedTrailId)
      ? obj.selectedTrailId
      : DEFAULT_BRICK_BLITZ_TRAIL_ID;

  let maxSegScore = 0;
  for (const val of Object.values(bestScoreBySegment)) {
    if (val > maxSegScore) maxSegScore = val;
  }

  return {
    highestUnlockedSegment,
    starsByLevel,
    bestScoreBySegment,
    bestCampaignScore: Math.max(maxSegScore, cleanNonNeg(obj.bestCampaignScore)),
    bestIronmanLevel: Math.min(TOTAL_BRICK_BLITZ_LEVELS_COUNT, cleanNonNeg(obj.bestIronmanLevel)),
    bestIronmanScore: cleanNonNeg(obj.bestIronmanScore),
    maxSimultaneousBalls: Math.min(300, cleanNonNeg(obj.maxSimultaneousBalls)),
    totalBricksSmashed: cleanNonNeg(obj.totalBricksSmashed),
    unlockedPaddleIds: paddles,
    selectedPaddleId,
    unlockedTrailIds: trails,
    selectedTrailId,
    checkpoint: sanitizeBrickBlitzCheckpoint(obj.checkpoint),
  };
}

function sanitizeIceBonkSettings(raw: unknown): IceBonkSettings {
  const def = createDefaultIceBonkSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<IceBonkSettings>;
  return {
    kidsAssist: typeof obj.kidsAssist === 'boolean' ? obj.kidsAssist : def.kidsAssist,
    bgmEnabled: typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled,
  };
}

function computeIceBonkUnlocks(
  cupStarsByRound: Record<number, number>,
  totalStars: number,
  existingSkaters: readonly string[],
  existingGoalies: readonly string[]
): { skaters: string[]; goalies: string[] } {
  const skaterSet = new Set<string>([...DEFAULT_ICE_BONK_UNLOCKED_SKATERS, ...existingSkaters]);
  const goalieSet = new Set<string>([...DEFAULT_ICE_BONK_UNLOCKED_GOALIES, ...existingGoalies]);
  for (const s of ICE_BONK_SKATER_UNLOCKS) {
    const clearedRound = s.cupRound > 0 && (cupStarsByRound[s.cupRound] ?? 0) > 0;
    if (clearedRound || totalStars >= s.stars) {
      skaterSet.add(s.id);
    }
  }
  for (const g of ICE_BONK_GOALIE_UNLOCKS) {
    const clearedRound = g.cupRound > 0 && (cupStarsByRound[g.cupRound] ?? 0) > 0;
    if (clearedRound || totalStars >= g.stars) {
      goalieSet.add(g.id);
    }
  }
  return {
    skaters: ICE_BONK_SKATER_IDS.filter((id) => skaterSet.has(id)),
    goalies: ICE_BONK_GOALIE_IDS.filter((id) => goalieSet.has(id)),
  };
}

function sanitizeIceBonkProgress(raw: unknown): IceBonkProgress {
  const def = createDefaultIceBonkProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<IceBonkProgress>;
  const cleanNonNeg = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

  const cupStarsByRound = sanitizeNumberMap(obj.cupStarsByRound, (round, val) => {
    if (round < 1 || round > TOTAL_ICE_BONK_CUP_ROUNDS) return null;
    return Math.max(1, Math.min(3, Math.round(val)));
  });

  const highestCupFromStars = Object.keys(cupStarsByRound).reduce((max, k) => {
    const num = Number(k);
    return Math.max(max, Math.min(TOTAL_ICE_BONK_CUP_ROUNDS, num + 1));
  }, 1);
  const rawCup =
    typeof obj.highestCupRound === 'number' && Number.isFinite(obj.highestCupRound)
      ? Math.max(1, Math.min(TOTAL_ICE_BONK_CUP_ROUNDS, Math.floor(obj.highestCupRound)))
      : 1;
  const highestCupRound = Math.max(rawCup, highestCupFromStars);

  const wonArenaIds = sanitizeStringIdList(obj.wonArenaIds, []).filter((id) =>
    ICE_BONK_ARENA_IDS.includes(id)
  );
  const milestoneIds = sanitizeStringIdList(obj.milestoneIds, []).filter((id) =>
    ICE_BONK_MILESTONE_IDS.includes(id)
  );
  const cupStarSum = Object.values(cupStarsByRound).reduce((sum, n) => sum + n, 0);
  const totalStars = cupStarSum + wonArenaIds.length + milestoneIds.length;

  const rawSkaters = sanitizeStringIdList(obj.unlockedSkaterIds, DEFAULT_ICE_BONK_UNLOCKED_SKATERS).filter(
    (id) => ICE_BONK_SKATER_IDS.includes(id)
  );
  const rawGoalies = sanitizeStringIdList(obj.unlockedGoalieIds, DEFAULT_ICE_BONK_UNLOCKED_GOALIES).filter(
    (id) => ICE_BONK_GOALIE_IDS.includes(id)
  );
  const { skaters, goalies } = computeIceBonkUnlocks(
    cupStarsByRound,
    totalStars,
    rawSkaters,
    rawGoalies
  );

  const selectedSkaterId =
    typeof obj.selectedSkaterId === 'string' && skaters.includes(obj.selectedSkaterId)
      ? obj.selectedSkaterId
      : def.selectedSkaterId;
  const selectedGoalieId =
    typeof obj.selectedGoalieId === 'string' && goalies.includes(obj.selectedGoalieId)
      ? obj.selectedGoalieId
      : def.selectedGoalieId;
  const selectedArenaId =
    typeof obj.selectedArenaId === 'string' && ICE_BONK_ARENA_IDS.includes(obj.selectedArenaId)
      ? obj.selectedArenaId
      : def.selectedArenaId;
  const selectedAmbienceId =
    typeof obj.selectedAmbienceId === 'string' && ICE_BONK_AMBIENCE_IDS.includes(obj.selectedAmbienceId)
      ? obj.selectedAmbienceId
      : def.selectedAmbienceId;

  return {
    highestCupRound,
    cupStarsByRound,
    wonArenaIds,
    milestoneIds,
    unlockedSkaterIds: skaters,
    unlockedGoalieIds: goalies,
    selectedSkaterId,
    selectedGoalieId,
    selectedArenaId,
    selectedAmbienceId,
    totalGoals: cleanNonNeg(obj.totalGoals),
    totalBonks: cleanNonNeg(obj.totalBonks),
    totalWins: cleanNonNeg(obj.totalWins),
  };
}

function sanitizeCosmoGulpSettings(raw: unknown): CosmoGulpSettings {
  const def = createDefaultCosmoGulpSettings();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<CosmoGulpSettings>;
  return {
    kidsAssist: typeof obj.kidsAssist === 'boolean' ? obj.kidsAssist : def.kidsAssist,
    bgmEnabled: typeof obj.bgmEnabled === 'boolean' ? obj.bgmEnabled : def.bgmEnabled,
  };
}

function computeCosmoGulpRelicMasterChapters(
  relicsByLevel: Record<number, number>,
  existing: readonly string[]
): string[] {
  const set = new Set<string>(existing.filter((id) => COSMO_GULP_CHAPTER_IDS.includes(id)));
  COSMO_GULP_CHAPTER_IDS.forEach((chapterId, idx) => {
    const startLvl = idx * 4 + 1;
    let total = 0;
    for (let lvl = startLvl; lvl < startLvl + 4; lvl++) {
      total += Math.min(3, Math.max(0, relicsByLevel[lvl] ?? 0));
    }
    if (total >= 9) {
      set.add(chapterId);
    }
  });
  return COSMO_GULP_CHAPTER_IDS.filter((id) => set.has(id));
}

function sanitizeCosmoGulpProgress(raw: unknown): CosmoGulpProgress {
  const def = createDefaultCosmoGulpProgress();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<CosmoGulpProgress>;

  const cleanNonNeg = (val: unknown): number => {
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  };

  const starsByLevel = sanitizeNumberMap(obj.starsByLevel, (lvl, v) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= TOTAL_COSMO_GULP_LEVELS && Number.isFinite(v)
      ? Math.max(1, Math.min(3, Math.floor(v)))
      : null
  );
  const highScoresByLevel = sanitizeNumberMap(obj.highScoresByLevel, (lvl, v) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= TOTAL_COSMO_GULP_LEVELS && Number.isFinite(v) && v >= 0
      ? Math.floor(v)
      : null
  );
  const relicsByLevel = sanitizeNumberMap(obj.relicsByLevel, (lvl, v) =>
    Number.isInteger(lvl) && lvl >= 1 && lvl <= TOTAL_COSMO_GULP_LEVELS && Number.isFinite(v) && v >= 0
      ? Math.min(3, Math.floor(v))
      : null
  );

  const highestFromStars = Object.keys(starsByLevel).reduce((max, key) => {
    const lvl = Number(key);
    return Math.max(max, Math.min(TOTAL_COSMO_GULP_LEVELS, lvl + 1));
  }, 1);
  const rawHighest = Number(obj.highestUnlockedLevel);
  const highestUnlockedLevel = Math.max(
    highestFromStars,
    Number.isFinite(rawHighest)
      ? Math.max(1, Math.min(TOTAL_COSMO_GULP_LEVELS, Math.floor(rawHighest)))
      : 1
  );

  const wonRivalChapters = Array.isArray(obj.wonRivalChapters)
    ? COSMO_GULP_CHAPTER_IDS.filter((id) => obj.wonRivalChapters!.includes(id))
    : [];
  const rawRelicMasters = Array.isArray(obj.relicMasterChapters)
    ? obj.relicMasterChapters.filter((id): id is string => typeof id === 'string')
    : [];
  const relicMasterChapters = computeCosmoGulpRelicMasterChapters(relicsByLevel, rawRelicMasters);

  const sanitizeCosmeticList = (
    rawList: unknown,
    valid: readonly string[],
    defaults: readonly string[]
  ): string[] => {
    const set = new Set<string>(defaults);
    if (Array.isArray(rawList)) {
      for (const item of rawList) {
        if (typeof item === 'string' && valid.includes(item)) set.add(item);
      }
    }
    return valid.filter((id) => set.has(id));
  };

  const unlockedPilotIds = sanitizeCosmeticList(
    obj.unlockedPilotIds,
    COSMO_GULP_PILOT_IDS,
    DEFAULT_COSMO_GULP_PILOTS
  );
  const unlockedRingIds = sanitizeCosmeticList(
    obj.unlockedRingIds,
    COSMO_GULP_RING_IDS,
    DEFAULT_COSMO_GULP_RINGS
  );
  const unlockedTrailIds = sanitizeCosmeticList(
    obj.unlockedTrailIds,
    COSMO_GULP_TRAIL_IDS,
    DEFAULT_COSMO_GULP_TRAILS
  );
  const unlockedVortexIds = sanitizeCosmeticList(
    obj.unlockedVortexIds,
    COSMO_GULP_VORTEX_IDS,
    DEFAULT_COSMO_GULP_VORTICES
  );
  const unlockedBurstIds = sanitizeCosmeticList(
    obj.unlockedBurstIds,
    COSMO_GULP_BURST_IDS,
    DEFAULT_COSMO_GULP_BURSTS
  );

  const selectedPilotId =
    typeof obj.selectedPilotId === 'string' && unlockedPilotIds.includes(obj.selectedPilotId)
      ? obj.selectedPilotId
      : def.selectedPilotId;
  const selectedRingId =
    typeof obj.selectedRingId === 'string' && unlockedRingIds.includes(obj.selectedRingId)
      ? obj.selectedRingId
      : def.selectedRingId;
  const selectedTrailId =
    typeof obj.selectedTrailId === 'string' && unlockedTrailIds.includes(obj.selectedTrailId)
      ? obj.selectedTrailId
      : def.selectedTrailId;
  const selectedVortexId =
    typeof obj.selectedVortexId === 'string' && unlockedVortexIds.includes(obj.selectedVortexId)
      ? obj.selectedVortexId
      : def.selectedVortexId;
  const selectedBurstId =
    typeof obj.selectedBurstId === 'string' && unlockedBurstIds.includes(obj.selectedBurstId)
      ? obj.selectedBurstId
      : def.selectedBurstId;
  const selectedDifficulty: CosmoGulpDifficulty =
    typeof obj.selectedDifficulty === 'string' &&
    (VALID_COSMO_GULP_DIFFS as readonly string[]).includes(obj.selectedDifficulty)
      ? (obj.selectedDifficulty as CosmoGulpDifficulty)
      : def.selectedDifficulty;

  const coinBank = cleanNonNeg(obj.coinBank);
  const totalCoinsEarned = Math.max(coinBank, cleanNonNeg(obj.totalCoinsEarned));

  return {
    tutorialSeen: Boolean(obj.tutorialSeen ?? false),
    highestUnlockedLevel,
    starsByLevel,
    highScoresByLevel,
    relicsByLevel,
    wonRivalChapters,
    relicMasterChapters,
    coinBank,
    totalCoinsEarned,
    unlockedPilotIds,
    unlockedRingIds,
    unlockedTrailIds,
    unlockedVortexIds,
    unlockedBurstIds,
    selectedPilotId,
    selectedRingId,
    selectedTrailId,
    selectedVortexId,
    selectedBurstId,
    selectedDifficulty,
    totalSwallowed: cleanNonNeg(obj.totalSwallowed),
    bestCombo: Math.max(1, cleanNonNeg(obj.bestCombo)),
  };
}

function sanitizeState(raw: unknown): AppStorageState {
  const def = createDefaultState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<AppStorageState>;
  const validIds: ProfileId[] = ['dino', 'bunny', 'fox'];
  const activeProfileId =
    obj.activeProfileId && validIds.includes(obj.activeProfileId) ? obj.activeProfileId : null;

  const audio: AudioSettings = {
    muted: Boolean(obj.audio?.muted ?? def.audio.muted),
    sfxEnabled: Boolean(obj.audio?.sfxEnabled ?? def.audio.sfxEnabled),
    musicEnabled: Boolean(obj.audio?.musicEnabled ?? def.audio.musicEnabled),
  };

  const profiles: Record<ProfileId, ProfileData> = {
    dino: {
      id: 'dino',
      seenGameIds: sanitizeStringIdList(obj.profiles?.dino?.seenGameIds, BASELINE_SEEN_GAME_IDS),
      dismissedAnnouncementIds: sanitizeStringIdList(obj.profiles?.dino?.dismissedAnnouncementIds, []),
      snake: sanitizeSnakeProgress(obj.profiles?.dino?.snake),
      roll: sanitizeRollProgress(obj.profiles?.dino?.roll),
      starPop: sanitizeStarPopProgress(obj.profiles?.dino?.starPop),
      jellyBlocks: sanitizeJellyBlocksProgress(obj.profiles?.dino?.jellyBlocks),
      turbo: sanitizeTinyTurboProgress(obj.profiles?.dino?.turbo),
      mathPlay: sanitizeMathPlayProgress(obj.profiles?.dino?.mathPlay),
      mazeTales: sanitizeMazeTalesProgress(obj.profiles?.dino?.mazeTales),
      pixelPals: sanitizePixelPalsProgress(obj.profiles?.dino?.pixelPals),
      magicTrace: sanitizeMagicTraceProgress(obj.profiles?.dino?.magicTrace),
      logicLand: sanitizeLogicLandProgress(obj.profiles?.dino?.logicLand),
      petPals: sanitizePetPalsProgress(obj.profiles?.dino?.petPals),
      tankRoyale: sanitizeTankRoyaleProgress(obj.profiles?.dino?.tankRoyale),
      discoveryWorld: sanitizeDiscoveryWorldProgress(obj.profiles?.dino?.discoveryWorld),
      brickBlitz: sanitizeBrickBlitzProgress(obj.profiles?.dino?.brickBlitz),
      iceBonk: sanitizeIceBonkProgress(obj.profiles?.dino?.iceBonk),
      cosmoGulp: sanitizeCosmoGulpProgress(obj.profiles?.dino?.cosmoGulp),
    },
    bunny: {
      id: 'bunny',
      seenGameIds: sanitizeStringIdList(obj.profiles?.bunny?.seenGameIds, BASELINE_SEEN_GAME_IDS),
      dismissedAnnouncementIds: sanitizeStringIdList(obj.profiles?.bunny?.dismissedAnnouncementIds, []),
      snake: sanitizeSnakeProgress(obj.profiles?.bunny?.snake),
      roll: sanitizeRollProgress(obj.profiles?.bunny?.roll),
      starPop: sanitizeStarPopProgress(obj.profiles?.bunny?.starPop),
      jellyBlocks: sanitizeJellyBlocksProgress(obj.profiles?.bunny?.jellyBlocks),
      turbo: sanitizeTinyTurboProgress(obj.profiles?.bunny?.turbo),
      mathPlay: sanitizeMathPlayProgress(obj.profiles?.bunny?.mathPlay),
      mazeTales: sanitizeMazeTalesProgress(obj.profiles?.bunny?.mazeTales),
      pixelPals: sanitizePixelPalsProgress(obj.profiles?.bunny?.pixelPals),
      magicTrace: sanitizeMagicTraceProgress(obj.profiles?.bunny?.magicTrace),
      logicLand: sanitizeLogicLandProgress(obj.profiles?.bunny?.logicLand),
      petPals: sanitizePetPalsProgress(obj.profiles?.bunny?.petPals),
      tankRoyale: sanitizeTankRoyaleProgress(obj.profiles?.bunny?.tankRoyale),
      discoveryWorld: sanitizeDiscoveryWorldProgress(obj.profiles?.bunny?.discoveryWorld),
      brickBlitz: sanitizeBrickBlitzProgress(obj.profiles?.bunny?.brickBlitz),
      iceBonk: sanitizeIceBonkProgress(obj.profiles?.bunny?.iceBonk),
      cosmoGulp: sanitizeCosmoGulpProgress(obj.profiles?.bunny?.cosmoGulp),
    },
    fox: {
      id: 'fox',
      seenGameIds: sanitizeStringIdList(obj.profiles?.fox?.seenGameIds, BASELINE_SEEN_GAME_IDS),
      dismissedAnnouncementIds: sanitizeStringIdList(obj.profiles?.fox?.dismissedAnnouncementIds, []),
      snake: sanitizeSnakeProgress(obj.profiles?.fox?.snake),
      roll: sanitizeRollProgress(obj.profiles?.fox?.roll),
      starPop: sanitizeStarPopProgress(obj.profiles?.fox?.starPop),
      jellyBlocks: sanitizeJellyBlocksProgress(obj.profiles?.fox?.jellyBlocks),
      turbo: sanitizeTinyTurboProgress(obj.profiles?.fox?.turbo),
      mathPlay: sanitizeMathPlayProgress(obj.profiles?.fox?.mathPlay),
      mazeTales: sanitizeMazeTalesProgress(obj.profiles?.fox?.mazeTales),
      pixelPals: sanitizePixelPalsProgress(obj.profiles?.fox?.pixelPals),
      magicTrace: sanitizeMagicTraceProgress(obj.profiles?.fox?.magicTrace),
      logicLand: sanitizeLogicLandProgress(obj.profiles?.fox?.logicLand),
      petPals: sanitizePetPalsProgress(obj.profiles?.fox?.petPals),
      tankRoyale: sanitizeTankRoyaleProgress(obj.profiles?.fox?.tankRoyale),
      discoveryWorld: sanitizeDiscoveryWorldProgress(obj.profiles?.fox?.discoveryWorld),
      brickBlitz: sanitizeBrickBlitzProgress(obj.profiles?.fox?.brickBlitz),
      iceBonk: sanitizeIceBonkProgress(obj.profiles?.fox?.iceBonk),
      cosmoGulp: sanitizeCosmoGulpProgress(obj.profiles?.fox?.cosmoGulp),
    },
  };

  const validTurboDiffs: readonly TinyTurboDifficulty[] = ['toddler', 'arcade', 'pro'];
  const tinyTurboDifficulty: TinyTurboDifficulty =
    typeof obj.tinyTurboDifficulty === 'string' &&
    (validTurboDiffs as readonly string[]).includes(obj.tinyTurboDifficulty)
      ? (obj.tinyTurboDifficulty as TinyTurboDifficulty)
      : 'arcade';

  return {
    version: CURRENT_VERSION,
    activeProfileId,
    audio,
    starPopToddlerMode: Boolean(obj.starPopToddlerMode ?? false),
    tinyTurboDifficulty,
    tinyTurboToddlerAssist: tinyTurboDifficulty === 'toddler',
    mathPlaySettings: sanitizeMathPlaySettings(obj.mathPlaySettings),
    mazeTalesToddlerAssist:
      typeof obj.mazeTalesToddlerAssist === 'boolean' ? obj.mazeTalesToddlerAssist : true,
    mazeTalesCompactMazes: Boolean(obj.mazeTalesCompactMazes ?? false),
    mazeTalesStoryMusic:
      typeof obj.mazeTalesStoryMusic === 'boolean' ? obj.mazeTalesStoryMusic : true,
    mazeTalesPeacefulMode: Boolean(obj.mazeTalesPeacefulMode ?? false),
    pixelPalsHintTint:
      typeof obj.pixelPalsHintTint === 'boolean' ? obj.pixelPalsHintTint : true,
    pixelPalsWorldMusic:
      typeof obj.pixelPalsWorldMusic === 'boolean' ? obj.pixelPalsWorldMusic : true,
    pixelPalsAutoHint:
      typeof obj.pixelPalsAutoHint === 'boolean' ? obj.pixelPalsAutoHint : true,
    magicTraceTrackWidth:
      obj.magicTraceTrackWidth === 'standard' ? 'standard' : 'toddler',
    logicLandSettings: sanitizeLogicLandSettings(obj.logicLandSettings),
    petPalsSettings: sanitizePetPalsSettings(obj.petPalsSettings),
    tankRoyaleSettings: sanitizeTankRoyaleSettings(obj.tankRoyaleSettings),
    discoveryWorldSettings: sanitizeDiscoveryWorldSettings(obj.discoveryWorldSettings),
    brickBlitzSettings: sanitizeBrickBlitzSettings(obj.brickBlitzSettings),
    iceBonkSettings: sanitizeIceBonkSettings(obj.iceBonkSettings),
    cosmoGulpSettings: sanitizeCosmoGulpSettings(obj.cosmoGulpSettings),
    profiles,
  };
}

function sumNumberMap(map: Record<number, number>): number {
  let total = 0;
  for (const val of Object.values(map)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      total += val;
    }
  }
  return total;
}

function sumNumberRecord(map: Record<string, number>): number {
  let total = 0;
  for (const val of Object.values(map)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      total += val;
    }
  }
  return total;
}

function sumUnlockedAboveOne(map: Record<string | number, number>): number {
  let total = 0;
  for (const val of Object.values(map)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 1) {
      total += Math.floor(val) - 1;
    }
  }
  return total;
}

function sumAnsweredStats(map: Record<string, { answered: number }>): number {
  let total = 0;
  for (const entry of Object.values(map)) {
    if (entry && typeof entry.answered === 'number' && Number.isFinite(entry.answered) && entry.answered > 0) {
      total += Math.floor(entry.answered);
    }
  }
  return total;
}

function countObjectKeys(obj: object): number {
  return Object.keys(obj).length;
}

function computeScoreMapWeight(map: Record<number, number>): number {
  const count = countObjectKeys(map);
  if (count === 0) return 0;
  return count * 5 + Math.min(500, Math.floor(sumNumberMap(map) / 100));
}

function computeProfileProgressScore(profile: ProfileData, includeMedia: boolean): number {
  let score = 0;

  // Snake Journey
  score += Math.max(0, profile.snake.highestUnlockedLevel - 1) * 100;
  score += sumNumberMap(profile.snake.starsByLevel) * 50;
  score += computeScoreMapWeight(profile.snake.highScoresByLevel);

  // Bouncy Roll
  score += Math.max(0, profile.roll.highestUnlockedLevel - 1) * 100;
  score += sumNumberMap(profile.roll.starsByLevel) * 50;
  score += computeScoreMapWeight(profile.roll.highScoresByLevel);
  score += Math.max(profile.roll.coinBank, profile.roll.totalCoinsEarned);
  score += Math.max(0, profile.roll.unlockedSkinIds.length - DEFAULT_ROLL_UNLOCKED_SKINS.length) * 20;

  // Star Pop
  score += Math.max(0, profile.starPop.highestUnlockedLevel - 1) * 100;
  score += sumNumberMap(profile.starPop.starsByLevel) * 50;
  score += computeScoreMapWeight(profile.starPop.highScoresByLevel);

  // Jelly Blocks
  score += (profile.jellyBlocks.starsFalling + profile.jellyBlocks.starsPlacement) * 50;
  score += profile.jellyBlocks.bestScoreFalling > 0 ? 10 : 0;
  score += profile.jellyBlocks.bestScorePlacement > 0 ? 10 : 0;
  score += Math.min(
    1000,
    Math.floor((profile.jellyBlocks.bestScoreFalling + profile.jellyBlocks.bestScorePlacement) / 10)
  );

  // Tiny Turbo
  score += Math.max(0, profile.turbo.highestUnlockedLevel - 1) * 100;
  score += sumNumberMap(profile.turbo.starsByLevel) * 50;
  score += computeScoreMapWeight(profile.turbo.highScoresByLevel);
  score += Math.max(profile.turbo.coinBank, profile.turbo.totalCoinsEarned);
  score += Math.max(0, profile.turbo.unlockedCarIds.length - DEFAULT_TURBO_UNLOCKED_CARS.length) * 20;

  // Math Play
  score += sumUnlockedAboveOne(profile.mathPlay.unlockedStageByWorld) * 100;
  score += sumNumberMap(profile.mathPlay.starsByStage) * 50;
  score += profile.mathPlay.totalEggsHatched * 15;
  score += Math.max(0, profile.mathPlay.unlockedStickerIds.length - DEFAULT_MATH_STARTER_STICKERS.length) * 20;
  score += profile.mathPlay.stickerPlacements.length * 5;
  score += sumAnsweredStats(profile.mathPlay.statsBySkill);

  // Maze Tales
  score += sumUnlockedAboveOne(profile.mazeTales.unlockedEpisodeByChapter) * 100;
  score += sumNumberMap(profile.mazeTales.starsByLevel) * 50;
  score += profile.mazeTales.unlockedHatIds.length * 20;

  // Pixel Pals
  score += Math.max(0, profile.pixelPals.highestUnlockedLevel - 1) * 100;
  score += sumNumberMap(profile.pixelPals.starsByLevel) * 50;
  score += computeScoreMapWeight(profile.pixelPals.bestScoreByLevel);
  score += Math.max(0, profile.pixelPals.unlockedEffectIds.length - 1) * 20;
  if (includeMedia) {
    score += countObjectKeys(profile.pixelPals.snapshotsByLevel) * 5;
  }

  // Magic Trace
  score += profile.magicTrace.completedSheetIds.length * 25;
  score += profile.magicTrace.totalCompletions * 15;
  score += Math.max(0, profile.magicTrace.unlockedBrushIds.length - 1) * 20;
  score += Math.max(0, profile.magicTrace.unlockedGuideIds.length - 1) * 20;

  // Logic Land
  score += sumUnlockedAboveOne(profile.logicLand.unlockedStageByWorld) * 100;
  score += sumNumberMap(profile.logicLand.starsByStage) * 50;
  score += profile.logicLand.totalStagesCompleted * 15;
  score += profile.logicLand.mixCompletedCount * 15;
  score += profile.logicLand.bestFirstTryStreak * 2;
  score += Math.max(0, profile.logicLand.unlockedToyIds.length - DEFAULT_LOGIC_STARTER_TOYS.length) * 20;
  score += profile.logicLand.unlockedAchievementIds.length * 20;
  score += Math.max(0, profile.logicLand.islandPlacements.length - 1) * 5;
  score += sumAnsweredStats(profile.logicLand.statsByWorld);

  // Pet Pals
  score += profile.petPals.totalStarsEarned * 50;
  score += profile.petPals.totalCareCycles * 15;
  score += Math.max(0, profile.petPals.unlockedPetIds.length - DEFAULT_PET_UNLOCKED_IDS.length) * 20;
  score += Math.max(0, profile.petPals.unlockedAccessoryIds.length - DEFAULT_PET_STARTER_ACCESSORIES.length) * 20;
  if (includeMedia) {
    score += profile.petPals.photos.length * 10;
  }

  // Tank Royale
  score += Math.max(0, profile.tankRoyale.highestUnlockedStage - 1) * 100;
  score += sumNumberMap(profile.tankRoyale.starsByStage) * 50;
  score += Math.max(profile.tankRoyale.pointBank, profile.tankRoyale.totalPointsEarned);
  score += Math.max(0, profile.tankRoyale.unlockedTankIds.length - 1) * 20;
  score += Math.max(0, sumNumberRecord(profile.tankRoyale.globalUpgrades) - TANK_ROYALE_UPGRADE_KEYS.length) * 25;
  score += Math.max(0, sumNumberRecord(profile.tankRoyale.specialLevelByTank) - TANK_ROYALE_IDS.length) * 25;
  score += profile.tankRoyale.bestExpeditionWave * 10;
  score += profile.tankRoyale.totalKOs * 2;
  score += profile.tankRoyale.cameraTutorialSeen ? 5 : 0;

  // Discovery World
  score += profile.discoveryWorld.earnedStarIds.length * 50;
  score += profile.discoveryWorld.unlockedCosmeticIds.length * 20;
  score += profile.discoveryWorld.completedProjects.length * 20;

  // Brick Blitz
  score += Math.max(0, profile.brickBlitz.highestUnlockedSegment - 1) * 100;
  score += sumNumberMap(profile.brickBlitz.starsByLevel) * 50;
  score += profile.brickBlitz.bestCampaignScore > 0 ? 10 : 0;
  score += profile.brickBlitz.bestIronmanLevel * 10;
  score += profile.brickBlitz.bestIronmanScore > 0 ? 10 : 0;
  score += Math.min(100, Math.floor(profile.brickBlitz.totalBricksSmashed / 10));
  score += Math.max(0, profile.brickBlitz.unlockedPaddleIds.length - 1) * 20;
  score += Math.max(0, profile.brickBlitz.unlockedTrailIds.length - 1) * 20;
  score += profile.brickBlitz.checkpoint ? 5 : 0;

  // Ice Bonk
  score += Math.max(0, profile.iceBonk.highestCupRound - 1) * 100;
  score += getIceBonkTotalStars(profile.iceBonk) * 50;
  score += Math.max(0, profile.iceBonk.unlockedSkaterIds.length - DEFAULT_ICE_BONK_UNLOCKED_SKATERS.length) * 20;
  score += Math.max(0, profile.iceBonk.unlockedGoalieIds.length - DEFAULT_ICE_BONK_UNLOCKED_GOALIES.length) * 20;
  score += profile.iceBonk.totalGoals * 2 + profile.iceBonk.totalBonks + profile.iceBonk.totalWins * 10;

  // Cosmo Gulp
  score += Math.max(0, profile.cosmoGulp.highestUnlockedLevel - 1) * 100;
  score += getCosmoGulpTotalStars(profile.cosmoGulp) * 50;
  score += Math.max(0, profile.cosmoGulp.unlockedPilotIds.length - DEFAULT_COSMO_GULP_PILOTS.length) * 20;
  score += Math.max(0, profile.cosmoGulp.unlockedRingIds.length - DEFAULT_COSMO_GULP_RINGS.length) * 20;
  score += Math.max(0, profile.cosmoGulp.unlockedTrailIds.length - DEFAULT_COSMO_GULP_TRAILS.length) * 20;
  score += Math.max(0, profile.cosmoGulp.unlockedVortexIds.length - DEFAULT_COSMO_GULP_VORTICES.length) * 20;
  score += Math.max(0, profile.cosmoGulp.unlockedBurstIds.length - DEFAULT_COSMO_GULP_BURSTS.length) * 20;
  score += profile.cosmoGulp.totalCoinsEarned + Math.floor(profile.cosmoGulp.totalSwallowed / 10);
  score += profile.cosmoGulp.tutorialSeen ? 5 : 0;

  return score;
}

const PROFILE_IDS: readonly ProfileId[] = ['dino', 'bunny', 'fox'];

/** Deterministic progress weight across all 3 sibling profiles. Fresh default state returns 0. */
export function computeStateProgressScore(state: AppStorageState): number {
  let total = 0;
  for (const pid of PROFILE_IDS) {
    total += computeProfileProgressScore(state.profiles[pid], true);
  }
  return total;
}

function computeStateProgressScoreCore(state: AppStorageState): number {
  let total = 0;
  for (const pid of PROFILE_IDS) {
    total += computeProfileProgressScore(state.profiles[pid], false);
  }
  return total;
}

function hasMissingPetPhotos(current: AppStorageState, backup: AppStorageState): boolean {
  return PROFILE_IDS.some(
    (pid) =>
      current.profiles[pid].petPals.photos.length === 0 &&
      backup.profiles[pid].petPals.photos.length > 0
  );
}

function stripPetPhotos(state: AppStorageState): AppStorageState {
  const profiles: Record<ProfileId, ProfileData> = {
    dino: {
      ...state.profiles.dino,
      petPals: { ...state.profiles.dino.petPals, photos: [] },
    },
    bunny: {
      ...state.profiles.bunny,
      petPals: { ...state.profiles.bunny.petPals, photos: [] },
    },
    fox: {
      ...state.profiles.fox,
      petPals: { ...state.profiles.fox.petPals, photos: [] },
    },
  };
  return { ...state, profiles };
}

function stripPixelSnapshots(state: AppStorageState): AppStorageState {
  const profiles: Record<ProfileId, ProfileData> = {
    dino: {
      ...state.profiles.dino,
      pixelPals: { ...state.profiles.dino.pixelPals, snapshotsByLevel: {} },
    },
    bunny: {
      ...state.profiles.bunny,
      pixelPals: { ...state.profiles.bunny.pixelPals, snapshotsByLevel: {} },
    },
    fox: {
      ...state.profiles.fox,
      pixelPals: { ...state.profiles.fox.pixelPals, snapshotsByLevel: {} },
    },
  };
  return { ...state, profiles };
}

function writeLocalStorageResilient(
  storage: StorageLike,
  state: AppStorageState,
  fullJson: string
): void {
  try {
    storage.setItem(STORAGE_KEY, fullJson);
    return;
  } catch {
    // QuotaExceededError or size limit: strip heavy Pet Pals Polaroid photos first.
  }

  const withoutPhotos = stripPetPhotos(state);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(withoutPhotos));
    return;
  } catch {
    // Still over quota: also drop in-progress Pixel Pals canvas snapshots.
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(stripPixelSnapshots(withoutPhotos)));
  } catch {
    // Ignore unrecoverable private-browsing / hard quota errors; IDB & Cookie backups still run.
  }
}

export type StoreListener = (state: AppStorageState) => void;

export class AppStore {
  private state: AppStorageState;
  private storage: StorageLike | null;
  private backup: StorageBackupAdapter | null;
  private listeners = new Set<StoreListener>();
  private hadLoadEmptyOrCorrupt = false;
  private hydrated = true;
  private explicitReset = false;
  private inFlightHydration: Promise<boolean> | null = null;

  constructor(storage?: StorageLike | null, backup?: StorageBackupAdapter | null) {
    this.storage = storage !== undefined ? storage : getBrowserStorage();
    if (backup !== undefined) {
      this.backup = backup;
    } else if (storage === undefined) {
      this.backup = getDefaultBrowserBackup();
    } else {
      this.backup = null;
    }
    this.state = this.load();
    if (this.backup) {
      this.hydrated = false;
      this.backup.requestPersistentStorage?.();
      void this.hydrateFromBackups();
    } else {
      this.hydrated = true;
    }
  }

  private load(): AppStorageState {
    this.hadLoadEmptyOrCorrupt = false;
    if (this.storage) {
      try {
        const raw = this.storage.getItem(STORAGE_KEY);
        if (raw) {
          return sanitizeState(JSON.parse(raw));
        }
        this.hadLoadEmptyOrCorrupt = true;
      } catch {
        this.hadLoadEmptyOrCorrupt = true;
      }
    } else {
      this.hadLoadEmptyOrCorrupt = true;
    }

    if (this.backup) {
      try {
        const cookieRaw = this.backup.readCookieState();
        if (cookieRaw) {
          const decoded = decodeCoreCookie(cookieRaw);
          if (decoded) {
            const restored = sanitizeState(decoded);
            if (computeStateProgressScore(restored) > 0 || restored.activeProfileId !== null) {
              return restored;
            }
          }
        }
      } catch {
        // Ignore malformed cookie fallback.
      }
    }

    return createDefaultState();
  }

  private notifyListeners(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private writeCookieSafely(state: AppStorageState): void {
    if (!this.backup) return;
    try {
      this.backup.writeCookieState(encodeCoreCookie(state));
    } catch {
      // Ignore cookie write failures gracefully.
    }
  }

  private writeToLocalAndCookie(state: AppStorageState, fullJson?: string): void {
    if (this.storage) {
      const json = fullJson ?? JSON.stringify(state);
      writeLocalStorageResilient(this.storage, state, json);
    }
    this.writeCookieSafely(state);
  }

  private syncAllLayers(state: AppStorageState, syncLocalStorage = true): void {
    const fullJson = JSON.stringify(state);
    if (this.backup) {
      void this.backup.writeIdbState(fullJson).catch(() => {});
    }
    if (syncLocalStorage && this.storage) {
      writeLocalStorageResilient(this.storage, state, fullJson);
    }
    this.writeCookieSafely(state);
  }

  hydrateFromBackups(): Promise<boolean> {
    if (this.inFlightHydration) return this.inFlightHydration;
    this.inFlightHydration = this.runHydration();
    return this.inFlightHydration;
  }

  private async runHydration(): Promise<boolean> {
    try {
      if (!this.backup || this.explicitReset) {
        this.hydrated = true;
        return false;
      }

      const rawIdb = await this.backup.readIdbState();
      if (this.explicitReset) {
        this.hydrated = true;
        return false;
      }

      let idbState: AppStorageState | null = null;
      if (rawIdb) {
        try {
          const parsed = JSON.parse(rawIdb);
          if (parsed && typeof parsed === 'object') {
            idbState = sanitizeState(parsed);
          }
        } catch {
          idbState = null;
        }
      }

      const currentScore = computeStateProgressScore(this.state);
      if (idbState) {
        const idbScore = computeStateProgressScore(idbState);
        const coreCurrent = computeStateProgressScoreCore(this.state);
        const coreIdb = computeStateProgressScoreCore(idbState);
        const missingPhotos = hasMissingPetPhotos(this.state, idbState);
        const shouldRecover =
          (this.hadLoadEmptyOrCorrupt && idbScore > currentScore) ||
          (missingPhotos && coreIdb === coreCurrent) ||
          (idbScore > currentScore && currentScore === 0);

        if (shouldRecover) {
          const preservedActive = this.state.activeProfileId ?? idbState.activeProfileId;
          const recovered: AppStorageState = {
            ...idbState,
            activeProfileId: preservedActive,
          };
          this.state = recovered;
          this.hadLoadEmptyOrCorrupt = false;
          this.hydrated = true;
          this.writeToLocalAndCookie(recovered);
          if (preservedActive !== idbState.activeProfileId) {
            void this.backup.writeIdbState(JSON.stringify(recovered)).catch(() => {});
          }
          this.notifyListeners();
          return true;
        }
      }

      this.hydrated = true;
      if (
        currentScore > 0 ||
        this.state.activeProfileId !== null ||
        (this.hadLoadEmptyOrCorrupt && !rawIdb)
      ) {
        const shouldSyncLocal = this.hadLoadEmptyOrCorrupt;
        this.hadLoadEmptyOrCorrupt = false;
        this.syncAllLayers(this.state, shouldSyncLocal);
      } else {
        this.hadLoadEmptyOrCorrupt = false;
      }
      return false;
    } catch {
      this.hydrated = true;
      return false;
    } finally {
      this.inFlightHydration = null;
    }
  }

  private persist(): void {
    // Anti-overwrite guard: don't clobber backup layers with an empty pre-hydration shell.
    if (
      this.backup &&
      !this.hydrated &&
      !this.explicitReset &&
      computeStateProgressScore(this.state) === 0
    ) {
      this.notifyListeners();
      return;
    }

    const fullJson = JSON.stringify(this.state);
    if (this.backup) {
      void this.backup.writeIdbState(fullJson).catch(() => {});
    }
    if (this.storage) {
      writeLocalStorageResilient(this.storage, this.state, fullJson);
    }
    this.writeCookieSafely(this.state);
    this.notifyListeners();
  }

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState(): AppStorageState {
    return this.state;
  }

  getProfile(id: ProfileId): ProfileData {
    return this.state.profiles[id];
  }

  setActiveProfile(id: ProfileId | null): void {
    this.state = { ...this.state, activeProfileId: id };
    this.persist();
  }

  updateAudio(patch: Partial<AudioSettings>): void {
    this.state = {
      ...this.state,
      audio: { ...this.state.audio, ...patch },
    };
    this.persist();
  }

  toggleMute(): boolean {
    const nextMuted = !this.state.audio.muted;
    this.updateAudio({ muted: nextMuted });
    return nextMuted;
  }

  setStarPopToddlerMode(enabled: boolean): void {
    this.state = { ...this.state, starPopToddlerMode: Boolean(enabled) };
    this.persist();
  }

  recordSnakeRun(
    profileId: ProfileId,
    stageId: number,
    score: number,
    starsEarned: number,
    totalStages: number
  ): { isNewHighScore: boolean; unlockedNextStage: boolean } {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanStars = Math.max(0, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].snake;

    const prevBest = prev.highScoresByLevel[stageId] ?? 0;
    const isNewHighScore = cleanScore > prevBest && cleanScore > 0;
    const nextBest = Math.max(prevBest, cleanScore);

    const prevStars = prev.starsByLevel[stageId] ?? 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const canUnlockNext = cleanStars >= 1 && stageId < totalStages;
    const nextUnlocked = canUnlockNext
      ? Math.min(totalStages, Math.max(prev.highestUnlockedLevel, stageId + 1))
      : prev.highestUnlockedLevel;
    const unlockedNextStage = nextUnlocked > prev.highestUnlockedLevel;

    const nextStarsByLevel = { ...prev.starsByLevel };
    if (nextStars >= 1) {
      nextStarsByLevel[stageId] = nextStars;
    }

    const nextHighScores = { ...prev.highScoresByLevel };
    if (nextBest > 0) {
      nextHighScores[stageId] = nextBest;
    }

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          snake: {
            ...prev,
            highestUnlockedLevel: nextUnlocked,
            starsByLevel: nextStarsByLevel,
            highScoresByLevel: nextHighScores,
          },
        },
      },
    };
    this.persist();

    return { isNewHighScore, unlockedNextStage };
  }

  setSnakeCosmetics(profileId: ProfileId, skinId: string, hatId: string): void {
    const prev = this.state.profiles[profileId].snake;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          snake: {
            ...prev,
            selectedSkinId: skinId,
            selectedHatId: hatId,
          },
        },
      },
    };
    this.persist();
  }

  unlockSnakeLevelsUpTo(profileId: ProfileId, stageId: number, totalStages: number): void {
    const target = Math.max(1, Math.min(totalStages, Math.floor(stageId)));
    const prev = this.state.profiles[profileId].snake;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          snake: {
            ...prev,
            highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, target),
          },
        },
      },
    };
    this.persist();
  }

  recordRollRun(
    profileId: ProfileId,
    stageId: number,
    coinsCollected: number,
    starsEarned: number,
    totalStages: number
  ): { isNewHighScore: boolean; unlockedNextStage: boolean; capsuleReady: boolean } {
    const cleanCoins = Math.max(0, Math.floor(coinsCollected));
    const cleanStars = Math.max(0, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].roll;

    const prevBest = prev.highScoresByLevel[stageId] ?? 0;
    const isNewHighScore = cleanCoins > prevBest && cleanCoins > 0;
    const nextBest = Math.max(prevBest, cleanCoins);

    const prevStars = prev.starsByLevel[stageId] ?? 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const canUnlockNext = cleanStars >= 1 && stageId < totalStages;
    const nextUnlocked = canUnlockNext
      ? Math.min(totalStages, Math.max(prev.highestUnlockedLevel, stageId + 1))
      : prev.highestUnlockedLevel;
    const unlockedNextStage = nextUnlocked > prev.highestUnlockedLevel;

    const nextStarsByLevel = { ...prev.starsByLevel };
    if (nextStars >= 1) {
      nextStarsByLevel[stageId] = nextStars;
    }

    const nextHighScores = { ...prev.highScoresByLevel };
    if (nextBest > 0) {
      nextHighScores[stageId] = nextBest;
    }

    const nextCoinBank = prev.coinBank + cleanCoins;
    const nextTotalCoins = prev.totalCoinsEarned + cleanCoins;

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          roll: {
            ...prev,
            highestUnlockedLevel: nextUnlocked,
            starsByLevel: nextStarsByLevel,
            highScoresByLevel: nextHighScores,
            coinBank: nextCoinBank,
            totalCoinsEarned: nextTotalCoins,
          },
        },
      },
    };
    this.persist();

    return {
      isNewHighScore,
      unlockedNextStage,
      capsuleReady: nextCoinBank >= ROLL_CAPSULE_COST,
    };
  }

  openRollCapsule(
    profileId: ProfileId,
    allSkinIds: readonly string[],
    randomFn: () => number = Math.random
  ): { unlockedSkinId: string | null; allUnlocked: boolean; remainingBank: number } | null {
    const prev = this.state.profiles[profileId].roll;
    if (prev.coinBank < ROLL_CAPSULE_COST) {
      return null;
    }

    const locked = allSkinIds.filter((id) => !prev.unlockedSkinIds.includes(id));
    const remainingBank = prev.coinBank - ROLL_CAPSULE_COST;

    if (locked.length === 0) {
      this.state = {
        ...this.state,
        profiles: {
          ...this.state.profiles,
          [profileId]: {
            ...this.state.profiles[profileId],
            roll: {
              ...prev,
              coinBank: remainingBank,
            },
          },
        },
      };
      this.persist();
      return { unlockedSkinId: null, allUnlocked: true, remainingBank };
    }

    const pickIdx = Math.max(0, Math.min(locked.length - 1, Math.floor(randomFn() * locked.length)));
    const unlockedSkinId = locked[pickIdx];
    const nextUnlockedSkins = [...prev.unlockedSkinIds, unlockedSkinId];

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          roll: {
            ...prev,
            coinBank: remainingBank,
            unlockedSkinIds: nextUnlockedSkins,
            selectedSkinId: unlockedSkinId,
          },
        },
      },
    };
    this.persist();

    return {
      unlockedSkinId,
      allUnlocked: nextUnlockedSkins.length >= allSkinIds.length,
      remainingBank,
    };
  }

  setRollSkin(profileId: ProfileId, skinId: string): void {
    const prev = this.state.profiles[profileId].roll;
    if (!prev.unlockedSkinIds.includes(skinId)) return;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          roll: {
            ...prev,
            selectedSkinId: skinId,
          },
        },
      },
    };
    this.persist();
  }

  unlockRollLevelsUpTo(profileId: ProfileId, stageId: number, totalStages: number): void {
    const target = Math.max(1, Math.min(totalStages, Math.floor(stageId)));
    const prev = this.state.profiles[profileId].roll;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          roll: {
            ...prev,
            highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, target),
          },
        },
      },
    };
    this.persist();
  }

  unlockAllRollSkins(profileId: ProfileId, allSkinIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].roll;
    const merged = Array.from(new Set([...prev.unlockedSkinIds, ...allSkinIds]));
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          roll: {
            ...prev,
            unlockedSkinIds: merged,
          },
        },
      },
    };
    this.persist();
  }

  recordStarPopRun(
    profileId: ProfileId,
    stageId: number,
    score: number,
    starsEarned: number,
    totalStages: number
  ): { isNewHighScore: boolean; unlockedNextStage: boolean } {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanStars = Math.max(0, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].starPop;

    const prevBest = prev.highScoresByLevel[stageId] ?? 0;
    const isNewHighScore = cleanScore > prevBest && cleanScore > 0;
    const nextBest = Math.max(prevBest, cleanScore);

    const prevStars = prev.starsByLevel[stageId] ?? 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const canUnlockNext = cleanStars >= 1 && stageId < totalStages;
    const nextUnlocked = canUnlockNext
      ? Math.min(totalStages, Math.max(prev.highestUnlockedLevel, stageId + 1))
      : prev.highestUnlockedLevel;
    const unlockedNextStage = nextUnlocked > prev.highestUnlockedLevel;

    const nextStarsByLevel = { ...prev.starsByLevel };
    if (nextStars >= 1) {
      nextStarsByLevel[stageId] = nextStars;
    }

    const nextHighScores = { ...prev.highScoresByLevel };
    if (nextBest > 0) {
      nextHighScores[stageId] = nextBest;
    }

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          starPop: {
            ...prev,
            highestUnlockedLevel: nextUnlocked,
            starsByLevel: nextStarsByLevel,
            highScoresByLevel: nextHighScores,
          },
        },
      },
    };
    this.persist();

    return { isNewHighScore, unlockedNextStage };
  }

  setStarPopCosmetics(profileId: ProfileId, shipId: string, shotId: string): void {
    const prev = this.state.profiles[profileId].starPop;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          starPop: {
            ...prev,
            selectedShipId: shipId,
            selectedShotId: shotId,
          },
        },
      },
    };
    this.persist();
  }

  unlockStarPopLevelsUpTo(profileId: ProfileId, stageId: number, totalStages: number): void {
    const target = Math.max(1, Math.min(totalStages, Math.floor(stageId)));
    const prev = this.state.profiles[profileId].starPop;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          starPop: {
            ...prev,
            highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, target),
          },
        },
      },
    };
    this.persist();
  }

  recordJellyBlocksRun(
    profileId: ProfileId,
    mode: JellyBlocksMode,
    score: number,
    starsEarned: number
  ): { isNewHighScore: boolean } {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanStars = Math.max(0, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].jellyBlocks;

    const prevBest = mode === 'falling' ? prev.bestScoreFalling : prev.bestScorePlacement;
    const isNewHighScore = cleanScore > prevBest && cleanScore > 0;
    const nextBest = Math.max(prevBest, cleanScore);

    const prevStars = mode === 'falling' ? prev.starsFalling : prev.starsPlacement;
    const nextStars = Math.max(prevStars, cleanStars);

    const nextJellyBlocks: JellyBlocksProgress =
      mode === 'falling'
        ? {
            ...prev,
            bestScoreFalling: nextBest,
            starsFalling: nextStars,
          }
        : {
            ...prev,
            bestScorePlacement: nextBest,
            starsPlacement: nextStars,
          };

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          jellyBlocks: nextJellyBlocks,
        },
      },
    };
    this.persist();

    return { isNewHighScore };
  }

  setTinyTurboDifficulty(difficulty: TinyTurboDifficulty): void {
    const clean: TinyTurboDifficulty =
      difficulty === 'toddler' || difficulty === 'pro' ? difficulty : 'arcade';
    this.state = {
      ...this.state,
      tinyTurboDifficulty: clean,
      tinyTurboToddlerAssist: clean === 'toddler',
    };
    this.persist();
  }

  setTinyTurboToddlerAssist(enabled: boolean): void {
    this.setTinyTurboDifficulty(enabled ? 'toddler' : 'arcade');
  }

  private updateTurbo(profileId: ProfileId, next: TinyTurboProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          turbo: next,
        },
      },
    };
    this.persist();
  }

  recordTurboRun(
    profileId: ProfileId,
    stageId: number,
    coinsCollected: number,
    starsEarned: number,
    totalStages: number
  ): { isNewHighScore: boolean; unlockedNextStage: boolean } {
    const cleanCoins = Math.max(0, Math.floor(coinsCollected));
    const cleanStars = Math.max(0, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].turbo;

    const prevBest = prev.highScoresByLevel[stageId] ?? 0;
    const isNewHighScore = cleanCoins > prevBest && cleanCoins > 0;
    const nextBest = Math.max(prevBest, cleanCoins);

    const prevStars = prev.starsByLevel[stageId] ?? 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const canUnlockNext = cleanStars >= 1 && stageId < totalStages;
    const nextUnlocked = canUnlockNext
      ? Math.min(totalStages, Math.max(prev.highestUnlockedLevel, stageId + 1))
      : prev.highestUnlockedLevel;
    const unlockedNextStage = nextUnlocked > prev.highestUnlockedLevel;

    const nextStarsByLevel = { ...prev.starsByLevel };
    if (nextStars >= 1) {
      nextStarsByLevel[stageId] = nextStars;
    }

    const nextHighScores = { ...prev.highScoresByLevel };
    if (nextBest > 0) {
      nextHighScores[stageId] = nextBest;
    }

    this.updateTurbo(profileId, {
      ...prev,
      highestUnlockedLevel: nextUnlocked,
      starsByLevel: nextStarsByLevel,
      highScoresByLevel: nextHighScores,
      coinBank: prev.coinBank + cleanCoins,
      totalCoinsEarned: prev.totalCoinsEarned + cleanCoins,
    });

    return { isNewHighScore, unlockedNextStage };
  }

  /** Direct 1-tap coin unlock. Deducts coinBank and auto-equips. Returns false if owned or unaffordable. */
  unlockTurboCar(profileId: ProfileId, carId: string, price: number): boolean {
    const prev = this.state.profiles[profileId].turbo;
    const cleanPrice = Math.max(0, Math.floor(price));
    if (!carId || prev.unlockedCarIds.includes(carId)) return false;
    if (prev.coinBank < cleanPrice) return false;

    this.updateTurbo(profileId, {
      ...prev,
      coinBank: prev.coinBank - cleanPrice,
      unlockedCarIds: [...prev.unlockedCarIds, carId],
      selectedCarId: carId,
    });
    return true;
  }

  /** Updates equipped cosmetics. A car id is ignored unless that car is unlocked. */
  setTurboCosmetics(
    profileId: ProfileId,
    cosmetics: { carId?: string; paintId?: string; trailId?: string }
  ): void {
    const prev = this.state.profiles[profileId].turbo;
    const next: TinyTurboProgress = { ...prev };
    if (cosmetics.carId !== undefined && prev.unlockedCarIds.includes(cosmetics.carId)) {
      next.selectedCarId = cosmetics.carId;
    }
    if (typeof cosmetics.paintId === 'string' && cosmetics.paintId.length > 0) {
      next.selectedPaintId = cosmetics.paintId;
    }
    if (typeof cosmetics.trailId === 'string' && cosmetics.trailId.length > 0) {
      next.selectedTrailId = cosmetics.trailId;
    }
    this.updateTurbo(profileId, next);
  }

  unlockTurboLevelsUpTo(profileId: ProfileId, stageId: number, totalStages: number): void {
    const target = Math.max(1, Math.min(totalStages, Math.floor(stageId)));
    const prev = this.state.profiles[profileId].turbo;
    this.updateTurbo(profileId, {
      ...prev,
      highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, target),
    });
  }

  unlockAllTurboCars(profileId: ProfileId, allCarIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].turbo;
    const set = new Set<string>(prev.unlockedCarIds);
    for (const id of allCarIds) set.add(id);
    this.updateTurbo(profileId, {
      ...prev,
      unlockedCarIds: Array.from(set),
    });
  }

  // ---- Math Play ----

  private updateMathPlay(profileId: ProfileId, next: MathPlayProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          mathPlay: next,
        },
      },
    };
    this.persist();
  }

  setMathPlaySettings(patch: Partial<MathPlaySettings>): void {
    this.state = {
      ...this.state,
      mathPlaySettings: sanitizeMathPlaySettings({
        ...this.state.mathPlaySettings,
        ...patch,
      }),
    };
    this.persist();
  }

  setMathPickAndTrace(profileId: ProfileId, enabled: boolean): void {
    const prev = this.state.profiles[profileId].mathPlay;
    this.updateMathPlay(profileId, {
      ...prev,
      pickAndTraceEnabled: Boolean(enabled),
    });
  }

  /**
   * Records a completed Math Play stage (or Surprise Mix when stageId is null),
   * unlocks next stage within the world, accumulates skill report stats,
   * and hatches a new collectible sticker when available.
   */
  recordMathPlayStage(params: {
    profileId: ProfileId;
    worldId: number | null;
    stageInWorld: number | null;
    stageId: number | null;
    starsEarned: number;
    skillDeltas: Partial<Record<MathPlaySkillId, MathPlaySkillStats>>;
    allStickerIds: readonly string[];
    rng?: () => number;
  }): { unlockedNextStage: boolean; hatchedStickerId: string | null } {
    const {
      profileId,
      worldId,
      stageInWorld,
      stageId,
      starsEarned,
      skillDeltas,
      allStickerIds,
      rng = Math.random,
    } = params;
    const prev = this.state.profiles[profileId].mathPlay;
    const cleanStars = Math.max(1, Math.min(3, Math.round(starsEarned)));

    const nextStarsByStage = { ...prev.starsByStage };
    if (stageId !== null && stageId >= 1 && stageId <= 30) {
      nextStarsByStage[stageId] = Math.max(prev.starsByStage[stageId] ?? 0, cleanStars);
    }

    const nextUnlockedByWorld = { ...prev.unlockedStageByWorld };
    let unlockedNextStage = false;
    if (worldId !== null && worldId >= 1 && worldId <= 6 && stageInWorld !== null) {
      const currentUnlocked = prev.unlockedStageByWorld[worldId] ?? 1;
      const target = Math.min(5, Math.max(currentUnlocked, stageInWorld + 1));
      if (target > currentUnlocked) {
        unlockedNextStage = true;
      }
      nextUnlockedByWorld[worldId] = target;
    }

    const nextStats: Record<MathPlaySkillId, MathPlaySkillStats> = {
      counting: { ...prev.statsBySkill.counting },
      compare: { ...prev.statsBySkill.compare },
      addition: { ...prev.statsBySkill.addition },
      subtraction: { ...prev.statsBySkill.subtraction },
      sequence: { ...prev.statsBySkill.sequence },
      tracing: { ...prev.statsBySkill.tracing },
    };
    for (const skill of MATH_PLAY_SKILLS) {
      const delta = skillDeltas[skill];
      if (!delta) continue;
      const addAnswered = Math.max(0, Math.floor(delta.answered));
      const addFirstTry = Math.max(0, Math.min(addAnswered, Math.floor(delta.firstTryCorrect)));
      nextStats[skill] = {
        answered: nextStats[skill].answered + addAnswered,
        firstTryCorrect: nextStats[skill].firstTryCorrect + addFirstTry,
      };
    }

    // Pick a locked sticker to hatch (null if all already unlocked)
    const ownedSet = new Set(prev.unlockedStickerIds);
    const locked = allStickerIds.filter((id) => !ownedSet.has(id));
    let hatchedStickerId: string | null = null;
    const nextUnlockedStickers = [...prev.unlockedStickerIds];
    const nextUnseen = [...prev.unseenStickerIds];
    if (locked.length > 0) {
      const pickIdx = Math.min(locked.length - 1, Math.max(0, Math.floor(rng() * locked.length)));
      hatchedStickerId = locked[pickIdx];
      nextUnlockedStickers.push(hatchedStickerId);
      if (!nextUnseen.includes(hatchedStickerId)) {
        nextUnseen.push(hatchedStickerId);
      }
    }

    this.updateMathPlay(profileId, {
      ...prev,
      unlockedStageByWorld: nextUnlockedByWorld,
      starsByStage: nextStarsByStage,
      unlockedStickerIds: nextUnlockedStickers,
      statsBySkill: nextStats,
      totalEggsHatched: prev.totalEggsHatched + 1,
      unseenStickerIds: nextUnseen,
    });

    return { unlockedNextStage, hatchedStickerId };
  }

  placeMathSticker(profileId: ProfileId, placement: MathPlayStickerPlacement): void {
    const prev = this.state.profiles[profileId].mathPlay;
    if (!prev.unlockedStickerIds.includes(placement.stickerId)) return;
    const clamped: MathPlayStickerPlacement = {
      ...placement,
      xPct: Math.max(8, Math.min(92, placement.xPct)),
      yPct: Math.max(12, Math.min(88, placement.yPct)),
    };
    const existingIdx = prev.stickerPlacements.findIndex(
      (p) => p.instanceId === clamped.instanceId
    );
    const nextPlacements =
      existingIdx >= 0
        ? prev.stickerPlacements.map((p, i) => (i === existingIdx ? clamped : p))
        : [...prev.stickerPlacements.slice(-59), clamped];
    this.updateMathPlay(profileId, {
      ...prev,
      stickerPlacements: nextPlacements,
    });
  }

  removeMathSticker(profileId: ProfileId, instanceId: string): void {
    const prev = this.state.profiles[profileId].mathPlay;
    this.updateMathPlay(profileId, {
      ...prev,
      stickerPlacements: prev.stickerPlacements.filter((p) => p.instanceId !== instanceId),
    });
  }

  clearMathStickersOnBackdrop(profileId: ProfileId, backdropId: MathPlayBackdropId): void {
    const prev = this.state.profiles[profileId].mathPlay;
    this.updateMathPlay(profileId, {
      ...prev,
      stickerPlacements: prev.stickerPlacements.filter((p) => p.backdropId !== backdropId),
    });
  }

  markMathStickersSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].mathPlay;
    if (prev.unseenStickerIds.length === 0) return;
    this.updateMathPlay(profileId, {
      ...prev,
      unseenStickerIds: [],
    });
  }

  unlockAllMathStages(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].mathPlay;
    this.updateMathPlay(profileId, {
      ...prev,
      unlockedStageByWorld: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5 },
    });
  }

  unlockAllMathStickers(profileId: ProfileId, allStickerIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].mathPlay;
    const merged = Array.from(new Set([...prev.unlockedStickerIds, ...allStickerIds]));
    this.updateMathPlay(profileId, {
      ...prev,
      unlockedStickerIds: merged,
    });
  }

  // ---- Maze Tales ----

  setMazeTalesToddlerAssist(enabled: boolean): void {
    this.state = { ...this.state, mazeTalesToddlerAssist: Boolean(enabled) };
    this.persist();
  }

  setMazeTalesCompactMazes(enabled: boolean): void {
    this.state = { ...this.state, mazeTalesCompactMazes: Boolean(enabled) };
    this.persist();
  }

  setMazeTalesStoryMusic(enabled: boolean): void {
    this.state = { ...this.state, mazeTalesStoryMusic: Boolean(enabled) };
    this.persist();
  }

  setMazeTalesPeacefulMode(enabled: boolean): void {
    this.state = { ...this.state, mazeTalesPeacefulMode: Boolean(enabled) };
    this.persist();
  }

  private updateMazeTales(profileId: ProfileId, next: MazeTalesProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          mazeTales: next,
        },
      },
    };
    this.persist();
  }

  recordMazeTalesRun(
    profileId: ProfileId,
    levelId: number,
    chapterId: number,
    episodeNum: number,
    starsEarned: number,
    chapterHatId?: string
  ): { isNewSticker: boolean; unlockedNextEpisode: boolean; unlockedHatId: string | null } {
    const cleanStars = Math.max(1, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].mazeTales;

    const prevStars = prev.starsByLevel[levelId] ?? 0;
    const isNewSticker = prevStars === 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const prevUnlocked = prev.unlockedEpisodeByChapter[chapterId] ?? 1;
    const targetEpisode = Math.min(5, Math.max(prevUnlocked, episodeNum + 1));
    const unlockedNextEpisode = targetEpisode > prevUnlocked;

    let unlockedHatId: string | null = null;
    const nextHats = [...prev.unlockedHatIds];
    if (episodeNum >= 5 && chapterHatId && !nextHats.includes(chapterHatId)) {
      nextHats.push(chapterHatId);
      unlockedHatId = chapterHatId;
    }

    this.updateMazeTales(profileId, {
      ...prev,
      unlockedEpisodeByChapter: {
        ...prev.unlockedEpisodeByChapter,
        [chapterId]: targetEpisode,
      },
      starsByLevel: {
        ...prev.starsByLevel,
        [levelId]: nextStars,
      },
      unlockedHatIds: nextHats,
    });

    return { isNewSticker, unlockedNextEpisode, unlockedHatId };
  }

  setMazeTalesHat(profileId: ProfileId, hatId: string): void {
    const prev = this.state.profiles[profileId].mazeTales;
    if (hatId !== 'none' && !prev.unlockedHatIds.includes(hatId)) return;
    this.updateMazeTales(profileId, {
      ...prev,
      selectedHatId: hatId,
    });
  }

  setMazeTalesDpad(profileId: ProfileId, enabled: boolean): void {
    const prev = this.state.profiles[profileId].mazeTales;
    this.updateMazeTales(profileId, {
      ...prev,
      dpadEnabled: Boolean(enabled),
    });
  }

  unlockAllMazeTalesEpisodes(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].mazeTales;
    this.updateMazeTales(profileId, {
      ...prev,
      unlockedEpisodeByChapter: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 5 },
    });
  }

  unlockAllMazeTalesHats(profileId: ProfileId, allHatIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].mazeTales;
    const merged = Array.from(new Set([...prev.unlockedHatIds, ...allHatIds]));
    this.updateMazeTales(profileId, {
      ...prev,
      unlockedHatIds: merged,
    });
  }

  // ---- Pixel Pals ----

  setPixelPalsHintTint(enabled: boolean): void {
    this.state = { ...this.state, pixelPalsHintTint: Boolean(enabled) };
    this.persist();
  }

  setPixelPalsWorldMusic(enabled: boolean): void {
    this.state = { ...this.state, pixelPalsWorldMusic: Boolean(enabled) };
    this.persist();
  }

  setPixelPalsAutoHint(enabled: boolean): void {
    this.state = { ...this.state, pixelPalsAutoHint: Boolean(enabled) };
    this.persist();
  }

  private updatePixelPals(profileId: ProfileId, next: PixelPalsProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          pixelPals: next,
        },
      },
    };
    this.persist();
  }

  recordPixelPalsRun(
    profileId: ProfileId,
    levelId: number,
    score: number,
    elapsedSec: number,
    starsEarned: number,
    unlockEffectId?: string | null,
    totalLevels = 36
  ): {
    isNewBestScore: boolean;
    isNewBestTime: boolean;
    isFirstClear: boolean;
    unlockedNextLevel: boolean;
    unlockedEffectId: string | null;
  } {
    const cleanScore = Math.max(0, Math.floor(score));
    const cleanTime = Math.max(0.1, Math.round(elapsedSec * 10) / 10);
    const cleanStars = Math.max(1, Math.min(3, Math.round(starsEarned)));
    const prev = this.state.profiles[profileId].pixelPals;

    const prevStars = prev.starsByLevel[levelId] ?? 0;
    const isFirstClear = prevStars === 0;
    const nextStars = Math.max(prevStars, cleanStars);

    const prevBestScore = prev.bestScoreByLevel[levelId] ?? 0;
    const isNewBestScore = cleanScore > prevBestScore && cleanScore > 0;
    const nextBestScore = Math.max(prevBestScore, cleanScore);

    const prevBestTime = prev.bestTimeByLevel[levelId];
    const isNewBestTime = prevBestTime === undefined || cleanTime < prevBestTime;
    const nextBestTime = prevBestTime === undefined ? cleanTime : Math.min(prevBestTime, cleanTime);

    const nextUnlocked = Math.min(totalLevels, Math.max(prev.highestUnlockedLevel, levelId + 1));
    const unlockedNextLevel = nextUnlocked > prev.highestUnlockedLevel;

    const nextSnapshots = { ...prev.snapshotsByLevel };
    delete nextSnapshots[levelId];

    let gainedEffect: string | null = null;
    const nextEffects = [...prev.unlockedEffectIds];
    if (unlockEffectId && !nextEffects.includes(unlockEffectId)) {
      nextEffects.push(unlockEffectId);
      gainedEffect = unlockEffectId;
    }

    this.updatePixelPals(profileId, {
      ...prev,
      highestUnlockedLevel: nextUnlocked,
      starsByLevel: {
        ...prev.starsByLevel,
        [levelId]: nextStars,
      },
      bestScoreByLevel: {
        ...prev.bestScoreByLevel,
        [levelId]: nextBestScore,
      },
      bestTimeByLevel: {
        ...prev.bestTimeByLevel,
        [levelId]: nextBestTime,
      },
      snapshotsByLevel: nextSnapshots,
      unlockedEffectIds: nextEffects,
    });

    return {
      isNewBestScore,
      isNewBestTime,
      isFirstClear,
      unlockedNextLevel,
      unlockedEffectId: gainedEffect,
    };
  }

  savePixelPalsSnapshot(profileId: ProfileId, snapshot: PixelPalsSnapshot): void {
    const prev = this.state.profiles[profileId].pixelPals;
    this.updatePixelPals(profileId, {
      ...prev,
      snapshotsByLevel: {
        ...prev.snapshotsByLevel,
        [snapshot.levelId]: snapshot,
      },
    });
  }

  clearPixelPalsSnapshot(profileId: ProfileId, levelId: number): void {
    const prev = this.state.profiles[profileId].pixelPals;
    if (!(levelId in prev.snapshotsByLevel)) return;
    const nextSnapshots = { ...prev.snapshotsByLevel };
    delete nextSnapshots[levelId];
    this.updatePixelPals(profileId, {
      ...prev,
      snapshotsByLevel: nextSnapshots,
    });
  }

  setPixelPalsEffect(profileId: ProfileId, effectId: string): void {
    const prev = this.state.profiles[profileId].pixelPals;
    if (!prev.unlockedEffectIds.includes(effectId)) return;
    this.updatePixelPals(profileId, {
      ...prev,
      selectedEffectId: effectId,
    });
  }

  unlockAllPixelPalsLevels(profileId: ProfileId, totalLevels = 36): void {
    const prev = this.state.profiles[profileId].pixelPals;
    this.updatePixelPals(profileId, {
      ...prev,
      highestUnlockedLevel: Math.max(prev.highestUnlockedLevel, totalLevels),
    });
  }

  unlockAllPixelPalsEffects(profileId: ProfileId, allEffectIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].pixelPals;
    const merged = Array.from(new Set([...prev.unlockedEffectIds, ...allEffectIds]));
    this.updatePixelPals(profileId, {
      ...prev,
      unlockedEffectIds: merged,
    });
  }

  // ---- Magic Trace ----

  setMagicTraceTrackWidth(width: MagicTraceTrackWidth): void {
    const clean: MagicTraceTrackWidth = width === 'standard' ? 'standard' : 'toddler';
    this.state = { ...this.state, magicTraceTrackWidth: clean };
    this.persist();
  }

  private updateMagicTrace(profileId: ProfileId, next: MagicTraceProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          magicTrace: next,
        },
      },
    };
    this.persist();
  }

  recordMagicTraceCompletion(
    profileId: ProfileId,
    sheetId: string,
    unlockOrder: readonly MagicTraceUnlockReward[] = []
  ): {
    isNewSheet: boolean;
    chestTriggered: boolean;
    chestProgress: number;
    unlockedReward: MagicTraceUnlockReward | null;
  } {
    const prev = this.state.profiles[profileId].magicTrace;
    const isNewSheet = !prev.completedSheetIds.includes(sheetId);
    const nextCompleted = isNewSheet ? [...prev.completedSheetIds, sheetId] : prev.completedSheetIds;
    const nextUnseen =
      isNewSheet && !prev.unseenStickerIds.includes(sheetId)
        ? [...prev.unseenStickerIds, sheetId]
        : prev.unseenStickerIds;

    const rawChest = prev.chestProgress + 1;
    const chestTriggered = rawChest >= MAGIC_TRACE_CHEST_CADENCE;
    const nextChestProgress = chestTriggered ? 0 : rawChest;

    const nextBrushes = [...prev.unlockedBrushIds];
    const nextGuides = [...prev.unlockedGuideIds];
    let unlockedReward: MagicTraceUnlockReward | null = null;

    if (chestTriggered) {
      for (const candidate of unlockOrder) {
        if (candidate.kind === 'brush' && !nextBrushes.includes(candidate.id)) {
          nextBrushes.push(candidate.id);
          unlockedReward = candidate;
          break;
        }
        if (candidate.kind === 'guide' && !nextGuides.includes(candidate.id)) {
          nextGuides.push(candidate.id);
          unlockedReward = candidate;
          break;
        }
      }
    }

    this.updateMagicTrace(profileId, {
      ...prev,
      completedSheetIds: nextCompleted,
      totalCompletions: prev.totalCompletions + 1,
      chestProgress: nextChestProgress,
      unlockedBrushIds: nextBrushes,
      unlockedGuideIds: nextGuides,
      unseenStickerIds: nextUnseen,
    });

    return {
      isNewSheet,
      chestTriggered,
      chestProgress: nextChestProgress,
      unlockedReward,
    };
  }

  setMagicTraceBrush(profileId: ProfileId, brushId: string): void {
    const prev = this.state.profiles[profileId].magicTrace;
    if (!prev.unlockedBrushIds.includes(brushId)) return;
    this.updateMagicTrace(profileId, {
      ...prev,
      selectedBrushId: brushId,
    });
  }

  setMagicTraceGuide(profileId: ProfileId, guideId: string): void {
    const prev = this.state.profiles[profileId].magicTrace;
    if (!prev.unlockedGuideIds.includes(guideId)) return;
    this.updateMagicTrace(profileId, {
      ...prev,
      selectedGuideId: guideId,
    });
  }

  markMagicTraceStickersSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].magicTrace;
    if (prev.unseenStickerIds.length === 0) return;
    this.updateMagicTrace(profileId, {
      ...prev,
      unseenStickerIds: [],
    });
  }

  unlockAllMagicTraceRewards(
    profileId: ProfileId,
    allBrushIds: readonly string[],
    allGuideIds: readonly string[]
  ): void {
    const prev = this.state.profiles[profileId].magicTrace;
    this.updateMagicTrace(profileId, {
      ...prev,
      unlockedBrushIds: Array.from(new Set([...prev.unlockedBrushIds, ...allBrushIds])),
      unlockedGuideIds: Array.from(new Set([...prev.unlockedGuideIds, ...allGuideIds])),
    });
  }

  // ---- Logic Land ----

  setLogicLandSettings(patch: Partial<LogicLandSettings>): void {
    this.state = {
      ...this.state,
      logicLandSettings: sanitizeLogicLandSettings({
        ...this.state.logicLandSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateLogicLand(profileId: ProfileId, next: LogicLandProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          logicLand: next,
        },
      },
    };
    this.persist();
  }

  recordLogicLandPuzzleResult(
    profileId: ProfileId,
    worldId: LogicWorldId,
    firstTryCorrect: boolean
  ): { currentStreak: number; bestStreak: number } {
    const prev = this.state.profiles[profileId].logicLand;
    const prevStat = prev.statsByWorld[worldId] ?? { answered: 0, firstTryCorrect: 0 };
    const nextCurrentStreak = firstTryCorrect ? prev.currentFirstTryStreak + 1 : 0;
    const nextBestStreak = Math.max(prev.bestFirstTryStreak, nextCurrentStreak);

    this.updateLogicLand(profileId, {
      ...prev,
      statsByWorld: {
        ...prev.statsByWorld,
        [worldId]: {
          answered: prevStat.answered + 1,
          firstTryCorrect: prevStat.firstTryCorrect + (firstTryCorrect ? 1 : 0),
        },
      },
      currentFirstTryStreak: nextCurrentStreak,
      bestFirstTryStreak: nextBestStreak,
    });

    return { currentStreak: nextCurrentStreak, bestStreak: nextBestStreak };
  }

  recordLogicLandStageComplete(
    profileId: ProfileId,
    options: {
      stageId: number | null;
      worldId: LogicWorldId | null;
      stageNumber: number | null;
      starsEarned: number;
      isMix: boolean;
      preferredToyIds: readonly string[];
      allToyIds: readonly string[];
    }
  ): {
    unlockedNextStage: boolean;
    chestTriggered: boolean;
    chestProgress: number;
    unlockedToyId: string | null;
  } {
    const prev = this.state.profiles[profileId].logicLand;
    const cleanStars = Math.max(1, Math.min(3, Math.round(options.starsEarned)));

    const nextStarsByStage = { ...prev.starsByStage };
    const nextUnlockedByWorld = { ...prev.unlockedStageByWorld };
    let unlockedNextStage = false;

    if (!options.isMix && options.stageId !== null && options.worldId !== null && options.stageNumber !== null) {
      const prevStars = prev.starsByStage[options.stageId] ?? 0;
      nextStarsByStage[options.stageId] = Math.max(prevStars, cleanStars);

      const prevUnlocked = prev.unlockedStageByWorld[options.worldId] ?? 1;
      const targetUnlocked = Math.min(10, Math.max(prevUnlocked, options.stageNumber + 1));
      if (targetUnlocked > prevUnlocked) {
        unlockedNextStage = true;
      }
      nextUnlockedByWorld[options.worldId] = targetUnlocked;
    }

    const rawChest = prev.chestProgress + 1;
    const chestTriggered = rawChest >= LOGIC_LAND_CHEST_CADENCE;
    const nextChestProgress = chestTriggered ? 0 : rawChest;

    const nextToys = [...prev.unlockedToyIds];
    const nextUnseenToys = [...prev.unseenToyIds];
    let unlockedToyId: string | null = null;

    if (chestTriggered) {
      const pool = [...options.preferredToyIds, ...options.allToyIds];
      for (const candidate of pool) {
        if (!nextToys.includes(candidate)) {
          nextToys.push(candidate);
          nextUnseenToys.push(candidate);
          unlockedToyId = candidate;
          break;
        }
      }
    }

    this.updateLogicLand(profileId, {
      ...prev,
      unlockedStageByWorld: nextUnlockedByWorld,
      starsByStage: nextStarsByStage,
      unlockedToyIds: nextToys,
      unseenToyIds: nextUnseenToys,
      totalStagesCompleted: prev.totalStagesCompleted + 1,
      mixCompletedCount: prev.mixCompletedCount + (options.isMix ? 1 : 0),
      chestProgress: nextChestProgress,
    });

    return {
      unlockedNextStage,
      chestTriggered,
      chestProgress: nextChestProgress,
      unlockedToyId,
    };
  }

  grantLogicLandAchievements(profileId: ProfileId, achievementIds: readonly string[]): string[] {
    if (achievementIds.length === 0) return [];
    const prev = this.state.profiles[profileId].logicLand;
    const newlyAdded = achievementIds.filter((id) => !prev.unlockedAchievementIds.includes(id));
    if (newlyAdded.length === 0) return [];

    this.updateLogicLand(profileId, {
      ...prev,
      unlockedAchievementIds: [...prev.unlockedAchievementIds, ...newlyAdded],
      unseenAchievementIds: Array.from(new Set([...prev.unseenAchievementIds, ...newlyAdded])),
    });
    return newlyAdded;
  }

  placeLogicIslandToy(
    profileId: ProfileId,
    toyId: string,
    xPct: number,
    yPct: number
  ): LogicIslandPlacement | null {
    const prev = this.state.profiles[profileId].logicLand;
    if (!prev.unlockedToyIds.includes(toyId)) return null;
    const placement: LogicIslandPlacement = {
      instanceId: `${toyId}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      toyId,
      xPct: Math.max(8, Math.min(92, xPct)),
      yPct: Math.max(14, Math.min(88, yPct)),
    };
    const nextPlacements = [...prev.islandPlacements, placement].slice(-60);
    this.updateLogicLand(profileId, {
      ...prev,
      islandPlacements: nextPlacements,
    });
    return placement;
  }

  moveLogicIslandToy(profileId: ProfileId, instanceId: string, xPct: number, yPct: number): void {
    const prev = this.state.profiles[profileId].logicLand;
    const nextPlacements = prev.islandPlacements.map((p) =>
      p.instanceId === instanceId
        ? {
            ...p,
            xPct: Math.max(8, Math.min(92, xPct)),
            yPct: Math.max(14, Math.min(88, yPct)),
          }
        : p
    );
    this.updateLogicLand(profileId, {
      ...prev,
      islandPlacements: nextPlacements,
    });
  }

  removeLogicIslandToy(profileId: ProfileId, instanceId: string): void {
    const prev = this.state.profiles[profileId].logicLand;
    this.updateLogicLand(profileId, {
      ...prev,
      islandPlacements: prev.islandPlacements.filter((p) => p.instanceId !== instanceId),
    });
  }

  clearLogicIsland(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].logicLand;
    this.updateLogicLand(profileId, {
      ...prev,
      islandPlacements: [],
    });
  }

  markLogicToysSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].logicLand;
    if (prev.unseenToyIds.length === 0) return;
    this.updateLogicLand(profileId, { ...prev, unseenToyIds: [] });
  }

  markLogicAchievementsSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].logicLand;
    if (prev.unseenAchievementIds.length === 0) return;
    this.updateLogicLand(profileId, { ...prev, unseenAchievementIds: [] });
  }

  unlockAllLogicLandStages(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].logicLand;
    this.updateLogicLand(profileId, {
      ...prev,
      unlockedStageByWorld: {
        numbers: 10,
        letters: 10,
        colors: 10,
        shapes: 10,
        logic: 10,
        art: 10,
        music: 10,
        nature: 10,
        countries: 10,
      },
    });
  }

  unlockAllLogicLandToys(profileId: ProfileId, allToyIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].logicLand;
    this.updateLogicLand(profileId, {
      ...prev,
      unlockedToyIds: Array.from(new Set([...prev.unlockedToyIds, ...allToyIds])),
    });
  }

  // ---- Pet Pals ----

  setPetPalsSettings(patch: Partial<PetPalsSettings>): void {
    this.state = {
      ...this.state,
      petPalsSettings: sanitizePetPalsSettings({
        ...this.state.petPalsSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updatePetPals(profileId: ProfileId, next: PetPalsProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          petPals: next,
        },
      },
    };
    this.persist();
  }

  selectPetPal(profileId: ProfileId, petId: PetId): void {
    const prev = this.state.profiles[profileId].petPals;
    if (!prev.unlockedPetIds.includes(petId)) return;
    if (prev.selectedPetId === petId) return;
    this.updatePetPals(profileId, {
      ...prev,
      selectedPetId: petId,
    });
  }

  recordPetCareCycle(
    profileId: ProfileId,
    petId: PetId,
    allAccessoryIds: readonly string[] = []
  ): {
    petStars: number;
    totalStarsEarned: number;
    newlyUnlockedPetIds: PetId[];
    unlockedAccessoryId: string | null;
  } {
    const prev = this.state.profiles[profileId].petPals;
    const prevPetStars = prev.starsByPet[petId] ?? 0;
    const nextPetStars = Math.min(3, prevPetStars + 1);
    const nextTotalStars = prev.totalStarsEarned + 1;
    const nextCycles = prev.totalCareCycles + 1;

    const unlockedPetSet = new Set<PetId>(prev.unlockedPetIds);
    const newlyUnlockedPetIds: PetId[] = [];
    for (const pid of PET_IDS) {
      if (!unlockedPetSet.has(pid) && nextTotalStars >= PET_UNLOCK_STARS[pid]) {
        unlockedPetSet.add(pid);
        newlyUnlockedPetIds.push(pid);
      }
    }

    const nextAccessories = [...prev.unlockedAccessoryIds];
    const nextUnseen = [...prev.unseenAccessoryIds];
    let unlockedAccessoryId: string | null = null;
    for (const candidate of allAccessoryIds) {
      if (!nextAccessories.includes(candidate)) {
        nextAccessories.push(candidate);
        nextUnseen.push(candidate);
        unlockedAccessoryId = candidate;
        break;
      }
    }

    this.updatePetPals(profileId, {
      ...prev,
      unlockedPetIds: PET_IDS.filter((p) => unlockedPetSet.has(p)),
      starsByPet: {
        ...prev.starsByPet,
        [petId]: nextPetStars,
      },
      totalStarsEarned: nextTotalStars,
      totalCareCycles: nextCycles,
      unlockedAccessoryIds: nextAccessories,
      unseenAccessoryIds: nextUnseen,
    });

    return {
      petStars: nextPetStars,
      totalStarsEarned: nextTotalStars,
      newlyUnlockedPetIds,
      unlockedAccessoryId,
    };
  }

  equipPetAccessory(
    profileId: ProfileId,
    petId: PetId,
    slot: PetAccessorySlot,
    accessoryId: string | null
  ): void {
    const prev = this.state.profiles[profileId].petPals;
    if (accessoryId !== null && !prev.unlockedAccessoryIds.includes(accessoryId)) return;
    const currentEq = prev.equippedByPet[petId] ?? createEmptyPetEquipped();
    this.updatePetPals(profileId, {
      ...prev,
      equippedByPet: {
        ...prev.equippedByPet,
        [petId]: {
          ...currentEq,
          [slot]: accessoryId,
        },
      },
    });
  }

  markPetAccessoriesSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].petPals;
    if (prev.unseenAccessoryIds.length === 0) return;
    this.updatePetPals(profileId, {
      ...prev,
      unseenAccessoryIds: [],
    });
  }

  savePetPhoto(profileId: ProfileId, photo: PetPhotoEntry): void {
    const prev = this.state.profiles[profileId].petPals;
    if (!photo.dataUrl.startsWith('data:image/')) return;
    const nextPhotos = [photo, ...prev.photos.filter((p) => p.id !== photo.id)].slice(
      0,
      MAX_PET_PHOTOS
    );
    this.updatePetPals(profileId, {
      ...prev,
      photos: nextPhotos,
    });
  }

  deletePetPhoto(profileId: ProfileId, photoId: string): void {
    const prev = this.state.profiles[profileId].petPals;
    const nextPhotos = prev.photos.filter((p) => p.id !== photoId);
    if (nextPhotos.length === prev.photos.length) return;
    this.updatePetPals(profileId, {
      ...prev,
      photos: nextPhotos,
    });
  }

  unlockAllPetPals(profileId: ProfileId, allAccessoryIds: readonly string[]): void {
    const prev = this.state.profiles[profileId].petPals;
    this.updatePetPals(profileId, {
      ...prev,
      unlockedPetIds: [...PET_IDS],
      unlockedAccessoryIds: Array.from(new Set([...prev.unlockedAccessoryIds, ...allAccessoryIds])),
    });
  }

  // ---- Tank Royale ----

  setTankRoyaleSettings(patch: Partial<TankRoyaleSettings>): void {
    this.state = {
      ...this.state,
      tankRoyaleSettings: sanitizeTankRoyaleSettings({
        ...this.state.tankRoyaleSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateTankRoyale(profileId: ProfileId, next: TankRoyaleProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          tankRoyale: next,
        },
      },
    };
    this.persist();
  }

  recordTankRoyaleMatch(
    profileId: ProfileId,
    opts: {
      stageId?: number | null;
      won: boolean;
      pointsEarned: number;
      starsEarned?: number;
      kos?: number;
      totalStages?: number;
    }
  ): { unlockedNextStage: boolean; newBestStars: boolean; pointBank: number } {
    const prev = this.state.profiles[profileId].tankRoyale;
    const cleanPts = Math.max(0, Math.floor(opts.pointsEarned));
    const cleanKos = Math.max(0, Math.floor(opts.kos ?? 0));
    const totalStages = opts.totalStages ?? TOTAL_TANK_ROYALE_STAGES;

    let highestUnlockedStage = prev.highestUnlockedStage;
    const starsByStage = { ...prev.starsByStage };
    let newBestStars = false;

    if (
      opts.won &&
      typeof opts.stageId === 'number' &&
      opts.stageId >= 1 &&
      opts.stageId <= totalStages
    ) {
      const cleanStars = Math.max(1, Math.min(3, Math.round(opts.starsEarned ?? 1)));
      const prevStars = prev.starsByStage[opts.stageId] ?? 0;
      if (cleanStars > prevStars) {
        starsByStage[opts.stageId] = cleanStars;
        newBestStars = true;
      }
      if (opts.stageId < totalStages) {
        highestUnlockedStage = Math.min(totalStages, Math.max(highestUnlockedStage, opts.stageId + 1));
      }
    }

    const unlockedNextStage = highestUnlockedStage > prev.highestUnlockedStage;
    const pointBank = prev.pointBank + cleanPts;

    this.updateTankRoyale(profileId, {
      ...prev,
      highestUnlockedStage,
      starsByStage,
      pointBank,
      totalPointsEarned: prev.totalPointsEarned + cleanPts,
      totalKOs: prev.totalKOs + cleanKos,
    });

    return { unlockedNextStage, newBestStars, pointBank };
  }

  recordTankRoyaleExpedition(
    profileId: ProfileId,
    waveReached: number,
    pointsEarned: number,
    kos = 0
  ): { isNewBestWave: boolean; pointBank: number } {
    const prev = this.state.profiles[profileId].tankRoyale;
    const cleanWave = Math.max(0, Math.floor(waveReached));
    const cleanPts = Math.max(0, Math.floor(pointsEarned));
    const cleanKos = Math.max(0, Math.floor(kos));
    const isNewBestWave = cleanWave > prev.bestExpeditionWave;
    const pointBank = prev.pointBank + cleanPts;

    this.updateTankRoyale(profileId, {
      ...prev,
      pointBank,
      totalPointsEarned: prev.totalPointsEarned + cleanPts,
      bestExpeditionWave: Math.max(prev.bestExpeditionWave, cleanWave),
      totalKOs: prev.totalKOs + cleanKos,
    });

    return { isNewBestWave, pointBank };
  }

  buyTankRoyaleTank(profileId: ProfileId, tankId: TankRoyaleId, cost: number): boolean {
    const prev = this.state.profiles[profileId].tankRoyale;
    const cleanCost = Math.max(0, Math.floor(cost));
    if (prev.unlockedTankIds.includes(tankId)) {
      this.selectTankRoyaleTank(profileId, tankId);
      return true;
    }
    if (prev.pointBank < cleanCost) return false;
    const merged = TANK_ROYALE_IDS.filter((id) => id === tankId || prev.unlockedTankIds.includes(id));
    this.updateTankRoyale(profileId, {
      ...prev,
      pointBank: prev.pointBank - cleanCost,
      unlockedTankIds: merged,
      selectedTankId: tankId,
    });
    return true;
  }

  selectTankRoyaleTank(profileId: ProfileId, tankId: TankRoyaleId): void {
    const prev = this.state.profiles[profileId].tankRoyale;
    if (!prev.unlockedTankIds.includes(tankId)) return;
    if (prev.selectedTankId === tankId) return;
    this.updateTankRoyale(profileId, {
      ...prev,
      selectedTankId: tankId,
    });
  }

  setTankRoyaleSkin(profileId: ProfileId, skinId: string): void {
    if (!skinId) return;
    const prev = this.state.profiles[profileId].tankRoyale;
    if (prev.selectedSkinId === skinId) return;
    this.updateTankRoyale(profileId, {
      ...prev,
      selectedSkinId: skinId,
    });
  }

  markTankRoyaleTutorialSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].tankRoyale;
    if (prev.cameraTutorialSeen) return;
    this.updateTankRoyale(profileId, {
      ...prev,
      cameraTutorialSeen: true,
    });
  }

  completeTankRoyaleTutorial(
    profileId: ProfileId,
    rewardPoints = 100
  ): { rewarded: boolean; pointBank: number } {
    const prev = this.state.profiles[profileId].tankRoyale;
    const rewarded = !prev.cameraTutorialSeen;
    const bonus = rewarded ? Math.max(0, Math.floor(rewardPoints)) : 0;
    const nextBank = prev.pointBank + bonus;
    this.updateTankRoyale(profileId, {
      ...prev,
      cameraTutorialSeen: true,
      pointBank: nextBank,
      totalPointsEarned: prev.totalPointsEarned + bonus,
    });
    return { rewarded, pointBank: nextBank };
  }

  upgradeTankRoyaleGlobal(
    profileId: ProfileId,
    key: TankRoyaleUpgradeKey,
    cost: number
  ): boolean {
    const prev = this.state.profiles[profileId].tankRoyale;
    const curLv = prev.globalUpgrades[key] ?? 1;
    const cleanCost = Math.max(0, Math.floor(cost));
    if (curLv >= MAX_TANK_ROYALE_UPGRADE_LEVEL || prev.pointBank < cleanCost) return false;
    this.updateTankRoyale(profileId, {
      ...prev,
      pointBank: prev.pointBank - cleanCost,
      globalUpgrades: {
        ...prev.globalUpgrades,
        [key]: curLv + 1,
      },
    });
    return true;
  }

  upgradeTankRoyaleSpecial(
    profileId: ProfileId,
    tankId: TankRoyaleId,
    cost: number
  ): boolean {
    const prev = this.state.profiles[profileId].tankRoyale;
    if (!prev.unlockedTankIds.includes(tankId)) return false;
    const curLv = prev.specialLevelByTank[tankId] ?? 1;
    const cleanCost = Math.max(0, Math.floor(cost));
    if (curLv >= MAX_TANK_ROYALE_UPGRADE_LEVEL || prev.pointBank < cleanCost) return false;
    this.updateTankRoyale(profileId, {
      ...prev,
      pointBank: prev.pointBank - cleanCost,
      specialLevelByTank: {
        ...prev.specialLevelByTank,
        [tankId]: curLv + 1,
      },
    });
    return true;
  }

  unlockAllTankRoyale(
    profileId: ProfileId,
    totalStages: number = TOTAL_TANK_ROYALE_STAGES
  ): void {
    const prev = this.state.profiles[profileId].tankRoyale;
    this.updateTankRoyale(profileId, {
      ...prev,
      highestUnlockedStage: Math.max(prev.highestUnlockedStage, totalStages),
      unlockedTankIds: [...TANK_ROYALE_IDS],
    });
  }

  // ---- Discovery World ----

  setDiscoveryWorldSettings(patch: Partial<DiscoveryWorldSettings>): void {
    this.state = {
      ...this.state,
      discoveryWorldSettings: sanitizeDiscoveryWorldSettings({
        ...this.state.discoveryWorldSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateDiscoveryWorld(profileId: ProfileId, next: DiscoveryWorldProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          discoveryWorld: next,
        },
      },
    };
    this.persist();
  }

  recordDiscoveryStar(
    profileId: ProfileId,
    starId: string,
    isExperiment: boolean
  ): { newlyEarnedStar: boolean; newlyUnlockedCosmetics: string[] } {
    if (!starId) {
      return { newlyEarnedStar: false, newlyUnlockedCosmetics: [] };
    }
    const prev = this.state.profiles[profileId].discoveryWorld;
    if (prev.earnedStarIds.includes(starId)) {
      return { newlyEarnedStar: false, newlyUnlockedCosmetics: [] };
    }

    const nextEarned = [...prev.earnedStarIds, starId];
    const nextUnseenExp =
      isExperiment && !prev.unseenExperimentIds.includes(starId)
        ? [...prev.unseenExperimentIds, starId]
        : prev.unseenExperimentIds;

    const milestonesReached = Math.min(
      DISCOVERY_STAR_MILESTONE_COSMETICS.length,
      Math.floor(nextEarned.length / 2)
    );
    const nextUnlockedCosmetics = [...prev.unlockedCosmeticIds];
    const nextUnseenCosmetics = [...prev.unseenCosmeticIds];
    const newlyUnlockedCosmetics: string[] = [];

    for (let i = 0; i < milestonesReached; i++) {
      const cosmeticId = DISCOVERY_STAR_MILESTONE_COSMETICS[i];
      if (!nextUnlockedCosmetics.includes(cosmeticId)) {
        nextUnlockedCosmetics.push(cosmeticId);
        newlyUnlockedCosmetics.push(cosmeticId);
        if (!nextUnseenCosmetics.includes(cosmeticId)) {
          nextUnseenCosmetics.push(cosmeticId);
        }
      }
    }

    this.updateDiscoveryWorld(profileId, {
      ...prev,
      earnedStarIds: nextEarned,
      unlockedCosmeticIds: nextUnlockedCosmetics,
      unseenExperimentIds: nextUnseenExp,
      unseenCosmeticIds: nextUnseenCosmetics,
    });

    return { newlyEarnedStar: true, newlyUnlockedCosmetics };
  }

  recordDiscoveryProjectCompleted(profileId: ProfileId, projectId: string): void {
    if (!projectId) return;
    const prev = this.state.profiles[profileId].discoveryWorld;
    if (prev.completedProjects.includes(projectId)) return;
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      completedProjects: [...prev.completedProjects, projectId],
    });
  }

  setDiscoveryAvatar(profileId: ProfileId, gender: DiscoveryAvatarGender): void {
    const clean: DiscoveryAvatarGender = gender === 'girl' ? 'girl' : 'boy';
    const prev = this.state.profiles[profileId].discoveryWorld;
    if (prev.avatarGender === clean) return;
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      avatarGender: clean,
    });
  }

  equipDiscoveryCosmetic(
    profileId: ProfileId,
    slot: DiscoveryCosmeticSlot,
    cosmeticId: string
  ): void {
    const prev = this.state.profiles[profileId].discoveryWorld;
    const isDefault = cosmeticId === DEFAULT_DISCOVERY_COSMETICS[slot];
    if (!isDefault && !prev.unlockedCosmeticIds.includes(cosmeticId)) return;
    if (prev.equipped[slot] === cosmeticId) return;
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      equipped: {
        ...prev.equipped,
        [slot]: cosmeticId,
      },
    });
  }

  markDiscoveryJournalSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].discoveryWorld;
    if (prev.unseenExperimentIds.length === 0) return;
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      unseenExperimentIds: [],
    });
  }

  markDiscoveryCosmeticsSeen(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].discoveryWorld;
    if (prev.unseenCosmeticIds.length === 0) return;
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      unseenCosmeticIds: [],
    });
  }

  unlockAllDiscoveryWorld(
    profileId: ProfileId,
    allStarIds: readonly string[],
    allCosmeticIds: readonly string[]
  ): void {
    const prev = this.state.profiles[profileId].discoveryWorld;
    const mergedStars = Array.from(
      new Set([...prev.earnedStarIds, ...allStarIds.filter((s) => typeof s === 'string' && s.length > 0)])
    );
    const mergedCosmetics = Array.from(
      new Set([
        ...prev.unlockedCosmeticIds,
        ...allCosmeticIds.filter((s) => typeof s === 'string' && s.length > 0),
      ])
    );
    this.updateDiscoveryWorld(profileId, {
      ...prev,
      earnedStarIds: mergedStars,
      unlockedCosmeticIds: mergedCosmetics,
    });
  }

  // ---- Brick Blitz ----

  setBrickBlitzSettings(patch: Partial<BrickBlitzSettings>): void {
    this.state = {
      ...this.state,
      brickBlitzSettings: sanitizeBrickBlitzSettings({
        ...this.state.brickBlitzSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateBrickBlitz(profileId: ProfileId, next: BrickBlitzProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          brickBlitz: next,
        },
      },
    };
    this.persist();
  }

  recordBrickBlitzLevelClear(
    profileId: ProfileId,
    opts: {
      mode: BrickBlitzMode;
      levelId: number;
      segmentIndex: number;
      levelInSegment: number;
      starsEarned: number;
      runScore: number;
      bricksBroken: number;
      peakBalls: number;
      segmentCompleted: boolean;
    }
  ): {
    unlockedNextSegment: boolean;
    newBestStars: boolean;
    newlyUnlockedPaddles: string[];
    newlyUnlockedTrails: string[];
  } {
    const prev = this.state.profiles[profileId].brickBlitz;
    const cleanLevel = Math.max(1, Math.min(TOTAL_BRICK_BLITZ_LEVELS_COUNT, Math.floor(opts.levelId)));
    const cleanStars = Math.max(1, Math.min(3, Math.round(opts.starsEarned)));
    const cleanScore = Math.max(0, Math.floor(opts.runScore));
    const cleanBricks = Math.max(0, Math.floor(opts.bricksBroken));
    const cleanPeak = Math.max(0, Math.min(300, Math.floor(opts.peakBalls)));
    const segNum = Math.max(1, Math.min(TOTAL_BRICK_BLITZ_SEGMENTS, opts.segmentIndex + 1));

    const starsByLevel = { ...prev.starsByLevel };
    const prevStars = prev.starsByLevel[cleanLevel] ?? 0;
    const newBestStars = cleanStars > prevStars;
    if (newBestStars) {
      starsByLevel[cleanLevel] = cleanStars;
    }

    let highestUnlockedSegment = prev.highestUnlockedSegment;
    if (opts.segmentCompleted && segNum < TOTAL_BRICK_BLITZ_SEGMENTS) {
      highestUnlockedSegment = Math.max(highestUnlockedSegment, segNum + 1);
    }
    const unlockedNextSegment = highestUnlockedSegment > prev.highestUnlockedSegment;

    const bestScoreBySegment = { ...prev.bestScoreBySegment };
    let bestCampaignScore = prev.bestCampaignScore;
    let bestIronmanLevel = prev.bestIronmanLevel;
    let bestIronmanScore = prev.bestIronmanScore;

    if (opts.mode === 'campaign') {
      if (cleanScore > (bestScoreBySegment[segNum] ?? 0)) {
        bestScoreBySegment[segNum] = cleanScore;
      }
      if (cleanScore > bestCampaignScore) {
        bestCampaignScore = cleanScore;
      }
    } else {
      if (cleanLevel > bestIronmanLevel) {
        bestIronmanLevel = cleanLevel;
      }
      if (cleanScore > bestIronmanScore) {
        bestIronmanScore = cleanScore;
      }
    }

    const { paddles, trails } = computeBrickBlitzEarnedCosmetics(
      highestUnlockedSegment,
      starsByLevel,
      prev.unlockedPaddleIds,
      prev.unlockedTrailIds
    );
    const newlyUnlockedPaddles = paddles.filter((id) => !prev.unlockedPaddleIds.includes(id));
    const newlyUnlockedTrails = trails.filter((id) => !prev.unlockedTrailIds.includes(id));

    this.updateBrickBlitz(profileId, {
      ...prev,
      highestUnlockedSegment,
      starsByLevel,
      bestScoreBySegment,
      bestCampaignScore,
      bestIronmanLevel,
      bestIronmanScore,
      maxSimultaneousBalls: Math.max(prev.maxSimultaneousBalls, cleanPeak),
      totalBricksSmashed: prev.totalBricksSmashed + cleanBricks,
      unlockedPaddleIds: paddles,
      unlockedTrailIds: trails,
    });

    return {
      unlockedNextSegment,
      newBestStars,
      newlyUnlockedPaddles,
      newlyUnlockedTrails,
    };
  }

  recordBrickBlitzRunEnd(
    profileId: ProfileId,
    opts: {
      mode: BrickBlitzMode;
      segmentIndex: number;
      highestClearedLevel: number;
      runScore: number;
      bricksBroken: number;
      peakBalls: number;
    }
  ): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    const cleanScore = Math.max(0, Math.floor(opts.runScore));
    const cleanBricks = Math.max(0, Math.floor(opts.bricksBroken));
    const cleanPeak = Math.max(0, Math.min(300, Math.floor(opts.peakBalls)));
    const segNum = Math.max(1, Math.min(TOTAL_BRICK_BLITZ_SEGMENTS, opts.segmentIndex + 1));

    const bestScoreBySegment = { ...prev.bestScoreBySegment };
    let bestCampaignScore = prev.bestCampaignScore;
    let bestIronmanLevel = prev.bestIronmanLevel;
    let bestIronmanScore = prev.bestIronmanScore;

    if (opts.mode === 'campaign') {
      if (cleanScore > (bestScoreBySegment[segNum] ?? 0)) {
        bestScoreBySegment[segNum] = cleanScore;
      }
      if (cleanScore > bestCampaignScore) {
        bestCampaignScore = cleanScore;
      }
    } else {
      const cleanLvl = Math.max(
        0,
        Math.min(TOTAL_BRICK_BLITZ_LEVELS_COUNT, Math.floor(opts.highestClearedLevel))
      );
      if (cleanLvl > bestIronmanLevel) {
        bestIronmanLevel = cleanLvl;
      }
      if (cleanScore > bestIronmanScore) {
        bestIronmanScore = cleanScore;
      }
    }

    this.updateBrickBlitz(profileId, {
      ...prev,
      bestScoreBySegment,
      bestCampaignScore,
      bestIronmanLevel,
      bestIronmanScore,
      maxSimultaneousBalls: Math.max(prev.maxSimultaneousBalls, cleanPeak),
      totalBricksSmashed: prev.totalBricksSmashed + cleanBricks,
      checkpoint: null,
    });
  }

  saveBrickBlitzCheckpoint(
    profileId: ProfileId,
    checkpoint: BrickBlitzRunCheckpoint | null
  ): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    const clean = sanitizeBrickBlitzCheckpoint(checkpoint);
    this.updateBrickBlitz(profileId, {
      ...prev,
      checkpoint: clean,
    });
  }

  clearBrickBlitzCheckpoint(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    if (prev.checkpoint === null) return;
    this.updateBrickBlitz(profileId, {
      ...prev,
      checkpoint: null,
    });
  }

  selectBrickBlitzPaddle(profileId: ProfileId, paddleId: string): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    if (!prev.unlockedPaddleIds.includes(paddleId)) return;
    if (prev.selectedPaddleId === paddleId) return;
    this.updateBrickBlitz(profileId, {
      ...prev,
      selectedPaddleId: paddleId,
    });
  }

  selectBrickBlitzTrail(profileId: ProfileId, trailId: string): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    if (!prev.unlockedTrailIds.includes(trailId)) return;
    if (prev.selectedTrailId === trailId) return;
    this.updateBrickBlitz(profileId, {
      ...prev,
      selectedTrailId: trailId,
    });
  }

  unlockAllBrickBlitz(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].brickBlitz;
    const allPaddles = Array.from(
      new Set([...prev.unlockedPaddleIds, ...BRICK_BLITZ_SEGMENT_PADDLES])
    );
    const allTrails = Array.from(
      new Set([...prev.unlockedTrailIds, ...BRICK_BLITZ_TRAIL_MILESTONES.map((m) => m.id)])
    );
    this.updateBrickBlitz(profileId, {
      ...prev,
      highestUnlockedSegment: TOTAL_BRICK_BLITZ_SEGMENTS,
      unlockedPaddleIds: allPaddles,
      unlockedTrailIds: allTrails,
    });
  }

  // ---- Ice Bonk ----

  setIceBonkSettings(patch: Partial<IceBonkSettings>): void {
    this.state = {
      ...this.state,
      iceBonkSettings: sanitizeIceBonkSettings({
        ...this.state.iceBonkSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateIceBonk(profileId: ProfileId, next: IceBonkProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          iceBonk: next,
        },
      },
    };
    this.persist();
  }

  setIceBonkSelections(
    profileId: ProfileId,
    patch: {
      skaterId?: string;
      goalieId?: string;
      arenaId?: string;
      ambienceId?: string;
    }
  ): void {
    const prev = this.state.profiles[profileId].iceBonk;
    const selectedSkaterId =
      patch.skaterId && prev.unlockedSkaterIds.includes(patch.skaterId)
        ? patch.skaterId
        : prev.selectedSkaterId;
    const selectedGoalieId =
      patch.goalieId && prev.unlockedGoalieIds.includes(patch.goalieId)
        ? patch.goalieId
        : prev.selectedGoalieId;
    const selectedArenaId =
      patch.arenaId && ICE_BONK_ARENA_IDS.includes(patch.arenaId)
        ? patch.arenaId
        : prev.selectedArenaId;
    const selectedAmbienceId =
      patch.ambienceId && ICE_BONK_AMBIENCE_IDS.includes(patch.ambienceId)
        ? patch.ambienceId
        : prev.selectedAmbienceId;
    if (
      selectedSkaterId === prev.selectedSkaterId &&
      selectedGoalieId === prev.selectedGoalieId &&
      selectedArenaId === prev.selectedArenaId &&
      selectedAmbienceId === prev.selectedAmbienceId
    ) {
      return;
    }
    this.updateIceBonk(profileId, {
      ...prev,
      selectedSkaterId,
      selectedGoalieId,
      selectedArenaId,
      selectedAmbienceId,
    });
  }

  recordIceBonkMatch(
    profileId: ProfileId,
    opts: {
      mode: 'quick-1p' | 'cup-1p' | 'versus-2p' | 'cpu-demo';
      rule: 'classic' | 'bonk-battle';
      arenaId: string;
      cupRound?: number;
      p1Won: boolean;
      p1Goals: number;
      p2Goals: number;
      p1Bonks: number;
    }
  ): {
    cupStarsEarned: number;
    unlockedNextCupRound: boolean;
    newlyUnlockedSkaters: string[];
    newlyUnlockedGoalies: string[];
    newlyEarnedMilestones: string[];
  } {
    const prev = this.state.profiles[profileId].iceBonk;
    const cleanGoals = Math.max(0, Math.floor(opts.p1Goals));
    const cleanBonks = Math.max(0, Math.floor(opts.p1Bonks));

    const cupStarsByRound = { ...prev.cupStarsByRound };
    let highestCupRound = prev.highestCupRound;
    let cupStarsEarned = 0;

    if (opts.mode === 'cup-1p' && opts.p1Won && typeof opts.cupRound === 'number') {
      const round = Math.max(1, Math.min(TOTAL_ICE_BONK_CUP_ROUNDS, Math.floor(opts.cupRound)));
      const margin = opts.p1Goals - opts.p2Goals;
      cupStarsEarned = margin >= 3 ? 3 : margin >= 1 ? 2 : 1;
      if (cupStarsEarned > (cupStarsByRound[round] ?? 0)) {
        cupStarsByRound[round] = cupStarsEarned;
      }
      if (round < TOTAL_ICE_BONK_CUP_ROUNDS) {
        highestCupRound = Math.max(highestCupRound, round + 1);
      }
    }

    const wonArenaSet = new Set<string>(prev.wonArenaIds);
    if (
      opts.mode !== 'versus-2p' &&
      opts.mode !== 'cpu-demo' &&
      opts.p1Won &&
      ICE_BONK_ARENA_IDS.includes(opts.arenaId)
    ) {
      wonArenaSet.add(opts.arenaId);
    }
    const wonArenaIds = ICE_BONK_ARENA_IDS.filter((id) => wonArenaSet.has(id));

    const milestoneSet = new Set<string>(prev.milestoneIds);
    if (
      opts.mode !== 'versus-2p' &&
      opts.mode !== 'cpu-demo' &&
      opts.p1Won &&
      opts.rule === 'bonk-battle'
    ) {
      milestoneSet.add('first-bonk-win');
    }
    if (opts.mode !== 'versus-2p' && opts.mode !== 'cpu-demo' && cleanGoals >= 3) {
      milestoneSet.add('hat-trick');
    }
    if (opts.mode === 'cup-1p' && opts.p1Won && opts.cupRound === TOTAL_ICE_BONK_CUP_ROUNDS) {
      milestoneSet.add('cup-champion');
    }
    if (opts.mode === 'versus-2p') {
      milestoneSet.add('two-player-match');
    }
    const milestoneIds = ICE_BONK_MILESTONE_IDS.filter((id) => milestoneSet.has(id));
    const newlyEarnedMilestones = milestoneIds.filter((id) => !prev.milestoneIds.includes(id));

    const cupStarSum = Object.values(cupStarsByRound).reduce((sum, n) => sum + n, 0);
    const totalStars = cupStarSum + wonArenaIds.length + milestoneIds.length;
    const { skaters, goalies } = computeIceBonkUnlocks(
      cupStarsByRound,
      totalStars,
      prev.unlockedSkaterIds,
      prev.unlockedGoalieIds
    );
    const newlyUnlockedSkaters = skaters.filter((id) => !prev.unlockedSkaterIds.includes(id));
    const newlyUnlockedGoalies = goalies.filter((id) => !prev.unlockedGoalieIds.includes(id));

    this.updateIceBonk(profileId, {
      ...prev,
      highestCupRound,
      cupStarsByRound,
      wonArenaIds,
      milestoneIds,
      unlockedSkaterIds: skaters,
      unlockedGoalieIds: goalies,
      totalGoals: prev.totalGoals + cleanGoals,
      totalBonks: prev.totalBonks + cleanBonks,
      totalWins: prev.totalWins + (opts.mode !== 'versus-2p' && opts.p1Won ? 1 : 0),
    });

    return {
      cupStarsEarned,
      unlockedNextCupRound: highestCupRound > prev.highestCupRound,
      newlyUnlockedSkaters,
      newlyUnlockedGoalies,
      newlyEarnedMilestones,
    };
  }

  unlockAllIceBonk(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].iceBonk;
    this.updateIceBonk(profileId, {
      ...prev,
      highestCupRound: TOTAL_ICE_BONK_CUP_ROUNDS,
      unlockedSkaterIds: [...ICE_BONK_SKATER_IDS],
      unlockedGoalieIds: [...ICE_BONK_GOALIE_IDS],
    });
  }

  // ---- Cosmo Gulp ----

  setCosmoGulpSettings(patch: Partial<CosmoGulpSettings>): void {
    this.state = {
      ...this.state,
      cosmoGulpSettings: sanitizeCosmoGulpSettings({
        ...this.state.cosmoGulpSettings,
        ...patch,
      }),
    };
    this.persist();
  }

  private updateCosmoGulp(profileId: ProfileId, next: CosmoGulpProgress): void {
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...this.state.profiles[profileId],
          cosmoGulp: next,
        },
      },
    };
    this.persist();
  }

  markCosmoGulpTutorialSeen(profileId: ProfileId, bonusCoins = 0): void {
    const prev = this.state.profiles[profileId].cosmoGulp;
    const reward = !prev.tutorialSeen && bonusCoins > 0 ? Math.floor(bonusCoins) : 0;
    if (prev.tutorialSeen && reward === 0) return;
    this.updateCosmoGulp(profileId, {
      ...prev,
      tutorialSeen: true,
      coinBank: prev.coinBank + reward,
      totalCoinsEarned: prev.totalCoinsEarned + reward,
    });
  }

  setCosmoGulpDifficulty(profileId: ProfileId, difficulty: CosmoGulpDifficulty): void {
    const prev = this.state.profiles[profileId].cosmoGulp;
    if (prev.selectedDifficulty === difficulty) return;
    if (!(VALID_COSMO_GULP_DIFFS as readonly string[]).includes(difficulty)) return;
    this.updateCosmoGulp(profileId, {
      ...prev,
      selectedDifficulty: difficulty,
    });
  }

  setCosmoGulpCosmetics(
    profileId: ProfileId,
    patch: { pilotId?: string; ringId?: string; trailId?: string; vortexId?: string; burstId?: string }
  ): void {
    const prev = this.state.profiles[profileId].cosmoGulp;
    const selectedPilotId =
      patch.pilotId && prev.unlockedPilotIds.includes(patch.pilotId)
        ? patch.pilotId
        : prev.selectedPilotId;
    const selectedRingId =
      patch.ringId && prev.unlockedRingIds.includes(patch.ringId)
        ? patch.ringId
        : prev.selectedRingId;
    const selectedTrailId =
      patch.trailId && prev.unlockedTrailIds.includes(patch.trailId)
        ? patch.trailId
        : prev.selectedTrailId;
    const selectedVortexId =
      patch.vortexId && prev.unlockedVortexIds.includes(patch.vortexId)
        ? patch.vortexId
        : prev.selectedVortexId;
    const selectedBurstId =
      patch.burstId && prev.unlockedBurstIds.includes(patch.burstId)
        ? patch.burstId
        : prev.selectedBurstId;
    if (
      selectedPilotId === prev.selectedPilotId &&
      selectedRingId === prev.selectedRingId &&
      selectedTrailId === prev.selectedTrailId &&
      selectedVortexId === prev.selectedVortexId &&
      selectedBurstId === prev.selectedBurstId
    ) {
      return;
    }
    this.updateCosmoGulp(profileId, {
      ...prev,
      selectedPilotId,
      selectedRingId,
      selectedTrailId,
      selectedVortexId,
      selectedBurstId,
    });
  }

  unlockCosmoGulpCosmetic(
    profileId: ProfileId,
    slot: 'pilot' | 'ring' | 'trail' | 'vortex' | 'burst',
    id: string,
    cost: number
  ): boolean {
    const prev = this.state.profiles[profileId].cosmoGulp;
    const valid =
      slot === 'pilot'
        ? COSMO_GULP_PILOT_IDS
        : slot === 'ring'
          ? COSMO_GULP_RING_IDS
          : slot === 'trail'
            ? COSMO_GULP_TRAIL_IDS
            : slot === 'vortex'
              ? COSMO_GULP_VORTEX_IDS
              : COSMO_GULP_BURST_IDS;
    if (!valid.includes(id)) return false;

    const currentList =
      slot === 'pilot'
        ? prev.unlockedPilotIds
        : slot === 'ring'
          ? prev.unlockedRingIds
          : slot === 'trail'
            ? prev.unlockedTrailIds
            : slot === 'vortex'
              ? prev.unlockedVortexIds
              : prev.unlockedBurstIds;

    if (currentList.includes(id)) {
      this.setCosmoGulpCosmetics(profileId, {
        pilotId: slot === 'pilot' ? id : undefined,
        ringId: slot === 'ring' ? id : undefined,
        trailId: slot === 'trail' ? id : undefined,
        vortexId: slot === 'vortex' ? id : undefined,
        burstId: slot === 'burst' ? id : undefined,
      });
      return true;
    }

    const cleanCost = Math.max(0, Math.floor(cost));
    if (prev.coinBank < cleanCost) return false;

    const nextList = valid.filter((item) => currentList.includes(item) || item === id);
    this.updateCosmoGulp(profileId, {
      ...prev,
      coinBank: prev.coinBank - cleanCost,
      unlockedPilotIds: slot === 'pilot' ? nextList : prev.unlockedPilotIds,
      unlockedRingIds: slot === 'ring' ? nextList : prev.unlockedRingIds,
      unlockedTrailIds: slot === 'trail' ? nextList : prev.unlockedTrailIds,
      unlockedVortexIds: slot === 'vortex' ? nextList : prev.unlockedVortexIds,
      unlockedBurstIds: slot === 'burst' ? nextList : prev.unlockedBurstIds,
      selectedPilotId: slot === 'pilot' ? id : prev.selectedPilotId,
      selectedRingId: slot === 'ring' ? id : prev.selectedRingId,
      selectedTrailId: slot === 'trail' ? id : prev.selectedTrailId,
      selectedVortexId: slot === 'vortex' ? id : prev.selectedVortexId,
      selectedBurstId: slot === 'burst' ? id : prev.selectedBurstId,
    });
    return true;
  }

  recordCosmoGulpRun(
    profileId: ProfileId,
    opts: {
      mode: 'tutorial' | 'campaign' | 'free-sweep' | 'rival-scramble';
      chapterId: string;
      levelId?: number;
      stars: number;
      score: number;
      coinsEarned: number;
      relicsFound: number;
      swallowedCount: number;
      bestCombo: number;
      won: boolean;
    }
  ): {
    isNewHighScore: boolean;
    unlockedNextLevel: boolean;
    unlockedNewPilot: string | null;
  } {
    const prev = this.state.profiles[profileId].cosmoGulp;
    const cleanScore = Math.max(0, Math.floor(opts.score));
    const cleanCoins = Math.max(0, Math.floor(opts.coinsEarned));
    const cleanRelics = Math.max(0, Math.min(3, Math.floor(opts.relicsFound)));
    const cleanSwallowed = Math.max(0, Math.floor(opts.swallowedCount));
    const cleanCombo = Math.max(1, Math.floor(opts.bestCombo));

    const starsByLevel = { ...prev.starsByLevel };
    const highScoresByLevel = { ...prev.highScoresByLevel };
    const relicsByLevel = { ...prev.relicsByLevel };
    let highestUnlockedLevel = prev.highestUnlockedLevel;
    let isNewHighScore = false;
    let unlockedPilotIds = [...prev.unlockedPilotIds];
    let unlockedNewPilot: string | null = null;

    if (
      opts.mode === 'campaign' &&
      typeof opts.levelId === 'number' &&
      opts.levelId >= 1 &&
      opts.levelId <= TOTAL_COSMO_GULP_LEVELS
    ) {
      const lvl = Math.floor(opts.levelId);
      const prevBest = highScoresByLevel[lvl] ?? 0;
      if (cleanScore > prevBest) {
        highScoresByLevel[lvl] = cleanScore;
        isNewHighScore = true;
      }
      if (cleanRelics > (relicsByLevel[lvl] ?? 0)) {
        relicsByLevel[lvl] = cleanRelics;
      }
      const cleanStars = opts.won ? Math.max(1, Math.min(3, Math.floor(opts.stars))) : 0;
      if (cleanStars > (starsByLevel[lvl] ?? 0)) {
        starsByLevel[lvl] = cleanStars;
      }
      if (cleanStars >= 1 && lvl < TOTAL_COSMO_GULP_LEVELS) {
        highestUnlockedLevel = Math.max(highestUnlockedLevel, lvl + 1);
      }
      // Clearing Chapter 5 Finale (level 20) gifts Nova pilot for free!
      if (cleanStars >= 1 && lvl === TOTAL_COSMO_GULP_LEVELS && !unlockedPilotIds.includes('nova')) {
        unlockedPilotIds = COSMO_GULP_PILOT_IDS.filter(
          (id) => unlockedPilotIds.includes(id) || id === 'nova'
        );
        unlockedNewPilot = 'nova';
      }
    }

    const wonRivalSet = new Set<string>(prev.wonRivalChapters);
    if (
      opts.mode === 'rival-scramble' &&
      opts.won &&
      COSMO_GULP_CHAPTER_IDS.includes(opts.chapterId)
    ) {
      wonRivalSet.add(opts.chapterId);
    }
    const wonRivalChapters = COSMO_GULP_CHAPTER_IDS.filter((id) => wonRivalSet.has(id));
    const relicMasterChapters = computeCosmoGulpRelicMasterChapters(
      relicsByLevel,
      prev.relicMasterChapters
    );

    const tutorialSeen = prev.tutorialSeen || opts.mode === 'tutorial';

    this.updateCosmoGulp(profileId, {
      ...prev,
      tutorialSeen,
      highestUnlockedLevel,
      starsByLevel,
      highScoresByLevel,
      relicsByLevel,
      wonRivalChapters,
      relicMasterChapters,
      coinBank: prev.coinBank + cleanCoins,
      totalCoinsEarned: prev.totalCoinsEarned + cleanCoins,
      unlockedPilotIds,
      totalSwallowed: prev.totalSwallowed + cleanSwallowed,
      bestCombo: Math.max(prev.bestCombo, cleanCombo),
    });

    return {
      isNewHighScore,
      unlockedNextLevel: highestUnlockedLevel > prev.highestUnlockedLevel,
      unlockedNewPilot,
    };
  }

  unlockAllCosmoGulp(profileId: ProfileId): void {
    const prev = this.state.profiles[profileId].cosmoGulp;
    this.updateCosmoGulp(profileId, {
      ...prev,
      highestUnlockedLevel: TOTAL_COSMO_GULP_LEVELS,
      unlockedPilotIds: [...COSMO_GULP_PILOT_IDS],
      unlockedRingIds: [...COSMO_GULP_RING_IDS],
      unlockedTrailIds: [...COSMO_GULP_TRAIL_IDS],
      unlockedVortexIds: [...COSMO_GULP_VORTEX_IDS],
      unlockedBurstIds: [...COSMO_GULP_BURST_IDS],
    });
  }

  // ---- New Game Announcements (Per-Profile) ----

  markGameSeen(profileId: ProfileId, gameId: string): void {
    if (!gameId) return;
    const prev = this.state.profiles[profileId];
    const alreadySeen = prev.seenGameIds.includes(gameId);
    const hasDismissed = prev.dismissedAnnouncementIds.includes(gameId);
    if (alreadySeen && !hasDismissed) return;

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...prev,
          seenGameIds: alreadySeen ? prev.seenGameIds : [...prev.seenGameIds, gameId],
          dismissedAnnouncementIds: prev.dismissedAnnouncementIds.filter((id) => id !== gameId),
        },
      },
    };
    this.persist();
  }

  dismissGameAnnouncement(profileId: ProfileId, gameId: string): void {
    if (!gameId) return;
    const prev = this.state.profiles[profileId];
    if (prev.dismissedAnnouncementIds.includes(gameId)) return;

    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: {
          ...prev,
          dismissedAnnouncementIds: [...prev.dismissedAnnouncementIds, gameId],
        },
      },
    };
    this.persist();
  }

  resetProfile(profileId: ProfileId): void {
    this.explicitReset = true;
    this.hydrated = true;
    this.hadLoadEmptyOrCorrupt = false;
    this.state = {
      ...this.state,
      profiles: {
        ...this.state.profiles,
        [profileId]: createDefaultProfileData(profileId),
      },
    };
    this.persist();
  }
}

function getBrowserStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function getDefaultBrowserBackup(): StorageBackupAdapter | null {
  try {
    if (typeof window !== 'undefined') {
      return createBrowserBackupAdapter();
    }
  } catch {
    return null;
  }
  return null;
}

export const appStore = new AppStore();
