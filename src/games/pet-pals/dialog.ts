const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

/** Keeps Tab inside an open dialog and sends Escape to `onEscape`. The cleanup gives focus back. */
function holdFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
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
  return () => {
    document.removeEventListener('keydown', onKeyDown);
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
}

export interface Dialog {
  readonly root: HTMLElement;
  close(): void;
}

/** What the view needs from an open dialog: a picture per frame, and a way to shut it. */
export interface PetOverlay {
  draw(time: number, dark: boolean): void;
  close(): void;
}

interface DialogOptions {
  name: string;
  className: string;
  body: string;
  /** A tap beside the card, and Escape unless `onEscape` is given. */
  onDismiss: () => void;
  onEscape?: () => void;
}

export function openDialog(
  host: HTMLElement,
  { name, className, body, onDismiss, onEscape = onDismiss }: DialogOptions
): Dialog {
  const root = document.createElement('div');
  root.className = 'modal-backdrop pet-veil';
  root.innerHTML = `<div class="pet-dialog ${className}" role="dialog" aria-modal="true" aria-label="${name}" tabindex="-1">${body}</div>`;
  root.addEventListener('click', (e) => {
    if (e.target === root) onDismiss();
  });
  host.append(root);
  const letGo = holdFocus(root.querySelector<HTMLElement>('.pet-dialog')!, onEscape);
  return {
    root,
    close: () => {
      root.remove();
      letGo();
    },
  };
}
