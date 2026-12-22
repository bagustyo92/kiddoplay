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
