import { registerSW } from 'virtual:pwa-register';

export const JUST_UPDATED_KEY = 'kiddoplay_just_updated';
export const JUST_UPDATED_MAX_AGE_MS = 5 * 60 * 1000;
export const PASSIVE_CHECK_THROTTLE_MS = 60 * 1000;
export const MIN_CHECK_FEEDBACK_MS = 350;
export const UPDATE_CALL_TIMEOUT_MS = 8_000;
export const INSTALLING_WAIT_TIMEOUT_MS = 6_000;

export type PwaUpdateStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'updating'
  | 'updated'
  | 'latest'
  | 'offline'
  | 'error';

export interface PwaUpdateState {
  status: PwaUpdateStatus;
  versionLabel: string;
  message: string;
  hasPendingUpdate: boolean;
}

export interface ServiceWorkerLike {
  state?: string;
  postMessage?: (message: unknown) => void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface ServiceWorkerRegistrationLike {
  waiting?: ServiceWorkerLike | null;
  installing?: ServiceWorkerLike | null;
  update: () => Promise<unknown>;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface RegisterSWAdapterOptions {
  immediate?: boolean;
  onNeedRefresh?: () => void;
  onRegisteredSW?: (swUrl: string, registration: ServiceWorkerRegistrationLike | undefined) => void;
  onRegisterError?: (error: unknown) => void;
}

export type RegisterSWFn = (
  options?: RegisterSWAdapterOptions
) => (reloadPage?: boolean) => Promise<void>;

export interface PwaUpdaterDeps {
  version?: string;
  build?: string;
  registerSW?: RegisterSWFn;
  sessionStorage?: StorageLike | null;
  isOnline?: () => boolean;
  now?: () => number;
  delay?: (ms: number) => Promise<void>;
  reloadPage?: () => void;
  addVisibilityListener?: (listener: () => void) => () => void;
  addControllerChangeListener?: (listener: () => void) => () => void;
  minCheckFeedbackMs?: number;
  updateTimeoutMs?: number;
  installingTimeoutMs?: number;
  passiveThrottleMs?: number;
}

export interface PwaUpdater {
  init: () => void;
  destroy: () => void;
  getState: () => PwaUpdateState;
  getVersionLabel: () => string;
  checkForUpdate: () => Promise<void>;
  applyUpdate: () => Promise<void>;
  subscribe: (listener: (state: PwaUpdateState) => void) => () => void;
}

class UpdateTimeoutError extends Error {
  constructor() {
    super('Update check timed out');
    this.name = 'UpdateTimeoutError';
  }
}

export function formatVersionLabel(version?: string, build?: string): string {
  const resolvedVersion =
    (version ?? (typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0')).replace(
      /^v/i,
      ''
    );
  const resolvedBuild =
    build ?? (typeof __APP_BUILD__ !== 'undefined' ? __APP_BUILD__ : 'local');
  return resolvedBuild ? `v${resolvedVersion} · ${resolvedBuild}` : `v${resolvedVersion}`;
}

export function getVersionLabel(): string {
  return formatVersionLabel();
}

function getDefaultSessionStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Restricted storage contexts (such as private browsing) can throw on access.
  }
  return null;
}

function defaultDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function defaultAddVisibilityListener(listener: () => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => {
    if (document.visibilityState === 'visible') {
      listener();
    }
  };
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}

function defaultAddControllerChangeListener(listener: () => void): () => void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return () => {};
  }
  navigator.serviceWorker.addEventListener('controllerchange', listener);
  return () => navigator.serviceWorker.removeEventListener('controllerchange', listener);
}

function raceWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new UpdateTimeoutError()), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function createPwaUpdater(deps: PwaUpdaterDeps = {}): PwaUpdater {
  const versionLabel = formatVersionLabel(deps.version, deps.build);
  const registerSWImpl: RegisterSWFn =
    deps.registerSW ??
    ((options) =>
      registerSW({
        immediate: options?.immediate,
        onNeedRefresh: options?.onNeedRefresh,
        onRegisteredSW: options?.onRegisteredSW as
          | ((swUrl: string, registration: ServiceWorkerRegistration | undefined) => void)
          | undefined,
        onRegisterError: options?.onRegisterError,
      }));
  const storage = deps.sessionStorage !== undefined ? deps.sessionStorage : getDefaultSessionStorage();
  const isOnline =
    deps.isOnline ??
    (() => (typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? navigator.onLine : true));
  const now = deps.now ?? (() => Date.now());
  const delay = deps.delay ?? defaultDelay;
  const reloadPage =
    deps.reloadPage ??
    (() => {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });
  const addVisibilityListener = deps.addVisibilityListener ?? defaultAddVisibilityListener;
  const addControllerChangeListener =
    deps.addControllerChangeListener ?? defaultAddControllerChangeListener;
  const minCheckFeedbackMs = deps.minCheckFeedbackMs ?? MIN_CHECK_FEEDBACK_MS;
  const updateTimeoutMs = deps.updateTimeoutMs ?? UPDATE_CALL_TIMEOUT_MS;
  const installingTimeoutMs = deps.installingTimeoutMs ?? INSTALLING_WAIT_TIMEOUT_MS;
  const passiveThrottleMs = deps.passiveThrottleMs ?? PASSIVE_CHECK_THROTTLE_MS;

  let state: PwaUpdateState = {
    status: 'idle',
    versionLabel,
    message: versionLabel,
    hasPendingUpdate: false,
  };

  const listeners = new Set<(next: PwaUpdateState) => void>();
  let initialized = false;
  let registration: ServiceWorkerRegistrationLike | null = null;
  let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
  let removeVisibility: (() => void) | null = null;
  let removeControllerChange: (() => void) | null = null;
  let lastPassiveCheckAt = -Infinity;
  let reloading = false;
  let pendingUpdateWaiter: ((found: boolean) => void) | null = null;

  const emit = () => {
    const snapshot = { ...state };
    listeners.forEach((listener) => listener(snapshot));
  };

  const setState = (patch: Partial<PwaUpdateState>) => {
    state = { ...state, ...patch };
    emit();
  };

  const readAndClearJustUpdated = (): boolean => {
    if (!storage) return false;
    try {
      const raw = storage.getItem(JUST_UPDATED_KEY);
      if (!raw) return false;
      storage.removeItem(JUST_UPDATED_KEY);
      const parsed = JSON.parse(raw) as { updatedAt?: unknown };
      if (typeof parsed.updatedAt !== 'number') return false;
      const age = now() - parsed.updatedAt;
      return age >= 0 && age < JUST_UPDATED_MAX_AGE_MS;
    } catch {
      return false;
    }
  };

  const writeJustUpdated = () => {
    if (!storage) return;
    try {
      storage.setItem(
        JUST_UPDATED_KEY,
        JSON.stringify({ updatedAt: now(), fromVersion: versionLabel })
      );
    } catch {
      // Ignore storage failures so updates still apply cleanly.
    }
  };

  const clearJustUpdated = () => {
    if (!storage) return;
    try {
      storage.removeItem(JUST_UPDATED_KEY);
    } catch {
      // Ignore storage failures.
    }
  };

  const markAvailable = () => {
    if (pendingUpdateWaiter) {
      const resolve = pendingUpdateWaiter;
      pendingUpdateWaiter = null;
      state = { ...state, hasPendingUpdate: true };
      resolve(true);
      return;
    }
    if (state.status === 'updating') {
      state = { ...state, hasPendingUpdate: true };
      return;
    }
    if (state.status === 'checking') {
      state = { ...state, hasPendingUpdate: true };
      return;
    }
    setState({
      status: 'available',
      message: 'New version ready. Tap to update.',
      hasPendingUpdate: true,
    });
  };

  const waitForInstallingWorker = (worker: ServiceWorkerLike): Promise<boolean> => {
    if (worker.state === 'installed' || state.hasPendingUpdate || registration?.waiting) {
      return Promise.resolve(true);
    }
    if (worker.state === 'redundant') {
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | null = null;

      const finish = (found: boolean) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (pendingUpdateWaiter === finish) {
          pendingUpdateWaiter = null;
        }
        worker.removeEventListener?.('statechange', onStateChange);
        resolve(found);
      };

      const onStateChange = () => {
        if (worker.state === 'installed' || registration?.waiting) {
          finish(true);
        } else if (worker.state === 'redundant') {
          finish(false);
        }
      };

      pendingUpdateWaiter = finish;
      worker.addEventListener?.('statechange', onStateChange);
      timer = setTimeout(() => {
        finish(Boolean(registration?.waiting || state.hasPendingUpdate));
      }, installingTimeoutMs);
    });
  };

  const ensureMinFeedback = async (startedAt: number) => {
    const remaining = minCheckFeedbackMs - (now() - startedAt);
    if (remaining > 0) {
      await delay(remaining);
    }
  };

  const applyUpdate = async (): Promise<void> => {
    if (state.status === 'updating') return;

    setState({
      status: 'updating',
      message: 'Updating app...',
      hasPendingUpdate: true,
    });

    writeJustUpdated();

    removeControllerChange?.();
    removeControllerChange = addControllerChangeListener(() => {
      if (reloading) return;
      reloading = true;
      reloadPage();
    });

    try {
      if (updateSWFn) {
        await updateSWFn(true);
      } else if (registration?.waiting?.postMessage) {
        registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
    } catch {
      clearJustUpdated();
      removeControllerChange?.();
      removeControllerChange = null;
      setState({
        status: 'error',
        message: 'Could not apply update. Please try again.',
      });
    }
  };

  const checkForUpdate = async (): Promise<void> => {
    if (state.status === 'checking' || state.status === 'updating') {
      return;
    }

    if (state.hasPendingUpdate || registration?.waiting) {
      await applyUpdate();
      return;
    }

    if (!isOnline()) {
      setState({
        status: 'offline',
        message: 'Offline. Connect to check for updates.',
        hasPendingUpdate: false,
      });
      return;
    }

    const startedAt = now();
    setState({
      status: 'checking',
      message: 'Checking for updates...',
    });

    if (!registration) {
      await ensureMinFeedback(startedAt);
      if (!registration) {
        setState({
          status: 'error',
          message: 'Live update checks run in the installed app.',
          hasPendingUpdate: false,
        });
        return;
      }
    }

    let discoveredWorker: ServiceWorkerLike | null = registration.installing ?? null;
    const onUpdateFound = () => {
      if (registration?.installing) {
        discoveredWorker = registration.installing;
      }
    };
    registration.addEventListener?.('updatefound', onUpdateFound);

    try {
      await raceWithTimeout(registration.update(), updateTimeoutMs);
      await ensureMinFeedback(startedAt);

      if (state.hasPendingUpdate || registration.waiting) {
        await applyUpdate();
        return;
      }

      const installing = registration.installing ?? discoveredWorker;
      if (installing) {
        const ready = await waitForInstallingWorker(installing);
        if (ready || state.hasPendingUpdate || registration.waiting) {
          await applyUpdate();
          return;
        }
        setState({
          status: isOnline() ? 'error' : 'offline',
          message: isOnline()
            ? 'Could not finish update check. Try again.'
            : 'Offline. Connect to check for updates.',
          hasPendingUpdate: false,
        });
        return;
      }

      setState({
        status: 'latest',
        message: `Already on latest version (${versionLabel})`,
        hasPendingUpdate: false,
      });
    } catch (err) {
      await ensureMinFeedback(startedAt);
      if (!isOnline()) {
        setState({
          status: 'offline',
          message: 'Offline. Connect to check for updates.',
          hasPendingUpdate: false,
        });
      } else if (err instanceof UpdateTimeoutError) {
        setState({
          status: 'error',
          message: 'Update check timed out. Try again.',
          hasPendingUpdate: false,
        });
      } else {
        setState({
          status: 'error',
          message: 'Could not check for updates. Try again.',
          hasPendingUpdate: false,
        });
      }
    } finally {
      registration.removeEventListener?.('updatefound', onUpdateFound);
    }
  };

  const handleVisibilityVisible = () => {
    if (
      !registration ||
      state.hasPendingUpdate ||
      state.status === 'checking' ||
      state.status === 'updating' ||
      !isOnline()
    ) {
      return;
    }

    const currentTime = now();
    if (currentTime - lastPassiveCheckAt < passiveThrottleMs) {
      return;
    }
    lastPassiveCheckAt = currentTime;

    void registration
      .update()
      .then(() => {
        if (registration?.waiting) {
          markAvailable();
        }
      })
      .catch(() => {
        // Passive background checks stay quiet on transient network failures.
      });
  };

  const init = () => {
    if (initialized) return;
    initialized = true;

    if (readAndClearJustUpdated()) {
      setState({
        status: 'updated',
        message: `Updated to ${versionLabel}!`,
        hasPendingUpdate: false,
      });
    }

    updateSWFn = registerSWImpl({
      immediate: true,
      onNeedRefresh: () => {
        markAvailable();
      },
      onRegisteredSW: (_swUrl, reg) => {
        registration = reg ?? null;
        if (registration?.waiting) {
          markAvailable();
        }
      },
      onRegisterError: () => {
        // Keep the shell usable; manual checks will report that SW is unavailable.
      },
    });

    removeVisibility = addVisibilityListener(handleVisibilityVisible);
  };

  const destroy = () => {
    removeVisibility?.();
    removeVisibility = null;
    removeControllerChange?.();
    removeControllerChange = null;
    pendingUpdateWaiter = null;
    listeners.clear();
    initialized = false;
  };

  return {
    init,
    destroy,
    getState: () => ({ ...state }),
    getVersionLabel: () => versionLabel,
    checkForUpdate,
    applyUpdate,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const pwaUpdater = createPwaUpdater();
