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
