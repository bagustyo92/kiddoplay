import { describe, expect, it, vi } from 'vitest';
import { MINI_GAMES } from '../registry';
import { AppStore } from '../storage';
import type { StorageLike } from '../types';
import { DeviceMetaStore, diffLocalDays, formatLocalDate } from './deviceMeta';
import {
  GtagTransport,
  ensureGtagShim,
  evaluateAnalyticsGate,
  sanitizeEventParams,
} from './gtagTransport';
import { MemoryQueueBackend, OfflineAnalyticsQueue } from './offlineQueue';
import { GameSessionTracker } from './sessionTracker';
import { diffAppStorageState } from './storeObserver';

function createMemoryStorage(): StorageLike & { removeItem(key: string): void } {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('evaluateAnalyticsGate', () => {
  it('enables on allowed production hostname when measurementId is set', () => {
    const storage = createMemoryStorage();
    const res = evaluateAnalyticsGate({
      measurementId: 'G-TEST123456',
      hostname: 'bagustyo92.github.io',
      search: '',
      storage,
    });
    expect(res).toEqual({ enabled: true, debugMode: false, reason: 'ok' });
  });

  it('disables when measurementId is empty', () => {
    const storage = createMemoryStorage();
    const res = evaluateAnalyticsGate({
      measurementId: '   ',
      hostname: 'bagustyo92.github.io',
      search: '',
      storage,
    });
    expect(res.enabled).toBe(false);
    expect(res.reason).toBe('missing_id');
  });

  it('disables on unauthorized mirror/fork domains', () => {
    const storage = createMemoryStorage();
    const res = evaluateAnalyticsGate({
      measurementId: 'G-TEST123456',
      hostname: 'random-fork.netlify.app',
      search: '',
      storage,
    });
    expect(res.enabled).toBe(false);
    expect(res.reason).toBe('disallowed_host');
  });

  it('disables on localhost by default and enables with ?analytics_debug=1', () => {
    const storage = createMemoryStorage();
    expect(
      evaluateAnalyticsGate({
        measurementId: 'G-TEST123456',
        hostname: 'localhost',
        search: '',
        storage,
      })
    ).toEqual({ enabled: false, debugMode: false, reason: 'localhost_default_off' });

    expect(
      evaluateAnalyticsGate({
        measurementId: 'G-TEST123456',
        hostname: 'localhost',
        search: '?analytics_debug=1',
        storage,
      })
    ).toEqual({ enabled: true, debugMode: true, reason: 'ok' });
  });

  it('persists ?analytics_ignore=1 and clears with ?analytics_ignore=0', () => {
    const storage = createMemoryStorage();
    expect(
      evaluateAnalyticsGate({
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '?analytics_ignore=1',
        storage,
      }).reason
    ).toBe('ignored');

    // Subsequent visit without query param stays ignored
    expect(
      evaluateAnalyticsGate({
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '',
        storage,
      }).reason
    ).toBe('ignored');

    // Re-enable with ?analytics_ignore=0
    expect(
      evaluateAnalyticsGate({
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '?analytics_ignore=0',
        storage,
      }).enabled
    ).toBe(true);
  });
});

describe('DeviceMetaStore', () => {
  it('computes consecutive daily streaks and visit gaps in local dates', () => {
    const storage = createMemoryStorage();
    const store = new DeviceMetaStore(storage);

    expect(store.recordAppVisit(new Date(2026, 11, 1, 10, 0))).toEqual({
      userStreakDays: 1,
      daysSinceLastVisit: 0,
    });

    // Same day visit does not double-increment streak
    expect(store.recordAppVisit(new Date(2026, 11, 1, 18, 0))).toEqual({
      userStreakDays: 1,
      daysSinceLastVisit: 0,
    });

    // Next day continues streak
    expect(store.recordAppVisit(new Date(2026, 11, 2, 9, 0))).toEqual({
      userStreakDays: 2,
      daysSinceLastVisit: 1,
    });

    // Skipping a day resets streak to 1 and reports exact gap
    expect(store.recordAppVisit(new Date(2026, 11, 6, 9, 0))).toEqual({
      userStreakDays: 1,
      daysSinceLastVisit: 4,
    });
  });

  it('tracks per-game playCount and lifespan days across days', () => {
    const storage = createMemoryStorage();
    const store = new DeviceMetaStore(storage);

    expect(store.recordGameLaunch('snake-journey', new Date(2026, 11, 1, 9, 0))).toEqual({
      gamePlayCount: 1,
      gameLifespanDays: 0,
    });

    expect(store.recordGameLaunch('snake-journey', new Date(2026, 11, 1, 15, 0))).toEqual({
      gamePlayCount: 2,
      gameLifespanDays: 0,
    });

    expect(store.recordGameLaunch('snake-journey', new Date(2026, 11, 11, 12, 0))).toEqual({
      gamePlayCount: 3,
      gameLifespanDays: 10,
    });

    // Reloading from same storage preserves history
    const reloaded = new DeviceMetaStore(storage);
    expect(reloaded.recordGameLaunch('snake-journey', new Date(2026, 11, 12, 12, 0))).toEqual({
      gamePlayCount: 4,
      gameLifespanDays: 11,
    });
  });

  it('formats and diffs local dates accurately', () => {
    expect(formatLocalDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(diffLocalDays('2026-12-01', '2026-12-31')).toBe(30);
    expect(diffLocalDays('2026-12-31', '2026-12-01')).toBe(0);
  });
});

describe('GameSessionTracker (zero-jank playtime)', () => {
  it('caps idle gaps at 60s and excludes paused/background time', () => {
    let clock = 1_000_000;
    const tracker = new GameSessionTracker({
      idleCapMs: 60_000,
      activityThrottleMs: 1_000,
      instantExitThresholdSec: 15,
      now: () => clock,
      isOnline: () => true,
    });

    const started = tracker.start('math-play', 'puzzle', 'dino');
    expect(started.previousGameId).toBeNull();
    expect(started.abortedPrevious).toBeNull();

    // Child thinks for 40s then taps (full 40s counted)
    clock += 40_000;
    tracker.recordActivity();

    // Child leaves tablet untouched for 10 minutes, then taps (capped at 60s!)
    clock += 600_000;
    tracker.recordActivity();

    // Tablet goes to background for 5 minutes (0s counted!)
    tracker.pause();
    clock += 300_000;
    tracker.resume();

    // Plays 20s more then exits to hub
    clock += 20_000;
    const summary = tracker.end('hub');

    expect(summary).toEqual({
      gameId: 'math-play',
      gameCategory: 'puzzle',
      profileId: 'dino',
      activeDurationSec: 120, // 40 + 60 + 0 + 20
      wallDurationSec: 960, // 40 + 600 + 300 + 20
      isInstantExit: false,
      exitReason: 'hub',
      wasOffline: false,
    });

    // Next game sees previousGameId = 'math-play'
    const next = tracker.start('pixel-pals', 'art', 'dino');
    expect(next.previousGameId).toBe('math-play');
    clock += 8_000;
    const quickExit = tracker.end('hub');
    expect(quickExit?.isInstantExit).toBe(true);
    expect(quickExit?.activeDurationSec).toBe(8);
  });
});

describe('GameSessionTracker pause reasons', () => {
  it('stays paused while the Parent Gate is open, even after the tab returns', () => {
    let clock = 0;
    const tracker = new GameSessionTracker({ now: () => clock, isOnline: () => true });
    tracker.start('math-play', 'puzzle', 'dino');
    clock += 10_000;
    tracker.pause('parent_gate');
    tracker.pause('hidden');
    clock += 30_000;
    tracker.resume('hidden');
    clock += 30_000;
    expect(tracker.summarize('app_closed')?.activeDurationSec).toBe(10);
    tracker.resume('parent_gate');
    clock += 5_000;
    expect(tracker.end('hub')?.activeDurationSec).toBe(15);
  });
});

describe('OfflineAnalyticsQueue & GtagTransport backfill', () => {
  it('enforces maxEvents cap and 30-day expiry', async () => {
    let clock = 1_700_000_000_000;
    const backend = new MemoryQueueBackend();
    const queue = new OfflineAnalyticsQueue(backend, {
      maxEvents: 3,
      maxAgeMs: 10_000,
      now: () => clock,
    });

    await queue.enqueue('app_open', { idx: 1 });
    clock += 2_000;
    await queue.enqueue('app_open', { idx: 2 });
    clock += 2_000;
    await queue.enqueue('app_open', { idx: 3 });
    clock += 2_000;
    // Exceeds cap of 3 -> drops idx: 1
    await queue.enqueue('app_open', { idx: 4 });

    expect(await queue.count()).toBe(3);

    // Advance past expiry for idx: 2 only (idx 2 is 11s old, idx 3 is 9s old, limit 10s)
    clock += 7_000;
    const { events, droppedCount } = await queue.drainReadyList();
    expect(droppedCount).toBe(2); // idx: 1 (cap) + idx: 2 (expired)
    expect(events.map((e) => e.params.idx)).toEqual([3, 4]);
  });

  it('queues offline without loading gtag.js, then lazily loads and backfills on online', async () => {
    let online = false;
    let clock = Date.UTC(2026, 11, 31, 3, 0, 0);
    const loadGtagScript = vi.fn(async () => true);
    const dispatchGtag = vi.fn();
    const queue = new OfflineAnalyticsQueue(new MemoryQueueBackend(), { now: () => clock });

    const transport = new GtagTransport(
      {
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '',
        isOnline: () => online,
        storage: createMemoryStorage(),
        loadGtagScript,
        dispatchGtag,
        now: () => clock,
        flushIntervalMs: 0,
      },
      queue
    );

    // Track 2 events while offline
    await transport.track('game_session_start', { game_id: 'snake-journey', profile_id: 'dino' });
    clock += 30_000;
    await transport.track('game_session_end', {
      game_id: 'snake-journey',
      profile_id: 'dino',
      active_duration_sec: 30,
      is_instant_exit: false,
    });

    // Must NOT load gtag.js or dispatch anything while offline!
    expect(loadGtagScript).not.toHaveBeenCalled();
    expect(dispatchGtag).not.toHaveBeenCalled();
    expect(await queue.count()).toBe(2);

    // Come back online 2 hours later and flush
    online = true;
    clock += 2 * 60 * 60 * 1000;
    const result = await transport.flushOfflineQueue();

    expect(result).toEqual({ flushedCount: 2, droppedCount: 0 });
    expect(loadGtagScript).toHaveBeenCalledTimes(1);
    expect(await queue.count()).toBe(0);

    // Verify gtag config disabled Google Signals & Ads Personalization
    const configCall = dispatchGtag.mock.calls.find((c) => c[0] === 'config');
    expect(configCall?.[1]).toBe('G-TEST123456');
    expect(configCall?.[2]).toMatchObject({
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    // Verify backfilled events carry was_offline='true', offline_recorded_date, and queued_age_hours
    const eventCalls = dispatchGtag.mock.calls.filter((c) => c[0] === 'event');
    expect(eventCalls.map((c) => c[1])).toEqual([
      'game_session_start',
      'game_session_end',
      'offline_backfill_flush',
    ]);
    expect(eventCalls[0][2]).toMatchObject({
      game_id: 'snake-journey',
      was_offline: 'true',
      queued_age_hours: 2,
    });
    expect(eventCalls[1][2]).toMatchObject({
      game_id: 'snake-journey',
      active_duration_sec: 30,
      is_instant_exit: 'false',
      was_offline: 'true',
    });
    expect(eventCalls[2][2]).toMatchObject({
      flushed_count: 2,
      dropped_count: 0,
    });
  });

  it('pushes a real arguments object to dataLayer, which gtag.js requires', () => {
    const fakeWindow: { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } = {};
    vi.stubGlobal('window', fakeWindow);
    try {
      ensureGtagShim();
      fakeWindow.gtag!('event', 'app_open', { a: 1 });
      const pushed = fakeWindow.dataLayer![0];
      expect(Object.prototype.toString.call(pushed)).toBe('[object Arguments]');
      expect(Array.from(pushed as ArrayLike<unknown>)).toEqual(['event', 'app_open', { a: 1 }]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('sends synchronously once loaded, and drains a backlog left by a failed script load', async () => {
    let canLoad = false;
    const dispatchGtag = vi.fn();
    const queue = new OfflineAnalyticsQueue(new MemoryQueueBackend());
    const transport = new GtagTransport(
      {
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '',
        isOnline: () => true,
        storage: createMemoryStorage(),
        loadGtagScript: async () => canLoad,
        dispatchGtag,
        flushIntervalMs: 0,
      },
      queue
    );
    const sent = () => dispatchGtag.mock.calls.filter((c) => c[0] === 'event').map((c) => c[1]);

    await transport.track('app_open');
    expect(sent()).toEqual([]);
    expect(await queue.count()).toBe(1);

    canLoad = true;
    await transport.track('profile_select');
    await vi.waitFor(() =>
      expect(sent()).toEqual(['profile_select', 'app_open', 'offline_backfill_flush'])
    );
    expect(await queue.count()).toBe(0);

    void transport.track('game_session_end');
    expect(sent().at(-1)).toBe('game_session_end');
  });

  it('keeps the original time and offline flag of a recovered session', async () => {
    const recordedAt = new Date(2026, 11, 30, 20, 0).getTime();
    const dispatchGtag = vi.fn();
    const transport = new GtagTransport(
      {
        measurementId: 'G-TEST123456',
        hostname: 'bagustyo92.github.io',
        search: '',
        isOnline: () => true,
        storage: createMemoryStorage(),
        loadGtagScript: async () => true,
        dispatchGtag,
        now: () => recordedAt + 10 * 60 * 60 * 1000,
        flushIntervalMs: 0,
      },
      new OfflineAnalyticsQueue(new MemoryQueueBackend(), {
        now: () => recordedAt + 10 * 60 * 60 * 1000,
      })
    );
    await transport.trackPast('game_session_end', { was_offline: false }, recordedAt);
    await transport.flushOfflineQueue();
    const call = dispatchGtag.mock.calls.find((c) => c[1] === 'game_session_end');
    expect(call?.[2]).toEqual({
      was_offline: 'false',
      offline_recorded_date: '2026-12-30',
      queued_age_hours: 10,
    });
  });

  it('sanitizes booleans, truncates long strings, and strips undefined/NaN', () => {
    expect(
      sanitizeEventParams({
        flag: true,
        off: false,
        empty: undefined,
        badNum: Number.NaN,
        okNum: 42,
        long: 'x'.repeat(140),
      })
    ).toEqual({
      flag: 'true',
      off: 'false',
      okNum: 42,
      long: 'x'.repeat(100),
    });
  });
});

describe('diffAppStorageState (centralized store observer)', () => {
  it('detects Parent settings changes, stars, level unlocks, learning accuracy, unlocks, and resets', () => {
    const store = new AppStore(createMemoryStorage());
    let prev = store.getState();

    // 1. Toggle a Parent setting
    store.setStarPopToddlerMode(true);
    let next = store.getState();
    expect(diffAppStorageState(prev, next, MINI_GAMES)).toEqual([
      {
        name: 'parent_setting_change',
        params: {
          setting_key: 'starPopToddlerMode',
          setting_value: 'true',
          game_id: 'star-pop',
        },
      },
    ]);
    prev = next;

    // 2. Nested game settings change (Math Play voiceLang)
    store.setMathPlaySettings({ voiceLang: 'en' });
    next = store.getState();
    expect(diffAppStorageState(prev, next, MINI_GAMES)).toEqual([
      {
        name: 'parent_setting_change',
        params: {
          setting_key: 'mathPlaySettings.voiceLang',
          setting_value: 'en',
          game_id: 'math-play',
        },
      },
    ]);
    prev = next;

    // 3. Snake progress: stars earned + level unlocked
    store.recordSnakeRun('dino', 1, 120, 3, 20);
    next = store.getState();
    const snakeEvents = diffAppStorageState(prev, next, MINI_GAMES);
    expect(snakeEvents).toContainEqual({
      name: 'game_progress',
      params: {
        game_id: 'snake-journey',
        profile_id: 'dino',
        progress_type: 'star_earned',
        stars_delta: 3,
        level_num: 3,
      },
    });
    expect(snakeEvents).toContainEqual({
      name: 'game_progress',
      params: {
        game_id: 'snake-journey',
        profile_id: 'dino',
        progress_type: 'level_unlock',
        level_num: 2,
      },
    });
    prev = next;

    // 4. Logic Land learning accuracy delta
    store.recordLogicLandPuzzleResult('dino', 'numbers', true);
    next = store.getState();
    expect(diffAppStorageState(prev, next, MINI_GAMES)).toContainEqual({
      name: 'learning_progress',
      params: {
        game_id: 'logic-land',
        profile_id: 'dino',
        skill_id: 'numbers',
        answered_delta: 1,
        first_try_correct_delta: 1,
      },
    });
    prev = next;

    // 5. Bulk parent unlock coalesces into 1 event instead of spamming
    store.unlockAllRollSkins('dino', ['s1', 's2', 's3', 's4', 's5']);
    next = store.getState();
    const unlockEvents = diffAppStorageState(prev, next, MINI_GAMES);
    expect(unlockEvents).toEqual([
      {
        name: 'game_unlock',
        params: {
          game_id: 'bouncy-roll',
          profile_id: 'dino',
          unlock_type: 'skin',
          reward_id: 'bulk_unlock_5',
        },
      },
    ]);
    prev = next;

    // 6. Hub announcement dismissal
    store.dismissGameAnnouncement('dino', 'ice-bonk');
    next = store.getState();
    expect(diffAppStorageState(prev, next, MINI_GAMES)).toEqual([
      {
        name: 'hub_announcement',
        params: {
          parent_action: 'dismiss',
          game_id: 'ice-bonk',
          profile_id: 'dino',
        },
      },
    ]);
    prev = next;

    // 7. Profile reset
    store.resetProfile('dino');
    next = store.getState();
    expect(diffAppStorageState(prev, next, MINI_GAMES)).toEqual([
      {
        name: 'parent_gate',
        params: {
          parent_action: 'reset_profile',
          profile_id: 'dino',
        },
      },
    ]);
  });
});
