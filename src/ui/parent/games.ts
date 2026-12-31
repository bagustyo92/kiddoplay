import { audioManager } from '../../core/audio';
import {
  BRICK_BLITZ_SEGMENT_PADDLES,
  BRICK_BLITZ_TRAIL_MILESTONES,
  COSMO_GULP_PILOT_IDS,
  COSMO_GULP_RING_IDS,
  COSMO_GULP_TRAIL_IDS,
  DISCOVERY_STAR_MILESTONE_COSMETICS,
  ICE_BONK_GOALIE_IDS,
  ICE_BONK_SKATER_IDS,
  LOGIC_WORLD_IDS,
  PET_IDS,
  TANK_ROYALE_IDS,
  TOTAL_COSMO_GULP_LEVELS,
  TOTAL_ICE_BONK_CUP_ROUNDS,
  appStore,
} from '../../core/storage';
import type {
  AppStorageState,
  LogicWorldId,
  MathPlaySkillId,
  ProfileData,
  ProfileId,
} from '../../core/types';
import { TOTAL_SEGMENTS } from '../../games/brick-blitz/types';
import type { ChoiceOption, ChoiceSetting, GamePanelDef, GameTotals, Unlock } from './types';

const MATH_WORLDS = 6;
const MATH_STAGES_PER_WORLD = 5;
const MAZE_CHAPTERS = 8;
const MAZE_EPISODES_PER_CHAPTER = 5;
const LOGIC_STAGES_PER_WORLD = 10;

const LOGIC_WORLDS: ReadonlyArray<{ id: LogicWorldId; label: string }> = [
  { id: 'numbers', label: 'Numbers' },
  { id: 'letters', label: 'Letters' },
  { id: 'colors', label: 'Colors' },
  { id: 'shapes', label: 'Shapes' },
  { id: 'logic', label: 'Logic' },
  { id: 'art', label: 'Art' },
  { id: 'music', label: 'Music' },
  { id: 'nature', label: 'Nature' },
  { id: 'countries', label: 'Countries' },
];

const MATH_SKILLS: ReadonlyArray<{ id: MathPlaySkillId; label: string }> = [
  { id: 'counting', label: 'Counting' },
  { id: 'compare', label: 'Comparing' },
  { id: 'addition', label: 'Addition' },
  { id: 'subtraction', label: 'Subtraction' },
  { id: 'sequence', label: 'Sequences' },
  { id: 'tracing', label: 'Writing 0 to 10' },
];

const LABEL_LANGUAGES = [
  { value: 'id', label: 'ID', spoken: 'Indonesian' },
  { value: 'en', label: 'EN', spoken: 'English' },
  { value: 'off', label: 'Icons only' },
] as const;

const sound = {
  powerUp: () => audioManager.playPowerUp(),
  capsule: () => audioManager.playCapsulePop(),
  pinata: () => audioManager.playPinataBurst(),
  achievement: () => audioManager.playAchievementUnlock(),
};

/** Types the option values for the store call, then hides them behind plain strings. */
function choice<T extends string>(def: {
  id: string;
  label: string;
  hint?: string;
  options: ReadonlyArray<ChoiceOption & { value: T }>;
  read: (state: AppStorageState) => T;
  write: (value: T) => void;
}): ChoiceSetting {
  return {
    ...def,
    kind: 'choice',
    write: (value) => {
      const option = def.options.find((candidate) => candidate.value === value);
      if (option) def.write(option.value);
    },
  };
}

const total = (map: Readonly<Record<string, number>>): number =>
  Object.values(map).reduce((sum, n) => sum + n, 0);

const count = (map: Readonly<Record<string, number>>): number => Object.keys(map).length;

const outOf = (have: number, all: number): string => `${Math.min(have, all)} of ${all}`;

const hasAll = (have: readonly string[], all: readonly string[]): boolean =>
  all.every((id) => have.includes(id));

function stageUnlocks(
  worldStarts: readonly number[],
  lastStage: number,
  highest: (progress: ProfileData) => number,
  open: (profileId: ProfileId, stage: number) => void
): Unlock[] {
  const upTo = (stage: number, label: string, detail?: string): Unlock => ({
    label,
    detail,
    isDone: (progress) => highest(progress) >= stage,
    run: (profileId) => {
      open(profileId, stage);
      sound.powerUp();
    },
  });
  return [
    ...worldStarts.map((stage, i) => upTo(stage, `World ${i + 2}`, `Stages 1 to ${stage}`)),
    upTo(lastStage, `All ${lastStage} stages`),
  ];
}

/** One definition per game. Key order does not matter; the rail follows SHELVES. */
export function createGamePanels(totals: GameTotals): Readonly<Record<string, GamePanelDef>> {
  const mathStickers = totals.allMathStickerIds.length || 36;
  const mazeHats = totals.allMazeHatIds.length || 8;
  const mazeEpisodes = MAZE_CHAPTERS * MAZE_EPISODES_PER_CHAPTER;
  const mathStages = MATH_WORLDS * MATH_STAGES_PER_WORLD;
  const pixelBrushes = totals.allPixelEffectIds.length || 6;
  const traceBrushes = totals.allMagicTraceBrushIds.length || 8;
  const traceGuides = totals.allMagicTraceGuideIds.length || 6;
  const logicToys = totals.allLogicLandToyIds.length || 36;
  const petOutfits = totals.allPetAccessoryIds.length || 16;
  const discoveryStars = totals.allDiscoveryStarIds.length || 24;
  const brickTrailIds = BRICK_BLITZ_TRAIL_MILESTONES.map((milestone) => milestone.id);

  return {
    'snake-journey': {
      settings: [],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(p.snake.highestUnlockedLevel, totals.totalSnakeLevels),
        },
      ],
      unlocks: stageUnlocks(
        [3, 5, 7],
        totals.totalSnakeLevels,
        (p) => p.snake.highestUnlockedLevel,
        (id, stage) => appStore.unlockSnakeLevelsUpTo(id, stage, totals.totalSnakeLevels)
      ),
    },

    'star-pop': {
      settings: [
        {
          kind: 'switch',
          id: 'starpop-toddler',
          label: 'Toddler mode',
          hint: 'Hearts never run out.',
          read: (s) => s.starPopToddlerMode,
          write: (on) => appStore.setStarPopToddlerMode(on),
        },
      ],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(p.starPop.highestUnlockedLevel, totals.totalStarPopLevels),
        },
      ],
      unlocks: stageUnlocks(
        [5, 9, 13, 17],
        totals.totalStarPopLevels,
        (p) => p.starPop.highestUnlockedLevel,
        (id, stage) => appStore.unlockStarPopLevelsUpTo(id, stage, totals.totalStarPopLevels)
      ),
    },

    'bouncy-roll': {
      settings: [],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(p.roll.highestUnlockedLevel, totals.totalRollLevels),
        },
        {
          label: 'Ball skins',
          read: (p) => outOf(p.roll.unlockedSkinIds.length, totals.allRollSkinIds.length),
        },
      ],
      unlocks: [
        ...stageUnlocks(
          [5, 9, 13, 17, 21],
          totals.totalRollLevels,
          (p) => p.roll.highestUnlockedLevel,
          (id, stage) => appStore.unlockRollLevelsUpTo(id, stage, totals.totalRollLevels)
        ),
        {
          label: `All ${totals.allRollSkinIds.length} ball skins`,
          isDone: (p) => hasAll(p.roll.unlockedSkinIds, totals.allRollSkinIds),
          run: (id) => {
            appStore.unlockAllRollSkins(id, totals.allRollSkinIds);
            sound.capsule();
          },
        },
      ],
    },

    'tiny-turbo': {
      settings: [
        choice({
          id: 'turbo-difficulty',
          label: 'Difficulty',
          options: [
            {
              value: 'toddler',
              label: 'Toddler',
              hint: 'Slower rivals, no cliffs, and any finish opens the next stage.',
            },
            {
              value: 'arcade',
              label: 'Arcade',
              hint: 'Faster rivals and cliffs. Needs a top 3 finish, or 1st against a boss.',
            },
            {
              value: 'pro',
              label: 'Pro',
              hint: 'Fastest rivals. Hold to speed up, and finish as high as in Arcade.',
            },
          ],
          read: (s) => s.tinyTurboDifficulty,
          write: (tier) => appStore.setTinyTurboDifficulty(tier),
        }),
      ],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(p.turbo.highestUnlockedLevel, totals.totalTurboLevels),
        },
        {
          label: 'Cars',
          read: (p) => outOf(p.turbo.unlockedCarIds.length, totals.allTurboCarIds.length),
        },
      ],
      unlocks: [
        ...stageUnlocks(
          [5, 9, 13],
          totals.totalTurboLevels,
          (p) => p.turbo.highestUnlockedLevel,
          (id, stage) => appStore.unlockTurboLevelsUpTo(id, stage, totals.totalTurboLevels)
        ),
        {
          label: `All ${totals.allTurboCarIds.length} cars`,
          isDone: (p) => hasAll(p.turbo.unlockedCarIds, totals.allTurboCarIds),
          run: (id) => {
            appStore.unlockAllTurboCars(id, totals.allTurboCarIds);
            sound.capsule();
          },
        },
      ],
    },

    'tank-royale': {
      settings: [
        {
          kind: 'switch',
          id: 'tank-easy-aim',
          label: 'Easy aim',
          hint: 'Shows more of the path a shot will take.',
          read: (s) => s.tankRoyaleSettings.easyAim,
          write: (on) => appStore.setTankRoyaleSettings({ easyAim: on }),
        },
        {
          kind: 'switch',
          id: 'tank-music',
          label: 'Background music',
          read: (s) => s.tankRoyaleSettings.bgmEnabled,
          write: (on) => appStore.setTankRoyaleSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(p.tankRoyale.highestUnlockedStage, totals.totalTankRoyaleStages),
        },
        {
          label: 'Tanks',
          read: (p) => outOf(p.tankRoyale.unlockedTankIds.length, TANK_ROYALE_IDS.length),
        },
      ],
      unlocks: [
        {
          label: `All ${totals.totalTankRoyaleStages} stages and ${TANK_ROYALE_IDS.length} tanks`,
          isDone: (p) =>
            p.tankRoyale.highestUnlockedStage >= totals.totalTankRoyaleStages &&
            hasAll(p.tankRoyale.unlockedTankIds, TANK_ROYALE_IDS),
          run: (id) => {
            appStore.unlockAllTankRoyale(id, totals.totalTankRoyaleStages);
            sound.achievement();
          },
        },
      ],
    },

    'brick-blitz': {
      settings: [
        {
          kind: 'switch',
          id: 'brick-assist',
          label: 'Kids assist',
          hint: 'Wider paddle, slower ball, and no harmful drops.',
          read: (s) => s.brickBlitzSettings.kidsAssist,
          write: (on) => appStore.setBrickBlitzSettings({ kidsAssist: on }),
        },
        {
          kind: 'switch',
          id: 'brick-music',
          label: 'Background music',
          read: (s) => s.brickBlitzSettings.bgmEnabled,
          write: (on) => appStore.setBrickBlitzSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Segments open',
          read: (p) => outOf(p.brickBlitz.highestUnlockedSegment, TOTAL_SEGMENTS),
        },
        {
          label: 'Paddles',
          read: (p) =>
            outOf(p.brickBlitz.unlockedPaddleIds.length, BRICK_BLITZ_SEGMENT_PADDLES.length),
        },
        {
          label: 'Ball trails',
          read: (p) => outOf(p.brickBlitz.unlockedTrailIds.length, brickTrailIds.length),
        },
      ],
      unlocks: [
        {
          label: `All ${TOTAL_SEGMENTS} segments, paddles and ball trails`,
          isDone: (p) =>
            p.brickBlitz.highestUnlockedSegment >= TOTAL_SEGMENTS &&
            hasAll(p.brickBlitz.unlockedPaddleIds, BRICK_BLITZ_SEGMENT_PADDLES) &&
            hasAll(p.brickBlitz.unlockedTrailIds, brickTrailIds),
          run: (id) => {
            appStore.unlockAllBrickBlitz(id);
            sound.powerUp();
          },
        },
      ],
    },

    'ice-bonk': {
      settings: [
        {
          kind: 'switch',
          id: 'ice-bonk-assist',
          label: 'Kids assist',
          hint: 'Drag with one finger to skate, with gentle goal aim help.',
          read: (s) => s.iceBonkSettings.kidsAssist,
          write: (on) => appStore.setIceBonkSettings({ kidsAssist: on }),
        },
        {
          kind: 'switch',
          id: 'ice-bonk-music',
          label: 'Arena music',
          read: (s) => s.iceBonkSettings.bgmEnabled,
          write: (on) => appStore.setIceBonkSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Cup rounds open',
          read: (p) => outOf(p.iceBonk.highestCupRound, TOTAL_ICE_BONK_CUP_ROUNDS),
        },
        {
          label: 'Skaters',
          read: (p) => outOf(p.iceBonk.unlockedSkaterIds.length, ICE_BONK_SKATER_IDS.length),
        },
        {
          label: 'Goalies',
          read: (p) => outOf(p.iceBonk.unlockedGoalieIds.length, ICE_BONK_GOALIE_IDS.length),
        },
      ],
      unlocks: [
        {
          label: `All ${TOTAL_ICE_BONK_CUP_ROUNDS} cup rounds, skaters and goalies`,
          isDone: (p) =>
            p.iceBonk.highestCupRound >= TOTAL_ICE_BONK_CUP_ROUNDS &&
            hasAll(p.iceBonk.unlockedSkaterIds, ICE_BONK_SKATER_IDS) &&
            hasAll(p.iceBonk.unlockedGoalieIds, ICE_BONK_GOALIE_IDS),
          run: (id) => {
            appStore.unlockAllIceBonk(id);
            sound.powerUp();
          },
        },
      ],
    },

    'cosmo-gulp': {
      settings: [
        {
          kind: 'switch',
          id: 'cosmo-gulp-assist',
          label: 'Kids assist',
          hint: 'Wider edge magnet, untimed cozy stages, and automatic Magnet Surge.',
          read: (s) => s.cosmoGulpSettings.kidsAssist,
          write: (on) => appStore.setCosmoGulpSettings({ kidsAssist: on }),
        },
        {
          kind: 'switch',
          id: 'cosmo-gulp-music',
          label: 'Chapter music',
          read: (s) => s.cosmoGulpSettings.bgmEnabled,
          write: (on) => appStore.setCosmoGulpSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Parts open',
          read: (p) => outOf(p.cosmoGulp.highestUnlockedLevel, TOTAL_COSMO_GULP_LEVELS),
        },
        {
          label: 'Pilots',
          read: (p) => outOf(p.cosmoGulp.unlockedPilotIds.length, COSMO_GULP_PILOT_IDS.length),
        },
        {
          label: 'Rings',
          read: (p) => outOf(p.cosmoGulp.unlockedRingIds.length, COSMO_GULP_RING_IDS.length),
        },
        {
          label: 'Trails',
          read: (p) => outOf(p.cosmoGulp.unlockedTrailIds.length, COSMO_GULP_TRAIL_IDS.length),
        },
      ],
      unlocks: [
        {
          label: `All ${TOTAL_COSMO_GULP_LEVELS} parts and Alien Hangar items`,
          isDone: (p) =>
            p.cosmoGulp.highestUnlockedLevel >= TOTAL_COSMO_GULP_LEVELS &&
            hasAll(p.cosmoGulp.unlockedPilotIds, COSMO_GULP_PILOT_IDS) &&
            hasAll(p.cosmoGulp.unlockedRingIds, COSMO_GULP_RING_IDS) &&
            hasAll(p.cosmoGulp.unlockedTrailIds, COSMO_GULP_TRAIL_IDS),
          run: (id) => {
            appStore.unlockAllCosmoGulp(id);
            sound.powerUp();
          },
        },
      ],
    },

    'jelly-blocks': {
      settings: [],
      facts: [
        {
          label: 'Best score, falling',
          read: (p) => String(p.jellyBlocks.bestScoreFalling),
        },
        {
          label: 'Best score, placement',
          read: (p) => String(p.jellyBlocks.bestScorePlacement),
        },
      ],
      unlocks: [],
    },

    'math-play': {
      settings: [
        choice({
          id: 'math-range',
          label: 'Number range',
          hint: 'The numbers used in questions, from the next stage on.',
          options: [
            { value: '5', label: '1 to 5' },
            { value: '10', label: '1 to 10' },
          ],
          read: (s) => (s.mathPlaySettings.maxNumber === 5 ? '5' : '10'),
          write: (max) => appStore.setMathPlaySettings({ maxNumber: max === '5' ? 5 : 10 }),
        }),
        {
          kind: 'switch',
          id: 'math-writing',
          label: 'Pick and trace button',
          hint: 'A pencil button that lets a child write each answer too.',
          read: (s) => s.mathPlaySettings.allowWritingToggle,
          write: (on) => appStore.setMathPlaySettings({ allowWritingToggle: on }),
        },
      ],
      facts: [
        {
          label: 'Stages open',
          read: (p) => outOf(total(p.mathPlay.unlockedStageByWorld), mathStages),
        },
        {
          label: 'Stickers',
          read: (p) => outOf(p.mathPlay.unlockedStickerIds.length, mathStickers),
        },
      ],
      report: {
        skills: MATH_SKILLS.map(({ id, label }) => ({
          label,
          read: (p) => p.mathPlay.statsBySkill[id],
        })),
      },
      unlocks: [
        {
          label: `All ${mathStages} stages`,
          isDone: (p) => total(p.mathPlay.unlockedStageByWorld) >= mathStages,
          run: (id) => {
            appStore.unlockAllMathStages(id);
            sound.powerUp();
          },
        },
        {
          label: `All ${mathStickers} stickers`,
          isDone: (p) => hasAll(p.mathPlay.unlockedStickerIds, totals.allMathStickerIds),
          run: (id) => {
            appStore.unlockAllMathStickers(id, totals.allMathStickerIds);
            sound.pinata();
          },
        },
      ],
    },

    'maze-tales': {
      settings: [
        {
          kind: 'switch',
          id: 'maze-toddler',
          label: 'Toddler assist',
          hint: 'A butterfly shows the way when a child is stuck, and chasers are slower.',
          read: (s) => s.mazeTalesToddlerAssist,
          write: (on) => appStore.setMazeTalesToddlerAssist(on),
        },
        {
          kind: 'switch',
          id: 'maze-compact',
          label: 'Compact mazes',
          hint: 'Keeps new mazes to 7 by 7 squares at most.',
          read: (s) => s.mazeTalesCompactMazes,
          write: (on) => appStore.setMazeTalesCompactMazes(on),
        },
        {
          kind: 'switch',
          id: 'maze-peaceful',
          label: 'Peaceful mode',
          hint: 'Leaves the chasers out of new mazes.',
          read: (s) => s.mazeTalesPeacefulMode,
          write: (on) => appStore.setMazeTalesPeacefulMode(on),
        },
        {
          kind: 'switch',
          id: 'maze-music',
          label: 'Story music',
          read: (s) => s.mazeTalesStoryMusic,
          write: (on) => appStore.setMazeTalesStoryMusic(on),
        },
      ],
      facts: [
        {
          label: 'Episodes open',
          read: (p) => outOf(total(p.mazeTales.unlockedEpisodeByChapter), mazeEpisodes),
        },
        {
          label: 'Stories finished',
          read: (p) => outOf(count(p.mazeTales.starsByLevel), mazeEpisodes),
        },
        { label: 'Hats', read: (p) => outOf(p.mazeTales.unlockedHatIds.length, mazeHats) },
      ],
      unlocks: [
        {
          label: `All ${mazeEpisodes} episodes`,
          isDone: (p) => total(p.mazeTales.unlockedEpisodeByChapter) >= mazeEpisodes,
          run: (id) => {
            appStore.unlockAllMazeTalesEpisodes(id);
            sound.powerUp();
          },
        },
        {
          label: `All ${mazeHats} hats`,
          isDone: (p) => hasAll(p.mazeTales.unlockedHatIds, totals.allMazeHatIds),
          run: (id) => {
            appStore.unlockAllMazeTalesHats(id, totals.allMazeHatIds);
            sound.capsule();
          },
        },
      ],
    },

    'logic-land': {
      settings: [
        choice({
          id: 'logic-language',
          label: 'Label language',
          hint: 'The short labels under pictures.',
          options: LABEL_LANGUAGES,
          read: (s) => s.logicLandSettings.labelLang,
          write: (labelLang) => appStore.setLogicLandSettings({ labelLang }),
        }),
        {
          kind: 'switch',
          id: 'logic-toddler',
          label: 'Toddler assist',
          hint: 'Points to the answer after one mistake instead of two.',
          read: (s) => s.logicLandSettings.toddlerAssist,
          write: (on) => appStore.setLogicLandSettings({ toddlerAssist: on }),
        },
        {
          kind: 'switch',
          id: 'logic-music',
          label: 'Background music',
          hint: 'Always silent in the Music world.',
          read: (s) => s.logicLandSettings.bgmEnabled,
          write: (on) => appStore.setLogicLandSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Stages open',
          read: (p) =>
            outOf(total(p.logicLand.unlockedStageByWorld), totals.totalLogicLandStages),
        },
        {
          label: 'Stages finished',
          read: (p) => outOf(count(p.logicLand.starsByStage), totals.totalLogicLandStages),
        },
        {
          label: 'Island toys',
          read: (p) => outOf(p.logicLand.unlockedToyIds.length, logicToys),
        },
      ],
      report: {
        skills: LOGIC_WORLDS.map(({ id, label }) => ({
          label,
          read: (p) => p.logicLand.statsByWorld[id],
        })),
      },
      unlocks: [
        {
          label: `All ${totals.totalLogicLandStages} stages`,
          isDone: (p) =>
            LOGIC_WORLD_IDS.every(
              (world) => p.logicLand.unlockedStageByWorld[world] >= LOGIC_STAGES_PER_WORLD
            ),
          run: (id) => {
            appStore.unlockAllLogicLandStages(id);
            sound.powerUp();
          },
        },
        {
          label: `All ${logicToys} island toys`,
          isDone: (p) => hasAll(p.logicLand.unlockedToyIds, totals.allLogicLandToyIds),
          run: (id) => {
            appStore.unlockAllLogicLandToys(id, totals.allLogicLandToyIds);
            sound.achievement();
          },
        },
      ],
    },

    'pixel-pals': {
      settings: [
        {
          kind: 'switch',
          id: 'pixel-tint',
          label: 'Color tint',
          hint: 'Unpainted squares show a light tint of their color.',
          read: (s) => s.pixelPalsHintTint,
          write: (on) => appStore.setPixelPalsHintTint(on),
        },
        {
          kind: 'switch',
          id: 'pixel-hint',
          label: 'Idle hint',
          hint: 'Squares to paint pulse after 8 seconds without a tap.',
          read: (s) => s.pixelPalsAutoHint,
          write: (on) => appStore.setPixelPalsAutoHint(on),
        },
        {
          kind: 'switch',
          id: 'pixel-music',
          label: 'World music',
          read: (s) => s.pixelPalsWorldMusic,
          write: (on) => appStore.setPixelPalsWorldMusic(on),
        },
      ],
      facts: [
        {
          label: 'Pictures open',
          read: (p) => outOf(p.pixelPals.highestUnlockedLevel, totals.totalPixelLevels),
        },
        {
          label: 'Pictures finished',
          read: (p) => outOf(count(p.pixelPals.starsByLevel), totals.totalPixelLevels),
        },
        {
          label: 'Brushes',
          read: (p) => outOf(p.pixelPals.unlockedEffectIds.length, pixelBrushes),
        },
      ],
      unlocks: [
        {
          label: `All ${totals.totalPixelLevels} pictures`,
          isDone: (p) => p.pixelPals.highestUnlockedLevel >= totals.totalPixelLevels,
          run: (id) => {
            appStore.unlockAllPixelPalsLevels(id, totals.totalPixelLevels);
            sound.powerUp();
          },
        },
        {
          label: `All ${pixelBrushes} brushes`,
          isDone: (p) => hasAll(p.pixelPals.unlockedEffectIds, totals.allPixelEffectIds),
          run: (id) => {
            appStore.unlockAllPixelPalsEffects(id, totals.allPixelEffectIds);
            sound.capsule();
          },
        },
      ],
    },

    'magic-trace': {
      settings: [
        choice({
          id: 'trace-width',
          label: 'Track width',
          hint: 'How far a finger can drift from the line.',
          options: [
            { value: 'toddler', label: 'Wide' },
            { value: 'standard', label: 'Standard' },
          ],
          read: (s) => s.magicTraceTrackWidth,
          write: (width) => appStore.setMagicTraceTrackWidth(width),
        }),
      ],
      starsLabel: 'Sheets finished',
      facts: [
        {
          label: 'Brushes',
          read: (p) => outOf(p.magicTrace.unlockedBrushIds.length, traceBrushes),
        },
        {
          label: 'Guides',
          read: (p) => outOf(p.magicTrace.unlockedGuideIds.length, traceGuides),
        },
      ],
      unlocks: [
        {
          label: `All ${traceBrushes} brushes and ${traceGuides} guides`,
          isDone: (p) =>
            hasAll(p.magicTrace.unlockedBrushIds, totals.allMagicTraceBrushIds) &&
            hasAll(p.magicTrace.unlockedGuideIds, totals.allMagicTraceGuideIds),
          run: (id) => {
            appStore.unlockAllMagicTraceRewards(
              id,
              totals.allMagicTraceBrushIds,
              totals.allMagicTraceGuideIds
            );
            sound.capsule();
          },
        },
      ],
    },

    'pet-pals': {
      settings: [
        choice({
          id: 'pet-language',
          label: 'Label language',
          hint: 'The tool and food labels.',
          options: LABEL_LANGUAGES,
          read: (s) => s.petPalsSettings.labelLang,
          write: (labelLang) => appStore.setPetPalsSettings({ labelLang }),
        }),
        {
          kind: 'switch',
          id: 'pet-music',
          label: 'Room music',
          read: (s) => s.petPalsSettings.bgmEnabled,
          write: (on) => appStore.setPetPalsSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        { label: 'Pets', read: (p) => outOf(p.petPals.unlockedPetIds.length, PET_IDS.length) },
        {
          label: 'Outfits',
          read: (p) => outOf(p.petPals.unlockedAccessoryIds.length, petOutfits),
        },
      ],
      unlocks: [
        {
          label: `All ${PET_IDS.length} pets and ${petOutfits} outfits`,
          isDone: (p) =>
            hasAll(p.petPals.unlockedPetIds, PET_IDS) &&
            hasAll(p.petPals.unlockedAccessoryIds, totals.allPetAccessoryIds),
          run: (id) => {
            appStore.unlockAllPetPals(id, totals.allPetAccessoryIds);
            sound.achievement();
          },
        },
      ],
    },

    'discovery-world': {
      settings: [
        choice({
          id: 'discovery-language',
          label: 'Label language',
          hint: 'The object and experiment labels.',
          options: LABEL_LANGUAGES,
          read: (s) => s.discoveryWorldSettings.labelLang,
          write: (labelLang) => appStore.setDiscoveryWorldSettings({ labelLang }),
        }),
        {
          kind: 'switch',
          id: 'discovery-toddler',
          label: 'Toddler assist',
          hint: 'Parts snap in from further away, and a tap drives the vehicles.',
          read: (s) => s.discoveryWorldSettings.toddlerAssist,
          write: (on) => appStore.setDiscoveryWorldSettings({ toddlerAssist: on }),
        },
        {
          kind: 'switch',
          id: 'discovery-music',
          label: 'Background music',
          read: (s) => s.discoveryWorldSettings.bgmEnabled,
          write: (on) => appStore.setDiscoveryWorldSettings({ bgmEnabled: on }),
        },
      ],
      facts: [
        {
          label: 'Costumes',
          read: (p) =>
            outOf(
              DISCOVERY_STAR_MILESTONE_COSMETICS.filter((id) =>
                p.discoveryWorld.unlockedCosmeticIds.includes(id)
              ).length,
              DISCOVERY_STAR_MILESTONE_COSMETICS.length
            ),
        },
      ],
      unlocks: [
        {
          label: `All ${discoveryStars} stars and ${DISCOVERY_STAR_MILESTONE_COSMETICS.length} costumes`,
          isDone: (p) =>
            hasAll(p.discoveryWorld.earnedStarIds, totals.allDiscoveryStarIds) &&
            hasAll(p.discoveryWorld.unlockedCosmeticIds, totals.allDiscoveryCosmeticIds),
          run: (id) => {
            appStore.unlockAllDiscoveryWorld(
              id,
              totals.allDiscoveryStarIds,
              totals.allDiscoveryCosmeticIds
            );
            sound.achievement();
          },
        },
      ],
    },
  };
}
