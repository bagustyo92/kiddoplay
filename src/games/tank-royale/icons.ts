import type { TankRoyaleId, TankRoyaleUpgradeKey } from '../../core/types';
import type { ChapterBiomeId, ExpeditionCardKind, WeaponId } from './types';

const ctl = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
const obj = (inner: string) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;

/** Bold filled-silhouette control icons (32x32, currentColor) so they follow every theme. */
export const CONTROL_ICONS = {
  home: ctl(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  back: ctl(
    '<path d="M14.2 6.4 4.8 14.5a2 2 0 0 0 0 3l9.4 8.1c1.3 1.1 3.3.2 3.3-1.5v-4.3h8.7a2.2 2.2 0 0 0 2.2-2.2v-3.2a2.2 2.2 0 0 0-2.2-2.2h-8.7V7.9c0-1.7-2-2.6-3.3-1.5Z" fill="currentColor"/>'
  ),
  play: ctl(
    '<path d="M8 6.2c0-1.8 2-2.9 3.5-1.9l14.3 9.5a2.6 2.6 0 0 1 0 4.4L11.5 27.7C10 28.7 8 27.6 8 25.8Z" fill="currentColor"/>'
  ),
  replay: ctl(
    '<path d="M25.6 18.2A10 10 0 1 1 22.2 8.4" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M27.8 4.2v9.4a1 1 0 0 1-1.2 1l-8.6-2.2a1 1 0 0 1-.4-1.7l7.2-7.2a1.8 1.8 0 0 1 3 .7Z" fill="currentColor"/>'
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
  close: ctl(
    '<path d="m7.6 7.6 16.8 16.8m0-16.8L7.6 24.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  check: ctl(
    '<path d="m5.6 17.2 7 7L26.8 8.6" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  lock: ctl(
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--tr-keyhole, var(--tr-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  map: ctl(
    '<path d="M3 8.4 11 4.8l10 3.4 8-3.4v18.8l-8 3.6-10-3.4-8 3.4Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 6.4v16.4M21 9.6v16.4" stroke="var(--tr-surface)" stroke-width="2.2" stroke-linecap="round"/>'
  ),
  radar: ctl(
    '<circle cx="16" cy="16" r="11.5" fill="none" stroke="currentColor" stroke-width="3.2"/><circle cx="16" cy="16" r="6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="3 2.5"/><path d="M16 4.5v4.5M16 23v4.5M4.5 16H9M23 16h4.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="16" r="2.8" fill="currentColor"/><path d="M16 16l7-7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'
  ),
  fastForward: ctl(
    '<path d="M3.5 8.2c0-1.4 1.6-2.3 2.8-1.5l8.8 7.8a1.9 1.9 0 0 1 0 3l-8.8 7.8c-1.2.8-2.8-.1-2.8-1.5Z" fill="currentColor"/><path d="M16 8.2c0-1.4 1.6-2.3 2.8-1.5l8.8 7.8a1.9 1.9 0 0 1 0 3l-8.8 7.8c-1.2.8-2.8-.1-2.8-1.5Z" fill="currentColor"/>'
  ),
  center: ctl(
    '<circle cx="16" cy="16" r="9.5" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M16 2.5v5.5M16 24v5.5M2.5 16H8M24 16h5.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="16" cy="16" r="3.5" fill="currentColor"/>'
  ),
  flip: ctl(
    '<path d="M6 12h17M19 7.2 25.2 12 19 16.8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 21H9M13 16.2 6.8 21 13 25.8" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  next: ctl(
    '<path d="M10.5 6.5 21 14.5a1.9 1.9 0 0 1 0 3l-10.5 8c-1.3 1-3.1 0-3.1-1.6V8.1c0-1.6 1.8-2.6 3.1-1.6Z" fill="currentColor"/>'
  ),
  skip: ctl(
    '<path d="M5.5 7.8c0-1.5 1.7-2.4 3-1.5l10.2 8.2a1.9 1.9 0 0 1 0 3L8.5 25.7c-1.3.9-3 0-3-1.5Z" fill="currentColor"/><rect x="22" y="6.5" width="4.4" height="19" rx="2.2" fill="currentColor"/>'
  ),
  chevronLeft: ctl(
    '<path d="M20.5 6.5 10.5 16l10 9.5" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  chevronRight: ctl(
    '<path d="M11.5 6.5 21.5 16l-10 9.5" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
} as const;

const INK = '#242818';

/** Painted riveted tin-toy object emblems (48x48, darker 2.2-2.5u outline, crisp silhouettes). */
export const OBJECT_ICONS = {
  tank: obj(
    `<g transform="translate(26 20) rotate(-18)">
      <rect x="0" y="-4" width="18" height="8" rx="3" fill="#7D8060" stroke="${INK}" stroke-width="2.4"/>
      <rect x="14" y="-5.5" width="5.5" height="11" rx="2" fill="#FFA24D" stroke="${INK}" stroke-width="2.2"/>
    </g>
    <path d="M14 25a10 10 0 0 1 20 0Z" fill="#7D9A3E" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="27" cy="20" r="2.4" fill="#FFF3C4"/>
    <polygon points="7,31 12,23 36,23 41,31" fill="#9BB854" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="13" y="26" width="22" height="3" rx="1.5" fill="#E07B1F"/>
    <rect x="6" y="30" width="36" height="11" rx="5.5" fill="#3B402D" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="13" cy="35.5" r="2.8" fill="#D4D8BA"/>
    <circle cx="24" cy="35.5" r="2.8" fill="#D4D8BA"/>
    <circle cx="35" cy="35.5" r="2.8" fill="#D4D8BA"/>`
  ),
  wrench: obj(
    `<path d="M35.5 10.5a9.5 9.5 0 0 0-12.1 11.4L10.2 35.1a3.6 3.6 0 0 0 5.1 5.1l13.2-13.2a9.5 9.5 0 0 0 11.4-12.1l-5.2 5.2-4.4-4.4 5.2-5.2Z" fill="#C9CEB2" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="13" cy="37.4" r="2" fill="${INK}"/>`
  ),
  coin: obj(
    `<circle cx="24" cy="24" r="19" fill="#F2B33D" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="14" fill="#FFD466" stroke="#A66509" stroke-width="2"/>
    <polygon points="24,14 26.8,20.4 33.8,21 28.4,25.6 30,32.4 24,28.8 18,32.4 19.6,25.6 14.2,21 21.2,20.4" fill="#E07B1F" stroke="#7A4404" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M14 14.5a13 13 0 0 1 7-4" fill="none" stroke="#FFF9E0" stroke-width="2.4" stroke-linecap="round"/>`
  ),
  star: obj(
    `<polygon points="24,5 29.8,16.8 42.8,18.7 33.4,27.8 35.6,40.8 24,34.6 12.4,40.8 14.6,27.8 5.2,18.7 18.2,16.8" fill="#F5B82E" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 10.5 27.6 18l7.4 1.1" fill="none" stroke="#FFF6CC" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  starHollow: obj(
    `<polygon points="24,6 29.6,17.3 42,19.1 33,27.8 35.1,40.2 24,34.4 12.9,40.2 15,27.8 6,19.1 18.4,17.3" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round"/>`
  ),
  crown: obj(
    `<polygon points="7,35 5,15 16,22 24,9 32,22 43,15 41,35" fill="#F5B82E" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="8" y="34" width="32" height="6" rx="2.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="24" cy="24" r="3" fill="#FFF3C4" stroke="${INK}" stroke-width="1.6"/>`
  ),
  trophy: obj(
    `<path d="M13 9h22v10c0 6.5-4.8 11.5-11 11.5S13 25.5 13 19Z" fill="#F5B82E" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M13 12H7v5c0 3.5 2.5 6 6 6M35 12h6v5c0 3.5-2.5 6-6 6" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="20.5" y="30.5" width="7" height="6.5" fill="#D98E1F" stroke="${INK}" stroke-width="2.2"/>
    <rect x="14" y="36.5" width="20" height="5.5" rx="2.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.4"/>
    <path d="M17.5 13v6" stroke="#FFF6CC" stroke-width="2.4" stroke-linecap="round"/>`
  ),
  campaign: obj(
    `<polygon points="5,12 17,7 31,12 43,7 43,36 31,41 17,36 5,41" fill="#F4ECCF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M17 8v27M31 13v27" stroke="#8C8F6E" stroke-width="2"/>
    <path d="M10 31c5-9 11-1 16-8s7-6 11-8" fill="none" stroke="#54682A" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 4"/>
    <circle cx="37" cy="15" r="3.5" fill="#E07B1F" stroke="${INK}" stroke-width="1.8"/>`
  ),
  expedition: obj(
    `<path d="M25 5c2 8 12 12 12 22a13 13 0 0 1-26 0c0-6 3.5-10.5 7-13.5-.4 4 1.5 6.5 3.5 7.5C21 14 23 9 25 5Z" fill="#E8641C" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 20c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5.5 4-7.5 0 2 1 3 2 3.5 0-3 0-5 0-7Z" fill="#FFD452"/>`
  ),
  skirmish: obj(
    `<polygon points="24,4 29,14 41,10 35,21 44,28 32,31 33,43 23,35 13,42 15,30 4,26 14,19 10,8 20,14" fill="#E07B1F" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="24,12 27.5,19 35,17 31,23.5 36,28.5 28.5,29.5 28,36 22.5,31 16.5,35 18,28 11.5,25 18,21 16,15 21.5,18.5" fill="#FFE066"/>`
  ),
  duel: obj(
    `<g transform="translate(13 30) rotate(-16)">
      <rect x="-3" y="-5" width="20" height="9" rx="3.5" fill="#6D8C34" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="-2" cy="1" r="9" fill="#9BB854" stroke="${INK}" stroke-width="2.5"/>
    </g>
    <g transform="translate(35 30) scale(-1 1) rotate(-16)">
      <rect x="-3" y="-5" width="20" height="9" rx="3.5" fill="#C63B24" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="-2" cy="1" r="9" fill="#E86442" stroke="${INK}" stroke-width="2.5"/>
    </g>
    <polygon points="24,6 27,13.5 34.5,11.5 30,18 34.5,23.5 26.5,22 24,28.5 21.5,22 13.5,23.5 18,18 13.5,11.5 21,13.5" fill="#FFE066" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
  ),
  tutorial: obj(
    `<circle cx="24" cy="24" r="18" fill="#E05C3E" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="12" fill="#FFFCF2" stroke="${INK}" stroke-width="2"/>
    <circle cx="24" cy="24" r="6" fill="#E07B1F" stroke="${INK}" stroke-width="2"/>
    <path d="M38 10 24 24" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>
    <polygon points="34,6 42,6 42,14 38,10" fill="#54682A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  ),
  target: obj(
    `<circle cx="24" cy="24" r="17" fill="#FFFCF2" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="10.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="24" cy="24" r="4.2" fill="#FFF3C4" stroke="${INK}" stroke-width="1.8"/>
    <path d="M24 5v6M24 37v6M5 24h6M37 24h6" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`
  ),
  bot: obj(
    `<line x1="24" y1="6" x2="24" y2="13" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="24" cy="6" r="3.2" fill="#E07B1F" stroke="${INK}" stroke-width="2"/>
    <rect x="9" y="13" width="30" height="25" rx="7" fill="#8C947C" stroke="${INK}" stroke-width="2.6"/>
    <rect x="14" y="19" width="20" height="9" rx="4" fill="#242818"/>
    <circle cx="19.5" cy="23.5" r="2.6" fill="#FFD452"/>
    <circle cx="28.5" cy="23.5" r="2.6" fill="#FFD452"/>
    <path d="M16 33h16" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`
  ),
  paintRoller: obj(
    `<rect x="8" y="8" width="24" height="12" rx="4.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.5"/>
    <path d="M12 12h16" stroke="#FFE6A8" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M32 14h5v8l-13 4v4" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="20.5" y="29" width="7" height="13" rx="3" fill="#54682A" stroke="${INK}" stroke-width="2.4"/>`
  ),
  heart: obj(
    `<path d="M24 41C13 33 6 25.5 6 17.5A9.5 9.5 0 0 1 24 13a9.5 9.5 0 0 1 18 4.5C42 25.5 35 33 24 41Z" fill="#D94532" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M13 17a4.5 4.5 0 0 1 4-4.2" fill="none" stroke="#FFD6CE" stroke-width="2.6" stroke-linecap="round"/>`
  ),
  fuel: obj(
    `<rect x="11" y="13" width="26" height="29" rx="5" fill="#D95D2B" stroke="${INK}" stroke-width="2.6"/>
    <path d="M15 13V9a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v4" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <rect x="29" y="8" width="6" height="6" rx="1.5" fill="#FFD452" stroke="${INK}" stroke-width="2.2"/>
    <path d="M17 21l14 14M31 21L17 35" stroke="#7A2A0E" stroke-width="2.8" stroke-linecap="round"/>`
  ),
  shield: obj(
    `<path d="M24 5 39 11v12c0 9.5-6.5 16.5-15 20-8.5-3.5-15-10.5-15-20V11Z" fill="#4BA3C7" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 10 34 14v9c0 6.8-4.5 12-10 14.8-5.5-2.8-10-8-10-14.8v-9Z" fill="#7AC8E3"/>
    <circle cx="15" cy="14" r="1.6" fill="${INK}"/><circle cx="33" cy="14" r="1.6" fill="${INK}"/>
    <path d="M18 18l9 6-9 6Z" fill="${INK}"/><rect x="29" y="18" width="3" height="12" rx="1.5" fill="${INK}"/>`
  ),
  fireBlast: obj(
    `<polygon points="24,3 30,14 42,10 36,22 45,30 33,33 34,45 23,37 12,44 14,31 3,27 14,20 10,8 20,14" fill="#FFE066" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="24" cy="24" r="8.5" fill="#C63B24" stroke="#FFF8D6" stroke-width="2.4"/>`
  ),
  windCalm: obj(
    `<path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.5M34.5 34.5 38 38M38 10l-3.5 3.5M13.5 34.5 10 38" stroke="#E08E1B" stroke-width="4" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="11" fill="#FFD452" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="20.5" cy="20.5" r="3" fill="#FFF8D6"/>`
  ),
  windVane: obj(
    `<line x1="11" y1="8" x2="11" y2="42" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <polygon points="14,11 40,16 40,26 14,31" fill="#E07B1F" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <polygon points="22,12.5 28,13.7 28,28.3 22,29.5" fill="#FFFCF2"/>
    <polygon points="34,14.8 39,15.8 39,26.2 34,27.2" fill="#FFFCF2"/>`
  ),
  windProof: obj(
    `<polygon points="24,4 40,12 40,28 24,44 8,28 8,12" fill="#2A7A8C" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="26,10 15,26 23,26 21,38 33,22 25,22" fill="#FFE066" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  ),
  crate: obj(
    `<rect x="8" y="8" width="32" height="32" rx="5" fill="#D99B43" stroke="${INK}" stroke-width="2.6"/>
    <path d="M13 13l22 22M35 13L13 35" stroke="#8A5616" stroke-width="3" stroke-linecap="round"/>
    <rect x="8" y="8" width="32" height="32" rx="5" fill="none" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="13" cy="13" r="1.8" fill="${INK}"/><circle cx="35" cy="13" r="1.8" fill="${INK}"/>
    <circle cx="13" cy="35" r="1.8" fill="${INK}"/><circle cx="35" cy="35" r="1.8" fill="${INK}"/>`
  ),
  cards: obj(
    `<rect x="6" y="13" width="18" height="26" rx="4" transform="rotate(-12 15 26)" fill="#9EB567" stroke="${INK}" stroke-width="2.4"/>
    <rect x="24" y="13" width="18" height="26" rx="4" transform="rotate(12 33 26)" fill="#E07B1F" stroke="${INK}" stroke-width="2.4"/>
    <rect x="15" y="9" width="18" height="28" rx="4" fill="#FFFCF2" stroke="${INK}" stroke-width="2.5"/>
    <polygon points="24,16 26.2,21 31.5,21.5 27.4,25 28.6,30.2 24,27.4 19.4,30.2 20.6,25 16.5,21.5 21.8,21" fill="#F5B82E" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`
  ),
  hand: obj(
    `<path d="M21 7a3.6 3.6 0 0 1 7.2 0v12.5h2.2a3.3 3.3 0 0 1 3.3 3.3v1.2h1.6a3.2 3.2 0 0 1 3.2 3.2V31c0 6.2-4.8 11-11.2 11h-5.8c-4.8 0-8.4-2.8-10.2-7.2l-3.6-8.6a3.2 3.2 0 0 1 5.6-3l3.9 5.3V7Z" fill="#FFE6A8" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="24.6" cy="9" r="1.8" fill="#FFFFFF"/>`
  ),
} as const;

/** Custom riveted biome emblems keyed by ChapterBiomeId (ignores chapters.ts emojis). */
export const BIOME_ICONS: Record<ChapterBiomeId, string> = {
  valley: obj(
    `<rect x="4" y="4" width="40" height="40" rx="10" fill="#BFE7F5" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="33" cy="14" r="5.5" fill="#FFD452" stroke="${INK}" stroke-width="2"/>
    <path d="M4 33c7-7 15-7 22-2s12 3 18-3v16H4Z" fill="#63AD48" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M16 32v-9" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="16" cy="20" r="6" fill="#468C32" stroke="${INK}" stroke-width="2.2"/>`
  ),
  desert: obj(
    `<rect x="4" y="4" width="40" height="40" rx="10" fill="#FFE09E" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="15" cy="14" r="5.5" fill="#FFF3C4" stroke="#B86B14" stroke-width="2"/>
    <path d="M4 32c9-6 17-3 24 1 6 3 11 1 16-4v15H4Z" fill="#E0943B" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M31 35V19M31 27h-5v-4M31 24h5v-3" fill="none" stroke="#4D7A2F" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`
  ),
  frost: obj(
    `<rect x="4" y="4" width="40" height="40" rx="10" fill="#CFEAF8" stroke="${INK}" stroke-width="2.5"/>
    <polygon points="6,42 19,17 31,42" fill="#70A8D6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="21,42 32,20 43,42" fill="#5089BA" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="19,17 14,27 19,25 24,27" fill="#FFFFFF" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M34 11v8M30 15h8M31.2 12.2l5.6 5.6M36.8 12.2l-5.6 5.6" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>`
  ),
  volcano: obj(
    `<rect x="4" y="4" width="40" height="40" rx="10" fill="#592832" stroke="${INK}" stroke-width="2.5"/>
    <polygon points="8,42 19,18 29,18 40,42" fill="#3B252B" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 18c1-6 4-9 6-9s5 3 6 9" fill="#FF7B29" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M21 19l3 10 3-10" fill="#FFD452"/>
    <circle cx="15" cy="11" r="2.2" fill="#FFD452"/><circle cx="34" cy="13" r="1.8" fill="#FF7B29"/>`
  ),
  moon: obj(
    `<rect x="4" y="4" width="40" height="40" rx="10" fill="#29244D" stroke="${INK}" stroke-width="2.5"/>
    <path d="M26 11a11 11 0 1 0 11 15A9 9 0 0 1 26 11Z" fill="#FFE066" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M4 35c10-4 28-4 40 0v9H4Z" fill="#6F65A6" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="15" cy="39" r="2.4" fill="#463E73"/><circle cx="33" cy="14" r="2" fill="#8CF2FF"/>`
  ),
};

/** Custom chassis badges keyed by TankRoyaleId (ignores catalog.ts emojis). */
export const CHASSIS_ICONS: Record<TankRoyaleId, string> = {
  scout: obj(
    `<path d="M24 6 38 12v11c0 8.5-6 15-14 19-8-4-14-10.5-14-19V12Z" fill="#54682A" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="24,14 26.5,20 33,20.5 28,24.8 29.5,31 24,27.6 18.5,31 20,24.8 15,20.5 21.5,20" fill="#FFE066" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
  ),
  frosty: obj(
    `<path d="M24 6v36M8.4 15l31.2 18M39.6 15 8.4 33" stroke="#3B9FD1" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M24 6v36M8.4 15l31.2 18M39.6 15 8.4 33" stroke="#B5F4FF" stroke-width="2.2" stroke-linecap="round"/>
    <polygon points="24,15 32,20 32,28 24,33 16,28 16,20" fill="#7CE8FF" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
  ),
  blazer: obj(
    `<path d="M25 5c2 8 12 12 12 22a13 13 0 0 1-26 0c0-6 3.5-10.5 7-13.5-.4 4 1.5 6.5 3.5 7.5C21 14 23 9 25 5Z" fill="#E04B2B" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 20c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5.5 4-7.5 0 2 1 3 2 3.5Z" fill="#FFE066"/>`
  ),
  boing: obj(
    `<path d="M13 36h22M15 31h18M17 26h14" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="24" cy="17" r="11" fill="#3CC977" stroke="${INK}" stroke-width="2.6"/>
    <path d="M17 15a7 7 0 0 1 7-5" fill="none" stroke="#D2FFE5" stroke-width="2.6" stroke-linecap="round"/>`
  ),
  volt: obj(
    `<polygon points="24,4 40,13 40,35 24,44 8,35 8,13" fill="#216C8A" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="27,9 14,26 23,26 21,39 34,22 25,22" fill="#FFE066" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`
  ),
  nova: obj(
    `<polygon points="24,4 29,16 42,16 32,25 36,38 24,30 12,38 16,25 6,16 19,16" fill="#9E62E8" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="24" cy="23" r="6" fill="#FFE066" stroke="${INK}" stroke-width="2"/>`
  ),
};

/** Custom upgrade badges keyed by TankRoyaleUpgradeKey (ignores catalog.ts emojis). */
export const UPGRADE_ICONS: Record<TankRoyaleUpgradeKey, string> = {
  cannon: obj(
    `<g transform="translate(18 28) rotate(-28)">
      <rect x="-8" y="-7" width="30" height="14" rx="4" fill="#5B5F45" stroke="${INK}" stroke-width="2.5"/>
      <rect x="18" y="-9" width="7" height="18" rx="2.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.4"/>
    </g>
    <polygon points="36,10 38,14 43,13 39.5,17 42,21 37,19.5 34,23 34,18 29.5,16 34,14" fill="#FFE066" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`
  ),
  armor: obj(
    `<path d="M24 5 39 11v12c0 9.5-6.5 16.5-15 20-8.5-3.5-15-10.5-15-20V11Z" fill="#7D8C52" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 11 33 15v8c0 6-3.8 10.6-9 13.4-5.2-2.8-9-7.4-9-13.4v-8Z" fill="#B5CB7A" stroke="${INK}" stroke-width="2"/>
    <circle cx="15" cy="14.5" r="1.8" fill="${INK}"/><circle cx="33" cy="14.5" r="1.8" fill="${INK}"/>`
  ),
  engine: obj(
    `<path d="M24 6v7M24 35v7M6 24h7M35 24h7M11.3 11.3l5 5M31.7 31.7l5 5M36.7 11.3l-5 5M16.3 31.7l-5 5" stroke="${INK}" stroke-width="7.5" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="11.5" fill="#E07B1F" stroke="${INK}" stroke-width="2.8"/>
    <circle cx="24" cy="24" r="5" fill="#FFFCF2" stroke="${INK}" stroke-width="2.4"/>`
  ),
  radar: obj(
    `<circle cx="24" cy="24" r="17" fill="#2E4A36" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="10.5" fill="none" stroke="#B5CB7A" stroke-width="2" stroke-dasharray="4 3"/>
    <path d="M24 24 35 13" stroke="#FFE066" stroke-width="3" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="3" fill="#FFE066"/>
    <circle cx="32" cy="18" r="2.6" fill="#FF7A66"/>`
  ),
};

/** Custom expedition draft card icons keyed by ExpeditionCardKind (ignores catalog.ts emojis). */
export const EXPEDITION_CARD_ICONS: Record<ExpeditionCardKind, string> = {
  heal_40: obj(
    `<rect x="7" y="11" width="34" height="28" rx="6" fill="#46A65C" stroke="${INK}" stroke-width="2.6"/>
    <path d="M18 11V8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3" fill="none" stroke="${INK}" stroke-width="2.8"/>
    <path d="M24 18v14M17 25h14" stroke="#FFFCF2" stroke-width="5.2" stroke-linecap="round"/>`
  ),
  damage_15: obj(
    `<g transform="translate(24 24) rotate(-32)">
      <path d="M-12,-7 H6 C13,-7 18,-2 18,0 C18,2 13,7 6,7 H-12 Z" fill="#D94532" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="-4" y="-7" width="6" height="14" fill="#FFE066" stroke="${INK}" stroke-width="2"/>
    </g>
    <path d="M8 34l6-4M12 40l5-4" stroke="#E07B1F" stroke-width="3" stroke-linecap="round"/>`
  ),
  points_30: obj(
    `<path d="M12 11v13a12 12 0 0 0 24 0V11h-7v13a5 5 0 0 1-10 0V11Z" fill="#D94532" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="12" y="11" width="7" height="6" fill="#D9DEC4" stroke="${INK}" stroke-width="2"/>
    <rect x="29" y="11" width="7" height="6" fill="#D9DEC4" stroke="${INK}" stroke-width="2"/>
    <circle cx="24" cy="10" r="4.5" fill="#F5B82E" stroke="${INK}" stroke-width="2"/>`
  ),
  reset_cd: obj(
    `<path d="M36 25a12 12 0 1 1-4.5-9.5" fill="none" stroke="#216C8A" stroke-width="5" stroke-linecap="round"/>
    <polygon points="39,8 39,19 28,17" fill="#216C8A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="26,15 19,25 24,25 22,34 30,23 25,23" fill="#FFE066" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  ),
  max_hp_25: UPGRADE_ICONS.armor,
  fuel_boost: obj(
    `<rect x="6" y="20" width="36" height="16" rx="8" fill="#373B2A" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="15" cy="28" r="4" fill="#E07B1F" stroke="${INK}" stroke-width="2"/>
    <circle cx="24" cy="28" r="4" fill="#E07B1F" stroke="${INK}" stroke-width="2"/>
    <circle cx="33" cy="28" r="4" fill="#E07B1F" stroke="${INK}" stroke-width="2"/>
    <path d="M10 13h14M18 8h18" stroke="#E07B1F" stroke-width="3.2" stroke-linecap="round"/>`
  ),
};

/** Custom bespoke vector icons for EVERY weapon ID in catalog.ts (never uses w.icon emojis!). */
export const WEAPON_ICONS: Record<WeaponId, string> = {
  shell: obj(
    `<circle cx="22" cy="27" r="13.5" fill="#424834" stroke="${INK}" stroke-width="2.6"/>
    <rect x="25" y="11" width="7" height="6" rx="2" transform="rotate(32 28 14)" fill="#7D8060" stroke="${INK}" stroke-width="2.2"/>
    <path d="M31 12c3-3 5-3 7-1" fill="none" stroke="#B87A30" stroke-width="2.8" stroke-linecap="round"/>
    <polygon points="39,7 41,11 45,11 41.5,13.5 43,17.5 39,15 35,17.5 36.5,13.5 33,11 37,11" fill="#FFE066" stroke="${INK}" stroke-width="1.6"/>
    <path d="M14 23a8 8 0 0 1 5-6" fill="none" stroke="#A7AD8C" stroke-width="2.6" stroke-linecap="round"/>`
  ),
  triple: obj(
    `<g fill="#F08A2B" stroke="${INK}" stroke-width="2.3">
      <circle cx="13" cy="30" r="6.5"/>
      <circle cx="24" cy="18" r="7"/>
      <circle cx="35" cy="28" r="6.5"/>
    </g>
    <path d="M8 38l3-4M24 31v-5M39 36l-3-4" stroke="#FFE066" stroke-width="3" stroke-linecap="round"/>
    <circle cx="22" cy="15.5" r="2.2" fill="#FFF3C4"/>`
  ),
  bouncer: obj(
    `<path d="M6 39c5-12 12-12 17-2 5-11 12-15 19-16" fill="none" stroke="#54682A" stroke-width="2.6" stroke-dasharray="3.5 3.5" stroke-linecap="round"/>
    <circle cx="28" cy="19" r="11.5" fill="#46B864" stroke="${INK}" stroke-width="2.6"/>
    <path d="M19 14c5 4 12 4 18 0M19 24c5-4 12-4 18 0" fill="none" stroke="#FFF8D6" stroke-width="2.4" stroke-linecap="round"/>`
  ),
  cluster: obj(
    `<circle cx="24" cy="16" r="8" fill="#D9455B" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="12" cy="33" r="5.5" fill="#FF7B54" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="24" cy="36" r="5.5" fill="#FFE066" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="36" cy="33" r="5.5" fill="#FF7B54" stroke="${INK}" stroke-width="2.2"/>
    <path d="M19 22l-5 6M24 24v6M29 22l5 6" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`
  ),
  roller: obj(
    `<circle cx="24" cy="24" r="15" fill="#639E9B" stroke="${INK}" stroke-width="2.6"/>
    <path d="M24 6v5M24 37v5M6 24h5M37 24h5M11 11l4 4M33 33l4 4M37 11l-4 4M15 33l-4 4" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="7" fill="#DDF5F2" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="24" cy="24" r="2.6" fill="${INK}"/>`
  ),
  frost_nova: obj(
    `<path d="M24 6v36M8.4 15l31.2 18M39.6 15 8.4 33" stroke="#3FA8D9" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M24 6v36M8.4 15l31.2 18M39.6 15 8.4 33" stroke="#D9FAFF" stroke-width="2.4" stroke-linecap="round"/>
    <polygon points="24,14 33,19 33,29 24,34 15,29 15,19" fill="#7CE8FF" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
  ),
  icicle_rain: obj(
    `<path d="M11 19a7 7 0 0 1 6-8 8.5 8.5 0 0 1 15 1 6.5 6.5 0 0 1 5 11H11a6 6 0 0 1 0-4Z" fill="#CFEAF8" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="14,25 18,25 16,38" fill="#7CE8FF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="22,25 27,25 24.5,42" fill="#B5F4FF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="31,25 35,25 33,38" fill="#7CE8FF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`
  ),
  rocket_barrage: obj(
    `<g transform="translate(18 22) rotate(-38)">
      <path d="M-9,-4 H6 L13,0 L6,4 H-9 Z" fill="#E04B2B" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="-9,-4 -14,-7 -11,0 -14,7 -9,4" fill="#FFE066" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>
    <g transform="translate(30 30) rotate(-38)">
      <path d="M-9,-4 H6 L13,0 L6,4 H-9 Z" fill="#F08A2B" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="-9,-4 -14,-7 -11,0 -14,7 -9,4" fill="#FFE066" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>`
  ),
  lava_napalm: obj(
    `<path d="M24 7c5 8 11 13 11 20a11 11 0 0 1-22 0c0-7 6-12 11-20Z" fill="#E04B2B" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M24 18c3 4 5.5 6.5 5.5 10a5.5 5.5 0 0 1-11 0c0-3.5 2.5-6 5.5-10Z" fill="#FFE066"/>
    <path d="M7 40h34" stroke="#E07B1F" stroke-width="4" stroke-linecap="round"/>`
  ),
  super_bouncer: obj(
    `<circle cx="24" cy="22" r="14" fill="#32C77A" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="22" r="7.5" fill="#B5F7CF" stroke="${INK}" stroke-width="2"/>
    <polygon points="24,16 26,20 30,20.5 27,23.5 27.8,27.5 24,25.4 20.2,27.5 21,23.5 18,20.5 22,20" fill="#FFE066" stroke="${INK}" stroke-width="1.4"/>
    <path d="M12 41h24" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`
  ),
  hopping_mines: obj(
    `<path d="M24 7v34M7 24h34M12 12l24 24M36 12 12 36" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/>
    <circle cx="24" cy="24" r="11.5" fill="#6D4B9E" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="24" cy="24" r="4.5" fill="#FF5E6C" stroke="#FFF2C6" stroke-width="1.8"/>`
  ),
  plasma_laser: obj(
    `<line x1="6" y1="36" x2="42" y2="12" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <line x1="6" y1="36" x2="42" y2="12" stroke="#3CF4FF" stroke-width="5.5" stroke-linecap="round"/>
    <line x1="6" y1="36" x2="42" y2="12" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="36" cy="16" r="6" fill="none" stroke="#FFE066" stroke-width="2.4"/>`
  ),
  shock_pulse: obj(
    `<circle cx="24" cy="24" r="16" fill="none" stroke="#E09B1F" stroke-width="3" stroke-dasharray="6 4"/>
    <circle cx="24" cy="24" r="10.5" fill="#2E4A5C" stroke="${INK}" stroke-width="2.4"/>
    <polygon points="26,11 17,25 24,25 22,37 31,23 24,23" fill="#FFE066" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/>`
  ),
  sky_strike: obj(
    `<ellipse cx="24" cy="38" rx="14" ry="4.5" fill="none" stroke="#E07B1F" stroke-width="2.8"/>
    <g fill="#F5B82E" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round">
      <polygon points="14,8 19,8 19,21 16.5,27 14,21"/>
      <polygon points="21.5,6 26.5,6 26.5,24 24,31 21.5,24"/>
      <polygon points="29,8 34,8 34,21 31.5,27 29,21"/>
    </g>`
  ),
  mega_nova: obj(
    `<polygon points="24,3 29.5,14.5 42,11 35,22 45,29 33,33 35,44 24,37 13,44 15,33 3,29 13,22 6,11 18.5,14.5" fill="#D952BF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="24" cy="24" r="8" fill="#FFE066" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="21.5" cy="21.5" r="2.5" fill="#FFFFFF"/>`
  ),
};

/** Hub card illustration: chunky riveted olive/amber tin-toy tank firing over a sunny canyon. */
export function renderTankRoyaleCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <clipPath id="trCard-clip"><rect width="360" height="220" rx="28"/></clipPath>
      <linearGradient id="trCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6BBCE8"/>
        <stop offset="56%" stop-color="#C5E9F5"/>
        <stop offset="100%" stop-color="#F2EBD4"/>
      </linearGradient>
      <linearGradient id="trCard-soil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#9A7148"/>
        <stop offset="100%" stop-color="#634226"/>
      </linearGradient>
    </defs>

    <g clip-path="url(#trCard-clip)">
      <!-- Sunlit morning tin-toy sky -->
      <rect width="360" height="220" fill="url(#trCard-sky)"/>

      <!-- Warm toy sun + fluffy outlined clouds -->
      <circle cx="302" cy="46" r="23" fill="#FFD966" stroke="#C98A1A" stroke-width="3"/>
      <g fill="#FFFCF2" stroke="#6E8BA0" stroke-width="2.5" stroke-linejoin="round">
        <path d="M36 52a12 12 0 0 1 11-12 15 15 0 0 1 28-2 11 11 0 0 1 8 18H44a10 10 0 0 1-8-4Z"/>
        <path d="M188 38a9 9 0 0 1 8-9 12 12 0 0 1 22-1 9 9 0 0 1 6 14h-30a7 7 0 0 1-6-4Z"/>
      </g>

      <!-- Layered back hills -->
      <path d="M0 144 Q82 102 174 134 T360 124 L360 220 L0 220 Z" fill="#8BB86D" stroke="#4D7336" stroke-width="3"/>
      <path d="M0 156 Q96 128 192 156 T360 142 L360 220 L0 220 Z" fill="#6F9D51" stroke="#3D5E29" stroke-width="3"/>

      <!-- Foreground destructible canyon hills -->
      <path d="M0 162 Q68 136 138 166 Q188 190 242 156 Q304 128 360 158 L360 220 L0 220 Z" fill="url(#trCard-soil)"/>
      <path d="M0 162 Q68 136 138 166 Q188 190 242 156 Q304 128 360 158" fill="none" stroke="#76A844" stroke-width="13" stroke-linecap="round"/>
      <path d="M0 162 Q68 136 138 166 Q188 190 242 156 Q304 128 360 158" fill="none" stroke="#2F3320" stroke-width="3.2" stroke-linecap="round"/>

      <!-- Dotted artillery arc from hero muzzle toward rival hill -->
      <path d="M126 122 Q196 34 274 114" fill="none" stroke="#242818" stroke-width="7" stroke-dasharray="3 12" stroke-linecap="round" opacity="0.5"/>
      <path d="M126 122 Q196 34 274 114" fill="none" stroke="#FFF4C2" stroke-width="4" stroke-dasharray="3 12" stroke-linecap="round"/>

      <!-- Flying riveted brass shell -->
      <g transform="translate(212 68) rotate(22)">
        <ellipse cx="0" cy="0" rx="11" ry="8" fill="#E07B1F" stroke="#242818" stroke-width="2.8"/>
        <ellipse cx="-2" cy="-2.5" rx="4.5" ry="2.2" fill="#FFE6A3"/>
      </g>

      <!-- Comic starburst impact above rival hill -->
      <g transform="translate(278 114)">
        <polygon points="0,-28 8,-10 25,-16 14,0 27,13 9,11 4,26 -7,11 -25,15 -14,0 -23,-15 -6,-10" fill="#E07B1F" stroke="#242818" stroke-width="2.8" stroke-linejoin="round"/>
        <polygon points="0,-16 5,-5 15,-8 8,1 14,8 4,6 2,15 -4,6 -13,8 -7,0 -12,-8 -3,-5" fill="#FFE066"/>
      </g>

      <!-- Hero Riveted Olive & Amber Tin-Toy Tank (Left Hill) -->
      <g transform="translate(88 148) rotate(-6)">
        <!-- Wind-up brass key poking out the back -->
        <g transform="translate(-36 -11)">
          <line x1="0" y1="0" x2="8" y2="0" stroke="#242818" stroke-width="4" stroke-linecap="round"/>
          <circle cx="-5" cy="-5" r="5" fill="#F2B33D" stroke="#242818" stroke-width="2.5"/>
          <circle cx="-5" cy="5" r="5" fill="#F2B33D" stroke="#242818" stroke-width="2.5"/>
        </g>
        <!-- Elevated cannon barrel -->
        <g transform="translate(2 -16) rotate(-28)">
          <rect x="4" y="-6" width="38" height="12" rx="4" fill="#4C5239" stroke="#242818" stroke-width="3"/>
          <rect x="35" y="-8" width="10" height="16" rx="3" fill="#E07B1F" stroke="#242818" stroke-width="2.8"/>
        </g>
        <!-- Riveted turret dome -->
        <path d="M-21 -18 A21 21 0 0 1 21 -18 Z" fill="#54682A" stroke="#242818" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="8" cy="-26" r="4.5" fill="#FFE6A3" stroke="#242818" stroke-width="2"/>
        <!-- Stamped hull plate with hazard stripe & corner rivets -->
        <polygon points="-35,-4 -27,-20 27,-20 35,-4" fill="#738D3D" stroke="#242818" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-24" y="-14.5" width="48" height="5.5" rx="2.5" fill="#E07B1F"/>
        <circle cx="-25" cy="-7" r="1.8" fill="#242818"/>
        <circle cx="25" cy="-7" r="1.8" fill="#242818"/>
        <circle cx="-22" cy="-16.5" r="1.6" fill="#242818"/>
        <circle cx="22" cy="-16.5" r="1.6" fill="#242818"/>
        <!-- Treads + steel road wheels -->
        <rect x="-37" y="-6" width="74" height="18" rx="9" fill="#2E3224" stroke="#181B12" stroke-width="3"/>
        <circle cx="-24" cy="3" r="4.8" fill="#A5AB89" stroke="#181B12" stroke-width="1.8"/>
        <circle cx="-12" cy="3" r="4.8" fill="#A5AB89" stroke="#181B12" stroke-width="1.8"/>
        <circle cx="0" cy="3" r="4.8" fill="#A5AB89" stroke="#181B12" stroke-width="1.8"/>
        <circle cx="12" cy="3" r="4.8" fill="#A5AB89" stroke="#181B12" stroke-width="1.8"/>
        <circle cx="24" cy="3" r="4.8" fill="#A5AB89" stroke="#181B12" stroke-width="1.8"/>
      </g>

      <!-- Rival Terracotta Tin-Toy Tank (Right Hill) -->
      <g transform="translate(284 148) scale(0.75) rotate(8)">
        <g transform="translate(0 -16) rotate(-152)">
          <rect x="4" y="-5.5" width="34" height="11" rx="4" fill="#4C5239" stroke="#242818" stroke-width="3"/>
          <rect x="31" y="-7" width="8" height="14" rx="2.5" fill="#F2B33D" stroke="#242818" stroke-width="2.6"/>
        </g>
        <path d="M-19 -17 A19 19 0 0 1 19 -17 Z" fill="#B53827" stroke="#242818" stroke-width="3"/>
        <polygon points="-31,-4 -23,-19 23,-19 31,-4" fill="#D94B38" stroke="#242818" stroke-width="3" stroke-linejoin="round"/>
        <rect x="-20" y="-14" width="40" height="4.5" rx="2" fill="#FFE066"/>
        <rect x="-33" y="-6" width="66" height="16" rx="8" fill="#2E3224" stroke="#181B12" stroke-width="3"/>
        <circle cx="-20" cy="2" r="4.2" fill="#A5AB89"/>
        <circle cx="0" cy="2" r="4.2" fill="#A5AB89"/>
        <circle cx="20" cy="2" r="4.2" fill="#A5AB89"/>
      </g>
    </g>
  </svg>`;
}
