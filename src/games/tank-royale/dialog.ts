const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

/** Keeps Tab inside the topmost open dialog and sends Escape to `onEscape`. Returns cleanup. */
export function holdFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const isTopmost = (): boolean => {
    const backdrops = document.querySelectorAll('.modal-backdrop');
    if (backdrops.length === 0) return true;
    const mine = dialog.closest('.modal-backdrop');
    return !mine || backdrops[backdrops.length - 1] === mine;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!isTopmost()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => !el.hidden && el.offsetParent !== null
    );
    if (!items.length) return;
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
  dialog.focus({ preventScroll: true });
  return () => document.removeEventListener('keydown', onKeyDown);
}
