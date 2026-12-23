const FOCUSABLE = 'button:not([disabled]), [tabindex="0"]';

/** Keeps Tab inside an open dialog and sends Escape to `onEscape`. Returns the cleanup. */
export function holdFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onEscape();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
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
  // The dialog itself takes focus, so a child still mashing Space does not press a button by accident.
  dialog.focus({ preventScroll: true });
  return () => document.removeEventListener('keydown', onKeyDown);
}

/** Selector that finds the same control again after its view is drawn anew. */
export function heldControl(el: HTMLElement): string {
  const data = Array.from(el.attributes)
    .filter((a) => a.name.startsWith('data-'))
    .map((a) => `[${a.name}="${CSS.escape(a.value)}"]`)
    .join('');
  if (data) return data;
  const own = Array.from(el.classList).filter((c) => c.startsWith('ll-') && c !== 'll-btn');
  return own.length ? `.${own.join('.')}` : '';
}
