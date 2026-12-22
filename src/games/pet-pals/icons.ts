export function renderPetPalsCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <linearGradient id="petCardBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF5E6"/>
        <stop offset="55%" stop-color="#FFE4D6"/>
        <stop offset="100%" stop-color="#DDF4F7"/>
      </linearGradient>
    </defs>
    <!-- Warm Storybook Paper-Craft Backdrop -->
    <rect width="360" height="220" rx="28" fill="url(#petCardBg)"/>
    <!-- Soft Pastel Wall Scallops -->
    <circle cx="54" cy="46" r="44" fill="#FFFDF8" opacity="0.55"/>
    <circle cx="312" cy="52" r="48" fill="#FFFDF8" opacity="0.5"/>
    <!-- Cozy Floor Rug -->
    <ellipse cx="180" cy="196" rx="154" ry="42" fill="#F8C8DC" stroke="#4A3528" stroke-width="3.2"/>
    <ellipse cx="180" cy="196" rx="134" ry="30" fill="#FFE6F0" stroke="#E09BB8" stroke-width="2.2" stroke-dasharray="7 6"/>

    <!-- Left: Mochi the Calico Cat in a Pastel Bubble Tub -->
    <g transform="translate(112, 134)">
      <!-- Fluffy Soap Suds Behind -->
      <circle cx="-36" cy="-12" r="18" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.5"/>
      <circle cx="38" cy="-10" r="17" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.5"/>
      <!-- Cat Ears -->
      <path d="M-30 -44 L-38 -74 L-10 -56 Z" fill="#FFF7EB" stroke="#4A3528" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M-29 -49 L-33 -66 L-17 -56 Z" fill="#F7A8B8"/>
      <path d="M30 -44 L38 -74 L10 -56 Z" fill="#F4A261" stroke="#4A3528" stroke-width="3.4" stroke-linejoin="round"/>
      <path d="M29 -49 L33 -66 L17 -56 Z" fill="#F7A8B8"/>
      <!-- Chubby Head -->
      <ellipse cx="0" cy="-28" rx="38" ry="32" fill="#FFF7EB" stroke="#4A3528" stroke-width="3.6"/>
      <!-- Calico Ear Patch -->
      <path d="M12 -57 Q34 -50 36 -28 Q18 -28 12 -46 Z" fill="#F4A261" opacity="0.88"/>
      <!-- Cute Foam Crown -->
      <circle cx="-10" cy="-60" r="9" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <circle cx="4" cy="-64" r="11" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <circle cx="16" cy="-58" r="8" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.4"/>
      <!-- Happy Eyes & Rosy Cheeks -->
      <path d="M-18 -29 Q-13 -35 -8 -29" fill="none" stroke="#4A3528" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M8 -29 Q13 -35 18 -29" fill="none" stroke="#4A3528" stroke-width="3.2" stroke-linecap="round"/>
      <ellipse cx="-22" cy="-21" rx="6.5" ry="4" fill="#F7A8B8" opacity="0.78"/>
      <ellipse cx="22" cy="-21" rx="6.5" ry="4" fill="#F7A8B8" opacity="0.78"/>
      <polygon points="-3.5,-24 3.5,-24 0,-20" fill="#E76F51"/>
      <path d="M-7 -17 Q-3.5 -12 0 -17 Q3.5 -12 7 -17" fill="none" stroke="#4A3528" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Pastel Mint Tub -->
      <path d="M-56 -2 H56 L46 42 Q43 52 30 52 H-30 Q-43 52 -46 42 Z" fill="#A8E6CF" stroke="#4A3528" stroke-width="3.6" stroke-linejoin="round"/>
      <rect x="-60" y="-8" width="120" height="12" rx="6" fill="#FFFFFF" stroke="#4A3528" stroke-width="3.2"/>
      <!-- Foam Rim -->
      <circle cx="-26" cy="-8" r="11" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
      <circle cx="0" cy="-10" r="12" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
      <circle cx="28" cy="-8" r="10" fill="#FFFFFF" stroke="#89C9DF" stroke-width="2.2"/>
    </g>

    <!-- Right: Bobo the Honey Puppy with a Healthy Bento Box -->
    <g transform="translate(248, 128)">
      <!-- Floppy Puppy Ears -->
      <ellipse cx="-38" cy="-18" rx="13" ry="26" transform="rotate(16 -38 -18)" fill="#C68642" stroke="#4A3528" stroke-width="3.4"/>
      <ellipse cx="38" cy="-18" rx="13" ry="26" transform="rotate(-16 38 -18)" fill="#C68642" stroke="#4A3528" stroke-width="3.4"/>
      <!-- Chubby Body -->
      <ellipse cx="0" cy="24" rx="34" ry="30" fill="#F4C58D" stroke="#4A3528" stroke-width="3.6"/>
      <ellipse cx="0" cy="28" rx="20" ry="18" fill="#FFF4E0"/>
      <!-- Head -->
      <ellipse cx="0" cy="-24" rx="37" ry="32" fill="#F4C58D" stroke="#4A3528" stroke-width="3.6"/>
      <!-- Cute Cream Muzzle -->
      <ellipse cx="0" cy="-14" rx="18" ry="13" fill="#FFF4E0"/>
      <!-- Expressive Shiny Eyes -->
      <circle cx="-14" cy="-28" r="5" fill="#4A3528"/>
      <circle cx="-12.5" cy="-30" r="1.8" fill="#FFFFFF"/>
      <circle cx="14" cy="-28" r="5" fill="#4A3528"/>
      <circle cx="15.5" cy="-30" r="1.8" fill="#FFFFFF"/>
      <ellipse cx="-23" cy="-18" rx="6" ry="3.8" fill="#F7A8B8" opacity="0.72"/>
      <ellipse cx="23" cy="-18" rx="6" ry="3.8" fill="#F7A8B8" opacity="0.72"/>
      <!-- Puppy Nose & Happy Tongue -->
      <ellipse cx="0" cy="-19" rx="5.5" ry="4" fill="#4A3528"/>
      <path d="M-8 -12 Q0 -6 8 -12" fill="none" stroke="#4A3528" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M-4 -9 Q0 -1 4 -9 Z" fill="#FF758F" stroke="#4A3528" stroke-width="1.8"/>
      <!-- Mini Healthy Bento Box in Front -->
      <g transform="translate(0, 42)">
        <rect x="-42" y="-20" width="84" height="44" rx="13" fill="#FFD166" stroke="#4A3528" stroke-width="3.4"/>
        <rect x="-35" y="-13" width="32" height="30" rx="7" fill="#FFFDF8" stroke="#E0A944" stroke-width="2"/>
        <rect x="3" y="-13" width="32" height="30" rx="7" fill="#FFFDF8" stroke="#E0A944" stroke-width="2"/>
        <!-- Smiling Onigiri -->
        <polygon points="-19,-9 -31,12 -7,12" fill="#FFFFFF" stroke="#4A3528" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="-25" y="4" width="12" height="8" rx="2" fill="#4A3528"/>
        <!-- Broccoli & Strawberry -->
        <circle cx="14" cy="4" r="7" fill="#52B788" stroke="#4A3528" stroke-width="2"/>
        <circle cx="25" cy="-2" r="6" fill="#FF5D73" stroke="#4A3528" stroke-width="2"/>
      </g>
    </g>

    <!-- Floating Iridescent Soap Bubbles & Warm Hearts -->
    <circle cx="52" cy="68" r="14" fill="#FFFFFF" fill-opacity="0.58" stroke="#7CC6E8" stroke-width="2.4"/>
    <circle cx="48" cy="64" r="3.5" fill="#FFFFFF"/>
    <circle cx="176" cy="48" r="11" fill="#FFFFFF" fill-opacity="0.65" stroke="#7CC6E8" stroke-width="2.2"/>
    <circle cx="173" cy="45" r="2.8" fill="#FFFFFF"/>
    <path d="M180 78 C180 78 168 69 168 61 C168 57 171 54 175 54 C177.5 54 179 55.5 180 57 C181 55.5 182.5 54 185 54 C189 54 192 57 192 61 C192 69 180 78 180 78 Z" fill="#FF758F" stroke="#4A3528" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M312 44 L315 35 L318 44 L327 47 L318 50 L315 59 L312 50 L303 47 Z" fill="#FFD166" stroke="#4A3528" stroke-width="1.6"/>
  </svg>`;
}
