import type { ProfileId } from '../types';

export const ALLOWED_PROD_HOSTNAMES = ['bagustyo92.github.io'] as const;
export const LOCAL_DEV_HOSTNAMES = ['localhost', '127.0.0.1'] as const;

export const OFFLINE_QUEUE_MAX_EVENTS = 500;
export const OFFLINE_QUEUE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const OFFLINE_FLUSH_INTERVAL_MS = 250; // ~4 events/sec
export const IDLE_CAP_MS = 60_000; // 60s idle pause cap
export const ACTIVITY_THROTTLE_MS = 1_000;
export const INSTANT_EXIT_THRESHOLD_SEC = 15;
export const MAX_ERRORS_PER_SESSION = 10;
export const HYDRATION_WAIT_MS = 5_000;

export const ANALYTICS_IGNORE_STORAGE_KEY = 'kiddoplay_analytics_ignore';
export const ANALYTICS_META_STORAGE_KEY = 'kiddoplay_analytics_meta_v1';
export const ANALYTICS_OPEN_SESSION_STORAGE_KEY = 'kiddoplay_analytics_open_session_v1';

export type AnalyticsEventName =
  | 'app_open'
  | 'profile_select'
  | 'game_session_start'
  | 'game_session_end'
  | 'game_progress'
  | 'game_unlock'
  | 'learning_progress'
  | 'hub_announcement'
  | 'parent_gate'
  | 'parent_setting_change'
  | 'pwa_event'
  | 'offline_backfill_flush'
  | 'app_error';

export type AnalyticsParamValue = string | number | boolean | undefined;
export type AnalyticsEventParams = Record<string, AnalyticsParamValue>;

export interface AnalyticsEventInput {
  name: AnalyticsEventName;
  params: AnalyticsEventParams;
}

export type AudioModeLabel = 'muted' | 'sfx_music' | 'sfx_only' | 'music_only' | 'silent';

export interface AnalyticsUserProperties {
  display_mode?: 'standalone' | 'browser';
  app_theme?: 'light' | 'dark';
  audio_mode?: AudioModeLabel;
  app_version?: string;
}

export interface QueuedAnalyticsEvent {
  id?: number;
  name: AnalyticsEventName;
  params: AnalyticsEventParams;
  recordedAt: number;
  localDate: string; // YYYY-MM-DD in local device timezone
}

export type GameLaunchSource = 'hub' | 'announcement_banner';
/** `app_closed` = recovered on the next launch because the OS killed the hidden app. */
export type GameExitReason = 'hub' | 'pagehide' | 'switch' | 'app_closed';
export type PauseReason = 'hidden' | 'parent_gate';
export type ParentGateAction = 'open' | 'unlocked' | 'failed' | 'reset_profile';
export type HubAnnouncementAction = 'click' | 'dismiss';
export type PwaEventAction = 'install_prompt' | 'installed' | 'update_available' | 'update_applied';

export interface ActiveGameSessionSnapshot {
  gameId: string;
  gameCategory: string;
  profileId: ProfileId;
  activeDurationSec: number;
  wallDurationSec: number;
  isInstantExit: boolean;
  exitReason: GameExitReason;
  wasOffline: boolean;
}

export interface DeviceGameMeta {
  firstPlayedDate: string; // YYYY-MM-DD
  playCount: number;
}

export interface DeviceAnalyticsMeta {
  firstSeenDate: string | null;
  lastActiveDate: string | null;
  streakDays: number;
  games: Record<string, DeviceGameMeta>;
}
