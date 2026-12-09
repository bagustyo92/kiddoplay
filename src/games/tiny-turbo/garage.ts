import type {
  TurboCarDef,
  TurboCarId,
  TurboCarShape,
  TurboPaintDef,
  TurboPaintId,
  TurboTrailDef,
  TurboTrailId,
} from './types';

export const TURBO_CARS: readonly TurboCarDef[] = [
  {
    id: 'classic',
    name: 'Classic Kart',
    emoji: '🏎️',
    price: 0,
    shape: 'kart',
    detailColor: '#FFFFFF',
    previewBg: 'linear-gradient(180deg, #FFF4D6 0%, #FFD98A 100%)',
    borderColor: '#F0A830',
  },
  {
    id: 'fire-truck',
    name: 'Fire Truck',
    emoji: '🚒',
    price: 0,
    shape: 'fire_truck',
    detailColor: '#FFD23F',
    previewBg: 'linear-gradient(180deg, #FFE3DD 0%, #FFB3A6 100%)',
    borderColor: '#E0533D',
  },
  {
    id: 'monster-truck',
    name: 'Monster Truck',
    emoji: '🛻',
    price: 60,
    shape: 'monster',
    detailColor: '#3A3A4A',
    previewBg: 'linear-gradient(180deg, #E6F8DA 0%, #B9EB9C 100%)',
    borderColor: '#5BB33A',
  },
  {
    id: 'police',
    name: 'Police Cruiser',
    emoji: '🚓',
    price: 100,
    shape: 'police',
    detailColor: '#2F80ED',
    previewBg: 'linear-gradient(180deg, #E1EEFF 0%, #A9CBFF 100%)',
    borderColor: '#2F6FD6',
  },
  {
    id: 'ice-cream',
    name: 'Ice Cream Van',
    emoji: '🍦',
    price: 150,
    shape: 'van',
    detailColor: '#FFB3D1',
    previewBg: 'linear-gradient(180deg, #FFEAF5 0%, #FFC4E1 100%)',
    borderColor: '#E06AA6',
  },
  {
    id: 'rocket',
    name: 'Rocket Racer',
    emoji: '🚀',
    price: 220,
    shape: 'rocket',
    detailColor: '#FF8A3D',
    previewBg: 'linear-gradient(180deg, #ECE4FF 0%, #C6B3FF 100%)',
    borderColor: '#7B5BE0',
  },
];

export const ALL_TURBO_CAR_IDS: readonly TurboCarId[] = TURBO_CARS.map((c) => c.id);

export const TURBO_PAINTS: readonly TurboPaintDef[] = [
  { id: 'sunny-red', name: 'Sunny Red', body: '#FF4D4D', accent: '#FFD23F', trim: '#B81E1E' },
  { id: 'sky-blue', name: 'Sky Blue', body: '#3FA9FF', accent: '#FFFFFF', trim: '#1B6FC2' },
  { id: 'mint-green', name: 'Mint Green', body: '#3DDC97', accent: '#FFF27A', trim: '#1F9E66' },
  { id: 'bubblegum-pink', name: 'Bubblegum Pink', body: '#FF7EB6', accent: '#FFFFFF', trim: '#D9488A' },
  { id: 'lemon-yellow', name: 'Lemon Yellow', body: '#FFD93D', accent: '#FF7A45', trim: '#D9A800' },
  { id: 'galaxy-purple', name: 'Galaxy Purple', body: '#8C5BFF', accent: '#5CF2FF', trim: '#5530C2' },
];

export const ALL_TURBO_PAINT_IDS: readonly TurboPaintId[] = TURBO_PAINTS.map((p) => p.id);

export const TURBO_TRAILS: readonly TurboTrailDef[] = [
  {
    id: 'rainbow',
    name: 'Rainbow',
    emoji: '🌈',
    kind: 'ribbon',
    colors: ['#FF5A5A', '#FFA53D', '#FFE14D', '#4DDB7A', '#4DB8FF', '#9B6BFF'],
  },
  { id: 'bubbles', name: 'Bubbles', emoji: '🫧', kind: 'bubbles', colors: ['#BDF3FF', '#7FDBFF', '#FFFFFF'] },
  { id: 'stars', name: 'Stars', emoji: '⭐', kind: 'stars', colors: ['#FFE14D', '#FFF6B3', '#FFB53D'] },
  { id: 'sparks', name: 'Sparks', emoji: '✨', kind: 'sparks', colors: ['#FF8A3D', '#FFD23F', '#FF4D9A'] },
];

export const ALL_TURBO_TRAIL_IDS: readonly TurboTrailId[] = TURBO_TRAILS.map((t) => t.id);

export function getTurboCarById(id: string): TurboCarDef {
  return TURBO_CARS.find((c) => c.id === id) ?? TURBO_CARS[0];
}

export function getTurboPaintById(id: string): TurboPaintDef {
  return TURBO_PAINTS.find((p) => p.id === id) ?? TURBO_PAINTS[0];
}

export function getTurboTrailById(id: string): TurboTrailDef {
  return TURBO_TRAILS.find((t) => t.id === id) ?? TURBO_TRAILS[0];
}

/** Cars with price 0 (always unlocked). */
export function isTurboCarFree(id: string): boolean {
  return getTurboCarById(id).price === 0;
}

/** Cheapest still-locked car the player can afford right now (for the Garage badge), or null. */
export function getAffordableTurboCar(
  unlockedCarIds: readonly string[],
  coinBank: number
): TurboCarDef | null {
  const candidates = TURBO_CARS.filter((c) => !unlockedCarIds.includes(c.id) && c.price <= coinBank);
  if (candidates.length === 0) return null;
  return candidates.reduce((a, b) => (b.price < a.price ? b : a));
}

/* ---------------------------------- SVG previews ---------------------------------- */

function wheel(cx: number, cy: number, r: number): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#2B2B38"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.45).toFixed(1)}" fill="#D9DCE6"/>`;
}

function carBodySvg(shape: TurboCarShape, paint: TurboPaintDef, detail: string): string {
  const { body, accent, trim } = paint;
  switch (shape) {
    case 'fire_truck':
      return `
        <rect x="10" y="30" width="58" height="20" rx="6" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <rect x="46" y="20" width="22" height="16" rx="5" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <rect x="50" y="23" width="14" height="8" rx="2" fill="#BDEBFF"/>
        <rect x="12" y="24" width="32" height="4" rx="2" fill="${detail}"/>
        <line x1="16" y1="24" x2="16" y2="28" stroke="${trim}" stroke-width="1.5"/>
        <line x1="24" y1="24" x2="24" y2="28" stroke="${trim}" stroke-width="1.5"/>
        <line x1="32" y1="24" x2="32" y2="28" stroke="${trim}" stroke-width="1.5"/>
        <line x1="40" y1="24" x2="40" y2="28" stroke="${trim}" stroke-width="1.5"/>
        <rect x="54" y="16" width="8" height="4" rx="2" fill="#4DB8FF"/>
        <rect x="14" y="40" width="28" height="3" rx="1.5" fill="${accent}"/>
        ${wheel(22, 52, 7)}${wheel(56, 52, 7)}`;
    case 'monster':
      return `
        <rect x="14" y="24" width="52" height="16" rx="6" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <path d="M26 24 L32 14 H50 L56 24 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <path d="M34 22 L36 17 H48 L50 22 Z" fill="#BDEBFF"/>
        <rect x="18" y="31" width="44" height="3" rx="1.5" fill="${accent}"/>
        <rect x="20" y="40" width="40" height="4" rx="2" fill="${detail}"/>
        ${wheel(22, 50, 11)}${wheel(58, 50, 11)}`;
    case 'police':
      return `
        <rect x="8" y="32" width="64" height="16" rx="7" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <path d="M22 32 L30 20 H52 L60 32 Z" fill="#FFFFFF" stroke="${trim}" stroke-width="2"/>
        <path d="M30 30 L34 23 H48 L52 30 Z" fill="#BDEBFF"/>
        <rect x="34" y="15" width="7" height="5" rx="2" fill="#FF4D4D"/>
        <rect x="41" y="15" width="7" height="5" rx="2" fill="${detail}"/>
        <rect x="12" y="38" width="56" height="4" rx="2" fill="${accent}"/>
        ${wheel(22, 50, 7)}${wheel(58, 50, 7)}`;
    case 'van':
      return `
        <rect x="10" y="18" width="58" height="32" rx="9" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <rect x="16" y="24" width="24" height="12" rx="3" fill="#FFFFFF"/>
        <rect x="48" y="24" width="14" height="10" rx="3" fill="#BDEBFF"/>
        <path d="M22 18 L28 6 L34 18 Z" fill="#F2C47A"/>
        <circle cx="28" cy="8" r="5" fill="${detail}"/>
        <path d="M10 42 Q20 38 30 42 T50 42 T68 42" fill="none" stroke="${accent}" stroke-width="3"/>
        ${wheel(22, 52, 7)}${wheel(56, 52, 7)}`;
    case 'rocket':
      return `
        <path d="M8 40 Q8 28 24 26 L58 24 Q74 30 74 38 Q74 44 58 46 L24 46 Q8 46 8 40 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <path d="M14 26 L6 14 L22 24 Z" fill="${detail}"/>
        <path d="M14 46 L6 54 L22 46 Z" fill="${detail}"/>
        <ellipse cx="44" cy="30" rx="10" ry="6" fill="#BDEBFF" stroke="${trim}" stroke-width="1.5"/>
        <path d="M8 36 L0 33 L3 38 L0 43 L8 40 Z" fill="#FFB53D"/>
        <rect x="26" y="38" width="36" height="3" rx="1.5" fill="${accent}"/>
        ${wheel(24, 50, 6)}${wheel(58, 50, 6)}`;
    case 'kart':
    default:
      return `
        <path d="M8 42 Q8 32 20 30 L44 28 Q60 28 70 36 L72 44 Q72 48 66 48 H14 Q8 48 8 42 Z" fill="${body}" stroke="${trim}" stroke-width="2"/>
        <rect x="4" y="26" width="12" height="5" rx="2" fill="${trim}"/>
        <rect x="9" y="30" width="3" height="6" fill="${trim}"/>
        <circle cx="38" cy="26" r="8" fill="${accent}" stroke="${trim}" stroke-width="2"/>
        <rect x="46" y="36" width="20" height="4" rx="2" fill="${detail}"/>
        ${wheel(20, 49, 8)}${wheel(60, 49, 8)}`;
  }
}

/** Small side-view kart preview (80×64 viewBox) for Garage cards. */
export function renderTurboCarPreviewSvg(carId: string, paintId = 'sunny-red'): string {
  const car = getTurboCarById(carId);
  const paint = getTurboPaintById(paintId);
  return `<svg viewBox="0 0 80 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="40" cy="60" rx="32" ry="3.5" fill="rgba(0,0,0,0.15)"/>
    ${carBodySvg(car.shape, paint, car.detailColor)}
  </svg>`;
}

/** Round paint swatch (48×48 viewBox). */
export function renderTurboPaintSwatchSvg(paintId: string): string {
  const paint = getTurboPaintById(paintId);
  return `<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle cx="24" cy="24" r="21" fill="${paint.body}" stroke="${paint.trim}" stroke-width="3"/>
    <path d="M10 28 Q24 20 38 28" fill="none" stroke="${paint.accent}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="17" cy="15" rx="6" ry="3.5" fill="rgba(255,255,255,0.55)"/>
  </svg>`;
}

/** Tire-trail chip preview (64×32 viewBox). */
export function renderTurboTrailPreviewSvg(trailId: string): string {
  const trail = getTurboTrailById(trailId);
  const c = trail.colors;
  let inner = '';
  switch (trail.kind) {
    case 'ribbon':
      inner = c
        .map(
          (col, i) =>
            `<path d="M4 ${7 + i * 3.4} Q32 ${1 + i * 3.4} 60 ${7 + i * 3.4}" fill="none" stroke="${col}" stroke-width="3.6" stroke-linecap="round"/>`
        )
        .join('');
      break;
    case 'bubbles':
      inner = [
        [10, 18, 6],
        [24, 12, 4.5],
        [36, 20, 5.5],
        [50, 13, 4],
        [57, 22, 3],
      ]
        .map(
          ([x, y, r], i) =>
            `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[i % c.length]}" fill-opacity="0.7" stroke="#FFFFFF" stroke-width="1.5"/>`
        )
        .join('');
      break;
    case 'stars':
      inner = [
        [12, 16, 7],
        [30, 12, 5],
        [46, 19, 6],
        [58, 11, 3.5],
      ]
        .map(([x, y, r], i) => starPath(x, y, r, c[i % c.length]))
        .join('');
      break;
    case 'sparks':
    default:
      inner = [
        [8, 16, 20, 8],
        [16, 22, 30, 26],
        [26, 12, 40, 6],
        [36, 18, 52, 20],
        [46, 10, 58, 14],
      ]
        .map(
          ([x1, y1, x2, y2], i) =>
            `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c[i % c.length]}" stroke-width="3.2" stroke-linecap="round"/>`
        )
        .join('');
      break;
  }
  return `<svg viewBox="0 0 64 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
}

function starPath(cx: number, cy: number, r: number, fill: string): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="#E0A000" stroke-width="0.8"/>`;
}
