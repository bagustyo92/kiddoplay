import { describe, expect, it } from 'vitest';
import { getActiveHubBannerGame, getUnseenNewGames } from './announcements';
import { MINI_GAMES } from './registry';
import { ALL_BALL_SKIN_IDS } from '../games/bouncy-roll/skins';
import {
  ALL_DISCOVERY_COSMETIC_IDS,
  ALL_DISCOVERY_STAR_IDS,
  DISCOVERY_COSMETICS,
  DISCOVERY_EXPERIMENTS,
  DISCOVERY_STARS,
  TOTAL_DISCOVERY_STARS,
} from '../games/discovery-world/catalog';
import { ALL_MATH_STICKER_IDS } from '../games/math-play/stickers';
import { ALL_MAZE_HAT_IDS } from '../games/maze-tales/hats';
import { ALL_PIXEL_EFFECT_IDS } from '../games/pixel-pals/effects';
import { ALL_TURBO_CAR_IDS } from '../games/tiny-turbo/garage';
import {
  AppStore,
  computeStateProgressScore,
  createDefaultState,
  DEFAULT_DISCOVERY_COSMETICS,
  DEFAULT_MATH_STARTER_STICKERS,
  DISCOVERY_STAR_MILESTONE_COSMETICS,
  getCosmoGulpTotalStars,
  getIceBonkTotalStars,
  ROLL_CAPSULE_COST,
  type StorageBackupAdapter,
} from './storage';
import {
  CORE_COOKIE_MAX_ENCODED_BYTES,
  CORE_COOKIE_NAME,
  decodeCoreCookie,
  encodeCoreCookie,
  readCookieValue,
  readIdbState,
  requestPersistentStorageOnce,
  writeCookieValue,
  writeIdbState,
  type CookieStorageLike,
} from './storageBackup';
import type { StorageLike } from './types';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
  };
}

describe('AppStore', () => {
  it('initializes separate defaults for all 3 sibling profiles across both games', () => {
    const store = new AppStore(createMemoryStorage());
    const state = store.getState();
    expect(state.activeProfileId).toBeNull();
    expect(state.profiles.dino.snake.highestUnlockedLevel).toBe(1);
    expect(state.profiles.bunny.snake.highestUnlockedLevel).toBe(1);
    expect(state.profiles.fox.snake.highestUnlockedLevel).toBe(1);
    expect(state.profiles.dino.roll.highestUnlockedLevel).toBe(1);
    expect(state.profiles.dino.roll.unlockedSkinIds).toEqual(['rainbow', 'watermelon']);
    expect(state.profiles.dino.roll.coinBank).toBe(0);
  });

  it('tracks high scores, unlocks next stage at 1+ star, and never downgrades best records', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    // Run without hitting Star 1 still saves High Score, does not unlock Stage 2 yet
    const r0 = store.recordSnakeRun('dino', 1, 35, 0, 8);
    expect(r0.isNewHighScore).toBe(true);
    expect(r0.unlockedNextStage).toBe(false);
    expect(store.getProfile('dino').snake.highScoresByLevel[1]).toBe(35);
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(1);

    // Passing Star 1+ unlocks Stage 2 and updates High Score
    const r1 = store.recordSnakeRun('dino', 1, 210, 2, 8);
    expect(r1.isNewHighScore).toBe(true);
    expect(r1.unlockedNextStage).toBe(true);
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('dino').snake.starsByLevel[1]).toBe(2);
    expect(store.getProfile('dino').snake.highScoresByLevel[1]).toBe(210);
    // Sibling profile untouched
    expect(store.getProfile('bunny').snake.highestUnlockedLevel).toBe(1);

    // Lower replay score never downgrades saved High Score or Stars
    const r2 = store.recordSnakeRun('dino', 1, 80, 1, 8);
    expect(r2.isNewHighScore).toBe(false);
    expect(store.getProfile('dino').snake.highScoresByLevel[1]).toBe(210);
    expect(store.getProfile('dino').snake.starsByLevel[1]).toBe(2);

    // Reloading from storage restores saved High Score & stars
    const reloaded = new AppStore(mem);
    expect(reloaded.getProfile('dino').snake.highScoresByLevel[1]).toBe(210);
    expect(reloaded.getProfile('dino').snake.starsByLevel[1]).toBe(2);
  });

  it('tracks Bouncy Roll runs, coin bank, surprise capsule unlocks, and skin selection', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const run1 = store.recordRollRun('bunny', 1, 50, 2, 24);
    expect(run1.unlockedNextStage).toBe(true);
    expect(run1.capsuleReady).toBe(false);
    expect(store.getProfile('bunny').roll.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('bunny').roll.coinBank).toBe(50);

    // Cannot pop capsule before reaching ROLL_CAPSULE_COST (85)
    expect(store.openRollCapsule('bunny', ALL_BALL_SKIN_IDS)).toBeNull();

    const run2 = store.recordRollRun('bunny', 2, 48, 3, 24);
    expect(run2.capsuleReady).toBe(true);
    expect(store.getProfile('bunny').roll.coinBank).toBe(98);

    // Opening surprise capsule deducts cost, unlocks a new skin, and equips it
    const pop = store.openRollCapsule('bunny', ALL_BALL_SKIN_IDS, () => 0);
    expect(pop).not.toBeNull();
    expect(pop!.unlockedSkinId).toBe('donut');
    expect(pop!.remainingBank).toBe(98 - ROLL_CAPSULE_COST);
    expect(store.getProfile('bunny').roll.selectedSkinId).toBe('donut');
    expect(store.getProfile('bunny').roll.unlockedSkinIds).toContain('donut');

    // Sibling profile untouched
    expect(store.getProfile('dino').roll.coinBank).toBe(0);
    expect(store.getProfile('dino').roll.unlockedSkinIds).toEqual(['rainbow', 'watermelon']);

    // Selecting locked skin is ignored; unlocked skin succeeds
    store.setRollSkin('bunny', 'galaxy');
    expect(store.getProfile('bunny').roll.selectedSkinId).toBe('donut');
    store.setRollSkin('bunny', 'watermelon');
    expect(store.getProfile('bunny').roll.selectedSkinId).toBe('watermelon');

    // Persists cleanly across reload
    const reloaded = new AppStore(mem);
    expect(reloaded.getProfile('bunny').roll.unlockedSkinIds).toContain('donut');
    expect(reloaded.getProfile('bunny').roll.selectedSkinId).toBe('watermelon');
  });

  it('migrates legacy v2 localStorage cleanly without losing Snake Journey progress', () => {
    const legacyV2 = JSON.stringify({
      version: 2,
      activeProfileId: 'dino',
      audio: { muted: false, sfxEnabled: true, musicEnabled: true },
      profiles: {
        dino: {
          id: 'dino',
          snake: {
            highestUnlockedLevel: 5,
            starsByLevel: { 1: 3, 2: 2 },
            highScoresByLevel: { 1: 420 },
            selectedSkinId: 'dino',
            selectedHatId: 'crown',
          },
        },
      },
    });
    const store = new AppStore(createMemoryStorage({ kiddoplay_state_v1: legacyV2 }));
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(5);
    expect(store.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store.getProfile('dino').roll.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('dino').roll.unlockedSkinIds).toEqual(['rainbow', 'watermelon']);
  });

  it('supports parent unlock shortcuts for both games and per-profile reset', () => {
    const store = new AppStore(createMemoryStorage());
    store.unlockSnakeLevelsUpTo('fox', 8, 8);
    store.setSnakeCosmetics('fox', 'rainbow', 'crown');
    store.unlockRollLevelsUpTo('fox', 24, 24);
    store.unlockAllRollSkins('fox', ALL_BALL_SKIN_IDS);

    expect(store.getProfile('fox').snake.highestUnlockedLevel).toBe(8);
    expect(store.getProfile('fox').roll.highestUnlockedLevel).toBe(24);
    expect(store.getProfile('fox').roll.unlockedSkinIds.length).toBe(16);

    store.resetProfile('fox');
    expect(store.getProfile('fox').snake.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('fox').snake.selectedSkinId).toBe('sunny');
    expect(store.getProfile('fox').roll.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('fox').roll.unlockedSkinIds).toEqual(['rainbow', 'watermelon']);
  });

  it('recovers cleanly from corrupted localStorage JSON', () => {
    const store = new AppStore(createMemoryStorage({ kiddoplay_state_v1: '{bad json' }));
    expect(store.getState().profiles.dino.snake.highestUnlockedLevel).toBe(1);
    expect(store.getState().profiles.dino.roll.highestUnlockedLevel).toBe(1);
    expect(store.getState().profiles.dino.jellyBlocks.bestScoreFalling).toBe(0);
  });

  it('tracks Jelly Blocks best scores and stars per mode and persists across reload', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const r1 = store.recordJellyBlocksRun('dino', 'falling', 720, 2);
    expect(r1.isNewHighScore).toBe(true);
    expect(store.getProfile('dino').jellyBlocks.bestScoreFalling).toBe(720);
    expect(store.getProfile('dino').jellyBlocks.starsFalling).toBe(2);

    // Lower score never downgrades saved best score or stars
    const r2 = store.recordJellyBlocksRun('dino', 'falling', 300, 1);
    expect(r2.isNewHighScore).toBe(false);
    expect(store.getProfile('dino').jellyBlocks.bestScoreFalling).toBe(720);
    expect(store.getProfile('dino').jellyBlocks.starsFalling).toBe(2);

    // Placement mode tracked independently
    const r3 = store.recordJellyBlocksRun('dino', 'placement', 1300, 3);
    expect(r3.isNewHighScore).toBe(true);
    expect(store.getProfile('dino').jellyBlocks.bestScorePlacement).toBe(1300);
    expect(store.getProfile('dino').jellyBlocks.starsPlacement).toBe(3);

    // Sibling profile untouched & reload preserves records
    expect(store.getProfile('bunny').jellyBlocks.bestScoreFalling).toBe(0);
    const reloaded = new AppStore(mem);
    expect(reloaded.getProfile('dino').jellyBlocks).toEqual({
      bestScoreFalling: 720,
      bestScorePlacement: 1300,
      starsFalling: 2,
      starsPlacement: 3,
    });
  });
  it('defaults Tiny Turbo progress and Arcade difficulty for every profile', () => {
    const store = new AppStore(createMemoryStorage());
    const state = store.getState();
    expect(state.tinyTurboDifficulty).toBe('arcade');
    expect(state.tinyTurboToddlerAssist).toBe(false);
    for (const id of ['dino', 'bunny', 'fox'] as const) {
      const t = state.profiles[id].turbo;
      expect(t.highestUnlockedLevel).toBe(1);
      expect(t.coinBank).toBe(0);
      expect(t.unlockedCarIds).toEqual(['classic', 'fire-truck']);
      expect(t.selectedCarId).toBe('classic');
      expect(t.selectedPaintId).toBe('sunny-red');
      expect(t.selectedTrailId).toBe('rainbow');
    }
  });

  it('records Tiny Turbo runs, banks coins, buys cars with coins, and persists', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const r1 = store.recordTurboRun('fox', 1, 34, 2, 16);
    expect(r1).toEqual({ isNewHighScore: true, unlockedNextStage: true });
    expect(store.getProfile('fox').turbo.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('fox').turbo.coinBank).toBe(34);
    expect(store.getProfile('fox').turbo.starsByLevel[1]).toBe(2);

    // Worse replay never downgrades stars / best coins, but still banks coins
    const r2 = store.recordTurboRun('fox', 1, 30, 1, 16);
    expect(r2).toEqual({ isNewHighScore: false, unlockedNextStage: false });
    expect(store.getProfile('fox').turbo.starsByLevel[1]).toBe(2);
    expect(store.getProfile('fox').turbo.highScoresByLevel[1]).toBe(34);
    expect(store.getProfile('fox').turbo.coinBank).toBe(64);
    expect(store.getProfile('fox').turbo.totalCoinsEarned).toBe(64);

    // Last stage never unlocks beyond total
    store.recordTurboRun('fox', 16, 10, 3, 16);
    expect(store.getProfile('fox').turbo.highestUnlockedLevel).toBe(2);

    // Insufficient coins fails; affordable unlock deducts + equips
    expect(store.unlockTurboCar('fox', 'police', 100)).toBe(false);
    expect(store.unlockTurboCar('fox', 'monster-truck', 60)).toBe(true);
    expect(store.getProfile('fox').turbo.coinBank).toBe(14);
    expect(store.getProfile('fox').turbo.selectedCarId).toBe('monster-truck');
    // Already owned fails without charging
    expect(store.unlockTurboCar('fox', 'monster-truck', 0)).toBe(false);
    expect(store.getProfile('fox').turbo.coinBank).toBe(14);

    // Cosmetics: locked car ignored, paint/trail applied
    store.setTurboCosmetics('fox', { carId: 'rocket', paintId: 'galaxy-purple', trailId: 'stars' });
    expect(store.getProfile('fox').turbo.selectedCarId).toBe('monster-truck');
    expect(store.getProfile('fox').turbo.selectedPaintId).toBe('galaxy-purple');
    expect(store.getProfile('fox').turbo.selectedTrailId).toBe('stars');
    store.setTurboCosmetics('fox', { carId: 'fire-truck' });
    expect(store.getProfile('fox').turbo.selectedCarId).toBe('fire-truck');

    // Sibling untouched
    expect(store.getProfile('dino').turbo.coinBank).toBe(0);

    const reloaded = new AppStore(mem);
    expect(reloaded.getProfile('fox').turbo.unlockedCarIds).toContain('monster-truck');
    expect(reloaded.getProfile('fox').turbo.selectedCarId).toBe('fire-truck');
    expect(reloaded.getProfile('fox').turbo.coinBank).toBe(14);
  });

  it('supports Tiny Turbo parent helpers, difficulty tiers, 0-star coin banking, and reset', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);
    store.setTinyTurboDifficulty('pro');
    expect(store.getState().tinyTurboDifficulty).toBe('pro');
    expect(store.getState().tinyTurboToddlerAssist).toBe(false);
    expect(new AppStore(mem).getState().tinyTurboDifficulty).toBe('pro');

    store.setTinyTurboDifficulty('toddler');
    expect(store.getState().tinyTurboDifficulty).toBe('toddler');
    expect(store.getState().tinyTurboToddlerAssist).toBe(true);
    expect(new AppStore(mem).getState().tinyTurboToddlerAssist).toBe(true);

    // 0-star finish still banks road coins without unlocking next stage
    const failed = store.recordTurboRun('dino', 1, 18, 0, 16);
    expect(failed.unlockedNextStage).toBe(false);
    expect(store.getProfile('dino').turbo.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('dino').turbo.coinBank).toBe(18);
    expect(store.getProfile('dino').turbo.starsByLevel[1]).toBeUndefined();

    store.unlockTurboLevelsUpTo('bunny', 99, 16);
    expect(store.getProfile('bunny').turbo.highestUnlockedLevel).toBe(16);
    store.unlockAllTurboCars('bunny', ALL_TURBO_CAR_IDS);
    expect(store.getProfile('bunny').turbo.unlockedCarIds.length).toBe(6);

    store.resetProfile('bunny');
    expect(store.getProfile('bunny').turbo.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('bunny').turbo.unlockedCarIds).toEqual(['classic', 'fire-truck']);
  });

  it('migrates v5 storage to v6 keeping all old data and adding Tiny Turbo defaults', () => {
    const legacyV5 = JSON.stringify({
      version: 5,
      activeProfileId: 'bunny',
      audio: { muted: true, sfxEnabled: true, musicEnabled: false },
      starPopToddlerMode: true,
      profiles: {
        bunny: {
          id: 'bunny',
          snake: {
            highestUnlockedLevel: 4,
            starsByLevel: { 1: 3 },
            highScoresByLevel: { 1: 300 },
            selectedSkinId: 'rainbow',
            selectedHatId: 'crown',
          },
          roll: {
            highestUnlockedLevel: 7,
            starsByLevel: { 1: 2 },
            highScoresByLevel: { 1: 40 },
            coinBank: 77,
            totalCoinsEarned: 300,
            unlockedSkinIds: ['rainbow', 'watermelon', 'donut'],
            selectedSkinId: 'donut',
          },
          starPop: {
            highestUnlockedLevel: 3,
            starsByLevel: {},
            highScoresByLevel: {},
            selectedShipId: 'star-rocket',
            selectedShotId: 'starlight',
          },
          jellyBlocks: { bestScoreFalling: 900, bestScorePlacement: 0, starsFalling: 3, starsPlacement: 0 },
        },
      },
    });
    const mem = createMemoryStorage({ kiddoplay_state_v1: legacyV5 });
    const store = new AppStore(mem);
    const state = store.getState();
    expect(state.version).toBeGreaterThanOrEqual(6);
    expect(state.activeProfileId).toBe('bunny');
    expect(state.audio.muted).toBe(true);
    expect(state.starPopToddlerMode).toBe(true);
    expect(state.tinyTurboDifficulty).toBe('arcade');
    expect(state.tinyTurboToddlerAssist).toBe(false);
    const bunny = store.getProfile('bunny');
    expect(bunny.snake.highestUnlockedLevel).toBe(4);
    expect(bunny.snake.selectedHatId).toBe('crown');
    expect(bunny.roll.coinBank).toBe(77);
    expect(bunny.roll.selectedSkinId).toBe('donut');
    expect(bunny.starPop.highestUnlockedLevel).toBe(3);
    expect(bunny.jellyBlocks.bestScoreFalling).toBe(900);
    expect(bunny.turbo.highestUnlockedLevel).toBe(1);
    expect(bunny.turbo.unlockedCarIds).toEqual(['classic', 'fire-truck']);
  });

  it('sanitizes corrupted Tiny Turbo data', () => {
    const raw = JSON.stringify({
      version: 6,
      tinyTurboDifficulty: 'mega-hard',
      tinyTurboToddlerAssist: 'yes',
      profiles: {
        dino: {
          turbo: {
            highestUnlockedLevel: -3,
            starsByLevel: { 1: 9, 2: 2 },
            coinBank: -50,
            unlockedCarIds: ['rocket', 42],
            selectedCarId: 'police',
            selectedPaintId: 7,
          },
        },
      },
    });
    const store = new AppStore(createMemoryStorage({ kiddoplay_state_v1: raw }));
    const t = store.getProfile('dino').turbo;
    expect(store.getState().tinyTurboDifficulty).toBe('arcade');
    expect(store.getState().tinyTurboToddlerAssist).toBe(false);
    expect(t.highestUnlockedLevel).toBe(1);
    expect(t.starsByLevel).toEqual({ 2: 2 });
    expect(t.coinBank).toBe(0);
    expect(t.unlockedCarIds).toEqual(['classic', 'fire-truck', 'rocket']);
    expect(t.selectedCarId).toBe('classic');
    expect(t.selectedPaintId).toBe('sunny-red');
  });

  it('defaults Math Play progress, settings (id voice, max 10), and starter stickers per profile', () => {
    const store = new AppStore(createMemoryStorage());
    const state = store.getState();
    expect(state.version).toBeGreaterThanOrEqual(7);
    expect(state.mathPlaySettings).toEqual({
      voiceLang: 'id',
      maxNumber: 10,
      allowWritingToggle: true,
    });
    for (const id of ['dino', 'bunny', 'fox'] as const) {
      const mp = state.profiles[id].mathPlay;
      expect(mp.unlockedStageByWorld).toEqual({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 });
      expect(mp.unlockedStickerIds).toEqual([...DEFAULT_MATH_STARTER_STICKERS]);
      expect(mp.pickAndTraceEnabled).toBe(false);
      expect(mp.totalEggsHatched).toBe(0);
    }
  });

  it('records Math Play stage completion, hatches stickers, saves diorama placements, and accumulates report stats', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const res = store.recordMathPlayStage({
      profileId: 'dino',
      worldId: 1,
      stageInWorld: 1,
      stageId: 1,
      starsEarned: 3,
      skillDeltas: { counting: { answered: 5, firstTryCorrect: 4 } },
      allStickerIds: ALL_MATH_STICKER_IDS,
      rng: () => 0,
    });

    expect(res.unlockedNextStage).toBe(true);
    expect(res.hatchedStickerId).toBeTruthy();
    expect(DEFAULT_MATH_STARTER_STICKERS).not.toContain(res.hatchedStickerId);

    const mp = store.getProfile('dino').mathPlay;
    expect(mp.unlockedStageByWorld[1]).toBe(2);
    expect(mp.starsByStage[1]).toBe(3);
    expect(mp.totalEggsHatched).toBe(1);
    expect(mp.statsBySkill.counting).toEqual({ answered: 5, firstTryCorrect: 4 });
    expect(mp.unseenStickerIds).toContain(res.hatchedStickerId);

    // Place a sticker in the diorama and verify persistence
    store.placeMathSticker('dino', {
      instanceId: 'p-1',
      stickerId: res.hatchedStickerId!,
      backdropId: 'meadow',
      xPct: 50,
      yPct: 40,
    });
    store.markMathStickersSeen('dino');
    store.setMathPlaySettings({ voiceLang: 'en', maxNumber: 5 });

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().mathPlaySettings).toEqual({
      voiceLang: 'en',
      maxNumber: 5,
      allowWritingToggle: true,
    });
    expect(reloaded.getProfile('dino').mathPlay.stickerPlacements).toHaveLength(1);
    expect(reloaded.getProfile('dino').mathPlay.unseenStickerIds).toEqual([]);
    expect(reloaded.getProfile('bunny').mathPlay.totalEggsHatched).toBe(0);
  });

  it('supports Math Play parent unlocks and v6 -> v7 migration without losing prior data', () => {
    const v6Raw = JSON.stringify({
      version: 6,
      activeProfileId: 'fox',
      audio: { muted: false, sfxEnabled: true, musicEnabled: true },
      tinyTurboToddlerAssist: false,
      profiles: {
        fox: {
          id: 'fox',
          turbo: { highestUnlockedLevel: 9, coinBank: 120 },
        },
      },
    });
    const store = new AppStore(createMemoryStorage({ kiddoplay_state_v1: v6Raw }));
    expect(store.getState().version).toBeGreaterThanOrEqual(7);
    expect(store.getProfile('fox').turbo.highestUnlockedLevel).toBe(9);
    expect(store.getProfile('fox').mathPlay.unlockedStageByWorld[1]).toBe(1);

    store.unlockAllMathStages('fox');
    store.unlockAllMathStickers('fox', ALL_MATH_STICKER_IDS);
    expect(store.getProfile('fox').mathPlay.unlockedStageByWorld).toEqual({
      1: 5,
      2: 5,
      3: 5,
      4: 5,
      5: 5,
      6: 5,
    });
    expect(store.getProfile('fox').mathPlay.unlockedStickerIds.length).toBe(
      ALL_MATH_STICKER_IDS.length
    );
  });

  it('defaults Maze Tales with all 8 chapters open at Ep 1, Story Music ON, Toddler Assist ON, Compact OFF', () => {
    const store = new AppStore(createMemoryStorage());
    const state = store.getState();
    expect(state.version).toBeGreaterThanOrEqual(8);
    expect(state.mazeTalesToddlerAssist).toBe(true);
    expect(state.mazeTalesCompactMazes).toBe(false);
    expect(state.mazeTalesStoryMusic).toBe(true);
    expect(state.mazeTalesPeacefulMode).toBe(false);
    for (const id of ['dino', 'bunny', 'fox'] as const) {
      const mt = state.profiles[id].mazeTales;
      expect(mt.unlockedEpisodeByChapter).toEqual({
        1: 1,
        2: 1,
        3: 1,
        4: 1,
        5: 1,
        6: 1,
        7: 1,
        8: 1,
      });
      expect(mt.unlockedHatIds).toEqual([]);
      expect(mt.selectedHatId).toBe('none');
      expect(mt.dpadEnabled).toBe(false);
    }
  });

  it('records Maze Tales episodes, unlocks chapter gift hats on Ep 5, toggles settings, and migrates v7 -> v8', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const r1 = store.recordMazeTalesRun('dino', 1, 1, 1, 2, 'carrot-crown');
    expect(r1).toEqual({ isNewSticker: true, unlockedNextEpisode: true, unlockedHatId: null });
    expect(store.getProfile('dino').mazeTales.unlockedEpisodeByChapter[1]).toBe(2);
    expect(store.getProfile('dino').mazeTales.starsByLevel[1]).toBe(2);

    // Lower star replay never downgrades stars
    const r1b = store.recordMazeTalesRun('dino', 1, 1, 1, 1, 'carrot-crown');
    expect(r1b.isNewSticker).toBe(false);
    expect(store.getProfile('dino').mazeTales.starsByLevel[1]).toBe(2);

    // Completing Episode 5 unlocks Chapter Hat gift!
    const r5 = store.recordMazeTalesRun('dino', 5, 1, 5, 3, 'carrot-crown');
    expect(r5.unlockedHatId).toBe('carrot-crown');
    expect(store.getProfile('dino').mazeTales.unlockedHatIds).toEqual(['carrot-crown']);

    // Equip unlocked hat succeeds; locked hat ignored
    store.setMazeTalesHat('dino', 'astro-helmet');
    expect(store.getProfile('dino').mazeTales.selectedHatId).toBe('none');
    store.setMazeTalesHat('dino', 'carrot-crown');
    expect(store.getProfile('dino').mazeTales.selectedHatId).toBe('carrot-crown');

    // Toggle D-Pad & parent helpers
    store.setMazeTalesDpad('dino', true);
    store.setMazeTalesCompactMazes(true);
    store.setMazeTalesStoryMusic(false);
    store.setMazeTalesPeacefulMode(true);
    store.unlockAllMazeTalesEpisodes('bunny');
    store.unlockAllMazeTalesHats('bunny', ALL_MAZE_HAT_IDS);

    const reloaded = new AppStore(mem);
    expect(reloaded.getProfile('dino').mazeTales.selectedHatId).toBe('carrot-crown');
    expect(reloaded.getProfile('dino').mazeTales.dpadEnabled).toBe(true);
    expect(reloaded.getState().mazeTalesCompactMazes).toBe(true);
    expect(reloaded.getState().mazeTalesStoryMusic).toBe(false);
    expect(reloaded.getState().mazeTalesPeacefulMode).toBe(true);
    expect(reloaded.getProfile('bunny').mazeTales.unlockedEpisodeByChapter[8]).toBe(5);
    expect(reloaded.getProfile('bunny').mazeTales.unlockedHatIds).toHaveLength(ALL_MAZE_HAT_IDS.length);

    // Profile reset clears Maze Tales progress cleanly
    reloaded.resetProfile('dino');
    expect(reloaded.getProfile('dino').mazeTales.unlockedHatIds).toEqual([]);
    expect(reloaded.getProfile('dino').mazeTales.starsByLevel).toEqual({});
  });

  it('defaults Pixel Pals with v9, Hint Tint / World Music / Auto Hint ON, and classic brush unlocked', () => {
    const store = new AppStore(createMemoryStorage());
    const state = store.getState();
    expect(state.version).toBeGreaterThanOrEqual(9);
    expect(state.pixelPalsHintTint).toBe(true);
    expect(state.pixelPalsWorldMusic).toBe(true);
    expect(state.pixelPalsAutoHint).toBe(true);
    for (const id of ['dino', 'bunny', 'fox'] as const) {
      const pp = state.profiles[id].pixelPals;
      expect(pp.highestUnlockedLevel).toBe(1);
      expect(pp.starsByLevel).toEqual({});
      expect(pp.bestScoreByLevel).toEqual({});
      expect(pp.bestTimeByLevel).toEqual({});
      expect(pp.snapshotsByLevel).toEqual({});
      expect(pp.unlockedEffectIds).toEqual(['classic']);
      expect(pp.selectedEffectId).toBe('classic');
    }
  });

  it('migrates v8 -> v9, records Pixel Pals runs, snapshots, boss brush unlocks, and toggles', () => {
    const v8Raw = JSON.stringify({
      version: 8,
      activeProfileId: 'bunny',
      audio: { muted: false, sfxEnabled: true, musicEnabled: false },
      mazeTalesStoryMusic: false,
      profiles: {
        bunny: {
          id: 'bunny',
          mazeTales: { unlockedHatIds: ['carrot-crown'], selectedHatId: 'carrot-crown' },
        },
      },
    });
    const mem = createMemoryStorage({ kiddoplay_state_v1: v8Raw });
    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(9);
    expect(store.getProfile('bunny').mazeTales.selectedHatId).toBe('carrot-crown');
    expect(store.getProfile('bunny').pixelPals.highestUnlockedLevel).toBe(1);

    // Save mid-picture snapshot
    store.savePixelPalsSnapshot('bunny', {
      levelId: 1,
      painted: '111000',
      stage: 1,
      selectedColor: 0,
      streak: 3,
      bestStreak: 3,
      cellPoints: 30,
      colorClearPoints: 0,
      sparklePoints: 0,
      sparkleFound: [],
      mistakes: 0,
      magnifierUses: 0,
      comboMeter: 3,
      powerUps: ['bucket'],
      elapsed: 12.4,
      mysteryRevealed: false,
      rngState: 42,
    });
    expect(store.getProfile('bunny').pixelPals.snapshotsByLevel[1]?.painted).toBe('111000');

    // Completing level 1 clears snapshot, unlocks level 2, saves best score & time
    const run1 = store.recordPixelPalsRun('bunny', 1, 1400, 28.5, 2);
    expect(run1).toEqual({
      isNewBestScore: true,
      isNewBestTime: true,
      isFirstClear: true,
      unlockedNextLevel: true,
      unlockedEffectId: null,
    });
    expect(store.getProfile('bunny').pixelPals.snapshotsByLevel[1]).toBeUndefined();
    expect(store.getProfile('bunny').pixelPals.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('bunny').pixelPals.bestScoreByLevel[1]).toBe(1400);
    expect(store.getProfile('bunny').pixelPals.bestTimeByLevel[1]).toBe(28.5);

    // Slower / lower replay keeps bests; faster / higher updates them
    const run1b = store.recordPixelPalsRun('bunny', 1, 1100, 40.0, 1);
    expect(run1b.isNewBestScore).toBe(false);
    expect(run1b.isNewBestTime).toBe(false);
    expect(store.getProfile('bunny').pixelPals.starsByLevel[1]).toBe(2);
    expect(store.getProfile('bunny').pixelPals.bestScoreByLevel[1]).toBe(1400);
    expect(store.getProfile('bunny').pixelPals.bestTimeByLevel[1]).toBe(28.5);

    // Boss level 6 unlocks 'glitter' paint effect
    const boss = store.recordPixelPalsRun('bunny', 6, 3200, 45.2, 3, 'glitter');
    expect(boss.unlockedEffectId).toBe('glitter');
    expect(store.getProfile('bunny').pixelPals.unlockedEffectIds).toEqual(['classic', 'glitter']);

    // Equipping unlocked effect works; locked effect ignored
    store.setPixelPalsEffect('bunny', 'flames');
    expect(store.getProfile('bunny').pixelPals.selectedEffectId).toBe('classic');
    store.setPixelPalsEffect('bunny', 'glitter');
    expect(store.getProfile('bunny').pixelPals.selectedEffectId).toBe('glitter');

    // Parent toggles & unlocks
    store.setPixelPalsHintTint(false);
    store.setPixelPalsWorldMusic(false);
    store.setPixelPalsAutoHint(false);
    store.unlockAllPixelPalsLevels('fox', 36);
    store.unlockAllPixelPalsEffects('fox', ALL_PIXEL_EFFECT_IDS);

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().pixelPalsHintTint).toBe(false);
    expect(reloaded.getState().pixelPalsWorldMusic).toBe(false);
    expect(reloaded.getState().pixelPalsAutoHint).toBe(false);
    expect(reloaded.getProfile('bunny').pixelPals.selectedEffectId).toBe('glitter');
    expect(reloaded.getProfile('fox').pixelPals.highestUnlockedLevel).toBe(36);
    expect(reloaded.getProfile('fox').pixelPals.unlockedEffectIds).toHaveLength(
      ALL_PIXEL_EFFECT_IDS.length
    );

    // Profile reset clears Pixel Pals cleanly
    reloaded.resetProfile('bunny');
    expect(reloaded.getProfile('bunny').pixelPals.highestUnlockedLevel).toBe(1);
    expect(reloaded.getProfile('bunny').pixelPals.unlockedEffectIds).toEqual(['classic']);
  });

  it('migrates v9 -> v10, tracks Magic Trace completions, chest cadence (incl. replays), rewards, and track width', () => {
    const v9Raw = JSON.stringify({
      version: 9,
      activeProfileId: 'fox',
      audio: { muted: false, sfxEnabled: true, musicEnabled: false },
      pixelPalsHintTint: false,
      profiles: {
        fox: {
          id: 'fox',
          pixelPals: { highestUnlockedLevel: 5, unlockedEffectIds: ['classic', 'glitter'], selectedEffectId: 'glitter' },
        },
      },
    });
    const mem = createMemoryStorage({ kiddoplay_state_v1: v9Raw });
    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(10);
    expect(store.getState().magicTraceTrackWidth).toBe('toddler');
    expect(store.getProfile('fox').pixelPals.selectedEffectId).toBe('glitter');

    const mtInit = store.getProfile('fox').magicTrace;
    expect(mtInit.completedSheetIds).toEqual([]);
    expect(mtInit.chestProgress).toBe(0);
    expect(mtInit.unlockedBrushIds).toEqual(['rainbow']);
    expect(mtInit.selectedBrushId).toBe('rainbow');
    expect(mtInit.unlockedGuideIds).toEqual(['star']);
    expect(mtInit.selectedGuideId).toBe('star');

    const unlockOrder = [
      { kind: 'guide' as const, id: 'bee' },
      { kind: 'brush' as const, id: 'sparkles' },
    ];

    // Completions 1..3 advance chestProgress without triggering
    const r1 = store.recordMagicTraceCompletion('fox', 'line-01', unlockOrder);
    expect(r1).toEqual({ isNewSheet: true, chestTriggered: false, chestProgress: 1, unlockedReward: null });
    // Replay still advances chest progress!
    const r2 = store.recordMagicTraceCompletion('fox', 'line-01', unlockOrder);
    expect(r2).toEqual({ isNewSheet: false, chestTriggered: false, chestProgress: 2, unlockedReward: null });
    const r3 = store.recordMagicTraceCompletion('fox', 'upper-A', unlockOrder);
    expect(r3).toEqual({ isNewSheet: true, chestTriggered: false, chestProgress: 3, unlockedReward: null });
    // 4th completion triggers Surprise Chest & unlocks first reward ('bee' guide)
    const r4 = store.recordMagicTraceCompletion('fox', 'upper-B', unlockOrder);
    expect(r4).toEqual({
      isNewSheet: true,
      chestTriggered: true,
      chestProgress: 0,
      unlockedReward: { kind: 'guide', id: 'bee' },
    });

    const mtMid = store.getProfile('fox').magicTrace;
    expect(mtMid.completedSheetIds).toEqual(['line-01', 'upper-A', 'upper-B']);
    expect(mtMid.totalCompletions).toBe(4);
    expect(mtMid.unlockedGuideIds).toEqual(['star', 'bee']);
    expect(mtMid.unseenStickerIds).toEqual(['line-01', 'upper-A', 'upper-B']);

    // Equip unlocked vs locked
    store.setMagicTraceGuide('fox', 'rocket');
    expect(store.getProfile('fox').magicTrace.selectedGuideId).toBe('star');
    store.setMagicTraceGuide('fox', 'bee');
    expect(store.getProfile('fox').magicTrace.selectedGuideId).toBe('bee');

    // Mark stickers seen
    store.markMagicTraceStickersSeen('fox');
    expect(store.getProfile('fox').magicTrace.unseenStickerIds).toEqual([]);

    // Track width & unlock all
    store.setMagicTraceTrackWidth('standard');
    store.unlockAllMagicTraceRewards('dino', ['rainbow', 'sparkles', 'neon'], ['star', 'bee', 'rocket']);

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().magicTraceTrackWidth).toBe('standard');
    expect(reloaded.getProfile('fox').magicTrace.selectedGuideId).toBe('bee');
    expect(reloaded.getProfile('dino').magicTrace.unlockedBrushIds).toEqual(['rainbow', 'sparkles', 'neon']);
    expect(reloaded.getProfile('dino').magicTrace.unlockedGuideIds).toEqual(['star', 'bee', 'rocket']);

    // Reset profile clears Magic Trace cleanly
    reloaded.resetProfile('fox');
    expect(reloaded.getProfile('fox').magicTrace.completedSheetIds).toEqual([]);
    expect(reloaded.getProfile('fox').magicTrace.unlockedGuideIds).toEqual(['star']);
  });

  it('migrates v10 storage to v11 cleanly and persists Logic Land stages, chests, achievements, and Wonder Island', () => {
    const legacyV10 = JSON.stringify({
      version: 10,
      activeProfileId: 'dino',
      audio: { muted: false, sfxEnabled: true, musicEnabled: false },
      magicTraceTrackWidth: 'standard',
      profiles: {
        dino: {
          id: 'dino',
          magicTrace: {
            completedSheetIds: ['line-01'],
            totalCompletions: 1,
            chestProgress: 1,
            unlockedBrushIds: ['rainbow'],
            selectedBrushId: 'rainbow',
            unlockedGuideIds: ['star'],
            selectedGuideId: 'star',
            unseenStickerIds: [],
          },
        },
      },
    });

    const mem = createMemoryStorage({ kiddoplay_state_v1: legacyV10 });
    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(11);
    expect(store.getState().magicTraceTrackWidth).toBe('standard');
    expect(store.getProfile('dino').magicTrace.completedSheetIds).toEqual(['line-01']);

    // Default Logic Land settings & profile progress
    expect(store.getState().logicLandSettings).toEqual({
      labelLang: 'id',
      toddlerAssist: true,
      bgmEnabled: true,
    });
    const ll0 = store.getProfile('dino').logicLand;
    expect(ll0.unlockedStageByWorld.numbers).toBe(1);
    expect(ll0.unlockedStageByWorld.countries).toBe(1);
    expect(ll0.unlockedToyIds).toEqual(['colors-fountain']);

    // Record puzzle answers & streak
    store.recordLogicLandPuzzleResult('dino', 'numbers', true);
    store.recordLogicLandPuzzleResult('dino', 'numbers', true);
    store.recordLogicLandPuzzleResult('dino', 'numbers', false);
    expect(store.getProfile('dino').logicLand.statsByWorld.numbers).toEqual({
      answered: 3,
      firstTryCorrect: 2,
    });
    expect(store.getProfile('dino').logicLand.bestFirstTryStreak).toBe(2);
    expect(store.getProfile('dino').logicLand.currentFirstTryStreak).toBe(0);

    // Stage 1 clear -> unlocks Stage 2, chestProgress = 1
    const s1 = store.recordLogicLandStageComplete('dino', {
      stageId: 1,
      worldId: 'numbers',
      stageNumber: 1,
      starsEarned: 3,
      isMix: false,
      preferredToyIds: ['numbers-rocket'],
      allToyIds: ['colors-fountain', 'numbers-rocket', 'countries-borobudur'],
    });
    expect(s1.unlockedNextStage).toBe(true);
    expect(s1.chestTriggered).toBe(false);
    expect(store.getProfile('dino').logicLand.unlockedStageByWorld.numbers).toBe(2);
    expect(store.getProfile('dino').logicLand.starsByStage[1]).toBe(3);

    // 2nd completion (Mix Adventure) -> triggers Surprise Chest & unlocks preferred/next toy!
    const s2 = store.recordLogicLandStageComplete('dino', {
      stageId: null,
      worldId: null,
      stageNumber: null,
      starsEarned: 2,
      isMix: true,
      preferredToyIds: ['numbers-rocket'],
      allToyIds: ['colors-fountain', 'numbers-rocket', 'countries-borobudur'],
    });
    expect(s2.chestTriggered).toBe(true);
    expect(s2.unlockedToyId).toBe('numbers-rocket');
    expect(store.getProfile('dino').logicLand.mixCompletedCount).toBe(1);

    // Achievements & Wonder Island placement
    const addedAch = store.grantLogicLandAchievements('dino', ['first-puzzle', 'first-stage']);
    expect(addedAch).toEqual(['first-puzzle', 'first-stage']);
    expect(store.grantLogicLandAchievements('dino', ['first-puzzle'])).toEqual([]);

    const placed = store.placeLogicIslandToy('dino', 'numbers-rocket', 40, 62);
    expect(placed).not.toBeNull();
    store.moveLogicIslandToy('dino', placed!.instanceId, 72, 55);

    // Parent Gate helpers
    store.setLogicLandSettings({ labelLang: 'en', bgmEnabled: false });
    store.unlockAllLogicLandStages('bunny');
    store.unlockAllLogicLandToys('bunny', ['colors-fountain', 'countries-borobudur']);

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().logicLandSettings.labelLang).toBe('en');
    expect(reloaded.getState().logicLandSettings.bgmEnabled).toBe(false);
    expect(reloaded.getProfile('dino').logicLand.unlockedToyIds).toContain('numbers-rocket');
    expect(reloaded.getProfile('dino').logicLand.unlockedAchievementIds).toEqual([
      'first-puzzle',
      'first-stage',
    ]);
    expect(
      reloaded.getProfile('dino').logicLand.islandPlacements.find((p) => p.instanceId === placed!.instanceId)
        ?.xPct
    ).toBe(72);
    expect(reloaded.getProfile('bunny').logicLand.unlockedStageByWorld.countries).toBe(10);
    expect(reloaded.getProfile('bunny').logicLand.unlockedToyIds).toContain('countries-borobudur');
  });

  it('auto-announces newly added games per profile, handles banner dismiss vs game open, and supports future games', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    // Fresh / migrated profiles automatically detect post-baseline games (including cosmo-gulp)
    const dinoUnseen = getUnseenNewGames(MINI_GAMES, store.getProfile('dino'));
    expect(dinoUnseen.map((g) => g.id)).toEqual([
      'logic-land',
      'pet-pals',
      'tank-royale',
      'discovery-world',
      'brick-blitz',
      'ice-bonk',
      'cosmo-gulp',
    ]);
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe(
      'cosmo-gulp'
    );

    // Dismissing latest banners hides them while keeping NEW badge on cards until opened
    store.dismissGameAnnouncement('dino', 'cosmo-gulp');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe(
      'ice-bonk'
    );
    store.dismissGameAnnouncement('dino', 'ice-bonk');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe(
      'brick-blitz'
    );
    store.dismissGameAnnouncement('dino', 'brick-blitz');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe(
      'discovery-world'
    );
    store.dismissGameAnnouncement('dino', 'discovery-world');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe('tank-royale');
    store.dismissGameAnnouncement('dino', 'tank-royale');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe('pet-pals');
    store.dismissGameAnnouncement('dino', 'pet-pals');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))?.id).toBe('logic-land');
    store.dismissGameAnnouncement('dino', 'logic-land');
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))).toBeNull();
    expect(getUnseenNewGames(MINI_GAMES, store.getProfile('dino')).map((g) => g.id)).toEqual([
      'logic-land',
      'pet-pals',
      'tank-royale',
      'discovery-world',
      'brick-blitz',
      'ice-bonk',
      'cosmo-gulp',
    ]);

    // Sibling profile (bunny) still sees the latest banner independently
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('bunny'))?.id).toBe(
      'cosmo-gulp'
    );

    // Opening all seven post-baseline games marks them seen permanently for dino (clears badge & dismissed state)
    store.markGameSeen('dino', 'logic-land');
    store.markGameSeen('dino', 'pet-pals');
    store.markGameSeen('dino', 'tank-royale');
    store.markGameSeen('dino', 'discovery-world');
    store.markGameSeen('dino', 'brick-blitz');
    store.markGameSeen('dino', 'ice-bonk');
    store.markGameSeen('dino', 'cosmo-gulp');
    expect(getUnseenNewGames(MINI_GAMES, store.getProfile('dino'))).toEqual([]);
    expect(getActiveHubBannerGame(MINI_GAMES, store.getProfile('dino'))).toBeNull();
    expect(store.getProfile('dino').dismissedAnnouncementIds).toEqual([]);

    // Persists across reload
    const reloaded = new AppStore(mem);
    expect(getUnseenNewGames(MINI_GAMES, reloaded.getProfile('dino'))).toEqual([]);
    expect(getActiveHubBannerGame(MINI_GAMES, reloaded.getProfile('bunny'))?.id).toBe(
      'cosmo-gulp'
    );

    // Future Game #15 appended to MINI_GAMES is automatically announced without any migration
    const futureGames = [
      ...MINI_GAMES,
      {
        ...MINI_GAMES[0],
        id: 'future-quest-15',
        title: 'Future Quest',
      },
    ];
    expect(getActiveHubBannerGame(futureGames, reloaded.getProfile('dino'))?.id).toBe(
      'future-quest-15'
    );
  });

  it('migrates v12 saves to v13 and persists Pet Pals care cycles, pet unlocks, outfits, Polaroid album, and Parent Gate settings', () => {
    const mem = createMemoryStorage();
    mem.setItem(
      'kiddoplay_state_v1',
      JSON.stringify({
        version: 12,
        activeProfileId: 'dino',
        profiles: {
          dino: {
            id: 'dino',
            seenGameIds: ['snake-journey', 'logic-land'],
          },
        },
      })
    );

    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(13);
    expect(store.getState().petPalsSettings).toEqual({ labelLang: 'off', bgmEnabled: true });

    const initial = store.getProfile('dino').petPals;
    expect(initial.selectedPetId).toBe('mochi');
    expect(initial.unlockedPetIds).toEqual(['mochi', 'bobo']);
    expect(initial.unlockedAccessoryIds).toEqual(['hat-ribbon', 'neck-sunny']);

    // Completing 3 care cycles awards 3 stars on Mochi, unlocks Lulu at 3 stars, and unlocks 3 accessories!
    const accOrder = ['hat-ribbon', 'neck-sunny', 'hat-crown', 'face-star', 'neck-bowtie'];
    const r1 = store.recordPetCareCycle('dino', 'mochi', accOrder);
    expect(r1.petStars).toBe(1);
    expect(r1.unlockedAccessoryId).toBe('hat-crown');
    expect(r1.newlyUnlockedPetIds).toEqual([]);

    store.recordPetCareCycle('dino', 'mochi', accOrder);
    const r3 = store.recordPetCareCycle('dino', 'mochi', accOrder);
    expect(r3.petStars).toBe(3);
    expect(r3.totalStarsEarned).toBe(3);
    expect(r3.newlyUnlockedPetIds).toEqual(['lulu']);

    // Switch to newly unlocked Lulu and equip unlocked hat
    store.selectPetPal('dino', 'lulu');
    store.equipPetAccessory('dino', 'lulu', 'hat', 'hat-crown');
    store.markPetAccessoriesSeen('dino');

    // Save 20 Polaroids -> bounded cleanly to 18 max
    for (let i = 0; i < 20; i++) {
      store.savePetPhoto('dino', {
        id: `snap-${i}`,
        petId: 'lulu',
        station: 'play',
        dataUrl: `data:image/jpeg;base64,SNAP${i}`,
        createdAt: 1000 + i,
      });
    }
    expect(store.getProfile('dino').petPals.photos.length).toBe(18);
    expect(store.getProfile('dino').petPals.photos[0].id).toBe('snap-19');
    store.deletePetPhoto('dino', 'snap-19');
    expect(store.getProfile('dino').petPals.photos.length).toBe(17);

    // Parent Gate settings & unlock-all for sibling profile
    store.setPetPalsSettings({ labelLang: 'id', bgmEnabled: false });
    store.unlockAllPetPals('bunny', accOrder);

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().petPalsSettings).toEqual({ labelLang: 'id', bgmEnabled: false });
    expect(reloaded.getProfile('dino').petPals.selectedPetId).toBe('lulu');
    expect(reloaded.getProfile('dino').petPals.equippedByPet.lulu.hat).toBe('hat-crown');
    expect(reloaded.getProfile('dino').petPals.unseenAccessoryIds).toEqual([]);
    expect(reloaded.getProfile('dino').petPals.photos.length).toBe(17);
    expect(reloaded.getProfile('bunny').petPals.unlockedPetIds.length).toBe(6);
    expect(reloaded.getProfile('bunny').petPals.unlockedAccessoryIds).toContain('neck-bowtie');
  });

  it('migrates v13 saves cleanly and persists Tank Royale progress, garage purchases, upgrades & Parent Gate', () => {
    const mem = createMemoryStorage();
    mem.setItem(
      'kiddoplay_state_v1',
      JSON.stringify({
        version: 13,
        activeProfileId: 'dino',
        profiles: {
          dino: {
            id: 'dino',
            petPals: { selectedPetId: 'bobo' },
          },
        },
      })
    );

    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(14);
    expect(store.getState().tankRoyaleSettings).toEqual({ easyAim: false, bgmEnabled: false });

    const initial = store.getProfile('dino').tankRoyale;
    expect(initial.highestUnlockedStage).toBe(1);
    expect(initial.selectedTankId).toBe('scout');
    expect(initial.unlockedTankIds).toEqual(['scout']);
    expect(initial.globalUpgrades).toEqual({ cannon: 1, armor: 1, engine: 1, radar: 1 });

    // Defeat still keeps hit points earned, does not unlock stage 2
    const loss = store.recordTankRoyaleMatch('dino', {
      stageId: 1,
      won: false,
      pointsEarned: 95,
      kos: 1,
    });
    expect(loss.unlockedNextStage).toBe(false);
    expect(loss.pointBank).toBe(95);
    expect(store.getProfile('dino').tankRoyale.highestUnlockedStage).toBe(1);

    // Win Stage 1 with 3 stars + 250 pts -> unlocks Stage 2
    const win = store.recordTankRoyaleMatch('dino', {
      stageId: 1,
      won: true,
      pointsEarned: 250,
      starsEarned: 3,
      kos: 2,
    });
    expect(win.unlockedNextStage).toBe(true);
    expect(win.newBestStars).toBe(true);
    expect(win.pointBank).toBe(345);
    expect(store.getProfile('dino').tankRoyale.highestUnlockedStage).toBe(2);
    expect(store.getProfile('dino').tankRoyale.starsByStage[1]).toBe(3);

    // Buy Frosty tank (280 pts) & upgrade engine (not enough after purchase)
    expect(store.buyTankRoyaleTank('dino', 'frosty', 280)).toBe(true);
    expect(store.getProfile('dino').tankRoyale.selectedTankId).toBe('frosty');
    expect(store.getProfile('dino').tankRoyale.pointBank).toBe(65);
    expect(store.upgradeTankRoyaleGlobal('dino', 'engine', 90)).toBe(false);

    // Expedition wave adds points & records best wave
    const exp = store.recordTankRoyaleExpedition('dino', 4, 300, 9);
    expect(exp.isNewBestWave).toBe(true);
    expect(exp.pointBank).toBe(365);

    // Now global & per-tank special upgrades + skin swap + tutorial flag succeed
    expect(store.upgradeTankRoyaleGlobal('dino', 'cannon', 120)).toBe(true);
    expect(store.upgradeTankRoyaleSpecial('dino', 'frosty', 140)).toBe(true);
    store.setTankRoyaleSkin('dino', 'crimson');
    expect(store.getProfile('dino').tankRoyale.cameraTutorialSeen).toBe(false);
    const tut1 = store.completeTankRoyaleTutorial('dino', 100);
    expect(tut1.rewarded).toBe(true);
    const tut2 = store.completeTankRoyaleTutorial('dino', 100);
    expect(tut2.rewarded).toBe(false); // One-time starter coin reward

    // Parent Gate settings & unlock-all
    store.setTankRoyaleSettings({ easyAim: true, bgmEnabled: false });
    store.unlockAllTankRoyale('bunny');

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().tankRoyaleSettings).toEqual({ easyAim: true, bgmEnabled: false });
    const d = reloaded.getProfile('dino').tankRoyale;
    expect(d.selectedTankId).toBe('frosty');
    expect(d.selectedSkinId).toBe('crimson');
    expect(d.globalUpgrades.cannon).toBe(2);
    expect(d.specialLevelByTank.frosty).toBe(2);
    expect(d.bestExpeditionWave).toBe(4);
    expect(d.totalKOs).toBe(12);
    expect(d.cameraTutorialSeen).toBe(true);
    expect(reloaded.getProfile('bunny').tankRoyale.highestUnlockedStage).toBe(20);
    expect(reloaded.getProfile('bunny').tankRoyale.unlockedTankIds.length).toBe(6);
  });

  it('migrates v14 -> v15 cleanly and initializes Discovery World defaults and catalog consistency', () => {
    const mem = createMemoryStorage();
    mem.setItem(
      'kiddoplay_state_v1',
      JSON.stringify({
        version: 14,
        activeProfileId: 'bunny',
        tankRoyaleSettings: { easyAim: true, bgmEnabled: true },
        profiles: {
          bunny: {
            id: 'bunny',
            tankRoyale: { highestUnlockedStage: 6, pointBank: 420, selectedTankId: 'scout' },
          },
        },
      })
    );

    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(15);
    expect(store.getState().activeProfileId).toBe('bunny');
    expect(store.getProfile('bunny').tankRoyale.highestUnlockedStage).toBe(6);
    expect(store.getProfile('bunny').tankRoyale.pointBank).toBe(420);

    expect(store.getState().discoveryWorldSettings).toEqual({
      labelLang: 'id',
      bgmEnabled: true,
      toddlerAssist: true,
    });

    for (const pid of ['dino', 'bunny', 'fox'] as const) {
      expect(store.getProfile(pid).discoveryWorld).toEqual({
        avatarGender: 'boy',
        earnedStarIds: [],
        unlockedCosmeticIds: [],
        unseenExperimentIds: [],
        unseenCosmeticIds: [],
        equipped: { ...DEFAULT_DISCOVERY_COSMETICS },
        completedProjects: [],
      });
    }

    // Verify Discovery World catalog consistency (24 stars, 12 experiments, 12 milestone cosmetics)
    expect(DISCOVERY_STARS).toHaveLength(TOTAL_DISCOVERY_STARS);
    expect(ALL_DISCOVERY_STAR_IDS).toHaveLength(24);
    expect(DISCOVERY_EXPERIMENTS).toHaveLength(12);
    const unlockables = DISCOVERY_COSMETICS.filter((c) => c.unlockStars > 0).sort(
      (a, b) => a.unlockStars - b.unlockStars
    );
    expect(unlockables.map((c) => c.unlockStars)).toEqual([
      2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24,
    ]);
    expect(unlockables.map((c) => c.id)).toEqual([...DISCOVERY_STAR_MILESTONE_COSMETICS]);
  });

  it('tracks Discovery World stars idempotently, experiment badges, and unlocks cosmetics every 2 stars', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    // 1st star (main activity): no unseen experiment, no milestone yet
    const s1 = store.recordDiscoveryStar('dino', DISCOVERY_STARS[0].id, DISCOVERY_STARS[0].isExperiment);
    expect(s1).toEqual({ newlyEarnedStar: true, newlyUnlockedCosmetics: [] });
    expect(store.getProfile('dino').discoveryWorld.earnedStarIds).toEqual([DISCOVERY_STARS[0].id]);
    expect(store.getProfile('dino').discoveryWorld.unseenExperimentIds).toEqual([]);

    // Re-earning the same star is idempotent
    const dup = store.recordDiscoveryStar('dino', DISCOVERY_STARS[0].id, DISCOVERY_STARS[0].isExperiment);
    expect(dup).toEqual({ newlyEarnedStar: false, newlyUnlockedCosmetics: [] });
    expect(store.getProfile('dino').discoveryWorld.earnedStarIds).toHaveLength(1);

    // 2nd star (experiment): unlocks 1st milestone cosmetic (2 ★) and marks experiment unseen
    const expStar = DISCOVERY_EXPERIMENTS[0];
    const s2 = store.recordDiscoveryStar('dino', expStar.id, true);
    expect(s2).toEqual({
      newlyEarnedStar: true,
      newlyUnlockedCosmetics: [DISCOVERY_STAR_MILESTONE_COSMETICS[0]],
    });
    expect(store.getProfile('dino').discoveryWorld.unseenExperimentIds).toEqual([expStar.id]);
    expect(store.getProfile('dino').discoveryWorld.unseenCosmeticIds).toEqual([
      DISCOVERY_STAR_MILESTONE_COSMETICS[0],
    ]);

    // Earn all remaining stars and verify every even star count unlocks the corresponding milestone
    const remainingStars = DISCOVERY_STARS.filter(
      (s) => s.id !== DISCOVERY_STARS[0].id && s.id !== expStar.id
    );
    const unlockedHistory: string[] = [DISCOVERY_STAR_MILESTONE_COSMETICS[0]];
    for (const star of remainingStars) {
      const countBefore = store.getProfile('dino').discoveryWorld.earnedStarIds.length;
      const res = store.recordDiscoveryStar('dino', star.id, star.isExperiment);
      expect(res.newlyEarnedStar).toBe(true);
      const countAfter = countBefore + 1;
      if (countAfter % 2 === 0) {
        const expectedCosmetic = DISCOVERY_STAR_MILESTONE_COSMETICS[countAfter / 2 - 1];
        expect(res.newlyUnlockedCosmetics).toEqual([expectedCosmetic]);
        unlockedHistory.push(expectedCosmetic);
      } else {
        expect(res.newlyUnlockedCosmetics).toEqual([]);
      }
    }

    expect(store.getProfile('dino').discoveryWorld.earnedStarIds).toHaveLength(24);
    expect(unlockedHistory).toEqual([...DISCOVERY_STAR_MILESTONE_COSMETICS]);
    expect(store.getProfile('dino').discoveryWorld.unlockedCosmeticIds).toEqual([
      ...DISCOVERY_STAR_MILESTONE_COSMETICS,
    ]);
    // Sibling profile untouched
    expect(store.getProfile('bunny').discoveryWorld.earnedStarIds).toEqual([]);
  });

  it('supports Discovery World avatar, cosmetic equipping, seen badges, settings, unlock-all, and reset', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    // Earn 2 stars so 'head-astro-star' unlocks
    store.recordDiscoveryStar('dino', 'body-puzzle', false);
    store.recordDiscoveryStar('dino', 'exp-broccoli-power', true);
    expect(store.getProfile('dino').discoveryWorld.unseenExperimentIds).toEqual([
      'exp-broccoli-power',
    ]);
    expect(store.getProfile('dino').discoveryWorld.unseenCosmeticIds).toEqual(['head-astro-star']);

    // Avatar switch
    store.setDiscoveryAvatar('dino', 'girl');
    expect(store.getProfile('dino').discoveryWorld.avatarGender).toBe('girl');

    // Equipping locked cosmetic or wrong-slot default is ignored
    store.equipDiscoveryCosmetic('dino', 'head', 'head-gold-hardhat');
    expect(store.getProfile('dino').discoveryWorld.equipped.head).toBe('default-head');
    store.equipDiscoveryCosmetic('dino', 'head', 'default-outfit');
    expect(store.getProfile('dino').discoveryWorld.equipped.head).toBe('default-head');

    // Equipping unlocked cosmetic works, and switching back to slot default works
    store.equipDiscoveryCosmetic('dino', 'head', 'head-astro-star');
    expect(store.getProfile('dino').discoveryWorld.equipped.head).toBe('head-astro-star');
    store.equipDiscoveryCosmetic('dino', 'head', 'default-head');
    expect(store.getProfile('dino').discoveryWorld.equipped.head).toBe('default-head');
    store.equipDiscoveryCosmetic('dino', 'head', 'head-astro-star');

    // Clear unseen flags & complete a project
    store.markDiscoveryJournalSeen('dino');
    store.markDiscoveryCosmeticsSeen('dino');
    store.recordDiscoveryProjectCompleted('dino', 'playground');
    store.recordDiscoveryProjectCompleted('dino', 'playground'); // idempotent
    expect(store.getProfile('dino').discoveryWorld.unseenExperimentIds).toEqual([]);
    expect(store.getProfile('dino').discoveryWorld.unseenCosmeticIds).toEqual([]);
    expect(store.getProfile('dino').discoveryWorld.completedProjects).toEqual(['playground']);

    // Settings update & sanitization
    store.setDiscoveryWorldSettings({ labelLang: 'en', bgmEnabled: false, toddlerAssist: false });
    expect(store.getState().discoveryWorldSettings).toEqual({
      labelLang: 'en',
      bgmEnabled: false,
      toddlerAssist: false,
    });
    store.setDiscoveryWorldSettings({ labelLang: 'invalid' as 'id' });
    expect(store.getState().discoveryWorldSettings.labelLang).toBe('id');
    store.setDiscoveryWorldSettings({ labelLang: 'off' });

    // Parent Gate Unlock All on sibling profile
    store.unlockAllDiscoveryWorld('fox', ALL_DISCOVERY_STAR_IDS, ALL_DISCOVERY_COSMETIC_IDS);
    expect(store.getProfile('fox').discoveryWorld.earnedStarIds).toHaveLength(24);
    expect(store.getProfile('fox').discoveryWorld.unlockedCosmeticIds).toHaveLength(
      ALL_DISCOVERY_COSMETIC_IDS.length
    );

    // Persistence check
    const reloaded = new AppStore(mem);
    expect(reloaded.getState().discoveryWorldSettings).toEqual({
      labelLang: 'off',
      bgmEnabled: false,
      toddlerAssist: false,
    });
    expect(reloaded.getProfile('dino').discoveryWorld.avatarGender).toBe('girl');
    expect(reloaded.getProfile('dino').discoveryWorld.equipped.head).toBe('head-astro-star');
    expect(reloaded.getProfile('dino').discoveryWorld.completedProjects).toEqual(['playground']);
    expect(reloaded.getProfile('fox').discoveryWorld.earnedStarIds).toHaveLength(24);

    // Reset profile clears Discovery World cleanly
    reloaded.resetProfile('dino');
    expect(reloaded.getProfile('dino').discoveryWorld).toEqual({
      avatarGender: 'boy',
      earnedStarIds: [],
      unlockedCosmeticIds: [],
      unseenExperimentIds: [],
      unseenCosmeticIds: [],
      equipped: { ...DEFAULT_DISCOVERY_COSMETICS },
      completedProjects: [],
    });
  });

  it('migrates v15 state cleanly and manages Brick Blitz progress, checkpoints, cosmetics, and unlock-all', () => {
    const mem = createMemoryStorage();
    const v15State = {
      version: 15,
      activeProfileId: 'dino',
      audio: { muted: false, sfxEnabled: true, musicEnabled: true },
      profiles: {
        dino: {
          id: 'dino',
          snake: { highestUnlockedLevel: 3, starsByLevel: { 1: 3 } },
        },
      },
    };
    mem.setItem('kiddoplay_state_v1', JSON.stringify(v15State));

    const store = new AppStore(mem);
    expect(store.getState().version).toBeGreaterThanOrEqual(16);
    expect(store.getState().brickBlitzSettings).toEqual({
      kidsAssist: false,
      bgmEnabled: true,
    });
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(3);

    const initialBlitz = store.getProfile('dino').brickBlitz;
    expect(initialBlitz.highestUnlockedSegment).toBe(1);
    expect(initialBlitz.unlockedPaddleIds).toEqual(['vault-terracotta']);
    expect(initialBlitz.unlockedTrailIds).toEqual(['kinetic-white']);
    expect(initialBlitz.checkpoint).toBeNull();

    // Record campaign level clears and segment 1 completion
    const clear1 = store.recordBrickBlitzLevelClear('dino', {
      mode: 'campaign',
      levelId: 1,
      segmentIndex: 0,
      levelInSegment: 0,
      starsEarned: 3,
      runScore: 4200,
      bricksBroken: 340,
      peakBalls: 185,
      segmentCompleted: false,
    });
    expect(clear1.newBestStars).toBe(true);
    expect(clear1.unlockedNextSegment).toBe(false);

    // Boss level 10 clears Segment 1 and unlocks Segment 2 + prism-cyan paddle
    const bossClear = store.recordBrickBlitzLevelClear('dino', {
      mode: 'campaign',
      levelId: 10,
      segmentIndex: 0,
      levelInSegment: 9,
      starsEarned: 3,
      runScore: 48500,
      bricksBroken: 420,
      peakBalls: 300,
      segmentCompleted: true,
    });
    expect(bossClear.unlockedNextSegment).toBe(true);
    expect(bossClear.newlyUnlockedPaddles).toContain('prism-cyan');

    store.selectBrickBlitzPaddle('dino', 'prism-cyan');
    expect(store.getProfile('dino').brickBlitz.selectedPaddleId).toBe('prism-cyan');
    // Cannot equip locked paddle
    store.selectBrickBlitzPaddle('dino', 'citadel-imperial');
    expect(store.getProfile('dino').brickBlitz.selectedPaddleId).toBe('prism-cyan');

    // Checkpoint save and clear (inter-level break only)
    store.saveBrickBlitzCheckpoint('dino', {
      mode: 'campaign',
      segmentIndex: 1,
      levelInSegment: 3,
      hearts: 2,
      score: 14200,
      streak: 3,
      nextLaunchBalls: 2,
      bricksBrokenInRun: 980,
      peakBallsInRun: 260,
      levelsClearedInRun: 3,
    });
    expect(store.getProfile('dino').brickBlitz.checkpoint?.levelInSegment).toBe(3);

    // Ironman run end updates records and clears checkpoint
    store.recordBrickBlitzRunEnd('dino', {
      mode: 'ironman',
      segmentIndex: 1,
      highestClearedLevel: 14,
      runScore: 62000,
      bricksBroken: 1200,
      peakBalls: 295,
    });
    const afterIronman = store.getProfile('dino').brickBlitz;
    expect(afterIronman.bestIronmanLevel).toBe(14);
    expect(afterIronman.bestIronmanScore).toBe(62000);
    expect(afterIronman.checkpoint).toBeNull();

    // Parent Gate settings & unlock-all on sibling profile
    store.setBrickBlitzSettings({ kidsAssist: true, bgmEnabled: false });
    store.unlockAllBrickBlitz('bunny');
    expect(store.getProfile('bunny').brickBlitz.highestUnlockedSegment).toBe(8);
    expect(store.getProfile('bunny').brickBlitz.unlockedPaddleIds).toHaveLength(8);
    expect(store.getProfile('bunny').brickBlitz.unlockedTrailIds).toHaveLength(8);

    // Reload persistence verification
    const reloaded = new AppStore(mem);
    expect(reloaded.getState().brickBlitzSettings).toEqual({
      kidsAssist: true,
      bgmEnabled: false,
    });
    expect(reloaded.getProfile('dino').brickBlitz.highestUnlockedSegment).toBe(2);
    expect(reloaded.getProfile('dino').brickBlitz.selectedPaddleId).toBe('prism-cyan');
    expect(reloaded.getProfile('bunny').brickBlitz.highestUnlockedSegment).toBe(8);
  });

  it('persists Ice Bonk cup progress, arena wins, unlocks, and parent settings', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    const initial = store.getProfile('dino').iceBonk;
    expect(store.getState().version).toBeGreaterThanOrEqual(17);
    expect(initial.highestCupRound).toBe(1);
    expect(initial.unlockedSkaterIds).toEqual(['pip', 'bibi', 'foxy', 'bubu', 'koko', 'mimi']);
    expect(initial.unlockedGoalieIds).toEqual(['wally', 'frosty', 'ollie', 'santa']);
    expect(getIceBonkTotalStars(initial)).toBe(0);

    // Win Cup Round 1 with margin 3 -> 3 Cup stars + 1 Arena star + Hat Trick milestone = 5 stars -> unlocks pogo & tux!
    const r1 = store.recordIceBonkMatch('dino', {
      mode: 'cup-1p',
      rule: 'classic',
      arenaId: 'toybox-stadium',
      cupRound: 1,
      p1Won: true,
      p1Goals: 4,
      p2Goals: 1,
      p1Bonks: 3,
    });
    expect(r1.cupStarsEarned).toBe(3);
    expect(r1.unlockedNextCupRound).toBe(true);
    expect(r1.newlyEarnedMilestones).toContain('hat-trick');
    expect(r1.newlyUnlockedSkaters).toContain('pogo');
    expect(r1.newlyUnlockedGoalies).toContain('tux');

    const afterR1 = store.getProfile('dino').iceBonk;
    expect(afterR1.highestCupRound).toBe(2);
    expect(getIceBonkTotalStars(afterR1)).toBe(5);

    // Select unlocked skater/goalie/arena/ambience, ignore locked skater
    store.setIceBonkSelections('dino', {
      skaterId: 'pogo',
      goalieId: 'tux',
      arenaId: 'polar-igloo',
      ambienceId: 'aurora',
    });
    expect(store.getProfile('dino').iceBonk.selectedSkaterId).toBe('pogo');
    expect(store.getProfile('dino').iceBonk.selectedGoalieId).toBe('tux');
    expect(store.getProfile('dino').iceBonk.selectedArenaId).toBe('polar-igloo');
    expect(store.getProfile('dino').iceBonk.selectedAmbienceId).toBe('aurora');
    store.setIceBonkSelections('dino', { skaterId: 'rexy' });
    expect(store.getProfile('dino').iceBonk.selectedSkaterId).toBe('pogo');

    // 2P match grants two-player-match milestone
    const versus = store.recordIceBonkMatch('dino', {
      mode: 'versus-2p',
      rule: 'bonk-battle',
      arenaId: 'candy-carnival',
      p1Won: true,
      p1Goals: 2,
      p2Goals: 1,
      p1Bonks: 5,
    });
    expect(versus.newlyEarnedMilestones).toContain('two-player-match');

    // Parent Gate settings & unlock-all on sibling profile
    store.setIceBonkSettings({ kidsAssist: true, bgmEnabled: false });
    store.unlockAllIceBonk('bunny');
    expect(store.getProfile('bunny').iceBonk.highestCupRound).toBe(5);
    expect(store.getProfile('bunny').iceBonk.unlockedSkaterIds).toHaveLength(10);
    expect(store.getProfile('bunny').iceBonk.unlockedGoalieIds).toHaveLength(6);

    // Reload persistence check
    const reloaded = new AppStore(mem);
    expect(reloaded.getState().iceBonkSettings).toEqual({
      kidsAssist: true,
      bgmEnabled: false,
    });
    expect(reloaded.getProfile('dino').iceBonk.highestCupRound).toBe(2);
    expect(reloaded.getProfile('dino').iceBonk.selectedSkaterId).toBe('pogo');
    expect(reloaded.getProfile('bunny').iceBonk.unlockedSkaterIds).toHaveLength(10);
  });

  it('persists Cosmo Gulp progress, relics, Hangar purchases, tutorial reward, and parent settings', () => {
    const mem = createMemoryStorage();
    const store = new AppStore(mem);

    expect(store.getState().version).toBeGreaterThanOrEqual(18);
    expect(store.getState().cosmoGulpSettings).toEqual({
      kidsAssist: true,
      bgmEnabled: true,
    });

    const initial = store.getProfile('dino').cosmoGulp;
    expect(initial.tutorialSeen).toBe(false);
    expect(initial.highestUnlockedLevel).toBe(1);
    expect(initial.unlockedPilotIds).toEqual(['zib', 'luma']);
    expect(getCosmoGulpTotalStars(initial)).toBe(0);

    // Tutorial grants 100 bonus coins once
    store.markCosmoGulpTutorialSeen('dino', 100);
    store.markCosmoGulpTutorialSeen('dino', 100);
    expect(store.getProfile('dino').cosmoGulp.tutorialSeen).toBe(true);
    expect(store.getProfile('dino').cosmoGulp.coinBank).toBe(100);

    // Record campaign part 1 clear with 2 stars & 3 relics
    const r1 = store.recordCosmoGulpRun('dino', {
      mode: 'campaign',
      chapterId: 'sunny-toytown',
      levelId: 1,
      stars: 2,
      score: 1200,
      coinsEarned: 45,
      relicsFound: 3,
      swallowedCount: 85,
      bestCombo: 4,
      won: true,
    });
    expect(r1.isNewHighScore).toBe(true);
    expect(r1.unlockedNextLevel).toBe(true);
    expect(store.getProfile('dino').cosmoGulp.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('dino').cosmoGulp.coinBank).toBe(145);

    // Purchase pilot Bloop (80 coins), reject unaffordable Nova (320 coins)
    expect(store.unlockCosmoGulpCosmetic('dino', 'pilot', 'bloop', 80)).toBe(true);
    expect(store.getProfile('dino').cosmoGulp.selectedPilotId).toBe('bloop');
    expect(store.getProfile('dino').cosmoGulp.coinBank).toBe(65);
    expect(store.unlockCosmoGulpCosmetic('dino', 'pilot', 'nova', 320)).toBe(false);

    // Rival Scramble win adds 1 bonus star
    store.recordCosmoGulpRun('dino', {
      mode: 'rival-scramble',
      chapterId: 'sunny-toytown',
      stars: 1,
      score: 2400,
      coinsEarned: 60,
      relicsFound: 0,
      swallowedCount: 120,
      bestCombo: 5,
      won: true,
    });
    expect(getCosmoGulpTotalStars(store.getProfile('dino').cosmoGulp)).toBe(3);

    // Relic Master star when >= 9 relics collected across Chapter 1 (parts 1..4)
    for (const lvl of [2, 3, 4]) {
      store.recordCosmoGulpRun('dino', {
        mode: 'campaign',
        chapterId: 'sunny-toytown',
        levelId: lvl,
        stars: 3,
        score: 2800,
        coinsEarned: 50,
        relicsFound: 2,
        swallowedCount: 90,
        bestCombo: 5,
        won: true,
      });
    }
    expect(store.getProfile('dino').cosmoGulp.relicMasterChapters).toContain('sunny-toytown');
    // 2 + 3 + 3 + 3 campaign + 1 rival + 1 relic master = 13 stars
    expect(getCosmoGulpTotalStars(store.getProfile('dino').cosmoGulp)).toBe(13);

    // Parent Gate settings & unlock-all on sibling profile
    store.setCosmoGulpSettings({ kidsAssist: false, bgmEnabled: false });
    store.unlockAllCosmoGulp('fox');
    expect(store.getProfile('fox').cosmoGulp.highestUnlockedLevel).toBe(20);
    expect(store.getProfile('fox').cosmoGulp.unlockedPilotIds).toHaveLength(6);
    expect(store.getProfile('fox').cosmoGulp.unlockedRingIds).toHaveLength(6);
    expect(store.getProfile('fox').cosmoGulp.unlockedTrailIds).toHaveLength(6);
    expect(store.getProfile('fox').cosmoGulp.unlockedVortexIds).toHaveLength(6);
    expect(store.getProfile('fox').cosmoGulp.unlockedBurstIds).toHaveLength(6);

    // Unlock and equip Vortex & Burst cosmetics
    expect(store.getProfile('dino').cosmoGulp.selectedVortexId).toBe('cosmic-nebula');
    expect(store.getProfile('dino').cosmoGulp.selectedBurstId).toBe('classic-star');
    expect(store.unlockCosmoGulpCosmetic('dino', 'vortex', 'molten-lava', 120)).toBe(true);
    expect(store.getProfile('dino').cosmoGulp.selectedVortexId).toBe('molten-lava');
    expect(store.unlockCosmoGulpCosmetic('dino', 'burst', 'pixel-cubes', 110)).toBe(true);
    expect(store.getProfile('dino').cosmoGulp.selectedBurstId).toBe('pixel-cubes');

    const reloaded = new AppStore(mem);
    expect(reloaded.getState().cosmoGulpSettings).toEqual({
      kidsAssist: false,
      bgmEnabled: false,
    });
    expect(reloaded.getProfile('dino').cosmoGulp.selectedPilotId).toBe('bloop');
    expect(reloaded.getProfile('dino').cosmoGulp.selectedVortexId).toBe('molten-lava');
    expect(reloaded.getProfile('dino').cosmoGulp.selectedBurstId).toBe('pixel-cubes');
    expect(reloaded.getProfile('fox').cosmoGulp.highestUnlockedLevel).toBe(20);
  });
});

interface MockBackupControl {
  adapter: StorageBackupAdapter;
  idbReadCalls: number;
  idbWriteCalls: string[];
  cookieWriteCalls: string[];
  getIdb(): string | null;
  getCookie(): string | null;
  setIdb(value: string | null): void;
  setCookie(value: string | null): void;
  resolvePendingRead?: () => void;
}

function createMockBackup(opts: {
  idb?: string | null;
  cookie?: string | null;
  deferRead?: boolean;
} = {}): MockBackupControl {
  let idbValue: string | null = opts.idb ?? null;
  let cookieValue: string | null = opts.cookie ?? null;
  const idbWriteCalls: string[] = [];
  const cookieWriteCalls: string[] = [];
  const control: MockBackupControl = {
    idbReadCalls: 0,
    idbWriteCalls,
    cookieWriteCalls,
    getIdb: () => idbValue,
    getCookie: () => cookieValue,
    setIdb: (value) => {
      idbValue = value;
    },
    setCookie: (value) => {
      cookieValue = value;
    },
    adapter: {
      readIdbState: () => {
        control.idbReadCalls += 1;
        const snapshot = idbValue;
        if (opts.deferRead) {
          return new Promise<string | null>((resolve) => {
            control.resolvePendingRead = () => resolve(snapshot);
          });
        }
        return Promise.resolve(snapshot);
      },
      writeIdbState: (json) => {
        idbValue = json;
        idbWriteCalls.push(json);
        return Promise.resolve();
      },
      readCookieState: () => cookieValue,
      writeCookieState: (encoded) => {
        cookieValue = encoded;
        cookieWriteCalls.push(encoded);
      },
    },
  };
  return control;
}

function buildMaxedOutState() {
  const mem = createMemoryStorage();
  const store = new AppStore(mem);
  for (const pid of ['dino', 'bunny', 'fox'] as const) {
    for (let lvl = 1; lvl <= 16; lvl++) {
      store.recordSnakeRun(pid, lvl, 1000 + lvl * 50, 3, 16);
    }
    for (let lvl = 1; lvl <= 24; lvl++) {
      store.recordRollRun(pid, lvl, 80 + lvl, 3, 24);
    }
    store.unlockAllRollSkins(pid, ALL_BALL_SKIN_IDS);
    for (let lvl = 1; lvl <= 24; lvl++) {
      store.recordStarPopRun(pid, lvl, 500 + lvl * 20, 3, 24);
    }
    store.recordJellyBlocksRun(pid, 'falling', 4500, 3);
    store.recordJellyBlocksRun(pid, 'placement', 6200, 3);
    for (let lvl = 1; lvl <= 16; lvl++) {
      store.recordTurboRun(pid, lvl, 120 + lvl, 3, 16);
    }
    store.unlockAllTurboCars(pid, ALL_TURBO_CAR_IDS);
    store.unlockAllMathStages(pid);
    store.unlockAllMathStickers(pid, ALL_MATH_STICKER_IDS);
    for (let stage = 1; stage <= 30; stage++) {
      const worldId = Math.floor((stage - 1) / 5) + 1;
      const stageInWorld = ((stage - 1) % 5) + 1;
      store.recordMathPlayStage({
        profileId: pid,
        worldId,
        stageInWorld,
        stageId: stage,
        starsEarned: 3,
        skillDeltas: { counting: { answered: 3, firstTryCorrect: 3 } },
        allStickerIds: ALL_MATH_STICKER_IDS,
      });
    }
    store.unlockAllMazeTalesEpisodes(pid);
    store.unlockAllMazeTalesHats(pid, ALL_MAZE_HAT_IDS);
    for (let lvl = 1; lvl <= 40; lvl++) {
      const ch = Math.floor((lvl - 1) / 5) + 1;
      const ep = ((lvl - 1) % 5) + 1;
      store.recordMazeTalesRun(pid, lvl, ch, ep, 3);
    }
    store.unlockAllPixelPalsLevels(pid, 36);
    store.unlockAllPixelPalsEffects(pid, ALL_PIXEL_EFFECT_IDS);
    for (let lvl = 1; lvl <= 36; lvl++) {
      store.recordPixelPalsRun(pid, lvl, 3500 + lvl * 100, 22.5, 3);
    }
    store.savePixelPalsSnapshot(pid, {
      levelId: 36,
      painted: '1'.repeat(256),
      stage: 2,
      selectedColor: 1,
      streak: 12,
      bestStreak: 20,
      cellPoints: 500,
      colorClearPoints: 200,
      sparklePoints: 100,
      sparkleFound: [1, 2, 3],
      mistakes: 0,
      magnifierUses: 0,
      comboMeter: 5,
      powerUps: ['bucket', 'bomb'],
      elapsed: 40.5,
      mysteryRevealed: true,
      rngState: 99,
    });
    for (let i = 1; i <= 114; i++) {
      store.recordMagicTraceCompletion(pid, `sheet-${i}`, [
        { kind: 'brush', id: 'sparkles' },
        { kind: 'guide', id: 'bee' },
      ]);
    }
    store.unlockAllLogicLandStages(pid);
    store.unlockAllLogicLandToys(
      pid,
      Array.from({ length: 36 }, (_, idx) => `logic-toy-${idx + 1}`)
    );
    store.grantLogicLandAchievements(
      pid,
      Array.from({ length: 12 }, (_, idx) => `ach-${idx + 1}`)
    );
    for (let st = 1; st <= 90; st++) {
      store.recordLogicLandStageComplete(pid, {
        stageId: st,
        worldId: 'numbers',
        stageNumber: 10,
        starsEarned: 3,
        isMix: st % 9 === 0,
        preferredToyIds: [],
        allToyIds: [],
      });
    }
    store.unlockAllPetPals(pid, [
      'hat-ribbon',
      'neck-sunny',
      'hat-crown',
      'face-star',
      'neck-bowtie',
    ]);
    for (const petId of ['mochi', 'bobo', 'lulu', 'pipi', 'koko', 'dodo'] as const) {
      for (let i = 0; i < 3; i++) {
        store.recordPetCareCycle(pid, petId, ['hat-ribbon', 'neck-sunny', 'hat-crown']);
      }
    }
    for (let i = 0; i < 18; i++) {
      store.savePetPhoto(pid, {
        id: `photo-${pid}-${i}`,
        petId: 'mochi',
        station: 'play',
        dataUrl: `data:image/jpeg;base64,${'A'.repeat(4000)}`,
        createdAt: 1000 + i,
      });
    }
    store.unlockAllTankRoyale(pid);
    for (let st = 1; st <= 20; st++) {
      store.recordTankRoyaleMatch(pid, {
        stageId: st,
        won: true,
        pointsEarned: 300,
        starsEarned: 3,
        kos: 3,
      });
    }
    store.unlockAllDiscoveryWorld(pid, ALL_DISCOVERY_STAR_IDS, ALL_DISCOVERY_COSMETIC_IDS);
    store.recordDiscoveryProjectCompleted(pid, 'playground');
    store.unlockAllBrickBlitz(pid);
    for (let lvl = 1; lvl <= 80; lvl++) {
      store.recordBrickBlitzLevelClear(pid, {
        mode: 'campaign',
        levelId: lvl,
        segmentIndex: Math.floor((lvl - 1) / 10),
        levelInSegment: (lvl - 1) % 10,
        starsEarned: 3,
        runScore: 50000,
        bricksBroken: 400,
        peakBalls: 250,
        segmentCompleted: lvl % 10 === 0,
      });
    }
    store.unlockAllIceBonk(pid);
    for (let round = 1; round <= 5; round++) {
      store.recordIceBonkMatch(pid, {
        mode: 'cup-1p',
        rule: 'classic',
        arenaId: 'toybox-stadium',
        cupRound: round,
        p1Won: true,
        p1Goals: 5,
        p2Goals: 1,
        p1Bonks: 4,
      });
    }
    store.unlockAllCosmoGulp(pid);
    store.markCosmoGulpTutorialSeen(pid, 100);
    for (let lvl = 1; lvl <= 20; lvl++) {
      store.recordCosmoGulpRun(pid, {
        mode: 'campaign',
        chapterId: 'sunny-toytown',
        levelId: lvl,
        stars: 3,
        score: 95000,
        coinsEarned: 70,
        relicsFound: 3,
        swallowedCount: 180,
        bestCombo: 5,
        won: true,
      });
    }
  }
  store.setActiveProfile('fox');
  return store.getState();
}

describe('AppStore backup resilience', () => {
  it('scores a fresh default state as 0 and increases with meaningful progress', () => {
    const def = createDefaultState();
    expect(computeStateProgressScore(def)).toBe(0);

    const store = new AppStore(createMemoryStorage());
    store.recordSnakeRun('dino', 1, 200, 2, 16);
    expect(computeStateProgressScore(store.getState())).toBeGreaterThan(0);
  });

  it('recovers full progress from IndexedDB when localStorage is empty or corrupted', async () => {
    const seedMem = createMemoryStorage();
    const seed = new AppStore(seedMem);
    seed.recordSnakeRun('dino', 1, 250, 3, 16);
    seed.recordRollRun('bunny', 1, 60, 2, 24);
    seed.savePetPhoto('fox', {
      id: 'snap-1',
      petId: 'mochi',
      station: 'bath',
      dataUrl: 'data:image/jpeg;base64,HELLO',
      createdAt: 1234,
    });
    const savedJson = seedMem.getItem('kiddoplay_state_v1')!;

    // Case 1: Empty localStorage
    const emptyMem = createMemoryStorage();
    const backup1 = createMockBackup({ idb: savedJson });
    const store1 = new AppStore(emptyMem, backup1.adapter);
    let notified = 0;
    store1.subscribe(() => {
      notified += 1;
    });
    const recovered1 = await store1.hydrateFromBackups();
    expect(recovered1).toBe(true);
    expect(notified).toBeGreaterThanOrEqual(1);
    expect(store1.getProfile('dino').snake.highestUnlockedLevel).toBe(2);
    expect(store1.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store1.getProfile('bunny').roll.coinBank).toBe(60);
    expect(store1.getProfile('fox').petPals.photos).toHaveLength(1);
    expect(emptyMem.getItem('kiddoplay_state_v1')).toBeTruthy();
    expect(backup1.getCookie()).toBeTruthy();

    // Case 2: Corrupted localStorage JSON
    const corruptMem = createMemoryStorage({ kiddoplay_state_v1: '{corrupt json!!' });
    const backup2 = createMockBackup({ idb: savedJson });
    const store2 = new AppStore(corruptMem, backup2.adapter);
    const recovered2 = await store2.hydrateFromBackups();
    expect(recovered2).toBe(true);
    expect(store2.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store2.getProfile('fox').petPals.photos[0].id).toBe('snap-1');
    expect(JSON.parse(corruptMem.getItem('kiddoplay_state_v1')!).profiles.dino.snake.starsByLevel[1]).toBe(3);

    // Case 3: Fresh default 0-progress JSON in localStorage while IDB still holds progress
    const blankMem = createMemoryStorage({
      kiddoplay_state_v1: JSON.stringify(createDefaultState()),
    });
    const backup3 = createMockBackup({ idb: savedJson });
    const store3 = new AppStore(blankMem, backup3.adapter);
    const recovered3 = await store3.hydrateFromBackups();
    expect(recovered3).toBe(true);
    expect(store3.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store3.getProfile('bunny').roll.highestUnlockedLevel).toBe(2);
  });

  it('recovers missing Pet Pals photos from IndexedDB when localStorage holds a photo-stripped copy', async () => {
    const seedMem = createMemoryStorage();
    const seed = new AppStore(seedMem);
    seed.recordSnakeRun('dino', 1, 200, 3, 16);
    seed.savePetPhoto('dino', {
      id: 'polaroid-1',
      petId: 'mochi',
      station: 'play',
      dataUrl: 'data:image/jpeg;base64,PHOTO_DATA',
      createdAt: 42,
    });
    const fullJson = seedMem.getItem('kiddoplay_state_v1')!;

    const stripped = JSON.parse(fullJson);
    stripped.profiles.dino.petPals.photos = [];
    const mem = createMemoryStorage({ kiddoplay_state_v1: JSON.stringify(stripped) });
    const backup = createMockBackup({ idb: fullJson });
    const store = new AppStore(mem, backup.adapter);

    expect(store.getProfile('dino').petPals.photos).toHaveLength(0);
    const recovered = await store.hydrateFromBackups();
    expect(recovered).toBe(true);
    expect(store.getProfile('dino').petPals.photos).toHaveLength(1);
    expect(store.getProfile('dino').petPals.photos[0].id).toBe('polaroid-1');
  });

  it('guards IndexedDB against overwrite before hydration completes and preserves tapped activeProfileId', async () => {
    const seedMem = createMemoryStorage();
    const seed = new AppStore(seedMem);
    seed.recordSnakeRun('dino', 1, 300, 3, 16);
    seed.recordRollRun('bunny', 1, 75, 3, 24);
    seed.recordTankRoyaleMatch('fox', {
      stageId: 1,
      won: true,
      pointsEarned: 220,
      starsEarned: 2,
      kos: 2,
    });
    seed.setActiveProfile('bunny');
    const savedJson = seedMem.getItem('kiddoplay_state_v1')!;

    const emptyMem = createMemoryStorage();
    const backup = createMockBackup({ idb: savedJson, deferRead: true });
    const store = new AppStore(emptyMem, backup.adapter);

    // User taps Dino right at boot before async IDB read resolves
    store.setActiveProfile('dino');
    expect(store.getState().activeProfileId).toBe('dino');
    expect(backup.idbWriteCalls).toHaveLength(0);
    expect(backup.cookieWriteCalls).toHaveLength(0);
    expect(emptyMem.getItem('kiddoplay_state_v1')).toBeNull();

    // Now allow IDB read to resolve
    backup.resolvePendingRead!();
    const recovered = await store.hydrateFromBackups();
    expect(recovered).toBe(true);
    expect(store.getState().activeProfileId).toBe('dino');
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('bunny').roll.coinBank).toBe(75);
    expect(store.getProfile('fox').tankRoyale.highestUnlockedStage).toBe(2);
    expect(JSON.parse(backup.getIdb()!).activeProfileId).toBe('dino');
    expect(JSON.parse(emptyMem.getItem('kiddoplay_state_v1')!).activeProfileId).toBe('dino');
  });

  it('restores core progress synchronously from compact Cookie when localStorage and IndexedDB are empty', async () => {
    const seed = new AppStore(createMemoryStorage());
    seed.recordSnakeRun('dino', 1, 220, 3, 16);
    seed.recordRollRun('bunny', 1, 55, 2, 24);
    seed.recordStarPopRun('fox', 1, 640, 3, 20);
    seed.setActiveProfile('fox');
    const cookie = encodeCoreCookie(seed.getState());
    expect(cookie.length).toBeLessThanOrEqual(CORE_COOKIE_MAX_ENCODED_BYTES);

    const emptyMem = createMemoryStorage();
    const backup = createMockBackup({ idb: null, cookie });
    const store = new AppStore(emptyMem, backup.adapter);

    // Restored synchronously before awaiting IndexedDB!
    expect(store.getState().activeProfileId).toBe('fox');
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store.getProfile('bunny').roll.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('bunny').roll.coinBank).toBe(55);
    expect(store.getProfile('fox').starPop.highestUnlockedLevel).toBe(2);
    expect(store.getProfile('fox').starPop.starsByLevel[1]).toBe(3);

    // Hydration self-heals localStorage and IndexedDB from the recovered state
    await store.hydrateFromBackups();
    expect(emptyMem.getItem('kiddoplay_state_v1')).toBeTruthy();
    expect(backup.getIdb()).toBeTruthy();
    expect(JSON.parse(backup.getIdb()!).profiles.dino.snake.starsByLevel[1]).toBe(3);
  });

  it('upgrades cookie-recovered boot state with full IndexedDB state when IndexedDB has richer progress', async () => {
    const seedMem = createMemoryStorage();
    const seed = new AppStore(seedMem);
    seed.recordSnakeRun('dino', 1, 220, 3, 16);
    seed.savePetPhoto('dino', {
      id: 'rich-photo',
      petId: 'mochi',
      station: 'care',
      dataUrl: 'data:image/jpeg;base64,FULLIDB',
      createdAt: 55,
    });
    const fullJson = seedMem.getItem('kiddoplay_state_v1')!;
    const cookie = encodeCoreCookie(seed.getState());

    const emptyMem = createMemoryStorage();
    const backup = createMockBackup({ idb: fullJson, cookie });
    const store = new AppStore(emptyMem, backup.adapter);

    // Cookie restored stars immediately, without photos
    expect(store.getProfile('dino').snake.starsByLevel[1]).toBe(3);
    expect(store.getProfile('dino').petPals.photos).toHaveLength(0);

    // IDB hydration upgrades seamlessly to full state including photos
    const upgraded = await store.hydrateFromBackups();
    expect(upgraded).toBe(true);
    expect(store.getProfile('dino').petPals.photos).toHaveLength(1);
    expect(store.getProfile('dino').petPals.photos[0].id).toBe('rich-photo');
  });

  it('keeps compact Cookie strictly under 3,800 bytes (<= 3,500) even with maxed-out progress across all 3 profiles', () => {
    const maxed = buildMaxedOutState();
    const encoded = encodeCoreCookie(maxed);
    expect(encoded.length).toBeLessThanOrEqual(CORE_COOKIE_MAX_ENCODED_BYTES);
    expect(encoded.length).toBeLessThan(3800);

    const decoded = decodeCoreCookie(encoded);
    expect(decoded).not.toBeNull();
    const restored = new AppStore(createMemoryStorage(), createMockBackup({ cookie: encoded }).adapter);
    expect(restored.getState().activeProfileId).toBe('fox');
    for (const pid of ['dino', 'bunny', 'fox'] as const) {
      expect(restored.getProfile(pid).snake.highestUnlockedLevel).toBe(16);
      expect(restored.getProfile(pid).roll.highestUnlockedLevel).toBe(24);
      expect(restored.getProfile(pid).brickBlitz.highestUnlockedSegment).toBe(8);
      expect(restored.getProfile(pid).iceBonk.highestCupRound).toBe(5);
      expect(restored.getProfile(pid).cosmoGulp.highestUnlockedLevel).toBe(20);
      expect(restored.getProfile(pid).cosmoGulp.starsByLevel[20]).toBe(3);
      expect(restored.getProfile(pid).tankRoyale.highestUnlockedStage).toBe(20);
      expect(restored.getProfile(pid).pixelPals.highestUnlockedLevel).toBe(36);
      expect(restored.getProfile(pid).mathPlay.unlockedStageByWorld[6]).toBe(5);
      expect(restored.getProfile(pid).logicLand.unlockedStageByWorld.countries).toBe(10);
      expect(restored.getProfile(pid).petPals.totalStarsEarned).toBe(18);
      expect(restored.getProfile(pid).magicTrace.totalCompletions).toBe(114);
      expect(restored.getProfile(pid).snake.starsByLevel[16]).toBe(3);
      expect(restored.getProfile(pid).brickBlitz.starsByLevel[80]).toBe(3);
    }

    // Even adversarial 500-char custom string IDs stay strictly <= 3,500 bytes
    const adversarial = buildMaxedOutState();
    adversarial.profiles.dino.snake.selectedSkinId = 'x'.repeat(500);
    adversarial.profiles.bunny.roll.selectedSkinId = 'y'.repeat(500);
    adversarial.profiles.fox.turbo.selectedPaintId = 'z'.repeat(500);
    const advEncoded = encodeCoreCookie(adversarial);
    expect(advEncoded.length).toBeLessThanOrEqual(CORE_COOKIE_MAX_ENCODED_BYTES);
    expect(decodeCoreCookie(advEncoded)).not.toBeNull();
  });

  it('formats and parses cookies safely across HTTP and HTTPS adapters', () => {
    let jar = '';
    const httpCookie: CookieStorageLike = {
      getCookie: () => jar,
      setCookie: (c) => {
        jar = c;
      },
      isSecure: () => false,
    };
    writeCookieValue(CORE_COOKIE_NAME, 'abc123', httpCookie);
    expect(jar).toBe(`${CORE_COOKIE_NAME}=abc123; Path=/; Max-Age=31536000; SameSite=Lax`);
    expect(readCookieValue(CORE_COOKIE_NAME, httpCookie)).toBe('abc123');

    const httpsCookie: CookieStorageLike = {
      getCookie: () => jar,
      setCookie: (c) => {
        jar = c;
      },
      isSecure: () => true,
    };
    writeCookieValue(CORE_COOKIE_NAME, 'xyz789', httpsCookie);
    expect(jar).toBe(`${CORE_COOKIE_NAME}=xyz789; Path=/; Max-Age=31536000; SameSite=Lax; Secure`);
    expect(readCookieValue(CORE_COOKIE_NAME, httpsCookie)).toBe('xyz789');

    expect(decodeCoreCookie('')).toBeNull();
    expect(decodeCoreCookie('%E0%A4%A')).toBeNull();
    expect(decodeCoreCookie(encodeURIComponent('{"v":99,"p":[]}'))).toBeNull();
  });

  it('falls back to stripping Pet Pals photos and Pixel Pals snapshots on localStorage QuotaExceededError while keeping full state in IndexedDB', async () => {
    const map = new Map<string, string>();
    const quotaStorage: StorageLike = {
      getItem: (key) => map.get(key) ?? null,
      setItem: (key, value) => {
        const parsed = JSON.parse(value);
        const hasPhotos = parsed.profiles.dino.petPals.photos.length > 0;
        const hasSnapshots = Object.keys(parsed.profiles.dino.pixelPals.snapshotsByLevel).length > 0;
        if (hasPhotos) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        if (hasSnapshots && value.includes('SNAPSHOT_HEAVY')) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        map.set(key, value);
      },
    };

    const backup = createMockBackup();
    const store = new AppStore(quotaStorage, backup.adapter);
    await store.hydrateFromBackups();

    store.recordSnakeRun('dino', 1, 250, 3, 16);
    store.savePetPhoto('dino', {
      id: 'big-pic',
      petId: 'mochi',
      station: 'play',
      dataUrl: `data:image/jpeg;base64,${'P'.repeat(2000)}`,
      createdAt: 100,
    });

    // In-memory and IndexedDB retain the photo; localStorage stripped photos and kept stars
    expect(store.getProfile('dino').petPals.photos).toHaveLength(1);
    const localAfterPhoto = JSON.parse(map.get('kiddoplay_state_v1')!);
    expect(localAfterPhoto.profiles.dino.petPals.photos).toEqual([]);
    expect(localAfterPhoto.profiles.dino.snake.starsByLevel[1]).toBe(3);

    const idbAfterPhoto = JSON.parse(backup.getIdb()!);
    expect(idbAfterPhoto.profiles.dino.petPals.photos).toHaveLength(1);
    expect(backup.getCookie()).toBeTruthy();

    // Now add a heavy Pixel Pals snapshot that triggers the second fallback tier
    store.savePixelPalsSnapshot('dino', {
      levelId: 1,
      painted: 'SNAPSHOT_HEAVY',
      stage: 1,
      selectedColor: 0,
      streak: 2,
      bestStreak: 2,
      cellPoints: 20,
      colorClearPoints: 0,
      sparklePoints: 0,
      sparkleFound: [],
      mistakes: 0,
      magnifierUses: 0,
      comboMeter: 2,
      powerUps: [],
      elapsed: 10,
      mysteryRevealed: false,
      rngState: 7,
    });

    expect(Object.keys(store.getProfile('dino').pixelPals.snapshotsByLevel)).toEqual(['1']);
    const localAfterSnap = JSON.parse(map.get('kiddoplay_state_v1')!);
    expect(localAfterSnap.profiles.dino.petPals.photos).toEqual([]);
    expect(localAfterSnap.profiles.dino.pixelPals.snapshotsByLevel).toEqual({});
    expect(localAfterSnap.profiles.dino.snake.starsByLevel[1]).toBe(3);

    const idbAfterSnap = JSON.parse(backup.getIdb()!);
    expect(idbAfterSnap.profiles.dino.petPals.photos).toHaveLength(1);
    expect(idbAfterSnap.profiles.dino.pixelPals.snapshotsByLevel[1].painted).toBe('SNAPSHOT_HEAVY');
  });

  it('propagates explicit resetProfile across localStorage, IndexedDB, and Cookie without being undone by hydration', async () => {
    const seedMem = createMemoryStorage();
    const seed = new AppStore(seedMem);
    seed.recordSnakeRun('dino', 1, 200, 3, 16);
    seed.recordSnakeRun('fox', 1, 300, 3, 16);
    seed.recordRollRun('fox', 1, 90, 3, 24);
    const savedJson = seedMem.getItem('kiddoplay_state_v1')!;

    // Reset after hydration completes
    const mem = createMemoryStorage({ kiddoplay_state_v1: savedJson });
    const backup = createMockBackup({
      idb: savedJson,
      cookie: encodeCoreCookie(seed.getState()),
    });
    const store = new AppStore(mem, backup.adapter);
    await store.hydrateFromBackups();

    store.resetProfile('fox');

    expect(store.getProfile('fox').snake.highestUnlockedLevel).toBe(1);
    expect(store.getProfile('fox').roll.coinBank).toBe(0);
    expect(store.getProfile('dino').snake.highestUnlockedLevel).toBe(2);

    const localAfter = JSON.parse(mem.getItem('kiddoplay_state_v1')!);
    const idbAfter = JSON.parse(backup.getIdb()!);
    const cookieAfter = decodeCoreCookie(backup.getCookie()!)!;
    const cookieReloaded = new AppStore(
      createMemoryStorage(),
      createMockBackup({ cookie: backup.getCookie() }).adapter
    );
    expect(localAfter.profiles.fox.snake.highestUnlockedLevel).toBe(1);
    expect(idbAfter.profiles.fox.snake.highestUnlockedLevel).toBe(1);
    expect(cookieAfter.profiles!.fox.snake?.highestUnlockedLevel ?? 1).toBe(1);
    expect(cookieReloaded.getProfile('fox').snake.highestUnlockedLevel).toBe(1);
    expect(cookieAfter.profiles!.dino.snake?.highestUnlockedLevel).toBe(2);

    // Calling hydrateFromBackups again must not undo the explicit reset
    const rehydrated = await store.hydrateFromBackups();
    expect(rehydrated).toBe(false);
    expect(store.getProfile('fox').snake.highestUnlockedLevel).toBe(1);

    // Reset invoked before a deferred pre-reset IDB read finishes must also stick
    const raceMem = createMemoryStorage();
    const raceBackup = createMockBackup({ idb: savedJson, deferRead: true });
    const raceStore = new AppStore(raceMem, raceBackup.adapter);
    raceStore.resetProfile('fox');
    raceBackup.resolvePendingRead!();
    const raceRecovered = await raceStore.hydrateFromBackups();
    expect(raceRecovered).toBe(false);
    expect(raceStore.getProfile('fox').snake.highestUnlockedLevel).toBe(1);
  });

  it('gracefully handles missing browser IndexedDB and navigator.storage APIs in Node', async () => {
    expect(() => requestPersistentStorageOnce()).not.toThrow();
    await expect(readIdbState()).resolves.toBeNull();
    await expect(writeIdbState('{"ok":true}')).resolves.toBeUndefined();
  });
});
