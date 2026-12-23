import { ghostShapes, jellyFigure, type FaceMood } from './jellyArt';
import { CROWN, CUPCAKE, EMBLEMS, HAND, PIPING_BAG, POPPER, RAINBOW, SPEED_ANIMALS, STAR, STAR_D, timerShapes } from './props';
import { BOX, objectSvg, placeSvg, roundRect, shapesToSvg, type Shape } from './shapes';
import { caseShapes, scallopRect, trayShapes, TRAY_LIGHT } from './tray';
import type { CellCoord, JellyBlocksMode, JellyColorId, SpeedPreset } from './types';

const control = (inner: string) => `<svg viewBox="0 0 32 32" aria-hidden="true">${inner}</svg>`;

const ARROW_LEFT =
  '<path d="M14.2 5.6C16 4 18.4 5 18.4 7.4V11.4H25.4A3.4 3.4 0 0 1 28.8 14.8V17.2A3.4 3.4 0 0 1 25.4 20.6H18.4V24.6C18.4 27 16 28 14.2 26.4L4.4 17.8A2.4 2.4 0 0 1 4.4 14.2Z" fill="currentColor"/>';

/** Controls are one solid silhouette in currentColor, so they follow the button in both themes. */
export const CONTROL_ICONS = {
  home: control(
    '<path d="M14.4 4.2a2.4 2.4 0 0 1 3.2 0L28.4 13.6c1.6 1.4.6 4-1.5 4H26v7.6a3 3 0 0 1-3 3h-3.4v-6.8a2 2 0 0 0-2-2h-3.2a2 2 0 0 0-2 2v6.8H9a3 3 0 0 1-3-3v-7.6h-.9c-2.1 0-3.1-2.6-1.5-4Z" fill="currentColor"/>'
  ),
  back: control(ARROW_LEFT),
  left: control(ARROW_LEFT),
  right: control(`<g transform="matrix(-1 0 0 1 32 0)">${ARROW_LEFT}</g>`),
  rotate: control(
    '<path d="M26.6 17A10.8 10.8 0 1 1 22.6 7.6" fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round"/><path d="M28.2 3.6v8.6a1.8 1.8 0 0 1-2.2 1.7l-8.3-2.2a1.5 1.5 0 0 1-.7-2.5l6.3-6.4a2.9 2.9 0 0 1 4.9.8Z" fill="currentColor"/><path d="M11.4 12.6h5.4a1.6 1.6 0 0 1 1.6 1.6v2.6h1.4a1.6 1.6 0 0 1 1.6 1.6v2.4a1.6 1.6 0 0 1-1.6 1.6h-8.4a1.6 1.6 0 0 1-1.6-1.6v-6.6a1.6 1.6 0 0 1 1.6-1.6Z" fill="currentColor"/>'
  ),
  drop: control(
    '<path d="M12.2 5.6A2.8 2.8 0 0 1 15 2.8h2a2.8 2.8 0 0 1 2.8 2.8v6.2h3.6c2.4 0 3.4 2.6 1.8 4.2l-7.4 6.6a2.7 2.7 0 0 1-3.6 0L6.8 16c-1.6-1.6-.6-4.2 1.8-4.2h3.6Z" fill="currentColor"/><path d="M4.6 23.6v2.4a2.6 2.6 0 0 0 2.6 2.6h17.6a2.6 2.6 0 0 0 2.6-2.6v-2.4" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  play: control(
    '<path d="M8 6.6c0-2.4 2.6-3.8 4.6-2.5l13.2 8.8c1.9 1.3 1.9 4.1 0 5.4l-13.2 9.5C10.6 29.2 8 27.8 8 25.4Z" fill="currentColor"/>'
  ),
  replay: control(
    '<path d="M26 18.2A10.4 10.4 0 1 1 22.4 8" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M28.4 3.6v9.4a1.8 1.8 0 0 1-2.2 1.7l-9-2.3a1.5 1.5 0 0 1-.7-2.5l6.9-7.1a2.9 2.9 0 0 1 5 .8Z" fill="currentColor"/>'
  ),
  soundOn: control(
    '<path d="M4.6 11.6H9l6.4-5.7c1.2-1 3-.2 3 1.4v17.4c0 1.6-1.8 2.4-3 1.4L9 20.4H4.6a2.2 2.2 0 0 1-2.2-2.2v-4.4a2.2 2.2 0 0 1 2.2-2.2Z" fill="currentColor"/><path d="M22.6 12.2a5.6 5.6 0 0 1 0 7.6M26 8.4a11 11 0 0 1 0 15.2" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>'
  ),
  soundOff: control(
    '<path d="M4.6 11.6H9l6.4-5.7c1.2-1 3-.2 3 1.4v17.4c0 1.6-1.8 2.4-3 1.4L9 20.4H4.6a2.2 2.2 0 0 1-2.2-2.2v-4.4a2.2 2.2 0 0 1 2.2-2.2Z" fill="currentColor"/><path d="m22.8 12.6 6.8 6.8m0-6.8-6.8 6.8" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>'
  ),
  gear: control(
    '<path d="M16 3.6v4M16 24.4v4M3.6 16h4M24.4 16h4M7.2 7.2l3 3M21.8 21.8l3 3M24.8 7.2l-3 3M10.2 21.8l-3 3" stroke="currentColor" stroke-width="5.4" stroke-linecap="round"/><circle cx="16" cy="16" r="6.8" fill="none" stroke="currentColor" stroke-width="5"/>'
  ),
};

/** Painted objects, the same drawings as on the tray. */
export const OBJECT_ICONS = {
  star: objectSvg(STAR),
  starHollow: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${STAR_D}" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/></svg>`,
  crown: objectSvg(CROWN),
  rainbow: objectSvg(RAINBOW),
  snow: objectSvg(EMBLEMS.snow),
  hand: objectSvg(HAND),
};

const speedIcons = {
  slow: objectSvg(SPEED_ANIMALS.slow, 64),
  medium: objectSvg(SPEED_ANIMALS.medium, 64),
  fast: objectSvg(SPEED_ANIMALS.fast, 64),
};

export const speedSvg = (speed: SpeedPreset): string => speedIcons[speed];

/** `share` of the dial is filled. */
export const timerSvg = (share: number): string => objectSvg(timerShapes(share));

const cells = (picture: string): CellCoord[] =>
  picture.split('/').flatMap((row, r) => [...row].flatMap((mark, c) => (mark === '#' ? [{ r, c }] : [])));

const jelly = (picture: string, color: JellyColorId, col: number, row: number, k: number, mood: FaceMood = 'idle'): string =>
  placeSvg(jellyFigure(cells(picture), color, mood), col * BOX * k, row * BOX * k, k);

const T = '###/.#.';
const GRAPE_T = jellyFigure(cells(T), 'grape', 'excited');

/** Falling game: a piece drops down the tall tray into the gap that fits it. */
function fallingScene(): string {
  const cell = 25;
  const k = cell / BOX;
  const board = { x: 67.5, y: 42, w: cell * 5, h: cell * 6 };
  return `<svg viewBox="0 0 260 214" aria-hidden="true">
    ${shapesToSvg(trayShapes(board, 6, 5, 17, TRAY_LIGHT))}
    <g transform="translate(${board.x} ${board.y})">
      ${jelly('##/##', 'lemon', 0, 4, k, 'cheer')}${jelly('#', 'strawberry', 0, 3, k)}${jelly('.#/.#/##', 'sky', 3, 3, k)}
      ${placeSvg(ghostShapes(cells('.#./###').map((p) => ({ r: 1 - p.r, c: p.c })), 'grape', false), 1 * cell, 3 * cell, k)}
      <path d="M${cell * 1.5} -38V-28M${cell * 2.5} -40V-28M${cell * 3.5} -38V-28" stroke="#9a63ea" stroke-width="4.6" stroke-linecap="round"/>
    </g>
  </svg>
  <svg class="jb-scene-faller" viewBox="0 0 260 214" aria-hidden="true">${placeSvg(GRAPE_T, board.x + cell, board.y, k)}</svg>`;
}

/** Placement game: a hand carries a piece from its paper case to a free spot. */
function placementScene(): string {
  const cell = 27;
  const k = cell / BOX;
  const board = { x: 24, y: 40, w: cell * 5, h: cell * 5 };
  const slot = (i: number) => ({ x: 188, y: 18 + i * 62, w: 62, h: 56 });
  const inCase = (picture: string, color: JellyColorId, i: number, size: number) => {
    const spot = cells(picture);
    const w = (Math.max(...spot.map((p) => p.c)) + 1) * size;
    const h = (Math.max(...spot.map((p) => p.r)) + 1) * size;
    const s = slot(i);
    return placeSvg(jellyFigure(spot, color), s.x + (s.w - w) / 2, s.y + (s.h - h) / 2, size / BOX);
  };
  return `<svg viewBox="0 0 260 214" aria-hidden="true">
    ${shapesToSvg(trayShapes(board, 5, 5, 17, TRAY_LIGHT))}
    <g transform="translate(${board.x} ${board.y})">
      ${jelly('#./##', 'mint', 0, 0, k)}${jelly('###', 'tangerine', 0, 4, k)}${jelly('##', 'strawberry', 3, 4, k, 'cheer')}${jelly('#/#', 'sky', 4, 0, k)}
      ${placeSvg(ghostShapes(cells('##/##'), 'lemon', false), cell, 2 * cell, k)}
    </g>
    ${[0, 1, 2].map((i) => shapesToSvg(caseShapes(slot(i), TRAY_LIGHT))).join('')}
    ${inCase(T, 'grape', 0, 13)}${inCase('####', 'sky', 2, 10)}
  </svg>
  <svg class="jb-scene-carry" viewBox="0 0 260 214" aria-hidden="true">
    ${placeSvg(jellyFigure(cells('##/##'), 'lemon', 'excited'), board.x + cell, board.y + 2 * cell, k)}
    ${placeSvg(HAND, board.x + cell * 2 - 20.6 * 1.05, board.y + cell * 3 - 47 * 1.05, 1.05)}
  </svg>`;
}

const scenes = new Map<JellyBlocksMode, string>();

export function modeSceneSvg(mode: JellyBlocksMode): string {
  let scene = scenes.get(mode);
  if (!scene) {
    scene = mode === 'falling' ? fallingScene() : placementScene();
    scenes.set(mode, scene);
  }
  return scene;
}

const STAND: Shape[] = [
  { d: 'M108 128H132L140 156H100Z', fill: '#f3dfd8', stroke: '#a4708a', width: 3 },
  { d: roundRect(78, 152, 84, 12, 6), fill: '#fffaf3', stroke: '#a4708a', width: 3 },
  { d: scallopRect({ x: 32, y: 112, w: 176, h: 18 }, 16), fill: '#fffaf3', stroke: '#a4708a', width: 3 },
];

/** Result card: the jelly friends cheer on a cake stand. A timer joins when the time ran out. */
export function resultSceneSvg(timeUp: boolean): string {
  const k = 0.64;
  const step = BOX * k;
  const friends = timeUp
    ? jelly('#./##', 'mint', 1.32, 1, k, 'cheer') + jelly('##/##', 'lemon', 3.34, 1, k, 'cheer') + placeSvg(timerShapes(1), 5.4 * step, step * 1.42, 1)
    : jelly('####', 'sky', 1.9, 2, k, 'cheer') + jelly('##/##', 'lemon', 1.9, 0, k, 'cheer') + jelly('.#/##', 'strawberry', 3.9, 0, k, 'cheer');
  return `<svg viewBox="-24 4 288 164" aria-hidden="true">
    ${placeSvg(POPPER, 212, 56, 1)}<g transform="matrix(-1 0 0 1 240 0)">${placeSvg(POPPER, 212, 56, 1)}</g>
    ${shapesToSvg(STAND)}
    <g transform="translate(0 ${114 - step * 3})">${friends}</g>
  </svg>`;
}

let cardArt = '';

/** Hub card: the grape piece drops into a cake tray, drawn by the game's own art code. */
export function renderJellyBlocksCardArtSvg(): string {
  if (cardArt) return cardArt;
  const cell = 41;
  const k = cell / BOX;
  const board = { x: 36, y: 122, w: cell * 7, h: cell * 2 };
  const crumb = (x: number, y: number, color: string, lean: number) =>
    `<path d="M${x} ${y}l${lean} 6" stroke="${color}" stroke-width="5.4" stroke-linecap="round"/>`;
  cardArt = `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs><clipPath id="jbCard-clip"><rect width="360" height="220" rx="28"/></clipPath></defs>
    <g clip-path="url(#jbCard-clip)">
      <rect width="360" height="220" fill="#ffdbe5"/>
      <path d="M-20 60C30 10 90 40 150 14C220 -16 300 10 380 60V-20H-20ZM-20 150C40 120 60 190 130 180C220 168 300 120 380 150V240H-20Z" fill="#ffecee"/>
      <path d="${scallopRect({ x: -10, y: -30, w: 380, h: 44 }, 30)}" fill="#fffaf3" stroke="#a4708a" stroke-width="2.6"/>
      ${crumb(118, 42, '#5fb9f0', 5)}${crumb(262, 34, '#5fd39a', -5)}${crumb(100, 84, '#ffc93c', -4)}${crumb(254, 88, '#bb95fb', 6)}${crumb(16, 96, '#5fd39a', 5)}
      ${placeSvg(CUPCAKE, 14, 22, 1.62, -6)}
      ${placeSvg(PIPING_BAG, 296, 14, 1.62, 22)}
      ${shapesToSvg(trayShapes(board, 2, 7, 20, TRAY_LIGHT))}
      <g transform="translate(${board.x} ${board.y})">
        ${placeSvg(ghostShapes(cells(T), 'grape', false), 2 * cell, 0, k)}
        ${jelly('##/##', 'lemon', 0, 0, k, 'cheer')}${jelly('#', 'strawberry', 2, 1, k)}${jelly('.#/##', 'mint', 4, 0, k)}${jelly('#/#', 'sky', 6, 0, k)}
      </g>
      <path d="M137 24V38M180 18V38M223 24V38" stroke="#7a3fd1" stroke-width="5" stroke-linecap="round"/>
      ${placeSvg(GRAPE_T, 2 * cell + board.x - 6, 44, k * 1.08, -3)}
    </g>
  </svg>`;
  return cardArt;
}
