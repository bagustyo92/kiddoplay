import { parsePicture } from './parser';
import { DAY, frameShapes, holeShapes, pegShapes } from './pegs';
import { getPicture } from './pictures';
import { potShapes } from './pots';
import { TOOLS } from './props';
import { circle, placeSvg, shapesToSvg } from './shapes';

/**
 * Controls are pixel glyphs in currentColor: the same stepped corners as the frames and buttons.
 * One character is one pixel.
 */
function glyph(rows: string, extra = ''): string {
  const lines = rows.trim().split(/\s+/);
  const w = Math.max(...lines.map((l) => l.length));
  const side = Math.max(w, lines.length) + 1;
  const dx = (side - w) / 2;
  const dy = (side - lines.length) / 2;
  const d = lines
    .flatMap((line, y) => [...line.matchAll(/#+/g)].map((run) => `M${run.index + dx} ${y + dy}h${run[0].length}v1.03h${-run[0].length}z`))
    .join('');
  return `<svg viewBox="0 0 ${side} ${side}" aria-hidden="true"><path d="${d}" fill="currentColor"/>${extra}</svg>`;
}

const ARROW = `
......##.....
.....###.....
....####.....
...##########
..###########
.############
..###########
...##########
....####.....
.....###.....
......##.....`;

const flip = (rows: string): string =>
  rows
    .trim()
    .split(/\s+/)
    .map((r) => [...r].reverse().join(''))
    .join('\n');

const NOTE = `
....#########
....#########
....#########
....##.....##
....##.....##
....##.....##
....##.....##
.#####..#####
######.######
######.######
.####...####.`;

export const CONTROL_ICONS = {
  home: glyph(`
......#......
.....###.....
....#####....
...#######...
..#########..
.###########.
#############
..#########..
..#########..
..###...###..
..###...###..
..###...###..`),
  back: glyph(ARROW),
  next: glyph(flip(ARROW)),
  play: glyph(`
##.........
####.......
######.....
########...
##########.
###########
##########.
########...
######.....
####.......
##.........`),
  replay: glyph(`
...######..##
..##########.
.###....####.
###....#####.
##.....#####.
##...........
##.........##
##.........##
###.......###
.###.....###.
..#########..
...#######...`),
  soundOn: glyph(`
......#...##..
.....##....##.
....###.##..##
#######..##.##
#######...#.##
#######...#.##
#######..##.##
....###.##..##
.....##....##.
......#...##..`),
  soundOff: glyph(`
......#.......
.....##.......
....###.##..##
#######.######
#######..####.
#######..####.
#######.######
....###.##..##
.....##.......
......#.......`),
  gear: glyph(`
.....###.....
.##..###..##.
.###########.
..#########..
..###...###..
####.....####
####.....####
####.....####
..###...###..
..#########..
.###########.
.##..###..##.
.....###.....`),
  musicOn: glyph(NOTE),
  musicOff: glyph(
    NOTE,
    '<path d="M1 0h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1v-1h-1z" fill="currentColor" stroke="var(--face)" stroke-width="1.1" paint-order="stroke"/>'
  ),
  close: glyph(`
##.......##
###.....###
.###...###.
..###.###..
...#####...
....###....
...#####...
..###.###..
.###...###.
###.....###
##.......##`),
  check: glyph(`
.........##
........###
.......###.
##....###..
###..###...
.######....
..####.....
...##......`),
};

let cardArt = '';

/** Hub card: a chick half painted on its pegboard, made with the pegs, frame, pots and brush of the game. */
export function renderPixelPalsCardArtSvg(): string {
  if (cardArt) return cardArt;
  const { cols, rows, palette, composite } = parsePicture(getPicture('farm-chick'));
  const cell = 16;
  const board = { x: 104, y: 36, w: cell * cols, h: cell * rows };
  const symbols = palette
    .map(
      ({ index, hex }) =>
        `<symbol id="ppCard-peg${index}" viewBox="0 0 48 48">${shapesToSvg(pegShapes(hex))}</symbol><symbol id="ppCard-hole${index}" viewBox="0 0 48 48">${shapesToSvg(holeShapes({ hex, tone: DAY, selected: false, tinted: true }))}</symbol>`
    )
    .join('');
  let cells = '';
  composite.forEach((c, i) => {
    const x = i % cols;
    const y = Math.floor(i / cols);
    const px = board.x + x * cell;
    const py = board.y + y * cell;
    if (c < 0) cells += `<circle cx="${px + cell / 2}" cy="${py + cell / 2}" r="1.8" fill="${DAY.hole}"/>`;
    else cells += `<use href="#ppCard-${x + y > 10 ? 'hole' : 'peg'}${c}" x="${px}" y="${py}" width="${cell}" height="${cell}"/>`;
  });
  let holes = '';
  for (let y = 12; y < 220; y += 24) for (let x = 12; x < 360; x += 24) holes += circle(x, y, 2.6);
  cardArt = `<svg viewBox="0 0 360 220" aria-hidden="true">
    <defs>${symbols}<clipPath id="ppCard-clip"><rect width="360" height="220" rx="28"/></clipPath></defs>
    <g clip-path="url(#ppCard-clip)">
      <rect width="360" height="220" fill="#bfe8df"/><path d="${holes}" fill="#8fcabd"/>
      ${shapesToSvg(frameShapes(board.x, board.y, board.w, board.h, 16))}
      ${cells}
      <path d="M0 196H360V220H0Z" fill="#dba764"/><path d="M0 196H360" stroke="#6d4323" stroke-width="3"/><path d="M12 204H150M190 204H340" stroke="#f0c88e" stroke-width="3" stroke-linecap="round"/>
      ${placeSvg(potShapes('#ee6c4d', 0.8), 8, 116, 1.72)}
      ${placeSvg(potShapes('#ffd93d', 0.45), 268, 116, 1.72)}
      ${placeSvg(TOOLS.classic, board.x + 6.6 * cell, board.y + 4.2 * cell, 2)}
    </g>
  </svg>`;
  return cardArt;
}
