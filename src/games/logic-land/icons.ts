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
