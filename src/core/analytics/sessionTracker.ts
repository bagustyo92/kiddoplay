import type { ProfileId } from '../types';
import {
  ACTIVITY_THROTTLE_MS,
  IDLE_CAP_MS,
  INSTANT_EXIT_THRESHOLD_SEC,
} from './types';
import type { ActiveGameSessionSnapshot, GameExitReason, PauseReason } from './types';

export interface SessionTrackerOptions {
  idleCapMs?: number;
  activityThrottleMs?: number;
  instantExitThresholdSec?: number;
  now?: () => number;
  isOnline?: () => boolean;
}

interface RunningSession {
  gameId: string;
  gameCategory: string;
  profileId: ProfileId;
  startedAtMs: number;
  lastActivityMs: number;
  activeMs: number;
  pausedBy: Set<PauseReason>;
  wasOffline: boolean;
}

/**
 * Zero-jank active playtime tracker.
 *
 * Uses pure timestamp diffs on passive pointerdown/keydown + pause/resume events:
 * - Zero setInterval timers during gameplay
 * - Zero pointermove/touchmove listeners
 * - Caps any quiet gap between taps at 60s (toddler thinking time counted, unattended tablet excluded)
 * - Immediately pauses on tab hide, pagehide, or Parent Gate open
 */
export class GameSessionTracker {
  private idleCapMs: number;
  private activityThrottleMs: number;
  private instantExitThresholdSec: number;
  private now: () => number;
  private isOnline: () => boolean;

  private current: RunningSession | null = null;
  private lastCompletedGameId: string | null = null;

  constructor(options: SessionTrackerOptions = {}) {
    this.idleCapMs = options.idleCapMs ?? IDLE_CAP_MS;
    this.activityThrottleMs = options.activityThrottleMs ?? ACTIVITY_THROTTLE_MS;
    this.instantExitThresholdSec = options.instantExitThresholdSec ?? INSTANT_EXIT_THRESHOLD_SEC;
    this.now = options.now ?? (() => Date.now());
    this.isOnline =
      options.isOnline ??
      (() => (typeof navigator !== 'undefined' ? navigator.onLine !== false : true));
  }

  getActiveGameId(): string | null {
    return this.current?.gameId ?? null;
  }

  getPreviousGameId(): string | null {
    return this.lastCompletedGameId;
  }

  start(gameId: string, gameCategory: string, profileId: ProfileId): {
    previousGameId: string | null;
    abortedPrevious: ActiveGameSessionSnapshot | null;
  } {
    const abortedPrevious = this.current ? this.end('switch') : null;
    const nowMs = this.now();
    this.current = {
      gameId,
      gameCategory,
      profileId,
      startedAtMs: nowMs,
      lastActivityMs: nowMs,
      activeMs: 0,
      pausedBy: new Set(),
      wasOffline: !this.isOnline(),
    };
    return {
      previousGameId: this.lastCompletedGameId,
      abortedPrevious,
    };
  }

  /** Called on passive pointerdown/keydown; throttled to avoid overhead on rapid taps. */
  recordActivity(): void {
    const s = this.current;
    if (!s || s.pausedBy.size > 0) return;
    const nowMs = this.now();
    const gap = nowMs - s.lastActivityMs;
    if (gap < this.activityThrottleMs) return;
    s.activeMs += Math.min(gap, this.idleCapMs);
    s.lastActivityMs = nowMs;
    if (!this.isOnline()) s.wasOffline = true;
  }

  /** Freezes active duration when tab hides, screen locks, or Parent Gate opens. */
  pause(reason: PauseReason = 'hidden'): void {
    const s = this.current;
    if (!s) return;
    const alreadyPaused = s.pausedBy.size > 0;
    s.pausedBy.add(reason);
    if (alreadyPaused) return;
    const nowMs = this.now();
    const gap = Math.max(0, nowMs - s.lastActivityMs);
    s.activeMs += Math.min(gap, this.idleCapMs);
    s.lastActivityMs = nowMs;
  }

  /** Resumes once every pause reason is lifted, without counting paused time. */
  resume(reason: PauseReason = 'hidden'): void {
    const s = this.current;
    if (!s || !s.pausedBy.delete(reason) || s.pausedBy.size > 0) return;
    s.lastActivityMs = this.now();
    if (!this.isOnline()) s.wasOffline = true;
  }

  end(exitReason: GameExitReason): ActiveGameSessionSnapshot | null {
    const summary = this.summarize(exitReason);
    if (!summary) return null;
    this.lastCompletedGameId = summary.gameId;
    this.current = null;
    return summary;
  }

  /** Session totals as of now, without ending or changing the session. */
  summarize(exitReason: GameExitReason): ActiveGameSessionSnapshot | null {
    const s = this.current;
    if (!s) return null;

    const nowMs = this.now();
    let activeMs = s.activeMs;
    if (s.pausedBy.size === 0) {
      const gap = Math.max(0, nowMs - s.lastActivityMs);
      activeMs += Math.min(gap, this.idleCapMs);
    }

    const activeDurationSec = Math.max(0, Math.round(activeMs / 1000));
    const wallDurationSec = Math.max(0, Math.round((nowMs - s.startedAtMs) / 1000));
    const wasOffline = s.wasOffline || !this.isOnline();

    return {
      gameId: s.gameId,
      gameCategory: s.gameCategory,
      profileId: s.profileId,
      activeDurationSec,
      wallDurationSec,
      isInstantExit: activeDurationSec < this.instantExitThresholdSec,
      exitReason,
      wasOffline,
    };
  }
}
