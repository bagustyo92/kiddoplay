import type { ProfileId } from '../core/types';

export function renderAvatarSvg(id: ProfileId): string {
  if (id === 'dino') {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#E6FAEC"/>
      <!-- Spikes -->
      <path d="M35 28 L42 15 L50 26 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M52 24 L60 10 L68 24 Z" fill="#FF9A44" stroke="#D96B16" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M70 26 L78 15 L85 28 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Dino head -->
      <ellipse cx="60" cy="68" rx="38" ry="34" fill="#52C472" stroke="#2EA352" stroke-width="4"/>
      <ellipse cx="60" cy="82" rx="22" ry="13" fill="#A8F0BE"/>
      <!-- Cheeks -->
      <ellipse cx="34" cy="72" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.75"/>
      <ellipse cx="86" cy="72" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.75"/>
      <!-- Eyes -->
      <circle cx="44" cy="56" r="10.5" fill="#FFFFFF" stroke="#227A3E" stroke-width="2.5"/>
      <circle cx="76" cy="56" r="10.5" fill="#FFFFFF" stroke="#227A3E" stroke-width="2.5"/>
      <circle cx="46" cy="55" r="5" fill="#233240"/>
      <circle cx="78" cy="55" r="5" fill="#233240"/>
      <circle cx="48" cy="52" r="2" fill="#FFFFFF"/>
      <circle cx="80" cy="52" r="2" fill="#FFFFFF"/>
      <!-- Smile -->
      <path d="M46 77 Q60 90 74 77" fill="none" stroke="#1E7438" stroke-width="4.5" stroke-linecap="round"/>
    </svg>`;
  }

  if (id === 'bunny') {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#FFEAF4"/>
      <!-- Ears -->
      <ellipse cx="42" cy="30" rx="11" ry="26" transform="rotate(-10 42 30)" fill="#FFFDF9" stroke="#E04D8E" stroke-width="3.5"/>
      <ellipse cx="42" cy="31" rx="5.5" ry="17" transform="rotate(-10 42 31)" fill="#FFB3D2"/>
      <ellipse cx="78" cy="30" rx="11" ry="26" transform="rotate(10 78 30)" fill="#FFFDF9" stroke="#E04D8E" stroke-width="3.5"/>
      <ellipse cx="78" cy="31" rx="5.5" ry="17" transform="rotate(10 78 31)" fill="#FFB3D2"/>
      <!-- Head -->
      <circle cx="60" cy="70" r="34" fill="#FFFDF9" stroke="#E04D8E" stroke-width="4"/>
      <!-- Cheeks -->
      <ellipse cx="36" cy="75" rx="7.5" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
      <ellipse cx="84" cy="75" rx="7.5" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
      <!-- Eyes -->
      <circle cx="46" cy="63" r="8.5" fill="#2B2D42"/>
      <circle cx="74" cy="63" r="8.5" fill="#2B2D42"/>
      <circle cx="49" cy="59" r="3" fill="#FFFFFF"/>
      <circle cx="77" cy="59" r="3" fill="#FFFFFF"/>
      <!-- Cute nose & smile -->
      <ellipse cx="60" cy="73" rx="5.5" ry="4" fill="#FF6B9D"/>
      <path d="M51 81 Q60 89 69 81" fill="none" stroke="#B83B73" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }

  // Fox
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#FFF1E2"/>
    <!-- Fox Ears -->
    <path d="M26 56 L30 18 L54 40 Z" fill="#FF9A44" stroke="#D16210" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 48 L34 27 L47 40 Z" fill="#FFE0B5"/>
    <path d="M94 56 L90 18 L66 40 Z" fill="#FF9A44" stroke="#D16210" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M88 48 L86 27 L73 40 Z" fill="#FFE0B5"/>
    <!-- Head -->
    <ellipse cx="60" cy="68" rx="37" ry="33" fill="#FF9A44" stroke="#D16210" stroke-width="4"/>
    <!-- Cream cheeks -->
    <path d="M26 70 Q42 62 60 84 Q78 62 94 70 Q88 97 60 100 Q32 97 26 70 Z" fill="#FFF7EB"/>
    <!-- Eyes -->
    <circle cx="44" cy="60" r="8" fill="#2B2D42"/>
    <circle cx="76" cy="60" r="8" fill="#2B2D42"/>
    <circle cx="47" cy="56" r="3" fill="#FFFFFF"/>
    <circle cx="79" cy="56" r="3" fill="#FFFFFF"/>
    <!-- Nose & Smile -->
    <ellipse cx="60" cy="76" rx="6.5" ry="4.5" fill="#2B2D42"/>
    <path d="M51 84 Q60 92 69 84" fill="none" stroke="#9C4308" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

export function renderSnakeCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="meadowCardBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C8F7DC"/>
        <stop offset="100%" stop-color="#7EE09B"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#meadowCardBg)"/>
    <!-- Soft meadow hills -->
    <ellipse cx="80" cy="215" rx="130" ry="60" fill="#63CF82"/>
    <ellipse cx="290" cy="220" rx="140" ry="70" fill="#52C472"/>
    <!-- Flowers -->
    <circle cx="52" cy="56" r="7" fill="#FFF3B0"/>
    <circle cx="308" cy="48" r="8" fill="#FFD6E7"/>
    <circle cx="290" cy="176" r="6" fill="#FFFFFF" opacity="0.8"/>
    <!-- Cute small rival snake -->
    <circle cx="272" cy="90" r="14" fill="#FF8FAB"/>
    <circle cx="288" cy="96" r="12" fill="#FF7597"/>
    <circle cx="302" cy="105" r="10" fill="#FF8FAB"/>
    <circle cx="256" cy="86" r="17" fill="#FF7597" stroke="#D63B66" stroke-width="3"/>
    <circle cx="251" cy="82" r="4.5" fill="#FFFFFF"/>
    <circle cx="250" cy="82" r="2.2" fill="#222"/>
    <!-- Main hero snake coiled happily -->
    <circle cx="72" cy="158" r="21" fill="#27AE60"/>
    <circle cx="102" cy="168" r="24" fill="#2ECC71"/>
    <circle cx="136" cy="162" r="26" fill="#58D68D"/>
    <circle cx="166" cy="140" r="28" fill="#2ECC71"/>
    <circle cx="176" cy="104" r="30" fill="#58D68D"/>
    <!-- Hero Head -->
    <circle cx="144" cy="86" r="37" fill="#46D178" stroke="#1E8E49" stroke-width="5"/>
    <!-- Crown -->
    <path d="M122 55 L128 33 L144 47 L160 33 L166 55 Z" fill="#FFD93D" stroke="#E09F00" stroke-width="4" stroke-linejoin="round"/>
    <!-- Eyes -->
    <circle cx="130" cy="80" r="11" fill="#FFFFFF" stroke="#1E8E49" stroke-width="2.5"/>
    <circle cx="158" cy="80" r="11" fill="#FFFFFF" stroke="#1E8E49" stroke-width="2.5"/>
    <circle cx="134" cy="79" r="5" fill="#233240"/>
    <circle cx="162" cy="79" r="5" fill="#233240"/>
    <circle cx="136" cy="76" r="2" fill="#FFFFFF"/>
    <circle cx="164" cy="76" r="2" fill="#FFFFFF"/>
    <!-- Rosy cheeks & Smile -->
    <ellipse cx="118" cy="96" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
    <ellipse cx="170" cy="96" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
    <path d="M132 98 Q144 112 156 98" fill="none" stroke="#176E38" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Juicy apple -->
    <circle cx="222" cy="134" r="18" fill="#FF595E" stroke="#C0392B" stroke-width="3.5"/>
    <path d="M222 116 Q226 104 234 107" fill="none" stroke="#795548" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="232" cy="112" rx="7" ry="4" fill="#6BCB77" transform="rotate(-25 232 112)"/>
    <!-- Golden berry -->
    <circle cx="90" cy="94" r="12" fill="#FFD93D" stroke="#E09F00" stroke-width="3"/>
    <circle cx="272" cy="152" r="13" fill="#9B5DE5" stroke="#6E35B8" stroke-width="3"/>
  </svg>`;
}

export function renderBouncyRollCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="rollSkyBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#8EE3FF"/>
        <stop offset="65%" stop-color="#C9F2FF"/>
        <stop offset="100%" stop-color="#FFF5D6"/>
      </linearGradient>
      <linearGradient id="rollTrackGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFE28A"/>
        <stop offset="100%" stop-color="#FFB74D"/>
      </linearGradient>
      <linearGradient id="rainbowBallGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FF6B6B"/>
        <stop offset="28%" stop-color="#FFD93D"/>
        <stop offset="56%" stop-color="#6BCB77"/>
        <stop offset="80%" stop-color="#4D96FF"/>
        <stop offset="100%" stop-color="#C77DFF"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#rollSkyBg)"/>
    <!-- Fluffy clouds -->
    <g fill="#FFFFFF" opacity="0.92">
      <circle cx="54" cy="46" r="18"/><circle cx="74" cy="42" r="22"/><circle cx="95" cy="48" r="16"/>
      <circle cx="282" cy="42" r="16"/><circle cx="302" cy="36" r="21"/><circle cx="322" cy="44" r="15"/>
    </g>
    <!-- Perspective Sky Track -->
    <polygon points="140,74 220,74 334,220 26,220" fill="url(#rollTrackGrad)" stroke="#E08E2B" stroke-width="4"/>
    <!-- Soft colorful side guardrails -->
    <polygon points="132,74 143,74 34,220 14,220" fill="#FF7EB6" stroke="#D14784" stroke-width="2.5"/>
    <polygon points="217,74 228,74 346,220 326,220" fill="#5AC8FA" stroke="#228CC7" stroke-width="2.5"/>
    <!-- Rainbow boost chevron on track -->
    <path d="M135 190 L180 165 L225 190" fill="none" stroke="#6BCB77" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M148 164 L180 145 L212 164" fill="none" stroke="#4D96FF" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Mini Bowling Pins near horizon -->
    <g>
      <ellipse cx="164" cy="70" rx="6" ry="12" fill="#FFFFFF" stroke="#FF595E" stroke-width="2.5"/>
      <ellipse cx="180" cy="66" rx="7" ry="14" fill="#FFFFFF" stroke="#4D96FF" stroke-width="2.5"/>
      <ellipse cx="196" cy="70" rx="6" ry="12" fill="#FFFFFF" stroke="#6BCB77" stroke-width="2.5"/>
    </g>
    <!-- Golden floating coins along path -->
    <circle cx="152" cy="112" r="10" fill="#FFD93D" stroke="#D98B00" stroke-width="3"/>
    <circle cx="180" cy="96" r="11" fill="#FFD93D" stroke="#D98B00" stroke-width="3"/>
    <circle cx="208" cy="112" r="10" fill="#FFD93D" stroke="#D98B00" stroke-width="3"/>
    <!-- Hero Rainbow Ball with cute glossy highlight & motion sparkles -->
    <ellipse cx="180" cy="186" rx="40" ry="12" fill="rgba(160, 95, 20, 0.25)"/>
    <circle cx="180" cy="144" r="42" fill="url(#rainbowBallGrad)" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M146 130 Q180 112 214 130" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="5" stroke-linecap="round"/>
    <path d="M144 156 Q180 174 216 156" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="163" cy="123" rx="12" ry="7" transform="rotate(-24 163 123)" fill="#FFFFFF" opacity="0.72"/>
    <!-- Sparkles -->
    <path d="M114 132 L118 140 L126 144 L118 148 L114 156 L110 148 L102 144 L110 140 Z" fill="#FFD93D"/>
    <path d="M248 120 L251 127 L258 130 L251 133 L248 140 L245 133 L238 130 L245 127 Z" fill="#FFFFFF"/>
  </svg>`;
}

export function renderStarPopCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="starPopCardBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4A3F9E"/>
        <stop offset="55%" stop-color="#6F5BD4"/>
        <stop offset="100%" stop-color="#9A7DF0"/>
      </linearGradient>
      <linearGradient id="rocketFlame" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFF3B0"/>
        <stop offset="55%" stop-color="#FFD93D"/>
        <stop offset="100%" stop-color="#FF7B54"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#starPopCardBg)"/>
    <!-- Soft nebula glows -->
    <circle cx="72" cy="54" r="52" fill="#FF9EBB" opacity="0.22"/>
    <circle cx="294" cy="158" r="64" fill="#64DFDF" opacity="0.22"/>
    <!-- Twinkling stars -->
    <circle cx="44" cy="40" r="3.5" fill="#FFF3B0"/>
    <circle cx="96" cy="28" r="2.5" fill="#FFFFFF"/>
    <circle cx="318" cy="44" r="3.5" fill="#FFF3B0"/>
    <circle cx="268" cy="28" r="2.5" fill="#FFFFFF"/>
    <circle cx="48" cy="176" r="3" fill="#B8F2E6"/>
    <circle cx="320" cy="178" r="4" fill="#FFD93D"/>

    <!-- Cute Donut UFO Enemy (Top Right) -->
    <g transform="translate(268, 72) rotate(8)">
      <ellipse cx="0" cy="4" rx="34" ry="17" fill="#FF9EBB" stroke="#C94A76" stroke-width="3.5"/>
      <ellipse cx="0" cy="2" rx="14" ry="7" fill="#4A3F9E"/>
      <path d="M-24 -2 Q-12 -14 0 -10 Q12 -14 24 -2" fill="none" stroke="#FFE066" stroke-width="4" stroke-linecap="round"/>
      <circle cx="-12" cy="-10" r="14" fill="#A8F0FF" stroke="#3FA7D6" stroke-width="3" opacity="0.85"/>
      <circle cx="-16" cy="-12" r="4" fill="#233240"/>
      <circle cx="-7" cy="-12" r="4" fill="#233240"/>
      <circle cx="-15" cy="-13.5" r="1.4" fill="#FFFFFF"/>
      <circle cx="-6" cy="-13.5" r="1.4" fill="#FFFFFF"/>
      <path d="M-15 -6 Q-11.5 -2 -8 -6" fill="none" stroke="#233240" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="14" cy="10" r="3" fill="#6BCB77"/>
      <circle cx="-18" cy="10" r="3" fill="#FFD93D"/>
      <circle cx="2" cy="14" r="3" fill="#4D96FF"/>
    </g>

    <!-- Cute Sleepy Cloud Enemy (Top Left) -->
    <g transform="translate(86, 78) rotate(-6)">
      <circle cx="-18" cy="6" r="16" fill="#FFFFFF"/>
      <circle cx="18" cy="6" r="16" fill="#FFFFFF"/>
      <circle cx="0" cy="-4" r="21" fill="#FFFFFF"/>
      <ellipse cx="0" cy="10" rx="28" ry="14" fill="#FFFFFF"/>
      <path d="M-12 -22 L-8 -33 L0 -25 L8 -33 L12 -22 Z" fill="#FFD93D" stroke="#E09F00" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="-8" cy="2" r="3.5" fill="#2B2D42"/>
      <circle cx="8" cy="2" r="3.5" fill="#2B2D42"/>
      <circle cx="-7" cy="0.5" r="1.2" fill="#FFFFFF"/>
      <circle cx="9" cy="0.5" r="1.2" fill="#FFFFFF"/>
      <ellipse cx="-16" cy="7" rx="4.5" ry="2.8" fill="#FF8FA3" opacity="0.7"/>
      <ellipse cx="16" cy="7" rx="4.5" ry="2.8" fill="#FF8FA3" opacity="0.7"/>
      <path d="M-4 9 Q0 14 4 9" fill="none" stroke="#4A5568" stroke-width="2.4" stroke-linecap="round"/>
    </g>

    <!-- Rainbow Star Projectiles Shooting Upward -->
    <path d="M178 106 L181 97 L184 106 L193 109 L184 112 L181 121 L178 112 L169 109 Z" fill="#FFD93D" stroke="#FFF9D6" stroke-width="2"/>
    <path d="M142 94 L144.5 87 L147 94 L154 96.5 L147 99 L144.5 106 L142 99 L135 96.5 Z" fill="#64DFDF" stroke="#FFFFFF" stroke-width="1.8"/>
    <path d="M214 94 L216.5 87 L219 94 L226 96.5 L219 99 L216.5 106 L214 99 L207 96.5 Z" fill="#FF8FAB" stroke="#FFFFFF" stroke-width="1.8"/>
    <!-- Popped confetti sparkles -->
    <circle cx="195" cy="56" r="5" fill="#FFD93D"/>
    <circle cx="164" cy="48" r="4" fill="#6BCB77"/>
    <circle cx="212" cy="44" r="4.5" fill="#FF7EB6"/>

    <!-- Hero Smiling Rocket (Bottom Center) -->
    <g transform="translate(180, 162)">
      <!-- Flame -->
      <path d="M-12 24 Q0 52 12 24 Z" fill="url(#rocketFlame)"/>
      <!-- Wings -->
      <path d="M-22 6 L-40 26 L-18 24 Z" fill="#FF595E" stroke="#B82936" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M22 6 L40 26 L18 24 Z" fill="#FF595E" stroke="#B82936" stroke-width="3.5" stroke-linejoin="round"/>
      <!-- Body -->
      <path d="M0 -42 C22 -26 26 4 20 26 L-20 26 C-26 4 -22 -26 0 -42 Z" fill="#FFFDF7" stroke="#2D3A6E" stroke-width="4" stroke-linejoin="round"/>
      <!-- Nose cone -->
      <path d="M0 -42 C10 -34 15 -24 17 -16 L-17 -16 C-15 -24 -10 -34 0 -42 Z" fill="#FF595E"/>
      <!-- Window / Cute face -->
      <circle cx="0" cy="0" r="14" fill="#7BDFF2" stroke="#2D7CA8" stroke-width="3.5"/>
      <circle cx="-5" cy="-2" r="3" fill="#233240"/>
      <circle cx="5" cy="-2" r="3" fill="#233240"/>
      <circle cx="-4" cy="-3.3" r="1.1" fill="#FFFFFF"/>
      <circle cx="6" cy="-3.3" r="1.1" fill="#FFFFFF"/>
      <path d="M-4 4 Q0 8 4 4" fill="none" stroke="#1E5274" stroke-width="2.2" stroke-linecap="round"/>
      <!-- Stripe -->
      <rect x="-18" y="18" width="36" height="7" rx="3" fill="#FFD93D"/>
    </g>
  </svg>`;
}

export function renderJellyBlocksCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="jellyCardBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFF2C2"/>
        <stop offset="55%" stop-color="#FFD6EC"/>
        <stop offset="100%" stop-color="#D7EEFF"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#jellyCardBg)"/>
    <!-- Soft pastel rainbow arc -->
    <path d="M40 198 A140 140 0 0 1 320 198" fill="none" stroke="#FF8FAB" stroke-width="14" stroke-linecap="round" opacity="0.35"/>
    <path d="M58 198 A122 122 0 0 1 302 198" fill="none" stroke="#FFD93D" stroke-width="14" stroke-linecap="round" opacity="0.4"/>
    <path d="M76 198 A104 104 0 0 1 284 198" fill="none" stroke="#7BDFF2" stroke-width="14" stroke-linecap="round" opacity="0.4"/>

    <!-- Sparkles -->
    <path d="M56 48 L59 38 L62 48 L72 51 L62 54 L59 64 L56 54 L46 51 Z" fill="#FFD93D" stroke="#F59E0B" stroke-width="1.5"/>
    <path d="M304 54 L306.5 46 L309 54 L317 56.5 L309 59 L306.5 67 L304 59 L296 56.5 Z" fill="#FF7EB6" stroke="#FFFFFF" stroke-width="1.5"/>
    <circle cx="84" cy="96" r="5" fill="#FFFFFF" opacity="0.8"/>
    <circle cx="282" cy="108" r="6" fill="#FFFFFF" opacity="0.8"/>

    <!-- Bottom row of cute jelly blocks -->
    <!-- Strawberry block -->
    <g transform="translate(88, 142)">
      <rect width="46" height="46" rx="13" fill="#FF6B8B" stroke="#D63B66" stroke-width="3.5"/>
      <rect x="7" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <circle cx="15" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="31" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="16.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <circle cx="32.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <path d="M19 31 Q23 36 27 31" fill="none" stroke="#8C1D40" stroke-width="2.6" stroke-linecap="round"/>
    </g>

    <!-- Mint block -->
    <g transform="translate(138, 142)">
      <rect width="46" height="46" rx="13" fill="#52D681" stroke="#229954" stroke-width="3.5"/>
      <rect x="7" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <circle cx="15" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="31" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="16.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <circle cx="32.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <path d="M18 31 Q23 37 28 31" fill="none" stroke="#166938" stroke-width="2.6" stroke-linecap="round"/>
    </g>

    <!-- Sky blue block -->
    <g transform="translate(188, 142)">
      <rect width="46" height="46" rx="13" fill="#4FC3F7" stroke="#1B87C4" stroke-width="3.5"/>
      <rect x="7" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.55"/>
      <circle cx="15" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="31" cy="24" r="3.4" fill="#2B2D42"/>
      <circle cx="16.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <circle cx="32.2" cy="22.8" r="1.2" fill="#FFFFFF"/>
      <path d="M19 31 Q23 36 27 31" fill="none" stroke="#145885" stroke-width="2.6" stroke-linecap="round"/>
    </g>

    <!-- Special Star block -->
    <g transform="translate(238, 142)">
      <rect width="46" height="46" rx="13" fill="#FFD93D" stroke="#D98B00" stroke-width="3.5"/>
      <rect x="7" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.6"/>
      <path d="M23 11 L26.2 19 L34.8 19.8 L28.2 25.4 L30.2 33.8 L23 29.2 L15.8 33.8 L17.8 25.4 L11.2 19.8 L19.8 19 Z" fill="#FFFDF2" stroke="#D98B00" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <!-- Falling T-shaped Grape Jelly piece with cute smiling faces -->
    <g transform="translate(113, 38) rotate(-4 70 46)">
      <!-- Ghost dashed trail lines -->
      <line x1="23" y1="-16" x2="23" y2="-4" stroke="#B388FF" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"/>
      <line x1="73" y1="-22" x2="73" y2="-6" stroke="#B388FF" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"/>
      <line x1="123" y1="-16" x2="123" y2="-4" stroke="#B388FF" stroke-width="3" stroke-linecap="round" stroke-dasharray="4 5"/>

      <!-- Left cube -->
      <rect x="0" y="0" width="46" height="46" rx="13" fill="#B388FF" stroke="#7B43D6" stroke-width="3.5"/>
      <rect x="7" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <!-- Center cube with happy face -->
      <rect x="50" y="0" width="46" height="46" rx="13" fill="#B388FF" stroke="#7B43D6" stroke-width="3.5"/>
      <rect x="57" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <circle cx="65" cy="24" r="3.6" fill="#2B2D42"/>
      <circle cx="81" cy="24" r="3.6" fill="#2B2D42"/>
      <circle cx="66.2" cy="22.8" r="1.3" fill="#FFFFFF"/>
      <circle cx="82.2" cy="22.8" r="1.3" fill="#FFFFFF"/>
      <ellipse cx="59" cy="29" rx="3.6" ry="2.2" fill="#FF8FAB" opacity="0.8"/>
      <ellipse cx="87" cy="29" rx="3.6" ry="2.2" fill="#FF8FAB" opacity="0.8"/>
      <path d="M68 31 Q73 37 78 31" fill="none" stroke="#4D2299" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Right cube -->
      <rect x="100" y="0" width="46" height="46" rx="13" fill="#B388FF" stroke="#7B43D6" stroke-width="3.5"/>
      <rect x="107" y="6" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <!-- Bottom stem cube -->
      <rect x="50" y="50" width="46" height="46" rx="13" fill="#FF9F43" stroke="#D96B16" stroke-width="3.5"/>
      <rect x="57" y="56" width="18" height="7" rx="3.5" fill="#FFFFFF" opacity="0.5"/>
      <circle cx="65" cy="74" r="3.4" fill="#2B2D42"/>
      <circle cx="81" cy="74" r="3.4" fill="#2B2D42"/>
      <circle cx="66.2" cy="72.8" r="1.2" fill="#FFFFFF"/>
      <circle cx="82.2" cy="72.8" r="1.2" fill="#FFFFFF"/>
      <path d="M69 81 Q73 86 77 81" fill="none" stroke="#8C3E06" stroke-width="2.6" stroke-linecap="round"/>
    </g>
  </svg>`;
}

export function renderTinyTurboCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="turboSkyBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#5AC8FF"/>
        <stop offset="58%" stop-color="#B8EDFF"/>
        <stop offset="100%" stop-color="#FFF4C8"/>
      </linearGradient>
      <linearGradient id="turboRoadGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#6B728E"/>
        <stop offset="100%" stop-color="#454B63"/>
      </linearGradient>
      <linearGradient id="turboRainbowArch" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FF5A5A"/>
        <stop offset="22%" stop-color="#FFA53D"/>
        <stop offset="45%" stop-color="#FFE14D"/>
        <stop offset="68%" stop-color="#4DDB7A"/>
        <stop offset="86%" stop-color="#4DB8FF"/>
        <stop offset="100%" stop-color="#9B6BFF"/>
      </linearGradient>
      <linearGradient id="turboKartBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FF6A6A"/>
        <stop offset="100%" stop-color="#E53935"/>
      </linearGradient>
    </defs>

    <!-- Sky backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#turboSkyBg)"/>

    <!-- Sunny clouds & soft meadow hills -->
    <g fill="#FFFFFF" opacity="0.9">
      <circle cx="54" cy="40" r="15"/><circle cx="72" cy="35" r="19"/><circle cx="92" cy="42" r="14"/>
      <circle cx="288" cy="36" r="14"/><circle cx="306" cy="31" r="18"/><circle cx="324" cy="39" r="13"/>
    </g>
    <ellipse cx="72" cy="176" rx="118" ry="62" fill="#7BD65A"/>
    <ellipse cx="298" cy="172" rx="126" ry="66" fill="#5EC249"/>

    <!-- Rainbow tunnel arch in background -->
    <path d="M126 116 A64 64 0 0 1 254 116" fill="none" stroke="url(#turboRainbowArch)" stroke-width="14" stroke-linecap="round"/>
    <path d="M140 116 A50 50 0 0 1 240 116" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.7"/>

    <!-- Curving Speedway Track -->
    <path d="M148 106 Q190 128 112 220 L318 220 Q232 142 226 106 Z" fill="url(#turboRoadGrad)"/>
    <!-- Red & White Curbs -->
    <path d="M148 106 Q188 128 112 220" fill="none" stroke="#FF4D4D" stroke-width="10" stroke-linecap="round"/>
    <path d="M148 106 Q188 128 112 220" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-dasharray="14 14"/>
    <path d="M226 106 Q234 144 318 220" fill="none" stroke="#FF4D4D" stroke-width="10" stroke-linecap="round"/>
    <path d="M226 106 Q234 144 318 220" fill="none" stroke="#FFFFFF" stroke-width="10" stroke-dasharray="14 14"/>
    <!-- Center dashed lane line -->
    <path d="M188 108 Q206 140 216 220" fill="none" stroke="#FFE14D" stroke-width="5" stroke-linecap="round" stroke-dasharray="12 12"/>

    <!-- Rainbow speed trail zooming behind kart -->
    <path d="M28 186 Q88 176 132 162" fill="none" stroke="#FF5A5A" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
    <path d="M36 196 Q94 185 138 171" fill="none" stroke="#FFE14D" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
    <path d="M46 205 Q100 194 144 180" fill="none" stroke="#4DDB7A" stroke-width="7" stroke-linecap="round" opacity="0.9"/>
    <path d="M58 213 Q108 202 150 188" fill="none" stroke="#4DB8FF" stroke-width="7" stroke-linecap="round" opacity="0.9"/>

    <!-- Floating Golden Coins -->
    <circle cx="266" cy="116" r="10" fill="#FFD93D" stroke="#D98B00" stroke-width="2.8"/>
    <circle cx="290" cy="136" r="11" fill="#FFD93D" stroke="#D98B00" stroke-width="2.8"/>

    <!-- Waving Checkered Flag (Top Right) -->
    <g transform="translate(274, 52) rotate(12)">
      <line x1="0" y1="0" x2="0" y2="56" stroke="#2C3A47" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M2 4 Q20 -2 38 6 Q46 10 54 6 L54 34 Q44 38 36 34 Q18 26 2 32 Z" fill="#FFFFFF" stroke="#2C3A47" stroke-width="3" stroke-linejoin="round"/>
      <rect x="4" y="6" width="12" height="10" fill="#2C3A47"/>
      <rect x="28" y="8" width="12" height="10" fill="#2C3A47"/>
      <rect x="16" y="16" width="12" height="10" fill="#2C3A47"/>
      <rect x="40" y="18" width="12" height="10" fill="#2C3A47"/>
    </g>

    <!-- Cute Hero Toy Race Kart zooming right/forward -->
    <g transform="translate(114, 92) rotate(-6)">
      <!-- Ground shadow -->
      <ellipse cx="78" cy="92" rx="68" ry="12" fill="rgba(20, 28, 45, 0.28)"/>
      <!-- Rear spoiler -->
      <rect x="2" y="28" width="24" height="10" rx="4" fill="#FFD93D" stroke="#C98600" stroke-width="3"/>
      <rect x="12" y="38" width="7" height="14" fill="#C98600"/>
      <!-- Cute Dino driver peeking out of cockpit -->
      <g transform="translate(56, 4)">
        <path d="M12 8 L17 -2 L23 7 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="2"/>
        <path d="M23 5 L29 -4 L34 6 Z" fill="#FF9A44" stroke="#D16210" stroke-width="2"/>
        <circle cx="24" cy="24" r="20" fill="#52C472" stroke="#218240" stroke-width="3.5"/>
        <circle cx="31" cy="21" r="6" fill="#FFFFFF" stroke="#218240" stroke-width="2"/>
        <circle cx="33" cy="21" r="2.8" fill="#233240"/>
        <circle cx="34" cy="19.5" r="1" fill="#FFFFFF"/>
        <ellipse cx="26" cy="29" rx="4.5" ry="2.8" fill="#FF8FA3" opacity="0.8"/>
        <path d="M26 33 Q34 38 39 32" fill="none" stroke="#176130" stroke-width="2.8" stroke-linecap="round"/>
      </g>
      <!-- Kart chassis -->
      <path d="M14 68 Q14 48 38 44 L96 42 Q128 42 146 60 L150 76 Q150 84 138 84 H26 Q14 84 14 68 Z" fill="url(#turboKartBody)" stroke="#A61E1E" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Racing stripe & lightning bolt -->
      <rect x="26" y="59" width="114" height="9" rx="4.5" fill="#FFD93D"/>
      <circle cx="114" cy="54" r="10" fill="#FFFFFF" stroke="#A61E1E" stroke-width="2.5"/>
      <text x="114" y="59" text-anchor="middle" font-size="13" font-weight="900" fill="#E53935">1</text>
      <!-- Headlight -->
      <ellipse cx="144" cy="68" rx="6" ry="8" fill="#FFF9B0" stroke="#D98B00" stroke-width="2.5"/>
      <!-- Chunky Toy Wheels -->
      <circle cx="42" cy="84" r="19" fill="#2C3242" stroke="#181C26" stroke-width="3.5"/>
      <circle cx="42" cy="84" r="9" fill="#FFD93D" stroke="#C98600" stroke-width="2.5"/>
      <circle cx="122" cy="84" r="19" fill="#2C3242" stroke="#181C26" stroke-width="3.5"/>
      <circle cx="122" cy="84" r="9" fill="#FFD93D" stroke="#C98600" stroke-width="2.5"/>
    </g>

    <!-- Sparkle Stars -->
    <path d="M56 88 L59.5 78 L63 88 L73 91.5 L63 95 L59.5 105 L56 95 L46 91.5 Z" fill="#FFD93D" stroke="#E09F00" stroke-width="1.6"/>
    <path d="M312 94 L314.5 87 L317 94 L324 96.5 L317 99 L314.5 106 L312 99 L305 96.5 Z" fill="#FFFFFF"/>
    <path d="M104 48 L106.5 41 L109 48 L116 50.5 L109 53 L106.5 60 L104 53 L97 50.5 Z" fill="#FFF3B0"/>
  </svg>`;
}

export function renderMathPlayCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="mp-card-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFF5CC"/>
        <stop offset="55%" stop-color="#FFD6EC"/>
        <stop offset="100%" stop-color="#C9EEFF"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="22" fill="url(#mp-card-sky)"/>

    <!-- Soft sun & clouds -->
    <circle cx="56" cy="48" r="24" fill="#FFD93D" opacity="0.88"/>
    <g fill="#FFFFFF" opacity="0.85">
      <ellipse cx="290" cy="46" rx="34" ry="14"/>
      <circle cx="274" cy="40" r="14"/>
      <circle cx="304" cy="40" r="12"/>
    </g>

    <!-- Rolling pastel meadow -->
    <path d="M0 172 Q90 146 190 168 Q285 190 360 160 V220 H0 Z" fill="#86EFAC"/>
    <path d="M0 190 Q120 172 250 192 Q315 202 360 186 V220 H0 Z" fill="#4ADE80"/>

    <!-- Chunky 1-2-3 Math Toy Blocks -->
    <g transform="translate(46, 86) rotate(-7)">
      <rect width="68" height="68" rx="16" fill="#FF595E" stroke="#B81D3D" stroke-width="4"/>
      <rect x="7" y="7" width="54" height="54" rx="11" fill="#FF767A" opacity="0.35"/>
      <text x="34" y="48" text-anchor="middle" font-size="38" font-weight="900" fill="#FFFFFF" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">1</text>
    </g>

    <g transform="translate(142, 68) rotate(3)">
      <rect width="74" height="74" rx="18" fill="#38BDF8" stroke="#0369A1" stroke-width="4"/>
      <rect x="7" y="7" width="60" height="60" rx="12" fill="#7DD3FC" opacity="0.35"/>
      <text x="37" y="52" text-anchor="middle" font-size="42" font-weight="900" fill="#FFFFFF" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">2</text>
    </g>

    <g transform="translate(238, 86) rotate(8)">
      <rect width="68" height="68" rx="16" fill="#FFD93D" stroke="#CA8A04" stroke-width="4"/>
      <rect x="7" y="7" width="54" height="54" rx="11" fill="#FEF08A" opacity="0.4"/>
      <text x="34" y="48" text-anchor="middle" font-size="38" font-weight="900" fill="#78350F" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">3</text>
    </g>

    <!-- Cute + and = floating badges -->
    <circle cx="128" cy="112" r="15" fill="#A855F7" stroke="#6B21A8" stroke-width="3"/>
    <text x="128" y="119" text-anchor="middle" font-size="22" font-weight="900" fill="#FFFFFF">+</text>

    <circle cx="228" cy="112" r="15" fill="#2FB36D" stroke="#15803D" stroke-width="3"/>
    <text x="228" y="118" text-anchor="middle" font-size="20" font-weight="900" fill="#FFFFFF">=</text>

    <!-- Dotted tracing arc + Magic Pencil -->
    <path d="M98 184 Q180 156 260 184" fill="none" stroke="#EC4899" stroke-width="5" stroke-dasharray="6 9" stroke-linecap="round"/>
    <g transform="translate(262, 146) rotate(28)">
      <rect x="0" y="0" width="16" height="44" rx="4" fill="#FFD93D" stroke="#B45309" stroke-width="2.6"/>
      <rect x="0" y="0" width="16" height="10" rx="3" fill="#FF7EB6" stroke="#BE185D" stroke-width="2.2"/>
      <polygon points="0,44 16,44 8,58" fill="#FDE68A" stroke="#B45309" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="5,52 11,52 8,58" fill="#EC4899"/>
    </g>

    <!-- Sparkles -->
    <path d="M114 48 L118 36 L122 48 L134 52 L122 56 L118 68 L114 56 L102 52 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="1.6"/>
    <path d="M242 50 L245 42 L248 50 L256 53 L248 56 L245 64 L242 56 L234 53 Z" fill="#FFFFFF"/>
  </svg>`;
}

export function renderMazeTalesCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="mtCardSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C8F7BA"/>
        <stop offset="100%" stop-color="#76D87B"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#mtCardSky)"/>
    <!-- Storybook warm parchment maze board -->
    <rect x="34" y="24" width="292" height="172" rx="22" fill="#2E8B42"/>
    <rect x="40" y="28" width="280" height="160" rx="18" fill="#FFF8DE" stroke="#236B33" stroke-width="4"/>

    <!-- Dotted golden adventure trail -->
    <path d="M84 150 V74 H176 V146 H268 V84" fill="none" stroke="#FFD93D" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 16"/>

    <!-- Chunky 2.5D illustrated hedge walls -->
    <g stroke="#236B33" stroke-width="15" stroke-linecap="round">
      <line x1="128" y1="106" x2="128" y2="184"/>
      <line x1="224" y1="32" x2="224" y2="112"/>
      <line x1="128" y1="106" x2="176" y2="106"/>
    </g>
    <g stroke="#56C257" stroke-width="9" stroke-linecap="round">
      <line x1="128" y1="106" x2="128" y2="184"/>
      <line x1="224" y1="32" x2="224" y2="112"/>
      <line x1="128" y1="106" x2="176" y2="106"/>
    </g>
    <!-- Cute flowers on hedge posts -->
    <circle cx="128" cy="106" r="6" fill="#FFE066" stroke="#C98A00" stroke-width="1.8"/>
    <circle cx="224" cy="112" r="6" fill="#FF9EC7" stroke="#C94A82" stroke-width="1.8"/>
    <circle cx="176" cy="106" r="5" fill="#FFFFFF"/>

    <!-- Cute Hero Bunny at start -->
    <g transform="translate(82, 146)">
      <ellipse cx="-8" cy="-22" rx="5.5" ry="13" transform="rotate(-12 -8 -22)" fill="#FFFDF9" stroke="#D94B8B" stroke-width="2.8"/>
      <ellipse cx="8" cy="-22" rx="5.5" ry="13" transform="rotate(12 8 -22)" fill="#FFFDF9" stroke="#D94B8B" stroke-width="2.8"/>
      <circle cx="0" cy="0" r="20" fill="#FFFDF9" stroke="#D94B8B" stroke-width="3.2"/>
      <circle cx="-6.5" cy="-3" r="3.4" fill="#233240"/>
      <circle cx="6.5" cy="-3" r="3.4" fill="#233240"/>
      <ellipse cx="0" cy="3" rx="3.4" ry="2.2" fill="#FF6B9D"/>
      <path d="M-5 8 Q0 13 5 8" fill="none" stroke="#B83B73" stroke-width="2.4" stroke-linecap="round"/>
    </g>

    <!-- Glowing Golden Butterfly Guide -->
    <g transform="translate(176, 68)">
      <circle cx="0" cy="0" r="18" fill="#FFF380" opacity="0.45"/>
      <ellipse cx="-8" cy="-2" rx="9" ry="7" transform="rotate(-20 -8 -2)" fill="#FF9CE3" stroke="#C9428B" stroke-width="2"/>
      <ellipse cx="8" cy="-2" rx="9" ry="7" transform="rotate(20 8 -2)" fill="#FF9CE3" stroke="#C9428B" stroke-width="2"/>
      <ellipse cx="-6" cy="6" rx="6" ry="5" fill="#FFD93D" stroke="#C98A00" stroke-width="1.8"/>
      <ellipse cx="6" cy="6" rx="6" ry="5" fill="#FFD93D" stroke="#C98A00" stroke-width="1.8"/>
    </g>

    <!-- Giant Storybook Carrot Goal (Top Right) -->
    <g transform="translate(274, 80)">
      <circle cx="0" cy="0" r="28" fill="#FFE866" opacity="0.5"/>
      <ellipse cx="-6" cy="-18" rx="5" ry="10" transform="rotate(-20 -6 -18)" fill="#40C057" stroke="#236B33" stroke-width="2.2"/>
      <ellipse cx="0" cy="-20" rx="5" ry="11" fill="#40C057" stroke="#236B33" stroke-width="2.2"/>
      <ellipse cx="6" cy="-18" rx="5" ry="10" transform="rotate(20 6 -18)" fill="#40C057" stroke="#236B33" stroke-width="2.2"/>
      <polygon points="-14,-11 14,-11 0,22" fill="#FF7A2F" stroke="#C04A0D" stroke-width="3" stroke-linejoin="round"/>
    </g>

    <!-- Musical Note & Sparkle Hinting Story + Music -->
    <g transform="translate(276, 152)">
      <circle cx="0" cy="0" r="16" fill="#FFFFFF" stroke="#3AA64B" stroke-width="3"/>
      <path d="M-4 6 V-7 L7 -9 V3" fill="none" stroke="#3AA64B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="-6" cy="6" r="3.6" fill="#3AA64B"/>
      <circle cx="5" cy="3" r="3.6" fill="#3AA64B"/>
    </g>
    <path d="M58 56 L61 48 L64 56 L72 59 L64 62 L61 70 L58 62 L50 59 Z" fill="#FFD93D" stroke="#C98A00" stroke-width="1.5"/>
  </svg>`;
}

export function renderPixelPalsCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="ppCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE6F3"/>
        <stop offset="55%" stop-color="#FFF4D1"/>
        <stop offset="100%" stop-color="#C8F0FF"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#ppCardBg)"/>

    <!-- Crisp pixel board easel card -->
    <rect x="44" y="24" width="184" height="172" rx="20" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="4"/>

    <!-- Cute pixel heart / smiling pal (7x7 grid, 20px cells starting at x=66, y=40) -->
    <g>
      <!-- Row 0 -->
      <rect x="86" y="40" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="106" y="40" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="146" y="40" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="166" y="40" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <!-- Row 1 -->
      <rect x="66" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="86" y="60" width="20" height="20" fill="#FFC2D4" rx="2"/>
      <rect x="106" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="126" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="146" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="166" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="186" y="60" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <!-- Row 2 (cute eyes!) -->
      <rect x="66" y="80" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="86" y="80" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="106" y="80" width="20" height="20" fill="#262438" rx="2"/>
      <rect x="126" y="80" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="146" y="80" width="20" height="20" fill="#262438" rx="2"/>
      <rect x="166" y="80" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="186" y="80" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <!-- Row 3 (partially unpainted numbered cells showing gameplay!) -->
      <rect x="66" y="100" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="86" y="100" width="20" height="20" fill="#FFD93D" rx="2"/>
      <rect x="106" y="100" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="126" y="100" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="146" y="100" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="166" y="100" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <rect x="186" y="100" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <!-- Row 4 -->
      <rect x="86" y="120" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="106" y="120" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="126" y="120" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <rect x="146" y="120" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <rect x="166" y="120" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <!-- Row 5 & 6 -->
      <rect x="106" y="140" width="20" height="20" fill="#FF5D8F" rx="2"/>
      <rect x="126" y="140" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <rect x="146" y="140" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <rect x="126" y="160" width="20" height="20" fill="#FFE6EF" stroke="#CBD5E1" stroke-width="1.5" rx="2"/>
      <!-- Numbers inside unpainted cells -->
      <g font-family="Fredoka, Nunito, sans-serif" font-weight="900" font-size="11" fill="#475569" text-anchor="middle">
        <text x="176" y="114">1</text>
        <text x="196" y="114">1</text>
        <text x="136" y="134">1</text>
        <text x="156" y="134">1</text>
        <text x="176" y="134">1</text>
        <text x="136" y="154">1</text>
        <text x="156" y="154">1</text>
        <text x="136" y="174">1</text>
      </g>
    </g>

    <!-- Numbered colorful swatch palette on right -->
    <g transform="translate(268, 48)">
      <circle cx="0" cy="0" r="22" fill="#FF5D8F" stroke="#FFFFFF" stroke-width="4"/>
      <circle cx="0" cy="0" r="26" fill="none" stroke="#FFD93D" stroke-width="3.5" stroke-dasharray="110 60"/>
      <text x="0" y="6" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="900" font-size="18" fill="#FFFFFF">1</text>

      <circle cx="28" cy="46" r="20" fill="#FFD93D" stroke="#FFFFFF" stroke-width="3.5"/>
      <text x="28" y="52" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="900" font-size="16" fill="#2C3A47">2</text>

      <circle cx="0" cy="92" r="20" fill="#4CC9F0" stroke="#FFFFFF" stroke-width="3.5"/>
      <text x="0" y="98" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="900" font-size="16" fill="#FFFFFF">3</text>

      <circle cx="28" cy="136" r="20" fill="#52D674" stroke="#FFFFFF" stroke-width="3.5"/>
      <text x="28" y="142" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="900" font-size="16" fill="#FFFFFF">4</text>
    </g>

    <!-- Floating magic sparkles -->
    <path d="M24 62 L27 54 L30 62 L38 65 L30 68 L27 76 L24 68 L16 65 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="1.4"/>
    <path d="M236 168 L239 160 L242 168 L250 171 L242 174 L239 182 L236 174 L228 171 Z" fill="#9B5DE5" stroke="#FFFFFF" stroke-width="1.4"/>
    <circle cx="318" cy="36" r="7" fill="#FF8FAB" opacity="0.7"/>
  </svg>`;
}

export function renderMagicTraceCardArtSvg(): string {
  return `
  <svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <defs>
      <linearGradient id="mtCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF5C0"/>
        <stop offset="52%" stop-color="#FFD6EC"/>
        <stop offset="100%" stop-color="#C8F2FF"/>
      </linearGradient>
      <linearGradient id="mtRainbow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FF595E"/>
        <stop offset="28%" stop-color="#FFCA3A"/>
        <stop offset="56%" stop-color="#4ADE80"/>
        <stop offset="80%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#A855F7"/>
      </linearGradient>
    </defs>

    <rect width="360" height="220" rx="28" fill="url(#mtCardBg)"/>

    <!-- Warm storybook tracing card -->
    <rect x="34" y="24" width="186" height="172" rx="22" fill="#FFFDF7" stroke="#FFFFFF" stroke-width="5"/>
    <line x1="52" y1="62" x2="202" y2="62" stroke="#E2E8F0" stroke-width="2.5"/>
    <line x1="52" y1="112" x2="202" y2="112" stroke="#CBD5E1" stroke-width="2.5" stroke-dasharray="7 7"/>
    <line x1="52" y1="162" x2="202" y2="162" stroke="#E2E8F0" stroke-width="2.5"/>

    <!-- Letter A: left leg traced in rainbow, right leg & crossbar dashed awaiting trace -->
    <path d="M126 52 L176 164" fill="none" stroke="#E2E8F0" stroke-width="18" stroke-linecap="round"/>
    <path d="M126 52 L176 164" fill="none" stroke="#EC4899" stroke-width="4" stroke-linecap="round" stroke-dasharray="9 9"/>
    <path d="M92 128 L160 128" fill="none" stroke="#E2E8F0" stroke-width="16" stroke-linecap="round"/>
    <path d="M92 128 L160 128" fill="none" stroke="#94A3B8" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="8 8"/>

    <path d="M126 52 L76 164" fill="none" stroke="url(#mtRainbow)" stroke-width="18" stroke-linecap="round"/>
    <path d="M126 52 L76 164" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.45"/>

    <!-- Cute smiling shooting-star character guide -->
    <g transform="translate(154, 114)">
      <circle cx="0" cy="0" r="24" fill="#FFFFFF" opacity="0.65"/>
      <path d="M0 -19 L5.5 -6.5 L19 -5 L8.8 4 L11.5 17.5 L0 10.6 L-11.5 17.5 L-8.8 4 L-19 -5 L-5.5 -6.5 Z" fill="#FACC15" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="-4.5" cy="-1" r="2" fill="#1E293B"/>
      <circle cx="4.5" cy="-1" r="2" fill="#1E293B"/>
      <path d="M-4 4 Q0 8 4 4" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Right side: cute comes-alive apple + magic paintbrush badge -->
    <g transform="translate(284, 88)">
      <circle cx="0" cy="0" r="44" fill="#FFFFFF" opacity="0.85"/>
      <!-- Cute smiling red apple -->
      <circle cx="-9" cy="6" r="19" fill="#EF4444"/>
      <circle cx="9" cy="6" r="19" fill="#EF4444"/>
      <path d="M0 -11 Q2 -24 6 -27" fill="none" stroke="#78350F" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="12" cy="-21" rx="10" ry="5.5" transform="rotate(-24 12 -21)" fill="#22C55E"/>
      <circle cx="-7" cy="5" r="2.6" fill="#1E293B"/>
      <circle cx="7" cy="5" r="2.6" fill="#1E293B"/>
      <path d="M-5 12 Q0 17 5 12" fill="none" stroke="#1E293B" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="-13" cy="10" r="3.5" fill="#FDA4AF" opacity="0.7"/>
      <circle cx="13" cy="10" r="3.5" fill="#FDA4AF" opacity="0.7"/>
    </g>

    <!-- Magic brush palette dots below apple -->
    <g transform="translate(250, 162)">
      <circle cx="0" cy="0" r="13" fill="#FF595E" stroke="#FFFFFF" stroke-width="3"/>
      <circle cx="34" cy="0" r="13" fill="#FFCA3A" stroke="#FFFFFF" stroke-width="3"/>
      <circle cx="68" cy="0" r="13" fill="#38BDF8" stroke="#FFFFFF" stroke-width="3"/>
    </g>

    <!-- Sparkles -->
    <path d="M234 42 L237 33 L240 42 L249 45 L240 48 L237 57 L234 48 L225 45 Z" fill="#FACC15" stroke="#D97706" stroke-width="1.4"/>
    <path d="M20 148 L23 141 L26 148 L33 151 L26 154 L23 161 L20 154 L13 151 Z" fill="#EC4899" stroke="#FFFFFF" stroke-width="1.2"/>
  </svg>`;
}

export function renderLogicLandCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <defs>
      <linearGradient id="llCardSky" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#D8F3FF"/>
        <stop offset="52%" stop-color="#EDE9FE"/>
        <stop offset="100%" stop-color="#FEF3C7"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#llCardSky)"/>

    <!-- Pastel Rainbow Arc -->
    <path d="M44 196 A138 122 0 0 1 316 196" fill="none" stroke="#FF758F" stroke-width="12" stroke-linecap="round" opacity="0.4"/>
    <path d="M58 196 A124 108 0 0 1 302 196" fill="none" stroke="#FACC15" stroke-width="12" stroke-linecap="round" opacity="0.45"/>
    <path d="M72 196 A110 94 0 0 1 288 196" fill="none" stroke="#38BDF8" stroke-width="12" stroke-linecap="round" opacity="0.42"/>

    <!-- Sunny Wonder Island Meadow -->
    <ellipse cx="180" cy="204" rx="164" ry="52" fill="#4ADE80"/>
    <ellipse cx="180" cy="214" rx="140" ry="38" fill="#22C55E"/>

    <!-- 2x2 Logic Puzzle Tile Board Centerpiece -->
    <g transform="translate(110, 44)">
      <rect x="0" y="0" width="140" height="140" rx="24" fill="#FFFFFF" stroke="#8B5CF6" stroke-width="4.5"/>
      <!-- Top-left: Red Star -->
      <rect x="12" y="12" width="54" height="54" rx="14" fill="#FFE4E6"/>
      <polygon points="39,22 44,34 57,35 47,43 50,55 39,49 28,55 31,43 21,35 34,34" fill="#FF595E"/>
      <!-- Top-right: Blue Music Note -->
      <rect x="74" y="12" width="54" height="54" rx="14" fill="#CCFBF1"/>
      <path d="M96 50 V28 L112 24 V44" fill="none" stroke="#0D9488" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="92" cy="50" r="6" fill="#0D9488"/>
      <circle cx="108" cy="44" r="6" fill="#0D9488"/>
      <!-- Bottom-left: Orange ABC Block -->
      <rect x="12" y="74" width="54" height="54" rx="14" fill="#FFEDD5"/>
      <text x="39" y="112" text-anchor="middle" font-size="30" font-weight="900" fill="#F97316" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">A</text>
      <!-- Bottom-right: Glowing ? Logic Slot -->
      <rect x="74" y="74" width="54" height="54" rx="14" fill="#EDE9FE" stroke="#8B5CF6" stroke-width="3" stroke-dasharray="6 5"/>
      <text x="101" y="112" text-anchor="middle" font-size="32" font-weight="900" fill="#7C3AED" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">?</text>
    </g>

    <!-- Left Floating Discovery Medallions: Globe & Palette -->
    <g transform="translate(56, 86)">
      <circle cx="0" cy="0" r="30" fill="#3B82F6" stroke="#FFFFFF" stroke-width="4"/>
      <path d="M-16 -4 Q-4 -14 8 -6 Q16 2 8 14 Q-4 10 -16 6 Z" fill="#4ADE80"/>
      <circle cx="10" cy="-12" r="6" fill="#4ADE80"/>
    </g>
    <g transform="translate(54, 152)">
      <circle cx="0" cy="0" r="22" fill="#FFFDF7" stroke="#EC4899" stroke-width="3.5"/>
      <circle cx="-7" cy="-6" r="5" fill="#EF4444"/>
      <circle cx="6" cy="-7" r="5" fill="#FACC15"/>
      <circle cx="8" cy="6" r="5" fill="#38BDF8"/>
      <circle cx="-6" cy="7" r="5" fill="#22C55E"/>
    </g>

    <!-- Right Floating Discovery Medallions: 1-2-3 Crown & Golden Idea Bulb -->
    <g transform="translate(304, 86)">
      <circle cx="0" cy="0" r="30" fill="#FFD93D" stroke="#FFFFFF" stroke-width="4"/>
      <path d="M-14 8 L-10 -10 L0 -1 L10 -10 L14 8 Z" fill="#FFFFFF" stroke="#D97706" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="0" cy="2" r="3" fill="#FF595E"/>
    </g>
    <g transform="translate(304, 152)">
      <circle cx="0" cy="0" r="22" fill="#22C55E" stroke="#FFFFFF" stroke-width="3.5"/>
      <polygon points="0,-11 11,9 -11,9" fill="#FEF08A" stroke="#15803D" stroke-width="2" stroke-linejoin="round"/>
    </g>

    <!-- Sparkles -->
    <path d="M96 34 L99 24 L102 34 L112 37 L102 40 L99 50 L96 40 L86 37 Z" fill="#FACC15" stroke="#D97706" stroke-width="1.3"/>
    <path d="M262 36 L265 28 L268 36 L276 39 L268 42 L265 50 L262 42 L254 39 Z" fill="#EC4899"/>
  </svg>`;
}

export function renderPetPalsCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="petCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF5E6"/>
        <stop offset="55%" stop-color="#FFE4D6"/>
        <stop offset="100%" stop-color="#DDF4F7"/>
      </linearGradient>
    </defs>
    <!-- Warm Storybook Paper-Craft Backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#petCardBg)"/>
    <!-- Soft Pastel Wall Scallops -->
    <circle cx="54" cy="46" r="44" fill="#FFFDF8" opacity="0.55"/>
    <circle cx="312" cy="52" r="48" fill="#FFFDF8" opacity="0.5"/>
    <!-- Cozy Floor Rug -->
    <ellipse cx="180" cy="196" rx="154" ry="42" fill="#F8C8DC" stroke="#4A3528" stroke-width="3.2"/>
    <ellipse cx="180" cy="196" rx="134" ry="30" fill="#FFE6F0" stroke="#E09BB8" stroke-width="2.2" stroke-dasharray="7 6"/>

    <!-- Left: Mochi the Calico Cat in a Pastel Bubble Tub -->
    <g transform="translate(112, 134)">
      <!-- Fluffy Soap Suds Behind -->
      <circle cx="-36" cy="-12" r="18" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.5"/>
      <circle cx="38" cy="-10" r="17" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.5"/>
      <!-- Cat Ears -->
      <path d="M-30 -44 L-38 -74 L-10 -56 Z" fill="#FFF7EB" stroke="#4A3528" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M-29 -49 L-33 -66 L-17 -56 Z" fill="#F7A8B8"/>
      <path d="M30 -44 L38 -74 L10 -56 Z" fill="#F4A261" stroke="#4A3528" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M29 -49 L33 -66 L17 -56 Z" fill="#F7A8B8"/>
      <!-- Chubby Head -->
      <ellipse cx="0" cy="-28" rx="38" ry="32" fill="#FFF7EB" stroke="#4A3528" stroke-width="3.6"/>
      <!-- Calico Ear Patch -->
      <path d="M12 -57 Q34 -50 36 -28 Q18 -28 12 -46 Z" fill="#F4A261" opacity="0.88"/>
      <!-- Cute Foam Crown -->
      <circle cx="-10" cy="-60" r="9" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <circle cx="4" cy="-64" r="11" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <circle cx="16" cy="-58" r="8" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <!-- Happy Eyes & Rosy Cheeks -->
      <path d="M-18 -29 Q-13 -35 -8 -29" fill="none" stroke="#4A3528" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M8 -29 Q13 -35 18 -29" fill="none" stroke="#4A3528" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="-22" cy="-21" rx="6.5" ry="4" fill="#F7A8B8" opacity="0.78"/>
      <ellipse cx="22" cy="-21" rx="6.5" ry="4" fill="#F7A8B8" opacity="0.78"/>
      <polygon points="-3.5,-24 3.5,-24 0,-20" fill="#E76F51"/>
      <path d="M-7 -17 Q-3.5 -12 0 -17 Q3.5 -12 7 -17" fill="none" stroke="#4A3528" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Pastel Mint Tub -->
      <path d="M-56 -2 H56 L46 42 Q43 52 30 52 H-30 Q-43 52 -46 42 Z" fill="#A8E6CF" stroke="#4A3528" stroke-width="3.6" stroke-linejoin="round"/>
      <rect x="-60" y="-8" width="120" height="12" rx="6" fill="#FFFFFF" stroke="#4A3528" stroke-width="3.2"/>
      <!-- Foam Rim -->
      <circle cx="-26" cy="-8" r="11" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
      <circle cx="0" cy="-10" r="12" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
      <circle cx="28" cy="-8" r="10" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
    </g>

    <!-- Right: Bobo the Honey Puppy with a Healthy Bento Box -->
    <g transform="translate(248, 128)">
      <!-- Floppy Puppy Ears -->
      <ellipse cx="-38" cy="-18" rx="13" ry="26" transform="rotate(16 -38 -18)" fill="#C68642" stroke="#4A3528" stroke-width="3.4"/>
      <ellipse cx="38" cy="-18" rx="13" ry="26" transform="rotate(-16 38 -18)" fill="#C68642" stroke="#4A3528" stroke-width="3.4"/>
      <!-- Chubby Body -->
      <ellipse cx="0" cy="24" rx="34" ry="30" fill="#F4C58D" stroke="#4A3528" stroke-width="3.6"/>
      <ellipse cx="0" cy="28" rx="20" ry="18" fill="#FFF4E0"/>
      <!-- Head -->
      <ellipse cx="0" cy="-24" rx="37" ry="32" fill="#F4C58D" stroke="#4A3528" stroke-width="3.6"/>
      <!-- Cute Cream Muzzle -->
      <ellipse cx="0" cy="-14" rx="18" ry="13" fill="#FFF4E0"/>
      <!-- Expressive Shiny Eyes -->
      <circle cx="-14" cy="-28" r="5" fill="#4A3528"/>
      <circle cx="-12.5" cy="-30" r="1.8" fill="#FFFFFF"/>
      <circle cx="14" cy="-28" r="5" fill="#4A3528"/>
      <circle cx="15.5" cy="-30" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="-23" cy="-18" rx="6" ry="3.8" fill="#F7A8B8" opacity="0.72"/>
      <ellipse cx="23" cy="-18" rx="6" ry="3.8" fill="#F7A8B8" opacity="0.72"/>
      <!-- Puppy Nose & Happy Tongue -->
      <ellipse cx="0" cy="-19" rx="5.5" ry="4" fill="#4A3528"/>
      <path d="M-8 -12 Q0 -6 8 -12" fill="none" stroke="#4A3528" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-4 -9 Q0 -1 4 -9 Z" fill="#FF758F" stroke="#4A3528" stroke-width="1.8"/>
      <!-- Mini Healthy Bento Box in Front -->
      <g transform="translate(0, 42)">
        <rect x="-42" y="-20" width="84" height="44" rx="13" fill="#FFD166" stroke="#4A3528" stroke-width="3.4"/>
        <rect x="-35" y="-13" width="32" height="30" rx="7" fill="#FFFDF8" stroke="#E0A944" stroke-width="2"/>
        <rect x="3" y="-13" width="32" height="30" rx="7" fill="#FFFDF8" stroke="#E0A944" stroke-width="2"/>
        <!-- Smiling Onigiri -->
        <polygon points="-19,-9 -31,12 -7,12" fill="#FFFFFF" stroke="#4A3528" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="-25" y="4" width="12" height="8" rx="2" fill="#4A3528"/>
        <!-- Broccoli & Strawberry -->
        <circle cx="14" cy="4" r="7" fill="#52B788" stroke="#4A3528" stroke-width="2"/>
        <circle cx="25" cy="-2" r="6" fill="#FF5D73" stroke="#4A3528" stroke-width="2"/>
      </g>
    </g>

    <!-- Floating Iridescent Soap Bubbles & Warm Hearts -->
    <circle cx="52" cy="68" r="14" fill="#FFFFFF" fill-opacity="0.58" stroke="#7CC6E8" stroke-width="2.4"/>
    <circle cx="48" cy="64" r="3.5" fill="#FFFFFF"/>
    <circle cx="176" cy="48" r="11" fill="#FFFFFF" fill-opacity="0.65" stroke="#7CC6E8" stroke-width="2.2"/>
    <circle cx="173" cy="45" r="2.8" fill="#FFFFFF"/>
    <path d="M180 78 C180 78 168 69 168 61 C168 57 171 54 175 54 C177.5 54 179 55.5 180 57 C181 55.5 182.5 54 185 54 C189 54 192 57 192 61 C192 69 180 78 180 78 Z" fill="#FF758F" stroke="#4A3528" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M312 44 L315 35 L318 44 L327 47 L318 50 L315 59 L312 50 L303 47 Z" fill="#FFD166" stroke="#4A3528" stroke-width="1.6"/>
  </svg>`;
}

export function renderTankRoyaleCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <defs>
      <linearGradient id="trSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2D9CDB"/>
        <stop offset="60%" stop-color="#7FD8FF"/>
        <stop offset="100%" stop-color="#DDF7FF"/>
      </linearGradient>
      <linearGradient id="trGround" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#56D65B"/>
        <stop offset="30%" stop-color="#8C5E3C"/>
        <stop offset="100%" stop-color="#593820"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" fill="url(#trSky)"/>
    <!-- Sun & clouds -->
    <circle cx="305" cy="46" r="24" fill="#FFF3A8"/>
    <circle cx="305" cy="46" r="34" fill="#FFE066" opacity="0.32"/>
    <g fill="#FFFFFF" opacity="0.82">
      <circle cx="62" cy="44" r="14"/><circle cx="78" cy="39" r="18"/><circle cx="96" cy="44" r="13"/>
    </g>
    <!-- Distant hills -->
    <path d="M0 154 Q85 110 175 144 T360 132 L360 220 L0 220 Z" fill="#63C784"/>
    <!-- Foreground destructible hills -->
    <path d="M0 162 Q65 136 135 164 Q190 185 245 152 Q305 126 360 158 L360 220 L0 220 Z" fill="url(#trGround)"/>
    <path d="M0 162 Q65 136 135 164 Q190 185 245 152 Q305 126 360 158" fill="none" stroke="#56D65B" stroke-width="10" stroke-linecap="round"/>

    <!-- Glowing dotted artillery arc -->
    <path d="M126 124 Q195 36 270 112" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-dasharray="6 9" stroke-linecap="round"/>
    <!-- Flying star shell -->
    <g transform="translate(216 68)">
      <circle cx="0" cy="0" r="11" fill="#FFE066" stroke="#151B28" stroke-width="2.5"/>
      <circle cx="-3" cy="-3" r="4" fill="#FFFFFF"/>
    </g>
    <!-- Comic BOOM starburst over rival hill -->
    <g transform="translate(274 118)">
      <polygon points="0,-28 8,-10 26,-16 14,0 28,14 9,12 4,28 -7,12 -26,16 -14,0 -24,-16 -6,-10" fill="#FF6B35" stroke="#151B28" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="0,-16 5,-6 15,-8 8,1 15,9 4,7 2,16 -4,7 -14,9 -8,0 -13,-9 -3,-6" fill="#FFE066"/>
    </g>

    <!-- Hero Blue Cartoon Tank (Left Hill) -->
    <g transform="translate(88 148) rotate(-6)">
      <g transform="translate(0 -16) rotate(-26)">
        <rect x="4" y="-5.5" width="38" height="11" rx="4" fill="#374151" stroke="#151B28" stroke-width="3"/>
        <rect x="35" y="-7.5" width="9" height="15" rx="3" fill="#FFD54F" stroke="#151B28" stroke-width="2.6"/>
      </g>
      <path d="M-20 -18 A20 20 0 0 1 20 -18 Z" fill="#1F6BD6" stroke="#151B28" stroke-width="3"/>
      <circle cx="7" cy="-26" r="4.5" fill="#7EC4FF"/>
      <polygon points="-34,-4 -26,-20 26,-20 34,-4" fill="#2E86FF" stroke="#151B28" stroke-width="3" stroke-linejoin="round"/>
      <rect x="-24" y="-14" width="48" height="5" rx="2.5" fill="#FFD54F"/>
      <rect x="-36" y="-6" width="72" height="17" rx="8.5" fill="#242B3A" stroke="#101521" stroke-width="3"/>
      <circle cx="-24" cy="2.5" r="4.8" fill="#64748B"/>
      <circle cx="-12" cy="2.5" r="4.8" fill="#64748B"/>
      <circle cx="0" cy="2.5" r="4.8" fill="#64748B"/>
      <circle cx="12" cy="2.5" r="4.8" fill="#64748B"/>
      <circle cx="24" cy="2.5" r="4.8" fill="#64748B"/>
    </g>

    <!-- Rival Red Tank (Right Hill) -->
    <g transform="translate(284 148) scale(0.74) rotate(8)">
      <g transform="translate(0 -16) rotate(-152)">
        <rect x="4" y="-5" width="34" height="10" rx="4" fill="#374151" stroke="#151B28" stroke-width="3"/>
      </g>
      <path d="M-18 -17 A18 18 0 0 1 18 -17 Z" fill="#D62C38" stroke="#151B28" stroke-width="3"/>
      <polygon points="-30,-4 -22,-19 22,-19 30,-4" fill="#F2444E" stroke="#151B28" stroke-width="3" stroke-linejoin="round"/>
      <rect x="-32" y="-6" width="64" height="16" rx="8" fill="#242B3A" stroke="#101521" stroke-width="3"/>
    </g>
  </svg>`;
}

export const ICONS = {
  starFilled: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5 L25.2 14 L36.8 15.7 L28.4 23.8 L30.4 35.4 L20 29.9 L9.6 35.4 L11.6 23.8 L3.2 15.7 L14.8 14 Z" fill="#FFD93D" stroke="#E09F00" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
  starEmpty: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3.5 L25.2 14 L36.8 15.7 L28.4 23.8 L30.4 35.4 L20 29.9 L9.6 35.4 L11.6 23.8 L3.2 15.7 L14.8 14 Z" fill="#ECE4CE" stroke="#CBBFA3" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
  crown: `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 30 L9 12 L16 20 L20 9 L24 20 L31 12 L34 30 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="2.8" stroke-linejoin="round"/><circle cx="20" cy="23" r="2.8" fill="#FF595E"/></svg>`,
  soundOn: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M7 14 H13 L21 7 V29 L13 22 H7 Z" fill="#4A5568" stroke="#2D3748" stroke-width="2" stroke-linejoin="round"/><path d="M25 13 Q29 18 25 23" fill="none" stroke="#2D3748" stroke-width="2.8" stroke-linecap="round"/><path d="M28.5 9.5 Q34 18 28.5 26.5" fill="none" stroke="#2D3748" stroke-width="2.8" stroke-linecap="round"/></svg>`,
  soundOff: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M7 14 H13 L21 7 V29 L13 22 H7 Z" fill="#A0AEC0" stroke="#718096" stroke-width="2" stroke-linejoin="round"/><path d="M25 13 L32 23 M32 13 L25 23" fill="none" stroke="#E53E3E" stroke-width="3" stroke-linecap="round"/></svg>`,
  gear: `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="6" fill="none" stroke="#4A5568" stroke-width="3.2"/><path d="M18 5 V9 M18 27 V31 M5 18 H9 M27 18 H31 M8.8 8.8 L11.7 11.7 M24.3 24.3 L27.2 27.2 M27.2 8.8 L24.3 11.7 M11.7 24.3 L8.8 27.2" stroke="#4A5568" stroke-width="3.2" stroke-linecap="round"/></svg>`,
  back: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M22 8 L12 18 L22 28" fill="none" stroke="#2D3748" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  home: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M6 17 L18 7 L30 17 V29 H22 V21 H14 V29 H6 Z" fill="#4A5568" stroke="#2D3748" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
  play: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M12 8 L28 18 L12 28 Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2.5" stroke-linejoin="round"/></svg>`,
  replay: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M28 18 A10 10 0 1 1 24.8 10.7" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><path d="M25 5 L27.5 12.5 L19.8 11.5 Z" fill="#FFFFFF"/></svg>`,
  next: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M10 18 H25 M19 10 L27 18 L19 26" fill="none" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  wardrobe: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M8 24 L11 10 L17 16 L20 8 L23 16 L29 10 L32 24 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="2.4" stroke-linejoin="round"/><rect x="8" y="25" width="24" height="5" rx="2.5" fill="#FF7EB6" stroke="#D63B7A" stroke-width="2"/></svg>`,
  hangar: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 4 C24 9 26 17 24 25 L12 25 C10 17 12 9 18 4 Z" fill="#FF595E" stroke="#A61F2B" stroke-width="2.2" stroke-linejoin="round"/><path d="M11 19 L5 26 L12 25 Z M25 19 L31 26 L24 25 Z" fill="#FFD93D" stroke="#C88400" stroke-width="2" stroke-linejoin="round"/><circle cx="18" cy="14" r="4" fill="#8BE9FD" stroke="#2B7DA3" stroke-width="2"/><path d="M14 26 Q18 33 22 26 Z" fill="#FF9F1C"/></svg>`,
  lock: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M12 16 V12 A6 6 0 0 1 24 12 V16" fill="none" stroke="#8C7E66" stroke-width="3.2" stroke-linecap="round"/><rect x="8" y="16" width="20" height="14" rx="4" fill="#D5CAB3" stroke="#8C7E66" stroke-width="2.5"/><circle cx="18" cy="23" r="2.2" fill="#8C7E66"/></svg>`,
  trophy: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 9 H34 V21 C34 27 29.5 31 24 31 C18.5 31 14 27 14 21 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="3"/><path d="M14 13 H8 C8 20 11 23 14 23 M34 13 H40 C40 20 37 23 34 23" fill="none" stroke="#D98B00" stroke-width="3" stroke-linecap="round"/><rect x="21" y="31" width="6" height="6" fill="#F39C12"/><rect x="15" y="37" width="18" height="5" rx="2.5" fill="#D98B00"/></svg>`,
  heartFull: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 31 C18 31 5 22.5 5 13.5 C5 8.8 8.6 5.5 13 5.5 C15.7 5.5 17.4 7 18 8.4 C18.6 7 20.3 5.5 23 5.5 C27.4 5.5 31 8.8 31 13.5 C31 22.5 18 31 18 31 Z" fill="#FF595E" stroke="#C02935" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
  heartEmpty: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 31 C18 31 5 22.5 5 13.5 C5 8.8 8.6 5.5 13 5.5 C15.7 5.5 17.4 7 18 8.4 C18.6 7 20.3 5.5 23 5.5 C27.4 5.5 31 8.8 31 13.5 C31 22.5 18 31 18 31 Z" fill="#E8DFCA" stroke="#C2B59A" stroke-width="2.6" stroke-linejoin="round"/></svg>`,
  lightning: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M21 4 L9 20 H17 L15 32 L27 16 H19 Z" fill="#FFFFFF" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/></svg>`,
  coin: `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="14" fill="#FFD93D" stroke="#D98B00" stroke-width="3"/><circle cx="18" cy="18" r="9" fill="#FFF199" stroke="#E09F00" stroke-width="1.8"/><path d="M18 12 L20 16 L24 16.6 L21 19.4 L21.8 23.4 L18 21.4 L14.2 23.4 L15 19.4 L12 16.6 L16 16 Z" fill="#F59E0B"/></svg>`,
  capsule: `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#FF7EB6" stroke="#C92A6B" stroke-width="3"/><path d="M4 20 H36 A16 16 0 0 1 4 20 Z" fill="#FFF8E1" stroke="#C92A6B" stroke-width="3"/><rect x="4" y="18" width="32" height="4.5" fill="#FFD93D" stroke="#C92A6B" stroke-width="2"/><circle cx="20" cy="20" r="5" fill="#FFFFFF" stroke="#C92A6B" stroke-width="2.5"/><circle cx="14" cy="11" r="2.5" fill="#FFFFFF" opacity="0.8"/></svg>`,
  ballCloset: `<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="13.5" fill="#4D96FF" stroke="#1E5BB8" stroke-width="2.8"/><path d="M7 13 Q18 8 29 13" fill="none" stroke="#FFD93D" stroke-width="3.5" stroke-linecap="round"/><path d="M7 23 Q18 28 29 23" fill="none" stroke="#FF6B6B" stroke-width="3.5" stroke-linecap="round"/><circle cx="13" cy="11" r="2.2" fill="#FFFFFF" opacity="0.85"/></svg>`,
  flag: `<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M9 6 V31" stroke="#2D3748" stroke-width="3.5" stroke-linecap="round"/><path d="M10 8 H28 L24 14.5 L28 21 H10 Z" fill="#FF595E" stroke="#C02935" stroke-width="2.4" stroke-linejoin="round"/></svg>`,
};

export function renderDiscoveryWorldCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <defs>
      <linearGradient id="dwCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4F5BD5"/>
        <stop offset="46%" stop-color="#60A5FA"/>
        <stop offset="78%" stop-color="#A5F3FC"/>
        <stop offset="100%" stop-color="#FEF3C7"/>
      </linearGradient>
      <radialGradient id="dwGlobeOcean" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#7DD3FC"/>
        <stop offset="65%" stop-color="#0EA5E9"/>
        <stop offset="100%" stop-color="#0284C7"/>
      </radialGradient>
      <radialGradient id="dwSaturnBody" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="60%" stop-color="#FBBF24"/>
        <stop offset="100%" stop-color="#EA580C"/>
      </radialGradient>
      <clipPath id="dwGlobeClip">
        <circle cx="0" cy="0" r="49"/>
      </clipPath>
    </defs>

    <!-- Pastel Sky-to-Cosmos Backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#dwCardBg)"/>

    <!-- Soft Cosmic Orbit Rings & Pastel Clouds -->
    <ellipse cx="180" cy="112" rx="134" ry="74" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-dasharray="7 8" opacity="0.4"/>
    <circle cx="180" cy="112" r="76" fill="#FFFFFF" opacity="0.16"/>
    <g fill="#FFFFFF" opacity="0.55">
      <circle cx="38" cy="108" r="14"/><circle cx="52" cy="104" r="16"/><circle cx="66" cy="110" r="12"/>
      <circle cx="298" cy="112" r="13"/><circle cx="314" cy="107" r="17"/><circle cx="330" cy="113" r="12"/>
    </g>

    <!-- Centerpiece: Smiling Pastel Globe -->
    <g transform="translate(180, 114)">
      <circle cx="0" cy="0" r="56" fill="#FFFFFF" opacity="0.32"/>
      <circle cx="0" cy="0" r="50" fill="url(#dwGlobeOcean)" stroke="#FFFFFF" stroke-width="4.5"/>
      <g clip-path="url(#dwGlobeClip)">
        <!-- Lush Green Continents -->
        <path d="M-46 -18 Q-26 -38 -4 -24 Q8 -12 -6 4 Q-22 14 -38 2 Z" fill="#4ADE80"/>
        <path d="M12 -32 Q36 -30 46 -10 Q44 10 24 12 Q8 4 12 -16 Z" fill="#4ADE80"/>
        <path d="M-18 22 Q4 16 26 28 Q22 48 -6 48 Q-24 40 -18 22 Z" fill="#34D399"/>
        <!-- Glossy Top Highlight -->
        <ellipse cx="-18" cy="-28" rx="18" ry="8" transform="rotate(-24 -18 -28)" fill="#FFFFFF" opacity="0.38"/>
      </g>
      <!-- Cheerful Smiling Face -->
      <circle cx="-15" cy="-2" r="5.2" fill="#1E293B"/>
      <circle cx="-13.4" cy="-3.8" r="1.8" fill="#FFFFFF"/>
      <circle cx="15" cy="-2" r="5.2" fill="#1E293B"/>
      <circle cx="16.6" cy="-3.8" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="-24" cy="7" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.82"/>
      <ellipse cx="24" cy="7" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.82"/>
      <path d="M-11 9 Q0 21 11 9" fill="none" stroke="#1E293B" stroke-width="3.6" stroke-linecap="round"/>
    </g>

    <!-- Top-Left: Golden Ringed Planet (Solar System) -->
    <g transform="translate(68, 58) rotate(-18)">
      <!-- Back Ring Arc -->
      <path d="M-38 0 A38 11 0 0 1 38 0" fill="none" stroke="#FEF08A" stroke-width="6.5" stroke-linecap="round"/>
      <!-- Planet Body -->
      <circle cx="0" cy="0" r="22" fill="url(#dwSaturnBody)" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M-19 -6 Q0 -11 19 -6" fill="none" stroke="#FDE68A" stroke-width="3.5" opacity="0.72"/>
      <circle cx="-6" cy="-2" r="2.3" fill="#451A03"/>
      <circle cx="6" cy="-2" r="2.3" fill="#451A03"/>
      <path d="M-4 4 Q0 8 4 4" fill="none" stroke="#451A03" stroke-width="2" stroke-linecap="round"/>
      <!-- Front Ring Arc -->
      <path d="M-38 0 A38 11 0 0 0 38 0" fill="none" stroke="#FDE047" stroke-width="6.5" stroke-linecap="round"/>
    </g>

    <!-- Top-Right: Tiny Rocket Blasting Through Space (Space Station) -->
    <g transform="translate(292, 58) rotate(32)">
      <!-- Exhaust Glow -->
      <path d="M-7 22 Q0 38 7 22 Z" fill="#FACC15"/>
      <path d="M-4 22 Q0 31 4 22 Z" fill="#F97316"/>
      <!-- Rocket Fins -->
      <path d="M-11 8 L-21 20 L-10 19 Z" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <path d="M11 8 L21 20 L10 19 Z" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <!-- Rocket Fuselage -->
      <path d="M0 -24 C11 -14 13 2 11 20 L-11 20 C-13 2 -11 -14 0 -24 Z" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Red Nose Cone -->
      <path d="M0 -24 C6 -18 9 -12 10 -8 L-10 -8 C-9 -12 -6 -18 0 -24 Z" fill="#FF595E"/>
      <!-- Blue Window -->
      <circle cx="0" cy="4" r="6" fill="#38BDF8" stroke="#1E3A8A" stroke-width="2.2"/>
      <circle cx="-2" cy="2" r="2" fill="#FFFFFF" opacity="0.85"/>
    </g>

    <!-- Bottom-Left: Glowing Heart & Leaf Badge (Human Body) -->
    <g transform="translate(68, 160)">
      <circle cx="0" cy="0" r="34" fill="#FFF1F5" stroke="#FFFFFF" stroke-width="4"/>
      <circle cx="0" cy="0" r="28" fill="#FFE4EC"/>
      <!-- Glowing Pink Heart -->
      <path d="M-5 15 C-5 15 -22 3 -22 -7 C-22 -14 -16.5 -18 -11 -18 C-7.5 -18 -5.8 -16 -5 -14 C-4.2 -16 -2.5 -18 1 -18 C6.5 -18 12 -14 12 -7 C12 3 -5 15 -5 15 Z" fill="#FF5D8F" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="-12" cy="-10" r="2.8" fill="#FFFFFF" opacity="0.65"/>
      <!-- Fresh Healthy Leaf Badge -->
      <path d="M10 14 Q26 6 24 -12 Q8 -10 4 6 Q6 12 10 14 Z" fill="#22C55E" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M10 12 Q16 2 20 -6" fill="none" stroke="#BBF7D0" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Bottom-Right: Cute Yellow Toy Excavator (Construction World) -->
    <g transform="translate(286, 164)">
      <!-- Sunny Grass & Sand Mound -->
      <ellipse cx="4" cy="20" rx="44" ry="13" fill="#4ADE80" stroke="#FFFFFF" stroke-width="3"/>
      <ellipse cx="4" cy="18" rx="30" ry="7" fill="#FDE68A"/>
      <!-- Articulated Boom & Scoop Arm -->
      <path d="M-12 -6 L-28 -24 L-40 -8" fill="none" stroke="#F59E0B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-12 -6 L-28 -24 L-40 -8" fill="none" stroke="#FDE047" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-46 -10 L-34 -10 L-38 2 Q-44 4 -47 -2 Z" fill="#475569" stroke="#1E293B" stroke-width="2" stroke-linejoin="round"/>
      <!-- Yellow Excavator Cab & Chassis -->
      <rect x="-14" y="-12" width="38" height="20" rx="6" fill="#FACC15" stroke="#92400E" stroke-width="2.5"/>
      <rect x="-4" y="-26" width="24" height="16" rx="5" fill="#FACC15" stroke="#92400E" stroke-width="2.5"/>
      <rect x="0" y="-22" width="14" height="9" rx="2.5" fill="#BAE6FD" stroke="#0369A1" stroke-width="1.6"/>
      <!-- Caterpillar Treads -->
      <rect x="-18" y="4" width="46" height="13" rx="6.5" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
      <circle cx="-10" cy="10.5" r="3.2" fill="#94A3B8"/>
      <circle cx="5" cy="10.5" r="3.2" fill="#94A3B8"/>
      <circle cx="20" cy="10.5" r="3.2" fill="#94A3B8"/>
    </g>

    <!-- Floating Sparkles & Stars -->
    <path d="M134 32 L137 22 L140 32 L150 35 L140 38 L137 48 L134 38 L124 35 Z" fill="#FEF08A" stroke="#D97706" stroke-width="1.4"/>
    <path d="M236 176 L239 167 L242 176 L251 179 L242 182 L239 191 L236 182 L227 179 Z" fill="#FFFFFF" stroke="#6366F1" stroke-width="1.3"/>
    <path d="M124 180 L126 173 L128 180 L135 182 L128 184 L126 191 L124 184 L117 182 Z" fill="#FF8FAB" stroke="#FFFFFF" stroke-width="1.1"/>
    <circle cx="222" cy="36" r="4.5" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="24" cy="100" r="3.5" fill="#FEF08A" opacity="0.88"/>
    <circle cx="334" cy="96" r="4" fill="#FDE047" opacity="0.88"/>
  </svg>`;
}

export { renderBrickBlitzCardArtSvg } from '../games/brick-blitz/icons';
