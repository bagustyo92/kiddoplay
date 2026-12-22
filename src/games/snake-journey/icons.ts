export function renderSnakeCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="meadowCardBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#C8F7DC"/>
        <stop offset="100%" stop-color="#7EE09B"/>
      </linearGradient>
    </defs>
    <rect width="360" height="220" rx="28" fill="url(#meadowCardBg)"/>
    <!-- Soft meadow hills -->
    <ellipse cx="80" cy="215" rx="130" ry="60" fill="#63CF82"/>
    <ellipse cx="290" cy="220" rx="140" ry="70" fill="#52C472"/>
    <!-- Flowers -->
    <circle cx="52" cy="56" r="7" fill="#FFF3B0"/>
    <circle cx="308" cy="48" r="8" fill="#FFD6E7"/>
    <circle cx="290" cy="176" r="6" fill="#FFFFFF" opacity="0.8"/>
    <!-- Cute small rival snake -->
    <circle cx="272" cy="90" r="14" fill="#FF8FAB"/>
    <circle cx="288" cy="96" r="12" fill="#FF7597"/>
    <circle cx="302" cy="105" r="10" fill="#FF8FAB"/>
    <circle cx="256" cy="86" r="17" fill="#FF7597" stroke="#D63B66" stroke-width="3"/>
    <circle cx="251" cy="82" r="4.5" fill="#FFFFFF"/>
    <circle cx="250" cy="82" r="2.2" fill="#222"/>
    <!-- Main hero snake coiled happily -->
    <circle cx="72" cy="158" r="21" fill="#27AE60"/>
    <circle cx="102" cy="168" r="24" fill="#2ECC71"/>
    <circle cx="136" cy="162" r="26" fill="#58D68D"/>
    <circle cx="166" cy="140" r="28" fill="#2ECC71"/>
    <circle cx="176" cy="104" r="30" fill="#58D68D"/>
    <!-- Hero Head -->
    <circle cx="144" cy="86" r="37" fill="#46D178" stroke="#1E8E49" stroke-width="5"/>
    <!-- Crown -->
    <path d="M122 55 L128 33 L144 47 L160 33 L166 55 Z" fill="#FFD93D" stroke="#E09F00" stroke-width="4" stroke-linejoin="round"/>
    <!-- Eyes -->
    <circle cx="130" cy="80" r="11" fill="#FFFFFF" stroke="#1E8E49" stroke-width="2.5"/>
    <circle cx="158" cy="80" r="11" fill="#FFFFFF" stroke="#1E8E49" stroke-width="2.5"/>
    <circle cx="134" cy="79" r="5" fill="#233240"/>
    <circle cx="162" cy="79" r="5" fill="#233240"/>
    <circle cx="136" cy="76" r="2" fill="#FFFFFF"/>
    <circle cx="164" cy="76" r="2" fill="#FFFFFF"/>
    <!-- Rosy cheeks & Smile -->
    <ellipse cx="118" cy="96" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
    <ellipse cx="170" cy="96" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
    <path d="M132 98 Q144 112 156 98" fill="none" stroke="#176E38" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Juicy apple -->
    <circle cx="222" cy="134" r="18" fill="#FF595E" stroke="#C0392B" stroke-width="3.5"/>
    <path d="M222 116 Q226 104 234 107" fill="none" stroke="#795548" stroke-width="3.5" stroke-linecap="round"/>
    <ellipse cx="232" cy="112" rx="7" ry="4" fill="#6BCB77" transform="rotate(-25 232 112)"/>
    <!-- Golden berry -->
    <circle cx="90" cy="94" r="12" fill="#FFD93D" stroke="#E09F00" stroke-width="3"/>
    <circle cx="272" cy="152" r="13" fill="#9B5DE5" stroke="#6E35B8" stroke-width="3"/>
  </svg>`;
}
