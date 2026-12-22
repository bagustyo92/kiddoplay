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
