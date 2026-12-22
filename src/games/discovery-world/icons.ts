export function renderDiscoveryWorldCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <defs>
      <linearGradient id="dwCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4F5BD5"/>
        <stop offset="46%" stop-color="#60A5FA"/>
        <stop offset="78%" stop-color="#A5F3FC"/>
        <stop offset="100%" stop-color="#FEF3C7"/>
      </linearGradient>
      <radialGradient id="dwGlobeOcean" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#7DD3FC"/>
        <stop offset="65%" stop-color="#0EA5E9"/>
        <stop offset="100%" stop-color="#0284C7"/>
      </radialGradient>
      <radialGradient id="dwSaturnBody" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="60%" stop-color="#FBBF24"/>
        <stop offset="100%" stop-color="#EA580C"/>
      </radialGradient>
      <clipPath id="dwGlobeClip">
        <circle cx="0" cy="0" r="49"/>
      </clipPath>
    </defs>

    <!-- Pastel Sky-to-Cosmos Backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#dwCardBg)"/>

    <!-- Soft Cosmic Orbit Rings & Pastel Clouds -->
    <ellipse cx="180" cy="112" rx="134" ry="74" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-dasharray="7 8" opacity="0.4"/>
    <circle cx="180" cy="112" r="76" fill="#FFFFFF" opacity="0.16"/>
    <g fill="#FFFFFF" opacity="0.55">
      <circle cx="38" cy="108" r="14"/><circle cx="52" cy="104" r="16"/><circle cx="66" cy="110" r="12"/>
      <circle cx="298" cy="112" r="13"/><circle cx="314" cy="107" r="17"/><circle cx="330" cy="113" r="12"/>
    </g>

    <!-- Centerpiece: Smiling Pastel Globe -->
    <g transform="translate(180, 114)">
      <circle cx="0" cy="0" r="56" fill="#FFFFFF" opacity="0.32"/>
      <circle cx="0" cy="0" r="50" fill="url(#dwGlobeOcean)" stroke="#FFFFFF" stroke-width="4.5"/>
      <g clip-path="url(#dwGlobeClip)">
        <!-- Lush Green Continents -->
        <path d="M-46 -18 Q-26 -38 -4 -24 Q8 -12 -6 4 Q-22 14 -38 2 Z" fill="#4ADE80"/>
        <path d="M12 -32 Q36 -30 46 -10 Q44 10 24 12 Q8 4 12 -16 Z" fill="#4ADE80"/>
        <path d="M-18 22 Q4 16 26 28 Q22 48 -6 48 Q-24 40 -18 22 Z" fill="#34D399"/>
        <!-- Glossy Top Highlight -->
        <ellipse cx="-18" cy="-28" rx="18" ry="8" transform="rotate(-24 -18 -28)" fill="#FFFFFF" opacity="0.38"/>
      </g>
      <!-- Cheerful Smiling Face -->
      <circle cx="-15" cy="-2" r="5.2" fill="#1E293B"/>
      <circle cx="-13.4" cy="-3.8" r="1.8" fill="#FFFFFF"/>
      <circle cx="15" cy="-2" r="5.2" fill="#1E293B"/>
      <circle cx="16.6" cy="-3.8" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="-24" cy="7" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.82"/>
      <ellipse cx="24" cy="7" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.82"/>
      <path d="M-11 9 Q0 21 11 9" fill="none" stroke="#1E293B" stroke-width="3.6" stroke-linecap="round"/>
    </g>

    <!-- Top-Left: Golden Ringed Planet (Solar System) -->
    <g transform="translate(68, 58) rotate(-18)">
      <!-- Back Ring Arc -->
      <path d="M-38 0 A38 11 0 0 1 38 0" fill="none" stroke="#FEF08A" stroke-width="6.5" stroke-linecap="round"/>
      <!-- Planet Body -->
      <circle cx="0" cy="0" r="22" fill="url(#dwSaturnBody)" stroke="#FFFFFF" stroke-width="3"/>
      <path d="M-19 -6 Q0 -11 19 -6" fill="none" stroke="#FDE68A" stroke-width="3.5" opacity="0.72"/>
      <circle cx="-6" cy="-2" r="2.3" fill="#451A03"/>
      <circle cx="6" cy="-2" r="2.3" fill="#451A03"/>
      <path d="M-4 4 Q0 8 4 4" fill="none" stroke="#451A03" stroke-width="2" stroke-linecap="round"/>
      <!-- Front Ring Arc -->
      <path d="M-38 0 A38 11 0 0 0 38 0" fill="none" stroke="#FDE047" stroke-width="6.5" stroke-linecap="round"/>
    </g>

    <!-- Top-Right: Tiny Rocket Blasting Through Space (Space Station) -->
    <g transform="translate(292, 58) rotate(32)">
      <!-- Exhaust Glow -->
      <path d="M-7 22 Q0 38 7 22 Z" fill="#FACC15"/>
      <path d="M-4 22 Q0 31 4 22 Z" fill="#F97316"/>
      <!-- Rocket Fins -->
      <path d="M-11 8 L-21 20 L-10 19 Z" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <path d="M11 8 L21 20 L10 19 Z" fill="#F43F5E" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/>
      <!-- Rocket Fuselage -->
      <path d="M0 -24 C11 -14 13 2 11 20 L-11 20 C-13 2 -11 -14 0 -24 Z" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="2.6" stroke-linejoin="round"/>
      <!-- Red Nose Cone -->
      <path d="M0 -24 C6 -18 9 -12 10 -8 L-10 -8 C-9 -12 -6 -18 0 -24 Z" fill="#FF595E"/>
      <!-- Blue Window -->
      <circle cx="0" cy="4" r="6" fill="#38BDF8" stroke="#1E3A8A" stroke-width="2.2"/>
      <circle cx="-2" cy="2" r="2" fill="#FFFFFF" opacity="0.85"/>
    </g>

    <!-- Bottom-Left: Glowing Heart & Leaf Badge (Human Body) -->
    <g transform="translate(68, 160)">
      <circle cx="0" cy="0" r="34" fill="#FFF1F5" stroke="#FFFFFF" stroke-width="4"/>
      <circle cx="0" cy="0" r="28" fill="#FFE4EC"/>
      <!-- Glowing Pink Heart -->
      <path d="M-5 15 C-5 15 -22 3 -22 -7 C-22 -14 -16.5 -18 -11 -18 C-7.5 -18 -5.8 -16 -5 -14 C-4.2 -16 -2.5 -18 1 -18 C6.5 -18 12 -14 12 -7 C12 3 -5 15 -5 15 Z" fill="#FF5D8F" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="-12" cy="-10" r="2.8" fill="#FFFFFF" opacity="0.65"/>
      <!-- Fresh Healthy Leaf Badge -->
      <path d="M10 14 Q26 6 24 -12 Q8 -10 4 6 Q6 12 10 14 Z" fill="#22C55E" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M10 12 Q16 2 20 -6" fill="none" stroke="#BBF7D0" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- Bottom-Right: Cute Yellow Toy Excavator (Construction World) -->
    <g transform="translate(286, 164)">
      <!-- Sunny Grass & Sand Mound -->
      <ellipse cx="4" cy="20" rx="44" ry="13" fill="#4ADE80" stroke="#FFFFFF" stroke-width="3"/>
      <ellipse cx="4" cy="18" rx="30" ry="7" fill="#FDE68A"/>
      <!-- Articulated Boom & Scoop Arm -->
      <path d="M-12 -6 L-28 -24 L-40 -8" fill="none" stroke="#F59E0B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-12 -6 L-28 -24 L-40 -8" fill="none" stroke="#FDE047" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M-46 -10 L-34 -10 L-38 2 Q-44 4 -47 -2 Z" fill="#475569" stroke="#1E293B" stroke-width="2" stroke-linejoin="round"/>
      <!-- Yellow Excavator Cab & Chassis -->
      <rect x="-14" y="-12" width="38" height="20" rx="6" fill="#FACC15" stroke="#92400E" stroke-width="2.5"/>
      <rect x="-4" y="-26" width="24" height="16" rx="5" fill="#FACC15" stroke="#92400E" stroke-width="2.5"/>
      <rect x="0" y="-22" width="14" height="9" rx="2.5" fill="#BAE6FD" stroke="#0369A1" stroke-width="1.6"/>
      <!-- Caterpillar Treads -->
      <rect x="-18" y="4" width="46" height="13" rx="6.5" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
      <circle cx="-10" cy="10.5" r="3.2" fill="#94A3B8"/>
      <circle cx="5" cy="10.5" r="3.2" fill="#94A3B8"/>
      <circle cx="20" cy="10.5" r="3.2" fill="#94A3B8"/>
    </g>

    <!-- Floating Sparkles & Stars -->
    <path d="M134 32 L137 22 L140 32 L150 35 L140 38 L137 48 L134 38 L124 35 Z" fill="#FEF08A" stroke="#D97706" stroke-width="1.4"/>
    <path d="M236 176 L239 167 L242 176 L251 179 L242 182 L239 191 L236 182 L227 179 Z" fill="#FFFFFF" stroke="#6366F1" stroke-width="1.3"/>
    <path d="M124 180 L126 173 L128 180 L135 182 L128 184 L126 191 L124 184 L117 182 Z" fill="#FF8FAB" stroke="#FFFFFF" stroke-width="1.1"/>
    <circle cx="222" cy="36" r="4.5" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="24" cy="100" r="3.5" fill="#FEF08A" opacity="0.88"/>
    <circle cx="334" cy="96" r="4" fill="#FDE047" opacity="0.88"/>
  </svg>`;
}
