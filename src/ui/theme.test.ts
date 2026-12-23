import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTheme, setTheme, subscribeTheme, toggleTheme } from './theme';

describe('theme', () => {
  const saved = new Map<string, string>();
  const meta = { setAttribute: vi.fn() };
  const dataset: Record<string, string> = {};

  beforeEach(() => {
    saved.clear();
    delete dataset.theme;
    meta.setAttribute.mockClear();
    vi.stubGlobal('document', {
      documentElement: { dataset },
      querySelector: () => meta,
    });
    vi.stubGlobal('window', {
      localStorage: { setItem: (k: string, v: string) => saved.set(k, v) },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('is light until a parent picks dark', () => {
    expect(getTheme()).toBe('light');
  });

  it('toggles, saves the choice, and recolours the status bar', () => {
    expect(toggleTheme()).toBe('dark');
    expect(getTheme()).toBe('dark');
    expect(saved.get('kiddoplay_theme')).toBe('dark');
    expect(meta.setAttribute).toHaveBeenLastCalledWith('content', '#20263A');
    expect(toggleTheme()).toBe('light');
    expect(saved.get('kiddoplay_theme')).toBe('light');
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

  it('still switches when storage is blocked', () => {
    vi.stubGlobal('window', {
      localStorage: {
        setItem: () => {
          throw new Error('blocked');
        },
      },
    });
    setTheme('dark');
    expect(getTheme()).toBe('dark');
  });
});
