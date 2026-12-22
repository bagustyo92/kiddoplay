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
