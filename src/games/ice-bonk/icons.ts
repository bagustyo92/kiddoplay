import type {
  IceBonkAmbienceId,
  IceBonkArenaId,
  IceBonkGoalieId,
  IceBonkPowerUpKind,
  IceBonkSkaterId,
} from './types';

/**
 * Custom geometric SVG icon suite for Ice Bonk.
 * Motif: Wooden Arena Scoreboard and Toybox Rink Boards.
 * Filled silhouettes with dark 2-unit outlines and at most one highlight.
 * Zero Unicode emojis and zero icon-library thin-stroke look.
 */

const OUTLINE = '#15293E';

export function renderIceBonkCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="ibCard-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8FD1F6"/>
        <stop offset="65%" stop-color="#D7EFFC"/>
        <stop offset="100%" stop-color="#F2FAFF"/>
      </linearGradient>
      <linearGradient id="ibCard-ice" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="60%" stop-color="#E7F4FC"/>
        <stop offset="100%" stop-color="#C8E4F5"/>
      </linearGradient>
    </defs>

    <!-- Sunlit winter stadium backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#ibCard-sky)"/>

    <!-- Distant rounded toybox stadium arches and bunting -->
    <rect x="26" y="18" width="308" height="58" rx="16" fill="#234866" stroke="${OUTLINE}" stroke-width="2.5"/>
    <path d="M40 36 Q180 62 320 36" fill="none" stroke="#F5B727" stroke-width="2"/>
    <polygon points="74,43 86,45 79,57" fill="#D63A32"/>
    <polygon points="108,48 120,49 113,61" fill="#F5B727"/>
    <polygon points="144,51 156,51 150,63" fill="#FFFFFF"/>
    <polygon points="204,51 216,51 210,63" fill="#6AC4F5"/>
    <polygon points="240,48 252,49 246,61" fill="#D63A32"/>
    <polygon points="274,43 286,45 279,57" fill="#F5B727"/>

    <!-- Mini mounted scoreboard plaque -->
    <rect x="138" y="20" width="84" height="28" rx="7" fill="#142233" stroke="#C5935A" stroke-width="2.5"/>
    <rect x="148" y="27" width="18" height="14" rx="3" fill="#0D6499"/>
    <rect x="194" y="27" width="18" height="14" rx="3" fill="#D63A32"/>
    <rect x="172" y="30" width="16" height="8" rx="2" fill="#F5B727"/>

    <!-- Curved wooden and cream hockey boards -->
    <path d="M12 88 Q12 66 42 66 L318 66 Q348 66 348 88 L348 190 Q348 208 320 208 L40 208 Q12 208 12 190 Z" fill="#C5935A" stroke="${OUTLINE}" stroke-width="3"/>
    <path d="M18 93 Q18 74 44 74 L316 74 Q342 74 342 93 L342 186 Q342 202 318 202 L42 202 Q18 202 18 186 Z" fill="#FFF7EB" stroke="${OUTLINE}" stroke-width="2"/>
    <!-- Lower red kickplate accent -->
    <path d="M22 92 L338 92 L338 100 L22 100 Z" fill="#D63A32"/>

    <!-- Glossy ice sheet -->
    <path d="M24 100 L336 100 L340 184 Q340 198 318 198 L42 198 Q20 198 20 184 Z" fill="url(#ibCard-ice)" stroke="${OUTLINE}" stroke-width="2"/>

    <!-- Rink painted lines and faceoff circle -->
    <line x1="180" y1="100" x2="180" y2="198" stroke="#D63A32" stroke-width="4" stroke-dasharray="10 6"/>
    <line x1="94" y1="100" x2="80" y2="198" stroke="#0D6499" stroke-width="3.5" opacity="0.65"/>
    <line x1="266" y1="100" x2="280" y2="198" stroke="#0D6499" stroke-width="3.5" opacity="0.65"/>
    <ellipse cx="180" cy="154" rx="44" ry="24" fill="none" stroke="#0D6499" stroke-width="3"/>
    <circle cx="180" cy="154" r="5" fill="#D63A32"/>

    <!-- Right-side goal crease and red goal net -->
    <path d="M286 126 Q260 150 286 174 Z" fill="#9BD4F5" stroke="#D63A32" stroke-width="2"/>
    <g transform="translate(278, 108)">
      <!-- Net mesh back -->
      <polygon points="10,16 46,6 54,54 10,64" fill="#FFFFFF" fill-opacity="0.72" stroke="#5B7A96" stroke-width="1.5"/>
      <path d="M18,14 L24,61 M28,11 L35,58 M38,8 L45,55 M10,30 L48,20 M10,46 L51,36" stroke="#89A4BC" stroke-width="1.5"/>
      <!-- Red iron frame -->
      <path d="M10,64 L10,16 L46,6 L54,54" fill="none" stroke="#D63A32" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M10,64 L10,16 L46,6 L54,54" fill="none" stroke="${OUTLINE}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <!-- Curved skate trails -->
    <path d="M46 174 Q94 186 130 164" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
    <path d="M56 178 Q102 188 134 168" fill="none" stroke="#9CCCEB" stroke-width="2.5" stroke-linecap="round"/>
    <path d="M266 176 Q226 184 202 162" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>

    <!-- Contact shadows -->
    <ellipse cx="114" cy="176" rx="28" ry="8" fill="#5B7A96" opacity="0.28"/>
    <ellipse cx="232" cy="172" rx="30" ry="8" fill="#5B7A96" opacity="0.28"/>
    <ellipse cx="176" cy="167" rx="16" ry="5" fill="#15293E" opacity="0.25"/>

    <!-- Left Hero: Pip (Red Helmet Chibi) leaping for puck -->
    <g transform="translate(112, 130) rotate(-8)">
      <!-- Hockey stick -->
      <path d="M14 14 L52 38 Q58 41 62 34" fill="none" stroke="#8C5230" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M49 36 L66 34" fill="none" stroke="${OUTLINE}" stroke-width="6.5" stroke-linecap="round"/>
      <!-- Skates -->
      <rect x="-18" y="34" width="16" height="8" rx="4" fill="#15293E"/>
      <rect x="4" y="34" width="16" height="8" rx="4" fill="#15293E"/>
      <!-- Body jersey -->
      <rect x="-20" y="6" width="40" height="30" rx="13" fill="#0D6499" stroke="${OUTLINE}" stroke-width="2.5"/>
      <rect x="-20" y="21" width="40" height="6" fill="#FFFFFF"/>
      <!-- Cream scarf -->
      <rect x="-20" y="2" width="40" height="8" rx="4" fill="#FFF5E6" stroke="${OUTLINE}" stroke-width="2"/>
      <!-- Head and red helmet -->
      <circle cx="0" cy="-12" r="19" fill="#FFD9BE" stroke="${OUTLINE}" stroke-width="2.5"/>
      <path d="M-20 -12 Q-20 -34 0 -34 Q20 -34 20 -12 Z" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2.5"/>
      <path d="M-12 -24 Q0 -31 11 -24" fill="none" stroke="#FF8C7A" stroke-width="3" stroke-linecap="round"/>
      <!-- Cheerful eyes and smile -->
      <circle cx="4" cy="-9" r="3" fill="${OUTLINE}"/>
      <circle cx="13" cy="-9" r="3" fill="${OUTLINE}"/>
      <path d="M4 -1 Q9 3 14 -1" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Right Rival: Koko Bear (Chunky Brown Bear) -->
    <g transform="translate(230, 126) rotate(9)">
      <!-- Hockey stick -->
      <path d="M-14 14 L-44 38" fill="none" stroke="#C5935A" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M-40 36 L-56 36" fill="none" stroke="${OUTLINE}" stroke-width="6.5" stroke-linecap="round"/>
      <!-- Skates -->
      <rect x="-18" y="34" width="16" height="8" rx="4" fill="#15293E"/>
      <rect x="4" y="34" width="16" height="8" rx="4" fill="#15293E"/>
      <!-- Bear body -->
      <rect x="-23" y="4" width="46" height="32" rx="15" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2.5"/>
      <rect x="-23" y="20" width="46" height="6" fill="#FFF5E6"/>
      <!-- Green scarf -->
      <rect x="-21" y="0" width="42" height="8" rx="4" fill="#2FA36B" stroke="${OUTLINE}" stroke-width="2"/>
      <!-- Round ears -->
      <circle cx="-16" cy="-28" r="8" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.5"/>
      <circle cx="16" cy="-28" r="8" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.5"/>
      <!-- Bear head -->
      <circle cx="0" cy="-14" r="20" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.5"/>
      <ellipse cx="-2" cy="-7" rx="9" ry="7" fill="#E8C59E"/>
      <circle cx="-4" cy="-9" r="3" fill="${OUTLINE}"/>
      <circle cx="-10" cy="-17" r="2.8" fill="${OUTLINE}"/>
      <circle cx="4" cy="-17" r="2.8" fill="${OUTLINE}"/>
    </g>

    <!-- Glossy star puck in center action -->
    <g transform="translate(176, 152)">
      <ellipse cx="0" cy="4" rx="15" ry="9" fill="#15293E" stroke="${OUTLINE}" stroke-width="2"/>
      <ellipse cx="0" cy="-1" rx="15" ry="8" fill="#2B3D54" stroke="${OUTLINE}" stroke-width="2"/>
      <polygon points="0,-6 2.2,-1.6 7,-1 3.3,2 4.3,6 0,3.8 -4.3,6 -3.3,2 -7,-1 -2.2,-1.6" fill="#F5B727"/>
    </g>

    <!-- Snow puff bursts -->
    <circle cx="152" cy="164" r="5.5" fill="#FFFFFF" stroke="#9CCCEB" stroke-width="1.5"/>
    <circle cx="198" cy="162" r="4.5" fill="#FFFFFF" stroke="#9CCCEB" stroke-width="1.5"/>
    <circle cx="164" cy="134" r="3.5" fill="#FFFFFF"/>
  </svg>`;
}

export function iconBack(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M19 6L8 16l11 10 3.2-3.4L15.6 16l6.6-6.6z" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>
  </svg>`;
}

export function iconGear(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M13.2 3h5.6l1 4 3.1 1.3 3.4-2.1 4 4-2.1 3.4 1.3 3.1L29 13.2v5.6l-4 1-1.3 3.1 2.1 3.4-4 4-3.4-2.1-3.1 1.3-1 4h-5.6l-1-4-3.1-1.3-3.4 2.1-4-4 2.1-3.4L2.5 18.8V13.2l4-1 1.3-3.1-2.1-3.4 4-4 3.4 2.1 3.1-1.3z" fill="currentColor" transform="translate(1.4 1.4) scale(0.92)"/>
    <circle cx="16" cy="16" r="5" fill="#FFFFFF" opacity="0.92"/>
  </svg>`;
}

export function iconStar(filled: boolean): string {
  if (!filled) {
    return `<svg viewBox="0 0 32 32" aria-hidden="true">
      <polygon points="16,4 19.6,11.6 28,12.6 21.8,18.4 23.4,26.8 16,22.8 8.6,26.8 10.2,18.4 4,12.6 12.4,11.6" fill="#B9CBD9" fill-opacity="0.35" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,3.5 19.8,11.4 28.5,12.5 22.1,18.6 23.7,27.2 16,23.1 8.3,27.2 9.9,18.6 3.5,12.5 12.2,11.4" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M16 7.5l2 4.2 4.6.6" fill="none" stroke="#FFF4C2" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`;
}

export function iconTrophy(): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M14 10H8c0 8 3 13 9 14M34 10h6c0 8-3 13-9 14" fill="none" stroke="#C58612" stroke-width="4" stroke-linecap="round"/>
    <path d="M14 8h20v14c0 6.5-4.5 11-10 11s-10-4.5-10-11z" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="20" y="32" width="8" height="6" fill="#D99B16" stroke="${OUTLINE}" stroke-width="2.2"/>
    <rect x="13" y="37" width="22" height="6" rx="3" fill="#0D6499" stroke="${OUTLINE}" stroke-width="2.4"/>
    <path d="M19 13v8" stroke="#FFF5C8" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

export function iconCrown(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M4 23L6 10l6.5 6L16 8l3.5 8L26 10l2 13z" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
    <rect x="4" y="22" width="24" height="4.5" rx="2" fill="#D99B16" stroke="${OUTLINE}" stroke-width="2"/>
  </svg>`;
}

export function iconLock(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M10 14v-3.5a6 6 0 0 1 12 0V14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
    <rect x="7" y="13.5" width="18" height="13.5" rx="3.5" fill="currentColor"/>
    <circle cx="16" cy="20" r="2.2" fill="#FFFFFF" opacity="0.88"/>
  </svg>`;
}

export function iconPause(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <rect x="7" y="6" width="6.5" height="20" rx="2.5" fill="currentColor"/>
    <rect x="18.5" y="6" width="6.5" height="20" rx="2.5" fill="currentColor"/>
  </svg>`;
}

export function iconPlay(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 6.5l17 9.5-17 9.5z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}

export function iconRestart(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M24 16a8 8 0 1 1-2.6-5.9" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>
    <polygon points="21,4 27,11 18,12" fill="currentColor"/>
  </svg>`;
}

export function iconSoundOn(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M21 11.5a6.5 6.5 0 0 1 0 9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M24.8 8a11 11 0 0 1 0 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

export function iconSoundOff(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M5 12h5l7-6v20l-7-6H5z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M21 12l7 8M28 12l-7 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function iconOnePlayer(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="11" r="5.5" fill="currentColor"/>
    <path d="M6.5 26c0-5.2 4.2-8.5 9.5-8.5s9.5 3.3 9.5 8.5z" fill="currentColor"/>
  </svg>`;
}

export function iconTwoPlayers(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="11.5" cy="11.5" r="4.5" fill="currentColor"/>
    <path d="M4 25.5c0-4.2 3.3-7 7.5-7s7.5 2.8 7.5 7z" fill="currentColor"/>
    <circle cx="21.5" cy="12.5" r="4" fill="currentColor" opacity="0.82"/>
    <path d="M18.5 18.8c1-.3 2-.5 3-.5 3.8 0 6.5 2.5 6.5 7.2h-7.5" fill="currentColor" opacity="0.82"/>
  </svg>`;
}

export function iconCpu(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <line x1="16" y1="6.5" x2="16" y2="10.5" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="16" cy="5" r="2.6" fill="currentColor"/>
    <rect x="3" y="14.5" width="3.5" height="6.5" rx="1.6" fill="currentColor"/>
    <rect x="25.5" y="14.5" width="3.5" height="6.5" rx="1.6" fill="currentColor"/>
    <rect x="6.5" y="10.5" width="19" height="15.5" rx="4.5" fill="none" stroke="currentColor" stroke-width="3"/>
    <circle cx="12.5" cy="17.2" r="2.1" fill="currentColor"/>
    <circle cx="19.5" cy="17.2" r="2.1" fill="currentColor"/>
    <rect x="11.5" y="21.2" width="9" height="2.2" rx="1.1" fill="currentColor"/>
  </svg>`;
}

export function iconCup(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M9 7h14v9a7 7 0 0 1-14 0z" fill="currentColor"/>
    <path d="M9 9H6c0 4 1.5 6.5 4 7M23 9h3c0 4-1.5 6.5-4 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="13.5" y="21" width="5" height="4" fill="currentColor"/>
    <rect x="9.5" y="24.5" width="13" height="3.5" rx="1.6" fill="currentColor"/>
  </svg>`;
}

export function iconClassicGoal(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M6 25V9h20v16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8 14h16M8 19.5h16M12.5 10v14M19.5 10v14" stroke="currentColor" stroke-width="1.6" opacity="0.65"/>
    <ellipse cx="16" cy="24" rx="5.5" ry="3.2" fill="currentColor"/>
  </svg>`;
}

export function iconBonkShield(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 4l10.5 4v8.2c0 6.2-4.4 10.6-10.5 12.6C9.9 26.8 5.5 22.4 5.5 16.2V8z" fill="currentColor"/>
    <polygon points="16,9.5 17.9,13.6 22.4,14.1 19,17.2 19.9,21.5 16,19.3 12.1,21.5 13,17.2 9.6,14.1 14.1,13.6" fill="#FFFFFF" opacity="0.9"/>
  </svg>`;
}

export function iconShieldPip(filled: boolean): string {
  if (!filled) {
    return `<svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4l10.5 4v8.2c0 6.2-4.4 10.6-10.5 12.6C9.9 26.8 5.5 22.4 5.5 16.2V8z" fill="#324B66" fill-opacity="0.45" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M16 4l10.5 4v8.2c0 6.2-4.4 10.6-10.5 12.6C9.9 26.8 5.5 22.4 5.5 16.2V8z" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M12 10l4-1.6v10" fill="none" stroke="#FFF4C2" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

export function iconPowerUp(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="18,3 7,18 15.5,18 13.5,29 25,13.5 16.5,13.5" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`;
}

export function iconShoot(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M23 5l-9 18H7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="22.5" cy="23.5" rx="5.5" ry="3.4" fill="currentColor"/>
    <path d="M21 15l5.5-2.5M22.5 19l6 .5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
}

export function iconBonk(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <polygon points="16,3 19.4,10.2 27.5,8.2 23.2,15 29,20.4 21,21.2 19.2,28.8 14,22.8 6.4,26 8.8,18.2 3,13.2 10.8,11.6" fill="currentColor"/>
    <circle cx="16" cy="16" r="4.2" fill="#FFFFFF" opacity="0.88"/>
  </svg>`;
}

export function iconBrandPuck(): string {
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="20" rx="13" ry="7.5" fill="#15293E" stroke="${OUTLINE}" stroke-width="2"/>
    <ellipse cx="16" cy="14" rx="13" ry="7" fill="#2A3E57" stroke="${OUTLINE}" stroke-width="2"/>
    <polygon points="16,9.5 17.8,13 21.8,13.5 18.8,16 19.6,19.4 16,17.6 12.4,19.4 13.2,16 10.2,13.5 14.2,13" fill="#F5B727"/>
  </svg>`;
}

export function iconPowerKind(kind: IceBonkPowerUpKind): string {
  if (kind === 'rocket') {
    return `<svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M25 7c-6.5 1-11.5 5-14 11l3 3c6-2.5 10-7.5 11-14z" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="18.5" cy="13.5" r="2.6" fill="#EAF4FA" stroke="${OUTLINE}" stroke-width="1.6"/>
      <path d="M11 18l-5 6 6-5" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }
  if (kind === 'jumbo') {
    return `<svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="11.5" fill="#2A3E57" stroke="${OUTLINE}" stroke-width="2.4"/>
      <ellipse cx="16" cy="13" rx="8.5" ry="5" fill="#46617B"/>
      <circle cx="12.5" cy="11.5" r="2" fill="#FFFFFF" opacity="0.8"/>
    </svg>`;
  }
  if (kind === 'freeze') {
    return `<svg viewBox="0 0 32 32" aria-hidden="true">
      <polygon points="10,18 22,18 16,29" fill="#E3B375" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="16" cy="13" r="8" fill="#7BD3F7" stroke="${OUTLINE}" stroke-width="2.2"/>
      <path d="M12 10.5a4.5 4.5 0 0 1 5-2" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M6 21h18l3-5-7-2-3-5h-5l-1 6H6z" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M6 25h19" stroke="#0D6499" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function iconArena(id: IceBonkArenaId): string {
  switch (id) {
    case 'toybox-stadium':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="10" width="40" height="30" rx="8" fill="#D5EAF7" stroke="${OUTLINE}" stroke-width="2.5"/>
        <path d="M8 28h32v8a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#C5935A" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="14" width="24" height="10" rx="3" fill="#142233" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="15" y="16.5" width="7" height="5" rx="1.5" fill="#0D6499"/>
        <rect x="26" y="16.5" width="7" height="5" rx="1.5" fill="#D63A32"/>
        <line x1="8" y1="30" x2="40" y2="30" stroke="#D63A32" stroke-width="2.5"/>
      </svg>`;
    case 'pinewood-pond':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="8" width="40" height="32" rx="8" fill="#DCEEF6" stroke="${OUTLINE}" stroke-width="2.5"/>
        <ellipse cx="24" cy="33" rx="16" ry="5" fill="#9BD4F5" stroke="${OUTLINE}" stroke-width="1.8"/>
        <polygon points="14,13 7,29 21,29" fill="#2E7D4B" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="25" y="21" width="13" height="11" rx="1.5" fill="#9C6B43" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="22.5,22 31.5,13 40.5,22" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="29.5" y="25" width="4" height="4" fill="#F5B727"/>
      </svg>`;
    case 'candy-carnival':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="8" width="40" height="32" rx="8" fill="#FFF3E4" stroke="${OUTLINE}" stroke-width="2.5"/>
        <path d="M9 36V23h30v13z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="24,9 6,24 42,24" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="24,9 17,24 31,24" fill="#FFF5E6"/>
        <polygon points="24,9 21,24 27,24" fill="#D63A32"/>
        <path d="M20 36v-8a4 4 0 0 1 8 0v8" fill="#142233"/>
        <circle cx="24" cy="8.5" r="2.5" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.5"/>
      </svg>`;
    case 'polar-igloo':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="8" width="40" height="32" rx="8" fill="#BFE2F5" stroke="${OUTLINE}" stroke-width="2.5"/>
        <path d="M8 35a14 14 0 0 1 28 0z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M16 35v-6a6 6 0 0 1 12 0v6z" fill="#1E82B8" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="33" y="16" width="6" height="19" rx="1" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="33" y="21" width="6" height="4.5" fill="#FFFFFF"/>
        <circle cx="36" cy="14" r="3.2" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6"/>
      </svg>`;
    case 'starlight-dome':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <rect x="4" y="8" width="40" height="32" rx="8" fill="#203552" stroke="${OUTLINE}" stroke-width="2.5"/>
        <circle cx="15" cy="18" r="5" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6"/>
        <ellipse cx="15" cy="18" rx="9" ry="2.6" fill="none" stroke="#6AC4F5" stroke-width="2" transform="rotate(-18 15 18)"/>
        <path d="M10 35a14 13 0 0 1 28 0z" fill="#466F9E" fill-opacity="0.7" stroke="#DCE6F2" stroke-width="2.4"/>
        <circle cx="34" cy="16" r="2.2" fill="#FFFFFF"/>
        <circle cx="26" cy="14" r="1.6" fill="#FFD46B"/>
      </svg>`;
  }
}

export function iconAmbience(id: IceBonkAmbienceId): string {
  switch (id) {
    case 'sunny':
      return `<svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="7" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M16 3.5v4M16 24.5v4M3.5 16h4M24.5 16h4M7.2 7.2l2.8 2.8M22 22l2.8 2.8M24.8 7.2L22 10M10 22l-2.8 2.8" stroke="#E59A24" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`;
    case 'sunset':
      return `<svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M6 22h20" stroke="${OUTLINE}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M8 22a8 8 0 0 1 16 0z" fill="#FF9248" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M10 26h12" stroke="#D63A32" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M16 7v4M9 12l2 2M23 12l-2 2" stroke="#F5B727" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    case 'aurora':
      return `<svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="3" y="4" width="26" height="24" rx="6" fill="#192F4A" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M5 20q6-11 11-5t11-6" fill="none" stroke="#46E0B8" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M22 19a4 4 0 1 1-3.2-6.4 3.4 3.4 0 0 0 3.2 6.4z" fill="#FFD46B"/>
      </svg>`;
    case 'snowy':
      return `<svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M9 19h14.5a4.5 4.5 0 0 0 .5-9A6.5 6.5 0 0 0 11.4 8.5 4.8 4.8 0 0 0 9 19z" fill="#DCEBF5" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="10.5" cy="24.5" r="2" fill="#FFFFFF" stroke="#5B7A96" stroke-width="1.4"/>
        <circle cx="16.5" cy="26.5" r="2" fill="#FFFFFF" stroke="#5B7A96" stroke-width="1.4"/>
        <circle cx="22.5" cy="24" r="2" fill="#FFFFFF" stroke="#5B7A96" stroke-width="1.4"/>
      </svg>`;
  }
}

export function iconSkaterAvatar(id: IceBonkSkaterId): string {
  switch (id) {
    case 'pip':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FDE8E7" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="31" width="24" height="10" rx="5" fill="#E0473C" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="24" r="12" fill="#FFD9BE" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M11 23a13 13 0 0 1 26 0z" fill="#E0473C" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M17 15a8 5 0 0 1 11 0" fill="none" stroke="#FF9B8C" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="19.5" cy="26" r="2.2" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="26" r="2.2" fill="${OUTLINE}"/>
        <path d="M21 31q3 2.5 6 0" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'bibi':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#D5EAF7" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="31" width="24" height="10" rx="5" fill="#1576B8" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="24" r="12" fill="#FFD9BE" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M11 23a13 13 0 0 1 26 0z" fill="#1576B8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M17 15a8 5 0 0 1 11 0" fill="none" stroke="#7BD3F7" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="19.5" cy="26" r="2.2" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="26" r="2.2" fill="${OUTLINE}"/>
        <path d="M21 31q3 2.5 6 0" fill="none" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'foxy':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FDE7D4" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="32" width="24" height="9" rx="4.5" fill="#23324A" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="10,23 11,8 21,16" fill="#E56B24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="12.5,19 13,12 18,16.2" fill="#FFF4E4"/>
        <polygon points="38,23 37,8 27,16" fill="#E56B24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="35.5,19 35,12 30,16.2" fill="#FFF4E4"/>
        <polygon points="11,22 24,13 37,22 36,30 24,36 12,30" fill="#E56B24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M12 24l8 3 4 9-12-6z" fill="#FFF4E4"/>
        <path d="M36 24l-8 3-4 9 12-6z" fill="#FFF4E4"/>
        <circle cx="19" cy="22.5" r="2.2" fill="${OUTLINE}"/>
        <circle cx="29" cy="22.5" r="2.2" fill="${OUTLINE}"/>
        <ellipse cx="24" cy="28.5" rx="3" ry="2.2" fill="#23324A"/>
        <path d="M21 31.8q3 1.8 6 0" fill="none" stroke="${OUTLINE}" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    case 'bubu':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FFE4EE" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="13" y="32" width="22" height="9" rx="4.5" fill="#F5B727" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="16.5" cy="14" rx="4.8" ry="10.5" transform="rotate(-12 16.5 14)" fill="#EC6A96" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="16.5" cy="14.5" rx="2.4" ry="7" transform="rotate(-12 16.5 14.5)" fill="#FFD0E0"/>
        <ellipse cx="31.5" cy="14" rx="4.8" ry="10.5" transform="rotate(12 31.5 14)" fill="#EC6A96" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="31.5" cy="14.5" rx="2.4" ry="7" transform="rotate(12 31.5 14.5)" fill="#FFD0E0"/>
        <circle cx="24" cy="26.5" r="12.5" fill="#FFF0F5" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="15.5" cy="28.5" r="2.8" fill="#EC6A96" opacity="0.55"/>
        <circle cx="32.5" cy="28.5" r="2.8" fill="#EC6A96" opacity="0.55"/>
        <circle cx="19.2" cy="24.5" r="2.2" fill="${OUTLINE}"/>
        <circle cx="28.8" cy="24.5" r="2.2" fill="${OUTLINE}"/>
        <polygon points="22.2,28 25.8,28 24,30.2" fill="#EC6A96"/>
        <path d="M21 31.5q1.5 1.8 3 0q1.5 1.8 3 0" fill="none" stroke="${OUTLINE}" stroke-width="1.8" stroke-linecap="round"/>
      </svg>`;
    case 'koko':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#E3F2E8" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="11" y="31" width="26" height="10" rx="5" fill="#2FA36B" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="14" cy="14" r="5.5" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="34" cy="14" r="5.5" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="24" cy="24" r="13" fill="#8C5230" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="24" cy="28" rx="6.5" ry="5" fill="#E8C59E"/>
        <circle cx="24" cy="26" r="2.3" fill="${OUTLINE}"/>
        <circle cx="19" cy="21" r="2.2" fill="${OUTLINE}"/>
        <circle cx="29" cy="21" r="2.2" fill="${OUTLINE}"/>
      </svg>`;
    case 'mimi':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FFF1D6" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="12" y="31" width="24" height="10" rx="5" fill="#E85D75" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="11,22 13,10 21,16" fill="#F08A24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="37,22 35,10 27,16" fill="#F08A24" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="24" cy="24" r="12.5" fill="#F08A24" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="24" cy="28" rx="6" ry="4.5" fill="#FFF1D6"/>
        <circle cx="19" cy="22" r="2.2" fill="${OUTLINE}"/>
        <circle cx="29" cy="22" r="2.2" fill="${OUTLINE}"/>
        <path d="M22 27h4l-2 2.2z" fill="#E85D75"/>
      </svg>`;
    case 'pogo':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#DCEBF5" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="26" r="13" fill="#263850" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="24" cy="29" rx="8.5" ry="7.5" fill="#FFFFFF"/>
        <path d="M12 19a12 11 0 0 1 24 0z" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="24" cy="8" r="3.2" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="19.5" cy="25" r="2.1" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="25" r="2.1" fill="${OUTLINE}"/>
        <polygon points="20.5,28 27.5,28 24,33" fill="#F59E0B" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    case 'robo':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#DCEAF7" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="13" y="33" width="22" height="8" rx="4" fill="#4E7AA8" stroke="${OUTLINE}" stroke-width="2"/>
        <line x1="24" y1="8.5" x2="24" y2="14.5" stroke="${OUTLINE}" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="24" cy="8" r="3.3" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.8"/>
        <rect x="7.5" y="20" width="4.5" height="9" rx="2" fill="#DCEAF7" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="36" y="20" width="4.5" height="9" rx="2" fill="#DCEAF7" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="11" y="14" width="26" height="20" rx="6" fill="#4E7AA8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M15 17.5h18" stroke="#8AB4DE" stroke-width="2" stroke-linecap="round"/>
        <rect x="14.5" y="19.5" width="19" height="8" rx="4" fill="${OUTLINE}"/>
        <rect x="17" y="21.8" width="5.5" height="3.4" rx="1.6" fill="#F5B727"/>
        <rect x="25.5" y="21.8" width="5.5" height="3.4" rx="1.6" fill="#F5B727"/>
        <rect x="18" y="29.5" width="12" height="2.4" rx="1.2" fill="#DCEAF7"/>
      </svg>`;
    case 'yeti':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#D8F1FA" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="11" y="32" width="26" height="9" rx="4.5" fill="#0D6499" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M14 17Q9 10 15 8Q17 12 19 14z" fill="#8CC5E3" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M34 17Q39 10 33 8Q31 12 29 14z" fill="#8CC5E3" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M24 10l4 3 5-1 3 5 3 6-2 7-4 5H15l-4-5-2-7 3-6 3-5 5 1z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2" stroke-linejoin="round"/>
        <ellipse cx="24" cy="25.5" rx="9.5" ry="7.5" fill="#8CC5E3" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="19.5" cy="23.5" r="2.2" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="23.5" r="2.2" fill="${OUTLINE}"/>
        <path d="M19 28.5h10" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
        <polygon points="20.5,28.5 22,31 23.5,28.5" fill="#FFFFFF"/>
        <polygon points="24.5,28.5 26,31 27.5,28.5" fill="#FFFFFF"/>
      </svg>`;
    case 'rexy':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#E0F5E5" stroke="${OUTLINE}" stroke-width="2"/>
        <polygon points="24,6 28,13 20,13" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="15,10 19,16 12,17" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="33,10 36,17 29,16" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <rect x="11" y="14" width="26" height="22" rx="11" fill="#2D9E5B" stroke="${OUTLINE}" stroke-width="2.3"/>
        <ellipse cx="24" cy="30" rx="8" ry="5" fill="#C8F4B8"/>
        <circle cx="19" cy="22" r="2.4" fill="${OUTLINE}"/>
        <circle cx="29" cy="22" r="2.4" fill="${OUTLINE}"/>
        <path d="M19 30h10" stroke="${OUTLINE}" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
  }
}

export function iconGoalieAvatar(id: IceBonkGoalieId): string {
  switch (id) {
    case 'wally':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#E8E1DC" stroke="${OUTLINE}" stroke-width="2"/>
        <rect x="10" y="30" width="28" height="11" rx="5" fill="#0D6499" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="24" cy="23" rx="14" ry="12" fill="#7A6356" stroke="${OUTLINE}" stroke-width="2.2"/>
        <ellipse cx="24" cy="27" rx="8" ry="5" fill="#D8C2B2"/>
        <path d="M19 30l-1.5 6.5L21 31M29 30l1.5 6.5L27 31" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="18.5" cy="19.5" r="2.2" fill="${OUTLINE}"/>
        <circle cx="29.5" cy="19.5" r="2.2" fill="${OUTLINE}"/>
      </svg>`;
    case 'frosty':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#D5EAF7" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="27" r="12" fill="#F2F8FC" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="13" y="14" width="22" height="4" rx="2" fill="#15293E"/>
        <rect x="17" y="6" width="14" height="9" rx="2" fill="#15293E"/>
        <rect x="17" y="12" width="14" height="2.6" fill="#D63A32"/>
        <circle cx="19.5" cy="24" r="2" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="24" r="2" fill="${OUTLINE}"/>
        <polygon points="24,25.5 34,27.5 24,29.5" fill="#EF7D22" stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round"/>
      </svg>`;
    case 'ollie':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#EDE0FA" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="12" cy="34" rx="4.2" ry="5.5" transform="rotate(-24 12 34)" fill="#8E58B8" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="20" cy="36.5" rx="4" ry="5" fill="#8E58B8" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="28" cy="36.5" rx="4" ry="5" fill="#8E58B8" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="36" cy="34" rx="4.2" ry="5.5" transform="rotate(24 36 34)" fill="#8E58B8" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="22.5" r="13.5" fill="#8E58B8" stroke="${OUTLINE}" stroke-width="2.2"/>
        <circle cx="18" cy="14" r="2.2" fill="#DEC9F2" opacity="0.85"/>
        <rect x="10.5" y="17.5" width="27" height="4.5" rx="2.2" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.8"/>
        <circle cx="19" cy="26.5" r="2.5" fill="${OUTLINE}"/>
        <circle cx="29" cy="26.5" r="2.5" fill="${OUTLINE}"/>
        <circle cx="18.3" cy="25.7" r="0.9" fill="#FFFFFF"/>
        <circle cx="28.3" cy="25.7" r="0.9" fill="#FFFFFF"/>
        <circle cx="24" cy="31" r="2.1" fill="#DEC9F2" stroke="${OUTLINE}" stroke-width="1.5"/>
      </svg>`;
    case 'santa':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#FDE8E7" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="26" r="12.5" fill="#FFD9BE" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M12 26a12 12 0 0 0 24 0v5a12 10 0 0 1-24 0z" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M11 20a13 13 0 0 1 26 0z" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2.2"/>
        <rect x="10" y="17.5" width="28" height="5" rx="2.5" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="34" cy="11" r="3" fill="#F5B727" stroke="${OUTLINE}" stroke-width="1.6"/>
        <circle cx="19.5" cy="24" r="2" fill="${OUTLINE}"/>
        <circle cx="28.5" cy="24" r="2" fill="${OUTLINE}"/>
      </svg>`;
    case 'tux':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#E2ECF5" stroke="${OUTLINE}" stroke-width="2"/>
        <path d="M19 14Q24 4 33 10Q28 13 28 15z" fill="#D63A32" stroke="${OUTLINE}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M11 26a13 13 0 0 1 26 0v10a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill="#7A8EA3" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M15 21a9 9 0 0 1 11-5.5" fill="none" stroke="#E2ECF5" stroke-width="2.4" stroke-linecap="round"/>
        <rect x="13" y="24" width="22" height="6.5" rx="3" fill="${OUTLINE}"/>
        <circle cx="19.5" cy="27.2" r="2" fill="#E2ECF5"/>
        <circle cx="28.5" cy="27.2" r="2" fill="#E2ECF5"/>
        <circle cx="15.5" cy="35" r="1.5" fill="#E2ECF5"/>
        <circle cx="32.5" cy="35" r="1.5" fill="#E2ECF5"/>
        <line x1="24" y1="31" x2="24" y2="39" stroke="#E2ECF5" stroke-width="1.6"/>
      </svg>`;
    case 'bobo':
      return `<svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="21" fill="#E3F2E8" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="14" cy="15" r="5" fill="#1F2937" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="34" cy="15" r="5" fill="#1F2937" stroke="${OUTLINE}" stroke-width="2"/>
        <circle cx="24" cy="25" r="13" fill="#FFFFFF" stroke="${OUTLINE}" stroke-width="2.2"/>
        <path d="M13 18a12 9 0 0 1 22 0z" fill="#2FA36B" stroke="${OUTLINE}" stroke-width="2"/>
        <ellipse cx="18.5" cy="24" rx="3.8" ry="3.2" fill="#1F2937"/>
        <ellipse cx="29.5" cy="24" rx="3.8" ry="3.2" fill="#1F2937"/>
        <circle cx="18.5" cy="23.5" r="1.3" fill="#FFFFFF"/>
        <circle cx="29.5" cy="23.5" r="1.3" fill="#FFFFFF"/>
        <circle cx="24" cy="29" r="2.2" fill="#1F2937"/>
      </svg>`;
  }
}
