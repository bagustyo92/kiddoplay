export type ProfileId = 'dino' | 'bunny' | 'fox';

export interface ProfileDef {
  id: ProfileId;
  label: string;
  color: string;
  softBg: string;
  borderColor: string;
}

export interface SnakeProgress {
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  highScoresByLevel: Record<number, number>;
  selectedSkinId: string;
  selectedHatId: string;
}

export interface RollProgress {
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  highScoresByLevel: Record<number, number>;
  coinBank: number;
  totalCoinsEarned: number;
  unlockedSkinIds: string[];
  selectedSkinId: string;
}

export interface StarPopProgress {
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  highScoresByLevel: Record<number, number>;
  selectedShipId: string;
  selectedShotId: string;
}

export type JellyBlocksMode = 'falling' | 'placement';

export interface JellyBlocksProgress {
  bestScoreFalling: number;
  bestScorePlacement: number;
  starsFalling: number;
  starsPlacement: number;
}

export type TinyTurboDifficulty = 'toddler' | 'arcade' | 'pro';

export interface TinyTurboProgress {
  highestUnlockedLevel: number;
  starsByLevel: Record<number, number>;
  /** Best coins collected per stage */
  highScoresByLevel: Record<number, number>;
  coinBank: number;
  totalCoinsEarned: number;
  unlockedCarIds: string[];
  selectedCarId: string;
  selectedPaintId: string;
  selectedTrailId: string;
}

export type MathPlaySkillId =
  | 'counting'
  | 'compare'
  | 'addition'
  | 'subtraction'
  | 'sequence'
  | 'tracing';

export type MathPlayVoiceLang = 'id' | 'en' | 'off';

export type MathPlayBackdropId = 'meadow' | 'ocean' | 'space';

export interface MathPlayStickerPlacement {
  instanceId: string;
  stickerId: string;
  backdropId: MathPlayBackdropId;
  xPct: number;
  yPct: number;
}

export interface MathPlaySkillStats {
  answered: number;
  firstTryCorrect: number;
}

export interface MathPlayProgress {
  /** Highest stage unlocked per world (1..6 -> 1..5). Every world starts at stage 1 unlocked. */
  unlockedStageByWorld: Record<number, number>;
  /** Stage ID (1..30) -> stars (1..3) */
  starsByStage: Record<number, number>;
  unlockedStickerIds: string[];
  stickerPlacements: MathPlayStickerPlacement[];
  /** Child's optional ✏️ Pick & Trace toggle for Worlds 1–5 */
  pickAndTraceEnabled: boolean;
  /** Per-skill practice stats for Parent Gate Mini Report Card */
  statsBySkill: Record<MathPlaySkillId, MathPlaySkillStats>;
  totalEggsHatched: number;
  /** Newly hatched sticker IDs not yet viewed in Sticker World */
  unseenStickerIds: string[];
}

export interface MathPlaySettings {
  voiceLang: MathPlayVoiceLang;
  maxNumber: 5 | 10;
  allowWritingToggle: boolean;
}

export interface MazeTalesProgress {
  /** Highest unlocked episode (1..5) per chapter (1..8). All 8 chapters start with episode 1 unlocked. */
  unlockedEpisodeByChapter: Record<number, number>;
  /** Level ID (1..40) -> best stars (1..3) */
  starsByLevel: Record<number, number>;
  /** Unlocked chapter gift hat IDs */
  unlockedHatIds: string[];
  /** Currently equipped hat ID ('none' or an unlocked hat ID) */
  selectedHatId: string;
  /** Whether the on-screen D-Pad is shown during Maze Tales gameplay */
  dpadEnabled: boolean;
}

export type PixelPalsPowerUpKind = 'bucket' | 'row' | 'bomb' | 'rainbow';

export interface PixelPalsSnapshot {
  levelId: number;
  painted: string;
  stage: 1 | 2;
  selectedColor: number;
  streak: number;
  bestStreak: number;
  cellPoints: number;
  colorClearPoints: number;
  sparklePoints: number;
  sparkleFound: number[];
  mistakes: number;
  magnifierUses: number;
  comboMeter: number;
  powerUps: PixelPalsPowerUpKind[];
  elapsed: number;
  mysteryRevealed: boolean;
  rngState: number;
}

export interface PixelPalsProgress {
  /** Highest unlocked level (1..36). Level 1 starts unlocked. */
  highestUnlockedLevel: number;
  /** Level ID (1..36) -> best stars (1..3) */
  starsByLevel: Record<number, number>;
  /** Level ID (1..36) -> personal best score */
  bestScoreByLevel: Record<number, number>;
  /** Level ID (1..36) -> personal best completion time in seconds */
  bestTimeByLevel: Record<number, number>;
  /** In-progress picture snapshots keyed by level ID */
  snapshotsByLevel: Record<number, PixelPalsSnapshot>;
  /** Unlocked paint effect IDs ('classic' unlocked by default) */
  unlockedEffectIds: string[];
  /** Selected paint effect ID */
  selectedEffectId: string;
}

export type MagicTraceTrackWidth = 'toddler' | 'standard';

export interface MagicTraceUnlockReward {
  kind: 'brush' | 'guide';
  id: string;
}

export interface MagicTraceProgress {
  /** Unique completed sheet IDs (up to 114) */
  completedSheetIds: string[];
  /** Total completions including replays (drives chest cadence & engagement) */
  totalCompletions: number;
  /** Counter toward next Surprise Chest (0..3; triggers at 4 and resets to 0) */
  chestProgress: number;
  /** Unlocked Magic Brush IDs ('rainbow' unlocked by default) */
  unlockedBrushIds: string[];
  /** Currently equipped Magic Brush ID */
  selectedBrushId: string;
  /** Unlocked Character Guide IDs ('star' unlocked by default) */
  unlockedGuideIds: string[];
  /** Currently equipped Character Guide ID */
  selectedGuideId: string;
  /** Newly earned sticker sheet IDs not yet viewed in Living Sticker Album */
  unseenStickerIds: string[];
}

export type LogicWorldId =
  | 'numbers'
  | 'letters'
  | 'colors'
  | 'shapes'
  | 'logic'
  | 'art'
  | 'music'
  | 'nature'
  | 'countries';

export type LogicLabelLang = 'id' | 'en' | 'off';

export interface LogicIslandPlacement {
  instanceId: string;
  toyId: string;
  xPct: number;
  yPct: number;
}

export interface LogicWorldStats {
  answered: number;
  firstTryCorrect: number;
}

export interface LogicLandProgress {
  /** Highest unlocked stage (1..10) per world. All 9 worlds start at 1 unlocked. */
  unlockedStageByWorld: Record<LogicWorldId, number>;
  /** Stage ID (1..90) -> best stars (1..3) */
  starsByStage: Record<number, number>;
  /** Per-world practice stats for Parent Gate 9-World Mini Report Card */
  statsByWorld: Record<LogicWorldId, LogicWorldStats>;
  /** Unlocked Wonder Island interactive toy IDs (up to 36) */
  unlockedToyIds: string[];
  /** Newly unlocked toys not yet viewed in Wonder Island */
  unseenToyIds: string[];
  /** Placed interactive toys on Wonder Island */
  islandPlacements: LogicIslandPlacement[];
  /** Unlocked achievement IDs */
  unlockedAchievementIds: string[];
  /** Newly unlocked achievements not yet viewed in Trophy Room */
  unseenAchievementIds: string[];
  /** Total stage completions (including Mix & replays) */
  totalStagesCompleted: number;
  /** Total Mix Adventure completions */
  mixCompletedCount: number;
  /** Counter toward next Wonder Island Surprise Chest (0..1; triggers at 2) */
  chestProgress: number;
  /** Current consecutive first-try correct answers */
  currentFirstTryStreak: number;
  /** All-time best first-try streak */
  bestFirstTryStreak: number;
}

export interface LogicLandSettings {
  labelLang: LogicLabelLang;
  toddlerAssist: boolean;
  bgmEnabled: boolean;
}

export type PetId = 'mochi' | 'bobo' | 'lulu' | 'pipi' | 'koko' | 'dodo';

export type PetStationId = 'bath' | 'bento' | 'care' | 'play';

export type PetLabelLang = 'off' | 'id' | 'en';

export type PetAccessorySlot = 'hat' | 'face' | 'neck';

export interface PetEquippedAccessories {
  hat: string | null;
  face: string | null;
  neck: string | null;
}

export interface PetPhotoEntry {
  id: string;
  petId: PetId;
  station: PetStationId;
  dataUrl: string;
  createdAt: number;
}

export interface PetPalsProgress {
  selectedPetId: PetId;
  unlockedPetIds: PetId[];
  /** Pet ID -> best care stars earned for that pet (0..3; 18 stars total on Hub card) */
  starsByPet: Record<PetId, number>;
  /** Total care stars earned across all cycles (unlocks Lulu, Pipi, Koko, Dodo) */
  totalStarsEarned: number;
  /** Total completed full care celebrations */
  totalCareCycles: number;
  unlockedAccessoryIds: string[];
  unseenAccessoryIds: string[];
  equippedByPet: Record<PetId, PetEquippedAccessories>;
  /** Local in-game Polaroid Canvas snapshots (max 18) */
  photos: PetPhotoEntry[];
}

export interface PetPalsSettings {
  labelLang: PetLabelLang;
  bgmEnabled: boolean;
}

export type TankRoyaleId = 'scout' | 'frosty' | 'blazer' | 'boing' | 'volt' | 'nova';

export type TankRoyaleUpgradeKey = 'cannon' | 'armor' | 'engine' | 'radar';

export interface TankRoyaleProgress {
  /** Highest unlocked campaign stage (1..20). Starts at 1. */
  highestUnlockedStage: number;
  /** Stage ID (1..20) -> best stars (1..3); 60 ★ total on Hub card */
  starsByStage: Record<number, number>;
  /** Spendable points earned from hits & wins */
  pointBank: number;
  /** Lifetime total points earned */
  totalPointsEarned: number;
  /** Unlocked tank chassis IDs (default ['scout']) */
  unlockedTankIds: TankRoyaleId[];
  /** Currently equipped tank chassis (default 'scout') */
  selectedTankId: TankRoyaleId;
  /** Selected paint skin ID (default 'cobalt') */
  selectedSkinId: string;
  /** Global garage upgrades (each 1..5, default 1) */
  globalUpgrades: Record<TankRoyaleUpgradeKey, number>;
  /** Per-tank special weapon upgrade level (1..5, default 1) */
  specialLevelByTank: Record<TankRoyaleId, number>;
  /** Best wave reached in Expedition (Long-Run) mode */
  bestExpeditionWave: number;
  /** Total enemy tanks eliminated across all modes */
  totalKOs: number;
  /** Whether the camera & aiming gesture tutorial has been seen */
  cameraTutorialSeen: boolean;
}

export interface TankRoyaleSettings {
  /** Extended trajectory preview for younger players. Default false. */
  easyAim: boolean;
  /** Procedural adventure battle music. Default true. */
  bgmEnabled: boolean;
}

export type DiscoveryZoneId = 'human-body' | 'solar-system' | 'space-station' | 'construction';

export type DiscoveryAvatarGender = 'boy' | 'girl';

export type DiscoveryLabelLang = 'id' | 'en' | 'off';

export type DiscoveryCosmeticSlot = 'head' | 'outfit' | 'buddy' | 'vehiclePaint';

export interface DiscoveryEquippedCosmetics {
  head: string;
  outfit: string;
  buddy: string;
  vehiclePaint: string;
}

export interface DiscoveryWorldProgress {
  avatarGender: DiscoveryAvatarGender;
  earnedStarIds: string[];
  unlockedCosmeticIds: string[];
  unseenExperimentIds: string[];
  unseenCosmeticIds: string[];
  equipped: DiscoveryEquippedCosmetics;
  completedProjects: string[];
}

export interface DiscoveryWorldSettings {
  labelLang: DiscoveryLabelLang;
  bgmEnabled: boolean;
  toddlerAssist: boolean;
}

export type BrickBlitzMode = 'campaign' | 'ironman';

export interface BrickBlitzRunCheckpoint {
  mode: BrickBlitzMode;
  segmentIndex: number;
  levelInSegment: number;
  hearts: number;
  score: number;
  streak: number;
  nextLaunchBalls: number;
  bricksBrokenInRun: number;
  peakBallsInRun: number;
  levelsClearedInRun: number;
}

export interface BrickBlitzProgress {
  /** Highest unlocked segment (1..8). Segment 1 starts unlocked. */
  highestUnlockedSegment: number;
  /** Level ID (1..80) -> best stars earned (1..3); 240 stars total on Hub card */
  starsByLevel: Record<number, number>;
  /** Segment number (1..8) -> best campaign gauntlet score */
  bestScoreBySegment: Record<number, number>;
  bestCampaignScore: number;
  /** Highest level reached (0..80) in Ironman 1-heart mode */
  bestIronmanLevel: number;
  bestIronmanScore: number;
  maxSimultaneousBalls: number;
  totalBricksSmashed: number;
  unlockedPaddleIds: string[];
  selectedPaddleId: string;
  unlockedTrailIds: string[];
  selectedTrailId: string;
  /** Saved strictly at inter-level break screen; null during live play */
  checkpoint: BrickBlitzRunCheckpoint | null;
}

export interface BrickBlitzSettings {
  /** Wider paddle, gentler speed, debuffs off, longer aim line. Default false. */
  kidsAssist: boolean;
  /** Procedural segment and per-level BGM. Default true. */
  bgmEnabled: boolean;
}

export interface IceBonkProgress {
  /** Highest unlocked Cup round (1..5). Round 1 starts unlocked. */
  highestCupRound: number;
  /** Cup round (1..5) -> best stars earned (1..3); up to 15 Cup stars */
  cupStarsByRound: Record<number, number>;
  /** Arena IDs won at least once in 1P (up to 5 Arena Mastery stars) */
  wonArenaIds: string[];
  /** Fun milestone IDs achieved (up to 4 Milestone stars; 24 total on Hub) */
  milestoneIds: string[];
  unlockedSkaterIds: string[];
  unlockedGoalieIds: string[];
  selectedSkaterId: string;
  selectedGoalieId: string;
  selectedArenaId: string;
  selectedAmbienceId: string;
  totalGoals: number;
  totalBonks: number;
  totalWins: number;
}

export interface IceBonkSettings {
  /** 1-finger drag-to-skate + gentle goal aim assist. Default false. */
  kidsAssist: boolean;
  /** Arena procedural BGM and ambience beds. Default true. */
  bgmEnabled: boolean;
}

export type CosmoGulpDifficulty = 'cozy' | 'arcade' | 'turbo';

export interface CosmoGulpProgress {
  tutorialSeen: boolean;
  /** Highest unlocked campaign part (1..20). Level 1 starts unlocked. */
  highestUnlockedLevel: number;
  /** Campaign level (1..20) -> best stars earned (1..3); up to 60 Campaign stars */
  starsByLevel: Record<number, number>;
  /** Campaign level (1..20) -> best score */
  highScoresByLevel: Record<number, number>;
  /** Campaign level (1..20) -> max Golden Relics found (0..3) */
  relicsByLevel: Record<number, number>;
  /** Chapter IDs won in Rival Scramble mode (up to 5 stars) */
  wonRivalChapters: string[];
  /** Chapter IDs with >= 9 Golden Relics found across its 4 parts (up to 5 stars) */
  relicMasterChapters: string[];
  coinBank: number;
  totalCoinsEarned: number;
  unlockedPilotIds: string[];
  unlockedRingIds: string[];
  unlockedTrailIds: string[];
  unlockedVortexIds: string[];
  unlockedBurstIds: string[];
  selectedPilotId: string;
  selectedRingId: string;
  selectedTrailId: string;
  selectedVortexId: string;
  selectedBurstId: string;
  selectedDifficulty: CosmoGulpDifficulty;
  totalSwallowed: number;
  bestCombo: number;
}

export interface CosmoGulpSettings {
  /** Friendly toddler mode: wider edge magnet, relaxed untimed play, automatic Surge. Default true. */
  kidsAssist: boolean;
  /** Chapter adaptive procedural BGM and ambience beds. Default true. */
  bgmEnabled: boolean;
}

export interface ProfileData {
  id: ProfileId;
  /** Game IDs this profile has already opened (drives automatic New Game announcements) */
  seenGameIds: string[];
  /** Game IDs whose top Hub announcement banner was dismissed by this profile */
  dismissedAnnouncementIds: string[];
  snake: SnakeProgress;
  roll: RollProgress;
  starPop: StarPopProgress;
  jellyBlocks: JellyBlocksProgress;
  turbo: TinyTurboProgress;
  mathPlay: MathPlayProgress;
  mazeTales: MazeTalesProgress;
  pixelPals: PixelPalsProgress;
  magicTrace: MagicTraceProgress;
  logicLand: LogicLandProgress;
  petPals: PetPalsProgress;
  tankRoyale: TankRoyaleProgress;
  discoveryWorld: DiscoveryWorldProgress;
  brickBlitz: BrickBlitzProgress;
  iceBonk: IceBonkProgress;
  cosmoGulp: CosmoGulpProgress;
}

export interface AudioSettings {
  muted: boolean;
  sfxEnabled: boolean;
  musicEnabled: boolean;
}

export interface AppStorageState {
  version: number;
  activeProfileId: ProfileId | null;
  audio: AudioSettings;
  starPopToddlerMode: boolean;
  /** Tiny Turbo difficulty tier ('toddler' | 'arcade' | 'pro'). Default 'arcade'. */
  tinyTurboDifficulty: TinyTurboDifficulty;
  /** Legacy mirror of tinyTurboDifficulty === 'toddler'. */
  tinyTurboToddlerAssist: boolean;
  /** Math Play global parent-configurable settings */
  mathPlaySettings: MathPlaySettings;
  /** Maze Tales Toddler Assist (auto-peek butterfly hint + 40% slower sleepy guards). Default true. */
  mazeTalesToddlerAssist: boolean;
  /** Maze Tales Compact Mazes (caps grid at 7x7 for ages 2-3). Default false. */
  mazeTalesCompactMazes: boolean;
  /** Maze Tales adaptive procedural story music. Default true. */
  mazeTalesStoryMusic: boolean;
  /** Maze Tales Peaceful Mode (disables Pac-Man chasers for youngest toddlers). Default false. */
  mazeTalesPeacefulMode: boolean;
  /** Pixel Pals Hint Tint on unpainted cells (non-reader color helper). Default true. */
  pixelPalsHintTint: boolean;
  /** Pixel Pals lo-fi chiptune world music. Default true. */
  pixelPalsWorldMusic: boolean;
  /** Pixel Pals auto-highlight idle hint after ~8s. Default true. */
  pixelPalsAutoHint: boolean;
  /** Magic Trace corridor width ('toddler' wide vs 'standard' tighter). Default 'toddler'. */
  magicTraceTrackWidth: MagicTraceTrackWidth;
  /** Logic Land global parent-configurable settings */
  logicLandSettings: LogicLandSettings;
  /** Pet Pals global parent-configurable settings */
  petPalsSettings: PetPalsSettings;
  /** Tank Royale global parent-configurable settings */
  tankRoyaleSettings: TankRoyaleSettings;
  /** Discovery World global parent-configurable settings */
  discoveryWorldSettings: DiscoveryWorldSettings;
  /** Brick Blitz global parent-configurable settings */
  brickBlitzSettings: BrickBlitzSettings;
  /** Ice Bonk global parent-configurable settings */
  iceBonkSettings: IceBonkSettings;
  /** Cosmo Gulp global parent-configurable settings */
  cosmoGulpSettings: CosmoGulpSettings;
  profiles: Record<ProfileId, ProfileData>;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface MiniGameHandle {
  unmount(): void;
  refresh?(): void;
}

export interface MiniGameContext {
  container: HTMLElement;
  profileId: ProfileId;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export interface MiniGameDefinition {
  id: string;
  title: string;
  accentColor: string;
  cardGradient: string;
  getStarsSummary: (profile: ProfileData) => { earned: number; total: number };
  renderCardArtSvg: () => string;
  mount: (ctx: MiniGameContext) => MiniGameHandle;
}
