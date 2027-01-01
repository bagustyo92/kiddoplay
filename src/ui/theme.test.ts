import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getSystemTheme, getTheme, initTheme, setTheme, subscribeTheme, toggleTheme } from './theme';

interface MockMediaQueryList {
  matches: boolean;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  emit: (matches: boolean) => void;
}

function createMockMql(initialMatches: boolean): MockMediaQueryList {
  const listeners = new Set<(event: { matches: boolean }) => void>();
  const mql: MockMediaQueryList = {
    matches: initialMatches,
    addEventListener: vi.fn((_event: string, cb: (event: { matches: boolean }) => void) => {
      listeners.add(cb);
    }),
    removeEventListener: vi.fn((_event: string, cb: (event: { matches: boolean }) => void) => {
      listeners.delete(cb);
    }),
    emit: (matches: boolean) => {
      mql.matches = matches;
      listeners.forEach((cb) => cb({ matches }));
    },
  };
  return mql;
}

describe('theme', () => {
  const meta = { setAttribute: vi.fn() };
  const dataset: Record<string, string> = {};
  const removeItem = vi.fn();
  let mql: MockMediaQueryList;
  let stopInit: (() => void) | null = null;

  beforeEach(() => {
    delete dataset.theme;
    meta.setAttribute.mockClear();
    removeItem.mockClear();
    mql = createMockMql(false);
    vi.stubGlobal('document', {
      documentElement: { dataset },
      querySelector: () => meta,
    });
    vi.stubGlobal('window', {
      matchMedia: vi.fn(() => mql),
      localStorage: { removeItem },
    });
  });

  afterEach(() => {
    stopInit?.();
    stopInit = null;
    vi.unstubAllGlobals();
  });

  it('defaults to light when OS prefers light', () => {
    expect(getSystemTheme()).toBe('light');
    expect(getTheme()).toBe('light');
  });

  it('reads dark from OS prefers-color-scheme on init and updates status bar colour', () => {
    mql = createMockMql(true);
    stopInit = initTheme();
    expect(getTheme()).toBe('dark');
    expect(meta.setAttribute).toHaveBeenLastCalledWith('content', '#20263A');
    expect(removeItem).toHaveBeenCalledWith('kiddoplay_theme');
  });

  it('follows live OS color-scheme changes until cleaned up', () => {
    const listener = vi.fn();
    const stopSub = subscribeTheme(listener);
    stopInit = initTheme();

    mql.emit(true);
    expect(getTheme()).toBe('dark');
    expect(listener).toHaveBeenLastCalledWith('dark');

    mql.emit(false);
    expect(getTheme()).toBe('light');
    expect(listener).toHaveBeenLastCalledWith('light');

    stopInit();
    stopInit = null;
    mql.emit(true);
    expect(getTheme()).toBe('light');
    stopSub();
  });

  it('toggles for the current session and recolours the status bar', () => {
    expect(toggleTheme()).toBe('dark');
    expect(getTheme()).toBe('dark');
    expect(meta.setAttribute).toHaveBeenLastCalledWith('content', '#20263A');
    expect(toggleTheme()).toBe('light');
    expect(meta.setAttribute).toHaveBeenLastCalledWith('content', '#FFF4DE');
  });

  it('notifies subscribers only on a real change, until they unsubscribe', () => {
    const listener = vi.fn();
    const stop = subscribeTheme(listener);
    setTheme('light');
    expect(listener).not.toHaveBeenCalled();
    setTheme('dark');
    expect(listener).toHaveBeenCalledWith('dark');
    stop();
    setTheme('light');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('handles blocked storage and missing matchMedia gracefully', () => {
    vi.stubGlobal('window', {
      localStorage: {
        removeItem: () => {
          throw new Error('blocked');
        },
      },
    });
    stopInit = initTheme();
    expect(getTheme()).toBe('light');
    setTheme('dark');
    expect(getTheme()).toBe('dark');
  });
});
