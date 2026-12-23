import { at, box, disc, line, shine, solid, tone } from './draw';
import {
  abacus,
  backpack,
  blockStack,
  books,
  chalk,
  chalkJar,
  cylinders,
  engine,
  eraser,
  fishBowl,
  fishNet,
  globe,
  paperBoat,
  pencilCup,
  pillar,
  pinkTower,
  pottedPlant,
  rails,
  sillPlant,
  wagon,
  wallClock,
  wateringCan,
  weights,
} from './props';
import type { MathWorldId } from './types';

/**
 * Six corners of one classroom, each 480 by 320 with the same wall, skirting and floor heights, so
 * neighbours join up into one room. `CORNER_SLOTS` is where the five stage tiles stand in that corner.
 */
export const CORNER_W = 480;
export const CORNER_H = 320;
const TILE_H = 76;

/** Middle of a tile's bottom edge, and how far it leans. */
interface Slot {
  x: number;
  y: number;
  turn?: number;
}

const WOOD = 'var(--mp-wood)';
const WOOD_LT = 'var(--mp-wood-lt)';
const WOOD_DK = 'var(--mp-wood-dk)';
const WOOD_INK = 'var(--mp-wood-ink)';
const INK = 'var(--mp-room-ink)';

const COLUMNS = [76, 158, 240, 322, 404] as const;

/** Height of the seesaw plank's top edge at x. */
const plankY = (x: number) => 270 - (x - 30) * 0.158;
/** Rail height under the little train. */
const railY = (x: number) => 285 + Math.sin(x / 62) * 5;
const TRAIN_X = [134, 208, 282, 356, 430] as const;

export const CORNER_SLOTS: Record<MathWorldId, readonly Slot[]> = {
  1: COLUMNS.map((x) => ({ x, y: 206 })),
  2: COLUMNS.map((x) => ({ x, y: plankY(x) - 3, turn: -9 })),
  3: TRAIN_X.map((x) => ({ x, y: railY(x) - 23 })),
  4: COLUMNS.map((x, i) => ({ x, y: i % 2 ? 158 : 178, turn: i % 2 ? 4 : -4 })),
  5: [
    { x: 70, y: 222, turn: -9 },
    { x: 153, y: 196, turn: -5 },
    { x: 240, y: 186 },
    { x: 327, y: 196, turn: 5 },
    { x: 410, y: 222, turn: 9 },
  ],
  6: COLUMNS.map((x, i) => ({ x, y: i % 2 ? 164 : 206, turn: i % 2 ? 3 : -3 })),
};

const shadow = (x: number, y: number, rx: number, ry = 7) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="var(--mp-shade)"/>`;

function windowCorner(open: number): string {
  const pane = (x: number, w: number) => `M${x} 70H${x + w}V192H${x}Z`;
  return (
    box(70, 58, 340, 146, 8, WOOD, WOOD_INK) +
    tone(`${pane(82, 152)}${pane(246, 152)}`, 'var(--mp-sky)') +
    '<g class="mp-day">' +
    disc(352, 100, 17, '#FFD35C') +
    tone('M112 112C106 112 102 108 103 103C104 98 109 96 113 98C115 91 126 89 130 96C137 93 144 98 143 104C146 111 140 113 136 112Z', '#FFFFFF', 0.9) +
    '</g><g class="mp-night">' +
    tone('M352 82A20 20 0 1 0 370 112A16 16 0 1 1 352 82Z', '#FFE79A') +
    tone('M112 90l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM190 112l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6ZM284 88l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6Z', '#FFF6D0') +
    '</g>' +
    tone('M82 158C112 138 150 146 176 156C200 146 220 148 234 154V192H82ZM246 150C280 132 322 140 350 156C370 146 386 146 398 150V192H246Z', 'var(--mp-hill)') +
    tone('M82 176C124 162 180 168 234 178V192H82ZM246 176C296 160 350 166 398 178V192H246Z', 'var(--mp-hill-lo)') +
    `<path d="${pane(82, 152)}${pane(246, 152)}" fill="none" stroke="${WOOD_INK}" stroke-width="2.4"/>` +
    solid('M58 56H112C108 98 98 140 74 178C68 182 62 180 58 176Z', '#F4C04A', '#7F5200', line('M72 60C74 102 72 136 64 166M92 60C92 98 86 124 76 150', '#D99A1C', 3)) +
    solid('M422 56H368C372 98 382 140 406 178C412 182 418 180 422 176Z', '#F4C04A', '#7F5200', line('M408 60C406 102 408 136 416 166M388 60C388 98 394 124 404 150', '#D99A1C', 3)) +
    line('M44 54H436', WOOD_INK, 9) +
    line('M44 54H436', WOOD_LT, 4.4) +
    disc(42, 54, 6, WOOD, WOOD_INK) +
    disc(438, 54, 6, WOOD, WOOD_INK) +
    COLUMNS.map((x, i) => at(x, 206 - TILE_H + 6, sillPlant(i + 1, i < open))).join('') +
    solid('M64 214L74 214L80 236H70ZM416 214L406 214L400 236H410Z', WOOD_DK, WOOD_INK) +
    box(24, 203, 432, 15, 4, WOOD_LT, WOOD_INK) +
    tone('M27 211H453V214.4C453 215.6 452 216.6 450.8 216.6H29.2C28 216.6 27 215.6 27 214.4Z', WOOD_DK) +
    shadow(240, 298, 74) +
    at(218, 300, wateringCan(), 0.98) +
    at(292, 300, solid('M-19-30H19L15-3C14.8-1 13.4 0 11.6 0H-11.6C-13.4 0-14.8-1-15-3Z', '#D9703F', '#7A3214', tone('M7-30H19L15-3C14.8-1 13.4 0 11.6 0H4Z', '#BD5829')) + solid('M-22-38H22V-29H-22Z', '#E88552', '#7A3214'), 0.92)
  );
}

function seesawCorner(): string {
  return (
    box(252, 112, 208, 11, 3, WOOD_LT, WOOD_INK) +
    solid('M272 123H284L276 140ZM440 123H428L436 140Z', WOOD_DK, WOOD_INK) +
    at(316, 112, cylinders(), 0.86) +
    at(420, 112, weights(), 0.92) +
    box(34, 74, 128, 96, 5, WOOD, WOOD_INK) +
    box(43, 83, 110, 78, 2, 'var(--mp-paper)', WOOD_INK, 2) +
    line('M98 106V148M80 150H116', '#4A6B78', 5) +
    line('M62 114L134 100', '#4A6B78', 5) +
    solid('M48 128H78C77 137 71 141 63 141C55 141 49 137 48 128Z', '#EE7B62', '#7A2A1C') +
    solid('M118 114H148C147 123 141 127 133 127C125 127 119 123 118 114Z', '#5AAE61', '#1F4D2A') +
    line('M62 114L50 127M62 114L76 127M134 100L120 113M134 100L146 113', '#4A6B78', 2) +
    disc(57, 122, 5, '#FFC83D', '#7F5200', 2) +
    disc(68, 121, 5, '#FFC83D', '#7F5200', 2) +
    disc(133, 108, 5, '#FFC83D', '#7F5200', 2) +
    shadow(240, 302, 46) +
    shadow(400, 302, 40) +
    solid('M240 224L278 300H202Z', '#E5943A', '#7A4210', tone('M240 224L278 300H246Z', '#C97A22')) +
    disc(240, 262, 9, '#FFD98A', '#7A4210') +
    at(396, 302, pinkTower(), 0.64) +
    at(
      0,
      0,
      solid(`M24 ${plankY(24) - 3}L456 ${plankY(456) - 3}V${plankY(456) + 11}L24 ${plankY(24) + 11}Z`, WOOD_LT, WOOD_INK, tone(`M24 ${plankY(24) + 4}L456 ${plankY(456) + 4}V${plankY(456) + 11}L24 ${plankY(24) + 11}Z`, WOOD_DK))
    ) +
    at(36, 304, solid('M-24-16H24C28-16 30-12 30-8C30-3 27 0 23 0H-23C-27 0-30-3-30-8C-30-12-28-16-24-16Z', '#6C8FD0', '#26396B', tone('M-29-6H29C29-2 26 0 23 0H-23C-26 0-29-2-29-6Z', '#5273B4')))
  );
}

function trainCorner(): string {
  const track = `M-10 ${railY(-10)}${Array.from({ length: 25 }, (_, i) => `L${10 + i * 20} ${railY(10 + i * 20).toFixed(1)}`).join('')}`;
  return (
    box(28, 74, 172, 112, 6, 'var(--mp-paper)', INK, 2.6) +
    tone('M31 160C62 138 92 142 118 152C146 138 176 144 197 156V180C197 182 196 183 194 183H34C32 183 31 182 31 180Z', '#A9D27B') +
    line('M34 176C74 150 96 178 128 166C152 157 170 166 194 160', '#6B7C88', 9) +
    line('M34 176C74 150 96 178 128 166C152 157 170 166 194 160', '#FFF6E0', 2) +
    solid('M56 150V126L74 112L92 126V150Z', '#EE7B62', '#7A2A1C', tone('M69 150V134H79V150Z', '#7A2A1C')) +
    solid('M150 146V104H162V146Z', '#4A6B78', '#1E2F38') +
    disc(156, 112, 3.8, '#E5433D') +
    disc(156, 123, 3.8, '#FFC83D') +
    disc(156, 134, 3.8, '#5AAE61') +
    disc(114, 100, 11, '#FFD35C', '#7F5200') +
    box(222, 84, 236, 13, 4, WOOD_LT, WOOD_INK) +
    [258, 340, 422].map((x) => line(`M${x} 92V104`, WOOD_INK, 6)).join('') +
    at(258, 168, backpack('#E5433D'), 0.98) +
    at(340, 168, backpack('#4A90D0'), 0.98) +
    at(422, 168, backpack('#F2A33A'), 0.98) +
    `<ellipse cx="240" cy="284" rx="250" ry="30" fill="#5B86C4" stroke="#26437A" stroke-width="2.6"/>` +
    `<ellipse cx="240" cy="284" rx="232" ry="23" fill="none" stroke="#C9DCF7" stroke-width="3" stroke-dasharray="10 9"/>` +
    rails(track) +
    at(54, railY(54) + 1, engine(), 0.86) +
    TRAIN_X.map((x, i) => at(x, railY(x) + 1, wagon(i, 62))).join('')
  );
}

function pondCorner(): string {
  const weed = (x: number, h: number, lean: number) =>
    line(`M${x} 212C${x - 9} ${212 - h * 0.35} ${x + 9 + lean} ${212 - h * 0.65} ${x + lean} ${212 - h}`, '#3F8F56', 6) +
    line(`M${x + 10} 212C${x + 18} ${212 - h * 0.3} ${x + 3 + lean} ${212 - h * 0.5} ${x + 13 + lean} ${212 - h * 0.72}`, '#5DB274', 5);
  return (
    solid('M40 226H440V308H40Z', WOOD, WOOD_INK, tone('M40 226H440V236H40Z', WOOD_DK)) +
    box(56, 244, 176, 54, 4, WOOD_LT, WOOD_INK) +
    box(248, 244, 176, 54, 4, WOOD_LT, WOOD_INK) +
    disc(218, 270, 5, WOOD_DK, WOOD_INK, 2) +
    disc(262, 270, 5, WOOD_DK, WOOD_INK, 2) +
    solid('M58 308H76V314H58ZM404 308H422V314H404Z', WOOD_DK, WOOD_INK) +
    box(30, 66, 420, 160, 10, 'var(--mp-glass)') +
    tone('M31.6 118C66 108 98 128 134 118C170 108 202 128 238 118C274 108 306 128 342 118C378 108 412 128 448.4 118V216C448.4 221 445 224.4 440 224.4H40C35 224.4 31.6 221 31.6 216Z', 'var(--mp-water)') +
    line('M31.6 118C66 108 98 128 134 118C170 108 202 128 238 118C274 108 306 128 342 118C378 108 412 128 448.4 118', '#E4FAFD', 3) +
    tone('M31.6 210C74 198 128 214 184 206C240 198 296 214 352 206C392 200 424 206 448.4 210V216C448.4 221 445 224.4 440 224.4H40C35 224.4 31.6 221 31.6 216Z', '#F0CF8B') +
    weed(50, 66, 4) +
    weed(418, 74, -6) +
    weed(232, 34, 5) +
    solid('M116 214V198C116 188 122 184 130 184H146C154 184 160 188 160 198V214H148V204C148 196 128 196 128 204V214Z', '#E79A7B', '#7A3A22') +
    at(312, 194, solid('M-16 0C-12-9 2-10 9-2L18-9C16-3 16 4 18 9L9 3C2 10-12 9-16 0Z', '#F9793A', '#8A3A0C', tone('M-5-7C-2-3-2 4-5 7L1 7C4 3 4-3 1-7Z', '#FFF3DC')) + disc(-10, -1.6, 1.8, '#232B30'), 1.05) +
    '<g fill="none" stroke="#E4FAFD" stroke-width="2"><circle cx="286" cy="182" r="3.4"/><circle cx="279" cy="171" r="2.4"/><circle cx="196" cy="196" r="3"/><circle cx="202" cy="186" r="2"/></g>' +
    '<rect x="30" y="66" width="420" height="160" rx="10" fill="none" stroke="#1F5E72" stroke-width="3"/>' +
    box(24, 60, 432, 13, 5, '#3E7F92', '#143C4A') +
    shine('M40 86V150', 5, 0.55)
  );
}

function bridgeCorner(): string {
  const deck = 'M28 236C96 196 168 188 240 188C312 188 384 196 452 236';
  return (
    at(420, 104, wallClock()) +
    box(18, 112, 108, 10, 3, WOOD_LT, WOOD_INK) +
    at(54, 112, books(), 0.8) +
    at(102, 112, pillar('arch', 34, '#E46A8C'), 0.8) +
    tone('M-6 292C52 272 118 294 176 282C238 270 300 292 360 280C408 271 452 278 486 286V320H-6Z', '#7CC4E0') +
    line('M20 300C54 292 88 304 122 298M206 296C240 290 268 300 300 294M372 300C398 294 424 302 452 297', '#E4F6FC', 3) +
    at(70, 300, pillar('cubes', 72, '#4A90D0')) +
    at(153, 296, pillar('cylinder', 92, '#5AAE61')) +
    at(327, 296, pillar('cylinder', 92, '#F2A33A')) +
    at(410, 300, pillar('cubes', 72, '#E5433D')) +
    at(240, 306, paperBoat(), 1.05) +
    `<path d="${deck}" fill="none" stroke="${WOOD_INK}" stroke-width="19" stroke-linecap="round"/>` +
    `<path d="${deck}" fill="none" stroke="${WOOD_LT}" stroke-width="14" stroke-linecap="round"/>` +
    '<path d="M28 240C96 200 168 192 240 192C312 192 384 200 452 240" fill="none" stroke="var(--mp-wood-dk)" stroke-width="5" stroke-linecap="round"/>'
  );
}

function chalkCorner(): string {
  const doodle = 'fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".82"';
  return (
    box(20, 58, 440, 164, 8, WOOD, WOOD_INK) +
    box(31, 69, 418, 142, 3, 'var(--mp-slate)', WOOD_INK, 2.2) +
    tone('M60 190C120 150 170 204 236 172C300 142 356 196 424 150L420 200H64Z', '#FFFFFF', 0.05) +
    `<path d="M76 168C104 160 128 140 158 126C190 128 212 150 240 168C268 160 292 140 322 126C354 128 376 150 404 168" fill="none" stroke="#FFF6DC" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="1 9"/>` +
    `<path d="M232 92l3.6 7.6 8.2 1-6 5.8 1.4 8.2-7.2-4-7.2 4 1.4-8.2-6-5.8 8.2-1Z" stroke="#F7C64A" ${doodle}/>` +
    `<path d="M392 104V88L406 78L420 88V104ZM402 104V96H410V104" stroke="#7FCDE6" ${doodle}/>` +
    `<path d="M64 86C60 80 52 84 56 92L64 100L72 92C76 84 68 80 64 86Z" stroke="#F48FB8" ${doodle}/>` +
    `<path d="M140 190C146 182 152 198 158 190C164 182 170 198 176 190M306 190C312 182 318 198 324 190C330 182 336 198 342 190" stroke="#A9D98A" ${doodle}/>` +
    box(14, 218, 452, 12, 4, WOOD_LT, WOOD_INK) +
    at(120, 219, chalk('#F7C64A')) +
    at(156, 219, chalk('#F48FB8', 18)) +
    at(330, 219, eraser(), 0.72) +
    shadow(104, 304, 44) +
    shadow(388, 304, 34) +
    solid('M70 268H76L72 304H64ZM138 268H132L136 304H144Z', WOOD_DK, WOOD_INK) +
    solid('M58 256H150V269H58Z', '#5AAE61', '#1F4D2A', tone('M58 263H150V269H58Z', '#458F4D')) +
    at(104, 256, books(), 0.6) +
    at(388, 304, globe(), 0.86) +
    at(240, 306, chalkJar(), 0.86)
  );
}

/** Scenery behind the five tiles. `open` is how many stages of this corner are playable. */
export function cornerScene(world: MathWorldId, open: number): string {
  const draw: Record<MathWorldId, () => string> = {
    1: () => windowCorner(open),
    2: seesawCorner,
    3: trainCorner,
    4: pondCorner,
    5: bridgeCorner,
    6: chalkCorner,
  };
  return `<svg class="mp-corner-art" viewBox="0 0 ${CORNER_W} ${CORNER_H}" aria-hidden="true">${draw[world]()}</svg>`;
}

/** The same materials, standing on the play table beside the answer tiles. */
const TABLE_PROPS: Record<MathWorldId, () => string> = {
  1: () => at(-36, 0, pottedPlant(), 0.95) + at(34, 6, wateringCan(), 0.72),
  2: () => at(-36, 0, pinkTower()) + at(32, 4, weights(), 0.86),
  3: () => at(-6, 0, engine(), 1.3),
  4: () => at(-28, 0, fishBowl(), 1.06) + at(40, 4, fishNet(), 0.66),
  5: () => at(0, 0, blockStack(), 1.4),
  6: () => at(-28, 0, chalkJar(), 1.2) + at(38, 0, eraser(), 0.94),
};

export function tableProps(world: MathWorldId | null): string {
  const art = world === null ? at(-24, 0, globe(), 1.2) + at(44, 0, books(), 0.8) : TABLE_PROPS[world]();
  return `<svg class="mp-table-props" viewBox="-84 -134 168 142" aria-hidden="true">${art}</svg>`;
}

/** The long shelf above the corners: school things left and right of the surprise button. */
export function shelfScene(): string {
  const group = (side: string, art: string) => `<svg class="mp-shelf-art is-${side}" viewBox="0 -92 300 96" aria-hidden="true">${art}</svg>`;
  return (
    group('left', at(66, -4, abacus(), 0.94) + at(168, 0, pencilCup(), 0.98) + at(244, 0, books(), 0.98)) +
    group('right', at(60, 0, globe(), 1.06) + at(142, 0, chalkJar(), 0.86) + at(232, 0, cylinders(), 1))
  );
}
