export type ThemeMode = 'light' | 'dark';

/** Also read by the boot script in index.html, before this module loads. */
const STORAGE_KEY = 'kiddoplay_theme';

/** iPad/iPhone status bar colour. Matches --kp-page in styles/tokens.css. */
const STATUS_BAR_COLOR: Record<ThemeMode, string> = {
  light: '#FFF4DE',
  dark: '#20263A',
};

const listeners = new Set<(mode: ThemeMode) => void>();

export function getTheme(): ThemeMode {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function setTheme(mode: ThemeMode): void {
  const changed = getTheme() !== mode;
  document.documentElement.dataset.theme = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', STATUS_BAR_COLOR[mode]);
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage can be blocked (private mode); the theme still applies for this visit.
  }
  if (changed) listeners.forEach((listener) => listener(mode));
}

export function toggleTheme(): ThemeMode {
  const next: ThemeMode = getTheme() === 'dark' ? 'light' : 'dark';
  setTheme(next);
  return next;
}

/** For canvas and Three.js renderers, which cannot read CSS variables per frame. */
export function subscribeTheme(listener: (mode: ThemeMode) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
