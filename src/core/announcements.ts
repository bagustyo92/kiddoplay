import type { MiniGameDefinition, ProfileData } from './types';

/**
 * Returns every game in MINI_GAMES that this profile has not opened yet.
 * Adding a new MiniGameDefinition to MINI_GAMES automatically makes it
 * discoverable here for every sibling profile (Dino, Bunny, Fox).
 */
export function getUnseenNewGames(
  games: readonly MiniGameDefinition[],
  profile: ProfileData
): MiniGameDefinition[] {
  const seen = new Set(profile.seenGameIds);
  return games.filter((g) => !seen.has(g.id));
}

/**
 * Returns the single latest unseen game whose Hub announcement banner
 * has not been dismissed by this profile.
 */
export function getActiveHubBannerGame(
  games: readonly MiniGameDefinition[],
  profile: ProfileData
): MiniGameDefinition | null {
  const dismissed = new Set(profile.dismissedAnnouncementIds);
  const unseen = getUnseenNewGames(games, profile).filter((g) => !dismissed.has(g.id));
  if (unseen.length === 0) return null;
  return unseen[unseen.length - 1];
}
