export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Readonly<Record<string, string>> = {},
  ...children: Array<Node | string>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  node.append(...children);
  return node;
}

/** Wraps trusted, hard-coded SVG markup from src/ui/icons. */
export function iconEl(svg: string, className = ''): HTMLSpanElement {
  const node = el('span', { class: `pc-icon ${className}`.trim(), 'aria-hidden': 'true' });
  node.innerHTML = svg;
  return node;
}

/** Skips a write that would change nothing, so a sync never disturbs a screen reader. */
export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function getTabbable(root: HTMLElement): HTMLElement[] {
  const candidates = root.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
  );
  return [...candidates].filter((node) => {
    if (node.hidden || node.getClientRects().length === 0) return false;
    return !(node instanceof HTMLInputElement && node.type === 'radio' && !node.checked);
  });
}

/** Keeps Tab inside root, also when focus sits on a heading that is not a tab stop itself. */
export function trapTab(event: KeyboardEvent, root: HTMLElement): void {
  const items = getTabbable(root);
  if (items.length === 0) {
    event.preventDefault();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const edge = event.shiftKey ? first : last;
  const active = document.activeElement;
  const beyondEdge = event.shiftKey
    ? Node.DOCUMENT_POSITION_PRECEDING
    : Node.DOCUMENT_POSITION_FOLLOWING;

  const leavesRoot =
    !active ||
    !root.contains(active) ||
    active === edge ||
    (edge.compareDocumentPosition(active) & beyondEdge) !== 0;
  if (!leavesRoot) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}
