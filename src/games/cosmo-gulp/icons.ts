import type {
  CosmoGulpPilotId,
  CosmoGulpRingId,
  CosmoGulpTrailId,
} from './types';

/**
 * Custom geometric SVG icon suite for Cosmo Gulp.
 * Motif: Toy Observatory and Brass Porthole.
 * Every icon uses crisp filled silhouettes with dark outlines and zero emojis
 * or Unicode symbol substitutes.
 */

const OUTLINE = '#142D30';

export function renderCosmoGulpCardArtSvg(): string {
  return `<svg viewBox="0 0 240 160" aria-hidden="true">
    <defs>
      <linearGradient id="cgCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#69C0ED"/>
        <stop offset="68%" stop-color="#D4F2FB"/>
        <stop offset="100%" stop-color="#EFFAF7"/>
      </linearGradient>
      <linearGradient id="cgCard-grass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8FD17B"/>
        <stop offset="100%" stop-color="#5FA85E"/>
      </linearGradient>
      <radialGradient id="cgCard-vortex" cx="50%" cy="48%" r="52%">
        <stop offset="0%" stop-color="#07282E"/>
        <stop offset="56%" stop-color="#0B4F59"/>
        <stop offset="86%" stop-color="#2CA8AE"/>
        <stop offset="100%" stop-color="#65CED4"/>
      </radialGradient>
    </defs>

    <!-- Sunlit morning sky -->
    <rect width="240" height="160" rx="22" fill="url(#cgCard-sky)"/>

    <!-- Soft clouds -->
    <g fill="#FFFFFF" opacity="0.92">
      <circle cx="44" cy="30" r="11"/>
      <circle cx="57" cy="27" r="14"/>
      <circle cx="71" cy="31" r="10"/>
      <rect x="44" y="30" width="27" height="11" rx="5"/>
      <circle cx="182" cy="24" r="9"/>
      <circle cx="195" cy="22" r="12"/>
      <circle cx="207" cy="26" r="8"/>
      <rect x="182" y="24" width="25" height="10" rx="5"/>
    </g>

    <!-- Distant toytown houses -->
    <g stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round">
      <rect x="14" y="54" width="32" height="30" rx="3" fill="#F7E8CC"/>
      <polygon points="10,56 30,38 50,56" fill="#E36B54"/>
      <rect x="24" y="62" width="12" height="10" rx="2" fill="#8ED6F8"/>

      <rect x="176" y="48" width="30" height="36" rx="3" fill="#FCEEC8"/>
      <polygon points="172,50 191,31 210,50" fill="#4A94C7"/>
      <rect x="185" y="57" width="12" height="11" rx="2" fill="#8ED6F8"/>

      <rect x="208" y="60" width="24" height="24" rx="2" fill="#F0C14B"/>
      <polygon points="205,62 220,48 235,62" fill="#D95D24"/>
    </g>

    <!-- Sunlit lawn & cream footpath corner -->
    <path d="M0 78 Q120 66 240 80 L240 160 L0 160 Z" fill="url(#cgCard-grass)" stroke="${OUTLINE}" stroke-width="2"/>
    <path d="M0 112 Q88 94 240 118 L240 138 Q94 114 0 134 Z" fill="#F4E7C8" opacity="0.88"/>
    <path d="M18 118 L40 113 M68 109 L92 108 M152 114 L176 117 M198 122 L222 126" stroke="#D4B988" stroke-width="2" stroke-linecap="round"/>

    <!-- Tiny lawn tufts -->
    <path d="M18 96 l4 -5 l3 5 M216 96 l4 -6 l3 6 M34 148 l4 -5 l3 5" fill="none" stroke="#458547" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Flat glowing teal-gold Alien Warp-Ring -->
    <g transform="translate(118, 120)">
      <!-- Subtle ground glow halo -->
      <ellipse cx="0" cy="2" rx="68" ry="28" fill="#65CED4" opacity="0.34"/>
      <!-- Outer brass observatory rim -->
      <ellipse cx="0" cy="2" rx="60" ry="24" fill="#B57E1A" stroke="${OUTLINE}" stroke-width="2.4"/>
      <ellipse cx="0" cy="-1" rx="60" ry="23" fill="#E3AE3D" stroke="${OUTLINE}" stroke-width="2.2"/>
      <!-- Teal inner bezel -->
      <ellipse cx="0" cy="-1" rx="51" ry="18.5" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="2"/>
      <!-- Swirl interior -->
      <ellipse cx="0" cy="0" rx="45" ry="15" fill="url(#cgCard-vortex)"/>
      <!-- Concentric swirl ribbons -->
      <path d="M-34 2 C-24 -10, 22 -11, 34 -1 C26 9, -18 11, -24 2 C-18 -5, 14 -6, 19 0" fill="none" stroke="#7AE8E4" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
      <path d="M-14 2 C-6 -3, 10 -3, 14 2" fill="none" stroke="#FFF2B8" stroke-width="2" stroke-linecap="round"/>
      <!-- Brass rim rivets -->
      <circle cx="-55" cy="-1" r="2.2" fill="#FFF3C4" stroke="${OUTLINE}" stroke-width="1"/>
      <circle cx="55" cy="-1" r="2.2" fill="#FFF3C4" stroke="${OUTLINE}" stroke-width="1"/>
      <circle cx="-26" cy="18" r="2.2" fill="#FFF3C4" stroke="${OUTLINE}" stroke-width="1"/>
      <circle cx="26" cy="18" r="2.2" fill="#FFF3C4" stroke="${OUTLINE}" stroke-width="1"/>
    </g>

    <!-- Cheerful tiny green Alien Pilot hovering on mini scooter at back rim -->
    <g transform="translate(118, 86)">
      <!-- Hover exhaust glow -->
      <ellipse cx="0" cy="15" rx="14" ry="4" fill="#65CED4" opacity="0.65"/>
      <!-- Mini hover scooter -->
      <rect x="-15" y="6" width="30" height="8" rx="4" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="-9" y="8" width="18" height="3" rx="1.5" fill="#E3AE3D"/>
      <!-- Antennae -->
      <line x1="-6" y1="-16" x2="-10" y2="-26" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="-10" cy="-27" r="3" fill="#F2B738" stroke="${OUTLINE}" stroke-width="1.6"/>
      <line x1="6" y1="-16" x2="10" y2="-26" stroke="${OUTLINE}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="10" cy="-27" r="3" fill="#F2B738" stroke="${OUTLINE}" stroke-width="1.6"/>
      <!-- Green body & head -->
      <rect x="-10" y="-4" width="20" height="12" rx="5" fill="#3FA85C" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="-11" y="-18" width="22" height="18" rx="9" fill="#52C46E" stroke="${OUTLINE}" stroke-width="2.2"/>
      <path d="M-6 -14 Q0 -17 6 -14" fill="none" stroke="#9EEBA8" stroke-width="2" stroke-linecap="round"/>
      <!-- Cheerful eyes & smile -->
      <circle cx="-4.2" cy="-9.5" r="2.2" fill="${OUTLINE}"/>
      <circle cx="4.2" cy="-9.5" r="2.2" fill="${OUTLINE}"/>
      <circle cx="-3.6" cy="-10.2" r="0.8" fill="#FFFFFF"/>
      <circle cx="4.8" cy="-10.2" r="0.8" fill="#FFFFFF"/>
      <path d="M-3.5 -4.5 Q0 -1.5 3.5 -4.5" fill="none" stroke="${OUTLINE}" stroke-width="1.8" stroke-linecap="round"/>
      <!-- Waving hand -->
      <path d="M10 -1 L18 -8" stroke="#52C46E" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M10 -1 L18 -8" stroke="${OUTLINE}" stroke-width="1.6" stroke-linecap="round" fill="none"/>
    </g>

    <!-- Red toy car tilting playfully into left rim -->
    <g transform="translate(76, 98) rotate(28)">
      <!-- Wheels -->
      <circle cx="-11" cy="11" r="5" fill="#22363A" stroke="${OUTLINE}" stroke-width="1.8"/>
      <circle cx="-11" cy="11" r="2" fill="#E8F2F0"/>
      <circle cx="11" cy="11" r="5" fill="#22363A" stroke="${OUTLINE}" stroke-width="1.8"/>
      <circle cx="11" cy="11" r="2" fill="#E8F2F0"/>
      <!-- Car chassis -->
      <path d="M-19 2 L-13 -8 L9 -8 L16 2 L20 2 Q22 2 22 6 L22 10 L-21 10 L-21 5 Q-21 2 -19 2 Z" fill="#E64A3B" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
      <!-- Cabin windows -->
      <path d="M-10 -6 L-4 -6 L-4 1 L-14 1 Z" fill="#CFEFF8" stroke="${OUTLINE}" stroke-width="1.4"/>
      <path d="M0 -6 L7 -6 L12 1 L0 1 Z" fill="#CFEFF8" stroke="${OUTLINE}" stroke-width="1.4"/>
      <!-- Headlight -->
      <circle cx="19" cy="6" r="2.2" fill="#FFE066"/>
    </g>

    <!-- Striped lamppost leaning right into the swirl -->
    <g transform="translate(166, 96) rotate(-26)">
      <rect x="-3.5" y="-32" width="7" height="44" rx="2.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2"/>
      <rect x="-3" y="-22" width="6" height="7" fill="#D49B2A"/>
      <rect x="-3" y="-6" width="6" height="7" fill="#C44A14"/>
      <circle cx="0" cy="-37" r="7.5" fill="#FFE47A" stroke="${OUTLINE}" stroke-width="2"/>
      <path d="M-3 -39 Q0 -42 3 -39" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="0" cy="12" rx="7" ry="2.5" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="1.6"/>
    </g>

    <!-- Tiny orange cone tipping on front rim -->
    <g transform="translate(148, 134) rotate(-38)">
      <polygon points="0,-10 -6,6 6,6" fill="#F07A32" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="-3.5" y1="0" x2="3.5" y2="0" stroke="#FFFFFF" stroke-width="2.4"/>
    </g>

    <!-- Golden star popping up from the portal -->
    <g transform="translate(148, 52) rotate(12)">
      <polygon points="0,-14 4,-4.5 14,-3.8 6.4,2.8 8.7,12.5 0,7.2 -8.7,12.5 -6.4,2.8 -14,-3.8 -4,-4.5" fill="#F5BE38" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M0 -8.5 L2 -3.5 L6.8 -3" fill="none" stroke="#FFF8CC" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Crisp sparkle accents -->
    <path d="M84 52 L86 46 L88 52 L94 54 L88 56 L86 62 L84 56 L78 54 Z" fill="#FFF2A8" stroke="${OUTLINE}" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="164" cy="40" r="3" fill="#FFF2A8" stroke="${OUTLINE}" stroke-width="1.2"/>
    <circle cx="72" cy="70" r="2.6" fill="#65CED4"/>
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

  surge: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M18 3 L7.5 17.5 H15.5 L13 29 L24.5 13.5 H16.5 Z" fill="currentColor" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`,

  hangar: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 15 Q16 5 28 15 V26 H4 Z" fill="#0D6A73" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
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

  rivalScramble: `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="11" cy="20" rx="8" ry="4.5" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <ellipse cx="21" cy="12" rx="8" ry="4.5" fill="none" stroke="currentColor" stroke-width="2.6" opacity="0.72"/>
    <circle cx="11" cy="15.5" r="3" fill="currentColor"/>
    <circle cx="21" cy="7.5" r="3" fill="currentColor" opacity="0.72"/>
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
    <ellipse cx="24" cy="27" rx="20" ry="11.5" fill="${s.inner}" stroke="${OUTLINE}" stroke-width="2.2"/>
    <ellipse cx="24" cy="23" rx="20" ry="11.5" fill="${s.outer}" stroke="${OUTLINE}" stroke-width="2.2"/>
    <ellipse cx="24" cy="23" rx="14.5" ry="7.8" fill="${s.inner}" stroke="${OUTLINE}" stroke-width="1.8"/>
    <ellipse cx="24" cy="23.5" rx="10.5" ry="5" fill="#0B3B42"/>
    <path d="M16 23.5 C19 20.5, 29 20.5, 32 23.5" fill="none" stroke="${s.core}" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="8" cy="23" r="2.1" fill="${s.dot}" stroke="${OUTLINE}" stroke-width="1"/>
    <circle cx="40" cy="23" r="2.1" fill="${s.dot}" stroke="${OUTLINE}" stroke-width="1"/>
    <circle cx="24" cy="31.5" r="2.1" fill="${s.dot}" stroke="${OUTLINE}" stroke-width="1"/>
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
