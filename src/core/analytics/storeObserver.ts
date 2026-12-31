import type { AppStorageState, MiniGameDefinition, ProfileData, ProfileId } from '../types';
import type { AnalyticsEventInput } from './types';

const BULK_UNLOCK_THRESHOLD = 3;

/** Maps AppStorageState top-level setting keys to their associated game_id ('general' for global settings). */
const SETTING_GAME_MAP: Record<string, string> = {
  audio: 'general',
  starPopToddlerMode: 'star-pop',
  tinyTurboDifficulty: 'tiny-turbo',
  tinyTurboToddlerAssist: 'tiny-turbo',
  mathPlaySettings: 'math-play',
  mazeTalesToddlerAssist: 'maze-tales',
  mazeTalesCompactMazes: 'maze-tales',
  mazeTalesStoryMusic: 'maze-tales',
  mazeTalesPeacefulMode: 'maze-tales',
  pixelPalsHintTint: 'pixel-pals',
  pixelPalsWorldMusic: 'pixel-pals',
  pixelPalsAutoHint: 'pixel-pals',
  magicTraceTrackWidth: 'magic-trace',
  logicLandSettings: 'logic-land',
  petPalsSettings: 'pet-pals',
  tankRoyaleSettings: 'tank-royale',
  discoveryWorldSettings: 'discovery-world',
  brickBlitzSettings: 'brick-blitz',
  iceBonkSettings: 'ice-bonk',
  cosmoGulpSettings: 'cosmo-gulp',
};

/** Maps ProfileData slice keys to MiniGameDefinition IDs. */
const PROFILE_SLICE_TO_GAME_ID: Record<string, string> = {
  snake: 'snake-journey',
  roll: 'bouncy-roll',
  starPop: 'star-pop',
  jellyBlocks: 'jelly-blocks',
  turbo: 'tiny-turbo',
  mathPlay: 'math-play',
  mazeTales: 'maze-tales',
  pixelPals: 'pixel-pals',
  magicTrace: 'magic-trace',
  logicLand: 'logic-land',
  petPals: 'pet-pals',
  tankRoyale: 'tank-royale',
  discoveryWorld: 'discovery-world',
  brickBlitz: 'brick-blitz',
  iceBonk: 'ice-bonk',
  cosmoGulp: 'cosmo-gulp',
};

/** Infers unlock_type from unlocked*Ids property names (automatically supports future games too). */
function inferUnlockType(propName: string): string {
  const lower = propName.toLowerCase();
  if (lower.includes('skin')) return 'skin';
  if (lower.includes('hat')) return 'hat';
  if (lower.includes('car')) return 'car';
  if (lower.includes('sticker')) return 'sticker';
  if (lower.includes('toy')) return 'toy';
  if (lower.includes('brush')) return 'brush';
  if (lower.includes('guide')) return 'guide';
  if (lower.includes('effect')) return 'effect';
  if (lower.includes('accessory')) return 'accessory';
  if (lower.includes('pet')) return 'pet';
  if (lower.includes('achievement')) return 'achievement';
  if (lower.includes('tank')) return 'tank';
  if (lower.includes('cosmetic')) return 'cosmetic';
  if (lower.includes('paddle')) return 'paddle';
  if (lower.includes('trail')) return 'trail';
  if (lower.includes('skater')) return 'skater';
  if (lower.includes('goalie')) return 'goalie';
  if (lower.includes('pilot')) return 'pilot';
  if (lower.includes('ring')) return 'ring';
  if (lower.includes('vortex')) return 'vortex';
  if (lower.includes('burst')) return 'burst';
  if (lower.includes('chapter')) return 'chapter';
  if (lower.includes('milestone')) return 'milestone';
  if (lower.includes('arena')) return 'arena';
  return 'reward';
}

function inferGameIdForSetting(topKey: string): string {
  if (SETTING_GAME_MAP[topKey]) return SETTING_GAME_MAP[topKey];
  if (topKey.endsWith('Settings')) {
    const raw = topKey.slice(0, -'Settings'.length);
    return raw.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  }
  return 'general';
}

function diffSettings(prev: AppStorageState, next: AppStorageState): AnalyticsEventInput[] {
  const events: AnalyticsEventInput[] = [];
  const prevObj = prev as unknown as Record<string, unknown>;
  const nextObj = next as unknown as Record<string, unknown>;

  for (const key of Object.keys(nextObj)) {
    if (key === 'version' || key === 'activeProfileId' || key === 'profiles') continue;
    // Skip legacy mirror of tinyTurboDifficulty to avoid double-counting one click
    if (key === 'tinyTurboToddlerAssist') continue;

    const prevVal = prevObj[key];
    const nextVal = nextObj[key];
    if (prevVal === nextVal) continue;

    const gameId = inferGameIdForSetting(key);

    if (
      nextVal &&
      typeof nextVal === 'object' &&
      !Array.isArray(nextVal) &&
      prevVal &&
      typeof prevVal === 'object'
    ) {
      const pNested = prevVal as Record<string, unknown>;
      const nNested = nextVal as Record<string, unknown>;
      for (const subKey of Object.keys(nNested)) {
        if (pNested[subKey] !== nNested[subKey]) {
          events.push({
            name: 'parent_setting_change',
            params: {
              setting_key: `${key}.${subKey}`,
              setting_value: String(nNested[subKey]),
              game_id: gameId,
            },
          });
        }
      }
    } else if (typeof nextVal === 'boolean' || typeof nextVal === 'string' || typeof nextVal === 'number') {
      events.push({
        name: 'parent_setting_change',
        params: {
          setting_key: key,
          setting_value: String(nextVal),
          game_id: gameId,
        },
      });
    }
  }

  return events;
}

function diffArrayGrowth(prevArr: readonly string[] | undefined, nextArr: readonly string[] | undefined): string[] {
  if (!Array.isArray(nextArr)) return [];
  if (!Array.isArray(prevArr) || prevArr.length === 0) return [...nextArr];
  if (nextArr.length <= prevArr.length) return [];
  const prevSet = new Set(prevArr);
  return nextArr.filter((item) => !prevSet.has(item));
}

function diffProfileChanges(
  profileId: ProfileId,
  prevProfile: ProfileData,
  nextProfile: ProfileData,
  games: readonly MiniGameDefinition[]
): AnalyticsEventInput[] {
  if (prevProfile === nextProfile) return [];
  const events: AnalyticsEventInput[] = [];

  // 1. Detect Parent Gate profile reset (total stars across all games dropped to 0 from > 0, or seenGameIds wiped)
  const prevTotalStars = games.reduce((sum, g) => sum + g.getStarsSummary(prevProfile).earned, 0);
  const nextTotalStars = games.reduce((sum, g) => sum + g.getStarsSummary(nextProfile).earned, 0);
  const seenWiped = prevProfile.seenGameIds.length > 0 && nextProfile.seenGameIds.length === 0;
  if ((prevTotalStars > 0 && nextTotalStars === 0) || seenWiped) {
    events.push({
      name: 'parent_gate',
      params: {
        parent_action: 'reset_profile',
        profile_id: profileId,
      },
    });
    return events;
  }

  // 2. Hub announcement dismissed
  const newlyDismissed = diffArrayGrowth(
    prevProfile.dismissedAnnouncementIds,
    nextProfile.dismissedAnnouncementIds
  );
  for (const gameId of newlyDismissed) {
    events.push({
      name: 'hub_announcement',
      params: {
        parent_action: 'dismiss',
        game_id: gameId,
        profile_id: profileId,
      },
    });
  }

  // 3. Per-game stars earned (works automatically for all 15+ games via MiniGameDefinition)
  for (const game of games) {
    const prevStars = game.getStarsSummary(prevProfile).earned;
    const nextStars = game.getStarsSummary(nextProfile).earned;
    const delta = nextStars - prevStars;
    if (delta > 0) {
      events.push({
        name: 'game_progress',
        params: {
          game_id: game.id,
          profile_id: profileId,
          progress_type: 'star_earned',
          stars_delta: delta,
          level_num: nextStars,
        },
      });
    }
  }

  // 4. Per-slice level/stage unlocks, scores, learning accuracy, and reward unlocks
  const prevObj = prevProfile as unknown as Record<string, unknown>;
  const nextObj = nextProfile as unknown as Record<string, unknown>;

  for (const [sliceKey, nextSlice] of Object.entries(nextObj)) {
    if (sliceKey === 'id' || sliceKey === 'seenGameIds' || sliceKey === 'dismissedAnnouncementIds') {
      continue;
    }
    const prevSlice = prevObj[sliceKey];
    if (prevSlice === nextSlice || !nextSlice || typeof nextSlice !== 'object') continue;
    if (!prevSlice || typeof prevSlice !== 'object') continue;

    const gameId =
      PROFILE_SLICE_TO_GAME_ID[sliceKey] ??
      sliceKey.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

    const pRec = prevSlice as Record<string, unknown>;
    const nRec = nextSlice as Record<string, unknown>;

    // 4a. Numeric progression counters (highestUnlockedLevel/Stage/Segment, highestCupRound, totals)
    const numericLevelKeys = [
      'highestUnlockedLevel',
      'highestUnlockedStage',
      'highestUnlockedSegment',
      'highestCupRound',
    ] as const;
    for (const numKey of numericLevelKeys) {
      const pNum = pRec[numKey];
      const nNum = nRec[numKey];
      if (typeof pNum === 'number' && typeof nNum === 'number' && nNum > pNum) {
        const jump = nNum - pNum;
        events.push({
          name: 'game_progress',
          params: {
            game_id: gameId,
            profile_id: profileId,
            progress_type: jump > BULK_UNLOCK_THRESHOLD ? 'bulk_level_unlock' : 'level_unlock',
            level_num: nNum,
          },
        });
      }
    }

    // 4b. Map-based unlocks (unlockedStageByWorld, unlockedEpisodeByChapter)
    for (const mapKey of ['unlockedStageByWorld', 'unlockedEpisodeByChapter'] as const) {
      const pMap = pRec[mapKey] as Record<string, number> | undefined;
      const nMap = nRec[mapKey] as Record<string, number> | undefined;
      if (pMap && nMap && pMap !== nMap) {
        let totalIncreases = 0;
        let maxLevel = 0;
        for (const [k, v] of Object.entries(nMap)) {
          const pv = pMap[k] ?? 0;
          if (typeof v === 'number' && v > pv) {
            totalIncreases += v - pv;
            if (v > maxLevel) maxLevel = v;
          }
        }
        if (totalIncreases > 0) {
          events.push({
            name: 'game_progress',
            params: {
              game_id: gameId,
              profile_id: profileId,
              progress_type:
                totalIncreases > BULK_UNLOCK_THRESHOLD ? 'bulk_level_unlock' : 'level_unlock',
              level_num: maxLevel,
            },
          });
        }
      }
    }

    // 4c. Stage / sheet / care cycle / wins / egg completions
    const completionKeys: Array<{ key: string; progressType: string }> = [
      { key: 'totalCompletions', progressType: 'sheet_complete' },
      { key: 'totalStagesCompleted', progressType: 'stage_complete' },
      { key: 'totalCareCycles', progressType: 'stage_complete' },
      { key: 'totalWins', progressType: 'stage_complete' },
      { key: 'totalEggsHatched', progressType: 'stage_complete' },
    ];
    for (const { key, progressType } of completionKeys) {
      const pNum = pRec[key];
      const nNum = nRec[key];
      if (typeof pNum === 'number' && typeof nNum === 'number' && nNum > pNum) {
        events.push({
          name: 'game_progress',
          params: {
            game_id: gameId,
            profile_id: profileId,
            progress_type: progressType,
            level_num: nNum,
          },
        });
      }
    }

    // 4d. Best score milestones (Jelly Blocks & Brick Blitz Ironman)
    for (const scoreKey of ['bestScoreFalling', 'bestScorePlacement', 'bestIronmanLevel'] as const) {
      const pNum = pRec[scoreKey];
      const nNum = nRec[scoreKey];
      if (typeof pNum === 'number' && typeof nNum === 'number' && nNum > pNum) {
        events.push({
          name: 'game_progress',
          params: {
            game_id: gameId,
            profile_id: profileId,
            progress_type: 'best_score',
            level_num: nNum,
          },
        });
      }
    }

    // 4e. In-game child settings stored on profile (pickAndTraceEnabled, dpadEnabled, selectedDifficulty)
    for (const childSettingKey of ['pickAndTraceEnabled', 'dpadEnabled', 'selectedDifficulty'] as const) {
      if (childSettingKey in nRec && pRec[childSettingKey] !== nRec[childSettingKey]) {
        events.push({
          name: 'parent_setting_change',
          params: {
            setting_key: `${sliceKey}.${childSettingKey}`,
            setting_value: String(nRec[childSettingKey]),
            game_id: gameId,
            profile_id: profileId,
          },
        });
      }
    }

    // 4f. Educational learning stats deltas (Math Play statsBySkill & Logic Land statsByWorld)
    for (const statsKey of ['statsBySkill', 'statsByWorld'] as const) {
      const pStats = pRec[statsKey] as
        | Record<string, { answered: number; firstTryCorrect: number }>
        | undefined;
      const nStats = nRec[statsKey] as
        | Record<string, { answered: number; firstTryCorrect: number }>
        | undefined;
      if (pStats && nStats && pStats !== nStats) {
        for (const [skillId, stat] of Object.entries(nStats)) {
          const prevStat = pStats[skillId] ?? { answered: 0, firstTryCorrect: 0 };
          const answeredDelta = stat.answered - prevStat.answered;
          const firstTryDelta = stat.firstTryCorrect - prevStat.firstTryCorrect;
          if (answeredDelta > 0) {
            events.push({
              name: 'learning_progress',
              params: {
                game_id: gameId,
                profile_id: profileId,
                skill_id: skillId,
                answered_delta: answeredDelta,
                first_try_correct_delta: Math.max(0, firstTryDelta),
              },
            });
          }
        }
      }
    }

    // 4g. Unlocked rewards/cosmetics (any unlocked*Ids array, wonArenaIds, milestoneIds)
    for (const [fieldKey, fieldVal] of Object.entries(nRec)) {
      const isUnlockArray =
        (fieldKey.startsWith('unlocked') && fieldKey.endsWith('Ids')) ||
        fieldKey === 'wonArenaIds' ||
        fieldKey === 'milestoneIds' ||
        fieldKey === 'wonRivalChapters' ||
        fieldKey === 'relicMasterChapters';
      if (!isUnlockArray || !Array.isArray(fieldVal)) continue;

      const added = diffArrayGrowth(
        pRec[fieldKey] as readonly string[] | undefined,
        fieldVal as readonly string[]
      );
      if (added.length === 0) continue;

      const unlockType = inferUnlockType(fieldKey);
      if (added.length > BULK_UNLOCK_THRESHOLD) {
        events.push({
          name: 'game_unlock',
          params: {
            game_id: gameId,
            profile_id: profileId,
            unlock_type: unlockType,
            reward_id: `bulk_unlock_${added.length}`,
          },
        });
      } else {
        for (const itemId of added) {
          events.push({
            name: 'game_unlock',
            params: {
              game_id: gameId,
              profile_id: profileId,
              unlock_type: unlockType,
              reward_id: itemId,
            },
          });
        }
      }
    }
  }

  return events;
}

/**
 * Pure diff engine comparing previous and next AppStorageState.
 * Captures settings changes, profile resets, announcements, stars, level unlocks,
 * learning accuracy, and cosmetic unlocks without modifying storage.ts.
 */
export function diffAppStorageState(
  prev: AppStorageState,
  next: AppStorageState,
  games: readonly MiniGameDefinition[]
): AnalyticsEventInput[] {
  if (prev === next) return [];

  const events: AnalyticsEventInput[] = [...diffSettings(prev, next)];
  const profileIds = Object.keys(next.profiles) as ProfileId[];
  for (const profileId of profileIds) {
    const prevProfile = prev.profiles[profileId];
    const nextProfile = next.profiles[profileId];
    if (prevProfile && nextProfile && prevProfile !== nextProfile) {
      events.push(...diffProfileChanges(profileId, prevProfile, nextProfile, games));
    }
  }

  return events;
}
