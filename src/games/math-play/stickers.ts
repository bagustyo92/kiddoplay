import type { MathPlayBackdropId } from '../../core/types';
import type { StickerDef } from './types';

function wrapSticker(inner: string): string {
  return `<svg viewBox="0 0 80 80" aria-hidden="true">${inner}</svg>`;
}

export const MATH_STICKERS: readonly StickerDef[] = [
  // ---- MEADOW (12) ----
  {
    id: 'meadow-sun',
    theme: 'meadow',
    label: 'Happy Sun',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <g stroke="#F59E0B" stroke-width="5" stroke-linecap="round">
          <line x1="40" y1="6" x2="40" y2="16"/><line x1="40" y1="64" x2="40" y2="74"/>
          <line x1="6" y1="40" x2="16" y2="40"/><line x1="64" y1="40" x2="74" y2="40"/>
          <line x1="16" y1="16" x2="23" y2="23"/><line x1="57" y1="57" x2="64" y2="64"/>
          <line x1="64" y1="16" x2="57" y2="23"/><line x1="23" y1="57" x2="16" y2="64"/>
        </g>
        <circle cx="40" cy="40" r="21" fill="#FFD93D" stroke="#E09F00" stroke-width="3.2"/>
        <circle cx="33" cy="37" r="3" fill="#2D3748"/><circle cx="47" cy="37" r="3" fill="#2D3748"/>
        <circle cx="28" cy="43" r="3.5" fill="#FF8FAB" opacity="0.7"/><circle cx="52" cy="43" r="3.5" fill="#FF8FAB" opacity="0.7"/>
        <path d="M33 45 Q40 52 47 45" fill="none" stroke="#2D3748" stroke-width="2.8" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-dino',
    theme: 'meadow',
    label: 'Baby Dino',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <path d="M22 52 C14 50 12 62 22 64 L32 64 Z" fill="#48C774" stroke="#1E7E45" stroke-width="2.6"/>
        <circle cx="46" cy="24" r="6" fill="#FFD93D" stroke="#D98B00" stroke-width="2.2"/>
        <circle cx="56" cy="33" r="5" fill="#FFD93D" stroke="#D98B00" stroke-width="2.2"/>
        <ellipse cx="42" cy="52" rx="18" ry="17" fill="#52D681" stroke="#1E7E45" stroke-width="3"/>
        <ellipse cx="40" cy="56" rx="10" ry="11" fill="#C9F7D6"/>
        <circle cx="42" cy="31" r="15" fill="#52D681" stroke="#1E7E45" stroke-width="3"/>
        <circle cx="36" cy="29" r="3" fill="#2D3748"/><circle cx="47" cy="29" r="3" fill="#2D3748"/>
        <path d="M36 36 Q42 41 48 36" fill="none" stroke="#1E7E45" stroke-width="2.5" stroke-linecap="round"/>
        <rect x="30" y="65" width="9" height="8" rx="4" fill="#48C774" stroke="#1E7E45" stroke-width="2.4"/>
        <rect x="44" y="65" width="9" height="8" rx="4" fill="#48C774" stroke="#1E7E45" stroke-width="2.4"/>
      `),
  },
  {
    id: 'meadow-bunny',
    theme: 'meadow',
    label: 'Happy Bunny',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <ellipse cx="30" cy="22" rx="7" ry="16" fill="#FFF7FB" stroke="#D96B9C" stroke-width="2.8" transform="rotate(-10 30 22)"/>
        <ellipse cx="50" cy="22" rx="7" ry="16" fill="#FFF7FB" stroke="#D96B9C" stroke-width="2.8" transform="rotate(10 50 22)"/>
        <ellipse cx="30" cy="23" rx="3.5" ry="10" fill="#FFB3D6" transform="rotate(-10 30 23)"/>
        <ellipse cx="50" cy="23" rx="3.5" ry="10" fill="#FFB3D6" transform="rotate(10 50 23)"/>
        <circle cx="40" cy="49" r="22" fill="#FFF7FB" stroke="#D96B9C" stroke-width="3"/>
        <circle cx="33" cy="46" r="3" fill="#2D3748"/><circle cx="47" cy="46" r="3" fill="#2D3748"/>
        <ellipse cx="40" cy="52" rx="3.6" ry="2.6" fill="#FF6B9E"/>
        <path d="M35 56 Q40 60 45 56" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-butterfly',
    theme: 'meadow',
    label: 'Butterfly',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <ellipse cx="25" cy="34" rx="16" ry="13" fill="#FF7EB6" stroke="#C92A6B" stroke-width="2.8" transform="rotate(-18 25 34)"/>
        <ellipse cx="55" cy="34" rx="16" ry="13" fill="#FF7EB6" stroke="#C92A6B" stroke-width="2.8" transform="rotate(18 55 34)"/>
        <ellipse cx="27" cy="54" rx="12" ry="10" fill="#FFD93D" stroke="#D98B00" stroke-width="2.6"/>
        <ellipse cx="53" cy="54" rx="12" ry="10" fill="#FFD93D" stroke="#D98B00" stroke-width="2.6"/>
        <circle cx="24" cy="34" r="5" fill="#FFF3B0"/><circle cx="56" cy="34" r="5" fill="#FFF3B0"/>
        <rect x="36" y="24" width="8" height="36" rx="4" fill="#4A3F55"/>
        <path d="M38 24 Q30 14 25 17 M42 24 Q50 14 55 17" fill="none" stroke="#4A3F55" stroke-width="2.6" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-strawberry',
    theme: 'meadow',
    label: 'Berry',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 70 C20 62 15 36 24 25 C31 18 49 18 56 25 C65 36 60 62 40 70 Z" fill="#FF4D6D" stroke="#B81D3D" stroke-width="3"/>
        <path d="M26 24 Q40 10 54 24 Q46 28 40 22 Q34 28 26 24 Z" fill="#48C774" stroke="#1E7E45" stroke-width="2.5"/>
        <circle cx="30" cy="38" r="2.2" fill="#FFF199"/><circle cx="50" cy="38" r="2.2" fill="#FFF199"/>
        <circle cx="34" cy="55" r="2.2" fill="#FFF199"/><circle cx="46" cy="55" r="2.2" fill="#FFF199"/>
        <circle cx="35" cy="43" r="2.6" fill="#2D3748"/><circle cx="45" cy="43" r="2.6" fill="#2D3748"/>
        <path d="M36 49 Q40 53 44 49" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-rainbow',
    theme: 'meadow',
    label: 'Rainbow',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M12 56 A28 28 0 0 1 68 56" fill="none" stroke="#FF595E" stroke-width="8" stroke-linecap="round"/>
        <path d="M19 56 A21 21 0 0 1 61 56" fill="none" stroke="#FFD93D" stroke-width="8" stroke-linecap="round"/>
        <path d="M26 56 A14 14 0 0 1 54 56" fill="none" stroke="#48C774" stroke-width="8" stroke-linecap="round"/>
        <path d="M33 56 A7 7 0 0 1 47 56" fill="none" stroke="#4D96FF" stroke-width="7" stroke-linecap="round"/>
        <circle cx="18" cy="58" r="9" fill="#FFFFFF" stroke="#B8D4EE" stroke-width="2.4"/>
        <circle cx="62" cy="58" r="9" fill="#FFFFFF" stroke="#B8D4EE" stroke-width="2.4"/>
      `),
  },
  {
    id: 'meadow-flower',
    theme: 'meadow',
    label: 'Daisy',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 44 V72" stroke="#2FB36D" stroke-width="5" stroke-linecap="round"/>
        <ellipse cx="31" cy="60" rx="8" ry="4.5" fill="#48C774" transform="rotate(-24 31 60)"/>
        <circle cx="40" cy="18" r="10" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.4"/>
        <circle cx="56" cy="30" r="10" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.4"/>
        <circle cx="50" cy="48" r="10" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.4"/>
        <circle cx="30" cy="48" r="10" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.4"/>
        <circle cx="24" cy="30" r="10" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.4"/>
        <circle cx="40" cy="35" r="11" fill="#FFD93D" stroke="#D98B00" stroke-width="2.6"/>
        <circle cx="36" cy="34" r="2.2" fill="#2D3748"/><circle cx="44" cy="34" r="2.2" fill="#2D3748"/>
        <path d="M36 39 Q40 43 44 39" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-bee',
    theme: 'meadow',
    label: 'Buzzy Bee',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <ellipse cx="34" cy="24" rx="11" ry="13" fill="#D8F3FF" stroke="#64B5F6" stroke-width="2.4" transform="rotate(-18 34 24)"/>
        <ellipse cx="48" cy="24" rx="11" ry="13" fill="#D8F3FF" stroke="#64B5F6" stroke-width="2.4" transform="rotate(18 48 24)"/>
        <ellipse cx="40" cy="48" rx="22" ry="16" fill="#FFD93D" stroke="#B77900" stroke-width="3"/>
        <rect x="34" y="33" width="7" height="30" rx="2" fill="#2D3748"/>
        <rect x="46" y="34" width="7" height="28" rx="2" fill="#2D3748"/>
        <circle cx="26" cy="46" r="2.8" fill="#2D3748"/>
        <path d="M23 53 Q27 57 31 53" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-mushroom',
    theme: 'meadow',
    label: 'Mushroom',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <rect x="29" y="42" width="22" height="27" rx="9" fill="#FFF3D6" stroke="#C99A5B" stroke-width="3"/>
        <path d="M12 46 C12 20 68 20 68 46 Z" fill="#FF595E" stroke="#B81D3D" stroke-width="3"/>
        <circle cx="28" cy="34" r="5" fill="#FFFFFF"/><circle cx="44" cy="28" r="6" fill="#FFFFFF"/><circle cx="56" cy="38" r="4.5" fill="#FFFFFF"/>
        <circle cx="35" cy="54" r="2.4" fill="#2D3748"/><circle cx="45" cy="54" r="2.4" fill="#2D3748"/>
        <path d="M36 60 Q40 63 44 60" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-cupcake',
    theme: 'meadow',
    label: 'Cupcake',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M22 44 L28 69 H52 L58 44 Z" fill="#FFB74D" stroke="#C67600" stroke-width="3" stroke-linejoin="round"/>
        <path d="M18 44 C18 28 30 22 40 22 C50 22 62 28 62 44 Z" fill="#FF8FAB" stroke="#D63B7A" stroke-width="3"/>
        <circle cx="40" cy="17" r="6.5" fill="#FF3B5C" stroke="#A61932" stroke-width="2.4"/>
        <circle cx="30" cy="34" r="2.5" fill="#FFD93D"/><circle cx="50" cy="34" r="2.5" fill="#67DFEE"/><circle cx="40" cy="38" r="2.5" fill="#FFFFFF"/>
        <circle cx="34" cy="55" r="2.3" fill="#2D3748"/><circle cx="46" cy="55" r="2.3" fill="#2D3748"/>
        <path d="M36 61 Q40 64 44 61" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'meadow-fox',
    theme: 'meadow',
    label: 'Foxy',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M16 32 L26 12 L36 28 Z" fill="#FF8C42" stroke="#B84B0E" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M64 32 L54 12 L44 28 Z" fill="#FF8C42" stroke="#B84B0E" stroke-width="2.8" stroke-linejoin="round"/>
        <ellipse cx="40" cy="46" rx="24" ry="20" fill="#FF8C42" stroke="#B84B0E" stroke-width="3"/>
        <path d="M20 50 Q40 68 60 50 Q48 44 40 50 Q32 44 20 50 Z" fill="#FFF7EB"/>
        <circle cx="32" cy="43" r="3" fill="#2D3748"/><circle cx="48" cy="43" r="3" fill="#2D3748"/>
        <circle cx="40" cy="51" r="3.6" fill="#2D3748"/>
      `),
  },
  {
    id: 'meadow-tree',
    theme: 'meadow',
    label: 'Apple Tree',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <rect x="33" y="48" width="14" height="24" rx="4" fill="#A46B39" stroke="#6E411C" stroke-width="2.8"/>
        <circle cx="28" cy="36" r="16" fill="#48C774" stroke="#1E7E45" stroke-width="2.8"/>
        <circle cx="52" cy="36" r="16" fill="#48C774" stroke="#1E7E45" stroke-width="2.8"/>
        <circle cx="40" cy="24" r="16" fill="#5EE08A" stroke="#1E7E45" stroke-width="2.8"/>
        <circle cx="32" cy="28" r="4.5" fill="#FF595E"/><circle cx="49" cy="34" r="4.5" fill="#FF595E"/><circle cx="38" cy="41" r="4.5" fill="#FF595E"/>
      `),
  },

  // ---- OCEAN (12) ----
  {
    id: 'ocean-fish',
    theme: 'ocean',
    label: 'Clownfish',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <path d="M56 40 L72 26 V54 Z" fill="#FF9F1C" stroke="#C66B00" stroke-width="2.8" stroke-linejoin="round"/>
        <ellipse cx="38" cy="40" rx="22" ry="16" fill="#FF7A2F" stroke="#C65100" stroke-width="3"/>
        <path d="M32 25 V55 M44 26 V54" stroke="#FFFFFF" stroke-width="6"/>
        <circle cx="25" cy="37" r="3.5" fill="#2D3748"/><circle cx="24" cy="36" r="1.2" fill="#FFFFFF"/>
        <path d="M21 45 Q26 49 30 45" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      `),
  },
  {
    id: 'ocean-octopus',
    theme: 'ocean',
    label: 'Octo Buddy',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <path d="M20 52 Q16 68 26 68 M32 54 Q30 70 38 69 M48 54 Q50 70 42 69 M60 52 Q64 68 54 68" fill="none" stroke="#A855F7" stroke-width="7" stroke-linecap="round"/>
        <circle cx="40" cy="35" r="21" fill="#C084FC" stroke="#7E22CE" stroke-width="3"/>
        <circle cx="33" cy="34" r="3.2" fill="#2D3748"/><circle cx="47" cy="34" r="3.2" fill="#2D3748"/>
        <path d="M34 42 Q40 48 46 42" fill="none" stroke="#2D3748" stroke-width="2.6" stroke-linecap="round"/>
      `),
  },
  {
    id: 'ocean-whale',
    theme: 'ocean',
    label: 'Happy Whale',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 16 Q34 8 28 14 M40 16 Q46 8 52 14" fill="none" stroke="#67E8F9" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M14 48 C14 26 54 24 58 46 L70 36 L68 54 C60 62 14 66 14 48 Z" fill="#38BDF8" stroke="#0369A1" stroke-width="3" stroke-linejoin="round"/>
        <path d="M18 52 Q36 62 56 54" fill="none" stroke="#E0F2FE" stroke-width="5" stroke-linecap="round"/>
        <circle cx="28" cy="42" r="3.2" fill="#1E293B"/>
      `),
  },
  {
    id: 'ocean-crab',
    theme: 'ocean',
    label: 'Snappy Crab',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M22 36 C12 24 14 14 24 18 C22 24 26 26 28 28" fill="#FF595E" stroke="#B81D3D" stroke-width="2.6"/>
        <path d="M58 36 C68 24 66 14 56 18 C58 24 54 26 52 28" fill="#FF595E" stroke="#B81D3D" stroke-width="2.6"/>
        <ellipse cx="40" cy="48" rx="22" ry="15" fill="#FF595E" stroke="#B81D3D" stroke-width="3"/>
        <circle cx="32" cy="32" r="5" fill="#FFFFFF" stroke="#B81D3D" stroke-width="2.4"/><circle cx="32" cy="32" r="2.4" fill="#2D3748"/>
        <circle cx="48" cy="32" r="5" fill="#FFFFFF" stroke="#B81D3D" stroke-width="2.4"/><circle cx="48" cy="32" r="2.4" fill="#2D3748"/>
        <path d="M33 50 Q40 56 47 50" fill="none" stroke="#2D3748" stroke-width="2.6" stroke-linecap="round"/>
      `),
  },
  {
    id: 'ocean-starfish',
    theme: 'ocean',
    label: 'Starfish',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 10 L49 30 L70 33 L55 48 L59 69 L40 59 L21 69 L25 48 L10 33 L31 30 Z" fill="#FF9F1C" stroke="#C66B00" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="34" cy="40" r="2.8" fill="#2D3748"/><circle cx="46" cy="40" r="2.8" fill="#2D3748"/>
        <path d="M35 47 Q40 52 45 47" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      `),
  },
  {
    id: 'ocean-turtle',
    theme: 'ocean',
    label: 'Sea Turtle',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <ellipse cx="22" cy="32" rx="10" ry="6" fill="#4ADE80" stroke="#15803D" stroke-width="2.4" transform="rotate(-30 22 32)"/>
        <ellipse cx="58" cy="32" rx="10" ry="6" fill="#4ADE80" stroke="#15803D" stroke-width="2.4" transform="rotate(30 58 32)"/>
        <ellipse cx="25" cy="58" rx="8" ry="5" fill="#4ADE80" stroke="#15803D" stroke-width="2.4" transform="rotate(28 25 58)"/>
        <ellipse cx="55" cy="58" rx="8" ry="5" fill="#4ADE80" stroke="#15803D" stroke-width="2.4" transform="rotate(-28 55 58)"/>
        <circle cx="40" cy="18" r="10" fill="#4ADE80" stroke="#15803D" stroke-width="2.6"/>
        <ellipse cx="40" cy="44" rx="18" ry="20" fill="#16A34A" stroke="#14532D" stroke-width="3"/>
        <polygon points="40,31 50,40 46,53 34,53 30,40" fill="#86EFAC" stroke="#14532D" stroke-width="2"/>
        <circle cx="36" cy="16" r="2" fill="#1E293B"/><circle cx="44" cy="16" r="2" fill="#1E293B"/>
      `),
  },
  {
    id: 'ocean-jellyfish',
    theme: 'ocean',
    label: 'Jellyfish',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <path d="M26 44 Q22 60 28 70 M36 46 Q34 62 38 72 M46 46 Q48 62 44 72 M56 44 Q60 60 54 70" fill="none" stroke="#F472B6" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M16 44 C16 18 64 18 64 44 Z" fill="#F9A8D4" stroke="#DB2777" stroke-width="3"/>
        <circle cx="33" cy="33" r="2.8" fill="#2D3748"/><circle cx="47" cy="33" r="2.8" fill="#2D3748"/>
        <path d="M35 39 Q40 43 45 39" fill="none" stroke="#2D3748" stroke-width="2.3" stroke-linecap="round"/>
      `),
  },
  {
    id: 'ocean-shell',
    theme: 'ocean',
    label: 'Pearl Shell',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M12 46 C12 22 68 22 68 46 L56 64 H24 Z" fill="#FDE68A" stroke="#D97706" stroke-width="3" stroke-linejoin="round"/>
        <path d="M40 28 V60 M28 32 L32 60 M52 32 L48 60" stroke="#F59E0B" stroke-width="2.4"/>
        <circle cx="40" cy="48" r="9" fill="#FFFDF7" stroke="#CBD5E1" stroke-width="2.5"/>
        <circle cx="37" cy="45" r="2.5" fill="#FFFFFF"/>
      `),
  },
  {
    id: 'ocean-submarine',
    theme: 'ocean',
    label: 'Mini Sub',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 28 V14 H48" fill="none" stroke="#D97706" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        <rect x="28" y="24" width="22" height="14" rx="6" fill="#FFD93D" stroke="#B45309" stroke-width="2.8"/>
        <ellipse cx="40" cy="48" rx="26" ry="15" fill="#FFD93D" stroke="#B45309" stroke-width="3"/>
        <circle cx="30" cy="48" r="6" fill="#7DD3FC" stroke="#0369A1" stroke-width="2.5"/>
        <circle cx="48" cy="48" r="6" fill="#7DD3FC" stroke="#0369A1" stroke-width="2.5"/>
        <rect x="64" y="42" width="8" height="12" rx="3" fill="#FF595E" stroke="#B81D3D" stroke-width="2"/>
      `),
  },
  {
    id: 'ocean-dolphin',
    theme: 'ocean',
    label: 'Dolphin',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <path d="M16 50 C18 24 48 16 64 36 C56 38 52 44 64 58 L50 56 C40 60 22 60 16 50 Z" fill="#60A5FA" stroke="#1D4ED8" stroke-width="3" stroke-linejoin="round"/>
        <path d="M24 50 Q38 54 48 48" fill="none" stroke="#DBEAFE" stroke-width="4" stroke-linecap="round"/>
        <circle cx="30" cy="36" r="2.8" fill="#1E293B"/>
      `),
  },
  {
    id: 'ocean-seahorse',
    theme: 'ocean',
    label: 'Seahorse',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <path d="M46 18 C32 16 26 28 36 38 C46 48 48 56 36 64 C28 68 24 62 28 58" fill="none" stroke="#FB923C" stroke-width="12" stroke-linecap="round"/>
        <path d="M46 18 C32 16 26 28 36 38 C46 48 48 56 36 64 C28 68 24 62 28 58" fill="none" stroke="#FDBA74" stroke-width="5" stroke-linecap="round"/>
        <path d="M46 22 L58 24" stroke="#FB923C" stroke-width="6" stroke-linecap="round"/>
        <circle cx="43" cy="20" r="2.6" fill="#1E293B"/>
      `),
  },
  {
    id: 'ocean-coral',
    theme: 'ocean',
    label: 'Coral',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 68 V24 M40 48 L22 30 M40 42 L58 26 M22 30 L18 18 M58 26 L64 16 M40 56 L26 52 M40 54 L56 48" fill="none" stroke="#FF6B6B" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="40" cy="24" r="5" fill="#FF9E9E"/><circle cx="22" cy="30" r="4" fill="#FF9E9E"/><circle cx="58" cy="26" r="4" fill="#FF9E9E"/>
      `),
  },

  // ---- SPACE (12) ----
  {
    id: 'space-star',
    theme: 'space',
    label: 'Super Star',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 8 L49 29 L72 31 L54 46 L60 69 L40 57 L20 69 L26 46 L8 31 L31 29 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="34" cy="39" r="3" fill="#2D3748"/><circle cx="46" cy="39" r="3" fill="#2D3748"/>
        <path d="M35 46 Q40 51 45 46" fill="none" stroke="#2D3748" stroke-width="2.5" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-rocket',
    theme: 'space',
    label: 'Rocket',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M40 10 C54 20 56 38 52 54 H28 C24 38 26 20 40 10 Z" fill="#FF595E" stroke="#A61F2B" stroke-width="3"/>
        <path d="M27 42 L14 58 L28 54 Z M53 42 L66 58 L52 54 Z" fill="#FFD93D" stroke="#C67600" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="40" cy="32" r="8" fill="#7DD3FC" stroke="#0369A1" stroke-width="2.8"/>
        <path d="M32 56 Q40 72 48 56 Z" fill="#FF9F1C"/>
      `),
  },
  {
    id: 'space-planet',
    theme: 'space',
    label: 'Ring Planet',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <ellipse cx="40" cy="42" rx="33" ry="11" fill="none" stroke="#FFD93D" stroke-width="6" transform="rotate(-18 40 42)"/>
        <circle cx="40" cy="42" r="19" fill="#A855F7" stroke="#6B21A8" stroke-width="3"/>
        <path d="M12 52 Q40 58 68 32" fill="none" stroke="#FDE047" stroke-width="5" stroke-linecap="round"/>
        <circle cx="34" cy="38" r="2.6" fill="#FFFFFF"/><circle cx="46" cy="38" r="2.6" fill="#FFFFFF"/>
        <path d="M35 45 Q40 49 45 45" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-ufo',
    theme: 'space',
    label: 'Friendly UFO',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <path d="M26 38 C26 20 54 20 54 38 Z" fill="#7DD3FC" stroke="#0284C7" stroke-width="2.8"/>
        <circle cx="40" cy="30" r="6" fill="#4ADE80"/>
        <ellipse cx="40" cy="44" rx="28" ry="11" fill="#C084FC" stroke="#7E22CE" stroke-width="3"/>
        <circle cx="24" cy="44" r="3.5" fill="#FFD93D"/><circle cx="40" cy="46" r="3.5" fill="#FFD93D"/><circle cx="56" cy="44" r="3.5" fill="#FFD93D"/>
      `),
  },
  {
    id: 'space-moon',
    theme: 'space',
    label: 'Sleepy Moon',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <path d="M50 14 A26 26 0 1 0 64 56 A20 20 0 1 1 50 14 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="34" cy="38" r="2.6" fill="#2D3748"/>
        <path d="M33 46 Q38 50 43 46" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-alien',
    theme: 'space',
    label: 'Green Alien',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <path d="M30 22 L24 10 M50 22 L56 10" stroke="#22C55E" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="24" cy="10" r="4" fill="#FFD93D"/><circle cx="56" cy="10" r="4" fill="#FFD93D"/>
        <rect x="20" y="22" width="40" height="44" rx="18" fill="#4ADE80" stroke="#15803D" stroke-width="3"/>
        <circle cx="31" cy="38" r="5" fill="#FFFFFF"/><circle cx="31" cy="38" r="2.4" fill="#1E293B"/>
        <circle cx="49" cy="38" r="5" fill="#FFFFFF"/><circle cx="49" cy="38" r="2.4" fill="#1E293B"/>
        <path d="M33 52 Q40 58 47 52" fill="none" stroke="#14532D" stroke-width="2.6" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-comet',
    theme: 'space',
    label: 'Comet',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M14 62 Q30 42 46 32" fill="none" stroke="#38BDF8" stroke-width="10" stroke-linecap="round" opacity="0.7"/>
        <path d="M22 66 Q36 48 52 38" fill="none" stroke="#FFD93D" stroke-width="6" stroke-linecap="round"/>
        <path d="M54 14 L59 27 L72 29 L61 38 L64 51 L54 44 L44 51 L47 38 L36 29 L49 27 Z" fill="#FFD93D" stroke="#D97706" stroke-width="2.6" stroke-linejoin="round"/>
      `),
  },
  {
    id: 'space-astronaut',
    theme: 'space',
    label: 'Astro Kid',
    boopVariant: 1,
    renderSvg: () =>
      wrapSticker(`
        <rect x="24" y="48" width="32" height="22" rx="10" fill="#F8FAFC" stroke="#64748B" stroke-width="3"/>
        <circle cx="40" cy="32" r="19" fill="#F8FAFC" stroke="#64748B" stroke-width="3"/>
        <rect x="27" y="23" width="26" height="17" rx="8" fill="#38BDF8" stroke="#0369A1" stroke-width="2.4"/>
        <circle cx="35" cy="31" r="2.3" fill="#1E293B"/><circle cx="45" cy="31" r="2.3" fill="#1E293B"/>
        <rect x="34" y="55" width="12" height="8" rx="2" fill="#FF595E"/>
      `),
  },
  {
    id: 'space-crystal',
    theme: 'space',
    label: 'Star Gem',
    boopVariant: 2,
    renderSvg: () =>
      wrapSticker(`
        <polygon points="40,10 62,32 52,68 28,68 18,32" fill="#67E8F9" stroke="#0284C7" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="40,10 50,34 40,68 30,34" fill="#CFFAFE" opacity="0.7"/>
        <circle cx="34" cy="40" r="2.4" fill="#1E293B"/><circle cx="46" cy="40" r="2.4" fill="#1E293B"/>
        <path d="M36 47 Q40 50 44 47" fill="none" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-satellite',
    theme: 'space',
    label: 'Satellite',
    boopVariant: 3,
    renderSvg: () =>
      wrapSticker(`
        <rect x="8" y="30" width="20" height="20" rx="3" fill="#3B82F6" stroke="#1D4ED8" stroke-width="2.6"/>
        <rect x="52" y="30" width="20" height="20" rx="3" fill="#3B82F6" stroke="#1D4ED8" stroke-width="2.6"/>
        <rect x="30" y="26" width="20" height="28" rx="6" fill="#E2E8F0" stroke="#475569" stroke-width="2.8"/>
        <circle cx="40" cy="40" r="5" fill="#FFD93D" stroke="#D97706" stroke-width="2"/>
        <path d="M40 54 V66 M33 66 H47" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-earth',
    theme: 'space',
    label: 'Mini Earth',
    boopVariant: 4,
    renderSvg: () =>
      wrapSticker(`
        <circle cx="40" cy="40" r="24" fill="#38BDF8" stroke="#0369A1" stroke-width="3"/>
        <path d="M26 26 Q34 22 38 30 Q32 38 24 36 Z M46 28 Q56 26 58 38 Q50 44 44 38 Z M30 48 Q42 46 46 58 Q34 62 28 54 Z" fill="#4ADE80"/>
        <circle cx="34" cy="39" r="2.4" fill="#1E293B"/><circle cx="46" cy="39" r="2.4" fill="#1E293B"/>
        <path d="M36 45 Q40 49 44 45" fill="none" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      `),
  },
  {
    id: 'space-crown',
    theme: 'space',
    label: 'Star Crown',
    boopVariant: 0,
    renderSvg: () =>
      wrapSticker(`
        <path d="M12 58 L16 24 L30 38 L40 16 L50 38 L64 24 L68 58 Z" fill="#FFD93D" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="40" cy="44" r="5" fill="#FF595E"/>
        <circle cx="24" cy="46" r="3.5" fill="#38BDF8"/><circle cx="56" cy="46" r="3.5" fill="#A855F7"/>
      `),
  },
];

export const ALL_MATH_STICKER_IDS: readonly string[] = MATH_STICKERS.map((s) => s.id);

export function getMathSticker(id: string): StickerDef {
  return MATH_STICKERS.find((s) => s.id === id) ?? MATH_STICKERS[0];
}

export function renderBackdropSvg(backdropId: MathPlayBackdropId): string {
  if (backdropId === 'ocean') {
    return `<svg viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mp-bg-ocean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7DD3FC"/>
          <stop offset="55%" stop-color="#38BDF8"/>
          <stop offset="100%" stop-color="#0284C7"/>
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#mp-bg-ocean)"/>
      <circle cx="90" cy="70" r="10" fill="#E0F2FE" opacity="0.45"/>
      <circle cx="112" cy="46" r="6" fill="#E0F2FE" opacity="0.4"/>
      <circle cx="490" cy="84" r="12" fill="#E0F2FE" opacity="0.4"/>
      <circle cx="520" cy="54" r="7" fill="#E0F2FE" opacity="0.35"/>
      <path d="M0 280 Q150 245 300 278 Q450 310 600 270 V340 H0 Z" fill="#FDE68A"/>
      <path d="M0 296 Q180 272 360 296 Q490 312 600 292 V340 H0 Z" fill="#FCD34D"/>
      <path d="M40 286 Q34 244 48 228 M56 286 Q66 250 56 232" fill="none" stroke="#22C55E" stroke-width="8" stroke-linecap="round"/>
      <path d="M540 284 Q530 240 548 224 M560 284 Q572 246 560 230" fill="none" stroke="#10B981" stroke-width="8" stroke-linecap="round"/>
    </svg>`;
  }
  if (backdropId === 'space') {
    return `<svg viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="mp-bg-space" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1E1B4B"/>
          <stop offset="60%" stop-color="#312E81"/>
          <stop offset="100%" stop-color="#4C1D95"/>
        </linearGradient>
      </defs>
      <rect width="600" height="340" fill="url(#mp-bg-space)"/>
      <circle cx="70" cy="56" r="3" fill="#FEF08A"/><circle cx="160" cy="96" r="2.5" fill="#FFFFFF"/>
      <circle cx="240" cy="40" r="3.5" fill="#BAE6FD"/><circle cx="360" cy="74" r="2.5" fill="#FEF08A"/>
      <circle cx="480" cy="46" r="3.5" fill="#FBCFE8"/><circle cx="545" cy="110" r="3" fill="#FFFFFF"/>
      <circle cx="115" cy="180" r="2.2" fill="#FFFFFF"/><circle cx="430" cy="165" r="2.5" fill="#BAE6FD"/>
      <path d="M0 286 Q150 250 300 280 Q460 310 600 274 V340 H0 Z" fill="#6D28D9"/>
      <ellipse cx="140" cy="304" rx="34" ry="11" fill="#5B21B6"/>
      <ellipse cx="430" cy="308" rx="44" ry="13" fill="#5B21B6"/>
    </svg>`;
  }
  // Meadow
  return `<svg viewBox="0 0 600 340" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="mp-bg-meadow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#A8E6FF"/>
        <stop offset="58%" stop-color="#E6F8FF"/>
        <stop offset="100%" stop-color="#DCFCE7"/>
      </linearGradient>
    </defs>
    <rect width="600" height="340" fill="url(#mp-bg-meadow)"/>
    <g fill="#FFFFFF" opacity="0.88">
      <ellipse cx="110" cy="64" rx="42" ry="18"/><circle cx="94" cy="54" r="16"/><circle cx="122" cy="52" r="18"/>
      <ellipse cx="470" cy="74" rx="48" ry="18"/><circle cx="452" cy="62" r="18"/><circle cx="486" cy="64" r="16"/>
    </g>
    <path d="M0 238 Q160 198 330 236 Q480 268 600 226 V340 H0 Z" fill="#86EFAC"/>
    <path d="M0 268 Q180 236 370 268 Q500 290 600 262 V340 H0 Z" fill="#4ADE80"/>
  </svg>`;
}
