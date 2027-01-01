export type ThemeMode = 'light' | 'dark';

const LEGACY_STORAGE_KEY = 'kiddoplay_theme';
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

/** iPad/iPhone status bar colour. Matches --kp-page in styles/tokens.css. */
const STATUS_BAR_COLOR: Record<ThemeMode, string> = {
  light: '#FFF4DE',
  dark: '#20263A',
};

const listeners = new Set<(mode: ThemeMode) => void>();
let stopSystemSync: (() => void) | null = null;

export function getSystemTheme(): ThemeMode {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia(DARK_SCHEME_QUERY).matches ? 'dark' : 'light';
    }
  } catch {
    // Fall back to light if matchMedia is unavailable.
  }
  return 'light';
}

export function getTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(mode: ThemeMode): void {
  const changed = getTheme() !== mode;
  document.documentElement.dataset.theme = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', STATUS_BAR_COLOR[mode]);
  if (changed) listeners.forEach((listener) => listener(mode));
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

/**
 * Syncs the app with the OS prefers-color-scheme on launch and whenever it changes.
 * Manual toggles via toggleTheme() override for the current session until the OS scheme
 * changes or the app is reopened.
 */
export function initTheme(): () => void {
  stopSystemSync?.();
  stopSystemSync = null;

  try {
    window.localStorage?.removeItem?.(LEGACY_STORAGE_KEY);
  } catch {
    // Storage can be blocked in private browsing.
  }

  setTheme(getSystemTheme());

  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }

  const mql = window.matchMedia(DARK_SCHEME_QUERY);
  const handleChange = (event: MediaQueryListEvent) => {
    setTheme(event.matches ? 'dark' : 'light');
  };

  if (typeof mql.addEventListener === 'function') {
    mql.addEventListener('change', handleChange);
    stopSystemSync = () => {
      mql.removeEventListener('change', handleChange);
      stopSystemSync = null;
    };
  } else if (typeof mql.addListener === 'function') {
    mql.addListener(handleChange);
    stopSystemSync = () => {
      mql.removeListener(handleChange);
      stopSystemSync = null;
    };
  }

  return () => {
    stopSystemSync?.();
  };
}

/** For canvas and Three.js renderers, which cannot read CSS variables per frame. */
export function subscribeTheme(listener: (mode: ThemeMode) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
