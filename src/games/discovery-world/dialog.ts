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

/** Selector that finds the same control again after its part of the view is drawn anew. */
function heldControl(el: Element): string {
  return Array.from(el.attributes)
    .filter((a) => a.name.startsWith('data-'))
    .map((a) => `[${a.name}="${CSS.escape(a.value)}"]`)
    .join('');
}

const painted = new WeakMap<Element, string>();

/** Redraws a part of the view only when it changed, and keeps the keyboard focus where it was. */
export function paint(host: HTMLElement, html: string): void {
  if (painted.get(host) === html) return;
  painted.set(host, html);
  const active = document.activeElement;
  const held = active && host.contains(active) ? heldControl(active) : '';
  host.innerHTML = html;
  if (held) host.querySelector<HTMLElement>(held)?.focus({ preventScroll: true });
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
