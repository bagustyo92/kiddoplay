import { at, disc, eye, line, shine, solid, tone } from './draw';
import { STAR_D, toyArt, toyMarkup } from './toys';
import type { MascotMood } from './types';

const control = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;
const fill = (d: string) => `<path d="${d}" fill="currentColor"/>`;
const stroke = (d: string, width: number) =>
  `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

const SPEAKER = fill('M3 12.4H8.4L15.6 6C16.8 5 18.4 5.8 18.4 7.4V24.6C18.4 26.2 16.8 27 15.6 26L8.4 19.6H3C2 19.6 1.4 19 1.4 18V14C1.4 13 2 12.4 3 12.4Z');
const ARROW_D =
  'M18.4 5.2L28.6 14.8C29.3 15.5 29.3 16.5 28.6 17.2L18.4 26.8C17.3 27.8 15.6 27 15.6 25.5V20.8H5.4C4 20.8 3 19.8 3 18.4V13.6C3 12.2 4 11.2 5.4 11.2H15.6V6.5C15.6 5 17.3 4.2 18.4 5.2Z';

/** Controls are one solid silhouette in currentColor, so they follow the button in both themes. */
export const CONTROL_ICONS = {
  home: control(
    fill('M14.4 3.8C15.4 2.9 16.6 2.9 17.6 3.8L29.2 14.4C30.4 15.5 29.8 17.2 28.2 17.2H26.4V25.6C26.4 27.2 25.2 28.4 23.6 28.4H19.6V21.4C19.6 20.4 19 19.8 18 19.8H14C13 19.8 12.4 20.4 12.4 21.4V28.4H8.4C6.8 28.4 5.6 27.2 5.6 25.6V17.2H3.8C2.2 17.2 1.6 15.5 2.8 14.4Z')
  ),
  back: control(`<g transform="matrix(-1 0 0 1 32 0)">${fill(ARROW_D)}</g>`),
  next: control(fill(ARROW_D)),
  soundOn: control(SPEAKER + stroke('M22.6 12.2C24.6 14.4 24.6 17.6 22.6 19.8M26 8.4C30 12.6 30 19.4 26 23.6', 3)),
  soundOff: control(SPEAKER + stroke('M22.8 12.6L29.8 19.6M29.8 12.6L22.8 19.6', 3.2)),
  gear: control(
    fill('M13.4 3H18.6L19.4 6.6C20.4 6.9 21.2 7.3 22 7.8L25.2 5.8L28.6 9.4L26.4 12.4C26.8 13.2 27.1 14 27.3 14.8L30.6 15.4V18.6L27.2 19.4C27 20.4 26.6 21.2 26.2 22L28.2 25L25 28.2L21.8 26.2C21 26.7 20.2 27 19.4 27.3L18.6 30.6H13.4L12.6 27.3C11.8 27 11 26.7 10.2 26.2L7 28.2L3.8 25L5.8 22C5.4 21.2 5 20.4 4.8 19.4L1.4 18.6V15.4L4.7 14.8C4.9 14 5.2 13.2 5.6 12.4L3.4 9.4L6.8 5.8L10 7.8C10.8 7.3 11.6 6.9 12.6 6.6Z') +
      '<circle cx="16" cy="17" r="4.8" fill="var(--mp-surface)"/>'
  ),
  play: control(fill('M8 6.4C8 4.4 10.2 3.3 11.8 4.4L25.8 14C27.2 15 27.2 17 25.8 18L11.8 27.6C10.2 28.7 8 27.6 8 25.6Z')),
  replay: control(stroke('M25.4 18.4C24.2 23.6 19.4 27 14.2 26C8.8 25 5.2 19.8 6.2 14.4C7.2 9 12.4 5.4 17.8 6.4C19.8 6.8 21.6 7.8 23 9.2', 4.6) + fill('M27.8 3.8V12.6C27.8 13.6 27 14.2 26 14L17.6 12C16.4 11.7 16 10.4 16.9 9.5L25 2.8C26.2 1.8 27.8 2.4 27.8 3.8Z')),
  lock: control(stroke('M9.8 14.4V10.2C9.8 6.7 12.6 4 16 4C19.4 4 22.2 6.7 22.2 10.2V14.4', 3.8) + fill('M7.6 13.4H24.4C26 13.4 27 14.4 27 16V25.8C27 27.4 26 28.4 24.4 28.4H7.6C6 28.4 5 27.4 5 25.8V16C5 14.4 6 13.4 7.6 13.4Z')),
  close: control(stroke('M7.8 7.8L24.2 24.2M24.2 7.8L7.8 24.2', 5)),
  check: control(stroke('M5.4 17.2L12.6 24.2L26.8 8.4', 5.4)),
  bulb: control(
    fill('M16 2.6C22 2.6 26.2 7 26.2 12.4C26.2 16 24.4 18.2 22.6 20.2C21.6 21.3 21 22 20.8 23H11.2C11 22 10.4 21.3 9.4 20.2C7.6 18.2 5.8 16 5.8 12.4C5.8 7 10 2.6 16 2.6ZM11.4 24.8H20.6V26.4C20.6 28.4 18.8 29.8 16 29.8C13.2 29.8 11.4 28.4 11.4 26.4Z') +
      '<path d="M11 12.4C11 9.6 13 7.6 15.6 7.4" fill="none" stroke="var(--mp-bulb-shine, #fff)" stroke-width="2.6" stroke-linecap="round"/>'
  ),
  /** A blackboard eraser: the thing that wipes this board. */
  wipe: control(
    fill('M5 8.6H27C28.4 8.6 29.4 9.6 29.4 11V16.4H2.6V11C2.6 9.6 3.6 8.6 5 8.6ZM4 18.2H28V22.4H4Z') + stroke('M7 27H11.6M15.4 27H25', 2.8)
  ),
  pencil: control(
    fill('M20.8 4.6C21.9 3.5 23.7 3.5 24.8 4.6L27.4 7.2C28.5 8.3 28.5 10.1 27.4 11.2L25.4 13.2L18.8 6.6ZM17.2 8.2L23.8 14.8L11.4 27.2L4.8 28.4C3.9 28.6 3.4 28.1 3.6 27.2L4.8 20.6Z')
  ),
  /** Cork board with a pinned star: the sticker room. */
  board: control(
    '<path d="M4 6.4H28C29.2 6.4 30 7.2 30 8.4V25.6C30 26.8 29.2 27.6 28 27.6H4C2.8 27.6 2 26.8 2 25.6V8.4C2 7.2 2.8 6.4 4 6.4Z" fill="#D99A55" stroke="currentColor" stroke-width="2.6"/>' +
      '<g transform="translate(6.4 8.2) scale(.3)">' +
      `<path d="${STAR_D}" fill="#FFCB2E" stroke="#7F5200" stroke-width="7" stroke-linejoin="round"/></g>` +
      '<circle cx="16" cy="6.2" r="3.6" fill="#E5433D" stroke="currentColor" stroke-width="1.8"/>'
  ),
};

const HEART_D =
  'M32 56C32 56 7 41.4 7 24.6C7 15.8 13.6 9.8 21.4 9.8C26.6 9.8 30.2 12.4 32 16C33.8 12.4 37.4 9.8 42.6 9.8C50.4 9.8 57 15.8 57 24.6C57 41.4 32 56 32 56Z';

const picture = (inner: string, viewBox = '0 0 64 64') => `<svg viewBox="${viewBox}" aria-hidden="true">${inner}</svg>`;
const hollow = (d: string) =>
  picture(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/>`);

/** Painted things the child already knows. */
export const OBJECT_ICONS = {
  star: picture(`<path d="${STAR_D}" fill="#FFCB2E" stroke="#7F5200" stroke-width="4.4" stroke-linejoin="round"/>${shine('M22.6 25.4C25.4 25 27.2 23.8 28.4 21', 4)}`),
  starHollow: hollow(STAR_D),
  heart: picture(
    `<path d="${HEART_D}" fill="#E8463C"/>${tone('M49 11.8C54 14.2 57 19 57 24.6C57 41.4 32 56 32 56C44 46 54 30 49 11.8Z', '#C42F2E')}<path d="${HEART_D}" fill="none" stroke="#84181C" stroke-width="4.4" stroke-linejoin="round"/>${shine('M16 26C15.8 21.4 18.4 18.2 22.4 18', 4.6)}`
  ),
  heartHollow: hollow(HEART_D),
};

/** Painted wooden signs for the sum, cut out with the same cream rim as the toys. */
function sign(d: string): string {
  return picture(
    `<path d="${d}" fill="none" stroke="var(--mp-rim, #FFF8E8)" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#6E3A06" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#F0A92E" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

export const SIGNS = {
  plus: sign('M32 15V49M15 32H49'),
  minus: sign('M16 32H48'),
  equals: sign('M17 21H47M17 43H47'),
};

const HAND_ART =
  '<path d="M25.4 32V12.6C25.4 9.6 27.4 7.4 30.2 7.4C33 7.4 35 9.6 35 12.6V26.6C36.6 25 40.4 25 42 27.6C44 26.2 47.6 26.8 48.8 29.6C51.8 28.8 55 31 55 34.6V42C55 51.6 48.6 58.6 39.4 58.6H35.6C30 58.6 26.4 56.4 23.2 52L12.6 38.4C11 36.2 11.4 33.4 13.4 31.8C15.4 30.2 18.2 30.6 20 32.6L25.4 38.4Z" fill="#FFE3C2" stroke="#5B3320" stroke-width="4" stroke-linejoin="round"/>' +
  line('M35 26.6V35M42 27.6V35.6M48.8 29.6V36.4', '#5B3320', 3.2);

export const HAND = picture(HAND_ART);

/** Little mark by the friend's head. Each mood has its own shape. */
export function moodMark(mood: MascotMood): string {
  switch (mood) {
    case 'cheering':
      return OBJECT_ICONS.star;
    case 'excited':
      return picture(line('M14 46L6 54M32 40V54M50 46L58 54', '#6E3A06', 10) + line('M14 46L6 54M32 40V54M50 46L58 54', '#FFCB2E', 5), '0 32 64 30');
    case 'eating':
      return picture(
        disc(20, 24, 8, '#D99A55', '#6E3A06', 3.4) + disc(42, 18, 5.4, '#D99A55', '#6E3A06', 3.2) + disc(44, 42, 7, '#D99A55', '#6E3A06', 3.4) + disc(24, 46, 4.6, '#D99A55', '#6E3A06', 3)
      );
    case 'oops':
      return picture(
        solid('M9.6 40.6L40.6 9.6C45.4 4.8 52.4 4.8 56 8.4C59.4 11.8 59.2 18.8 54.4 23.4L23.4 54.4C18.8 59.2 11.8 59.4 8.4 56C4.8 52.4 4.8 45.4 9.6 40.6Z', '#F7C79A', '#7C3F18') +
          solid('M21.4 28.8L28.8 21.4L42.6 35.2L35.2 42.6Z', '#FFF4E4', '#7C3F18') +
          disc(28.8, 29, 1.6, '#C98A5A') + disc(35.2, 35.2, 1.6, '#C98A5A') + disc(34.6, 28.6, 1.6, '#C98A5A') + disc(29, 35.2, 1.6, '#C98A5A')
      );
    case 'curious':
      return picture(
        line('M40 40L54 54', '#5B3320', 11) + line('M40 40L54 54', '#D99A55', 5.4) + disc(26, 26, 17, '#DDF3F7', '#5B3320', 5) + shine('M17 25C17.4 20.6 20.4 17.6 24.6 17', 4)
      );
    default:
      return '';
  }
}

export function dieSvg(): string {
  const pip = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="3.9" ry="4.2" fill="#2D6E5E"/>`;
  return picture(
    solid('M8 20L38 10L58 20V46L30 58L8 46Z', '#F3DCB2', '#6B4420', tone('M30 30L58 20V46L30 58Z', '#D9B27A'), tone('M8 20L38 10L58 20L30 30Z', '#FFF1D2')) +
      line('M8 20L30 30L58 20M30 30V58', '#6B4420', 2.6) +
      '<ellipse cx="33.6" cy="19.8" rx="4.6" ry="2.6" fill="#E5433D"/>' +
      pip(14, 30) + pip(24, 45.4) + pip(19, 38) +
      '<ellipse cx="37" cy="45" rx="3" ry="4.2" fill="#3A78B8"/><ellipse cx="51" cy="31.6" rx="3" ry="4.2" fill="#3A78B8"/>'
  );
}

/** Two bead towers. The hand points at the one to pick: the tall one, the short one, or both. */
export function compareCue(kind: 'more' | 'less' | 'equal'): string {
  const tower = (x: number, n: number, [color, ink]: readonly [string, string]) =>
    Array.from({ length: n }, (_, i) => disc(x, 53 - i * 11.4, 5.6, color, ink, 2.6)).join('');
  const tall = kind !== 'less';
  const red = ['#E8463C', '#84181C'] as const;
  const wood = ['#E6C79A', '#8A6A3C'] as const;
  const left = kind === 'equal' ? tower(26, 3, red) : tower(26, 4, tall ? red : wood);
  const right = kind === 'equal' ? tower(82, 3, red) : tower(82, 1, tall ? wood : red);
  const mark =
    kind === 'equal'
      ? line('M45 33H63M45 46H63', '#6E3A06', 11) + line('M45 33H63M45 46H63', '#F0A92E', 6)
      : at(tall ? 34 : 89, tall ? 46 : 68, HAND_ART, 0.56, -90);
  return picture(line('M10 61H98', '#8A6A3C', 4) + left + right + mark, '0 0 126 66');
}

/** Birch number tile for pictures; the playable ones are HTML buttons with the same look. */
function birchTile(x: number, y: number, size: number, digit: string, turn: number): string {
  const h = size / 2;
  return `<g transform="translate(${x} ${y}) rotate(${turn})">
    <rect x="${-h}" y="${-h + 9}" width="${size}" height="${size}" rx="13" fill="#6B4420"/>
    <rect x="${-h + 2.4}" y="${-h + 6}" width="${size - 4.8}" height="${size}" rx="11" fill="#E2BC83"/>
    <rect x="${-h}" y="${-h}" width="${size}" height="${size + 1}" rx="13" fill="#FBEBCB" stroke="#6B4420" stroke-width="3.2"/>
    <path d="M${-h + 6} ${-h + 16}C${-h * 0.3} ${-h + 11} ${h * 0.3} ${-h + 21} ${h - 5} ${-h + 15}M${-h + 6} ${h - 17}C${-h * 0.3} ${h - 11} ${h * 0.3} ${h - 23} ${h - 5} ${h - 15}" fill="none" stroke="#D9B27A" stroke-width="2.2"/>
    <rect x="${-h + 7}" y="${-h + 7}" width="${size - 14}" height="${size - 14}" rx="8" fill="none" stroke="#2D6E5E" stroke-width="2.6" stroke-opacity=".55"/>
    <text x="0" y="${size * 0.255}" text-anchor="middle" font-family="Fredoka, ui-rounded, sans-serif" font-size="${size * 0.74}" font-weight="700" fill="#24594C">${digit}</text>
  </g>`;
}

/** Hub card: the felt board with 1, 2, 3 to count and their birch tiles, drawn by the game's own toys. */
export function renderMathPlayCardArtSvg(): string {
  const toy = (kind: Parameters<typeof toyMarkup>[0], x: number, y: number, size: number, turn = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size / 64}) translate(-32 -32)">${toyMarkup(kind)}</g>`;
  return `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs><clipPath id="mpCard-clip"><rect width="360" height="220" rx="22"/></clipPath></defs>
    <g clip-path="url(#mpCard-clip)">
      <rect width="360" height="220" fill="#4E8C58"/>
      <path d="M-10 128C48 100 104 122 156 112C222 98 286 122 370 100V230H-10Z" fill="#5C9D63"/>
      <g fill="none" stroke="#FFFFFF" stroke-opacity=".13" stroke-width="2" stroke-linecap="round"><path d="M22 52l9 4M84 34l7-5M146 60l8 3M206 30l9 2M268 62l7-4M330 40l-8 5M52 98l8-3M116 96l-6 5M182 92l8 4M246 96l-7-4M314 92l8 3"/></g>
      <path d="M-10 172H370V230H-10Z" fill="#C98F52"/>
      <path d="M-10 172H370V181H-10Z" fill="#E8BE84"/>
      <path d="M-10 172H370" stroke="#6B4420" stroke-width="3"/>
      <path d="M12 200C80 194 140 206 210 199C270 193 320 204 352 198" fill="none" stroke="#A9713A" stroke-width="2.4"/>
      ${toy('duck', 64, 64, 74, -5)}
      ${toy('apple', 150, 54, 56, -8)}${toy('apple', 204, 72, 56, 9)}
      ${toy('star', 268, 40, 50, -8)}${toy('star', 318, 58, 50, 10)}${toy('star', 272, 88, 50, 4)}
      ${birchTile(64, 154, 74, '1', -6)}${birchTile(178, 156, 78, '2', 3)}${birchTile(294, 154, 74, '3', 7)}
    </g>
  </svg>`;
}

/** Birch fish for the pond answers: plain wood body, painted fins. */
export function fishTile(paint: string, edge: string): string {
  return `<svg class="mp-choice-art" viewBox="0 0 150 104" aria-hidden="true">
    <path d="M12 58C22 30 48 14 78 14C98 14 112 24 122 38C128 28 136 20 144 18C148 17 149 20 147.6 23.4C141 42 141 72 147.6 90C149 93.6 148 96 144 95C136 93 128 86 122 76C112 90 98 100 78 100C48 100 22 86 12 58Z" fill="#B98A50" stroke="#6B4420" stroke-width="3" stroke-linejoin="round"/>
    <path d="M56 17C60 4 80 1 96 6C94 12 94 16 97 21Z" fill="${paint}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M8 50C18 22 46 8 76 8C98 8 112 18 122 32C128 22 136 14 144 12C148 11 149 14 147.6 17.4C141 36 141 64 147.6 82C149 85.6 148 88 144 87C136 85 128 78 122 68C112 82 98 92 76 92C46 92 18 78 8 50Z" fill="var(--mp-birch)"/>
    <path d="M122 32C128 22 136 14 144 12C148 11 149 14 147.6 17.4C141 36 141 64 147.6 82C149 85.6 148 88 144 87C136 85 128 78 122 68C126 56 126 44 122 32Z" fill="${paint}"/>
    <path d="M40 18C64 28 96 22 116 26M20 70C48 62 84 82 114 74M30 84C52 78 80 90 98 84" fill="none" stroke="var(--mp-birch-dk)" stroke-width="2.2"/>
    <path d="M8 50C18 22 46 8 76 8C98 8 112 18 122 32C128 22 136 14 144 12C148 11 149 14 147.6 17.4C141 36 141 64 147.6 82C149 85.6 148 88 144 87C136 85 128 78 122 68C112 82 98 92 76 92C46 92 18 78 8 50Z" fill="none" stroke="#6B4420" stroke-width="3" stroke-linejoin="round"/>
    <path d="M122 32C126 44 126 56 122 68" fill="none" stroke="#6B4420" stroke-width="3"/>
    ${eye(28, 42, 5)}
    <path d="M14 60C18 63 24 63 28 60" fill="none" stroke="#6B4420" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

/** Building block for the number bridge answers: the same birch with a top and a side. */
export function blockTile(paint: string, edge: string): string {
  return `<svg class="mp-choice-art" viewBox="0 0 124 124" aria-hidden="true">
    <path d="M4 24L20 5H120L104 24Z" fill="${paint}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M104 24L120 5V100L104 120Z" fill="${paint}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M104 24L120 5V100L104 120Z" fill="#1D1420" fill-opacity=".2"/>
    <rect x="4" y="24" width="100" height="96" rx="4" fill="var(--mp-birch)" stroke="#6B4420" stroke-width="3"/>
    <path d="M8 38C36 32 66 46 100 38M8 106C40 98 70 114 100 106" fill="none" stroke="var(--mp-birch-dk)" stroke-width="2.2"/>
    <path d="M22 52h9M80 60h10M18 92h8M84 94h7" stroke="var(--mp-birch-mark)" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

/** Striped rays behind a right answer. */
export const RAYS = `<svg class="mp-rays" viewBox="-60 -60 120 120" aria-hidden="true"><path d="${Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  const p = (r: number, off: number) => `${(Math.cos(a + off) * r).toFixed(1)} ${(Math.sin(a + off) * r).toFixed(1)}`;
  return `M${p(30, -0.1)}L${p(59, -0.13)}L${p(59, 0.13)}L${p(30, 0.1)}Z`;
}).join('')}" fill="#FFCB2E" stroke="#7F5200" stroke-width="2" stroke-linejoin="round"/></svg>`;

/** Pencil scribble across an answer that is out of play. */
export const SCRIBBLE = `<svg class="mp-scribble" viewBox="0 0 100 100" aria-hidden="true"><path d="M14 70C30 34 38 30 34 58C32 76 46 40 56 32C64 26 52 62 56 68C60 72 74 40 86 28" fill="none" stroke="#8C2F2A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const EGG_D = 'M80 12C114 12 136 66 136 104C136 138 112 158 80 158C48 158 24 138 24 104C24 66 46 12 80 12Z';

/** Painted wooden egg in a straw nest. Every tap opens it further. */
export function surpriseEgg(taps: number): string {
  const crackOne = 'M24 92L42 80L54 98L70 82L82 100';
  const crackTwo = 'M82 100L98 80L112 98L124 82L136 94';
  const straw =
    'M8 166C22 146 44 152 60 160M152 166C138 146 116 152 100 160M20 178C44 158 70 170 96 164M140 178C116 160 92 172 64 166M4 158L28 172M156 158L132 172M44 150L58 172M116 150L102 172';
  return `<svg class="mp-egg-art" viewBox="0 0 160 196" aria-hidden="true">
    <ellipse cx="80" cy="184" rx="76" ry="10" fill="var(--mp-shade)"/>
    <path d="M6 150C20 138 140 138 154 150C154 176 124 188 80 188C36 188 6 176 6 150Z" fill="#A9783C" stroke="#5B3A1E" stroke-width="3"/>
    <g class="mp-egg-body">
      <path d="${EGG_D}" fill="#FFCB3F"/>
      <path d="M25 92C34 84 42 100 52 92C62 84 70 100 80 92C90 84 98 100 108 92C118 84 126 100 135 92L136 104C136 112 134.6 119 132 125C122 118 118 132 108 125C98 118 90 132 80 125C70 118 62 132 52 125C42 118 38 132 28 125C25.4 119 24 112 24 104Z" fill="#E46A8C"/>
      <path d="M38 52C48 44 56 58 66 51C76 44 84 58 94 51C104 44 112 58 122 52L128 68C118 62 112 74 102 68C92 62 88 74 80 68C72 62 66 74 56 68C46 62 40 74 32 68Z" fill="#4FB0C9"/>
      <g fill="#FFF6DC"><circle cx="52" cy="108" r="6"/><circle cx="80" cy="108" r="6"/><circle cx="108" cy="108" r="6"/></g>
      <path d="M110 24C128 46 136 80 136 104C136 138 112 158 80 158C116 140 126 78 110 24Z" fill="#5B2A06" fill-opacity=".16"/>
      <path d="M44 58C48 44 56 32 66 26" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/>
      <path d="${EGG_D}" fill="none" stroke="#7F4A06" stroke-width="4"/>
      ${taps >= 1 ? line(crackOne, '#4A2A0A', 6.4) : ''}
      ${taps >= 2 ? `${line(crackTwo, '#4A2A0A', 6.4)}<path d="M24 92L42 80L54 98L70 82L82 100L98 80L112 98L124 82L136 94L134 84L124 72L112 88L98 70L82 90L70 72L54 88L42 70L26 82Z" fill="#FFF3B8"/>` : ''}
    </g>
    <path d="${straw}" fill="none" stroke="#5B3A1E" stroke-width="9" stroke-linecap="round"/>
    <path d="${straw}" fill="none" stroke="#E9BE74" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
}

/** Wooden bead with a hole through it, on the progress rail. */
export const BEAD = picture(
  `${disc(32, 32, 26, '#5AAE61', '#1F4D2A', 4)}${tone('M47 12C54 18 58 24.6 58 32C58 46.4 46.4 58 32 58C46 50 52 32 47 12Z', '#458F4D')}${shine('M15 30C15.6 22.4 20.4 17 27 15.6', 4.4)}<g transform="translate(17.6 17) scale(.45)">${toyArt('star')}</g>`
);
