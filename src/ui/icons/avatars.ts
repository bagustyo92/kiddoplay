import type { ProfileId } from '../../core/types';

/** Heads share one 120 unit grid so the round avatar and the shelf toy are the same character. */
const HEADS: Record<ProfileId, string> = {
  dino: `
    <g stroke="#1B6535" stroke-width="4.5" stroke-linejoin="round">
      <path d="M33 34 L27 15 L48 23 Z M87 34 L93 15 L72 23 Z" fill="#FF8A3D"/>
      <path d="M46 25 L60 4 L74 25 Z" fill="#FFC833"/>
      <path d="M60 21 C80 21 91 34 91 52 C101 59 106 70 102 82 C97 97 79 104 60 104 C41 104 23 97 18 82 C14 70 19 59 29 52 C29 34 40 21 60 21 Z" fill="#49BC68"/>
    </g>
    <path d="M60 64 C82 64 97 70 97.6 79 C97 92 79 100 60 100 C41 100 23 92 22.4 79 C23 70 38 64 60 64 Z" fill="#C4F0A8"/>
    <g fill="#2E9A4E"><circle cx="60" cy="33" r="4.6"/><circle cx="71" cy="37" r="3"/><circle cx="49" cy="37" r="3"/></g>
    <g fill="#FF9A8B"><circle cx="29.6" cy="68" r="5.6"/><circle cx="90.4" cy="68" r="5.6"/></g>
    <path d="M37 78.6 Q60 85.4 83 78.6 C82 90 72 96.6 60 96.6 C48 96.6 38 90 37 78.6 Z" fill="#8E2430" stroke="#1B6535" stroke-width="4" stroke-linejoin="round"/>
    <path d="M47 91 C50 86.6 70 86.6 73 91 C69.6 93.8 65 94.8 60 94.8 C55 94.8 50.4 93.8 47 91 Z" fill="#FF7A7A"/>
    <path d="M66.6 83 L70.8 89.6 L75.4 81.4 Z" fill="#FFFFFF"/>
    <g fill="#1B6535"><ellipse cx="52" cy="71" rx="2.8" ry="2.2"/><ellipse cx="68" cy="71" rx="2.8" ry="2.2"/></g>
    <g fill="#1C2A22"><circle cx="43" cy="53" r="7"/><circle cx="77" cy="53" r="7"/></g>
    <g fill="#FFFFFF"><circle cx="45.6" cy="50.4" r="2.6"/><circle cx="79.6" cy="50.4" r="2.6"/></g>`,

  bunny: `
    <g stroke="#9A3560" stroke-width="4.5" stroke-linejoin="round">
      <path d="M37 54 C27 38 26 10 38 5 C50 1 57 26 55 50 Z" fill="#FFF9F0"/>
      <path d="M66 50 C64 28 69 11 82 9 C97 7 110 27 110 45 C110 54 100 56 95 49 C91 42 88 36 84 35 C83 41 83 47 84 54 Z" fill="#FFF9F0"/>
    </g>
    <path d="M40 44 C35 32 35 18 39.6 15 C45 13.6 48 28 47.6 44 Z" fill="#FF9CC0"/>
    <path d="M86 27 C93 30 99 38 102.6 46" fill="none" stroke="#FF9CC0" stroke-width="6" stroke-linecap="round"/>
    <path d="M60 41 C80 41 93 52 96 67 C101 71 100 79 95 82 C90 97 76 105 60 105 C44 105 30 97 25 82 C20 79 19 71 24 67 C27 52 40 41 60 41 Z" fill="#FFF9F0" stroke="#9A3560" stroke-width="4.5" stroke-linejoin="round"/>
    <g fill="#FFA9C6"><circle cx="35.6" cy="81" r="7"/><circle cx="84.4" cy="81" r="7"/></g>
    <path d="M54.4 88 H65.6 V95.4 A2.6 2.6 0 0 1 63 98 H57 A2.6 2.6 0 0 1 54.4 95.4 Z" fill="#FFFFFF" stroke="#9A3560" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M60 88 V97" stroke="#9A3560" stroke-width="2.2"/>
    <path d="M44.6 84 Q51.6 93 60 85.4 Q68.4 93 75.4 84" fill="none" stroke="#9A3560" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M53.6 75.6 C53.6 72.6 66.4 72.6 66.4 75.6 C66.4 79 62.6 82 60 82 C57.4 82 53.6 79 53.6 75.6 Z" fill="#F0558C"/>
    <g fill="#33212C"><circle cx="45" cy="67" r="7"/><circle cx="75" cy="67" r="7"/></g>
    <g fill="#FFFFFF"><circle cx="47.6" cy="64.4" r="2.6"/><circle cx="77.6" cy="64.4" r="2.6"/></g>`,

  fox: `
    <g stroke="#8A3A0A" stroke-width="4.5" stroke-linejoin="round">
      <path d="M25 56 L19 9 C34 13 47 24 54 38 Z" fill="#FF8F33"/>
      <path d="M95 56 L101 9 C86 13 73 24 66 38 Z" fill="#FF8F33"/>
      <path d="M60 33 C74 33 86 38 93 47 C99 56 105 64 112 73 C103 78 97 84 90 90 C82 100 71 106 60 106 C49 106 38 100 30 90 C23 84 17 78 8 73 C15 64 21 56 27 47 C34 38 46 33 60 33 Z" fill="#FF8F33"/>
    </g>
    <path d="M21.4 12 C29 15 36 20 41.6 26 L24.8 35.4 Z M98.6 12 C91 15 84 20 78.4 26 L95.2 35.4 Z" fill="#5A2A12"/>
    <path d="M13.4 72.6 C28 66 43 65 49 76 C52.4 82.4 56 86 60 87.4 C64 86 67.6 82.4 71 76 C77 65 92 66 106.6 72.6 C99.6 77 94 82.4 88 87.8 C80.4 97.6 70.4 103.6 60 103.6 C49.6 103.6 39.6 97.6 32 87.8 C26 82.4 20.4 77 13.4 72.6 Z" fill="#FFF6E6"/>
    <circle cx="43" cy="61" r="7" fill="#33201A"/>
    <circle cx="45.6" cy="58.4" r="2.6" fill="#FFFFFF"/>
    <path d="M69 62.6 Q77 53.6 85 62.6" fill="none" stroke="#33201A" stroke-width="5" stroke-linecap="round"/>
    <path d="M35 48 Q42 43.4 49 47" fill="none" stroke="#8A3A0A" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M52 81.4 C52 77.4 68 77.4 68 81.4 C68 86 63.4 89 60 89 C56.6 89 52 86 52 81.4 Z" fill="#33201A"/>
    <path d="M50 93.4 Q62 101 74 90.6" fill="none" stroke="#8A3A0A" stroke-width="4" stroke-linecap="round"/>`,
};

const BACKINGS: Record<ProfileId, string> = {
  dino: '#FFE08A',
  bunny: '#FF9DBF',
  fox: '#9FDCF7',
};

/** Round head badge with its own backing: hub top bar and every game that shows the player. */
export function renderAvatarSvg(id: ProfileId): string {
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <circle cx="60" cy="60" r="58" fill="${BACKINGS[id]}"/>
    <g transform="translate(4.2 5.6) scale(0.93)">${HEADS[id]}</g>
  </svg>`;
}

const TOY_BODIES: Record<ProfileId, { back: string; front: string }> = {
  dino: {
    back: `
      <g stroke="#1B6535" stroke-width="5" stroke-linejoin="round">
        <path d="M26 172 L3 164 L20 146 Z M42 196 L15 197 L24 172 Z" fill="#FFC833"/>
        <path d="M66 172 C48 180 38 172 32 150 C30 143 20 142 17 149 C10 172 26 206 66 206 Z" fill="#49BC68"/>
        <path d="M100 116 C132 116 150 146 150 176 C150 202 132 212 100 212 C68 212 50 202 50 176 C50 146 68 116 100 116 Z" fill="#49BC68"/>
      </g>
      <path d="M100 134 C120 134 130 156 130 178 C130 198 118 206 100 206 C82 206 70 198 70 178 C70 156 80 134 100 134 Z" fill="#C4F0A8"/>
      <path d="M74 164 H126 M73 182 H127" stroke="#8CCB77" stroke-width="4" stroke-linecap="round"/>`,
    front: `
      <g stroke="#1B6535" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="#49BC68">
        <path d="M58 150 C46 150 42 164 50 168 C58 172 68 166 70 158"/>
        <path d="M142 150 C154 150 158 164 150 168 C142 172 132 166 130 158"/>
      </g>
      <g stroke="#7A4A17" stroke-width="5" stroke-linejoin="round">
        <rect x="44" y="200" width="112" height="13" rx="6" fill="#E9B36B"/>
        <circle cx="68" cy="216" r="15" fill="#FFC833"/><circle cx="132" cy="216" r="15" fill="#FFC833"/>
      </g>
      <g fill="#EF5B5B"><circle cx="68" cy="216" r="5.4"/><circle cx="132" cy="216" r="5.4"/></g>`,
  },
  bunny: {
    back: `
      <g stroke="#9A3560" stroke-width="5" stroke-linejoin="round">
        <path d="M100 124 C130 124 146 150 146 184 C146 214 126 226 100 226 C74 226 54 214 54 184 C54 150 70 124 100 124 Z" fill="#FFF9F0"/>
        <path d="M100 150 C117 150 125 164 125 182 C125 200 116 209 100 209 C84 209 75 200 75 182 C75 164 83 150 100 150 Z" fill="#FFB9D2" stroke-width="3.4" stroke-dasharray="6 5"/>
      </g>`,
    front: `
      <g stroke="#9A3560" stroke-width="5" stroke-linejoin="round" fill="#FFF9F0">
        <path d="M60 146 C44 152 38 172 46 180 C54 187 66 178 70 164 Z"/>
        <path d="M140 146 C156 152 162 172 154 180 C146 187 134 178 130 164 Z"/>
        <ellipse cx="66" cy="210" rx="21" ry="18"/><ellipse cx="134" cy="210" rx="21" ry="18"/>
      </g>
      <g fill="#FF9CC0"><ellipse cx="66" cy="214" rx="9.4" ry="7.6"/><ellipse cx="134" cy="214" rx="9.4" ry="7.6"/>
        <circle cx="55" cy="202" r="3.6"/><circle cx="66" cy="199" r="3.6"/><circle cx="77" cy="202" r="3.6"/>
        <circle cx="123" cy="202" r="3.6"/><circle cx="134" cy="199" r="3.6"/><circle cx="145" cy="202" r="3.6"/></g>`,
  },
  fox: {
    back: `
      <g stroke="#8A3A0A" stroke-width="5" stroke-linejoin="round">
        <path d="M130 210 C166 214 194 192 194 158 C194 140 186 126 176 118 C174 132 164 140 154 148 C142 158 134 180 130 210 Z" fill="#FF8F33"/>
        <path d="M194 158 C194 140 186 126 176 118 C174 128 168 135 161 141 C168 150 180 157 194 158 Z" fill="#FFF6E6"/>
        <path d="M100 118 C128 118 146 150 146 182 C146 212 128 228 100 228 C72 228 54 212 54 182 C54 150 72 118 100 118 Z" fill="#FF8F33"/>
      </g>
      <path d="M100 140 C118 140 126 164 122 188 C118 206 110 216 100 216 C90 216 82 206 78 188 C74 164 82 140 100 140 Z" fill="#FFF6E6"/>`,
    front: `
      <g stroke="#1D5487" stroke-width="5" stroke-linejoin="round" fill="#3898EC">
        <path d="M118 146 L134 184 L114 188 L104 152 Z"/>
        <path d="M58 134 C82 146 118 146 142 134 C148 142 146 152 140 156 C116 166 84 166 60 156 C54 152 52 142 58 134 Z"/>
      </g>
      <path d="M116.6 172 L129 169.6" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"/>
      <g stroke="#8A3A0A" stroke-width="5" stroke-linejoin="round" fill="#5A2A12">
        <path d="M58 228 C56 214 66 206 78 206 C90 206 96 216 95 228 Z"/>
        <path d="M105 228 C104 216 110 206 122 206 C134 206 144 214 142 228 Z"/>
      </g>`,
  },
};

/** Full toy for the profile shelf. The bottom edge of the box is where the toy stands. */
export function renderToySvg(id: ProfileId): string {
  const { back, front } = TOY_BODIES[id];
  return `<svg viewBox="0 0 200 232" aria-hidden="true">
    ${back}
    <g transform="translate(16 0) scale(1.4)">${HEADS[id]}</g>
    ${front}
  </svg>`;
}
