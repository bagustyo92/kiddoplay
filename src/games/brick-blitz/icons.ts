import { getSegmentTheme } from './themes';
import type { OrbKind } from './types';

/**
 * Bespoke geometric SVG suite for Brick Blitz in the Chamfered Kinetic Vault
 * motif: 45-degree architectural bevels, machined cutouts, zero generic
 * thin-stroke icon packs, and zero Unicode emojis.
 */

export function renderBrickBlitzCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="bbCard-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#DCFCE7"/>
        <stop offset="100%" stop-color="#BAE6FD"/>
      </linearGradient>
      <linearGradient id="bbCard-arena" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#226B54"/>
        <stop offset="100%" stop-color="#194E40"/>
      </linearGradient>
      <linearGradient id="bbCard-steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E6EFF6"/>
        <stop offset="50%" stop-color="#C6D6E3"/>
        <stop offset="100%" stop-color="#9EB4C7"/>
      </linearGradient>
      <linearGradient id="bbCard-paddle" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF9A44"/>
        <stop offset="100%" stop-color="#E85D2A"/>
      </linearGradient>
      <radialGradient id="bbCard-gateHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#8CE99A" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#8CE99A" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bbCard-keyHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFD43B" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#FFD43B" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Sunlit mint-sky card backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#bbCard-bg)"/>

    <!-- Cheerful toy-arcade play window -->
    <polygon
      points="24,14 336,14 346,24 346,196 336,206 24,206 14,196 14,24"
      fill="url(#bbCard-arena)"
      stroke="#247347"
      stroke-width="3"
    />
    <polygon
      points="29,19 331,19 341,29 341,191 331,201 29,201 19,191 19,29"
      fill="none"
      stroke="#69DB7C"
      stroke-opacity="0.45"
      stroke-width="1.5"
    />

    <!-- Subtle interior guide ribs -->
    <path d="M52 24 L52 196 M308 24 L308 196" stroke="#2D8267" stroke-width="1.5"/>

    <!-- Dense beveled brick pockets flanking the upper vault -->
    <!-- Left pocket (emerald and amber bevel rows) -->
    <g>
      <rect x="34" y="30" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="61" y="30" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>
      <rect x="88" y="30" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="115" y="30" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>

      <rect x="34" y="44" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>
      <rect x="61" y="44" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="88" y="44" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="115" y="44" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>

      <rect x="34" y="58" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>
      <rect x="61" y="58" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="88" y="58" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>

      <rect x="34" y="72" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="61" y="72" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>
    </g>

    <!-- Top-center vault crown bricks -->
    <g>
      <rect x="142" y="30" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="168" y="30" width="24" height="11" fill="#F5C518" stroke="#FFF3B0" stroke-width="1.2"/>
      <rect x="194" y="30" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <!-- Key-Bomb diamond emblem on top-center gold brick -->
      <polygon points="180,32.5 184,35.5 180,38.5 176,35.5" fill="#141B21"/>
      <circle cx="180" cy="35.5" r="14" fill="url(#bbCard-keyHalo)"/>
    </g>

    <!-- Right pocket (symmetric emerald and amber bevel rows) -->
    <g>
      <rect x="221" y="30" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="248" y="30" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="275" y="30" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>
      <rect x="302" y="30" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>

      <rect x="221" y="44" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>
      <rect x="248" y="44" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="275" y="44" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
      <rect x="302" y="44" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>

      <rect x="248" y="58" width="24" height="11" fill="#40C057" stroke="#8CE99A" stroke-width="1"/>
      <rect x="275" y="58" width="24" height="11" fill="#2F9E44" stroke="#51CF66" stroke-width="1"/>
      <rect x="302" y="58" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>

      <rect x="275" y="72" width="24" height="11" fill="#237A35" stroke="#40C057" stroke-width="1"/>
      <rect x="302" y="72" width="24" height="11" fill="#D98E1F" stroke="#F5C518" stroke-width="1"/>
    </g>

    <!-- Chamfered brushed steel T-corridor walls -->
    <g fill="url(#bbCard-steel)" stroke="#9FB0BF" stroke-width="1.5">
      <!-- Left L-wall forming central corridor -->
      <polygon points="34,92 150,92 156,98 156,144 148,152 138,152 138,108 40,108 34,102"/>
      <!-- Right mirrored L-wall -->
      <polygon points="326,92 210,92 204,98 204,144 212,152 222,152 222,108 320,108 326,102"/>
    </g>
    <!-- Steel rivets -->
    <g fill="#232D35">
      <circle cx="44" cy="100" r="2"/>
      <circle cx="96" cy="100" r="2"/>
      <circle cx="147" cy="100" r="2"/>
      <circle cx="147" cy="142" r="2"/>
      <circle cx="316" cy="100" r="2"/>
      <circle cx="264" cy="100" r="2"/>
      <circle cx="213" cy="100" r="2"/>
      <circle cx="213" cy="142" r="2"/>
    </g>

    <!-- Kinetic launch trajectory into corridor -->
    <line x1="180" y1="180" x2="180" y2="112" stroke="#FFFFFF" stroke-width="2.2" stroke-dasharray="5 5" opacity="0.55"/>

    <!-- Lime x3 diamond splitter gate at corridor neck -->
    <circle cx="180" cy="106" r="26" fill="url(#bbCard-gateHalo)"/>
    <line x1="156" y1="106" x2="204" y2="106" stroke="#69DB7C" stroke-width="2.5"/>
    <polygon points="180,90 196,106 180,122 164,106" fill="#172A1C" stroke="#8CE99A" stroke-width="2.4"/>
    <!-- Bold geometric x3 inside diamond -->
    <path d="M172.5 102.5 L177.5 109.5 M177.5 102.5 L172.5 109.5" stroke="#B2F2BB" stroke-width="2.2" stroke-linecap="square"/>
    <path d="M181.5 102 H187.5 L184 105.6 H186.8 C188 105.6 188 109.6 185.6 109.6 H181.5" fill="none" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="square" stroke-linejoin="miter"/>

    <!-- Dynamic kinetic fan of white balls bursting above splitter gate -->
    <g stroke="#B2F2BB" stroke-linecap="round" opacity="0.7">
      <line x1="180" y1="92" x2="112" y2="70" stroke-width="2.4"/>
      <line x1="180" y1="92" x2="144" y2="54" stroke-width="2.6"/>
      <line x1="180" y1="92" x2="180" y2="52" stroke-width="2.8"/>
      <line x1="180" y1="92" x2="216" y2="54" stroke-width="2.6"/>
      <line x1="180" y1="92" x2="248" y2="70" stroke-width="2.4"/>
      <line x1="180" y1="92" x2="130" y2="82" stroke-width="1.8"/>
      <line x1="180" y1="92" x2="230" y2="82" stroke-width="1.8"/>
    </g>
    <g fill="#FFFFFF">
      <circle cx="112" cy="70" r="5"/>
      <circle cx="144" cy="54" r="5.2"/>
      <circle cx="180" cy="52" r="5.6"/>
      <circle cx="216" cy="54" r="5.2"/>
      <circle cx="248" cy="70" r="5"/>
      <circle cx="130" cy="82" r="4.2"/>
      <circle cx="230" cy="82" r="4.2"/>
      <circle cx="180" cy="144" r="5.2"/>
    </g>
    <!-- Crisp shattered brick shards -->
    <g>
      <rect x="122" y="61" width="5" height="5" fill="#40C057" transform="rotate(24 124 63)"/>
      <rect x="234" y="60" width="5" height="5" fill="#F5C518" transform="rotate(-18 236 62)"/>
      <rect x="162" y="46" width="4" height="4" fill="#F5C518" transform="rotate(35 164 48)"/>
      <rect x="196" y="45" width="4" height="4" fill="#40C057" transform="rotate(-30 198 47)"/>
    </g>

    <!-- Falling hexagonal +3 orb (left lane) -->
    <g transform="translate(88, 148)">
      <polygon points="0,-12 11,-6 11,6 0,12 -11,6 -11,-6" fill="#0D2A33" stroke="#3BC9DB" stroke-width="2.2"/>
      <path d="M-6 0 H-1 M-3.5 -2.5 V2.5" stroke="#99E9F2" stroke-width="1.9"/>
      <path d="M1.5 -3.5 H6.5 L3.8 0 H5.8 C7 0 7 3.5 4.8 3.5 H1.5" fill="none" stroke="#FFFFFF" stroke-width="1.9"/>
    </g>

    <!-- Falling emerald wide-paddle badge (right lane) -->
    <g transform="translate(272, 148)">
      <polygon points="-11,-7 11,-7 15,0 11,7 -11,7 -15,0" fill="#12301C" stroke="#51CF66" stroke-width="2.2"/>
      <path d="M-6 -3 L-10 0 L-6 3 M6 -3 L10 0 L6 3 M-8 0 H8" fill="none" stroke="#FFFFFF" stroke-width="1.9" stroke-linecap="square"/>
    </g>

    <!-- Chamfered Terracotta Hero Paddle -->
    <g transform="translate(180, 186)">
      <polygon points="-48,-7 48,-7 55,0 48,7 -48,7 -55,0" fill="url(#bbCard-paddle)" stroke="#FFF1E6" stroke-width="2"/>
      <polygon points="-34,-3 34,-3 37,0 34,3 -34,3 -37,0" fill="#2A1612"/>
      <polygon points="-14,-2.5 14,-2.5 16.5,0 14,2.5 -14,2.5 -16.5,0" fill="#F5C518"/>
    </g>
  </svg>`;
}

export function renderSegmentCrestSvg(segmentIndex: number, accentOverride?: string): string {
  const theme = getSegmentTheme(segmentIndex);
  const accent = accentOverride ?? theme.accent;
  const primary = theme.primary;
  const secondary = theme.secondary;

  let innerMark = '';
  switch (theme.segmentIndex) {
    case 0:
      // 0: Vault Keyhole
      innerMark = `
        <polygon points="15,12 33,12 37,16 37,32 33,36 15,36 11,32 11,16" fill="${primary}" fill-opacity="0.2" stroke="${primary}" stroke-width="2"/>
        <rect x="19" y="9" width="10" height="4" fill="${accent}"/>
        <polygon points="24,15 29,20 26.5,24 28,33 20,33 21.5,24 19,20" fill="${accent}"/>
        <circle cx="15" cy="16" r="1.5" fill="${secondary}"/>
        <circle cx="33" cy="16" r="1.5" fill="${secondary}"/>
        <circle cx="15" cy="32" r="1.5" fill="${secondary}"/>
        <circle cx="33" cy="32" r="1.5" fill="${secondary}"/>
      `;
      break;
    case 1:
      // 1: Prism Splitter
      innerMark = `
        <line x1="24" y1="39" x2="24" y2="29" stroke="${accent}" stroke-width="2.4"/>
        <line x1="24" y1="19" x2="12" y2="11" stroke="${primary}" stroke-width="2.4"/>
        <line x1="24" y1="19" x2="24" y2="9" stroke="${accent}" stroke-width="2.6"/>
        <line x1="24" y1="19" x2="36" y2="11" stroke="${secondary}" stroke-width="2.4"/>
        <polygon points="24,14 33,21 29,31 19,31 15,21" fill="${theme.surface}" stroke="${primary}" stroke-width="2.4"/>
        <polygon points="24,18 28,23 24,28 20,23" fill="${accent}"/>
      `;
      break;
    case 2:
      // 2: Detonator Crosshair
      innerMark = `
        <polygon points="18,11 30,11 37,18 37,30 30,37 18,37 11,30 11,18" fill="${primary}" fill-opacity="0.22" stroke="${primary}" stroke-width="2"/>
        <path d="M24 8 V15 M24 33 V40 M8 24 H15 M33 24 H40" stroke="${secondary}" stroke-width="2.4"/>
        <polygon points="24,16 32,24 24,32 16,24" fill="${primary}" stroke="${accent}" stroke-width="2"/>
        <rect x="22" y="22" width="4" height="4" fill="${accent}"/>
      `;
      break;
    case 3:
      // 3: Pinball Bumper Star
      innerMark = `
        <circle cx="24" cy="24" r="14" fill="${primary}" fill-opacity="0.22" stroke="${primary}" stroke-width="2.4"/>
        <circle cx="24" cy="24" r="9.5" fill="${theme.surface}" stroke="${secondary}" stroke-width="2.2"/>
        <polygon points="24,14 26.4,21.2 34,21.2 27.8,25.6 30.2,33 24,28.4 17.8,33 20.2,25.6 14,21.2 21.6,21.2" fill="${accent}"/>
      `;
      break;
    case 4:
      // 4: Fortress Gate
      innerMark = `
        <polygon points="10,13 20,13 20,20 17,24 20,28 20,35 10,35" fill="${primary}" fill-opacity="0.28" stroke="${primary}" stroke-width="2"/>
        <polygon points="38,13 28,13 28,20 31,24 28,28 28,35 38,35" fill="${primary}" fill-opacity="0.28" stroke="${primary}" stroke-width="2"/>
        <line x1="22" y1="10" x2="22" y2="38" stroke="${accent}" stroke-width="2"/>
        <line x1="26" y1="10" x2="26" y2="38" stroke="${accent}" stroke-width="2"/>
        <polygon points="24,20 28,24 24,28 20,24" fill="${accent}"/>
      `;
      break;
    case 5:
      // 5: Twin Wormhole Ring
      innerMark = `
        <polygon points="18,12 24,18 18,24 12,18" fill="none" stroke="${primary}" stroke-width="2.6"/>
        <polygon points="30,24 36,30 30,36 24,30" fill="none" stroke="${secondary}" stroke-width="2.6"/>
        <circle cx="18" cy="18" r="9" fill="none" stroke="${primary}" stroke-width="2"/>
        <circle cx="30" cy="30" r="9" fill="none" stroke="${secondary}" stroke-width="2"/>
        <line x1="20" y1="20" x2="28" y2="28" stroke="${accent}" stroke-width="2.6"/>
        <circle cx="18" cy="18" r="2.6" fill="${accent}"/>
        <circle cx="30" cy="30" r="2.6" fill="${accent}"/>
      `;
      break;
    case 6:
      // 6: Orbital Vortex
      innerMark = `
        <path d="M12 24 A12 12 0 0 1 30 13.6" fill="none" stroke="${primary}" stroke-width="2.8"/>
        <path d="M36 24 A12 12 0 0 1 18 34.4" fill="none" stroke="${secondary}" stroke-width="2.8"/>
        <path d="M16.5 24 A7.5 7.5 0 0 1 28 17.6" fill="none" stroke="${accent}" stroke-width="2"/>
        <path d="M31.5 24 A7.5 7.5 0 0 1 20 30.4" fill="none" stroke="${accent}" stroke-width="2"/>
        <polygon points="24,20 28,24 24,28 20,24" fill="${accent}"/>
        <rect x="29" y="11" width="4" height="4" fill="${primary}"/>
        <rect x="15" y="33" width="4" height="4" fill="${secondary}"/>
      `;
      break;
    default:
      // 7: Citadel Crown
      innerMark = `
        <polygon points="10,33 13,16 20,23 24,11 28,23 35,16 38,33" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="2.4" stroke-linejoin="miter"/>
        <rect x="11" y="33" width="26" height="4" fill="${accent}"/>
        <polygon points="24,19 28,25 24,31 20,25" fill="${secondary}" stroke="${primary}" stroke-width="1.5"/>
      `;
      break;
  }

  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <polygon points="12,3 36,3 45,12 45,36 36,45 12,45 3,36 3,12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="2.2"/>
    <polygon points="14,6 34,6 42,14 42,34 34,42 14,42 6,34 6,14" fill="${theme.ground}" stroke="${theme.border}" stroke-opacity="0.45" stroke-width="1"/>
    ${innerMark}
  </svg>`;
}

export const BLITZ_ICONS = {
  back: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="15,4 6,12 15,20 18,17.2 12.2,12 18,6.8" fill="currentColor"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 20,12 6,20" fill="currentColor"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="5,4 10,4 10,20 5,20" fill="currentColor"/><polygon points="14,4 19,4 19,20 14,20" fill="currentColor"/></svg>`,
  resume: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="3.5" height="16" fill="currentColor"/><polygon points="10,4 21,12 10,20" fill="currentColor"/></svg>`,
  fastForward: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="3,5 12.5,12 3,19" fill="currentColor"/><polygon points="12,5 21.5,12 12,19" fill="currentColor"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="3,9 8,9 13,4.5 13,19.5 8,15 3,15" fill="currentColor"/><polygon points="16,8 18.2,8 20,10 20,14 18.2,16 16,16 17.6,14 17.6,10" fill="currentColor"/><polygon points="19.5,5.5 22,8 22,16 19.5,18.5 18,17 20,15 20,9 18,7" fill="currentColor"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="3,9 8,9 13,4.5 13,19.5 8,15 3,15" fill="currentColor"/><polygon points="16,8.5 17.8,6.7 21.8,10.7 20,12.5 21.8,14.3 20,16.1 18.2,14.3 16.4,16.1 14.6,14.3 16.4,12.5 14.6,10.7 16.4,8.9" fill="currentColor"/></svg>`,
  armory: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 21,6.5 21,13.5 12,21.5 3,13.5 3,6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><polygon points="7,11 17,11 19,13 17,15 7,15 5,13" fill="currentColor"/><circle cx="12" cy="8" r="2" fill="currentColor"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6,4 18,4 17,12 14,15 10,15 7,12" fill="currentColor"/><path d="M6 6 H3 V10 L6 11.5 M18 6 H21 V10 L18 11.5" fill="none" stroke="currentColor" stroke-width="2.1"/><rect x="10.5" y="15" width="3" height="3.5" fill="currentColor"/><polygon points="7,18.5 17,18.5 18.5,21 5.5,21" fill="currentColor"/></svg>`,
  ironman: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,3 17,3 21,7 21,15 12,22 3,15 3,7" fill="none" stroke="currentColor" stroke-width="2.2"/><polygon points="12,6.5 16.5,11 12,17.5 7.5,11" fill="currentColor"/></svg>`,
  campaign: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="8" height="4.5" fill="currentColor"/><rect x="13" y="4" width="8" height="4.5" fill="currentColor"/><rect x="3" y="10" width="5" height="4.5" fill="currentColor"/><rect x="10" y="10" width="11" height="4.5" fill="currentColor"/><rect x="3" y="16" width="11" height="4.5" fill="currentColor"/><rect x="16" y="16" width="5" height="4.5" fill="currentColor"/></svg>`,
  heartFull: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,20.5 3.5,12 3.5,7.5 7.2,4 10.5,4 12,6.2 13.5,4 16.8,4 20.5,7.5 20.5,12" fill="currentColor"/></svg>`,
  heartEmpty: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,20 4,12 4,7.8 7.4,4.5 10.4,4.5 12,6.8 13.6,4.5 16.6,4.5 20,7.8 20,12" fill="none" stroke="currentColor" stroke-width="2.1"/></svg>`,
  starFull: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 14.9,8.7 21.8,9.5 16.7,14.2 18.1,21 12,17.6 5.9,21 7.3,14.2 2.2,9.5 9.1,8.7" fill="currentColor"/></svg>`,
  starEmpty: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3.4 14.6,9 20.8,9.8 16.2,14 17.5,20.2 12,17.1 6.5,20.2 7.8,14 3.2,9.8 9.4,9" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10 V7.5 L10 5.5 H14 L16 7.5 V10" fill="none" stroke="currentColor" stroke-width="2.2"/><polygon points="5,10 19,10 20,11 20,20 19,21 5,21 4,20 4,11" fill="currentColor"/><rect x="10.8" y="13.5" width="2.4" height="4.2" fill="#0D1114"/></svg>`,
  restart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.5 8.5 L15.5 5.5 H9 L5.5 9 V15 L9 18.5 H15.5 L18.5 15.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><polygon points="19.5,3.5 19.5,10.5 12.5,10.5" fill="currentColor"/></svg>`,
  kidsAssist: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="4,15 20,15 22,17.5 20,20 4,20 2,17.5" fill="currentColor"/><polygon points="12,3.5 17,8.5 14,8.5 14,12.5 10,12.5 10,8.5 7,8.5" fill="currentColor"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2.5 20.5,6 20.5,13 12,21.5 3.5,13 3.5,6" fill="currentColor"/><polygon points="12,6.5 16.5,8.5 16.5,12.2 12,16.8 7.5,12.2 7.5,8.5" fill="#0D1114"/></svg>`,
  warning: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,3 22,20 2,20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter"/><rect x="10.8" y="9" width="2.4" height="5.5" fill="currentColor"/><rect x="10.8" y="16.2" width="2.4" height="2.2" fill="currentColor"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6.2,4 12,9.8 17.8,4 20,6.2 14.2,12 20,17.8 17.8,20 12,14.2 6.2,20 4,17.8 9.8,12 4,6.2" fill="currentColor"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="9,4 18,12 9,20 6.5,17.4 12.6,12 6.5,6.6" fill="currentColor"/></svg>`,
} as const;

export function renderOrbGlyphSvg(kind: OrbKind): string {
  switch (kind) {
    case 'plus3':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,3 31,10.5 31,25.5 18,33 5,25.5 5,10.5" fill="#0D2C36" stroke="#3BC9DB" stroke-width="2.5"/>
        <path d="M9.5 18 H16.5 M13 14.5 V21.5" stroke="#99E9F2" stroke-width="2.4" stroke-linecap="square"/>
        <path d="M19.5 13.5 H26 L22.5 17.6 H25 C26.6 17.6 26.6 22.4 23.6 22.4 H19.2" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="square"/>
      </svg>`;
    case 'mul3':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,3 33,18 18,33 3,18" fill="#132B18" stroke="#69DB7C" stroke-width="2.5"/>
        <path d="M10.5 15 L16 21 M16 15 L10.5 21" stroke="#B2F2BB" stroke-width="2.4" stroke-linecap="square"/>
        <path d="M19.2 14 H25.2 L22 17.8 H24.5 C26 17.8 26 22 23.2 22 H19" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="square"/>
      </svg>`;
    case 'wide':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="9,9 27,9 33,18 27,27 9,27 3,18" fill="#102C20" stroke="#40C057" stroke-width="2.5"/>
        <path d="M13 13 L8 18 L13 23 M23 13 L28 18 L23 23 M10 18 H26" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="square"/>
      </svg>`;
    case 'fire':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,3 29,14 26,31 18,34 10,31 7,14" fill="#36140D" stroke="#FF6B4A" stroke-width="2.5"/>
        <polygon points="18,9 24,18 21,27 18,24 15,27 12,18" fill="#FFD166"/>
        <polygon points="18,14 21,19 18,23 15,19" fill="#FFFFFF"/>
      </svg>`;
    case 'laser':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="9,4 27,4 32,9 32,27 27,32 9,32 4,27 4,9" fill="#10292B" stroke="#2EC4B6" stroke-width="2.5"/>
        <rect x="11.5" y="10" width="3.5" height="16" fill="#FF9F1C"/>
        <rect x="21" y="10" width="3.5" height="16" fill="#FF9F1C"/>
        <polygon points="13.25,7 16,10.5 10.5,10.5" fill="#FFFFFF"/>
        <polygon points="22.75,7 25.5,10.5 20,10.5" fill="#FFFFFF"/>
      </svg>`;
    case 'mega':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="12,3 24,3 33,12 33,24 24,33 12,33 3,24 3,12" fill="#2E220D" stroke="#F7D060" stroke-width="2.5"/>
        <circle cx="18" cy="18" r="8.5" fill="#C85A32" stroke="#FFF1C1" stroke-width="2"/>
        <circle cx="15.5" cy="15.5" r="2.5" fill="#FFFFFF"/>
      </svg>`;
    case 'mul5':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,2 23,11 34,13 26,21 28,32 18,27 8,32 10,21 2,13 13,11" fill="#332308" stroke="#FFB703" stroke-width="2.2"/>
        <path d="M10.5 15 L15.5 21 M15.5 15 L10.5 21" stroke="#FFF1C1" stroke-width="2.2" stroke-linecap="square"/>
        <path d="M25 14 H19.5 V17.5 H23.2 C25.8 17.5 25.8 22 22.8 22 H19" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="square"/>
      </svg>`;
    case 'heart':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="18,4 31,11 31,23 18,33 5,23 5,11" fill="#33111A" stroke="#FF6B8B" stroke-width="2.4"/>
        <polygon points="18,26 10.5,18.5 10.5,14.5 13.5,11.5 16.5,11.5 18,13.5 19.5,11.5 22.5,11.5 25.5,14.5 25.5,18.5" fill="#FF8FA3"/>
      </svg>`;
    case 'shrink':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="12,3 24,3 33,12 33,24 24,33 12,33 3,24 3,12" fill="#33110D" stroke="#FF5A36" stroke-width="2.6"/>
        <path d="M8 13 L14 18 L8 23 M28 13 L22 18 L28 23 M18 11 V25" fill="none" stroke="#FFF1C1" stroke-width="2.4" stroke-linecap="square"/>
      </svg>`;
    case 'fast':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="12,3 24,3 33,12 33,24 24,33 12,33 3,24 3,12" fill="#360D15" stroke="#FF4D4F" stroke-width="2.6"/>
        <polygon points="9,12 17,18 9,24 12,18" fill="#FFB703"/>
        <polygon points="18,12 26,18 18,24 21,18" fill="#FFFFFF"/>
      </svg>`;
    case 'halve':
      return `<svg viewBox="0 0 36 36" aria-hidden="true">
        <polygon points="12,3 24,3 33,12 33,24 24,33 12,33 3,24 3,12" fill="#330F0F" stroke="#FF4D4F" stroke-width="2.6"/>
        <line x1="10" y1="24" x2="17" y2="12" stroke="#FFB703" stroke-width="2.6" stroke-linecap="square"/>
        <path d="M19.5 14.5 H25.2 V18 H20 V22.2 H25.8" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="square"/>
      </svg>`;
  }
}
