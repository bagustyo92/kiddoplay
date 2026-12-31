import { describe, expect, it, vi } from 'vitest';
import {
  createPwaUpdater,
  JUST_UPDATED_KEY,
  JUST_UPDATED_MAX_AGE_MS,
  PASSIVE_CHECK_THROTTLE_MS,
  type PwaUpdateState,
  type RegisterSWAdapterOptions,
  type ServiceWorkerLike,
  type ServiceWorkerRegistrationLike,
  type StorageLike,
} from './pwaUpdater';

function createMemoryStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe('pwaUpdater', () => {
  it('starts in idle state with formatted version label and no em dashes', () => {
    const storage = createMemoryStorage();
    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      registerSW: () => vi.fn(async () => {}),
    });

    expect(updater.getVersionLabel()).toBe('v2.1.0 · 276003d');
    expect(updater.getState()).toEqual({
      status: 'idle',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'v2.1.0 · 276003d',
      hasPendingUpdate: false,
    });
    expect(updater.getVersionLabel()).not.toContain('—');
  });

  it('detects recent post-reload updated flag from sessionStorage and clears it', () => {
    const storage = createMemoryStorage();
    let currentTime = 1_000_000;
    storage.setItem(
      JUST_UPDATED_KEY,
      JSON.stringify({ updatedAt: currentTime - 15_000, fromVersion: 'v2.0.0 · abc1234' })
    );

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      now: () => currentTime,
      registerSW: () => vi.fn(async () => {}),
    });

    updater.init();

    expect(updater.getState()).toEqual({
      status: 'updated',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'Updated to v2.1.0 · 276003d!',
      hasPendingUpdate: false,
    });
    expect(storage.getItem(JUST_UPDATED_KEY)).toBeNull();
    updater.destroy();
  });

  it('ignores stale post-reload updated flags older than 5 minutes', () => {
    const storage = createMemoryStorage();
    const currentTime = 2_000_000;
    storage.setItem(
      JUST_UPDATED_KEY,
      JSON.stringify({ updatedAt: currentTime - JUST_UPDATED_MAX_AGE_MS - 1000 })
    );

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      now: () => currentTime,
      registerSW: () => vi.fn(async () => {}),
    });

    updater.init();

    expect(updater.getState().status).toBe('idle');
    expect(storage.getItem(JUST_UPDATED_KEY)).toBeNull();
    updater.destroy();
  });

  it('transitions checking -> latest when already on the newest version', async () => {
    const storage = createMemoryStorage();
    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      delay: async () => {},
      minCheckFeedbackMs: 0,
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return vi.fn(async () => {});
      },
    });

    const statuses: PwaUpdateState['status'][] = [];
    updater.subscribe((state) => statuses.push(state.status));
    updater.init();

    await updater.checkForUpdate();

    expect(registration.update).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(['checking', 'latest']);
    expect(updater.getState()).toEqual({
      status: 'latest',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'Already on latest version (v2.1.0 · 276003d)',
      hasPendingUpdate: false,
    });
    updater.destroy();
  });

  it('transitions to offline when navigator is offline without calling registration.update()', async () => {
    const storage = createMemoryStorage();
    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      isOnline: () => false,
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return vi.fn(async () => {});
      },
    });

    updater.init();
    await updater.checkForUpdate();

    expect(registration.update).not.toHaveBeenCalled();
    expect(updater.getState()).toEqual({
      status: 'offline',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'Offline. Connect to check for updates.',
      hasPendingUpdate: false,
    });
    updater.destroy();
  });

  it('marks update available on background onNeedRefresh without auto-reloading, then applies on click', async () => {
    const storage = createMemoryStorage();
    const reloadPage = vi.fn();
    const updateSW = vi.fn(async () => {});
    let capturedOpts: RegisterSWAdapterOptions | undefined;
    const controllerHook: { trigger?: () => void } = {};

    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      now: () => 500_000,
      reloadPage,
      addControllerChangeListener: (listener) => {
        controllerHook.trigger = listener;
        return () => {
          controllerHook.trigger = undefined;
        };
      },
      registerSW: (opts) => {
        capturedOpts = opts;
        opts?.onRegisteredSW?.('/sw.js', registration);
        return updateSW;
      },
    });

    updater.init();
    capturedOpts?.onNeedRefresh?.();

    expect(updater.getState()).toEqual({
      status: 'available',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'New version ready. Tap to update.',
      hasPendingUpdate: true,
    });
    expect(updateSW).not.toHaveBeenCalled();
    expect(reloadPage).not.toHaveBeenCalled();

    await updater.checkForUpdate();

    expect(updater.getState().status).toBe('updating');
    expect(updater.getState().message).toBe('Updating app...');
    expect(updateSW).toHaveBeenCalledWith(true);

    const savedFlag = storage.getItem(JUST_UPDATED_KEY);
    expect(savedFlag).not.toBeNull();
    expect(JSON.parse(savedFlag!)).toMatchObject({
      updatedAt: 500_000,
      fromVersion: 'v2.1.0 · 276003d',
    });

    controllerHook.trigger?.();
    expect(reloadPage).toHaveBeenCalledTimes(1);
    updater.destroy();
  });

  it('performs one-click checking -> updating -> updateSW(true) when update() discovers a waiting SW', async () => {
    const storage = createMemoryStorage();
    const updateSW = vi.fn(async () => {});
    const waitingWorker: ServiceWorkerLike = { state: 'installed' };
    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {
        registration.waiting = waitingWorker;
      }),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      delay: async () => {},
      minCheckFeedbackMs: 0,
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return updateSW;
      },
    });

    const statuses: PwaUpdateState['status'][] = [];
    updater.subscribe((state) => statuses.push(state.status));
    updater.init();

    await updater.checkForUpdate();

    expect(registration.update).toHaveBeenCalledTimes(1);
    expect(statuses).toEqual(['checking', 'updating']);
    expect(updateSW).toHaveBeenCalledWith(true);
    expect(storage.getItem(JUST_UPDATED_KEY)).not.toBeNull();
    updater.destroy();
  });

  it('waits for an installing SW to finish installing then automatically applies update', async () => {
    const storage = createMemoryStorage();
    const updateSW = vi.fn(async () => {});
    const stateListeners = new Set<() => void>();
    const installingWorker: ServiceWorkerLike = {
      state: 'installing',
      addEventListener: (_type, listener) => stateListeners.add(listener),
      removeEventListener: (_type, listener) => stateListeners.delete(listener),
    };

    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {
        registration.installing = installingWorker;
      }),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: storage,
      delay: async () => {},
      minCheckFeedbackMs: 0,
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return updateSW;
      },
    });

    updater.init();

    const checkPromise = updater.checkForUpdate();
    await Promise.resolve();
    await Promise.resolve();

    expect(updater.getState().status).toBe('checking');

    installingWorker.state = 'installed';
    registration.waiting = installingWorker;
    stateListeners.forEach((fn) => fn());

    await checkPromise;

    expect(updater.getState().status).toBe('updating');
    expect(updateSW).toHaveBeenCalledWith(true);
    updater.destroy();
  });

  it('throttles passive visibility checks and never auto-reloads when a waiting SW is found', async () => {
    let currentTime = 100_000;
    const visibilityHook: { trigger?: () => void } = {};
    const reloadPage = vi.fn();
    const updateSW = vi.fn(async () => {});
    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(async () => {}),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: createMemoryStorage(),
      now: () => currentTime,
      reloadPage,
      addVisibilityListener: (listener) => {
        visibilityHook.trigger = listener;
        return () => {
          visibilityHook.trigger = undefined;
        };
      },
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return updateSW;
      },
    });

    updater.init();

    visibilityHook.trigger?.();
    await Promise.resolve();
    expect(registration.update).toHaveBeenCalledTimes(1);

    // Within throttle window: skipped
    currentTime += PASSIVE_CHECK_THROTTLE_MS - 1000;
    visibilityHook.trigger?.();
    await Promise.resolve();
    expect(registration.update).toHaveBeenCalledTimes(1);

    // After throttle window: discovers waiting SW and lights up 'available' without reloading
    currentTime += 2000;
    registration.update = vi.fn(async () => {
      registration.waiting = { state: 'installed' };
    });
    visibilityHook.trigger?.();
    await Promise.resolve();
    await Promise.resolve();

    expect(registration.update).toHaveBeenCalledTimes(1);
    expect(updater.getState().status).toBe('available');
    expect(updateSW).not.toHaveBeenCalled();
    expect(reloadPage).not.toHaveBeenCalled();
    updater.destroy();
  });

  it('ignores duplicate checkForUpdate calls while a check is already running', async () => {
    let resolveUpdate: (() => void) | null = null;
    const registration: ServiceWorkerRegistrationLike = {
      waiting: null,
      installing: null,
      update: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            resolveUpdate = resolve;
          })
      ),
    };

    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: createMemoryStorage(),
      delay: async () => {},
      minCheckFeedbackMs: 0,
      registerSW: (opts) => {
        opts?.onRegisteredSW?.('/sw.js', registration);
        return vi.fn(async () => {});
      },
    });

    updater.init();
    const first = updater.checkForUpdate();
    const second = updater.checkForUpdate();

    expect(registration.update).toHaveBeenCalledTimes(1);
    resolveUpdate!();
    await Promise.all([first, second]);

    expect(updater.getState().status).toBe('latest');
    updater.destroy();
  });

  it('honestly reports when service worker registration is unavailable', async () => {
    const updater = createPwaUpdater({
      version: '2.1.0',
      build: '276003d',
      sessionStorage: createMemoryStorage(),
      delay: async () => {},
      minCheckFeedbackMs: 0,
      registerSW: () => vi.fn(async () => {}),
    });

    updater.init();
    await updater.checkForUpdate();

    expect(updater.getState()).toEqual({
      status: 'error',
      versionLabel: 'v2.1.0 · 276003d',
      message: 'Live update checks run in the installed app.',
      hasPendingUpdate: false,
    });
    updater.destroy();
  });
});
