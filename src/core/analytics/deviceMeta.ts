import type { StorageLike } from '../types';
import { ANALYTICS_META_STORAGE_KEY } from './types';
import type { DeviceAnalyticsMeta } from './types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Formats a Date as local YYYY-MM-DD (avoids UTC day-boundary drift in GMT+7). */
export function formatLocalDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole calendar days between two YYYY-MM-DD strings (0 if same day or invalid). */
export function diffLocalDays(earlierDate: string, laterDate: string): number {
  const parse = (iso: string): number | null => {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  };
  const start = parse(earlierDate);
  const end = parse(laterDate);
  if (start === null || end === null) return 0;
  return Math.max(0, Math.round((end - start) / MS_PER_DAY));
}

function createEmptyMeta(): DeviceAnalyticsMeta {
  return {
    firstSeenDate: null,
    lastActiveDate: null,
    streakDays: 0,
    games: {},
  };
}

function sanitizeMeta(raw: unknown): DeviceAnalyticsMeta {
  if (!raw || typeof raw !== 'object') return createEmptyMeta();
  const obj = raw as Record<string, unknown>;
  const gamesRaw = obj.games && typeof obj.games === 'object' ? (obj.games as Record<string, unknown>) : {};
  const games: DeviceAnalyticsMeta['games'] = {};
  for (const [gameId, entry] of Object.entries(gamesRaw)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    if (typeof item.firstPlayedDate === 'string' && typeof item.playCount === 'number') {
      games[gameId] = {
        firstPlayedDate: item.firstPlayedDate,
        playCount: Math.max(0, Math.floor(item.playCount)),
      };
    }
  }
  return {
    firstSeenDate: typeof obj.firstSeenDate === 'string' ? obj.firstSeenDate : null,
    lastActiveDate: typeof obj.lastActiveDate === 'string' ? obj.lastActiveDate : null,
    streakDays:
      typeof obj.streakDays === 'number' && Number.isFinite(obj.streakDays)
        ? Math.max(0, Math.floor(obj.streakDays))
        : 0,
    games,
  };
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage
  }
  return null;
}

/**
 * Lightweight device-local analytics metadata stored separately from game save data
 * so profile resets never erase per-game lifespan or daily streak tracking.
 */
export class DeviceMetaStore {
  private storage: StorageLike | null;
  private meta: DeviceAnalyticsMeta;

  constructor(storage?: StorageLike | null) {
    this.storage = storage !== undefined ? storage : getDefaultStorage();
    this.meta = this.load();
  }

  private load(): DeviceAnalyticsMeta {
    if (!this.storage) return createEmptyMeta();
    try {
      const raw = this.storage.getItem(ANALYTICS_META_STORAGE_KEY);
      if (!raw) return createEmptyMeta();
      return sanitizeMeta(JSON.parse(raw));
    } catch {
      return createEmptyMeta();
    }
  }

  private save(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(ANALYTICS_META_STORAGE_KEY, JSON.stringify(this.meta));
    } catch {
      // Never throw on storage quota / privacy restrictions
    }
  }

  getSnapshot(): DeviceAnalyticsMeta {
    return this.meta;
  }

  /** Updates daily streak and visit gap once per local calendar day. */
  recordAppVisit(now: Date = new Date()): {
    userStreakDays: number;
    daysSinceLastVisit: number;
  } {
    const today = formatLocalDate(now);
    let daysSinceLastVisit = 0;

    if (!this.meta.firstSeenDate) {
      this.meta.firstSeenDate = today;
      this.meta.lastActiveDate = today;
      this.meta.streakDays = 1;
      this.save();
      return { userStreakDays: 1, daysSinceLastVisit: 0 };
    }

    const prevDate = this.meta.lastActiveDate ?? this.meta.firstSeenDate;
    daysSinceLastVisit = diffLocalDays(prevDate, today);

    if (daysSinceLastVisit === 0) {
      return {
        userStreakDays: Math.max(1, this.meta.streakDays),
        daysSinceLastVisit: 0,
      };
    }

    this.meta.streakDays = daysSinceLastVisit === 1 ? this.meta.streakDays + 1 : 1;
    this.meta.lastActiveDate = today;
    this.save();

    return {
      userStreakDays: this.meta.streakDays,
      daysSinceLastVisit,
    };
  }

  /** Tracks cumulative play count and lifespan (days since first play) for a mini-game. */
  recordGameLaunch(
    gameId: string,
    now: Date = new Date()
  ): {
    gamePlayCount: number;
    gameLifespanDays: number;
  } {
    const today = formatLocalDate(now);
    const existing = this.meta.games[gameId];
    if (!existing) {
      this.meta.games[gameId] = { firstPlayedDate: today, playCount: 1 };
      this.save();
      return { gamePlayCount: 1, gameLifespanDays: 0 };
    }

    existing.playCount += 1;
    const lifespanDays = diffLocalDays(existing.firstPlayedDate, today);
    this.save();
    return {
      gamePlayCount: existing.playCount,
      gameLifespanDays: lifespanDays,
    };
  }
}
