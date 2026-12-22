import { getBallSkinById, paintBallSkinCanvas } from './skins';
import type { RollWorldId } from './types';

const control = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
const object = (inner: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

/** Bold filled silhouettes in currentColor so controls read cleanly in both themes. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  map: control(
    '<path d="M3 8.4 11 4.8l10 3.4 8-3.4v18.8l-8 3.6-10-3.4-8 3.4Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.4 20.6C9 15.4 13 21 15.6 16.4S20 13 24.6 11.6" fill="none" stroke="var(--br-surface)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.2 4.2"/><path d="m21.8 8.8 5 5m0-5-5 5" stroke="var(--br-surface)" stroke-width="2.4" stroke-linecap="round"/>'
  ),
  soundOn: control(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="M22.4 12.2a5.6 5.6 0 0 1 0 7.6M25.8 8.4a11 11 0 0 1 0 15.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  ),
  soundOff: control(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="m22.6 12.4 7.2 7.2m0-7.2-7.2 7.2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'
  ),
  gear: control(
    '<path d="M16 2.8v5M16 24.2v5M2.8 16h5M24.2 16h5M6.7 6.7l3.5 3.5M21.8 21.8l3.5 3.5M25.3 6.7l-3.5 3.5M10.2 21.8l-3.5 3.5" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="16" r="6.8" fill="none" stroke="currentColor" stroke-width="5"/>'
  ),
  replay: control(
    '<path d="M25.6 18.2A10 10 0 1 1 22.2 8.4" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M27.8 4.2v9.4a1 1 0 0 1-1.2 1l-8.6-2.2a1 1 0 0 1-.4-1.7l7.2-7.2a1.8 1.8 0 0 1 3 .7Z" fill="currentColor"/>'
  ),
  play: control(
    '<path d="M8 6.2c0-1.8 2-2.9 3.5-1.9l14.3 9.5a2.6 2.6 0 0 1 0 4.4L11.5 27.7C10 28.7 8 27.6 8 25.8Z" fill="currentColor"/>'
  ),
  check: control(
    '<path d="m5.6 17.2 7 7L26.8 8.6" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  close: control(
    '<path d="m7.6 7.6 16.8 16.8m0-16.8L7.6 24.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  lock: control(
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--br-keyhole, var(--br-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
};

const STAR_D =
  'M24 4.6C25.6 4.6 29.4 15 30.6 16C31.8 17 43.4 16.8 44 18.6C44.6 20.2 35.4 26.8 35 28.4C34.6 30 38.8 40.8 37.4 41.8C36 42.8 26 36.2 24 36.2C22 36.2 12 42.8 10.6 41.8C9.2 40.8 13.4 30 13 28.4C12.6 26.8 3.4 20.2 4 18.6C4.6 16.8 16.2 17 17.4 16C18.6 15 22.4 4.6 24 4.6Z';

/** Hand-painted wooden-toy objects (48x48 viewBox, bold darker outlines, max one highlight). */
export const OBJECT_ICONS = {
  star: object(
    `<path d="${STAR_D}" fill="#FFC928" stroke="#7F5200" stroke-width="2.8" stroke-linejoin="round"/><path d="M16.6 21.4C18.6 21.2 20 20.6 20.8 18.8" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="2.8" stroke-linecap="round"/>`
  ),
  starHollow: object(
    `<path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`
  ),
  coin: object(
    '<circle cx="24" cy="24" r="19" fill="#FFC928" stroke="#7F4F08" stroke-width="2.8"/><circle cx="24" cy="24" r="13.5" fill="#F4B21B" stroke="#9C6209" stroke-width="1.8"/><path d="M24 14.5l2.6 6.2 6.6.6-5 4.4 1.5 6.5-5.7-3.4-5.7 3.4 1.5-6.5-5-4.4 6.6-.6Z" fill="#FFF3B8" stroke="#8C5608" stroke-width="1.6" stroke-linejoin="round"/><path d="M13 15.5a14 14 0 0 1 8.5-5" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="2.6" stroke-linecap="round"/>'
  ),
  capsule: object(
    '<circle cx="24" cy="24" r="19" fill="#E6F7FF" stroke="#4F2A12" stroke-width="2.8"/><circle cx="24" cy="21" r="7" fill="#3BA7C9" stroke="#1E5A70" stroke-width="2"/><path d="M5.2 25.5h37.6a19 19 0 0 1-37.6 0Z" fill="#D96426" stroke="#4F2A12" stroke-width="2.8" stroke-linejoin="round"/><rect x="4.6" y="22.4" width="38.8" height="5.4" rx="2.7" fill="#FFC928" stroke="#4F2A12" stroke-width="2.4"/><circle cx="24" cy="25.1" r="4.2" fill="#FFFAF0" stroke="#4F2A12" stroke-width="2.2"/><path d="M12.5 14a13 13 0 0 1 7.2-4.6" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>'
  ),
  pin: object(
    '<path d="M24 5.5c3.4 0 5.6 2.8 5.2 6.2-.3 2.4-1.5 3.6-1.4 5.4.1 2.2 4.6 5.2 5.4 12.6.6 5.8-1.4 11.4-4 13.8H18.8c-2.6-2.4-4.6-8-4-13.8.8-7.4 5.3-10.4 5.4-12.6.1-1.8-1.1-3-1.4-5.4-.4-3.4 1.8-6.2 5.2-6.2Z" fill="#FFFAF0" stroke="#4A2E1B" stroke-width="2.6" stroke-linejoin="round"/><path d="M19.4 16.8h9.2M18.2 21h11.6" stroke="#D9453B" stroke-width="3" stroke-linecap="round"/><path d="M18.8 28c-.2 3.6.4 7.2 1.6 10" fill="none" stroke="rgba(168,85,28,0.22)" stroke-width="2.4" stroke-linecap="round"/>'
  ),
  kingPin: object(
    '<path d="M17.5 11.2 16 5.6l4.6 3.2L24 4.2l3.4 4.6L32 5.6l-1.5 5.6Z" fill="#E0483E" stroke="#6B1B15" stroke-width="2.2" stroke-linejoin="round"/><path d="M24 11c3.2 0 5.2 2.4 4.8 5.4-.3 2.1-1.3 3.2-1.2 4.8.1 2 4.4 4.8 5.2 11.4.6 5.2-1.4 9.8-3.8 11.8H19c-2.4-2-4.4-6.6-3.8-11.8.8-6.6 5.1-9.4 5.2-11.4.1-1.6-.9-2.7-1.2-4.8-.4-3 1.6-5.4 4.8-5.4Z" fill="#FFC928" stroke="#6E4207" stroke-width="2.6" stroke-linejoin="round"/><path d="M18.8 22.8h10.4" stroke="#E0483E" stroke-width="3.2" stroke-linecap="round"/><path d="M19.2 29.5c-.2 3.2.4 6.2 1.4 8.6" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.4" stroke-linecap="round"/>'
  ),
  crown: object(
    '<path d="M7.4 36.6 4.4 13.4 15 22 24 8 33 22 43.6 13.4 40.6 36.6C30 40 18 40 7.4 36.6Z" fill="#FFC928" stroke="#7F5200" stroke-width="2.8" stroke-linejoin="round"/><circle cx="24" cy="29" r="3.4" fill="#E0483E"/><circle cx="14.2" cy="29.4" r="2.4" fill="#3BA7C9"/><circle cx="33.8" cy="29.4" r="2.4" fill="#3BA7C9"/>'
  ),
  trophy: object(
    '<path d="M13 10.6H6.6C6 18.6 9.4 23.4 15 24M35 10.6H41.4C42 18.6 38.6 23.4 33 24" fill="none" stroke="#7F5200" stroke-width="3.2" stroke-linecap="round"/><path d="M12.4 6.4H35.6V18.6C35.6 26 30.8 30.6 24 30.6C17.2 30.6 12.4 26 12.4 18.6Z" fill="#FFC928" stroke="#7F5200" stroke-width="2.6" stroke-linejoin="round"/><rect x="21" y="30.4" width="6" height="6.2" fill="#E39F12" stroke="#7F5200" stroke-width="2.4"/><rect x="13.6" y="36.6" width="20.8" height="6" rx="2" fill="#A8551C" stroke="#4F260B" stroke-width="2.6"/><path d="M17.4 11.4V18.4C17.4 21 18.4 23 20 24.2" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="2.8" stroke-linecap="round"/>'
  ),
  flag: object(
    '<path d="M11 43V8" stroke="#4A2B12" stroke-width="6.4" stroke-linecap="round"/><path d="M11 43V8" stroke="#D8A86C" stroke-width="3.2" stroke-linecap="round"/><circle cx="11" cy="7.2" r="3.4" fill="#FFC928" stroke="#5A3414" stroke-width="2"/><path d="M13 10.4c6-2.8 11.5 2.4 18 0 3.2-1.2 6-1.4 8.5-.4v17.6c-2.5-1-5.3-.8-8.5.4-6.5 2.4-12-2.8-18 0Z" fill="#FFFAF0" stroke="#7A5634" stroke-width="2.6" stroke-linejoin="round"/><path d="M13.5 10.8h6.2v5.8h-6.2Zm12.4 1h6.2v5.8h-6.2ZM19.7 16.6h6.2v5.8h-6.2Zm12.4 0h6.2v5.8h-6.2ZM13.5 22.4h6.2v5h-6.2Zm12.4 0h6.2v5.2h-6.2Z" fill="#3B2A1A"/>'
  ),
  hammer: object(
    '<rect x="20.6" y="21" width="6.8" height="22" rx="3.2" fill="#D8A86C" stroke="#5A3414" stroke-width="2.6"/><rect x="7.5" y="7.5" width="33" height="16.5" rx="7" fill="#E0483E" stroke="#5A1C16" stroke-width="2.6"/><rect x="11" y="9" width="4.4" height="13.5" rx="2" fill="#FFFAF0"/><rect x="32.6" y="9" width="4.4" height="13.5" rx="2" fill="#FFFAF0"/><path d="M8 31l2 4 4 1.5-4 1.5-2 4-2-4-4-1.5 4-1.5Z" fill="#FFC928" stroke="#7F5200" stroke-width="1.6" stroke-linejoin="round"/><path d="M40 28l1.6 3.2 3.2 1.2-3.2 1.2-1.6 3.2-1.6-3.2-3.2-1.2 3.2-1.2Z" fill="#FFC928" stroke="#7F5200" stroke-width="1.6" stroke-linejoin="round"/>'
  ),
  spike: object(
    '<rect x="6" y="34" width="36" height="8" rx="3" fill="#725B47" stroke="#3B2A1A" stroke-width="2.6"/><path d="M13.5 34 24 8.5 34.5 34Z" fill="#E0483E" stroke="#5A1C16" stroke-width="2.6" stroke-linejoin="round"/><path d="M17.2 25h13.6l-2.4-6h-8.8Z" fill="#FFFAF0"/><path d="M9 17 5 13M39 17l4-4M24 4.5V2" stroke="#F4B21B" stroke-width="3" stroke-linecap="round"/>'
  ),
  cloud: object(
    '<path d="M13.5 31.5h22a8.5 8.5 0 0 0 1-16.9A11 11 0 0 0 15.6 13a8.2 8.2 0 0 0-2.1 18.5Z" fill="#CFEAF7" stroke="#3B647A" stroke-width="2.6" stroke-linejoin="round"/><path d="M16 17.5a7.5 7.5 0 0 1 11.5-2.5" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><path d="M11 37.5h15c2.2 0 3.5 1.3 3.5 2.8S28.2 43 26.2 43M27 37.5h9.5c2 0 3-1.1 3-2.5" fill="none" stroke="#3BA7C9" stroke-width="3" stroke-linecap="round"/>'
  ),
};

const WORLD_EMBLEMS: Record<RollWorldId, string> = {
  sky: object(
    '<circle cx="30" cy="18" r="9.5" fill="#FFC928" stroke="#8C5608" stroke-width="2.4"/><path d="M11 35.5h23a7.5 7.5 0 0 0 1-14.9A9.5 9.5 0 0 0 16.5 19a7.5 7.5 0 0 0-5.5 16.5Z" fill="#FFFAF0" stroke="#4A738C" stroke-width="2.5" stroke-linejoin="round"/>'
  ),
  candy: object(
    '<path d="M24 27v16" stroke="#D8A86C" stroke-width="4.4" stroke-linecap="round"/><circle cx="24" cy="18" r="13" fill="#FF7EB6" stroke="#8A2454" stroke-width="2.6"/><path d="M24 18c0-4.2 3.8-6.4 6.6-4.2 3.2 2.4 2.4 8.2-1.8 10.2-5 2.4-11.2-1-11.8-6.8-.6-6 4.4-10.8 10.6-10.2" fill="none" stroke="#FFFDF4" stroke-width="3" stroke-linecap="round"/>'
  ),
  ocean: object(
    '<path d="M23 9v21" stroke="#6E4420" stroke-width="3" stroke-linecap="round"/><path d="M24 9.5 37 25H24Z" fill="#FFFAF0" stroke="#3B2A1A" stroke-width="2.2" stroke-linejoin="round"/><path d="M22 13 12 25h10Z" fill="#FF7B54" stroke="#6B2412" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 28h30l-4 8.5H13Z" fill="#D89852" stroke="#5A3414" stroke-width="2.4" stroke-linejoin="round"/><path d="M5 39.5c4-3 8-3 12 0s8 3 12 0 8-3 14 0" fill="none" stroke="#2D8EB0" stroke-width="3.2" stroke-linecap="round"/>'
  ),
  galaxy: object(
    '<circle cx="24" cy="24" r="12.5" fill="#9A7CE8" stroke="#3B266E" stroke-width="2.6"/><path d="M13 20c5 2.5 15 2.2 22-1" fill="none" stroke="#D8C9FF" stroke-width="2.6" stroke-linecap="round"/><path d="M12.5 18C6 22.5 2.4 27.6 4.2 30.2c2.4 3.6 15.2.4 25.8-6.4C40.2 17.2 45.2 10.6 43 7.8c-1.6-2-6.4-1-12 2.2" fill="none" stroke="#3B266E" stroke-width="5" stroke-linecap="round"/><path d="M12.5 18C6 22.5 2.4 27.6 4.2 30.2c2.4 3.6 15.2.4 25.8-6.4C40.2 17.2 45.2 10.6 43 7.8c-1.6-2-6.4-1-12 2.2" fill="none" stroke="#FFD23F" stroke-width="2.4" stroke-linecap="round"/>'
  ),
  frost: object(
    '<path d="M5 39 18.5 13 28 29l5.5-9.5L43 39Z" fill="#7CC9E8" stroke="#1E5270" stroke-width="2.6" stroke-linejoin="round"/><path d="M18.5 13 13.5 22.5l3.5-1.6 2.5 2.4 3-2.2 2 1.4Z" fill="#FFFAF0"/><path d="M33.5 19.5 30 25.5l2.6-1 2 1.6 2.4-1.4Z" fill="#FFFAF0"/>'
  ),
  lava: object(
    '<path d="M7 40 17.5 17h13L41 40Z" fill="#704B44" stroke="#381E1A" stroke-width="2.6" stroke-linejoin="round"/><path d="M17 17c1.8-5.5 5-8 7-8s5.2 2.5 7 8c-2 2.5-3.4.5-5 3.6-1.4 2.6-3.4 2.6-4.4-.2-1-2.5-2.6-1.4-4.6-3.4Z" fill="#FF7B29" stroke="#6E2408" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="9" r="3" fill="#FFD23F" stroke="#7F4608" stroke-width="1.8"/>'
  ),
};

export function worldEmblemSvg(world: RollWorldId): string {
  return WORLD_EMBLEMS[world];
}

/** Wooden marble-run stage pocket: turned maple ring + recessed circular groove. */
export function marbleSlotSvg(locked: boolean): string {
  if (locked) {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle class="br-slot-rim" cx="60" cy="60" r="52"/>
      <circle class="br-slot-bowl" cx="60" cy="60" r="41"/>
      <circle class="br-slot-peg" cx="60" cy="12" r="3.4"/>
      <circle class="br-slot-peg" cx="108" cy="60" r="3.4"/>
      <circle class="br-slot-peg" cx="60" cy="108" r="3.4"/>
      <circle class="br-slot-peg" cx="12" cy="60" r="3.4"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle class="br-slot-rim" cx="60" cy="60" r="53"/>
    <circle class="br-slot-bowl" cx="60" cy="60" r="42"/>
    <path class="br-slot-sheen" d="M30 34a40 40 0 0 1 56-4" fill="none" stroke-width="4" stroke-linecap="round"/>
    <circle class="br-slot-peg" cx="60" cy="12" r="3.6"/>
    <circle class="br-slot-peg" cx="108" cy="60" r="3.6"/>
    <circle class="br-slot-peg" cx="60" cy="108" r="3.6"/>
    <circle class="br-slot-peg" cx="12" cy="60" r="3.6"/>
  </svg>`;
}

/** Non-reader swipe gesture: dotted wooden rail arrows + friendly pointing hand SVG. */
export const SWIPE_HINT_SVG = `<svg viewBox="0 0 210 76" aria-hidden="true">
  <path d="M34 30h142" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 13" opacity="0.55"/>
  <path d="M40 18 22 30l18 12M170 18l18 12-18 12" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <g class="br-swipe-hand">
    <path d="M98 16a5.5 5.5 0 0 1 11 0v18.5a4.8 4.8 0 0 1 8.4 2.4 4.8 4.8 0 0 1 7.6 3.8 4.8 4.8 0 0 1 6 4.7v9.6c0 9-6.6 15.5-15.5 15.5h-9c-7.5 0-12.8-4.5-16.4-11l-7.2-12.5a5 5 0 0 1 8.4-5.4l6.7 8.4V16Z" fill="#FFFAF0" stroke="#3B2A1A" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M109 35v10M117.4 38.5v8.5M125 42v6.5" fill="none" stroke="#3B2A1A" stroke-width="2.4" stroke-linecap="round"/>
  </g>
</svg>`;

const marbleThumbCache = new Map<string, string>();

/** Renders a crisp shaded circular marble data-URL from the game's real skin texture. */
export function getMarbleThumbUrl(skinId: string): string | null {
  const resolved = getBallSkinById(skinId).id;
  const cached = marbleThumbCache.get(resolved);
  if (cached) return cached;

  if (typeof document === 'undefined') return null;
  try {
    const tex = document.createElement('canvas');
    tex.width = 192;
    tex.height = 96;
    paintBallSkinCanvas(tex, resolved);

    const out = document.createElement('canvas');
    const size = 96;
    out.width = size;
    out.height = size;
    const ctx = out.getContext('2d');
    if (!ctx) return null;

    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.43;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    // Center the skin texture nicely so faces/stripes read clearly at rest.
    ctx.drawImage(tex, cx - r * 2, cy - r, r * 4, r * 2);

    const shade = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.34, r * 0.1, cx, cy, r * 1.05);
    shade.addColorStop(0, 'rgba(255,255,255,0.44)');
    shade.addColorStop(0.54, 'rgba(255,255,255,0)');
    shade.addColorStop(1, 'rgba(35,20,10,0.34)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.restore();

    // Glossy highlight arc
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.32, cy - r * 0.36, r * 0.24, r * 0.13, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // Toybox dark outline
    ctx.strokeStyle = '#3B2A1A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const url = out.toDataURL('image/png');
    marbleThumbCache.set(resolved, url);
    return url;
  } catch {
    return null;
  }
}

/** Crisp marble picture with explicit dimensions for swatches and the active map slot. */
export function marblePictureHtml(skinId: string, size = 64): string {
  const url = getMarbleThumbUrl(skinId);
  if (url) {
    return `<img class="br-marble-img" src="${url}" width="${size}" height="${size}" alt="" decoding="async"/>`;
  }
  const skin = getBallSkinById(skinId);
  return `<span class="br-marble-fallback" style="background:${skin.previewBg};border-color:${skin.borderColor};width:${size}px;height:${size}px;"></span>`;
}

let cachedCardArt = '';

/** Hub card illustration: grooved wooden marble-run ramp, wooden pegs, striped marble, coins & pins. */
export function renderBouncyRollCardArtSvg(): string {
  if (cachedCardArt) return cachedCardArt;

  const peg = (cx: number, cy: number, r: number) =>
    `<g><circle cx="${cx}" cy="${cy + 2.5}" r="${r}" fill="#6E4420"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#F3D19C" stroke="#5A3314" stroke-width="2.4"/><circle cx="${cx - r * 0.24}" cy="${cy - r * 0.26}" r="${(r * 0.32).toFixed(1)}" fill="#FFF8E6"/></g>`;

  const coin = (cx: number, cy: number, r: number) =>
    `<g><ellipse cx="${cx}" cy="${cy + r * 0.85}" rx="${(r * 0.85).toFixed(1)}" ry="${(r * 0.3).toFixed(1)}" fill="rgba(90,51,20,0.28)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFC928" stroke="#784908" stroke-width="2.6"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.65).toFixed(1)}" fill="#F4B21B" stroke="#9C6009" stroke-width="1.4"/><path d="M${cx - r * 0.38} ${cy - r * 0.32}a${(r * 0.55).toFixed(1)} ${(r * 0.55).toFixed(1)} 0 0 1 ${(r * 0.45).toFixed(1)} ${(-r * 0.2).toFixed(1)}" fill="none" stroke="#FFF6CC" stroke-width="2" stroke-linecap="round"/></g>`;

  const pin = (cx: number, cy: number, sc: number, king = false) =>
    `<g transform="translate(${cx} ${cy}) scale(${sc})">
      <ellipse cx="0" cy="18" rx="8" ry="2.8" fill="rgba(90,51,20,0.25)"/>
      ${
        king
          ? '<path d="M-5.5 -17L-7 -23l3.6 2.6L0 -24.8l3.4 4.4L7 -23l-1.5 6Z" fill="#E0483E" stroke="#5A1C16" stroke-width="2" stroke-linejoin="round"/>'
          : ''
      }
      <path d="M0-17c3 0 4.6 2.4 4.2 5.4-.3 2-1.2 3-1.1 4.5.1 2 4 4.6 4.6 10.6.5 4.8-1.2 9.4-3.4 11.4h-8.6c-2.2-2-3.9-6.6-3.4-11.4.6-6 4.5-8.6 4.6-10.6.1-1.5-.8-2.5-1.1-4.5C-4.6-14.6-3-17 0-17Z" fill="${king ? '#FFC928' : '#FFFAF0'}" stroke="${king ? '#6E4207' : '#4A2E1B'}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M-4.6-6h9.2" stroke="#E0483E" stroke-width="2.8" stroke-linecap="round"/>
    </g>`;

  cachedCardArt = `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <clipPath id="brCard-clip"><rect width="360" height="220" rx="28"/></clipPath>
      <clipPath id="brCard-ball"><circle cx="180" cy="148" r="41"/></clipPath>
      <linearGradient id="brCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6FC8EE"/>
        <stop offset="62%" stop-color="#D4F1FA"/>
        <stop offset="100%" stop-color="#FFF2D6"/>
      </linearGradient>
      <linearGradient id="brCard-wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#F1CB92"/>
        <stop offset="100%" stop-color="#D89A52"/>
      </linearGradient>
      <linearGradient id="brCard-groove" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C88A44"/>
        <stop offset="100%" stop-color="#A66A28"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#brCard-clip)">
      <rect width="360" height="220" fill="url(#brCard-sky)"/>

      <!-- Warm toybox hills & clouds -->
      <path d="M-10 154Q70 112 162 146T370 138V224H-10Z" fill="#9ED6B8" stroke="#4D8A6B" stroke-width="3"/>
      <g fill="#FFFAF0" stroke="#5D94B0" stroke-width="2.6" stroke-linejoin="round">
        <path d="M24 58h58a13 13 0 0 0 2-25.8 16 16 0 0 0-30.6-3.2A12.5 12.5 0 0 0 24 58Z"/>
        <path d="M268 54h60a12 12 0 0 0 2-23.8 15 15 0 0 0-28.4-2.8A11.5 11.5 0 0 0 268 54Z"/>
      </g>

      <!-- Wooden marble-run chute: deck + carved center groove -->
      <polygon points="134,74 226,74 334,226 26,226" fill="url(#brCard-wood)" stroke="#5A3314" stroke-width="3.6" stroke-linejoin="round"/>
      <!-- Wood plank joints -->
      <path d="M114 102H246M86 142H274M54 186H306" stroke="#A66D32" stroke-width="2.2" opacity="0.55"/>
      <!-- Recessed wooden marble groove -->
      <polygon points="160,74 200,74 252,226 108,226" fill="url(#brCard-groove)" stroke="#724418" stroke-width="2.4"/>
      <!-- Subtle painted boost chevrons carved in the groove -->
      <path d="M150 198 180 179 210 198" fill="none" stroke="#3BA7C9" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M158 175 180 161 202 175" fill="none" stroke="#FFC928" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Raised wooden side rails -->
      <polygon points="122,74 138,74 44,226 16,226" fill="#C97C3A" stroke="#5A3314" stroke-width="3.4" stroke-linejoin="round"/>
      <polygon points="222,74 238,74 344,226 316,226" fill="#C97C3A" stroke="#5A3314" stroke-width="3.4" stroke-linejoin="round"/>
      <!-- Rail highlight strips -->
      <path d="M128 76 30 222M232 76 330 222" stroke="#F6D5A1" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>

      <!-- Wooden peg bumpers along both rails -->
      ${peg(118, 92, 6)}
      ${peg(242, 92, 6)}
      ${peg(91, 134, 8)}
      ${peg(269, 134, 8)}
      ${peg(58, 186, 10)}
      ${peg(302, 186, 10)}

      <!-- Bowling pins waiting at the top of the ramp -->
      ${pin(160, 68, 0.72)}
      ${pin(200, 68, 0.72)}
      ${pin(180, 62, 0.88, true)}

      <!-- Chunky gold coins leading into the pins -->
      ${coin(155, 104, 9.5)}
      ${coin(180, 93, 10.5)}
      ${coin(205, 104, 9.5)}

      <!-- Hero glossy rainbow-swirl marble rolling in the wooden groove -->
      <ellipse cx="180" cy="188" rx="44" ry="12" fill="rgba(74, 42, 16, 0.34)"/>
      <g clip-path="url(#brCard-ball)">
        <circle cx="180" cy="148" r="42" fill="#4D96FF"/>
        <path d="M132 126Q180 100 228 124L232 142Q180 118 128 144Z" fill="#FF5D5D"/>
        <path d="M128 144Q180 118 232 142L232 158Q180 135 128 160Z" fill="#FFD23F"/>
        <path d="M128 160Q180 135 232 158L230 176Q180 154 130 178Z" fill="#52C472"/>
        <path d="M130 178Q180 154 230 176L228 196H132Z" fill="#8C62E8"/>
        <!-- Lower spherical shadow crescent -->
        <path d="M140 162a42 42 0 0 0 80-8 44 44 0 0 1-80 8Z" fill="rgba(42, 22, 10, 0.28)"/>
        <!-- Crisp white glossy highlight -->
        <ellipse cx="163" cy="127" rx="13" ry="7.2" transform="rotate(-26 163 127)" fill="#FFFFFF" opacity="0.82"/>
        <circle cx="150" cy="140" r="3.6" fill="#FFFFFF" opacity="0.72"/>
      </g>
      <circle cx="180" cy="148" r="41" fill="none" stroke="#4A2511" stroke-width="3.8"/>

      <!-- Crisp wooden motion swoosh beside the marble -->
      <path d="M114 152c-10 3-16 8-20 14M246 152c10 3 16 8 20 14" fill="none" stroke="#FFFAF0" stroke-width="4" stroke-linecap="round" opacity="0.88"/>
    </g>
  </svg>`;
  return cachedCardArt;
}
