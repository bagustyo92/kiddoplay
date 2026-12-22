import { CROWN, foodShapes, HEART, HEART_D, PLANET, POWER_SHAPES, SHOE, STAR, STAR_D, TROPHY } from './props';
import { BOX, mix, objectSvg, shapesToSvg, type Shape } from './shapes';
import { drawSnake, HAT_ART, HEAD_D, posedSnake, wavePoints } from './snakeArt';
import { SvgPen } from './svgPen';
import type { SnakeHat, SnakeSkin, Vec2, WorldId } from './types';
import { getHatById, getSkinById, RIVAL_SKINS } from './wardrobe';

const control = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;

/** Controls are one solid silhouette in currentColor, so they follow the button in both themes. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.7 3.9a2 2 0 0 1 2.6 0L29 14.2c1.2 1.1.5 3-1.1 3H26V26a2.4 2.4 0 0 1-2.4 2.4H19.4V20.6a1 1 0 0 0-1-1h-4.8a1 1 0 0 0-1 1v7.8H8.4A2.4 2.4 0 0 1 6 26V17.2H4.1c-1.6 0-2.3-1.9-1.1-3Z" fill="currentColor"/>'
  ),
  map: control(
    '<path d="M3 8.4 11 4.8l10 3.4 8-3.4v18.8l-8 3.6-10-3.4-8 3.4Z" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M7.4 20.6C9 15.4 13 21 15.6 16.4S20 13 24.6 11.6" fill="none" stroke="var(--sj-surface)" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="0.2 4.2"/><path d="m21.8 8.8 5 5m0-5-5 5" stroke="var(--sj-surface)" stroke-width="2.4" stroke-linecap="round"/>'
  ),
  soundOn: control(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="M22.4 12.2a5.6 5.6 0 0 1 0 7.6M25.8 8.4a11 11 0 0 1 0 15.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  ),
  soundOff: control(
    '<path d="M4 12.2h5.2l7-6.2c.9-.8 2.2-.2 2.2 1v18c0 1.2-1.3 1.8-2.2 1l-7-6.2H4a1.6 1.6 0 0 1-1.6-1.6v-4.4A1.6 1.6 0 0 1 4 12.2Z" fill="currentColor"/><path d="m22.6 12.4 7.2 7.2m0-7.2-7.2 7.2" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'
  ),
  gear: control(
    '<path d="M16 2.8v5M16 24.2v5M2.8 16h5M24.2 16h5M6.7 6.7l3.5 3.5M21.8 21.8l3.5 3.5M25.3 6.7l-3.5 3.5M10.2 21.8l-3.5 3.5" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><circle cx="16" cy="16" r="6.8" fill="none" stroke="currentColor" stroke-width="5"/>'
  ),
  replay: control(
    '<path d="M25.6 18.2A10 10 0 1 1 22.2 8.4" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M27.8 4.2v9.4a1 1 0 0 1-1.2 1l-8.6-2.2a1 1 0 0 1-.4-1.7l7.2-7.2a1.8 1.8 0 0 1 3 .7Z" fill="currentColor"/>'
  ),
  play: control(
    '<path d="M8 6.2c0-1.8 2-2.9 3.5-1.9l14.3 9.5a2.6 2.6 0 0 1 0 4.4L11.5 27.7C10 28.7 8 27.6 8 25.8Z" fill="currentColor"/>'
  ),
  check: control(
    '<path d="m5.6 17.2 7 7L26.8 8.6" fill="none" stroke="currentColor" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/>'
  ),
  close: control(
    '<path d="m7.6 7.6 16.8 16.8m0-16.8L7.6 24.4" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  unlock: control(
    '<path d="M9.6 14.4V8.6a6.2 6.2 0 0 1 11.8-2.7" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--sj-surface)" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  lock: control(
    '<path d="M9.6 14.4V10a6.4 6.4 0 0 1 12.8 0v4.4" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round"/><path d="M7.8 13.4h16.4A2.8 2.8 0 0 1 27 16.2v9.6a2.8 2.8 0 0 1-2.8 2.8H7.8A2.8 2.8 0 0 1 5 25.8v-9.6a2.8 2.8 0 0 1 2.8-2.8Z" fill="currentColor"/><path d="M16 19.2v3.6" stroke="var(--sj-keyhole, var(--sj-surface))" stroke-width="3.6" stroke-linecap="round"/>'
  ),
};

const hollow = (d: string) =>
  `<svg viewBox="0 0 ${BOX} ${BOX}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round"/></svg>`;

/** Things the child already knows: painted objects, same art as on the playfield. */
export const OBJECT_ICONS = {
  star: objectSvg(STAR),
  starHollow: hollow(STAR_D),
  heart: objectSvg(HEART),
  heartHollow: hollow(HEART_D),
  trophy: objectSvg(TROPHY),
  crown: objectSvg(CROWN),
  shoe: objectSvg(SHOE),
  speed: objectSvg(POWER_SHAPES.speed),
  magnet: objectSvg(POWER_SHAPES.magnet),
  shield: objectSvg(POWER_SHAPES.shield),
  hat: `<svg viewBox="-1.2 -1.4 2.4 1.5" aria-hidden="true">${shapesToSvg(HAT_ART.sunhat)}</svg>`,
};

const EMBLEM: Record<WorldId, readonly Shape[]> = {
  meadow: foodShapes('apple', ''),
  beach: foodShapes('watermelon', ''),
  jungle: foodShapes('banana', ''),
  space: PLANET,
};

export function worldEmblemSvg(world: WorldId): string {
  return objectSvg(EMBLEM[world]);
}

const LEAF_D =
  'M14 104C-2 58 30 8 106 12C112 78 70 124 14 104Z';
const LEAF_VEINS_D = 'M14 104C34 78 62 48 92 26M42 74C40 62 42 52 46 44M58 57C70 58 80 56 88 52M34 84C48 90 60 88 70 82';
const BUD_D =
  'M60 108C36 102 28 72 42 46C48 34 54 26 60 14C66 26 72 34 78 46C92 72 84 102 60 108Z';
const BUD_FOLDS_D = 'M60 14C50 44 50 78 60 108M42 88C49 93 55 100 60 108C65 100 71 93 78 88';

/** Stage node: an open leaf once playable, a closed bud while locked. */
export function leafNodeSvg(open: boolean): string {
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><path class="sj-leaf-shape" d="${open ? LEAF_D : BUD_D}"/><path class="sj-leaf-vein" d="${open ? LEAF_VEINS_D : BUD_FOLDS_D}"/></svg>`;
}

export const LAUREL_SVG = `<svg viewBox="0 0 28 60" aria-hidden="true"><path d="M24 57C10 48 5 32 10 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M10 8C4 6 2 1.5 2.6 0C8 0 11 3 10 8ZM8.6 20C2 20 0 15 0 12.5C5 11.5 8.6 14.5 8.6 20ZM8.8 32C2.5 33.5 0 29.5-.5 27C4 24.5 8 27 8.8 32ZM12 43C6 46 2.5 43 1.5 40.5C5 37 10 38 12 43ZM10.5 14C10 8 14 5 17 5C18.5 9.5 15.5 13 10.5 14ZM9.5 26C10 20 14.5 18.5 17.5 19C18 24 14.5 27 9.5 26ZM11 38C12.5 32.5 17 31.5 20 32.5C19.5 37.5 16 39.5 11 38ZM16 49C18.5 44 23 43.5 26 45C24.5 49.5 21 51 16 49Z" fill="currentColor"/></svg>`;

/** Small snake face in one body colour, for the top-3 board. */
export function snakeFaceSvg(color: string): string {
  const edge = mix(color, '#101a14', 0.62);
  return `<svg viewBox="-1.3 -1.3 2.6 2.6" aria-hidden="true"><g transform="rotate(90)"><path d="${HEAD_D}" fill="${color}" stroke="${edge}" stroke-width="0.18"/></g><g fill="#fff" stroke="${edge}" stroke-width="0.12"><circle cx="-0.45" cy="0.02" r="0.36"/><circle cx="0.45" cy="0.02" r="0.36"/></g><g fill="#1b2430"><circle cx="-0.42" cy="0.1" r="0.18"/><circle cx="0.42" cy="0.1" r="0.18"/></g></svg>`;
}

interface SnakePose {
  points: Vec2[];
  radius: number;
  angle: number;
  happy?: boolean;
  open?: number;
}

function snakeMarkup(skin: SnakeSkin, hat: SnakeHat, pose: SnakePose, id = ''): string {
  const pen = new SvgPen();
  const snake = posedSnake(skin, hat, pose.points, pose.radius, pose.angle);
  if (id) snake.id = id;
  snake.happyTimer = pose.happy ? 1 : 0;
  snake.mouthOpen = pose.open ?? 0;
  drawSnake(pen as unknown as CanvasRenderingContext2D, snake, {
    time: 0,
    dark: false,
    calm: true,
    threat: null,
  });
  return pen.markup;
}

/** Square viewBox that holds the whole pose with a little air. */
function frameOf({ points, radius }: SnakePose): string {
  const xs = points.map((pt) => pt.x);
  const ys = points.map((pt) => pt.y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const side = Math.max(right - left, bottom - top) + radius * 2.5;
  return [(left + right - side) / 2, (top + bottom - side) / 2, side, side].map(Math.round).join(' ');
}

const pictures = new Map<string, string>();

/** Small still pictures of the player's snake: whole body, or head and neck for hats. */
export function snakePictureSvg(skin: SnakeSkin, hat: SnakeHat, kind: 'whole' | 'head', happy = false): string {
  const key = `${skin.id} ${hat.id} ${kind} ${happy}`;
  let svg = pictures.get(key);
  if (!svg) {
    const whole = kind === 'whole';
    // Drawn at the size of a grown snake, so the outline keeps its in-game weight.
    const pose: SnakePose = whole
      ? { points: wavePoints(0, 0, 30, 13, -0.4, 1.1, 0.2, 0.42), radius: 30, angle: -0.4, happy }
      : { points: wavePoints(96, 100, 54, 5, Math.PI / 2, 0.1), radius: 54, angle: Math.PI / 2, happy };
    const box = whole ? frameOf(pose) : '0 0 192 192';
    svg = `<svg viewBox="${box}" aria-hidden="true">${snakeMarkup(skin, hat, pose)}</svg>`;
    pictures.set(key, svg);
  }
  return svg;
}

let cardArt = '';

/** Hub card: the hero snake chasing an apple through the meadow, drawn by the game's own code. */
export function renderSnakeCardArtSvg(): string {
  if (cardArt) return cardArt;
  const hero: Vec2[] = [];
  const step = 25 * 0.62;
  let x = 232;
  let y = 92;
  let a = Math.PI - 0.16;
  hero.push({ x, y });
  for (let i = 1; i < 25; i++) {
    a += i < 4 ? -0.1 : i < 12 ? -0.42 * Math.sin(((i - 3) / 9) * Math.PI) : 0.34 * Math.sin(((i - 11) / 14) * Math.PI);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    hero.push({ x, y });
  }
  const place = (shapes: readonly Shape[], px: number, py: number, k: number) =>
    `<g transform="translate(${px} ${py}) scale(${k})">${shapesToSvg(shapes)}</g>`;
  const tuft = (px: number, py: number) =>
    `<path d="M${px} ${py}q-2-9-8-13q9 2 11 10q0-11 3-18q4 8 3 18q3-8 11-10q-7 5-8 13Z" fill="#93c266"/>`;
  const daisy = (px: number, py: number, petal: string) =>
    `<g transform="translate(${px} ${py})"><path d="M0-9a4 4 0 0 1 4 5a4 4 0 0 1 5 4a4 4 0 0 1-5 4a4 4 0 0 1-4 5a4 4 0 0 1-4-5a4 4 0 0 1-5-4a4 4 0 0 1 5-4a4 4 0 0 1 4-5Z" fill="${petal}"/><circle r="3.2" fill="#f2b33d"/></g>`;
  cardArt = `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>
      <clipPath id="sjCard-clip"><rect width="360" height="220" rx="28"/></clipPath>
      <linearGradient id="sjCard-ground" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#e4f5c5"/>
        <stop offset="1" stop-color="#cbe59d"/>
      </linearGradient>
    </defs>
    <g clip-path="url(#sjCard-clip)">
      <rect width="360" height="220" fill="url(#sjCard-ground)"/>
      <path d="M0 0H360V20C330 30 318 18 292 24C262 32 246 16 214 22C186 28 170 16 140 22C112 28 96 16 66 24C40 30 22 20 0 26Z" fill="#5f9f49"/>
      <path d="M0 26C22 20 40 30 66 24C96 16 112 28 140 22C170 16 186 28 214 22C246 16 262 32 292 24C318 18 330 30 360 20" fill="none" stroke="#427d35" stroke-width="4"/>
      ${tuft(44, 74)}${tuft(318, 196)}${tuft(196, 204)}${tuft(150, 62)}
      ${daisy(24, 104, '#ffffff')}${daisy(338, 66, '#ffd3e2')}${daisy(116, 204, '#fff0a8')}${daisy(262, 188, '#ffffff')}
      ${snakeMarkup(RIVAL_SKINS[0], getHatById('none'), { points: wavePoints(306, 158, 14, 9, -2.5, 0.8, 1), radius: 14, angle: -2.5 }, 'card-rival')}
      ${snakeMarkup(getSkinById('sunny'), getHatById('crown'), { points: hero, radius: 25, angle: 0.16, open: 0.9 }, 'card-hero')}
      ${place(foodShapes('apple', ''), 276, 56, 1.12)}
      ${place(foodShapes('berry', ''), 60, 38, 0.72)}
    </g>
  </svg>`;
  return cardArt;
}
