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
