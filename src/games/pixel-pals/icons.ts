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
