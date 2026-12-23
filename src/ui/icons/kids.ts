import type { ShelfId } from '../categories';

const COG_TEETH =
  'M13.5 6 L13.6 2.2 L18.4 2.2 L18.5 6 L21.3 7.1 L24.1 4.6 L27.4 7.9 L24.9 10.7 L26 13.5 L29.8 13.6 L29.8 18.4 L26 18.5 L24.9 21.3 L27.4 24.1 L24.1 27.4 L21.3 24.9 L18.5 26 L18.4 29.8 L13.6 29.8 L13.5 26 L10.7 24.9 L7.9 27.4 L4.6 24.1 L7.1 21.3 L6 18.5 L2.2 18.4 L2.2 13.6 L6 13.5 L7.1 10.7 L4.6 7.9 L7.9 4.6 L10.7 7.1 Z';

const SPEAKER =
  '<path d="M4 12.2 C4 11 4.9 10.2 6 10.2 H10 L16.4 5.2 C17.6 4.3 19 5 19 6.5 V25.5 C19 27 17.6 27.7 16.4 26.8 L10 21.8 H6 C4.9 21.8 4 21 4 19.8 Z" fill="currentColor"/>';

const STAR = 'M16 4 L19.8 11.8 L28.4 13 L22.1 19 L23.6 27.5 L16 23.4 L8.4 27.5 L9.9 19 L3.6 13 L12.2 11.8 Z';

/** Shell controls, drawn on a 32 unit grid. */
export const KIDS_ICONS = {
  sun: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16.0 1.0 L20.0 6.4 L26.6 5.4 L25.6 12.0 L31.0 16.0 L25.6 20.0 L26.6 26.6 L20.0 25.6 L16.0 31.0 L12.0 25.6 L5.4 26.6 L6.4 20.0 L1.0 16.0 L6.4 12.0 L5.4 5.4 L12.0 6.4 Z" fill="#FF9F1C" stroke="#8A5200" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="8" fill="#FFD54A"/>
    <path d="M12.6 17.8 Q16 21.4 19.4 17.8" fill="none" stroke="#8A5200" stroke-width="1.9" stroke-linecap="round"/>
    <g fill="#8A5200"><circle cx="13" cy="14.2" r="1.4"/><circle cx="19" cy="14.2" r="1.4"/></g>
  </svg>`,

  moon: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M19.8 3.2 C11.6 2 4 8 4 16.3 C4 23.6 9.8 29 16.6 29 C21.6 29 25.8 26.3 27.8 22.2 C19.4 23.6 13.6 18 13.9 11.6 C14 8 16.2 4.9 19.8 3.2 Z" fill="#FFE7A3" stroke="#B98A2C" stroke-width="2" stroke-linejoin="round"/>
    <path d="M9.6 18.6 Q11 20.4 13 19.6" fill="none" stroke="#7A5510" stroke-width="1.7" stroke-linecap="round"/>
    <path d="M24.2 5.4 L25.6 8.6 L29 9 L26.4 11.3 L27.2 14.6 L24.2 12.8 L21.2 14.6 L22 11.3 L19.4 9 L22.8 8.6 Z" fill="#FFC94D" stroke="#B98A2C" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  soundOn: `<svg viewBox="0 0 32 32" aria-hidden="true">
    ${SPEAKER}
    <path d="M22.4 11.6 Q25.2 16 22.4 20.4 M26 7.6 Q31.2 16 26 24.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  soundOff: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <g opacity="0.55">${SPEAKER}</g>
    <path d="M22.6 12.4 L29.2 19.6 M29.2 12.4 L22.6 19.6" fill="none" stroke="var(--kp-off, #C43D3D)" stroke-width="3.4" stroke-linecap="round"/>
  </svg>`,

  cog: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="${COG_TEETH} M16 11 A5 5 0 1 0 16 21 A5 5 0 1 0 16 11 Z" fill="currentColor" fill-rule="evenodd" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,

  cross: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 9 L23 23 M23 9 L9 23" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round"/>
  </svg>`,

  play: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M10.5 6.8 L25.4 16 L10.5 25.2 Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>
  </svg>`,

  star: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="${STAR}" fill="#FFC833" stroke="#9A6200" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`,

  gift: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 9.5 C10 9.5 6.6 7.6 7.6 4.6 C8.8 1.4 14 3 16 8.6 C18 3 23.2 1.4 24.4 4.6 C25.4 7.6 22 9.5 16 9.5 Z M4 9 H28 A1.6 1.6 0 0 1 29.6 10.6 V15 H27.6 V27 A2.4 2.4 0 0 1 25.2 29.4 H6.8 A2.4 2.4 0 0 1 4.4 27 V15 H2.4 V10.6 A1.6 1.6 0 0 1 4 9 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>
    <path d="M5.4 14 H26.6 V26.6 A1.8 1.8 0 0 1 24.8 28.4 H7.2 A1.8 1.8 0 0 1 5.4 26.6 Z" fill="#EF5B5B" stroke="#8E2430" stroke-width="2" stroke-linejoin="round"/>
    <rect x="3.4" y="9.4" width="25.2" height="5.6" rx="1.6" fill="#F77C74" stroke="#8E2430" stroke-width="2"/>
    <path d="M13.4 9.4 H18.6 V28.4 H13.4 Z" fill="#FFD04A" stroke="#8E2430" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M16 9 C11 9 8 7.6 8.6 5.2 C9.4 2.6 14.2 3.8 16 9 C17.8 3.8 22.6 2.6 23.4 5.2 C24 7.6 21 9 16 9 Z" fill="#FFD04A" stroke="#8E2430" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,
};

/** The app mark: toy blocks around a Play block. Same coordinates as public/icon.svg. */
export const BRAND_MARK = `<svg viewBox="84 82 344 344" aria-hidden="true">
  <g stroke="#23324A" stroke-width="15" stroke-linejoin="round">
  <g transform="rotate(-11 176 170)"><rect x="109" y="103" width="134" height="146" rx="30" fill="#B93A40" stroke="none"/><rect x="109" y="103" width="134" height="128" rx="30" fill="#EF5B5B" stroke="none"/><rect x="109" y="103" width="134" height="146" rx="30" fill="none"/></g>
  <g transform="rotate(9 338 174)"><rect x="271" y="107" width="134" height="146" rx="30" fill="#BE8408" stroke="none"/><rect x="271" y="107" width="134" height="128" rx="30" fill="#F5B727" stroke="none"/><rect x="271" y="107" width="134" height="146" rx="30" fill="none"/></g>
  <g transform="rotate(8 172 336)"><rect x="105" y="269" width="134" height="146" rx="30" fill="#1F6CB2" stroke="none"/><rect x="105" y="269" width="134" height="128" rx="30" fill="#3898EC" stroke="none"/><rect x="105" y="269" width="134" height="146" rx="30" fill="none"/></g>
  <g transform="rotate(-10 337 338)"><rect x="270" y="271" width="134" height="146" rx="30" fill="#1F7F43" stroke="none"/><rect x="270" y="271" width="134" height="128" rx="30" fill="#34B368" stroke="none"/><rect x="270" y="271" width="134" height="146" rx="30" fill="none"/></g>
  <rect x="168" y="166" width="176" height="186" rx="40" fill="#D8C39A" stroke="none"/>
  <rect x="168" y="166" width="176" height="168" rx="40" fill="#FFFFFF" stroke="none"/>
  <rect x="168" y="166" width="176" height="186" rx="40" fill="none"/></g>
  <path d="M237 212 L296 250 L237 288 Z" fill="#23324A" stroke="#23324A" stroke-width="24" stroke-linejoin="round"/>
</svg>`;

/** Shelf emblems on a 48 unit grid. The dark outline comes from the surface they sit on. */
export const SHELF_EMBLEMS: Record<ShelfId, string> = {
  action: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <g transform="rotate(24 24 24)" stroke="#23324A" stroke-width="2.2" stroke-linejoin="round">
      <path d="M18.6 35 L24 47 L29.4 35 Z" fill="#FFC833"/>
      <path d="M15.4 21 C9.6 24.4 7.4 29.4 7.8 36 L16.4 32 Z M32.6 21 C38.4 24.4 40.6 29.4 40.2 36 L31.6 32 Z" fill="#EF5B5B"/>
      <path d="M24 2 C31.6 8 35.4 18.4 33 34.6 H15 C12.6 18.4 16.4 8 24 2 Z" fill="#FFFFFF"/>
      <path d="M14.4 25.2 H18.8 V29.9 H23.4 V25.2 H28.2 V29.9 H33.5 L33 34.6 H28.2 V29.9 H23.4 V34.6 H18.8 V29.9 H14.5 Z" fill="#23324A" stroke-width="0.8"/>
      <path d="M24 2 C27.6 4.8 30.4 8.6 32 13 H16 C17.6 8.6 20.4 4.8 24 2 Z" fill="#EF5B5B"/>
      <circle cx="24" cy="18.6" r="3.9" fill="#7CC8F8"/>
    </g>
  </svg>`,

  puzzle: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <g stroke="#23324A" stroke-width="2.2" stroke-linejoin="round">
      <rect x="3" y="25.4" width="20" height="20" rx="3.4" fill="#EF5B5B"/>
      <rect x="25" y="25.4" width="20" height="20" rx="3.4" fill="#34B368"/>
      <rect x="14" y="3.6" width="20" height="20" rx="3.4" fill="#FFC833" transform="rotate(-8 24 13.6)"/>
    </g>
    <circle cx="13" cy="35.4" r="5" fill="#FFFFFF"/>
    <path d="M35 29.8 L40.6 40 H29.4 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
    <rect x="19.4" y="9" width="9.2" height="9.2" rx="1.2" fill="#FFFFFF" transform="rotate(-8 24 13.6)"/>
  </svg>`,

  art: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M22 9.6 C33.6 8.4 43.4 15 43.6 25.4 C43.8 32.4 38.6 34.4 34.2 33.4 C30.4 32.6 28.8 35 30.2 38 C31.6 41.4 28.6 44.2 23.6 44 C12.2 43.6 4 36.2 4 26.6 C4 17.4 11.4 10.6 22 9.6 Z" fill="#F6DDB0" stroke="#23324A" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="12.6" cy="26" r="3.7" fill="#EF5B5B"/>
    <circle cx="16.8" cy="35.4" r="3.7" fill="#3898EC"/>
    <circle cx="35.4" cy="25.6" r="3.7" fill="#34B368"/>
    <g transform="rotate(38 26 20)" stroke="#23324A" stroke-width="2.2" stroke-linejoin="round">
      <path d="M21 8.4 L24.2 0.8 C24.8 -0.6 27.2 -0.6 27.8 0.8 L31 8.4 Z" fill="#EF5B5B"/>
      <rect x="20.4" y="8.4" width="11.2" height="25" rx="2.4" fill="#EF5B5B"/>
      <path d="M20.4 14 H31.6 V28 H20.4 Z" fill="#FFFFFF"/>
    </g>
  </svg>`,

  world: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <g fill="none" stroke="#23324A" stroke-linecap="round" stroke-linejoin="round">
      <path d="M35.6 4.4 C46.6 12.4 46.4 31 33.4 37.4 C29.6 39.3 25.6 39.8 21.6 39" stroke-width="6.4"/>
      <path d="M35.6 4.4 C46.6 12.4 46.4 31 33.4 37.4 C29.6 39.3 25.6 39.8 21.6 39" stroke="#FFC833" stroke-width="2.4"/>
      <path d="M14.4 45.4 C14.4 42.4 18 40.6 24.6 40.6 C31.2 40.6 34.8 42.4 34.8 45.4 Z" fill="#FFC833" stroke-width="2.2"/>
      <circle cx="21" cy="19.6" r="17" fill="#3898EC" stroke-width="2.2"/>
    </g>
    <g fill="#B9F0A6">
      <path d="M21 19.4 C26 19.4 30 24 29.4 28 C28.9 31.4 25 31 21 31 C17 31 13.1 31.4 12.6 28 C12 24 16 19.4 21 19.4 Z"/>
      <ellipse cx="10.6" cy="18.2" rx="3" ry="4" transform="rotate(-28 10.6 18.2)"/>
      <ellipse cx="17" cy="11.6" rx="3.1" ry="4.3" transform="rotate(-8 17 11.6)"/>
      <ellipse cx="25" cy="11.6" rx="3.1" ry="4.3" transform="rotate(8 25 11.6)"/>
      <ellipse cx="31.4" cy="18.2" rx="3" ry="4" transform="rotate(28 31.4 18.2)"/>
    </g>
  </svg>`,
};

/** Studio tools that stand beside the Art Studio pictures, one per picture. */
export const ART_TOOLS = [
  `<svg viewBox="0 0 64 72" aria-hidden="true">
  <g stroke="#23324A" stroke-width="2.4" stroke-linejoin="round">
    <path d="M37.6 37 L47.4 9 L54.2 11.4 L44.6 39.4 Z" fill="#DFA967"/>
    <path d="M46.2 12.4 C46 6.6 50.6 5.6 54 1.6 C57.2 6 58.4 10.8 54.6 15.4 Z" fill="#EF5B5B"/>
    <path d="M8 36 H56 L53 65.6 A4.6 4.6 0 0 1 48.4 69.8 H15.6 A4.6 4.6 0 0 1 11 65.6 Z" fill="#FFFFFF"/>
    <path d="M6 30.6 A3 3 0 0 1 9 27.6 H55 A3 3 0 0 1 58 30.6 V37 A3 3 0 0 1 55 40 H50.6 V49 A3.8 3.8 0 0 1 43 49 V40 H33 V54.6 A4 4 0 0 1 25 54.6 V40 H9 A3 3 0 0 1 6 37 Z" fill="#3898EC"/>
  </g>
</svg>`,
  `<svg viewBox="0 0 64 72" aria-hidden="true">
  <g stroke="#23324A" stroke-width="2.4" stroke-linejoin="round">
    <path d="M12 44 L9 17 L13.6 6 L21 15.8 L25 44 Z" fill="#EF5B5B"/>
    <path d="M25 44 L25.6 13 L32 2 L38.4 13 L39 44 Z" fill="#FFC833"/>
    <path d="M39 44 L44.4 18 L52 8.4 L56.4 19.6 L52 44 Z" fill="#34B368"/>
    <path d="M7.4 36 H56.6 L52 66.4 A4 4 0 0 1 48 69.8 H16 A4 4 0 0 1 12 66.4 Z" fill="#3898EC"/>
  </g>
  <path d="M16.6 48 H47.4 L46.2 56 H17.8 Z" fill="#FFFFFF"/>
</svg>`,
];
