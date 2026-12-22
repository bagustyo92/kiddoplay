import type { ProfileId } from '../../core/types';

export function renderAvatarSvg(id: ProfileId): string {
  if (id === 'dino') {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#E6FAEC"/>
      <!-- Spikes -->
      <path d="M35 28 L42 15 L50 26 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M52 24 L60 10 L68 24 Z" fill="#FF9A44" stroke="#D96B16" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M70 26 L78 15 L85 28 Z" fill="#FFD93D" stroke="#E0A800" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Dino head -->
      <ellipse cx="60" cy="68" rx="38" ry="34" fill="#52C472" stroke="#2EA352" stroke-width="4"/>
      <ellipse cx="60" cy="82" rx="22" ry="13" fill="#A8F0BE"/>
      <!-- Cheeks -->
      <ellipse cx="34" cy="72" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.75"/>
      <ellipse cx="86" cy="72" rx="7" ry="4.5" fill="#FF8FA3" opacity="0.75"/>
      <!-- Eyes -->
      <circle cx="44" cy="56" r="10.5" fill="#FFFFFF" stroke="#227A3E" stroke-width="2.5"/>
      <circle cx="76" cy="56" r="10.5" fill="#FFFFFF" stroke="#227A3E" stroke-width="2.5"/>
      <circle cx="46" cy="55" r="5" fill="#233240"/>
      <circle cx="78" cy="55" r="5" fill="#233240"/>
      <circle cx="48" cy="52" r="2" fill="#FFFFFF"/>
      <circle cx="80" cy="52" r="2" fill="#FFFFFF"/>
      <!-- Smile -->
      <path d="M46 77 Q60 90 74 77" fill="none" stroke="#1E7438" stroke-width="4.5" stroke-linecap="round"/>
    </svg>`;
  }

  if (id === 'bunny') {
    return `<svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#FFEAF4"/>
      <!-- Ears -->
      <ellipse cx="42" cy="30" rx="11" ry="26" transform="rotate(-10 42 30)" fill="#FFFDF9" stroke="#E04D8E" stroke-width="3.5"/>
      <ellipse cx="42" cy="31" rx="5.5" ry="17" transform="rotate(-10 42 31)" fill="#FFB3D2"/>
      <ellipse cx="78" cy="30" rx="11" ry="26" transform="rotate(10 78 30)" fill="#FFFDF9" stroke="#E04D8E" stroke-width="3.5"/>
      <ellipse cx="78" cy="31" rx="5.5" ry="17" transform="rotate(10 78 31)" fill="#FFB3D2"/>
      <!-- Head -->
      <circle cx="60" cy="70" r="34" fill="#FFFDF9" stroke="#E04D8E" stroke-width="4"/>
      <!-- Cheeks -->
      <ellipse cx="36" cy="75" rx="7.5" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
      <ellipse cx="84" cy="75" rx="7.5" ry="4.5" fill="#FF8FA3" opacity="0.8"/>
      <!-- Eyes -->
      <circle cx="46" cy="63" r="8.5" fill="#2B2D42"/>
      <circle cx="74" cy="63" r="8.5" fill="#2B2D42"/>
      <circle cx="49" cy="59" r="3" fill="#FFFFFF"/>
      <circle cx="77" cy="59" r="3" fill="#FFFFFF"/>
      <!-- Cute nose & smile -->
      <ellipse cx="60" cy="73" rx="5.5" ry="4" fill="#FF6B9D"/>
      <path d="M51 81 Q60 89 69 81" fill="none" stroke="#B83B73" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }

  // Fox
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="56" fill="#FFF1E2"/>
    <!-- Fox Ears -->
    <path d="M26 56 L30 18 L54 40 Z" fill="#FF9A44" stroke="#D16210" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 48 L34 27 L47 40 Z" fill="#FFE0B5"/>
    <path d="M94 56 L90 18 L66 40 Z" fill="#FF9A44" stroke="#D16210" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M88 48 L86 27 L73 40 Z" fill="#FFE0B5"/>
    <!-- Head -->
    <ellipse cx="60" cy="68" rx="37" ry="33" fill="#FF9A44" stroke="#D16210" stroke-width="4"/>
    <!-- Cream cheeks -->
    <path d="M26 70 Q42 62 60 84 Q78 62 94 70 Q88 97 60 100 Q32 97 26 70 Z" fill="#FFF7EB"/>
    <!-- Eyes -->
    <circle cx="44" cy="60" r="8" fill="#2B2D42"/>
    <circle cx="76" cy="60" r="8" fill="#2B2D42"/>
    <circle cx="47" cy="56" r="3" fill="#FFFFFF"/>
    <circle cx="79" cy="56" r="3" fill="#FFFFFF"/>
    <!-- Nose & Smile -->
    <ellipse cx="60" cy="76" rx="6.5" ry="4.5" fill="#2B2D42"/>
    <path d="M51 84 Q60 92 69 84" fill="none" stroke="#9C4308" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}
