import { drawShipModel } from './renderer';
import { SvgPen } from './svgPen';
import type { ShipConfig, ShipPerkId, ShotStyleId, StarPopWorldId } from './types';

const ctl = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
const obj = (inner: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

/** Bold filled silhouettes in currentColor so buttons work seamlessly in Light and Dark themes. */
export const CONTROL_ICONS = {
  home: ctl(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  map: ctl(
    '<circle cx="16" cy="16" r="12.6" fill="currentColor"/><circle cx="16" cy="16" r="8.6" fill="none" stroke="var(--sp-surface)" stroke-width="2.2"/><path d="M16 5.2v2.4M16 24.4v2.4M5.2 16h2.4M24.4 16h2.4" stroke="var(--sp-surface)" stroke-width="2.4" stroke-linecap="round"/><path d="M16 9.8 19 16l-3 6.2L13 16Z" fill="var(--sp-surface)"/>'
  ),
  soundOn: ctl(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="M22.4 12.2a5.6 5.6 0 0 1 0 7.6M25.8 8.4a11 11 0 0 1 0 15.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  ),
  soundOff: ctl(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="m22.6 12.4 7.2 7.2m0-7.2-7.2 7.2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'
  ),
  gear: ctl(
    '<path d="M16 2.8v5M16 24.2v5M2.8 16h5M24.2 16h5M6.7 6.7l3.5 3.5M21.8 21.8l3.5 3.5M25.3 6.7l-3.5 3.5M10.2 21.8l-3.5 3.5" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="16" r="6.8" fill="none" stroke="currentColor" stroke-width="5"/>'
  ),
  replay: ctl(
    '<path d="M25.6 18.2A10 10 0 1 1 22.2 8.4" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M27.8 4.2v9.4a1 1 0 0 1-1.2 1l-8.6-2.2a1 1 0 0 1-.4-1.7l7.2-7.2a1.8 1.8 0 0 1 3 .7Z" fill="currentColor"/>'
  ),
  play: ctl(
    '<path d="M8 6.2c0-1.8 2-2.9 3.5-1.9l14.3 9.5a2.6 2.6 0 0 1 0 4.4L11.5 27.7C10 28.7 8 27.6 8 25.8Z" fill="currentColor"/>'
  ),
  check: ctl(
    '<path d="m5.6 17.2 7 7L26.8 8.6" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  close: ctl(
    '<path d="m7.6 7.6 16.8 16.8m0-16.8L7.6 24.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  lock: ctl(
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--sp-keyhole, var(--sp-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  upArrow: ctl(
    '<path d="M16 5 27.5 18.5H20v8.5h-8v-8.5H4.5Z" fill="currentColor"/>'
  ),
};

const STAR_D =
  'M24 4.6C25.6 4.6 29.4 15 30.6 16C31.8 17 43.4 16.8 44 18.6C44.6 20.2 35.4 26.8 35 28.4C34.6 30 38.8 40.8 37.4 41.8C36 42.8 26 36.2 24 36.2C22 36.2 12 42.8 10.6 41.8C9.2 40.8 13.4 30 13 28.4C12.6 26.8 3.4 20.2 4 18.6C4.6 16.8 16.2 17 17.4 16C18.6 15 22.4 4.6 24 4.6Z';

const HEART_D =
  'M24 42C24 42 5.4 30.6 5.4 18.4C5.4 11.8 10.4 7.4 16.2 7.4C20 7.4 22.8 9.4 24 12C25.2 9.4 28 7.4 31.8 7.4C37.6 7.4 42.6 11.8 42.6 18.4C42.6 30.6 24 42 24 42Z';

/** Painted toy objects (48x48, bold outline 2.4-3u, at most one highlight). */
export const OBJECT_ICONS = {
  star: obj(
    `<path d="${STAR_D}" fill="#F7B32B" stroke="#7F4F00" stroke-width="3" stroke-linejoin="round"/><path d="M16.6 21.4C18.6 21.2 20 20.6 20.8 18.8" fill="none" stroke="rgba(255,255,255,0.78)" stroke-width="3" stroke-linecap="round"/>`
  ),
  starHollow: obj(
    `<path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`
  ),
  heart: obj(
    `<path d="${HEART_D}" fill="#E63946" stroke="#801420" stroke-width="3" stroke-linejoin="round"/><path d="M11.6 19.4C11.4 16 13.4 13.6 16.4 13.4" fill="none" stroke="rgba(255,255,255,0.76)" stroke-width="3.2" stroke-linecap="round"/>`
  ),
  heartHollow: obj(
    `<path d="${HEART_D}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/>`
  ),
  rainbowHeart: obj(
    `<defs><linearGradient id="sp-rbh" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF595E"/><stop offset="35%" stop-color="#FFD93D"/><stop offset="70%" stop-color="#38D9A9"/><stop offset="100%" stop-color="#4D96FF"/></linearGradient></defs><path d="${HEART_D}" fill="url(#sp-rbh)" stroke="#1D2750" stroke-width="3" stroke-linejoin="round"/><path d="M12.2 18.8C12 15.8 14 13.6 16.8 13.4" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="3" stroke-linecap="round"/>`
  ),
  infinity: obj(
    '<path d="M15.6 15.5c-5.2 0-9.1 3.7-9.1 8.5s3.9 8.5 9.1 8.5c5.8 0 11-17 16.8-17 5.2 0 9.1 3.7 9.1 8.5s-3.9 8.5-9.1 8.5c-5.8 0-11-17-16.8-17Z" fill="none" stroke="currentColor" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  trophy: obj(
    '<path d="M13 10.6H6.6C6 18.6 9.4 23.4 15 24M35 10.6H41.4C42 18.6 38.6 23.4 33 24" fill="none" stroke="#7F4F00" stroke-width="3.2" stroke-linecap="round"/><path d="M12.4 6.4H35.6V18.6C35.6 26 30.8 30.6 24 30.6C17.2 30.6 12.4 26 12.4 18.6Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="2.8" stroke-linejoin="round"/><path d="M21 30.4H27V36.6H21Z" fill="#D99012" stroke="#7F4F00" stroke-width="2.4"/><path d="M13.6 36.6H34.4V42.6H13.6Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="2.8" stroke-linejoin="round"/><path d="M17.4 11.4V18.4C17.4 21 18.4 23 20 24.2" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="3" stroke-linecap="round"/>'
  ),
  crown: obj(
    '<path d="M7.4 36.6L4.4 13.4L15 22L24 8L33 22L43.6 13.4L40.6 36.6C30 40 18 40 7.4 36.6Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="29" r="3.6" fill="#C7352B"/><circle cx="14" cy="29.4" r="2.4" fill="#3B82F6"/><circle cx="34" cy="29.4" r="2.4" fill="#3B82F6"/>'
  ),
  hangar: obj(
    '<path d="M19 36.5Q24 46 29 36.5Z" fill="#F7B32B" stroke="#8A4B00" stroke-width="2.2" stroke-linejoin="round"/><path d="M14 25L5.5 36.5L16.5 34.5Z" fill="#C7352B" stroke="#1D2750" stroke-width="2.6" stroke-linejoin="round"/><path d="M34 25L42.5 36.5L31.5 34.5Z" fill="#C7352B" stroke="#1D2750" stroke-width="2.6" stroke-linejoin="round"/><path d="M24 4.5C32.5 11 35 23 32 35.5H16C13 23 15.5 11 24 4.5Z" fill="#FFFDF7" stroke="#1D2750" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 4.5C28 7.8 30.6 11.6 31.8 15.5H16.2C17.4 11.6 20 7.8 24 4.5Z" fill="#C7352B" stroke="#1D2750" stroke-width="2.4" stroke-linejoin="round"/><circle cx="24" cy="23.5" r="6" fill="#7BDFF2" stroke="#1D2750" stroke-width="2.5"/><path d="M21 21.8a3.2 3.2 0 0 1 3-1.8" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>'
  ),
  bolt: obj(
    '<path d="M27.5 4.5L10.5 26.5H22.5L19.5 43.5L37.5 20.5H25.5Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="3" stroke-linejoin="round"/>'
  ),
  boltHollow: obj(
    '<path d="M27.5 4.5L10.5 26.5H22.5L19.5 43.5L37.5 20.5H25.5Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>'
  ),
  superStar: obj(
    '<path d="M24 3.5L28.5 15.5L41 11L34.5 22L44.5 28L32 31L33 43.5L24 35L15 43.5L16 31L3.5 28L13.5 22L7 11L19.5 15.5Z" fill="#F7B32B" stroke="#851D16" stroke-width="2.8" stroke-linejoin="round"/><circle cx="24" cy="24" r="6.5" fill="#FFF6CF"/>'
  ),
  superStarHollow: obj(
    '<path d="M24 3.5L28.5 15.5L41 11L34.5 22L44.5 28L32 31L33 43.5L24 35L15 43.5L16 31L3.5 28L13.5 22L7 11L19.5 15.5Z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>'
  ),
  flame: obj(
    '<path d="M24.5 4.5C32 12 38 19.5 38 28.5C38 37 31.8 43 24 43C16.2 43 10 37 10 28.5C10 22.5 13 17.5 17 13.5C16.8 18 19 20.5 21 21.5C20 15.5 21.5 9.5 24.5 4.5Z" fill="#F26430" stroke="#7A1D0E" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 21C27.5 24.5 30 28 30 32.5C30 36.2 27.3 39 24 39C20.7 39 18 36.2 18 32.5C18 28.5 20.5 24.5 24 21Z" fill="#FFD93D"/>'
  ),
  shield: obj(
    '<path d="M5 35C5 22 13 11 24 11C35 11 43 22 43 35H31C31 28.8 28 24.5 24 24.5C20 24.5 17 28.8 17 35Z" fill="#E63946" stroke="#1D2750" stroke-width="2.6" stroke-linejoin="round"/><path d="M9.8 34.4C9.8 24.6 15.8 16.2 24 16.2C32.2 16.2 38.2 24.6 38.2 34.4" fill="none" stroke="#F7B32B" stroke-width="4.2"/><path d="M14.2 34.4C14.2 27.2 18.2 21 24 21C29.8 21 33.8 27.2 33.8 34.4" fill="none" stroke="#3B82F6" stroke-width="4.2"/><path d="M4.5 37.5C3.5 34 6.8 31.8 9.6 33.2C11.4 30.2 17 31 17.4 34.6C20 34.6 20.4 38 18.4 39.4H6.2Z" fill="#FFFFFF" stroke="#1D2750" stroke-width="2.2" stroke-linejoin="round"/><path d="M43.5 37.5C44.5 34 41.2 31.8 38.4 33.2C36.6 30.2 31 31 30.6 34.6C28 34.6 27.6 38 29.6 39.4H41.8Z" fill="#FFFFFF" stroke="#1D2750" stroke-width="2.2" stroke-linejoin="round"/>'
  ),
  wingmen: obj(
    '<ellipse cx="24" cy="29.5" rx="18" ry="8.5" fill="#4D96FF" stroke="#1D2750" stroke-width="2.8"/><path d="M12.5 26C13.5 16 18 12 24 12C30 12 34.5 16 35.5 26Z" fill="#A8F0FF" stroke="#1D2750" stroke-width="2.8" stroke-linejoin="round"/><circle cx="14" cy="30.5" r="2.6" fill="#F7B32B"/><circle cx="24" cy="32.5" r="2.6" fill="#FFFFFF"/><circle cx="34" cy="30.5" r="2.6" fill="#F7B32B"/>'
  ),
  magnet: obj(
    '<path d="M8.6 9H19V24.4C19 27.6 21 29.6 24 29.6C27 29.6 29 27.6 29 24.4V9H39.4V24.4C39.4 34 33 40.4 24 40.4C15 40.4 8.6 34 8.6 24.4Z" fill="#E63946" stroke="#7A1019" stroke-width="2.8" stroke-linejoin="round"/><path d="M8.6 9H19V16.6H8.6ZM29 9H39.4V16.6H29Z" fill="#EEF3F7" stroke="#7A1019" stroke-width="2.6"/><path d="M13.4 23C13.6 28.6 16.4 33 21 34.4" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2.6" stroke-linecap="round"/>'
  ),
  nova: obj(
    '<path d="M24 3.5L28.8 15.2L41.2 9.8L34.4 21.2L44.5 28.4L31.4 30.8L32.8 43.8L24 34.2L15.2 43.8L16.6 30.8L3.5 28.4L13.6 21.2L6.8 9.8L19.2 15.2Z" fill="#FF7B54" stroke="#7A1D0E" stroke-width="2.8" stroke-linejoin="round"/><circle cx="24" cy="24" r="9.5" fill="#FFD93D" stroke="#7A1D0E" stroke-width="2.2"/><circle cx="24" cy="24" r="4.5" fill="#FFFDF7"/>'
  ),
  swift: obj(
    '<path d="M6 17H28C32.5 17 35 14 34 10.5C33.2 7.8 29.5 7 27.2 9.5M4 25H38C42 25 44 22 43 18.8C42 15.8 38.4 15.2 36.2 17.6M10 33H30C33.6 33 35.4 35.8 34.4 38.6C33.4 41 30 41.2 28.2 39" fill="none" stroke="#3B82F6" stroke-width="4.5" stroke-linecap="round"/>'
  ),
  shipMini: obj(
    '<path d="M11 24L2.5 17.5V30.5Z" fill="#F7B32B"/><path d="M18 13L8.5 6.5L13 18.5Z" fill="#E64A3B" stroke="#1D2750" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 35L8.5 41.5L13 29.5Z" fill="#E64A3B" stroke="#1D2750" stroke-width="2.4" stroke-linejoin="round"/><path d="M45 24C37 14.5 25 12.5 11 15.5V32.5C25 35.5 37 33.5 45 24Z" fill="#FFFDF7" stroke="#1D2750" stroke-width="2.6" stroke-linejoin="round"/><path d="M45 24C40.5 19.2 36.4 16.5 32 15.2V32.8C36.4 31.5 40.5 28.8 45 24Z" fill="#E64A3B" stroke="#1D2750" stroke-width="2.4" stroke-linejoin="round"/><circle cx="23.5" cy="24" r="5.2" fill="#7BDFF2" stroke="#1D2750" stroke-width="2.4"/>'
  ),
};

/** Painted vector icon for each of the 4 Star Pop shot styles (replaces emoji icons). */
export function shotIconSvg(shotId: ShotStyleId): string {
  switch (shotId) {
    case 'starlight':
      return obj(
        '<path d="M24 6L27.2 14.4L36 15.2L29.4 20.8L31.4 29.4L24 24.8L16.6 29.4L18.6 20.8L12 15.2L20.8 14.4Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="2.6" stroke-linejoin="round"/><circle cx="11" cy="36" r="5" fill="#FFD93D" stroke="#7F4F00" stroke-width="2.2"/><circle cx="37" cy="36" r="5" fill="#FFD93D" stroke="#7F4F00" stroke-width="2.2"/><circle cx="24" cy="38" r="5.5" fill="#FFF3B0" stroke="#7F4F00" stroke-width="2.2"/>'
      );
    case 'bubble':
      return obj(
        '<circle cx="22" cy="25" r="14.5" fill="#64DFDF" stroke="#155E75" stroke-width="2.8"/><path d="M14.5 20.5a8.5 8.5 0 0 1 7-6" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/><circle cx="36.5" cy="13.5" r="6" fill="#A8F0FF" stroke="#155E75" stroke-width="2.4"/><circle cx="34.8" cy="11.8" r="1.8" fill="#FFFFFF"/>'
      );
    case 'rainbow':
      return obj(
        '<rect x="7" y="10" width="34" height="7" rx="3.5" fill="#E63946" stroke="#1D2750" stroke-width="2.2"/><rect x="7" y="20.5" width="34" height="7" rx="3.5" fill="#F7B32B" stroke="#1D2750" stroke-width="2.2"/><rect x="7" y="31" width="34" height="7" rx="3.5" fill="#3B82F6" stroke="#1D2750" stroke-width="2.2"/>'
      );
    case 'heart':
      return obj(
        `<path d="${HEART_D}" fill="#FF6B9D" stroke="#8C1443" stroke-width="3" stroke-linejoin="round"/><path d="M12.5 19C12.3 15.8 14.3 13.6 17 13.4" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="3" stroke-linecap="round"/>`
      );
  }
}

export const SHOT_LABEL: Record<ShotStyleId, string> = {
  starlight: 'Spread',
  bubble: 'Wave',
  rainbow: 'Laser',
  heart: 'Homing',
};

/** Maps each ship perk to a non-emoji painted icon plus optional short numeral tag. */
export function perkBadgeHtml(perk: ShipPerkId): { icon: string; num: string; label: string } {
  switch (perk) {
    case 'balanced':
      return { icon: OBJECT_ICONS.star, num: '+', label: 'Bonus stars' };
    case 'wide-magnet':
      return { icon: OBJECT_ICONS.magnet, num: '', label: 'Wide magnet' };
    case 'swift':
      return { icon: OBJECT_ICONS.swift, num: '', label: 'Fast flight' };
    case 'rapid-fire':
      return { icon: OBJECT_ICONS.flame, num: '', label: 'Rapid fire' };
    case 'extra-heart':
      return { icon: OBJECT_ICONS.heart, num: '6', label: '6 hearts' };
    case 'graze-x2':
      return { icon: OBJECT_ICONS.superStar, num: '2x', label: 'Double graze' };
    case 'shield-plus':
      return { icon: OBJECT_ICONS.shield, num: '', label: 'Start shield' };
    case 'power-shots':
      return { icon: OBJECT_ICONS.nova, num: '', label: 'Power shots' };
    case 'start-lv2':
      return { icon: OBJECT_ICONS.bolt, num: '2', label: 'Start level 2' };
    case 'phoenix-wing':
      return { icon: OBJECT_ICONS.wingmen, num: '', label: 'Buddy ships' };
  }
}

/** Painted world sector emblem for the 5 Star Pop star-chart worlds. */
export function worldEmblemSvg(worldId: StarPopWorldId): string {
  switch (worldId) {
    case 'cloudy':
      return obj(
        '<circle cx="32" cy="16" r="7.5" fill="#F7B32B" stroke="#7F4F00" stroke-width="2.4"/><path d="M13.5 36.5H35.5C40 36.5 43 33.4 43 29.2C43 25.4 40.2 22.6 36.6 22.3C35.2 17 30.4 13.5 24.8 13.5C18.4 13.5 13.4 18.2 13 24.2C8.8 24.6 5.8 27.6 5.8 31.2C5.8 34.4 9 36.5 13.5 36.5Z" fill="#FFFFFF" stroke="#1D2750" stroke-width="2.6" stroke-linejoin="round"/>'
      );
    case 'candy':
      return obj(
        '<circle cx="24" cy="24" r="14.5" fill="#FF8FAB" stroke="#7A1D43" stroke-width="2.8"/><path d="M12 20C18 16 30 16 36 20M11 28C18 32 30 32 37 28" fill="none" stroke="#FFF3B0" stroke-width="3.6" stroke-linecap="round"/><ellipse cx="24" cy="24" rx="21" ry="6.2" transform="rotate(-18 24 24)" fill="none" stroke="#F7B32B" stroke-width="3.4"/>'
      );
    case 'bubble':
      return obj(
        '<circle cx="21" cy="26" r="13.5" fill="#64DFDF" stroke="#124E66" stroke-width="2.8"/><circle cx="35" cy="15" r="7.5" fill="#A8F0FF" stroke="#124E66" stroke-width="2.5"/><circle cx="35.5" cy="34.5" r="5" fill="#B8F2E6" stroke="#124E66" stroke-width="2.2"/><path d="M14.5 21.5a7.5 7.5 0 0 1 6-5.2" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>'
      );
    case 'galaxy':
      return obj(
        '<ellipse cx="24" cy="25" rx="21.5" ry="7.2" transform="rotate(-22 24 25)" fill="none" stroke="#F7B32B" stroke-width="4"/><circle cx="24" cy="24" r="12.5" fill="#4D7CFE" stroke="#1D2750" stroke-width="2.8"/><path d="M14.5 20.5a9.5 9.5 0 0 1 6.5-5.5" fill="none" stroke="rgba(255,255,255,0.72)" stroke-width="2.8" stroke-linecap="round"/><circle cx="38" cy="11" r="3.4" fill="#F7B32B" stroke="#7F4F00" stroke-width="1.8"/>'
      );
    case 'cosmos':
      return obj(
        '<path d="M24 5L37.5 24L24 43L10.5 24Z" fill="#72EFDD" stroke="#1D2750" stroke-width="2.8" stroke-linejoin="round"/><path d="M24 5L30.5 24L24 43L17.5 24Z" fill="#C7F9F2"/><path d="M10.5 24H37.5" stroke="#1D2750" stroke-width="2.2"/>'
      );
  }
}

/**
 * Cockpit dial stage node (the one repeated Star Pop motif): round instrument bezel
 * with 12 radial tick marks, riveted perimeter screws, open/active or locked shutter face.
 */
export function cockpitDialSvg(state: 'open' | 'current' | 'locked', isBoss: boolean): string {
  const ticks: string[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    const rOut = 48;
    const rIn = major ? 40.5 : 43;
    const x1 = (60 + Math.cos(angle) * rIn).toFixed(1);
    const y1 = (60 + Math.sin(angle) * rIn).toFixed(1);
    const x2 = (60 + Math.cos(angle) * rOut).toFixed(1);
    const y2 = (60 + Math.sin(angle) * rOut).toFixed(1);
    ticks.push(
      `<line class="sp-dial-tick${major ? ' is-major' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`
    );
  }

  const rivets = [
    [22, 22],
    [98, 22],
    [98, 98],
    [22, 98],
  ]
    .map(([rx, ry]) => `<circle class="sp-dial-rivet" cx="${rx}" cy="${ry}" r="2.6"/>`)
    .join('');

  const pointer =
    state === 'current'
      ? '<path class="sp-dial-pointer" d="M60 4L67 16H53Z"/>'
      : '';

  const shutter =
    state === 'locked'
      ? '<path class="sp-dial-shutter" d="M27 42L93 42M27 78L93 78"/>'
      : '<path class="sp-dial-glint" d="M31 40A34 34 0 0 1 78 28"/>';

  const bossRing = isBoss
    ? '<circle class="sp-dial-boss-ring" cx="60" cy="60" r="54.5"/>'
    : '';

  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    ${bossRing}
    <circle class="sp-dial-bezel" cx="60" cy="60" r="52"/>
    <circle class="sp-dial-face" cx="60" cy="60" r="41"/>
    ${ticks.join('')}
    ${rivets}
    ${shutter}
    ${pointer}
  </svg>`;
}

/** Aviation flight wings framing a new best score on the summary card. */
export const FLIGHT_WING_SVG = `<svg viewBox="0 0 36 60" aria-hidden="true">
  <path d="M32 14L6 10L11 19L30 21Z" fill="currentColor"/>
  <path d="M30 26L10 24L15 33L29 33Z" fill="currentColor"/>
  <path d="M28 38L15 38L20 46L28 45Z" fill="currentColor"/>
  <circle cx="31" cy="30" r="3.5" fill="var(--sp-accent)"/>
</svg>`;

const shipCache = new Map<string, string>();

/** Renders any of the 10 Star Pop ships using the exact `drawShipModel` canvas art. */
export function shipPictureSvg(ship: ShipConfig, tilt = 0): string {
  const key = `${ship.id}:${tilt}`;
  let svg = shipCache.get(key);
  if (!svg) {
    const pen = new SvgPen();
    drawShipModel(pen as unknown as CanvasRenderingContext2D, ship, 50, 52, 0.92, tilt, 0.3);
    svg = `<svg viewBox="0 0 100 100" aria-hidden="true">${pen.markup}</svg>`;
    shipCache.set(key, svg);
  }
  return svg;
}

/**
 * Hub card art (360x220, clipped rx=28): midnight space cockpit dial arena with chunky
 * outlined Star Rocket firing golden spread-stars at King Puff Cloud & Donut UFO.
 */
export function renderStarPopCardArtSvg(): string {
  const ticks: string[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const major = i % 6 === 0;
    const r1 = major ? 72 : 76;
    const r2 = 82;
    ticks.push(
      `<line x1="${(180 + Math.cos(a) * r1).toFixed(1)}" y1="${(108 + Math.sin(a) * r1).toFixed(1)}" x2="${(180 + Math.cos(a) * r2).toFixed(1)}" y2="${(108 + Math.sin(a) * r2).toFixed(1)}" stroke="#7C96D6" stroke-width="${major ? 3 : 1.8}" stroke-linecap="round" opacity="0.52"/>`
    );
  }

  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <clipPath id="spCard-clip"><rect width="360" height="220" rx="28"/></clipPath>
      <linearGradient id="spCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#141C42"/>
        <stop offset="60%" stop-color="#20316A"/>
        <stop offset="100%" stop-color="#2D468A"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#spCard-clip)">
      <rect width="360" height="220" fill="url(#spCard-sky)"/>

      <!-- Cockpit radar dial bezel framing the action -->
      <circle cx="180" cy="108" r="82" fill="none" stroke="#536DB0" stroke-width="2.4" opacity="0.45"/>
      <circle cx="180" cy="108" r="64" fill="none" stroke="#536DB0" stroke-width="1.6" stroke-dasharray="6 8" opacity="0.35"/>
      ${ticks.join('')}

      <!-- Distant ringed toy planet -->
      <g transform="translate(52 154)">
        <circle r="19" fill="#4D96FF" stroke="#141C42" stroke-width="3"/>
        <ellipse rx="32" ry="8" transform="rotate(-18)" fill="none" stroke="#F7B32B" stroke-width="3.6"/>
      </g>

      <!-- Twinkling 4-point & dot stars -->
      <g fill="#FFF3B0">
        <path d="M40 34L42 27L44 34L51 36L44 38L42 45L40 38L33 36Z"/>
        <path d="M318 36L320 29L322 36L329 38L322 40L320 47L318 40L311 38Z"/>
        <circle cx="118" cy="24" r="2.6"/>
        <circle cx="242" cy="26" r="2.4"/>
        <circle cx="322" cy="158" r="3"/>
        <circle cx="30" cy="108" r="2.5"/>
      </g>

      <!-- King Puff Cloud Enemy (Top Left) -->
      <g transform="translate(84 68) rotate(-5)">
        <g fill="#FFFFFF" stroke="#1D2750" stroke-width="3.4">
          <circle cx="-18" cy="6" r="15"/>
          <circle cx="18" cy="6" r="15"/>
          <circle cx="0" cy="-4" r="20"/>
          <ellipse cx="0" cy="10" rx="26" ry="13"/>
        </g>
        <g fill="#FFFFFF">
          <circle cx="-18" cy="6" r="13.5"/>
          <circle cx="18" cy="6" r="13.5"/>
          <circle cx="0" cy="-4" r="18.5"/>
          <ellipse cx="0" cy="10" rx="24.5" ry="11.5"/>
        </g>
        <path d="M-12 -21L-15 -33L-5 -25L0 -35L5 -25L15 -33L12 -21Z" fill="#F7B32B" stroke="#7F4F00" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="-8" cy="3" r="3.4" fill="#1D2750"/>
        <circle cx="8" cy="3" r="3.4" fill="#1D2750"/>
        <circle cx="-7" cy="1.7" r="1.2" fill="#FFFFFF"/>
        <circle cx="9" cy="1.7" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="-15" cy="8" rx="4.2" ry="2.5" fill="#FF8FA3"/>
        <ellipse cx="15" cy="8" rx="4.2" ry="2.5" fill="#FF8FA3"/>
        <path d="M-4 9Q0 14 4 9" fill="none" stroke="#1D2750" stroke-width="2.4" stroke-linecap="round"/>
      </g>

      <!-- Captain Donut UFO Enemy (Top Right) -->
      <g transform="translate(274 72) rotate(7)">
        <ellipse cx="0" cy="6" rx="34" ry="16" fill="#FF9A44" stroke="#7A3600" stroke-width="3.4"/>
        <ellipse cx="0" cy="2" rx="28" ry="11" fill="#FF7EB6"/>
        <circle cx="-16" cy="4" r="2.8" fill="#FFD93D"/>
        <circle cx="0" cy="7" r="2.8" fill="#64DFDF"/>
        <circle cx="16" cy="4" r="2.8" fill="#6BCB77"/>
        <path d="M-16 -2A16 16 0 0 1 16 -2Z" fill="#A8F0FF" stroke="#1D2750" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="-5.5" cy="-8" r="2.8" fill="#1D2750"/>
        <circle cx="5.5" cy="-8" r="2.8" fill="#1D2750"/>
        <circle cx="-4.6" cy="-9" r="1" fill="#FFFFFF"/>
        <circle cx="6.4" cy="-9" r="1" fill="#FFFFFF"/>
        <path d="M-3.5 -3.5Q0 -0.5 3.5 -3.5" fill="none" stroke="#1D2750" stroke-width="2" stroke-linecap="round"/>
      </g>

      <!-- Outlined Spread-Star Shots + Confetti Pop -->
      <g stroke="#7F4F00" stroke-width="2.2" stroke-linejoin="round">
        <path d="M180 76L183.6 86.2L194.5 87L186.2 93.8L188.8 104.2L180 98.4L171.2 104.2L173.8 93.8L165.5 87L176.4 86.2Z" fill="#F7B32B"/>
        <path d="M138 92L140.8 99.6L149 100.2L142.8 105.4L144.6 113.2L138 108.8L131.4 113.2L133.2 105.4L127 100.2L135.2 99.6Z" fill="#7BDFF2" stroke="#155E75"/>
        <path d="M222 92L224.8 99.6L233 100.2L226.8 105.4L228.6 113.2L222 108.8L215.4 113.2L217.2 105.4L211 100.2L219.2 99.6Z" fill="#FF8FAB" stroke="#8C1443"/>
      </g>
      <circle cx="198" cy="52" r="4.5" fill="#F7B32B"/>
      <circle cx="162" cy="48" r="4" fill="#64DFDF"/>
      <circle cx="212" cy="42" r="3.6" fill="#FF8FAB"/>

      <!-- Hero Star Rocket (Bottom Center) -->
      <g transform="translate(180 166)">
        <path d="M-12 24Q0 50 12 24Z" fill="#F7B32B" stroke="#9E4A00" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-6 24Q0 39 6 24Z" fill="#FFF6CF"/>
        <path d="M-19 5L-38 26L-15 24Z" fill="#C7352B" stroke="#1D2750" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M19 5L38 26L15 24Z" fill="#C7352B" stroke="#1D2750" stroke-width="3.4" stroke-linejoin="round"/>
        <path d="M0 -40C22 -24 25 4 19 26H-19C-25 4 -22 -24 0 -40Z" fill="#FFFDF7" stroke="#1D2750" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M0 -40C10 -32 15 -22 17 -14H-17C-15 -22 -10 -32 0 -40Z" fill="#C7352B" stroke="#1D2750" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-17" y="16" width="34" height="7" rx="3" fill="#F7B32B" stroke="#7F4F00" stroke-width="2"/>
        <circle cx="0" cy="-1" r="13.5" fill="#7BDFF2" stroke="#1D2750" stroke-width="3.2"/>
        <circle cx="-4.8" cy="-2.5" r="2.8" fill="#1D2750"/>
        <circle cx="4.8" cy="-2.5" r="2.8" fill="#1D2750"/>
        <circle cx="-3.9" cy="-3.6" r="1.1" fill="#FFFFFF"/>
        <circle cx="5.7" cy="-3.6" r="1.1" fill="#FFFFFF"/>
        <path d="M-4.2 3.5Q0 7.6 4.2 3.5" fill="none" stroke="#1D2750" stroke-width="2.3" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`;
}
