import { OfflineAnalyticsQueue } from './offlineQueue';
import {
  ALLOWED_PROD_HOSTNAMES,
  ANALYTICS_IGNORE_STORAGE_KEY,
  LOCAL_DEV_HOSTNAMES,
  OFFLINE_FLUSH_INTERVAL_MS,
} from './types';
import type {
  AnalyticsEventName,
  AnalyticsEventParams,
  AnalyticsUserProperties,
  QueuedAnalyticsEvent,
} from './types';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export interface TransportEnvironment {
  measurementId: string;
  hostname: string;
  search: string;
  isOnline: () => boolean;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  loadGtagScript?: (measurementId: string) => Promise<boolean>;
  dispatchGtag?: (command: string, ...args: unknown[]) => void;
  now?: () => number;
  flushIntervalMs?: number;
}

export interface AnalyticsGateResult {
  enabled: boolean;
  debugMode: boolean;
  reason: 'ok' | 'missing_id' | 'ignored' | 'disallowed_host' | 'localhost_default_off';
}

/**
 * Resolves URL overrides (?analytics_ignore=1|0, ?analytics_debug=1) and checks
 * hostname allowlist so forks/mirrors and localhost dev runs never pollute prod GA4.
 */
export function evaluateAnalyticsGate(env: {
  measurementId: string;
  hostname: string;
  search: string;
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}): AnalyticsGateResult {
  const measurementId = env.measurementId.trim();
  if (!measurementId) {
    return { enabled: false, debugMode: false, reason: 'missing_id' };
  }

  let debugMode = false;
  try {
    const params = new URLSearchParams(env.search || '');
    const ignoreParam = params.get('analytics_ignore');
    if (ignoreParam === '1' || ignoreParam === 'true') {
      env.storage?.setItem(ANALYTICS_IGNORE_STORAGE_KEY, '1');
    } else if (ignoreParam === '0' || ignoreParam === 'false') {
      env.storage?.removeItem(ANALYTICS_IGNORE_STORAGE_KEY);
    }
    const debugParam = params.get('analytics_debug');
    debugMode = debugParam === '1' || debugParam === 'true';
  } catch {
    // Ignore malformed query string or blocked storage
  }

  try {
    if (env.storage?.getItem(ANALYTICS_IGNORE_STORAGE_KEY) === '1') {
      return { enabled: false, debugMode: false, reason: 'ignored' };
    }
  } catch {
    // Storage blocked
  }

  const host = env.hostname.toLowerCase();
  const isProdHost = (ALLOWED_PROD_HOSTNAMES as readonly string[]).includes(host);
  const isLocalHost = (LOCAL_DEV_HOSTNAMES as readonly string[]).includes(host);

  if (isProdHost) {
    return { enabled: true, debugMode, reason: 'ok' };
  }
  if (isLocalHost) {
    return debugMode
      ? { enabled: true, debugMode: true, reason: 'ok' }
      : { enabled: false, debugMode: false, reason: 'localhost_default_off' };
  }
  return { enabled: false, debugMode: false, reason: 'disallowed_host' };
}

/**
 * gtag.js only treats a real `arguments` object as a command. A plain array pushed to
 * dataLayer is silently ignored, so this must not become a rest-parameter function.
 */
export function ensureGtagShim(): void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer!.push(arguments);
    };
  }
}

function defaultLoadGtagScript(measurementId: string): Promise<boolean> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return Promise.resolve(false);
  }

  ensureGtagShim();

  const existing = document.querySelector<HTMLScriptElement>(
    `script[data-kiddoplay-gtag="${measurementId}"]`
  );
  if (existing) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    script.dataset.kiddoplayGtag = measurementId;
    script.onload = () => resolve(true);
    script.onerror = () => {
      script.remove();
      resolve(false);
    };
    document.head.appendChild(script);
  });
}

function defaultDispatchGtag(command: string, ...args: unknown[]): void {
  if (typeof window === 'undefined') return;
  ensureGtagShim();
  window.gtag!(command, ...args);
}

/** Sanitizes event params for GA4: strips undefined, converts booleans to strings for clean custom dimensions. */
export function sanitizeEventParams(
  params: AnalyticsEventParams
): Record<string, string | number> {
  const clean: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    if (typeof value === 'boolean') {
      clean[key] = value ? 'true' : 'false';
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) clean[key] = value;
    } else if (typeof value === 'string') {
      clean[key] = value.length > 100 ? value.slice(0, 100) : value;
    }
  }
  return clean;
}

export class GtagTransport {
  private env: TransportEnvironment;
  private queue: OfflineAnalyticsQueue;
  private gate: AnalyticsGateResult;
  private loadGtagScript: (measurementId: string) => Promise<boolean>;
  private dispatchGtag: (command: string, ...args: unknown[]) => void;
  private now: () => number;
  private flushIntervalMs: number;

  private gtagConfigured = false;
  private loadingPromise: Promise<boolean> | null = null;
  private flushing = false;
  private hasBacklog = false;
  private pendingUserProps: AnalyticsUserProperties = {};

  constructor(env: TransportEnvironment, queue?: OfflineAnalyticsQueue) {
    this.env = env;
    this.queue = queue ?? new OfflineAnalyticsQueue(undefined, { now: env.now });
    this.gate = evaluateAnalyticsGate(env);
    this.loadGtagScript = env.loadGtagScript ?? defaultLoadGtagScript;
    this.dispatchGtag = env.dispatchGtag ?? defaultDispatchGtag;
    this.now = env.now ?? (() => Date.now());
    this.flushIntervalMs = env.flushIntervalMs ?? OFFLINE_FLUSH_INTERVAL_MS;
  }

  getGateResult(): AnalyticsGateResult {
    return this.gate;
  }

  isEnabled(): boolean {
    return this.gate.enabled;
  }

  getQueue(): OfflineAnalyticsQueue {
    return this.queue;
  }

  /** Lazily loads gtag.js only when online; never blocks initial render or offline play. */
  async ensureLoaded(): Promise<boolean> {
    if (!this.gate.enabled) return false;
    if (!this.env.isOnline()) return false;
    if (this.gtagConfigured) return true;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const loaded = await this.loadGtagScript(this.env.measurementId);
      if (!loaded) {
        this.loadingPromise = null;
        return false;
      }

      if (!this.gtagConfigured) {
        this.dispatchGtag('js', new Date(this.now()));
        this.dispatchGtag('config', this.env.measurementId, {
          send_page_view: true,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
          ...(this.gate.debugMode ? { debug_mode: true } : {}),
        });
        this.gtagConfigured = true;
        this.flushUserProperties();
      }
      return true;
    })();

    return this.loadingPromise;
  }

  setUserProperties(props: AnalyticsUserProperties): void {
    if (!this.gate.enabled) return;
    this.pendingUserProps = { ...this.pendingUserProps, ...props };
    if (this.gtagConfigured && this.env.isOnline()) {
      this.flushUserProperties();
    }
  }

  private flushUserProperties(): void {
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(this.pendingUserProps)) {
      if (typeof v === 'string' && v.length > 0) clean[k] = v;
    }
    if (Object.keys(clean).length > 0) {
      this.dispatchGtag('set', 'user_properties', clean);
    }
  }

  /**
   * Sends an event immediately when online (after ensuring gtag.js is loaded),
   * or persists it in IndexedDB for automatic backfill when connectivity returns.
   */
  async track(name: AnalyticsEventName, params: AnalyticsEventParams = {}): Promise<void> {
    if (!this.gate.enabled) return;

    const sanitized = sanitizeEventParams(params);
    // Stay synchronous once gtag is ready: an await here could lose events sent on pagehide.
    if (!this.canSendNow()) {
      const ready = await this.ensureLoaded();
      if (!ready || !this.env.isOnline()) {
        this.hasBacklog = true;
        await this.queue.enqueue(name, sanitized);
        return;
      }
    }

    this.dispatchEvent(name, {
      ...sanitized,
      was_offline: sanitized.was_offline ?? 'false',
    });
    // Covers wifi without internet, where no `online` event announces the recovery.
    if (this.hasBacklog) void this.flushOfflineQueue();
  }

  /** True when an event would be handed to gtag.js synchronously. */
  canSendNow(): boolean {
    return this.gate.enabled && this.gtagConfigured && this.env.isOnline();
  }

  /** Stores an event that happened earlier, keeping its original time; sent by the next flush. */
  async trackPast(
    name: AnalyticsEventName,
    params: AnalyticsEventParams,
    recordedAt: number
  ): Promise<void> {
    if (!this.gate.enabled) return;
    this.hasBacklog = true;
    await this.queue.enqueue(name, sanitizeEventParams(params), recordedAt);
  }

  private dispatchEvent(name: AnalyticsEventName, params: Record<string, string | number>): void {
    const payload = this.gate.debugMode ? { ...params, debug_mode: true } : params;
    this.dispatchGtag('event', name, payload);
  }

  /**
   * Drains queued offline events gently (~4 events/sec) when connectivity returns.
   * Safe to call multiple times; concurrent flushes are coalesced.
   */
  async flushOfflineQueue(): Promise<{ flushedCount: number; droppedCount: number }> {
    if (!this.gate.enabled || this.flushing || !this.env.isOnline()) {
      return { flushedCount: 0, droppedCount: 0 };
    }

    const ready = await this.ensureLoaded();
    if (!ready || !this.env.isOnline()) {
      return { flushedCount: 0, droppedCount: 0 };
    }

    this.flushing = true;
    this.hasBacklog = false;
    let flushedCount = 0;
    let droppedCount = 0;
    let maxQueuedAgeHours = 0;

    try {
      const drained = await this.queue.drainReadyList();
      droppedCount = drained.droppedCount;
      const events: QueuedAnalyticsEvent[] = drained.events;

      for (let i = 0; i < events.length; i += 1) {
        if (!this.env.isOnline()) {
          this.hasBacklog = true;
          break;
        }
        const ev = events[i];
        const ageHours = Math.max(
          0,
          Math.round(((this.now() - ev.recordedAt) / (60 * 60 * 1000)) * 10) / 10
        );
        if (ageHours > maxQueuedAgeHours) maxQueuedAgeHours = ageHours;

        const evParams = sanitizeEventParams(ev.params);
        this.dispatchEvent(ev.name, {
          ...evParams,
          was_offline: evParams.was_offline ?? 'true',
          offline_recorded_date: ev.localDate,
          queued_age_hours: ageHours,
        });

        if (ev.id !== undefined) {
          await this.queue.removeIds([ev.id]);
        }
        flushedCount += 1;

        if (i < events.length - 1 && this.flushIntervalMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, this.flushIntervalMs));
        }
      }

      if (flushedCount > 0 || droppedCount > 0) {
        this.dispatchEvent('offline_backfill_flush', {
          flushed_count: flushedCount,
          dropped_count: droppedCount,
          queued_age_hours: maxQueuedAgeHours,
          was_offline: 'false',
        });
      }
    } finally {
      this.flushing = false;
    }

    return { flushedCount, droppedCount };
  }
}
