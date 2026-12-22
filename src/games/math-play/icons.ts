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
