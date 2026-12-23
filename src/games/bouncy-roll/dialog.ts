const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

interface TrapEntry {
  dialog: HTMLElement;
  onEscape: () => void;
}

/** Stack of open dialogs so nested modals (e.g. Capsule opened from Victory) stay isolated. */
const trapStack: TrapEntry[] = [];

function handleKeyDown(e: KeyboardEvent): void {
  const top = trapStack[trapStack.length - 1];
  if (!top) return;

  if (e.key === 'Escape') {
    e.preventDefault();
    top.onEscape();
    return;
  }
  if (e.key !== 'Tab') return;

  const items = Array.from(top.dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const outside = !active || active === top.dialog || !top.dialog.contains(active);

  if (e.shiftKey && (outside || active === first)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (outside || active === last)) {
    e.preventDefault();
    first.focus();
  }
}

/** Keeps Tab inside the topmost open dialog and sends Escape to `onEscape`. Returns cleanup. */
export function holdFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const entry: TrapEntry = { dialog, onEscape };
  if (trapStack.length === 0) {
    document.addEventListener('keydown', handleKeyDown);
  }
  trapStack.push(entry);
  dialog.focus({ preventScroll: true });

  return () => {
    const idx = trapStack.indexOf(entry);
    if (idx !== -1) trapStack.splice(idx, 1);
    if (trapStack.length === 0) {
      document.removeEventListener('keydown', handleKeyDown);
    }
  };
}
