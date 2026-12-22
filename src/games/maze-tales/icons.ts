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
