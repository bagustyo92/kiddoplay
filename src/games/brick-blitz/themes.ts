import type { SegmentTheme } from './types';

/**
 * 8 cheerful Storybook Toy-Arcade Segment palettes for Brick Blitz:
 * - Bright, sunlit pastel HUD surfaces with crisp deep-navy ink (>= 13:1 AA)
 * - Rich jewel-tone arena floors so dark-outlined luminous white/gold balls
 *   and vivid toy bricks pop effortlessly at 300-ball swarms
 * - Disciplined 2 core brick colors + 1 accent per segment, zero generic
 *   blue-purple AI gradients, all text/border pairs WCAG AA verified.
 */
export const SEGMENT_THEMES: readonly SegmentTheme[] = [
  {
    segmentIndex: 0,
    ground: '#1F5E4B',
    surface: '#F3FBF5',
    border: '#247347',
    primary: '#38C152',
    secondary: '#F59F00',
    accent: '#FFD43B',
    steelFill: '#CBD8E2',
    steelEdge: '#5C7285',
    textPrimary: '#162B22',
    textMuted: '#3D5B4E',
    brickColors: ['#38C152', '#5CE070', '#F59F00', '#279B3F'],
    backdropTint: '#7AE582',
    paletteReason:
      'Sunlit meadow felt and mint-white chrome keep the classic vault bright and cheerful while crisp emerald, honey, and silver blocks pop.',
  },
  {
    segmentIndex: 1,
    ground: '#1B4F72',
    surface: '#F0F9FF',
    border: '#196B91',
    primary: '#22D3EE',
    secondary: '#FF7A59',
    accent: '#FFE066',
    steelFill: '#D2E4F0',
    steelEdge: '#547894',
    textPrimary: '#132B3E',
    textMuted: '#3B5A73',
    brickColors: ['#22D3EE', '#5CE6FA', '#FF7A59', '#0EA5C6'],
    backdropTint: '#7DD3FC',
    paletteReason:
      'Bright ocean cerulean and sky-ice chrome make aqua split gates and coral prism bricks feel sunny and inviting.',
  },
  {
    segmentIndex: 2,
    ground: '#6B341E',
    surface: '#FFF7F0',
    border: '#A34B24',
    primary: '#FF6B35',
    secondary: '#F7B801',
    accent: '#FFE58F',
    steelFill: '#E6D5C8',
    steelEdge: '#8A6A55',
    textPrimary: '#361B10',
    textMuted: '#6B4737',
    brickColors: ['#FF6B35', '#FF8E5E', '#F7B801', '#D94F1E'],
    backdropTint: '#FDBA74',
    paletteReason:
      'Warm terracotta workshop floor and peach-cream HUD celebrate playful tangerine TNT chains and golden brass blocks.',
  },
  {
    segmentIndex: 3,
    ground: '#2B3B6E',
    surface: '#FFF5F7',
    border: '#B52B43',
    primary: '#FF4D6D',
    secondary: '#FFD166',
    accent: '#38BDF8',
    steelFill: '#D6DEEE',
    steelEdge: '#5E6D91',
    textPrimary: '#241A2E',
    textMuted: '#544866',
    brickColors: ['#FF4D6D', '#FF758F', '#FFD166', '#E03152'],
    backdropTint: '#FDE047',
    paletteReason:
      'Joyful carnival cobalt cabinet and berry-cream framing highlight cherry bumpers, gold rails, and sky-blue star switches.',
  },
  {
    segmentIndex: 4,
    ground: '#185763',
    surface: '#EFFCF9',
    border: '#177375',
    primary: '#2DD4BF',
    secondary: '#FF9F1C',
    accent: '#FFE66D',
    steelFill: '#CEE3E6',
    steelEdge: '#4F757C',
    textPrimary: '#122D33',
    textMuted: '#3A5F66',
    brickColors: ['#2DD4BF', '#5EEAD4', '#FF9F1C', '#14B8A6'],
    backdropTint: '#5EEAD4',
    paletteReason:
      'Crisp turquoise harbor and seafoam HUD keep fortified gates and mandarin lasers energetic rather than gloomy.',
  },
  {
    segmentIndex: 5,
    ground: '#245566',
    surface: '#F4FAFA',
    border: '#1E6F77',
    primary: '#34D399',
    secondary: '#FB7185',
    accent: '#FBBF24',
    steelFill: '#D3E4E8',
    steelEdge: '#56757D',
    textPrimary: '#152C33',
    textMuted: '#415F68',
    brickColors: ['#34D399', '#6EE7B7', '#FB7185', '#10B981'],
    backdropTint: '#6EE7B7',
    paletteReason:
      'Bright lagoon blue and sunny lab white pair mint and flamingo-coral portals so entry and exit pairs read immediately.',
  },
  {
    segmentIndex: 6,
    ground: '#4A3459',
    surface: '#FCF7FF',
    border: '#764591',
    primary: '#FF8C42',
    secondary: '#60A5FA',
    accent: '#FDE047',
    steelFill: '#DFD7E8',
    steelEdge: '#75648A',
    textPrimary: '#291A36',
    textMuted: '#584569',
    brickColors: ['#FF8C42', '#FFA86B', '#60A5FA', '#EA6D1F'],
    backdropTint: '#FDBA74',
    paletteReason:
      'Warm storybook twilight plum and lavender-cream chrome pair sunset apricot blocks with a radiant golden gravity core.',
  },
  {
    segmentIndex: 7,
    ground: '#263B59',
    surface: '#FFFBF0',
    border: '#966208',
    primary: '#F43F5E',
    secondary: '#FACC15',
    accent: '#38BDF8',
    steelFill: '#E5E8EE',
    steelEdge: '#68748A',
    textPrimary: '#1E2533',
    textMuted: '#4E586B',
    brickColors: ['#F43F5E', '#FB7185', '#FACC15', '#E11D48'],
    backdropTint: '#FDE047',
    paletteReason:
      'Festive royal sky-navy and warm golden-ivory HUD give the grand finale citadel a celebratory toybox festival look.',
  },
];

export function getSegmentTheme(segmentIndex: number): SegmentTheme {
  const safe = Number.isFinite(segmentIndex) ? Math.floor(segmentIndex) : 0;
  const clamped = Math.max(0, Math.min(SEGMENT_THEMES.length - 1, safe));
  return SEGMENT_THEMES[clamped];
}

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

export function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return [255, 255, 255];
}

function toHexByte(channel: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(channel)));
  return clamped.toString(16).padStart(2, '0').toUpperCase();
}

export function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHexRgb(hex);
  const a = clamp01(alpha);
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
}

/**
 * Pure deterministic HSL hue and lightness shifter for #RRGGBB hex tokens.
 * Used to smoothly evolve per-level ambience lighting across levels 1 to 10.
 */
export function shiftHexHue(hex: string, deg: number, lightnessDelta = 0): string {
  const [r255, g255, b255] = parseHexRgb(hex);
  const r = r255 / 255;
  const g = g255 / 255;
  const b = b255 / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  let s = 0;
  let l = (max + min) * 0.5;

  if (d > 1e-6) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) {
      h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    } else if (max === g) {
      h = ((b - r) / d + 2) * 60;
    } else {
      h = ((r - g) / d + 4) * 60;
    }
  }

  h = (((h + deg) % 360) + 360) % 360;
  l = clamp01(l + lightnessDelta);

  if (s <= 1e-6) {
    const gray = l * 255;
    return `#${toHexByte(gray)}${toHexByte(gray)}${toHexByte(gray)}`;
  }

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hk = h / 360;

  const hueToRgb = (tRaw: number): number => {
    let t = tRaw;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 0.5) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const outR = hueToRgb(hk + 1 / 3) * 255;
  const outG = hueToRgb(hk) * 255;
  const outB = hueToRgb(hk - 1 / 3) * 255;
  return `#${toHexByte(outR)}${toHexByte(outG)}${toHexByte(outB)}`;
}
