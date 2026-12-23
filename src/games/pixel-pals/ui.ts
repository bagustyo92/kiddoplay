import { STAR, starHollowSvg } from './props';
import { objectSvg } from './shapes';

const FOCUSABLE = 'button:not([disabled])';

/**
 * Keeps Tab inside an open dialog and sends Escape to `onEscape`. Other keys stop here, so the
 * game's own shortcuts do not run behind it. Returns the cleanup.
 */
export function holdFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      onEscape();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const outside = !active || active === dialog || !dialog.contains(active);
    if (e.shiftKey && (outside || active === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (outside || active === last)) {
      e.preventDefault();
      first.focus();
    }
  };
  document.addEventListener('keydown', onKeyDown);
  // The dialog itself takes focus, so a child still mashing Space does not press a button by accident.
  dialog.focus({ preventScroll: true });
  return () => document.removeEventListener('keydown', onKeyDown);
}

const STAR_SVG = objectSvg(STAR);

export const starsHtml = (earned: number): string => `
  <span class="pp-stars" role="img" aria-label="${earned} of 3 stars">${[1, 2, 3]
    .map((n) => (n <= earned ? STAR_SVG : starHollowSvg))
    .join('')}</span>`;

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const prefersCalm = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
