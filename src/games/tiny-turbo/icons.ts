import { getTurboCarById, getTurboPaintById, getTurboTrailById } from './garage';
import type { TurboCarShape, TurboPaintDef, TurboWorldId } from './types';

const control = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
const object = (inner: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

/** Bold filled silhouettes in currentColor so controls follow both light and dark surfaces. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  map: control(
    '<path d="M3 8.4 11 4.8l10 3.4 8-3.4v18.8l-8 3.6-10-3.4-8 3.4Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.6 20.6C9.6 14.6 13.8 20.8 16.4 15.8S20.8 12.6 24.4 11.4" fill="none" stroke="var(--tt-surface)" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="1.8 4.4"/><circle cx="24.2" cy="11.2" r="2.6" fill="var(--tt-surface)"/>'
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
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--tt-keyhole, var(--tt-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  steerLeft: control(
    '<path d="M18.6 6.2 7.2 14.3a2.1 2.1 0 0 0 0 3.4l11.4 8.1c1.4 1 3.4 0 3.4-1.7v-4.1h5.6a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H22V7.9c0-1.7-2-2.7-3.4-1.7Z" fill="currentColor"/>'
  ),
  steerRight: control(
    '<path d="M13.4 6.2 24.8 14.3a2.1 2.1 0 0 1 0 3.4l-11.4 8.1c-1.4 1-3.4 0-3.4-1.7v-4.1H4.4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2H10V7.9c0-1.7 2-2.7 3.4-1.7Z" fill="currentColor"/>'
  ),
};

const STAR_D =
  'M24 4.6C25.6 4.6 29.4 15 30.6 16C31.8 17 43.4 16.8 44 18.6C44.6 20.2 35.4 26.8 35 28.4C34.6 30 38.8 40.8 37.4 41.8C36 42.8 26 36.2 24 36.2C22 36.2 12 42.8 10.6 41.8C9.2 40.8 13.4 30 13 28.4C12.6 26.8 3.4 20.2 4 18.6C4.6 16.8 16.2 17 17.4 16C18.6 15 22.4 4.6 24 4.6Z';

const medalSvg = (rim: string, fill: string, stroke: string, ribbon: string, num: string) =>
  object(`
    <path d="M15 4h7l4 13h-7Z" fill="${ribbon}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M33 4h-7l-4 13h7Z" fill="${ribbon}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="24" cy="29" r="14.5" fill="${fill}" stroke="${stroke}" stroke-width="2.6"/>
    <circle cx="24" cy="29" r="10.2" fill="${rim}" stroke="${stroke}" stroke-width="1.6"/>
    <text x="24" y="34" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-size="15" font-weight="700" fill="${stroke}">${num}</text>
  `);

/** Painted race-paddock objects with bold darker outlines (2 to 2.5u) and zero emoji. */
export const OBJECT_ICONS = {
  star: object(
    `<path d="${STAR_D}" fill="#FFC72C" stroke="#7A4C00" stroke-width="2.5" stroke-linejoin="round"/><path d="M21 15.2l-3.6 3.2" stroke="#FFF6C8" stroke-width="2.6" stroke-linecap="round"/>`
  ),
  starHollow: object(
    `<path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`
  ),
  coin: object(`
    <circle cx="24" cy="24" r="19" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="13.5" fill="#F2A918" stroke="#7A4B00" stroke-width="1.8"/>
    <path d="M24 14.5l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L24 28.4l-5.6 3.1 1.3-6.2-4.7-4.3 6.3-.7Z" fill="#FFF2A8" stroke="#7A4B00" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M13.5 14.5a14 14 0 0 1 7.2-4.6" fill="none" stroke="#FFF8D4" stroke-width="2.4" stroke-linecap="round"/>
  `),
  checkeredFlag: object(`
    <path d="M10 7v35" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="10" cy="6.5" r="3" fill="#FFC72C" stroke="currentColor" stroke-width="2"/>
    <path d="M11.5 9.5C19 6 27 13 38 9.5v19.5c-11 3.5-19-3.5-26.5 0Z" fill="#FFFFFF" stroke="#22262B" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12.5 10.5h6.5v6.5h-6.5Z M25.5 11.4h6.2v6.5h-6.2Z M19 17h6.5v6.2H19Z M31.7 17.5h5.3v6.2h-5.3Z M12.5 23.2h6.5v5.3h-6.5Z M25.5 23.8h6.2v5.4h-6.2Z" fill="#22262B"/>
  `),
  garageCar: object(`
    <path d="M5 31c0-6 4.5-10 11.5-10.8L29 19c6.5 0 11.5 3.6 13.4 8.6l.8 4.4c.3 1.8-1 3.2-2.8 3.2H7.8C6 35.2 5 33.4 5 31Z" fill="#D93832" stroke="#6E1512" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M6.5 16.5h8v4h-8Z" fill="#FFC72C" stroke="#6E1512" stroke-width="2" stroke-linejoin="round"/>
    <path d="M10.5 20.5v3.5" stroke="#6E1512" stroke-width="2.4"/>
    <path d="M18 20.5c2-5 6.8-7.5 12.2-6.5 3 .6 5.2 2.6 6.2 6" fill="#FFFFFF" stroke="#6E1512" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="13" y="25.5" width="24" height="4.2" rx="2.1" fill="#FFC72C"/>
    <circle cx="15" cy="35" r="6.6" fill="#2A2F36" stroke="#16191D" stroke-width="2.2"/>
    <circle cx="15" cy="35" r="2.8" fill="#F1F1EC"/>
    <circle cx="34.5" cy="35" r="6.6" fill="#2A2F36" stroke="#16191D" stroke-width="2.2"/>
    <circle cx="34.5" cy="35" r="2.8" fill="#F1F1EC"/>
  `),
  helmet: object(`
    <path d="M8 29c0-10.5 7-19 17.5-19C35.2 10 41 16.6 41 26.2V32c0 3.2-2.4 5.5-6 5.5H14.5C10.4 37.5 8 34 8 29Z" fill="#D93832" stroke="#6E1512" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M17 11.2c3-.8 6.4-.8 9.2 0l-1.5 14h-6.2Z" fill="#FFFFFF"/>
    <path d="M24 20h15.6c.8 0 1.4.6 1.4 1.4v7.2c0 .8-.6 1.4-1.4 1.4H24c-2.6 0-4.6-2-4.6-4.8v-.4c0-2.8 2-4.8 4.6-4.8Z" fill="#2B3642" stroke="#16191D" stroke-width="2.2"/>
    <path d="M25.5 23.2h10.5" stroke="#9BE0FF" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="15.5" cy="28" r="3" fill="#FFC72C" stroke="#6E1512" stroke-width="1.8"/>
  `),
  paint: object(`
    <path d="M12 20h24l-2.2 18.2a3.5 3.5 0 0 1-3.5 3.1H17.7a3.5 3.5 0 0 1-3.5-3.1Z" fill="#FFFFFF" stroke="#22262B" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12.5 20h23v5.5c-3 0-4.2 5.2-7.5 5.2s-3.8-4.2-7-4.2-4 3-8.5 1.8Z" fill="#D93832" stroke="#6E1512" stroke-width="2" stroke-linejoin="round"/>
    <rect x="9.5" y="15" width="29" height="5.5" rx="2.7" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.2"/>
    <path d="M16 15c0-5 3.6-8.5 8-8.5s8 3.5 8 8.5" fill="none" stroke="#565D66" stroke-width="2.6" stroke-linecap="round"/>
  `),
  trail: object(`
    <path d="M6 17c7-5 15-5 22 0s10 4 14 1" fill="none" stroke="#D93832" stroke-width="5" stroke-linecap="round"/>
    <path d="M6 25c7-5 15-5 22 0s10 4 14 1" fill="none" stroke="#FFC72C" stroke-width="5" stroke-linecap="round"/>
    <path d="M6 33c7-5 15-5 22 0s10 4 14 1" fill="none" stroke="#2B8BC6" stroke-width="5" stroke-linecap="round"/>
  `),
  trophy: object(`
    <path d="M14 11H8c0 9 3.6 13.5 9.2 14.5M34 11h6c0 9-3.6 13.5-9.2 14.5" fill="none" stroke="#7A4B00" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M14 9h20v11c0 6.5-4.4 11-10 11s-10-4.5-10-11Z" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M21 31h6v6h-6Z" fill="#F2A918" stroke="#7A4B00" stroke-width="2.2"/>
    <rect x="14" y="37" width="20" height="5.5" rx="2.5" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.4"/>
    <path d="M18.5 14v6" stroke="#FFF6C8" stroke-width="2.6" stroke-linecap="round"/>
  `),
  crown: object(`
    <path d="M7 35 4.5 15l10.5 7.5L24 9.5l9 13L43.5 15 41 35Z" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="7" y="34" width="34" height="6" rx="2.5" fill="#F2A918" stroke="#7A4B00" stroke-width="2.4"/>
    <circle cx="24" cy="25.5" r="3.4" fill="#D93832" stroke="#6E1512" stroke-width="1.6"/>
  `),
  medal1: medalSvg('#FFE066', '#FFC72C', '#7A4B00', '#C62F2F', '1'),
  medal2: medalSvg('#EEF3F8', '#CBD5E1', '#334155', '#2B8BC6', '2'),
  medal3: medalSvg('#F8CBA2', '#E59858', '#6B340A', '#2F7D32', '3'),
  bolt: object(`
    <path d="M27.5 4.5 11 26h11.2l-3 17.5L37 21.5H25.8Z" fill="#FFC72C" stroke="#7A3600" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M25.5 11 17 22.5h5" fill="none" stroke="#FFF7CC" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  shield: object(`
    <path d="M24 5.5 39 11v12.5c0 9.6-6.4 16.4-15 19.5-8.6-3.1-15-9.9-15-19.5V11Z" fill="#3FA9FF" stroke="#144A7A" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 10.5 34.5 14.5v8.5c0 6.8-4.5 11.7-10.5 14.2-6-2.5-10.5-7.4-10.5-14.2v-8.5Z" fill="#FFC72C" stroke="#144A7A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M18 19l4.2 4.2 8.2-8.2" fill="none" stroke="#144A7A" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  cloud: object(`
    <path d="M13 33a11 11 0 0 1 22 0" fill="none" stroke="#D93832" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M16.5 33a7.5 7.5 0 0 1 15 0" fill="none" stroke="#FFC72C" stroke-width="4" stroke-linecap="round"/>
    <path d="M12.5 35h23a7.5 7.5 0 0 0 1-14.9A10.5 10.5 0 0 0 16.6 18a8 8 0 0 0-4.1 17Z" fill="#FFFFFF" stroke="#2B5B84" stroke-width="2.4" stroke-linejoin="round"/>
  `),
  // Difficulty emblems: Turtle (Toddler), Checkered Flag (Arcade), Racing Flame (Pro)
  diffToddler: object(`
    <ellipse cx="14" cy="35" rx="4.2" ry="3.2" fill="#4BAE4F" stroke="#1D5B22" stroke-width="2.2"/>
    <ellipse cx="30" cy="35" rx="4.2" ry="3.2" fill="#4BAE4F" stroke="#1D5B22" stroke-width="2.2"/>
    <path d="M32 25c2.2-5 7.2-6.6 10.2-3.5 2.4 2.5 1.8 7-1.6 8.8-2.2 1.2-5.5 1-8.6-.5Z" fill="#63C767" stroke="#1D5B22" stroke-width="2.3" stroke-linejoin="round"/>
    <circle cx="38.5" cy="23.5" r="1.8" fill="#1D3320"/>
    <path d="M7.5 31.5C8 20.5 14.2 14 22.8 14S36.8 20.5 37 31.5Z" fill="#3B9B42" stroke="#1D5B22" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M19 14.5h6v17h-6Z" fill="#FFC72C" stroke="#1D5B22" stroke-width="1.6"/>
    <path d="M7 31.5h30.5" stroke="#1D5B22" stroke-width="2.6" stroke-linecap="round"/>
  `),
  diffArcade: object(`
    <path d="M10 7v35" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="10" cy="6.5" r="3" fill="#FFC72C" stroke="currentColor" stroke-width="2"/>
    <path d="M11.5 9.5C19 6 27 13 38 9.5v19.5c-11 3.5-19-3.5-26.5 0Z" fill="#FFFFFF" stroke="#22262B" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12.5 10.5h6.5v6.5h-6.5Z M25.5 11.4h6.2v6.5h-6.2Z M19 17h6.5v6.2H19Z M31.7 17.5h5.3v6.2h-5.3Z M12.5 23.2h6.5v5.3h-6.5Z M25.5 23.8h6.2v5.4h-6.2Z" fill="#22262B"/>
  `),
  diffPro: object(`
    <path d="M25.5 5.5c5.8 6.4 13 12.2 13 21.8 0 8.2-6.4 14.7-14.5 14.7S9.5 35.5 9.5 27.3c0-5.4 2.7-10.3 6.6-13.6-.5 4.2 1.2 6.8 3.6 7.8C19.2 14.5 21.5 9.6 25.5 5.5Z" fill="#D93832" stroke="#6E1512" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M24.2 18.2c3.5 3.6 6.8 7 6.8 11.8 0 4.3-3.1 7.6-7 7.6s-7-3.3-7-7.6c0-3 1.4-5.4 3.4-7.4 0 2.2 1.1 3.5 2.4 4.1-.2-3 .4-6 1.4-8.5Z" fill="#FFC72C" stroke="#8A4800" stroke-width="1.8" stroke-linejoin="round"/>
  `),
  handSwipe: object(`
    <path d="M19 25V11a3.2 3.2 0 1 1 6.4 0v9.5c1.2-.8 3-.5 4 .6 1.2-.6 2.9-.2 3.8.9 1.3-.3 2.8.5 3.2 1.9.8 3.1.8 7.5-.4 10.6-1.4 3.6-4.8 6-9.5 6h-4c-4.4 0-7.7-2.4-9.8-6.4l-3.4-6.4a3 3 0 1 1 5.2-2.9l2.5 4.2" fill="#FFF2D6" stroke="#22262B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `),
  pedalHold: object(`
    <rect x="11" y="14" width="26" height="28" rx="6" fill="#2A2F36" stroke="#16191D" stroke-width="2.5"/>
    <rect x="15" y="19" width="18" height="4" rx="2" fill="#C62F2F"/>
    <rect x="15" y="26" width="18" height="4" rx="2" fill="#FFC72C"/>
    <rect x="15" y="33" width="18" height="4" rx="2" fill="#F1F1EC"/>
    <path d="M24 3v8m-4.5-4L24 11.5 28.5 7" fill="none" stroke="#FFC72C" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  `),
};

const WORLD_EMBLEMS: Record<TurboWorldId, string> = {
  sunny: object(`
    <g stroke="#8A4F00" stroke-width="2.4" stroke-linecap="round">
      <line x1="24" y1="5" x2="24" y2="10"/><line x1="24" y1="38" x2="24" y2="43"/>
      <line x1="5" y1="24" x2="10" y2="24"/><line x1="38" y1="24" x2="43" y2="24"/>
      <line x1="10.5" y1="10.5" x2="14" y2="14"/><line x1="34" y1="34" x2="37.5" y2="37.5"/>
      <line x1="37.5" y1="10.5" x2="34" y2="14"/><line x1="14" y1="34" x2="10.5" y2="37.5"/>
    </g>
    <circle cx="24" cy="24" r="11.5" fill="#FFC72C" stroke="#8A4F00" stroke-width="2.5"/>
    <circle cx="20" cy="20" r="2.6" fill="#FFF7CC"/>
  `),
  beach: object(`
    <path d="M6 34c5-4 10-4 15 0s10 4 15 0 4-2 6-1v7H6Z" fill="#2BA7C9" stroke="#114C63" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M25 34c-1-7 1-14 4-19" fill="none" stroke="#8C5324" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M29 15c-6-4-13-2-16 3 6-1 11 0 15 2Z" fill="#3FA853" stroke="#1A5726" stroke-width="2" stroke-linejoin="round"/>
    <path d="M29 15c5-5 12-3 15 2-5-1-10 0-14 2Z" fill="#52C462" stroke="#1A5726" stroke-width="2" stroke-linejoin="round"/>
    <path d="M29 15c-2-7 3-10 9-9-3 3-5 6-6 9Z" fill="#52C462" stroke="#1A5726" stroke-width="2" stroke-linejoin="round"/>
  `),
  candy: object(`
    <line x1="24" y1="29" x2="24" y2="43" stroke="#565D66" stroke-width="4" stroke-linecap="round"/>
    <circle cx="24" cy="19" r="13.5" fill="#FF6BA8" stroke="#7D1844" stroke-width="2.5"/>
    <path d="M24 19c0-3 3-4.5 5-2.5 2.5 2.5 1.2 7.5-3 8.5-5 1.2-9.2-3-8.8-8.2.4-5.5 5.4-9 10.6-8.3" fill="none" stroke="#FFFFFF" stroke-width="3.4" stroke-linecap="round"/>
  `),
  neon: object(`
    <circle cx="24" cy="24" r="11.5" fill="#7D5BFF" stroke="#241559" stroke-width="2.5"/>
    <ellipse cx="24" cy="24" rx="20" ry="6.2" transform="rotate(-22 24 24)" fill="none" stroke="#5CF2FF" stroke-width="3.6"/>
    <circle cx="19.5" cy="19.5" r="2.6" fill="#C7BAFF"/>
    <circle cx="38" cy="10" r="2.4" fill="#FFC72C"/>
  `),
};

export function worldEmblemSvg(worldId: TurboWorldId): string {
  return WORLD_EMBLEMS[worldId];
}

/* ---------------------------------- Car, Paint & Trail Illustrations ---------------------------------- */

function toyWheel(cx: number, cy: number, r: number): string {
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#262B33" stroke="#12151A" stroke-width="2.4"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.48).toFixed(1)}" fill="#F4F5F2" stroke="#12151A" stroke-width="1.4"/>
    <circle cx="${cx}" cy="${cy}" r="${(r * 0.2).toFixed(1)}" fill="#C62F2F"/>
  `;
}

function carShapeMarkup(shape: TurboCarShape, paint: TurboPaintDef, detail: string): string {
  const { body, accent, trim } = paint;
  switch (shape) {
    case 'fire_truck':
      return `
        <rect x="12" y="29" width="68" height="24" rx="7" fill="${body}" stroke="${trim}" stroke-width="2.6"/>
        <rect x="55" y="17" width="25" height="19" rx="6" fill="${body}" stroke="${trim}" stroke-width="2.6"/>
        <rect x="60" y="21" width="15" height="9.5" rx="2.5" fill="#C9EEFF" stroke="${trim}" stroke-width="1.8"/>
        <rect x="14" y="22" width="38" height="5.5" rx="2.5" fill="${detail}" stroke="#7A4B00" stroke-width="1.8"/>
        <path d="M20 22v5.5M28 22v5.5M36 22v5.5M44 22v5.5" stroke="#7A4B00" stroke-width="1.8"/>
        <rect x="63" y="12.5" width="9" height="4.8" rx="2.2" fill="#3FA9FF" stroke="#174A7A" stroke-width="1.6"/>
        <rect x="16" y="40" width="34" height="4.5" rx="2.2" fill="${accent}"/>
        ${toyWheel(27, 54, 9.2)}${toyWheel(67, 54, 9.2)}
      `;
    case 'monster':
      return `
        <rect x="20" y="38" width="54" height="7" rx="3" fill="${detail}" stroke="#16191D" stroke-width="2"/>
        <rect x="16" y="21" width="62" height="19" rx="7" fill="${body}" stroke="${trim}" stroke-width="2.6"/>
        <path d="M30 21 37 10h22l7 11Z" fill="${body}" stroke="${trim}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M39 19 42 13h14l3 6Z" fill="#C9EEFF" stroke="${trim}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="21" y="29" width="52" height="4.5" rx="2.2" fill="${accent}"/>
        ${toyWheel(27, 51, 13.5)}${toyWheel(68, 51, 13.5)}
      `;
    case 'police':
      return `
        <rect x="10" y="32" width="76" height="20" rx="8" fill="${body}" stroke="${trim}" stroke-width="2.6"/>
        <path d="M26 32 35 18h26l9 14Z" fill="#FFFFFF" stroke="${trim}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M35 30 39 22h17l4 8Z" fill="#C9EEFF" stroke="${trim}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="40" y="12.5" width="8" height="5.5" rx="2" fill="#D93832" stroke="#6E1512" stroke-width="1.6"/>
        <rect x="48" y="12.5" width="8" height="5.5" rx="2" fill="${detail}" stroke="#174A7A" stroke-width="1.6"/>
        <rect x="15" y="40" width="66" height="4.5" rx="2.2" fill="${accent}"/>
        ${toyWheel(27, 53, 9.2)}${toyWheel(69, 53, 9.2)}
      `;
    case 'van':
      return `
        <rect x="13" y="20" width="68" height="34" rx="10" fill="${body}" stroke="${trim}" stroke-width="2.6"/>
        <rect x="20" y="27" width="28" height="13" rx="3.5" fill="#FFFFFF" stroke="${trim}" stroke-width="1.8"/>
        <rect x="56" y="27" width="17" height="12" rx="3.5" fill="#C9EEFF" stroke="${trim}" stroke-width="1.8"/>
        <path d="M28 20 35 7l7 13Z" fill="#F2C47A" stroke="#7A4B00" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="35" cy="9.5" r="5.5" fill="${detail}" stroke="#8C2C5E" stroke-width="1.8"/>
        <path d="M14 45q10-4.5 20 0t20 0 26 0" fill="none" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>
        ${toyWheel(27, 55, 9)}${toyWheel(67, 55, 9)}
      `;
    case 'rocket':
      return `
        <path d="M12 40c0-13 13-16 28-17h31c12 1.8 18 7.5 18 14s-6 12.2-18 13H26c-10 0-14-3.8-14-10Z" fill="${body}" stroke="${trim}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M20 24 10 11l19 11Z" fill="${detail}" stroke="#7A3600" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M20 49 10 59l19-10Z" fill="${detail}" stroke="#7A3600" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="54" cy="31" rx="12" ry="7" fill="#C9EEFF" stroke="${trim}" stroke-width="2"/>
        <path d="M12 34 2 30l4 7-4 7 10-4Z" fill="#FFC72C" stroke="#8A4800" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="30" y="40" width="44" height="4.2" rx="2.1" fill="${accent}"/>
        ${toyWheel(30, 54, 8)}${toyWheel(68, 54, 8)}
      `;
    case 'kart':
    default:
      return `
        <rect x="7" y="24" width="16" height="6.5" rx="3" fill="${accent}" stroke="${trim}" stroke-width="2.2"/>
        <rect x="13" y="30" width="4.5" height="9" fill="${trim}"/>
        <path d="M11 45c0-11 7.5-15 21-16h28c14 0 23 6 26.5 13l1 6.5c.4 2.4-1.4 4.5-4 4.5H17c-4 0-6-3-6-8Z" fill="${body}" stroke="${trim}" stroke-width="2.6" stroke-linejoin="round"/>
        <rect x="20" y="39" width="58" height="5.5" rx="2.7" fill="${accent}"/>
        <circle cx="52" cy="33" r="8.5" fill="#FFFFFF" stroke="${trim}" stroke-width="2"/>
        <text x="52" y="37" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${trim}">1</text>
        ${toyWheel(27, 53, 10.5)}${toyWheel(71, 53, 10.5)}
      `;
  }
}

/** Custom race-paddock car illustration (96x72) keyed by car & paint ID. */
export function renderCarIllustrationSvg(carId: string, paintId = 'sunny-red'): string {
  const car = getTurboCarById(carId);
  const paint = getTurboPaintById(paintId);
  return `<svg viewBox="0 0 96 72" aria-hidden="true">
    <ellipse cx="49" cy="65" rx="36" ry="4" fill="rgba(22, 25, 29, 0.2)"/>
    ${carShapeMarkup(car.shape, paint, car.detailColor)}
  </svg>`;
}

/** Circular paint roundel swatch (48x48) with bold racing stripe. */
export function renderPaintRoundelSvg(paintId: string): string {
  const paint = getTurboPaintById(paintId);
  return object(`
    <circle cx="24" cy="24" r="20" fill="${paint.body}" stroke="${paint.trim}" stroke-width="3"/>
    <path d="M15 6.8h6v34.4h-6Z" fill="${paint.accent}" opacity="0.92"/>
    <path d="M24 6.2h3.5v35.6H24Z" fill="${paint.accent}" opacity="0.92"/>
    <circle cx="24" cy="24" r="20" fill="none" stroke="${paint.trim}" stroke-width="3"/>
    <path d="M12 16a14 14 0 0 1 6.5-6" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.6" stroke-linecap="round"/>
  `);
}

function starPoly(cx: number, cy: number, r: number, fill: string): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#7A4B00" stroke-width="1.3" stroke-linejoin="round"/>`;
}

/** Clean vector tire-trail preview (64x32), zero emoji. */
export function renderTrailIconSvg(trailId: string): string {
  const trail = getTurboTrailById(trailId);
  const c = trail.colors;
  let inner = '';
  switch (trail.kind) {
    case 'ribbon':
      inner = c
        .map(
          (col, i) =>
            `<path d="M5 ${6.5 + i * 3.8}Q32 ${1 + i * 3.8} 59 ${6.5 + i * 3.8}" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>`
        )
        .join('');
      break;
    case 'bubbles':
      inner = [
        [12, 18, 6.5],
        [26, 12, 5],
        [38, 20, 6],
        [52, 13, 4.5],
      ]
        .map(
          ([x, y, r], i) =>
            `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[i % c.length]}" stroke="#1F6D94" stroke-width="1.8"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${(r * 0.25).toFixed(1)}" fill="#FFFFFF"/>`
        )
        .join('');
      break;
    case 'stars':
      inner = [
        [13, 17, 7.5],
        [31, 12, 5.8],
        [49, 19, 6.8],
      ]
        .map(([x, y, r], i) => starPoly(x, y, r, c[i % c.length]))
        .join('');
      break;
    case 'sparks':
    default:
      inner = [
        [8, 17, 22, 8],
        [14, 24, 30, 26],
        [27, 13, 43, 7],
        [35, 19, 55, 20],
        [44, 11, 58, 14],
      ]
        .map(
          ([x1, y1, x2, y2], i) =>
            `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c[i % c.length]}" stroke-width="3.8" stroke-linecap="round"/>`
        )
        .join('');
      break;
  }
  return `<svg viewBox="0 0 64 32" aria-hidden="true">${inner}</svg>`;
}

let cachedCardArt = '';

/** Hub card: chunky red #1 race kart speeding down a red-and-white curbed circuit past a checkered gantry and gold coins. */
export function renderTinyTurboCardArtSvg(): string {
  if (cachedCardArt) return cachedCardArt;

  const checkers = Array.from({ length: 12 }, (_, i) => {
    const x = 96 + i * 14;
    return `
      <rect x="${x}" y="44" width="14" height="11" fill="${i % 2 === 0 ? '#22262B' : '#FFFFFF'}"/>
      <rect x="${x}" y="55" width="14" height="11" fill="${i % 2 === 0 ? '#FFFFFF' : '#22262B'}"/>
    `;
  }).join('');

  cachedCardArt = `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <clipPath id="ttCard-clip"><rect width="360" height="220" rx="28"/></clipPath>
      <linearGradient id="ttCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#69C4F7"/>
        <stop offset="68%" stop-color="#CBEFFF"/>
        <stop offset="100%" stop-color="#F7F5E8"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#ttCard-clip)">
      <rect width="360" height="220" fill="url(#ttCard-sky)"/>

      <!-- Warm clouds -->
      <g fill="#FFFFFF" stroke="#8BBFD9" stroke-width="2">
        <path d="M26 42h44a10 10 0 0 0-2-19.8A13 13 0 0 0 43 19a10 10 0 0 0-17 23Z"/>
        <path d="M286 44h48a9 9 0 0 0-1-17.9 12 12 0 0 0-22-3.1A9.5 9.5 0 0 0 286 44Z"/>
      </g>

      <!-- Rolling trackside hills -->
      <path d="M-10 132Q84 88 186 122T370 112V226H-10Z" fill="#7AC857" stroke="#3B7A27" stroke-width="3.5"/>
      <path d="M-10 154Q104 118 220 144T370 138V226H-10Z" fill="#63B644" stroke="#336E21" stroke-width="3"/>

      <!-- Checkered start/finish gantry arch -->
      <rect x="86" y="42" width="14" height="74" rx="4" fill="#C62F2F" stroke="#6E1512" stroke-width="3"/>
      <rect x="260" y="42" width="14" height="74" rx="4" fill="#C62F2F" stroke="#6E1512" stroke-width="3"/>
      <g>
        <rect x="94" y="42" width="172" height="26" rx="4" fill="#FFFFFF" stroke="#22262B" stroke-width="3.2"/>
        ${checkers}
        <rect x="94" y="42" width="172" height="26" rx="4" fill="none" stroke="#22262B" stroke-width="3.2"/>
      </g>
      <!-- Paddock red flag pennants -->
      <path d="M93 42V24l20 6-20 6Z" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M267 42V24l20 6-20 6Z" fill="#C62F2F" stroke="#6E1512" stroke-width="2.4" stroke-linejoin="round"/>

      <!-- Sweeping curbed asphalt speedway -->
      <path d="M126 106Q152 138 52 224H338Q246 142 234 106Z" fill="#464C59"/>
      <path d="M126 106Q152 138 52 224" fill="none" stroke="#C62F2F" stroke-width="12" stroke-linecap="round"/>
      <path d="M126 106Q152 138 52 224" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-dasharray="15 15"/>
      <path d="M234 106Q246 142 338 224" fill="none" stroke="#C62F2F" stroke-width="12" stroke-linecap="round"/>
      <path d="M234 106Q246 142 338 224" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-dasharray="15 15"/>
      <path d="M180 108Q194 148 202 224" fill="none" stroke="#FFC72C" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 12"/>

      <!-- Gold coins along the racing apex -->
      <g transform="translate(274 128)">
        <circle r="11" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.6"/>
        <circle r="6.8" fill="#F2A918" stroke="#7A4B00" stroke-width="1.4"/>
      </g>
      <g transform="translate(302 152)">
        <circle r="12.5" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.6"/>
        <circle r="7.8" fill="#F2A918" stroke="#7A4B00" stroke-width="1.4"/>
      </g>

      <!-- Crisp speed wind streaks behind kart -->
      <path d="M22 174h66M36 188h58M54 202h46" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity="0.88"/>
      <path d="M32 181h52" stroke="#FFC72C" stroke-width="4" stroke-linecap="round"/>

      <!-- Hero #1 Toy Race Kart + Dino Driver -->
      <g transform="translate(102 86) rotate(-5)">
        <ellipse cx="86" cy="100" rx="74" ry="12" fill="rgba(22, 25, 29, 0.34)"/>
        <!-- Rear wing -->
        <rect x="4" y="28" width="26" height="11" rx="4" fill="#FFC72C" stroke="#7A4B00" stroke-width="3"/>
        <rect x="14" y="39" width="7" height="15" fill="#7A4B00"/>
        <!-- Dino driver in cockpit -->
        <g transform="translate(62 8)">
          <path d="M12 8 17-2 23 7Z" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M23 5 29-3 34 7Z" fill="#FF8C3B" stroke="#7A3600" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="24" cy="24" r="20" fill="#52C472" stroke="#1E6B35" stroke-width="3.4"/>
          <circle cx="31" cy="21" r="6" fill="#FFFFFF" stroke="#1E6B35" stroke-width="2"/>
          <circle cx="33" cy="21" r="2.8" fill="#22262B"/>
          <circle cx="34" cy="19.5" r="1" fill="#FFFFFF"/>
          <path d="M26 32q8 5 13-1" fill="none" stroke="#165228" stroke-width="2.8" stroke-linecap="round"/>
        </g>
        <!-- Red race chassis -->
        <path d="M16 74c0-20 12-26 30-28h56c28 0 46 10 53 22l3 13c1 5-3 9-10 9H28c-8 0-12-5-12-16Z" fill="#C62F2F" stroke="#6E1512" stroke-width="4" stroke-linejoin="round"/>
        <!-- Golden racing stripe -->
        <rect x="28" y="65" width="120" height="9" rx="4.5" fill="#FFC72C"/>
        <!-- Cream #1 Number Roundel -->
        <circle cx="114" cy="56" r="14" fill="#FFFFFF" stroke="#6E1512" stroke-width="3"/>
        <text x="114" y="62" text-anchor="middle" font-family="Fredoka, system-ui, sans-serif" font-size="18" font-weight="700" fill="#C62F2F">1</text>
        <!-- Warm headlight -->
        <ellipse cx="151" cy="73" rx="6" ry="8" fill="#FFF7B8" stroke="#7A4B00" stroke-width="2.6"/>
        <!-- Chunky rubber wheels -->
        <circle cx="46" cy="91" r="20" fill="#262B33" stroke="#12151A" stroke-width="3.6"/>
        <circle cx="46" cy="91" r="9.5" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.4"/>
        <circle cx="46" cy="91" r="3.5" fill="#C62F2F"/>
        <circle cx="130" cy="91" r="20" fill="#262B33" stroke="#12151A" stroke-width="3.6"/>
        <circle cx="130" cy="91" r="9.5" fill="#FFC72C" stroke="#7A4B00" stroke-width="2.4"/>
        <circle cx="130" cy="91" r="3.5" fill="#C62F2F"/>
      </g>
    </g>
  </svg>`;
  return cachedCardArt;
}
