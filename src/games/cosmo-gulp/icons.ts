import type {
  CosmoGulpBurstId,
  CosmoGulpPilotId,
  CosmoGulpRingId,
  CosmoGulpTrailId,
  CosmoGulpVortexId,
} from './types';

/**
 * Custom geometric SVG icon suite for Cosmo Gulp.
 * Motif: Toy Observatory and Brass Porthole.
 * Every icon uses crisp filled silhouettes with dark outlines and zero emojis
 * or Unicode symbol substitutes.
 */

const OUTLINE = '#142D30';

export function renderCosmoGulpCardArtSvg(): string {
  const O = OUTLINE;
  return `<svg viewBox="0 0 240 160" aria-hidden="true">
    <defs>
      <clipPath id="cgCard-frame"><rect width="240" height="160" rx="22"/></clipPath>
      <clipPath id="cgCard-mouth">
        <path d="M0 0 H240 V104 H184 A66 34 0 0 1 52 104 H0 Z"/>
      </clipPath>
      <radialGradient id="cgCard-pit" cx="50%" cy="66%" r="62%">
        <stop offset="0%" stop-color="#050812"/>
        <stop offset="62%" stop-color="#081524"/>
        <stop offset="100%" stop-color="#14545E"/>
      </radialGradient>
    </defs>
    <g clip-path="url(#cgCard-frame)">
      <rect width="240" height="160" fill="#8CC97B"/>
      <rect width="240" height="46" fill="#9BD6F2"/>
      <rect y="62" width="240" height="90" fill="#D9D2C0"/>
      <rect y="132" width="240" height="28" fill="#5C6672"/>
      <path d="M8 146 H36 M62 146 H90 M150 146 H178 M204 146 H232" stroke="#FFF3D1" stroke-width="3.4" stroke-linecap="round"/>

      <g stroke="${O}" stroke-width="1.8" stroke-linejoin="round">
        <rect x="8" y="32" width="36" height="34" rx="2" fill="#F7ECD7"/>
        <path d="M4 34 L26 16 L48 34 Z" fill="#E36B54"/>
        <rect x="14" y="42" width="10" height="10" fill="#8ED6F8"/>
        <rect x="30" y="48" width="9" height="18" fill="#4A94C7"/>
        <rect x="52" y="20" width="28" height="46" rx="2" fill="#4A94C7"/>
        <path d="M58 28 H74 M58 38 H74 M58 48 H74" stroke="#FFF3D1" stroke-width="4"/>
        <rect x="160" y="28" width="30" height="38" rx="2" fill="#F0C14B"/>
        <path d="M156 30 L175 12 L194 30 Z" fill="#5AB079"/>
        <circle cx="175" cy="40" r="7" fill="#FFF3D1"/>
        <path d="M175 36 V40 L178 42" fill="none"/>
        <rect x="196" y="40" width="36" height="26" rx="2" fill="#E36B54"/>
        <path d="M196 40 H232 L228 50 H200 Z" fill="#FFF3D1"/>
        <rect x="208" y="52" width="12" height="14" fill="#2A4858"/>
      </g>

      <!-- Pit: dark edge, cream lip, deep inside -->
      <ellipse cx="118" cy="104" rx="76" ry="41" fill="#0A2E36"/>
      <ellipse cx="118" cy="104" rx="71" ry="37.5" fill="#FFF3D1"/>
      <ellipse cx="118" cy="104" rx="66" ry="34" fill="url(#cgCard-pit)"/>
      <g fill="#FFF3D1">
        <circle cx="96" cy="112" r="1.4"/><circle cx="132" cy="122" r="1.8"/><circle cx="148" cy="106" r="1"/>
        <circle cx="112" cy="126" r="1"/><circle cx="84" cy="102" r="0.9"/>
      </g>
      <path d="M92 116 C104 100 138 100 142 112 C136 124 112 124 108 114" fill="none" stroke="#2CA8AE" stroke-width="2" stroke-linecap="round" opacity="0.6"/>

      <!-- Tiny alien on the far rim -->
      <g transform="translate(118 62)" stroke="${O}" stroke-width="1.8">
        <path d="M-5 -10 L-8 -17 M5 -10 L8 -17" stroke-linecap="round"/>
        <circle cx="-8" cy="-18" r="2.4" fill="#F2B738"/>
        <circle cx="8" cy="-18" r="2.4" fill="#F2B738"/>
        <rect x="-9" y="-11" width="18" height="15" rx="7" fill="#52C46E"/>
        <circle cx="-3.4" cy="-4" r="1.7" fill="${O}" stroke="none"/>
        <circle cx="3.4" cy="-4" r="1.7" fill="${O}" stroke="none"/>
        <rect x="-11" y="3" width="22" height="6" rx="3" fill="#D95D24"/>
      </g>

      <!-- Red car and striped lamp going in; the lip cuts off what is below ground -->
      <g clip-path="url(#cgCard-mouth)">
        <g transform="translate(83 98) rotate(34)" stroke="${O}" stroke-width="2" stroke-linejoin="round">
          <path d="M-25 2 L-18 -2 L-11 -14 H10 L18 -2 L26 1 Q29 2 29 6 V13 H-27 V6 Q-27 3 -25 2 Z" fill="#E64A3B"/>
          <path d="M-9 -11 H-2 V-2 H-14 Z M2 -11 H8 L13 -2 H2 Z" fill="#CFEFF8" stroke-width="1.5"/>
          <circle cx="-15" cy="13" r="7" fill="#22363A"/><circle cx="15" cy="13" r="7" fill="#22363A"/>
          <circle cx="-15" cy="13" r="2.6" fill="#E8F2F0" stroke="none"/><circle cx="15" cy="13" r="2.6" fill="#E8F2F0" stroke="none"/>
          <circle cx="24" cy="6" r="2.4" fill="#FFE066" stroke-width="1.2"/>
        </g>
        <g transform="translate(160 100) rotate(-32)" stroke="${O}" stroke-width="2">
          <rect x="-4" y="-48" width="8" height="70" rx="3" fill="#FFF8E8"/>
          <path d="M-4 -34 L4 -38 V-30 L-4 -26 Z M-4 -16 L4 -20 V-12 L-4 -8 Z M-4 2 L4 -2 V6 L-4 10 Z" fill="#E64A3B" stroke="none"/>
          <path d="M-10 -48 H10 L7 -60 H-7 Z" fill="#FFE47A" stroke-linejoin="round"/>
          <rect x="-8" y="-65" width="16" height="6" rx="3" fill="#2A4858"/>
        </g>
      </g>
    </g>
  </svg>`;
}

export const CG_ICONS = {
  back: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M19.5 6 L8.5 16 L19.5 26 L23 22.4 L16 16 L23 9.6 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  soundOn: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M21 11.5 A6.5 6.5 0 0 1 21 20.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M25 8 A11 11 0 0 1 25 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,

  soundOff: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 12 H10 L17 6 V26 L10 20 H5 Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M21 12 L28 20 M28 12 L21 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  musicOn: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M12 22 V8 L25 5 V19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="9" cy="22.5" r="4" fill="currentColor"/>
    <circle cx="22" cy="19.5" r="4" fill="currentColor"/>
  </svg>`,

  musicOff: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M12 22 V8 L25 5 V19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>
    <circle cx="9" cy="22.5" r="4" fill="currentColor" opacity="0.55"/>
    <circle cx="22" cy="19.5" r="4" fill="currentColor" opacity="0.55"/>
    <path d="M5 6 L27 26" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  pause: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="7" y="6" width="6.5" height="20" rx="2.5" fill="currentColor"/>
    <rect x="18.5" y="6" width="6.5" height="20" rx="2.5" fill="currentColor"/>
  </svg>`,

  play: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 6 L26 16 L9 26 Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,

  replay: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M24 16 A8 8 0 1 1 21.4 10.1" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
    <polygon points="21,4 27,11 18,12" fill="currentColor"/>
  </svg>`,

  next: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M12 6 L23 16 L12 26 L8.5 22.4 L15.5 16 L8.5 9.6 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  skip: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M6 7 L19 16 L6 25 Z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
    <rect x="21.5" y="7" width="4.5" height="18" rx="2" fill="currentColor"/>
  </svg>`,

  close: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M8.5 8.5 L23.5 23.5 M23.5 8.5 L8.5 23.5" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/>
  </svg>`,

  lock: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M10 14 V10.5 A6 6 0 0 1 22 10.5 V14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    <rect x="6.5" y="13.5" width="19" height="14" rx="3.5" fill="currentColor"/>
    <circle cx="16" cy="20.5" r="2.3" fill="#FFFFFF" opacity="0.9"/>
  </svg>`,

  check: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M6.5 16.5 L13 23 L25.5 9" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  star: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,3.5 19.8,11.4 28.5,12.5 22.1,18.6 23.7,27.2 16,23.1 8.3,27.2 9.9,18.6 3.5,12.5 12.2,11.4" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 7.8 L17.9 11.7 L22.2 12.3" fill="none" stroke="#FFF6C4" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  starHollow: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,4 19.6,11.6 28,12.6 21.8,18.4 23.4,26.8 16,22.8 8.6,26.8 10.2,18.4 4,12.6 12.4,11.6" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  coin: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="12.5" fill="#D49B2A" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="16" cy="16" r="9.2" fill="#F5C84C" stroke="#9B6C0F" stroke-width="1.4"/>
    <polygon points="16,10.2 17.8,13.9 21.8,14.5 18.9,17.3 19.6,21.2 16,19.3 12.4,21.2 13.1,17.3 10.2,14.5 14.2,13.9" fill="#FFF4C2" stroke="#9B6C0F" stroke-width="1.1" stroke-linejoin="round"/>
  </svg>`,

  relic: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,3.5 26,12 22,27.5 10,27.5 6,12" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="16,7.5 21.5,13 16,23.5 10.5,13" fill="#FFF1A8"/>
    <line x1="6" y1="12" x2="26" y2="12" stroke="${OUTLINE}" stroke-width="1.6"/>
  </svg>`,

  relicHollow: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,4 25.5,12 21.8,27 10.2,27 6.5,12" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  crown: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 23 L6 9.5 L12.5 16 L16 7.5 L19.5 16 L26 9.5 L28 23 Z" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="4" y="22" width="24" height="4.8" rx="2" fill="#D49B2A" stroke="${OUTLINE}" stroke-width="2"/>
    <circle cx="16" cy="18.5" r="2" fill="#FFF5C4"/>
  </svg>`,

  crownSmall: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 23 L5.5 9 L12 15.5 L16 7 L20 15.5 L26.5 9 L28 23 Z" fill="currentColor" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="4.5" y="22.5" width="23" height="4.5" rx="2" fill="currentColor" stroke="${OUTLINE}" stroke-width="2"/>
  </svg>`,

  ufo: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M10 15 A6 6.5 0 0 1 22 15 Z" fill="#E8FAFC" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="16" cy="18" rx="13" ry="5.5" fill="#2CB8C2" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="9.5" cy="18.2" r="1.9" fill="#FFF4C2"/>
    <circle cx="16" cy="19.2" r="1.9" fill="#FFF4C2"/>
    <circle cx="22.5" cy="18.2" r="1.9" fill="#FFF4C2"/>
    <path d="M11 23.5 L9 28.5 H23 L21 23.5 Z" fill="#FFF4C2" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,

  goldTruck: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="3" y="10" width="16" height="12" rx="2.5" fill="#FFD34D" stroke="${OUTLINE}" stroke-width="2.2"/>
    <path d="M19 13 H25.5 L29 17.5 V22 H19 Z" fill="#F2A92C" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="21" y="14.6" width="4.4" height="3.2" rx="0.8" fill="#E8FAFC" stroke="${OUTLINE}" stroke-width="1.4"/>
    <circle cx="9.5" cy="23.5" r="3.2" fill="#283842" stroke="${OUTLINE}" stroke-width="1.8"/>
    <circle cx="23.5" cy="23.5" r="3.2" fill="#283842" stroke="${OUTLINE}" stroke-width="1.8"/>
    <circle cx="11" cy="16" r="2.6" fill="#FFF4C2" stroke="${OUTLINE}" stroke-width="1.4"/>
  </svg>`,

  dangerTriangle: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 3.5 L29 26.5 Q29.8 28 28 28 H4 Q2.2 28 3 26.5 Z" fill="#FFE066" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="14.2" y="10.5" width="3.6" height="9.2" rx="1.8" fill="${OUTLINE}"/>
    <circle cx="16" cy="23.4" r="2.1" fill="${OUTLINE}"/>
  </svg>`,

  edibleSpark: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 3 L19.8 11.2 L28.8 12.2 L22 18.4 L23.8 27.4 L16 22.8 L8.2 27.4 L10 18.4 L3.2 12.2 L12.2 11.2 Z" fill="currentColor" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  trophy: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 6 H23 V14 A7 7 0 0 1 9 14 Z" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M9 8 H4.5 Q4.5 15 9.5 15 M23 8 H27.5 Q27.5 15 22.5 15" fill="none" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="14" y="20" width="4" height="5" fill="#D49B2A" stroke="${OUTLINE}" stroke-width="1.8"/>
    <rect x="9.5" y="24.5" width="13" height="3.8" rx="1.8" fill="#D49B2A" stroke="${OUTLINE}" stroke-width="2"/>
  </svg>`,

  radarChevron: `<svg viewBox="0 0 18 14" aria-hidden="true">
    <path d="M3 1.8 L15.5 7 L3 12.2 L6.2 7 Z" fill="currentColor" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,

  surge: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M18 3 L7.5 17.5 H15.5 L13 29 L24.5 13.5 H16.5 Z" fill="currentColor" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  hangar: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 15 Q16 5 28 15 V26 H4 Z" fill="#3FA9B2" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="9" y="16" width="14" height="10" rx="2" fill="#183642" stroke="${OUTLINE}" stroke-width="1.8"/>
    <ellipse cx="16" cy="22" rx="5.5" ry="2.6" fill="#65CED4"/>
    <circle cx="16" cy="10.5" r="2.2" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="1.4"/>
  </svg>`,

  tutorial: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <path d="M12.5 12.2 A3.8 3.6 0 1 1 18.2 15.2 C16.6 16.2 16 17 16 18.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="16" cy="22.8" r="2" fill="currentColor"/>
  </svg>`,

  parentGate: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M13.2 3 H18.8 L19.8 7 L22.9 8.3 L26.3 6.2 L30.3 10.2 L28.2 13.6 L29.5 16.7 L33.5 17.7 V23.3 L29.5 24.3 L28.2 27.4 L30.3 30.8 L26.3 34.8 L22.9 32.7 L19.8 34 L18.8 38 H13.2 L12.2 34 L9.1 32.7 L5.7 34.8 L1.7 30.8 L3.8 27.4 L2.5 24.3 L-1.5 23.3 V17.7 L2.5 16.7 L3.8 13.6 L1.7 10.2 L5.7 6.2 L9.1 8.3 L12.2 7 Z" fill="currentColor" transform="translate(2.56 -1.22) scale(0.84)"/>
    <circle cx="16" cy="16" r="5" fill="#FFFFFF" opacity="0.92"/>
  </svg>`,

  freeSweep: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="18" rx="12" ry="6.5" fill="none" stroke="currentColor" stroke-width="2.8"/>
    <path d="M10 17 C12 13, 20 13, 22 17 C20 20, 12 20, 10 17" fill="currentColor" opacity="0.45"/>
    <path d="M16 4 L17.6 8.2 L21.8 9.2 L17.6 10.8 L16 15 L14.4 10.8 L10.2 9.2 L14.4 8.2 Z" fill="currentColor"/>
  </svg>`,

  /* Rival Scramble: one alien still upright on its ring, the others tipped over. */
  lastStanding: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="23" rx="7.5" ry="3.6" fill="none" stroke="currentColor" stroke-width="2.4"/>
    <circle cx="16" cy="9.5" r="5.5" fill="currentColor"/>
    <rect x="12.5" y="14" width="7" height="8" rx="3" fill="currentColor"/>
    <path d="M2 25 L8 28.5 M30 25 L24 28.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.6"/>
    <circle cx="3.5" cy="21.5" r="2.4" fill="currentColor" opacity="0.6"/>
    <circle cx="28.5" cy="21.5" r="2.4" fill="currentColor" opacity="0.6"/>
  </svg>`,

  alien: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M11 10 L8 4 M21 10 L24 4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="8" cy="4.5" r="2.6" fill="currentColor"/>
    <circle cx="24" cy="4.5" r="2.6" fill="currentColor"/>
    <path d="M5 20 A11 11 0 0 1 27 20 Q27 28 16 28 Q5 28 5 20 Z" fill="currentColor"/>
    <circle cx="12" cy="19" r="2.4" fill="#FFFFFF"/>
    <circle cx="20" cy="19" r="2.4" fill="#FFFFFF"/>
  </svg>`,

  goalLevel: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="23" rx="13" ry="7" fill="#0A2E36"/>
    <ellipse cx="16" cy="22.5" rx="10.5" ry="5.2" fill="#FFF3D1"/>
    <ellipse cx="16" cy="22.8" rx="8" ry="3.6" fill="#050812"/>
    <path d="M16 2 L25 11 H20 V17 H12 V11 H7 Z" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,

  toyBlock: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 10 L10 4 H28 L22 10 Z" fill="#F5B52E" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M22 10 L28 4 V22 L22 28 Z" fill="#2F8FD0" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
    <rect x="4" y="10" width="18" height="18" rx="1.5" fill="#E4513F" stroke="${OUTLINE}" stroke-width="2"/>
    <path d="M9 24 L13 14 L17 24 M10.5 20.5 H15.5" fill="none" stroke="#FFF3D9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  toyBall: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="12.5" fill="#E4513F" stroke="${OUTLINE}" stroke-width="2.2"/>
    <path d="M5 11 C13 14 19 14 27 11 V20 C19 24 13 24 5 20 Z" fill="#FFF3D9"/>
    <circle cx="16" cy="16.5" r="3.4" fill="#2F8FD0"/>
    <circle cx="16" cy="16" r="12.5" fill="none" stroke="${OUTLINE}" stroke-width="2.2"/>
  </svg>`,

  duck: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 18 Q6 29 18 28 Q29 27 28 17 Q22 21 18 18 Q24 12 21 7 Q17 2 12 6 Q9 10 12 17 Q8 18 4 18 Z" fill="#F5C531" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M22 8 L29 10 L22 13 Z" fill="#F08A3C" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="17" cy="9" r="1.8" fill="${OUTLINE}"/>
  </svg>`,

  cupcake: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M7 18 H25 L22 29 H10 Z" fill="#2F8FD0" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M5 18 Q4 12 10 12 Q10 6 16 6 Q22 6 22 12 Q28 12 27 18 Z" fill="#E8739C" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="5.5" r="3" fill="#E4513F" stroke="${OUTLINE}" stroke-width="1.8"/>
  </svg>`,

  giftBox: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="5" y="13" width="22" height="15" rx="2" fill="#3FA968" stroke="${OUTLINE}" stroke-width="2.2"/>
    <rect x="3.5" y="9" width="25" height="6" rx="2" fill="#57C383" stroke="${OUTLINE}" stroke-width="2.2"/>
    <rect x="14" y="9" width="4" height="19" fill="#F5B52E"/>
    <path d="M16 9 C9 9 8 3 12 3.5 C15 4 16 9 16 9 C16 9 17 4 20 3.5 C24 3 23 9 16 9 Z" fill="#F5B52E" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`,

  magnet: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 5 H12 V17 A4 4 0 0 0 20 17 V5 H27 V17 A11 11 0 0 1 5 17 Z" fill="#E4513F" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M5 5 H12 V11 H5 Z M20 5 H27 V11 H20 Z" fill="#FFF3D9" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  turbo: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 7 L16 16 L4 25 Z M16 7 L28 16 L16 25 Z" fill="#F5B52E" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  /* A round hole with a bite out of it: this one can be eaten. */
  edible: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 4 A12 12 0 1 0 28 16 A5 5 0 0 1 22 10 A5 5 0 0 1 16 4 Z" fill="currentColor"/>
  </svg>`,

  /* A spiked rim: this one can eat you. */
  threat: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 1 L19.5 8 L26.6 5.4 L24 12.5 L31 16 L24 19.5 L26.6 26.6 L19.5 24 L16 31 L12.5 24 L5.4 26.6 L8 19.5 L1 16 L8 12.5 L5.4 5.4 L12.5 8 Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="4.6" fill="#FFF3D1"/>
  </svg>`,

  podium: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M2 29 V18 H11 V10 H21 V21 H30 V29 Z" fill="currentColor"/>
    <circle cx="16" cy="5" r="3.4" fill="currentColor"/>
  </svg>`,

  landmark: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="9" y="13" width="14" height="15" rx="2" fill="currentColor"/>
    <polygon points="6.5,14 16,4 25.5,14" fill="currentColor"/>
    <circle cx="16" cy="19.5" r="3.4" fill="#FFFFFF" opacity="0.9"/>
  </svg>`,

  timer: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="12" y="3" width="8" height="3.2" rx="1.5" fill="currentColor"/>
    <circle cx="16" cy="17.5" r="10.5" fill="none" stroke="currentColor" stroke-width="2.8"/>
    <path d="M16 17.5 V11.5 M16 17.5 L20.5 20" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  ghostHand: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M19 6 C21.8 6 24 8.2 24 11 V22 L27.5 19.5 C29.8 18 33 18.8 34.4 21.2 L38 27.6 C40 31.2 38.8 36 35.4 38.4 L28 43.2 C24.6 45.4 20 45 17 42.2 L9.5 34.6 C7.4 32.5 7.4 29.1 9.5 27 C11.4 25.2 14.3 25 16.4 26.6 L14 11 C14 8.2 16.2 6 19 6 Z" fill="#FFF7E2" stroke="${OUTLINE}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="19" cy="11.5" r="2.1" fill="#F0BC4D"/>
    <path d="M22 31 H30 M23 36 H29" stroke="#C49A48" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
  </svg>`,

  dragArrows: `<svg viewBox="0 0 120 28" aria-hidden="true">
    <path d="M20 14 H100" stroke="#F0BC4D" stroke-width="4.5" stroke-dasharray="9 7" stroke-linecap="round"/>
    <polygon points="4,14 19,5 19,23" fill="#FF9A66" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="116,14 101,5 101,23" fill="#FF9A66" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
  </svg>`,

  chapter1: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="6" width="40" height="36" rx="10" fill="#B7E4F8" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M4 30 Q24 24 44 31 V34 A8 8 0 0 1 36 42 H12 A8 8 0 0 1 4 34 Z" fill="#7DC474" stroke="${OUTLINE}" stroke-width="2"/>
    <rect x="16" y="18" width="16" height="19" rx="2" fill="#F7E8CC" stroke="${OUTLINE}" stroke-width="2.2"/>
    <polygon points="13,19 24,8 35,19" fill="#D95D24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="24" cy="25" r="4.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="1.8"/>
    <path d="M24 25 V22.5 M24 25 L26 26" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
  </svg>`,

  chapter2: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="6" width="40" height="36" rx="10" fill="#FCE2B0" stroke="${OUTLINE}" stroke-width="2.4"/>
    <circle cx="14" cy="17" r="6" fill="#F29E38"/>
    <path d="M4 31 Q24 25 44 32 V34 A8 8 0 0 1 36 42 H12 A8 8 0 0 1 4 34 Z" fill="#B2B552" stroke="${OUTLINE}" stroke-width="2"/>
    <rect x="12" y="23" width="20" height="15" rx="2" fill="#C43C2D" stroke="${OUTLINE}" stroke-width="2.2"/>
    <polygon points="10,24 22,14 34,24" fill="#9E693A" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <g transform="translate(34, 21)">
      <line x1="0" y1="0" x2="0" y2="16" stroke="${OUTLINE}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="#FFF2D6" stroke-width="4" stroke-linecap="round"/>
      <path d="M-7 -7 L7 7 M7 -7 L-7 7" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="0" cy="0" r="2.8" fill="#F0BC4D" stroke="${OUTLINE}" stroke-width="1.4"/>
    </g>
  </svg>`,

  chapter3: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="6" width="40" height="36" rx="10" fill="#82DDF2" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M4 29 Q14 25 24 29 T44 29 V34 A8 8 0 0 1 36 42 H12 A8 8 0 0 1 4 34 Z" fill="#1798B5" stroke="${OUTLINE}" stroke-width="2"/>
    <circle cx="24" cy="21" r="10.5" fill="none" stroke="#FFFFFF" stroke-width="3"/>
    <circle cx="24" cy="21" r="10.5" fill="none" stroke="${OUTLINE}" stroke-width="1.4"/>
    <path d="M24 10.5 V31.5 M13.5 21 H34.5 M16.5 13.5 L31.5 28.5 M31.5 13.5 L16.5 28.5" stroke="#0D6A73" stroke-width="1.6"/>
    <path d="M18 35 L24 21 L30 35" fill="none" stroke="#F06D59" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="21" r="3" fill="#F5C84C" stroke="${OUTLINE}" stroke-width="1.5"/>
  </svg>`,

  chapter4: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="6" width="40" height="36" rx="10" fill="#3B355C" stroke="${OUTLINE}" stroke-width="2.4"/>
    <circle cx="13" cy="14" r="2" fill="#FFE07D"/>
    <circle cx="35" cy="13" r="1.8" fill="#FFE07D"/>
    <path d="M4 34 Q24 29 44 34 A8 8 0 0 1 36 42 H12 A8 8 0 0 1 4 34 Z" fill="#C98FA7" stroke="${OUTLINE}" stroke-width="2"/>
    <rect x="11" y="22" width="26" height="14" rx="3" fill="#FFF0E6" stroke="${OUTLINE}" stroke-width="2.2"/>
    <polygon points="8,23 24,10 40,23" fill="#E85A80" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="18,23 24,10 30,23" fill="#FFF0E6"/>
    <rect x="16" y="27" width="16" height="5" rx="2.5" fill="#48BFA9"/>
    <circle cx="24" cy="9.5" r="2.8" fill="#F5C84C" stroke="${OUTLINE}" stroke-width="1.5"/>
  </svg>`,

  chapter5: `<svg viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="6" width="40" height="36" rx="10" fill="#13293F" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M6 19 Q18 9 28 17 T42 13" fill="none" stroke="#5CE6C8" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
    <circle cx="13" cy="13" r="1.8" fill="#FFFFFF"/>
    <circle cx="34" cy="20" r="1.6" fill="#FFE07D"/>
    <rect x="19" y="13" width="10" height="26" rx="3" fill="#4C6B85" stroke="${OUTLINE}" stroke-width="2"/>
    <polygon points="17,15 24,7 31,15" fill="#38D9CF" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="24" cy="25" rx="10" ry="3.6" fill="#FF9F38" stroke="${OUTLINE}" stroke-width="1.8"/>
    <rect x="22" y="19" width="4" height="15" rx="1.5" fill="#B8F6F2"/>
  </svg>`,
} as const;

export function getChapterEmblemSvg(chapterIndex: number): string {
  switch (chapterIndex) {
    case 1:
      return CG_ICONS.chapter1;
    case 2:
      return CG_ICONS.chapter2;
    case 3:
      return CG_ICONS.chapter3;
    case 4:
      return CG_ICONS.chapter4;
    default:
      return CG_ICONS.chapter5;
  }
}

export function renderPilotPortraitSvg(pilotId: CosmoGulpPilotId): string {
  switch (pilotId) {
    case 'zib':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#DCF4E2" stroke="${OUTLINE}" stroke-width="2"/>
        <line x1="17" y1="15" x2="12" y2="7" stroke="${OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="12" cy="7" r="3.2" fill="#F2B738" stroke="${OUTLINE}" stroke-width="1.8"/>
        <line x1="31" y1="15" x2="36" y2="7" stroke="${OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="36" cy="7" r="3.2" fill="#F2B738" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="13" y="33" width="22" height="8" rx="4" fill="#D95D24" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="11" y="14" width="26" height="21" rx="10" fill="#52C46E" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="19" cy="24" r="2.7" fill="${OUTLINE}"/>
        <circle cx="29" cy="24" r="2.7" fill="${OUTLINE}"/>
        <circle cx="19.8" cy="23.1" r="1" fill="#FFFFFF"/>
        <circle cx="29.8" cy="23.1" r="1" fill="#FFFFFF"/>
        <path d="M19.5 29.5 Q24 33 28.5 29.5" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'luma':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#D7F3F5" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="24,4 26.5,10 32.5,11 27.5,14.5 29,20 24,16.8 19,20 20.5,14.5 15.5,11 21.5,10" fill="#F2B738" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="13" y="33" width="22" height="8" rx="4" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="25" r="12" fill="#3EB8C4" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="12" y="19.5" width="24" height="8.5" rx="4.2" fill="#142D30"/>
        <circle cx="19" cy="23.8" r="2.4" fill="#F2B738"/>
        <circle cx="29" cy="23.8" r="2.4" fill="#F2B738"/>
        <path d="M20.5 31 Q24 33.2 27.5 31" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'bloop':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FDEBD7" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="16" cy="11" r="3" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="24" cy="8.5" r="4" fill="#F07A32" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="32" cy="11" r="3" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="24" cy="26" r="13.5" fill="#F07A32" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="24" cy="23.5" r="7" fill="#FFF2DC" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="24" cy="23.5" r="3.4" fill="#0D6A73"/>
        <circle cx="25.2" cy="22.3" r="1.2" fill="#FFFFFF"/>
        <path d="M19.5 33 Q24 36 28.5 33" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'kiki':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FBE1EB" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="11,22 13,8 22,15" fill="#E86A92" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="14,18 14.8,12 19,15.5" fill="#FFC640"/>
        <polygon points="37,22 35,8 26,15" fill="#E86A92" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="34,18 33.2,12 29,15.5" fill="#FFC640"/>
        <rect x="13" y="33" width="22" height="8" rx="4" fill="#FFC640" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="25" r="12.5" fill="#E86A92" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="19" cy="24" r="2.5" fill="${OUTLINE}"/>
        <circle cx="29" cy="24" r="2.5" fill="${OUTLINE}"/>
        <polygon points="22.2,28 25.8,28 24,30.2" fill="#FFF0F5"/>
        <path d="M12 26 L16 26.5 M12 29 L16 28.5 M36 26 L32 26.5 M36 29 L32 28.5" stroke="#FFF0F5" stroke-width="1.6" stroke-linecap="round"/>
      </svg>`;
    case 'boto':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#DDE9F5" stroke="${OUTLINE}" stroke-width="2"/>
        <line x1="24" y1="6.5" x2="24" y2="14" stroke="${OUTLINE}" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="24" cy="6.5" r="3.4" fill="#FF8A47" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="7" y="20" width="4.5" height="9" rx="2" fill="#FF8A47" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="36.5" y="20" width="4.5" height="9" rx="2" fill="#FF8A47" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="11" y="14" width="26" height="22" rx="6" fill="#5C82A8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="14.5" y="19.5" width="19" height="8" rx="4" fill="#142D30"/>
        <rect x="17.2" y="21.8" width="5.2" height="3.4" rx="1.6" fill="#65CED4"/>
        <rect x="25.6" y="21.8" width="5.2" height="3.4" rx="1.6" fill="#65CED4"/>
        <rect x="18" y="30" width="12" height="2.6" rx="1.3" fill="#E8F2FA"/>
      </svg>`;
    case 'nova':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#183642" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="15,15 17,7 22,12 24,5 26,12 31,7 33,15" fill="#65CED4" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="12" y="32" width="24" height="9" rx="4.5" fill="#0D6A73" stroke="#65CED4" stroke-width="1.8"/>
        <circle cx="24" cy="25" r="12" fill="#F5B82E" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="19" cy="24" r="2.5" fill="#183642"/>
        <circle cx="29" cy="24" r="2.5" fill="#183642"/>
        <circle cx="19.8" cy="23.2" r="0.9" fill="#FFFFFF"/>
        <circle cx="29.8" cy="23.2" r="0.9" fill="#FFFFFF"/>
        <path d="M19.5 29.5 Q24 33 28.5 29.5" fill="none" stroke="#183642" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  }
}

export function renderRingPreviewSvg(ringId: CosmoGulpRingId): string {
  const styles: Record<CosmoGulpRingId, { outer: string; inner: string; core: string; dot: string }> = {
    'brass-obs': { outer: '#D9A441', inner: '#0D6A73', core: '#65CED4', dot: '#FFF3C4' },
    'mint-saucer': { outer: '#E8F7F1', inner: '#2C9E7E', core: '#7AE8C8', dot: '#F2B738' },
    'farm-hoop': { outer: '#F2D28B', inner: '#C94A2D', core: '#FFAF6B', dot: '#FFF4D6' },
    'coral-reef': { outer: '#FF7D61', inner: '#158FA3', core: '#73E8F2', dot: '#FFE066' },
    'candy-swirl': { outer: '#FFF3E8', inner: '#D64B7B', core: '#48C9B0', dot: '#F5C84C' },
    'aurora-halo': { outer: '#5CE6C8', inner: '#1C5B7A', core: '#38D9CF', dot: '#FFA854' },
  };
  const s = styles[ringId];
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <ellipse cx="24" cy="24" rx="22" ry="14.5" fill="#0A2E36"/>
    <ellipse cx="24" cy="24" rx="19.5" ry="12.5" fill="#FFF3D1"/>
    <ellipse cx="24" cy="24" rx="17" ry="10.5" fill="${s.outer === '#FFF3E8' || s.outer === '#E8F7F1' ? s.inner : s.outer}"/>
    <ellipse cx="24" cy="24" rx="12.5" ry="7.2" fill="#050812"/>
    <path d="M16 25 C19 20.5, 29 20.5, 32 25" fill="none" stroke="${s.core}" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="6.8" cy="24" r="2" fill="${s.dot}"/>
    <circle cx="41.2" cy="24" r="2" fill="${s.dot}"/>
    <circle cx="24" cy="35.4" r="2" fill="${s.dot}"/>
  </svg>`;
}

export function renderTrailPreviewSvg(trailId: CosmoGulpTrailId): string {
  switch (trailId) {
    case 'teal-ripple':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 29 Q24 12 40 29" fill="none" stroke="#0D6A73" stroke-width="5" stroke-linecap="round"/>
        <path d="M12 31 Q24 18 36 31" fill="none" stroke="#42C7C9" stroke-width="4" stroke-linecap="round"/>
        <path d="M16 33 Q24 24 32 33" fill="none" stroke="#B8F2EE" stroke-width="3.2" stroke-linecap="round"/>
      </svg>`;
    case 'solar-spark':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 34 Q18 10 40 16" fill="none" stroke="#F28A30" stroke-width="6" stroke-linecap="round"/>
        <path d="M12 32 Q20 14 37 18" fill="none" stroke="#FFE08A" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="38" cy="14" r="3.5" fill="#C44A14" stroke="${OUTLINE}" stroke-width="1.4"/>
        <circle cx="15" cy="16" r="2.6" fill="#FFE08A" stroke="${OUTLINE}" stroke-width="1.2"/>
      </svg>`;
    case 'meadow-petals':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <ellipse cx="14" cy="28" rx="6" ry="3.5" transform="rotate(-35 14 28)" fill="#6CC46A" stroke="${OUTLINE}" stroke-width="1.6"/>
        <ellipse cx="26" cy="18" rx="6.5" ry="3.6" transform="rotate(24 26 18)" fill="#F0759A" stroke="${OUTLINE}" stroke-width="1.6"/>
        <ellipse cx="34" cy="30" rx="6" ry="3.4" transform="rotate(-18 34 30)" fill="#FFE875" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="17" cy="15" r="2.8" fill="#FFE875" stroke="${OUTLINE}" stroke-width="1.3"/>
      </svg>`;
    case 'ocean-bubbles':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="15" cy="29" r="7" fill="#38B8E0" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="13" cy="26.8" r="2" fill="#FFFFFF" opacity="0.85"/>
        <circle cx="29" cy="21" r="9" fill="#B8F2FF" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="26" cy="17.8" r="2.4" fill="#FFFFFF"/>
        <circle cx="35" cy="34" r="4.5" fill="#FF9166" stroke="${OUTLINE}" stroke-width="1.6"/>
      </svg>`;
    case 'confetti-twist':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="10" y="24" width="9" height="5" rx="1.5" transform="rotate(-32 14 26)" fill="#F05B86" stroke="${OUTLINE}" stroke-width="1.5"/>
        <rect x="21" y="13" width="10" height="5" rx="1.5" transform="rotate(28 26 15)" fill="#FFD24C" stroke="${OUTLINE}" stroke-width="1.5"/>
        <rect x="28" y="27" width="9" height="5" rx="1.5" transform="rotate(-18 32 29)" fill="#45C9B0" stroke="${OUTLINE}" stroke-width="1.5"/>
        <circle cx="16" cy="14" r="3" fill="#45C9B0" stroke="${OUTLINE}" stroke-width="1.4"/>
      </svg>`;
    case 'starlight-comet':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M8 34 L32 14" stroke="#65E6D4" stroke-width="7" stroke-linecap="round"/>
        <path d="M12 31 L30 16" stroke="#FFF1A8" stroke-width="3.2" stroke-linecap="round"/>
        <polygon points="34,7 36.2,12 41.5,12.5 37.5,16 38.7,21 34,18.2 29.3,21 30.5,16 26.5,12.5 31.8,12" fill="#FF9A66" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
  }
}

export function renderVortexPreviewSvg(vortexId: CosmoGulpVortexId): string {
  const frame = `<circle cx="24" cy="24" r="21.5" fill="#D49B2A" stroke="${OUTLINE}" stroke-width="2.2"/>
    <circle cx="24" cy="24" r="17" fill="none" stroke="#93660F" stroke-width="1.4"/>
    <circle cx="24" cy="4.8" r="1.4" fill="#FFF4D1"/>
    <circle cx="24" cy="43.2" r="1.4" fill="#FFF4D1"/>
    <circle cx="4.8" cy="24" r="1.4" fill="#FFF4D1"/>
    <circle cx="43.2" cy="24" r="1.4" fill="#FFF4D1"/>`;

  switch (vortexId) {
    case 'cosmic-nebula':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#081C29" stroke="${OUTLINE}" stroke-width="1.6"/>
        <path d="M12 22 C16 12, 33 13, 35 23 C36 31, 23 36, 17 29 C14 25, 20 19, 25 22" fill="none" stroke="#42D4CA" stroke-width="3" stroke-linecap="round"/>
        <path d="M35 26 C31 35, 16 34, 14 24" fill="none" stroke="#1E7B8C" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="24" r="3.4" fill="#040B14"/>
        <circle cx="17" cy="17" r="1.5" fill="#FFF1B5"/>
        <circle cx="32" cy="19" r="1.3" fill="#FFF1B5"/>
        <circle cx="28" cy="33" r="1.4" fill="#FFF1B5"/>
        <circle cx="15" cy="30" r="1.1" fill="#A6F4FF"/>
      </svg>`;
    case 'solar-flare':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#3B180B" stroke="${OUTLINE}" stroke-width="1.6"/>
        <path d="M11 24 C13 12, 30 11, 35 21 C38 29, 27 37, 18 33" fill="none" stroke="#FF8C32" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M16 25 C18 17, 29 17, 31 24 C32 29, 25 32, 21 29" fill="none" stroke="#FFE47A" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="24" r="4.2" fill="#FF6B1A"/>
        <circle cx="24" cy="24" r="2.1" fill="#FFF4C2"/>
      </svg>`;
    case 'molten-lava':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#2A0B0E" stroke="${OUTLINE}" stroke-width="1.6"/>
        <path d="M11 19 L19 22 L15 31 M36 16 L28 21 L33 31 M22 10 L24 19 L29 15 M19 36 L25 28 L30 35" fill="none" stroke="#E8412C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M19 22 L24 19 L28 21 L25 28 Z" fill="#FFC640" stroke="#E8412C" stroke-width="1.4" stroke-linejoin="round"/>
        <circle cx="15" cy="15" r="1.6" fill="#FFC640"/>
        <circle cx="33" cy="25" r="1.5" fill="#FFC640"/>
      </svg>`;
    case 'candy-portal':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#3D1536" stroke="${OUTLINE}" stroke-width="1.6"/>
        <path d="M24 10 A14 14 0 0 1 36 31 M34 33 A12 12 0 0 1 13 28 M14 20 A10 10 0 0 1 31 18" fill="none" stroke="#F26B9E" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M36 17 A13 13 0 0 1 16 35 M12 24 A11 11 0 0 1 28 14" fill="none" stroke="#6EE6C8" stroke-width="3" stroke-linecap="round"/>
        <circle cx="24" cy="24" r="3.4" fill="#FFF3D9"/>
        <circle cx="18" cy="16" r="1.5" fill="#FFF3D9"/>
        <circle cx="31" cy="30" r="1.5" fill="#FFE066"/>
      </svg>`;
    case 'cyber-grid':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#091829" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="24" cy="24" r="12.5" fill="none" stroke="#32E0FF" stroke-width="1.7"/>
        <circle cx="24" cy="24" r="8" fill="none" stroke="#A78BFA" stroke-width="1.7"/>
        <circle cx="24" cy="24" r="3.8" fill="none" stroke="#32E0FF" stroke-width="1.8"/>
        <path d="M24 8 V20 M24 28 V40 M8 24 H20 M28 24 H40 M13 13 L21 21 M27 27 L35 35 M35 13 L27 21 M21 27 L13 35" stroke="#32E0FF" stroke-width="1.4" opacity="0.85"/>
      </svg>`;
    case 'ocean-abyss':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        ${frame}
        <circle cx="24" cy="24" r="16.2" fill="#062030" stroke="${OUTLINE}" stroke-width="1.6"/>
        <path d="M10 21 Q17 15 24 21 T38 21" fill="none" stroke="#24B8C7" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M11 28 Q18 22 24 28 T37 28" fill="none" stroke="#A6F4FF" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="17" cy="16" r="2.6" fill="#24B8C7" stroke="#A6F4FF" stroke-width="1.2"/>
        <circle cx="30" cy="15" r="2" fill="#A6F4FF"/>
        <circle cx="26" cy="33" r="2.4" fill="#24B8C7" stroke="#A6F4FF" stroke-width="1.2"/>
      </svg>`;
  }
}

export function renderBurstPreviewSvg(burstId: CosmoGulpBurstId): string {
  switch (burstId) {
    case 'classic-star':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#183642" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="24,7 28.4,17.4 39.5,18.5 31,26 33.4,37 24,31.2 14.6,37 17,26 8.5,18.5 19.6,17.4" fill="#FFD34D" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="24,13 26.2,18.6 32,19.4 27.6,23.2 28.8,29 24,25.8 19.2,29 20.4,23.2 16,19.4 21.8,18.6" fill="#FFF4C2"/>
        <circle cx="11" cy="12" r="2.5" fill="#5CE0DC"/>
        <circle cx="38" cy="35" r="2.2" fill="#5CE0DC"/>
      </svg>`;
    case 'confetti-pop':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#FFF3D9" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M24 24 L13 13 M24 24 L36 12 M24 24 L37 32 M24 24 L11 33" stroke="#D49B2A" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3"/>
        <rect x="8" y="12" width="10" height="5.5" rx="2" transform="rotate(-34 13 15)" fill="#F05B86" stroke="${OUTLINE}" stroke-width="1.6"/>
        <rect x="29" y="10" width="10" height="5.5" rx="2" transform="rotate(28 34 13)" fill="#45C9B0" stroke="${OUTLINE}" stroke-width="1.6"/>
        <rect x="28" y="29" width="10" height="5.5" rx="2" transform="rotate(-22 33 32)" fill="#FFD24C" stroke="${OUTLINE}" stroke-width="1.6"/>
        <rect x="10" y="30" width="9" height="5.5" rx="2" transform="rotate(32 14 33)" fill="#38B8E0" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="24" cy="24" r="4.5" fill="#F05B86" stroke="${OUTLINE}" stroke-width="1.8"/>
      </svg>`;
    case 'pixel-cubes':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#183642" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="18" y="18" width="12" height="12" fill="#38D9CF" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="10" y="10" width="8" height="8" fill="#FF9F38" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="30" y="11" width="8" height="8" fill="#7CE677" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="30" y="30" width="8" height="8" fill="#FF9F38" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="11" y="30" width="7" height="7" fill="#7CE677" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="21" y="21" width="6" height="6" fill="#E8FAFC"/>
      </svg>`;
    case 'bubble-pop':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#E0F7FA" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="24" r="14" fill="none" stroke="#49C7ED" stroke-width="2.2" stroke-dasharray="5 4"/>
        <circle cx="20" cy="22" r="8.5" fill="#49C7ED" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M16 19 A4.5 4.5 0 0 1 20 16.5" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="32" cy="18" r="5.5" fill="#FF9BB8" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="30.5" cy="16.4" r="1.4" fill="#FFFFFF"/>
        <circle cx="30" cy="32" r="6" fill="#B8F2FF" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="28.3" cy="30.2" r="1.5" fill="#FFFFFF"/>
      </svg>`;
    case 'lightning-zap':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#13293F" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="24" r="14.5" fill="none" stroke="#63E5FF" stroke-width="2.2" stroke-dasharray="6 4"/>
        <path d="M27 7 L14 25 H23 L19 41 L34 22 H25 Z" fill="#FFE14D" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M25.5 13 L19 23.5 H24.5 L22.5 34" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    case 'rainbow-nova':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20.5" fill="#183642" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="24" r="15.5" fill="none" stroke="#F26B9E" stroke-width="3.2"/>
        <circle cx="24" cy="24" r="11.2" fill="none" stroke="#FFE066" stroke-width="3"/>
        <circle cx="24" cy="24" r="7" fill="none" stroke="#42D4CA" stroke-width="2.8"/>
        <path d="M24 11 L26.5 21.5 L37 24 L26.5 26.5 L24 37 L21.5 26.5 L11 24 L21.5 21.5 Z" fill="#FFF7E2" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
  }
}
