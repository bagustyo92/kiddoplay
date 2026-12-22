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
