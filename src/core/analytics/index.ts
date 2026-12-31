import { MINI_GAMES } from '../registry';
import { appStore } from '../storage';
import type { PwaUpdater, PwaUpdateStatus } from '../pwaUpdater';
import type { AudioSettings, ProfileId } from '../types';
import { SHELVES } from '../../ui/categories';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { DeviceMetaStore } from './deviceMeta';
import { GtagTransport } from './gtagTransport';
import { GameSessionTracker } from './sessionTracker';
import { diffAppStorageState } from './storeObserver';
import {
  ANALYTICS_OPEN_SESSION_STORAGE_KEY,
  HYDRATION_WAIT_MS,
  MAX_ERRORS_PER_SESSION,
} from './types';
import type {
  ActiveGameSessionSnapshot,
  AnalyticsEventParams,
  AudioModeLabel,
  GameExitReason,
  GameLaunchSource,
  HubAnnouncementAction,
  ParentGateAction,
  PwaEventAction,
} from './types';

function getAudioModeLabel(audio: AudioSettings): AudioModeLabel {
  if (audio.muted) return 'muted';
  if (audio.sfxEnabled && audio.musicEnabled) return 'sfx_music';
  if (audio.sfxEnabled) return 'sfx_only';
  if (audio.musicEnabled) return 'music_only';
  return 'silent';
}

function getDisplayMode(): 'standalone' | 'browser' {
  if (typeof window === 'undefined') return 'browser';
  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return 'standalone';
  if (window.matchMedia?.('(display-mode: standalone)').matches) return 'standalone';
  return 'browser';
}

function getOrientation(): 'portrait' | 'landscape' {
  if (typeof window === 'undefined') return 'landscape';
  return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
}

function getGameCategory(gameId: string): string {
  const shelf = SHELVES.find((s) => s.gameIds.includes(gameId));
  return shelf?.id ?? 'other';
}

function getAppVersion(): string {
  const version = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0';
  const build = typeof __APP_BUILD__ === 'string' ? __APP_BUILD__ : 'local';
  return `${version}+${build}`;
}

function getBrowserStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

function toSessionEndParams(summary: ActiveGameSessionSnapshot): AnalyticsEventParams {
  return {
    game_id: summary.gameId,
    game_category: summary.gameCategory,
    profile_id: summary.profileId,
    active_duration_sec: summary.activeDurationSec,
    wall_duration_sec: summary.wallDurationSec,
    is_instant_exit: summary.isInstantExit,
    exit_reason: summary.exitReason,
    was_offline: summary.wasOffline,
  };
}

class KiddoPlayAnalytics {
  private transport: GtagTransport | null = null;
  private deviceMeta = new DeviceMetaStore();
  private sessionTracker = new GameSessionTracker();
  private initialized = false;
  private errorCount = 0;
  private activeProfileId: ProfileId | null = null;

  init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    const measurementId =
      typeof import.meta !== 'undefined' && import.meta.env
        ? String(import.meta.env.VITE_GA_MEASUREMENT_ID ?? '')
        : '';

    this.transport = new GtagTransport({
      measurementId,
      hostname: window.location.hostname,
      search: window.location.search,
      isOnline: () => navigator.onLine !== false,
      storage: getBrowserStorage(),
    });

    if (!this.transport.isEnabled()) {
      return;
    }

    const initialState = appStore.getState();
    const displayMode = getDisplayMode();
    const theme = getTheme();
    const audioMode = getAudioModeLabel(initialState.audio);
    const appVersion = getAppVersion();

    this.transport.setUserProperties({
      display_mode: displayMode,
      app_theme: theme,
      audio_mode: audioMode,
      app_version: appVersion,
    });

    const { userStreakDays, daysSinceLastVisit } = this.deviceMeta.recordAppVisit();

    const recovered = this.recoverOpenSession();

    // Defer initial script injection + offline flush until idle so first paint stays instant
    const bootNetwork = () => {
      if (!this.transport) return;
      void this.transport.track('app_open', {
        app_version: appVersion,
        display_mode: displayMode,
        app_theme: theme,
        orientation: getOrientation(),
        is_online: navigator.onLine !== false,
        user_streak_days: userStreakDays,
        days_since_last_visit: daysSinceLastVisit,
        audio_mode: audioMode,
      });
      void recovered.then(() => this.transport?.flushOfflineQueue());
    };

    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(bootNetwork, { timeout: 2000 });
    } else {
      window.setTimeout(bootNetwork, 0);
    }

    this.bindLifecycleListeners();
    this.bindThemeObserver();
    // Progress restored from a backup is old progress, so start comparing only after hydration.
    void Promise.race([
      appStore.hydrateFromBackups(),
      new Promise((resolve) => window.setTimeout(resolve, HYDRATION_WAIT_MS)),
    ]).then(() => this.bindStoreObserver());
    this.bindPwaListeners();
    this.bindErrorListeners();
  }

  private bindLifecycleListeners(): void {
    // Passive, capture-phase activity listeners (no pointermove, no timers)
    const onActivity = () => this.sessionTracker.recordActivity();
    window.addEventListener('pointerdown', onActivity, { passive: true, capture: true });
    window.addEventListener('keydown', onActivity, { passive: true, capture: true });

    // Pause active duration when tab/app goes to background; resume on return
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.sessionTracker.pause('hidden');
        this.saveOpenSession();
      } else {
        this.sessionTracker.resume('hidden');
        this.clearOpenSession();
      }
    });

    // Finalize active game session on page unload/hide (iOS Safari fires pagehide reliably)
    window.addEventListener('pagehide', () => {
      if (this.transport?.canSendNow()) {
        this.endGameSession('pagehide');
      } else {
        // An IndexedDB write may not finish during unload; localStorage always does.
        this.saveOpenSession();
      }
    });

    // Automatically lazy-load gtag.js and drain offline IndexedDB queue when back online
    window.addEventListener('online', () => {
      void this.transport?.flushOfflineQueue();
    });
  }

  /** iOS often kills a hidden PWA without pagehide, which would lose the whole play session. */
  private saveOpenSession(): void {
    const summary = this.sessionTracker.summarize('app_closed');
    if (!summary) return;
    try {
      getBrowserStorage()?.setItem(
        ANALYTICS_OPEN_SESSION_STORAGE_KEY,
        JSON.stringify({ params: toSessionEndParams(summary), recordedAt: Date.now() })
      );
    } catch {
      // Storage full or blocked
    }
  }

  private clearOpenSession(): void {
    try {
      getBrowserStorage()?.removeItem(ANALYTICS_OPEN_SESSION_STORAGE_KEY);
    } catch {
      // Storage blocked
    }
  }

  private async recoverOpenSession(): Promise<void> {
    try {
      const raw = getBrowserStorage()?.getItem(ANALYTICS_OPEN_SESSION_STORAGE_KEY);
      if (!raw) return;
      this.clearOpenSession();
      const saved = JSON.parse(raw) as { params?: AnalyticsEventParams; recordedAt?: number };
      if (!saved.params || typeof saved.recordedAt !== 'number') return;
      await this.transport?.trackPast('game_session_end', saved.params, saved.recordedAt);
    } catch {
      // Corrupt snapshot: drop it
    }
  }

  private bindStoreObserver(): void {
    let prevState = appStore.getState();
    this.transport?.setUserProperties({ audio_mode: getAudioModeLabel(prevState.audio) });
    appStore.subscribe((nextState) => {
      const events = diffAppStorageState(prevState, nextState, MINI_GAMES);
      if (prevState.audio !== nextState.audio) {
        this.transport?.setUserProperties({
          audio_mode: getAudioModeLabel(nextState.audio),
        });
      }
      prevState = nextState;

      for (const ev of events) {
        void this.transport?.track(ev.name, ev.params);
      }
    });
  }

  private bindThemeObserver(): void {
    subscribeTheme((mode) => {
      this.transport?.setUserProperties({ app_theme: mode });
      void this.transport?.track('parent_setting_change', {
        setting_key: 'theme',
        setting_value: mode,
        game_id: 'general',
      });
    });
  }

  private bindPwaListeners(): void {
    window.addEventListener('beforeinstallprompt', () => {
      this.trackPwaEvent('install_prompt');
    });
    window.addEventListener('appinstalled', () => {
      this.transport?.setUserProperties({ display_mode: 'standalone' });
      this.trackPwaEvent('installed');
    });
  }

  private bindErrorListeners(): void {
    window.addEventListener('error', (event) => {
      if (this.errorCount >= MAX_ERRORS_PER_SESSION) return;
      this.errorCount += 1;
      const msg = (event.message || 'Unknown error').slice(0, 100);
      void this.transport?.track('app_error', {
        error_type: 'error',
        error_message: msg,
        game_id: this.sessionTracker.getActiveGameId() ?? 'shell',
        app_version: getAppVersion(),
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      if (this.errorCount >= MAX_ERRORS_PER_SESSION) return;
      this.errorCount += 1;
      const reason =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === 'string'
            ? event.reason
            : 'Unhandled rejection';
      void this.transport?.track('app_error', {
        error_type: 'unhandledrejection',
        error_message: reason.slice(0, 100),
        game_id: this.sessionTracker.getActiveGameId() ?? 'shell',
        app_version: getAppVersion(),
      });
    });
  }

  trackProfileSelect(profileId: ProfileId): void {
    const isSwitch = this.activeProfileId !== null && this.activeProfileId !== profileId;
    this.activeProfileId = profileId;
    void this.transport?.track('profile_select', {
      profile_id: profileId,
      parent_action: isSwitch ? 'switch' : 'initial',
    });
  }

  startGameSession(
    gameId: string,
    profileId: ProfileId,
    fromSource: GameLaunchSource = 'hub'
  ): void {
    if (!this.transport?.isEnabled()) return;
    const category = getGameCategory(gameId);
    const { previousGameId, abortedPrevious } = this.sessionTracker.start(
      gameId,
      category,
      profileId
    );

    if (abortedPrevious) {
      this.emitSessionEnd(abortedPrevious);
    }

    const { gamePlayCount, gameLifespanDays } = this.deviceMeta.recordGameLaunch(gameId);
    void this.transport?.track('game_session_start', {
      game_id: gameId,
      game_category: category,
      profile_id: profileId,
      previous_game_id: previousGameId ?? 'none',
      from_source: fromSource,
      game_play_count: gamePlayCount,
      game_lifespan_days: gameLifespanDays,
      is_online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    });
  }

  endGameSession(exitReason: GameExitReason = 'hub'): void {
    const summary = this.sessionTracker.end(exitReason);
    if (summary) {
      this.clearOpenSession();
      this.emitSessionEnd(summary);
    }
  }

  private emitSessionEnd(summary: ActiveGameSessionSnapshot): void {
    void this.transport?.track('game_session_end', toSessionEndParams(summary));
  }

  pauseGameSession(): void {
    this.sessionTracker.pause('parent_gate');
  }

  resumeGameSession(): void {
    this.sessionTracker.resume('parent_gate');
  }

  trackHubAnnouncement(
    gameId: string,
    profileId: ProfileId,
    action: HubAnnouncementAction
  ): void {
    void this.transport?.track('hub_announcement', {
      game_id: gameId,
      profile_id: profileId,
      parent_action: action,
    });
  }

  trackParentGate(action: ParentGateAction, activeGameId: string | null): void {
    void this.transport?.track('parent_gate', {
      parent_action: action,
      game_id: activeGameId ?? 'shell',
    });
  }

  /** Call before `updater.init()`, which reports an update applied by the last reload. */
  observePwaUpdates(updater: Pick<PwaUpdater, 'subscribe'>): void {
    let last: PwaUpdateStatus | null = null;
    updater.subscribe(({ status }) => {
      if (status === last) return;
      last = status;
      if (status === 'available') this.trackPwaEvent('update_available');
      if (status === 'updated') this.trackPwaEvent('update_applied');
    });
  }

  trackPwaEvent(action: PwaEventAction): void {
    void this.transport?.track('pwa_event', {
      parent_action: action,
      app_version: getAppVersion(),
    });
  }
}

export const analytics = new KiddoPlayAnalytics();
