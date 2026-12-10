import type {
  CountryId,
  MusicInstrumentId,
  ShapeKind,
  TextureKind,
  VisualToken,
} from './types';

function renderShapePath(shape: ShapeKind): string {
  switch (shape) {
    case 'circle':
      return `<circle cx="50" cy="50" r="34"/>`;
    case 'square':
      return `<rect x="18" y="18" width="64" height="64" rx="12"/>`;
    case 'triangle':
      return `<polygon points="50,14 86,82 14,82" stroke-linejoin="round"/>`;
    case 'star':
      return `<polygon points="50,11 61,36 88,39 68,57 73,84 50,70 27,84 32,57 12,39 39,36" stroke-linejoin="round"/>`;
    case 'heart':
      return `<path d="M50 84 C50 84 14 61 14 36 C14 23 24 15 36 15 C43 15 47 19 50 24 C53 19 57 15 64 15 C76 15 86 23 86 36 C86 61 50 84 50 84 Z" stroke-linejoin="round"/>`;
    case 'diamond':
      return `<polygon points="50,12 84,50 50,88 16,50" stroke-linejoin="round"/>`;
    case 'hexagon':
      return `<polygon points="50,13 82,31 82,69 50,87 18,69 18,31" stroke-linejoin="round"/>`;
    case 'pentagon':
      return `<polygon points="50,12 86,39 72,84 28,84 14,39" stroke-linejoin="round"/>`;
    case 'oval':
      return `<ellipse cx="50" cy="50" rx="38" ry="26"/>`;
    case 'crescent':
      return `<path d="M64 16 A34 34 0 1 0 64 84 A26 26 0 1 1 64 16 Z" stroke-linejoin="round"/>`;
  }
}

export function renderShapeSvg(
  shape: ShapeKind,
  color = '#38BDF8',
  silhouette = false
): string {
  const fill = silhouette ? '#1E293B' : color;
  const stroke = silhouette ? '#0F172A' : 'rgba(15,23,42,0.22)';
  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <g fill="${fill}" stroke="${stroke}" stroke-width="4.5">
      ${renderShapePath(shape)}
    </g>
    ${
      silhouette
        ? ''
        : `<ellipse cx="42" cy="34" rx="10" ry="5" transform="rotate(-22 42 34)" fill="#FFFFFF" opacity="0.38"/>`
    }
  </svg>`;
}

export function renderCountryFlagSvg(countryId: CountryId): string {
  let body = '';
  switch (countryId) {
    case 'id':
      body = `
        <rect x="6" y="14" width="88" height="36" fill="#EF2B2D"/>
        <rect x="6" y="50" width="88" height="36" fill="#FFFFFF"/>
      `;
      break;
    case 'jp':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#FFFFFF"/>
        <circle cx="50" cy="50" r="19" fill="#BC002D"/>
      `;
      break;
    case 'fr':
      body = `
        <rect x="6" y="14" width="29.4" height="72" fill="#0055A4"/>
        <rect x="35.4" y="14" width="29.2" height="72" fill="#FFFFFF"/>
        <rect x="64.6" y="14" width="29.4" height="72" fill="#EF4135"/>
      `;
      break;
    case 'it':
      body = `
        <rect x="6" y="14" width="29.4" height="72" fill="#009246"/>
        <rect x="35.4" y="14" width="29.2" height="72" fill="#FFFFFF"/>
        <rect x="64.6" y="14" width="29.4" height="72" fill="#CE2B37"/>
      `;
      break;
    case 'nl':
      body = `
        <rect x="6" y="14" width="88" height="24" fill="#AE1C28"/>
        <rect x="6" y="38" width="88" height="24" fill="#FFFFFF"/>
        <rect x="6" y="62" width="88" height="24" fill="#21468B"/>
      `;
      break;
    case 'eg':
      body = `
        <rect x="6" y="14" width="88" height="24" fill="#CE1126"/>
        <rect x="6" y="38" width="88" height="24" fill="#FFFFFF"/>
        <rect x="6" y="62" width="88" height="24" fill="#111827"/>
        <path d="M44 43 H56 L53 57 H47 Z" fill="#C09300"/>
        <circle cx="50" cy="43" r="3.5" fill="#C09300"/>
      `;
      break;
    case 'us':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#FFFFFF"/>
        <rect x="6" y="14" width="88" height="10" fill="#B22234"/>
        <rect x="6" y="34" width="88" height="10" fill="#B22234"/>
        <rect x="6" y="54" width="88" height="10" fill="#B22234"/>
        <rect x="6" y="74" width="88" height="12" fill="#B22234"/>
        <rect x="6" y="14" width="40" height="40" fill="#3C3B6E"/>
        <g fill="#FFFFFF">
          <circle cx="15" cy="23" r="2.2"/><circle cx="26" cy="23" r="2.2"/><circle cx="37" cy="23" r="2.2"/>
          <circle cx="20" cy="34" r="2.2"/><circle cx="32" cy="34" r="2.2"/>
          <circle cx="15" cy="45" r="2.2"/><circle cx="26" cy="45" r="2.2"/><circle cx="37" cy="45" r="2.2"/>
        </g>
      `;
      break;
    case 'gb':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#012169"/>
        <path d="M6 14 L94 86 M94 14 L6 86" stroke="#FFFFFF" stroke-width="13"/>
        <path d="M6 14 L94 86 M94 14 L6 86" stroke="#C8102E" stroke-width="6"/>
        <path d="M50 14 V86 M6 50 H94" stroke="#FFFFFF" stroke-width="18"/>
        <path d="M50 14 V86 M6 50 H94" stroke="#C8102E" stroke-width="10"/>
      `;
      break;
    case 'cn':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#DE2910"/>
        <polygon points="24,22 26.5,29.5 34.5,29.5 28,34 30.5,41.5 24,37 17.5,41.5 20,34 13.5,29.5 21.5,29.5" fill="#FFDE00"/>
        <circle cx="39" cy="21" r="2.5" fill="#FFDE00"/>
        <circle cx="44" cy="28" r="2.5" fill="#FFDE00"/>
        <circle cx="44" cy="37" r="2.5" fill="#FFDE00"/>
        <circle cx="39" cy="44" r="2.5" fill="#FFDE00"/>
      `;
      break;
    case 'au':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#00008B"/>
        <rect x="6" y="14" width="42" height="34" fill="#012169"/>
        <path d="M6 14 L48 48 M48 14 L6 48" stroke="#FFFFFF" stroke-width="5"/>
        <path d="M27 14 V48 M6 31 H48" stroke="#FFFFFF" stroke-width="8"/>
        <path d="M27 14 V48 M6 31 H48" stroke="#C8102E" stroke-width="4.5"/>
        <g fill="#FFFFFF">
          <circle cx="27" cy="68" r="6"/>
          <circle cx="72" cy="28" r="4"/>
          <circle cx="82" cy="44" r="3.5"/>
          <circle cx="66" cy="50" r="3.5"/>
          <circle cx="74" cy="68" r="4.5"/>
        </g>
      `;
      break;
    case 'br':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#009C3B"/>
        <polygon points="50,21 86,50 50,79 14,50" fill="#FFDF00"/>
        <circle cx="50" cy="50" r="15" fill="#002776"/>
        <path d="M36 47 Q50 54 64 49" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>
      `;
      break;
    case 'in':
      body = `
        <rect x="6" y="14" width="88" height="24" fill="#FF9933"/>
        <rect x="6" y="38" width="88" height="24" fill="#FFFFFF"/>
        <rect x="6" y="62" width="88" height="24" fill="#138808"/>
        <circle cx="50" cy="50" r="8.5" fill="none" stroke="#000080" stroke-width="2.5"/>
        <circle cx="50" cy="50" r="2" fill="#000080"/>
      `;
      break;
    case 'mx':
      body = `
        <rect x="6" y="14" width="29.4" height="72" fill="#006847"/>
        <rect x="35.4" y="14" width="29.2" height="72" fill="#FFFFFF"/>
        <rect x="64.6" y="14" width="29.4" height="72" fill="#CE1126"/>
        <circle cx="50" cy="50" r="7.5" fill="#8B5A2B"/>
        <path d="M44 55 Q50 61 56 55" fill="none" stroke="#15803D" stroke-width="2.5"/>
      `;
      break;
    case 'kr':
      body = `
        <rect x="6" y="14" width="88" height="72" fill="#FFFFFF"/>
        <circle cx="50" cy="50" r="17" fill="#CD2E3A"/>
        <path d="M33 50 A17 17 0 0 0 67 50 A8.5 8.5 0 0 1 50 50 A8.5 8.5 0 0 0 33 50 Z" fill="#0047A0"/>
        <g stroke="#111827" stroke-width="2.8" stroke-linecap="round">
          <line x1="16" y1="26" x2="25" y2="21"/>
          <line x1="19" y1="30" x2="28" y2="25"/>
          <line x1="75" y1="21" x2="84" y2="26"/>
          <line x1="72" y1="25" x2="81" y2="30"/>
          <line x1="16" y1="74" x2="25" y2="79"/>
          <line x1="75" y1="79" x2="84" y2="74"/>
        </g>
      `;
      break;
    case 'ca':
      body = `
        <rect x="6" y="14" width="24" height="72" fill="#FF0000"/>
        <rect x="30" y="14" width="40" height="72" fill="#FFFFFF"/>
        <rect x="70" y="14" width="24" height="72" fill="#FF0000"/>
        <path d="M50 28 L54 41 L63 39 L58 48 L64 53 L54 55 L52 68 H48 L46 55 L36 53 L42 48 L37 39 L46 41 Z" fill="#FF0000"/>
      `;
      break;
  }

  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <defs>
      <clipPath id="flagClip-${countryId}">
        <rect x="6" y="14" width="88" height="72" rx="12"/>
      </clipPath>
    </defs>
    <g clip-path="url(#flagClip-${countryId})">${body}</g>
    <rect x="6" y="14" width="88" height="72" rx="12" fill="none" stroke="#CBD5E1" stroke-width="3.5"/>
  </svg>`;
}

export function renderLandmarkSvg(countryId: CountryId): string {
  switch (countryId) {
    case 'id': // Borobudur Temple
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FEF3C7"/>
        <circle cx="76" cy="24" r="10" fill="#FBBF24"/>
        <rect x="12" y="76" width="76" height="12" rx="4" fill="#64748B"/>
        <rect x="20" y="64" width="60" height="12" rx="3" fill="#78716C"/>
        <rect x="29" y="53" width="42" height="11" rx="3" fill="#94A3B8"/>
        <path d="M40 53 Q40 34 50 30 Q60 34 60 53 Z" fill="#57534E"/>
        <rect x="48" y="19" width="4" height="13" rx="2" fill="#44403C"/>
        <path d="M25 64 Q25 56 30 55 Q35 56 35 64 Z" fill="#57534E"/>
        <path d="M65 64 Q65 56 70 55 Q75 56 75 64 Z" fill="#57534E"/>
      </svg>`;
    case 'jp': // Mt Fuji & Red Torii Gate
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFE4E6"/>
        <circle cx="74" cy="24" r="10" fill="#FB7185"/>
        <polygon points="10,82 48,26 86,82" fill="#64748B"/>
        <polygon points="36,44 48,26 60,44 53,41 48,46 43,41" fill="#FFFFFF"/>
        <rect x="30" y="58" width="40" height="5" rx="2" fill="#EF4444"/>
        <rect x="34" y="66" width="32" height="4" rx="1.5" fill="#DC2626"/>
        <rect x="38" y="62" width="5" height="22" fill="#DC2626"/>
        <rect x="57" y="62" width="5" height="22" fill="#DC2626"/>
      </svg>`;
    case 'fr': // Eiffel Tower
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#DBEAFE"/>
        <path d="M48 14 H52 L56 48 L74 84 H62 L54 68 H46 L38 84 H26 L44 48 Z" fill="#92400E" stroke="#78350F" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="38" y="48" width="24" height="5" rx="2" fill="#B45309"/>
        <rect x="32" y="65" width="36" height="5" rx="2" fill="#B45309"/>
        <path d="M42 84 A8 8 0 0 1 58 84" fill="#DBEAFE"/>
      </svg>`;
    case 'eg': // Great Pyramids
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FEF08A"/>
        <circle cx="26" cy="26" r="11" fill="#F97316"/>
        <rect x="6" y="74" width="88" height="20" rx="10" fill="#F59E0B"/>
        <polygon points="14,78 44,32 74,78" fill="#EAB308" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="44,32 74,78 52,78" fill="#CA8A04"/>
        <polygon points="52,78 72,46 90,78" fill="#FACC15" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>`;
    case 'it': // Leaning Tower of Pisa
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#E0F2FE"/>
        <rect x="6" y="78" width="88" height="16" rx="8" fill="#4ADE80"/>
        <g transform="rotate(11 50 78)">
          <rect x="37" y="22" width="26" height="58" rx="4" fill="#FEF3C7" stroke="#B45309" stroke-width="2.5"/>
          <line x1="35" y1="34" x2="65" y2="34" stroke="#D97706" stroke-width="3"/>
          <line x1="35" y1="46" x2="65" y2="46" stroke="#D97706" stroke-width="3"/>
          <line x1="35" y1="58" x2="65" y2="58" stroke="#D97706" stroke-width="3"/>
          <line x1="35" y1="70" x2="65" y2="70" stroke="#D97706" stroke-width="3"/>
          <rect x="42" y="14" width="16" height="9" rx="2" fill="#FDE68A" stroke="#B45309" stroke-width="2"/>
        </g>
      </svg>`;
    case 'us': // Statue of Liberty
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#E0F2FE"/>
        <rect x="36" y="68" width="28" height="20" rx="3" fill="#94A3B8"/>
        <path d="M40 68 L44 36 H56 L60 68 Z" fill="#2DD4BF" stroke="#0F766E" stroke-width="2.5"/>
        <circle cx="50" cy="30" r="8" fill="#2DD4BF" stroke="#0F766E" stroke-width="2"/>
        <path d="M40 26 L44 21 M46 22 L47 16 M53 22 L54 16 M60 26 L56 21" stroke="#0F766E" stroke-width="2.5" stroke-linecap="round"/>
        <line x1="58" y1="42" x2="72" y2="24" stroke="#0F766E" stroke-width="4" stroke-linecap="round"/>
        <circle cx="74" cy="20" r="5" fill="#FBBF24"/>
      </svg>`;
    case 'gb': // Big Ben
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#E0E7FF"/>
        <rect x="36" y="34" width="28" height="54" fill="#D97706" stroke="#92400E" stroke-width="2.5"/>
        <polygon points="34,34 50,12 66,34" fill="#334155"/>
        <circle cx="50" cy="50" r="10" fill="#FFFFFF" stroke="#92400E" stroke-width="2.5"/>
        <path d="M50 50 V44 M50 50 L55 52" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'cn': // Great Wall
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#DCFCE7"/>
        <path d="M8 78 Q34 48 56 64 Q76 78 92 52 V92 H8 Z" fill="#4ADE80"/>
        <path d="M12 68 Q38 46 58 58 Q76 68 88 46" fill="none" stroke="#94A3B8" stroke-width="11" stroke-linecap="round"/>
        <rect x="28" y="38" width="18" height="20" rx="2" fill="#64748B" stroke="#334155" stroke-width="2"/>
        <rect x="68" y="34" width="16" height="18" rx="2" fill="#64748B" stroke="#334155" stroke-width="2"/>
      </svg>`;
    case 'au': // Sydney Opera House
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#BAE6FD"/>
        <rect x="6" y="72" width="88" height="22" rx="10" fill="#0284C7"/>
        <path d="M16 72 Q22 36 44 42 Q38 60 44 72 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="2.2"/>
        <path d="M36 72 Q46 28 68 38 Q60 58 66 72 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="2.2"/>
        <path d="M60 72 Q68 46 84 52 Q78 64 82 72 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="2.2"/>
      </svg>`;
    case 'br': // Christ Monument & Tropical Peak
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#BBF7D0"/>
        <path d="M14 88 Q50 38 86 88 Z" fill="#16A34A"/>
        <rect x="46" y="24" width="8" height="32" rx="3" fill="#F8FAFC" stroke="#64748B" stroke-width="2"/>
        <rect x="28" y="30" width="44" height="7" rx="3" fill="#F8FAFC" stroke="#64748B" stroke-width="2"/>
        <circle cx="50" cy="21" r="4.5" fill="#F8FAFC" stroke="#64748B" stroke-width="2"/>
      </svg>`;
    case 'in': // Taj Mahal
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFEDD5"/>
        <rect x="24" y="54" width="52" height="30" rx="3" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
        <path d="M34 54 Q34 26 50 20 Q66 26 66 54 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2.5"/>
        <path d="M43 84 V66 Q50 58 57 66 V84 Z" fill="#94A3B8"/>
        <rect x="16" y="42" width="6" height="42" rx="2" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
        <rect x="78" y="42" width="6" height="42" rx="2" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>
      </svg>`;
    case 'mx': // Chichen Itza Pyramid
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FEF9C3"/>
        <rect x="14" y="72" width="72" height="12" rx="2" fill="#D97706"/>
        <rect x="22" y="60" width="56" height="12" rx="2" fill="#F59E0B"/>
        <rect x="30" y="48" width="40" height="12" rx="2" fill="#FBBF24"/>
        <rect x="38" y="34" width="24" height="14" rx="2" fill="#B45309"/>
        <polygon points="44,84 47,48 53,48 56,84" fill="#92400E"/>
      </svg>`;
    case 'nl': // Dutch Windmill
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#DBEAFE"/>
        <rect x="6" y="76" width="88" height="18" rx="8" fill="#4ADE80"/>
        <polygon points="34,80 42,36 58,36 66,80" fill="#DC2626" stroke="#991B1B" stroke-width="2.5"/>
        <path d="M22 20 L78 66 M78 20 L22 66" stroke="#78350F" stroke-width="6" stroke-linecap="round"/>
        <circle cx="50" cy="43" r="6" fill="#FBBF24" stroke="#92400E" stroke-width="2"/>
      </svg>`;
    case 'kr': // Namsan Seoul Tower
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#FCE7F3"/>
        <path d="M12 88 Q50 58 88 88 Z" fill="#22C55E"/>
        <rect x="46" y="36" width="8" height="44" fill="#E2E8F0" stroke="#64748B" stroke-width="2"/>
        <rect x="34" y="28" width="32" height="13" rx="5" fill="#F8FAFC" stroke="#0284C7" stroke-width="2.5"/>
        <line x1="50" y1="12" x2="50" y2="28" stroke="#EF4444" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`;
    case 'ca': // CN Tower
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="6" y="6" width="88" height="88" rx="18" fill="#E0F2FE"/>
        <polygon points="43,86 47,36 53,36 57,86" fill="#E2E8F0" stroke="#64748B" stroke-width="2"/>
        <ellipse cx="50" cy="36" rx="16" ry="7" fill="#FFFFFF" stroke="#EF4444" stroke-width="2.8"/>
        <line x1="50" y1="11" x2="50" y2="29" stroke="#64748B" stroke-width="3.5" stroke-linecap="round"/>
      </svg>`;
  }
}

export function renderInstrumentSvg(instrument: MusicInstrumentId): string {
  switch (instrument) {
    case 'piano':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="10" y="22" width="80" height="58" rx="12" fill="#1E293B"/>
        <rect x="16" y="34" width="13" height="40" rx="3" fill="#FFFFFF"/>
        <rect x="31" y="34" width="13" height="40" rx="3" fill="#FFFFFF"/>
        <rect x="46" y="34" width="13" height="40" rx="3" fill="#FFFFFF"/>
        <rect x="61" y="34" width="13" height="40" rx="3" fill="#FFFFFF"/>
        <rect x="76" y="34" width="10" height="40" rx="3" fill="#FFFFFF"/>
        <rect x="25" y="34" width="9" height="23" rx="2" fill="#0F172A"/>
        <rect x="40" y="34" width="9" height="23" rx="2" fill="#0F172A"/>
        <rect x="68" y="34" width="9" height="23" rx="2" fill="#0F172A"/>
      </svg>`;
    case 'xylophone':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="10" y="38" width="80" height="8" rx="4" fill="#92400E"/>
        <rect x="10" y="60" width="80" height="8" rx="4" fill="#92400E"/>
        <rect x="14" y="20" width="13" height="62" rx="6" fill="#EF4444"/>
        <rect x="30" y="24" width="13" height="54" rx="6" fill="#F97316"/>
        <rect x="46" y="28" width="13" height="46" rx="6" fill="#FACC15"/>
        <rect x="62" y="32" width="13" height="38" rx="6" fill="#22C55E"/>
        <rect x="78" y="36" width="12" height="30" rx="6" fill="#3B82F6"/>
      </svg>`;
    case 'drum':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="18" y="38" width="64" height="40" rx="8" fill="#EF4444" stroke="#991B1B" stroke-width="3"/>
        <path d="M18 52 L34 74 L50 52 L66 74 L82 52" fill="none" stroke="#FACC15" stroke-width="4" stroke-linejoin="round"/>
        <ellipse cx="50" cy="38" rx="32" ry="12" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
        <line x1="22" y1="16" x2="46" y2="34" stroke="#78350F" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="46" cy="34" r="4.5" fill="#F59E0B"/>
        <line x1="78" y1="16" x2="54" y2="34" stroke="#78350F" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="54" cy="34" r="4.5" fill="#F59E0B"/>
      </svg>`;
    case 'guitar':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <g transform="rotate(-35 50 50)">
          <rect x="45" y="10" width="10" height="40" rx="3" fill="#78350F"/>
          <circle cx="50" cy="60" r="17" fill="#F59E0B" stroke="#B45309" stroke-width="3"/>
          <circle cx="50" cy="76" r="20" fill="#F59E0B" stroke="#B45309" stroke-width="3"/>
          <circle cx="50" cy="64" r="7.5" fill="#451A03"/>
          <line x1="48" y1="16" x2="48" y2="82" stroke="#FEF3C7" stroke-width="1.6"/>
          <line x1="52" y1="16" x2="52" y2="82" stroke="#FEF3C7" stroke-width="1.6"/>
        </g>
      </svg>`;
    case 'trumpet':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <rect x="16" y="45" width="46" height="10" rx="5" fill="#FACC15" stroke="#B45309" stroke-width="2.5"/>
        <polygon points="58,45 86,26 86,74 58,55" fill="#FACC15" stroke="#B45309" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="32" y="34" width="6" height="14" rx="2" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
        <rect x="42" y="34" width="6" height="14" rx="2" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>
        <rect x="12" y="42" width="7" height="16" rx="3" fill="#D97706"/>
      </svg>`;
    case 'bell':
      return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
        <circle cx="50" cy="20" r="6" fill="#D97706"/>
        <path d="M50 22 C32 22 26 42 22 66 L16 74 H84 L78 66 C74 42 68 22 50 22 Z" fill="#FACC15" stroke="#B45309" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="50" cy="79" r="8" fill="#D97706"/>
        <path d="M36 40 Q38 30 46 29" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.65"/>
      </svg>`;
  }
}

export function renderTextureSvg(texture: TextureKind, color = '#EC4899', accent = '#FEF3C7'): string {
  let pattern = '';
  if (texture === 'polka') {
    pattern = `
      <circle cx="28" cy="28" r="10" fill="${color}"/>
      <circle cx="72" cy="28" r="10" fill="${color}"/>
      <circle cx="50" cy="50" r="10" fill="${color}"/>
      <circle cx="28" cy="72" r="10" fill="${color}"/>
      <circle cx="72" cy="72" r="10" fill="${color}"/>
    `;
  } else if (texture === 'stripes') {
    pattern = `
      <rect x="10" y="18" width="80" height="12" rx="4" fill="${color}"/>
      <rect x="10" y="44" width="80" height="12" rx="4" fill="${color}"/>
      <rect x="10" y="70" width="80" height="12" rx="4" fill="${color}"/>
    `;
  } else if (texture === 'checker') {
    pattern = `
      <rect x="14" y="14" width="24" height="24" rx="4" fill="${color}"/>
      <rect x="62" y="14" width="24" height="24" rx="4" fill="${color}"/>
      <rect x="38" y="38" width="24" height="24" rx="4" fill="${color}"/>
      <rect x="14" y="62" width="24" height="24" rx="4" fill="${color}"/>
      <rect x="62" y="62" width="24" height="24" rx="4" fill="${color}"/>
    `;
  } else if (texture === 'zigzag') {
    pattern = `
      <polyline points="12,32 28,18 44,32 60,18 76,32 88,20" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="12,60 28,46 44,60 60,46 76,60 88,48" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <polyline points="12,84 28,70 44,84 60,70 76,84 88,72" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    `;
  } else if (texture === 'waves') {
    pattern = `
      <path d="M12 30 Q26 16 40 30 T68 30 T88 30" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
      <path d="M12 56 Q26 42 40 56 T68 56 T88 56" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
      <path d="M12 80 Q26 66 40 80 T68 80 T88 80" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/>
    `;
  } else {
    pattern = `
      <text x="30" y="42" text-anchor="middle" font-size="24" fill="${color}">★</text>
      <text x="70" y="42" text-anchor="middle" font-size="24" fill="${color}">★</text>
      <text x="50" y="66" text-anchor="middle" font-size="24" fill="${color}">★</text>
      <text x="28" y="84" text-anchor="middle" font-size="20" fill="${color}">★</text>
      <text x="72" y="84" text-anchor="middle" font-size="20" fill="${color}">★</text>
    `;
  }

  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <rect x="8" y="8" width="84" height="84" rx="18" fill="${accent}" stroke="rgba(15,23,42,0.14)" stroke-width="3.5"/>
    ${pattern}
  </svg>`;
}

/** Spot-the-Twin mini artworks with clear deterministic mutations (mutation 0 = canonical twin) */
export function renderTwinArtSvg(variant = 0, mutation = 0): string {
  const v = Math.abs(variant) % 4;
  if (v === 0) {
    // Cozy House
    const roofColor = mutation === 1 ? '#3B82F6' : '#EF4444';
    const hasChimney = mutation !== 2;
    const doorColor = mutation === 3 ? '#22C55E' : '#F59E0B';
    return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#E0F2FE"/>
      ${hasChimney ? `<rect x="64" y="20" width="11" height="22" rx="2" fill="#92400E"/>` : ''}
      <rect x="24" y="48" width="52" height="36" rx="4" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/>
      <polygon points="16,50 50,20 84,50" fill="${roofColor}" stroke="#1E293B" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="43" y="62" width="14" height="22" rx="3" fill="${doorColor}"/>
      <circle cx="33" cy="62" r="5" fill="#38BDF8"/>
      <circle cx="67" cy="62" r="5" fill="#38BDF8"/>
    </svg>`;
  }
  if (v === 1) {
    // Cute Rocket
    const finColor = mutation === 1 ? '#22C55E' : '#EF4444';
    const windowColor = mutation === 2 ? '#FACC15' : '#38BDF8';
    const hasStar = mutation !== 3;
    return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#312E81"/>
      ${hasStar ? `<circle cx="24" cy="24" r="5" fill="#FACC15"/>` : ''}
      <polygon points="36,56 22,74 38,72" fill="${finColor}"/>
      <polygon points="64,56 78,74 62,72" fill="${finColor}"/>
      <path d="M50 16 C64 28 66 52 62 72 H38 C34 52 36 28 50 16 Z" fill="#FFFFFF"/>
      <circle cx="50" cy="44" r="10" fill="${windowColor}" stroke="#1E293B" stroke-width="2.5"/>
      <polygon points="43,72 57,72 50,88" fill="#F97316"/>
    </svg>`;
  }
  if (v === 2) {
    // Sailboat
    const sailLeft = mutation === 1 ? '#A855F7' : '#FF595E';
    const sailRight = mutation === 2 ? '#22C55E' : '#FACC15';
    const hullColor = mutation === 3 ? '#0EA5E9' : '#B45309';
    return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <rect x="6" y="6" width="88" height="88" rx="18" fill="#BAE6FD"/>
      <line x1="50" y1="18" x2="50" y2="66" stroke="#78350F" stroke-width="4"/>
      <polygon points="48,22 24,60 48,60" fill="${sailLeft}"/>
      <polygon points="52,26 76,60 52,60" fill="${sailRight}"/>
      <path d="M20 64 H80 L70 80 H30 Z" fill="${hullColor}"/>
      <path d="M12 82 Q30 76 50 82 T88 82" fill="none" stroke="#0284C7" stroke-width="5" stroke-linecap="round"/>
    </svg>`;
  }
  // Smiling Cupcake
  const icing = mutation === 1 ? '#38BDF8' : '#F472B6';
  const cherry = mutation === 2 ? '#22C55E' : '#EF4444';
  const hasSprinkles = mutation !== 3;
  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFF1F2"/>
    <path d="M26 56 H74 L66 84 H34 Z" fill="#F59E0B" stroke="#B45309" stroke-width="2.5"/>
    <path d="M22 56 Q22 34 50 32 Q78 34 78 56 Z" fill="${icing}" stroke="#BE185D" stroke-width="2.5"/>
    <circle cx="50" cy="24" r="8" fill="${cherry}"/>
    ${
      hasSprinkles
        ? `<circle cx="38" cy="46" r="3" fill="#FACC15"/><circle cx="50" cy="42" r="3" fill="#FFFFFF"/><circle cx="62" cy="46" r="3" fill="#38BDF8"/>`
        : ''
    }
  </svg>`;
}

/** Layered Front vs Back scene SVG (World 6 Art Stage 5) */
export function renderLayerSceneSvg(variant = 0): string {
  const scenes: Array<{ bg: string; back: string; front: string }> = [
    {
      bg: '#E0F2FE',
      // Sun behind Fluffy Cloud -> Cloud is in FRONT
      back: `<circle cx="38" cy="42" r="24" fill="#FACC15" stroke="#D97706" stroke-width="3"/>`,
      front: `<g fill="#FFFFFF" stroke="#64748B" stroke-width="3"><circle cx="48" cy="58" r="16"/><circle cx="68" cy="58" r="14"/><circle cx="58" cy="48" r="16"/><rect x="44" y="54" width="28" height="18" rx="8" stroke="none"/></g>`,
    },
    {
      bg: '#FEF3C7',
      // Blue Square behind Red Star -> Star is in FRONT
      back: `<rect x="20" y="24" width="44" height="44" rx="10" fill="#38BDF8" stroke="#0369A1" stroke-width="3"/>`,
      front: `<polygon points="62,28 69,47 89,49 74,62 78,82 62,72 46,82 50,62 35,49 55,47" fill="#EF4444" stroke="#991B1B" stroke-width="3" stroke-linejoin="round"/>`,
    },
    {
      bg: '#DCFCE7',
      // Green Tree behind Cute Red Heart -> Heart is in FRONT
      back: `<rect x="34" y="58" width="12" height="26" rx="3" fill="#92400E"/><circle cx="40" cy="42" r="24" fill="#22C55E" stroke="#15803D" stroke-width="3"/>`,
      front: `<path d="M62 84 C62 84 38 69 38 52 C38 43 45 38 53 38 C58 38 60 41 62 44 C64 41 66 38 71 38 C79 38 86 43 86 52 C86 69 62 84 62 84 Z" fill="#EC4899" stroke="#9D174D" stroke-width="3"/>`,
    },
    {
      bg: '#EDE9FE',
      // Purple Moon behind Yellow Circle -> Circle is in FRONT
      back: `<path d="M52 18 A28 28 0 1 0 52 74 A21 21 0 1 1 52 18 Z" fill="#8B5CF6" stroke="#5B21B6" stroke-width="3"/>`,
      front: `<circle cx="62" cy="58" r="22" fill="#FACC15" stroke="#B45309" stroke-width="3"/>`,
    },
  ];
  const s = scenes[Math.abs(variant) % scenes.length];
  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <rect x="6" y="6" width="88" height="88" rx="18" fill="${s.bg}"/>
    ${s.back}
    ${s.front}
  </svg>`;
}

export function renderCountDotsSvg(count: number, color = '#FF6B6B', glyph = '●'): string {
  const n = Math.max(1, Math.min(10, count));
  const coords: Record<number, Array<[number, number]>> = {
    1: [[50, 50]],
    2: [[32, 50], [68, 50]],
    3: [[50, 28], [28, 68], [72, 68]],
    4: [[32, 32], [68, 32], [32, 68], [68, 68]],
    5: [[26, 28], [74, 28], [50, 50], [26, 72], [74, 72]],
    6: [[26, 30], [50, 30], [74, 30], [26, 70], [50, 70], [74, 70]],
    7: [[24, 26], [50, 26], [76, 26], [50, 50], [24, 74], [50, 74], [76, 74]],
    8: [[22, 30], [41, 30], [59, 30], [78, 30], [22, 70], [41, 70], [59, 70], [78, 70]],
    9: [[24, 24], [50, 24], [76, 24], [24, 50], [50, 50], [76, 50], [24, 76], [50, 76], [76, 76]],
    10: [[18, 32], [34, 32], [50, 32], [66, 32], [82, 32], [18, 68], [34, 68], [50, 68], [66, 68], [82, 68]],
  };
  const pts = coords[n] ?? coords[1];
  const fontSize = n <= 4 ? 26 : n <= 6 ? 22 : 18;
  return `<svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
    <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFFDF7" stroke="${color}" stroke-width="3.5"/>
    ${pts
      .map(([x, y]) =>
        glyph === '●'
          ? `<circle cx="${x}" cy="${y}" r="${n <= 4 ? 11 : n <= 6 ? 9 : 7.5}" fill="${color}" stroke="rgba(15,23,42,0.16)" stroke-width="2"/>`
          : `<text x="${x}" y="${y + fontSize * 0.36}" text-anchor="middle" font-size="${fontSize}">${glyph}</text>`
      )
      .join('')}
  </svg>`;
}

/** Master token renderer converting any VisualToken into crisp inline SVG */
export function renderTokenSvg(token: VisualToken): string {
  const scaleWrap =
    token.scale && token.scale !== 1
      ? `style="transform: scale(${token.scale}); transform-origin: center;"`
      : '';

  if (token.kind === 'shape') {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderShapeSvg(
      token.shape ?? 'circle',
      token.color ?? '#38BDF8',
      Boolean(token.silhouette)
    )}</div>`;
  }

  if (token.kind === 'flag' && token.countryId) {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderCountryFlagSvg(token.countryId)}</div>`;
  }

  if (token.kind === 'landmark' && token.countryId) {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderLandmarkSvg(token.countryId)}</div>`;
  }

  if (token.kind === 'instrument' && token.instrument) {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderInstrumentSvg(token.instrument)}</div>`;
  }

  if (token.kind === 'texture' && token.texture) {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderTextureSvg(
      token.texture,
      token.color ?? '#EC4899',
      token.accent ?? '#FEF3C7'
    )}</div>`;
  }

  if (token.kind === 'twin-art') {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderTwinArtSvg(
      token.variant ?? 0,
      token.mutation ?? 0
    )}</div>`;
  }

  if (token.kind === 'layer-scene') {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderLayerSceneSvg(token.variant ?? 0)}</div>`;
  }

  if (token.kind === 'tile-pattern') {
    const c1 = token.color ?? '#EC4899';
    const c2 = token.accent ?? '#38BDF8';
    const v = Math.abs(token.variant ?? 0) % 4;
    const inner =
      v === 0
        ? `<polygon points="10,10 90,10 10,90" fill="${c1}"/><polygon points="90,10 90,90 10,90" fill="${c2}"/>`
        : v === 1
          ? `<rect x="10" y="10" width="80" height="80" fill="${c2}"/><circle cx="50" cy="50" r="28" fill="${c1}"/>`
          : v === 2
            ? `<rect x="10" y="10" width="40" height="40" fill="${c1}"/><rect x="50" y="50" width="40" height="40" fill="${c1}"/><rect x="50" y="10" width="40" height="40" fill="${c2}"/><rect x="10" y="50" width="40" height="40" fill="${c2}"/>`
            : `<rect x="10" y="10" width="80" height="80" fill="${c1}"/><polygon points="50,16 84,50 50,84 16,50" fill="${c2}"/>`;
    return `<div class="ll-token-visual" ${scaleWrap}><svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true"><defs><clipPath id="tp-${token.id}"><rect x="10" y="10" width="80" height="80" rx="14"/></clipPath></defs><g clip-path="url(#tp-${token.id})">${inner}</g><rect x="10" y="10" width="80" height="80" rx="14" fill="none" stroke="rgba(15,23,42,0.18)" stroke-width="3.5"/></svg></div>`;
  }

  if (token.kind === 'count-dots') {
    return `<div class="ll-token-visual" ${scaleWrap}>${renderCountDotsSvg(
      token.count ?? 1,
      token.color ?? '#FF6B6B',
      token.glyph ?? '●'
    )}</div>`;
  }

  if (token.kind === 'color-swatch') {
    const fill = token.color ?? '#EF4444';
    return `<div class="ll-token-visual" ${scaleWrap}><svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <circle cx="50" cy="52" r="34" fill="${fill}" stroke="rgba(15,23,42,0.18)" stroke-width="4"/>
      <ellipse cx="38" cy="36" rx="11" ry="6" transform="rotate(-24 38 36)" fill="#FFFFFF" opacity="0.45"/>
      ${
        token.glyph
          ? `<text x="50" y="62" text-anchor="middle" font-size="28">${token.glyph}</text>`
          : ''
      }
    </svg></div>`;
  }

  if (token.kind === 'number' || token.kind === 'letter') {
    const bg = token.color ?? (token.kind === 'number' ? '#FF6B6B' : '#FF9F43');
    const txt = token.glyph ?? '?';
    const fontSize = txt.length > 2 ? 32 : txt.length === 2 ? 40 : 48;
    return `<div class="ll-token-visual" ${scaleWrap}><svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <rect x="10" y="10" width="80" height="80" rx="20" fill="${bg}" stroke="rgba(15,23,42,0.18)" stroke-width="4"/>
      <rect x="16" y="16" width="68" height="22" rx="10" fill="#FFFFFF" opacity="0.22"/>
      <text x="50" y="66" text-anchor="middle" font-size="${fontSize}" font-weight="900" fill="#FFFFFF" font-family="ui-rounded, 'SF Pro Rounded', sans-serif">${txt}</text>
    </svg></div>`;
  }

  // Default: emoji-badge (friendly illustrated pastel tile)
  const bg = token.color ?? '#FFF8E7';
  const glyph = token.glyph ?? '⭐';
  return `<div class="ll-token-visual ${token.silhouette ? 'is-silhouette' : ''}" ${scaleWrap}>
    <svg viewBox="0 0 100 100" class="ll-svg" aria-hidden="true">
      <rect x="8" y="8" width="84" height="84" rx="22" fill="${token.silhouette ? '#E2E8F0' : bg}" stroke="rgba(15,23,42,0.12)" stroke-width="3.5"/>
      <text x="50" y="67" text-anchor="middle" font-size="48" ${token.silhouette ? 'filter="brightness(0)"' : ''}>${glyph}</text>
    </svg>
  </div>`;
}
