import type { DiscoveryAvatarGender } from '../../core/types';
import { botSvg, explorerBustSvg } from './art/explorerArt';
import { c, e, g, l, p, r } from './art/pen';
import { planetSvg, type PlanetLookId } from './art/planetArt';

const svg = (box: number, body: string, cls = ''): string =>
  `<svg viewBox="0 0 ${box} ${box}"${cls ? ` class="${cls}"` : ''} aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

const line = (d: string, w = 3.6): string => l(d, 'currentColor', w);
const solid = (d: string, w = 2): string => p(d, 'currentColor', 'currentColor', w);
const TEETH = [0, 45, 90, 135, 180, 225, 270, 315]
  .map((a) => `<rect x="13" y="2.4" width="6" height="7" rx="1.6" fill="currentColor" transform="rotate(${a} 16 16)"/>`)
  .join('');

/** One-colour controls in the text colour of the button they sit on. */
export const CONTROLS = {
  home: svg(32, solid('M4.4 15.6 L16 5 L27.6 15.6 H24.6 V26.6 H19.2 V19.4 H12.8 V26.6 H7.4 V15.6 Z')),
  back: svg(32, line('M20 6.4 L10 16 L20 25.6', 5)),
  close: svg(32, line('M8.4 8.4 L23.6 23.6 M23.6 8.4 L8.4 23.6', 4.8)),
  check: svg(32, line('M6 16.8 L13 23.8 L26.4 8.8', 5.2)),
  play: svg(32, solid('M10 6 L25.4 16 L10 26 Z', 3)),
  replay: svg(32, line('M24.8 11.4 A10 10 0 1 0 26 17.6', 4.2) + solid('M27.4 4.4 V13 H18.8 Z', 1.6)),
  gear: svg(
    32,
    `${TEETH}<path fill-rule="evenodd" fill="currentColor" d="M16 6.4a9.6 9.6 0 1 0 0 19.2a9.6 9.6 0 1 0 0-19.2ZM16 12a4 4 0 1 1 0 8a4 4 0 1 1 0-8Z"/>`
  ),
  lock: svg(32, line('M10.4 14 V10.4 A5.6 5.6 0 0 1 21.6 10.4 V14', 3.6) + solid('M7.6 14.6 H24.4 V26.4 H7.6 Z', 3)),
} as const;

const STAR = 'M24 5 L29.6 17.2 L43 18.8 L33 28 L35.8 41.2 L24 34.6 L12.2 41.2 L15 28 L5 18.8 L18.4 17.2 Z';

const planet = (id: PlanetLookId, radius = 17): string => g('translate(24 24)', planetSvg(id, radius));
const arrowHead = (x: number, y: number, a: number, fill: string, s: string, k = 1): string =>
  g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, p('M-5 -4.6 L6 0 L-5 4.6 Z', fill, s, 1.8));

const STEEL = '#C9D3D9';
const STEEL_EDGE = '#4C5D66';
const AMBER = '#F6B42E';
const AMBER_EDGE = '#8A5605';
const RED = '#E4573D';
const RED_EDGE = '#84261A';
const LEAF = '#4FA650';
const LEAF_EDGE = '#1F5A2A';
const NAVY = '#24465C';
const GLASS = '#BFE8F2';

const tracks = (x: number, y: number, w: number): string =>
  r(x, y, w, 10, 5, '#46545C', '#1E282D', 2.2) +
  [0.2, 0.5, 0.8].map((t) => c(x + w * t, y + 5, 2, STEEL)).join('');

/** Colour drawings on a 48 unit square: the specimens of the cabinet. */
const DRAWINGS = {
  star: p(STAR, '#F7BD3B', AMBER_EDGE, 2.6) + l('M14.6 21.4 L20.6 20.6', '#FFF0C2', 2.8),
  starEmpty: p(STAR, 'none', 'currentColor', 3.2),

  // Worlds
  heart: p(
    'M24 41 C10 32 5 25 5 17 C5 11 9.6 7 14.6 7 C18.8 7 22 9.4 24 12.8 C26 9.4 29.2 7 33.4 7 C38.4 7 43 11 43 17 C43 25 38 32 24 41 Z',
    '#EC5A6C', '#8E1F35', 2.6
  ) + l('M11 17.4 C11 14.6 12.8 13 15 13', '#FFD3D8', 3),
  saturn: planet('saturn', 11.4),
  rocket:
    p('M18 34 C18 40 21 43 24 46 C27 43 30 40 30 34 Z', AMBER, AMBER_EDGE, 2) +
    p('M16 24 L8 32 V39 L17.4 34 Z M32 24 L40 32 V39 L30.6 34 Z', RED, RED_EDGE, 2.2) +
    p('M24 3 C32 9 34.4 18 33 35 H15 C13.6 18 16 9 24 3 Z', '#F4F7F8', STEEL_EDGE, 2.4) +
    p('M24 3 C28.4 6.4 31 10.4 32.4 15 H15.6 C17 10.4 19.6 6.4 24 3 Z', RED, RED_EDGE, 2) +
    c(24, 23.4, 5, GLASS, NAVY, 2.4),
  excavator:
    tracks(12, 35, 32) +
    p('M19 35 V18.6 C19 17.4 20 16.4 21.2 16.4 H31 L34.6 25 H42 V35 Z', AMBER, AMBER_EDGE, 2.4) +
    p('M22.6 20 H29.4 L31.6 26 H22.6 Z', GLASS, NAVY, 1.8) +
    l('M20 26 L12 9 L6.4 20', AMBER_EDGE, 6.6) + l('M20 26 L12 9 L6.4 20', AMBER, 3) +
    p('M2.4 19 H11.4 L10.4 27 C7 29.4 3.6 28 2.4 25 Z', '#5D6E77', '#1E282D', 2.2),

  // Human body
  mouth:
    p('M4 22 C9 12 17 9 24 14 C31 9 39 12 44 22 C38 35 31 39 24 39 C17 39 10 35 4 22 Z', '#E8606C', '#8E1F35', 2.4) +
    p('M10 22.4 C18 18.8 30 18.8 38 22.4 C34 31 29 33 24 33 C19 33 14 31 10 22.4 Z', '#7E1B28') +
    p('M12.6 21.4 C19 18.8 29 18.8 35.4 21.4 L34 26 C28 23.8 20 23.8 14 26 Z', '#FFFFFF') +
    p('M18 31.6 C20 28.2 28 28.2 30 31.6 C28 33 20 33 18 31.6 Z', '#F59AA0'),
  esophagus:
    l('M20 11 V29 C20 34 23 36 28 37', '#A83A72', 15) + l('M20 11 V29 C20 34 23 36 28 37', '#F59AC0', 10) +
    l('M16.6 12 H23.4 M16.6 19 H23.4 M16.6 26 H23.4', '#D2669B', 2.4) +
    g('translate(38 16)', p('M-3 -8 H3 V1 H8 L0 10 L-8 1 H-3 Z', AMBER, AMBER_EDGE, 2)),
  stomach:
    p('M15 4 H23 V12 C24 15 27 14.4 32 14.4 C40 14.4 44 20 43 28 C42 38 33 44 23 43 C13 42 6 36 6 30 C6 26 9.6 24.6 12.6 25.6 C16 26.6 16.4 22 15.6 17 Z', '#EE6FA6', '#8E2459', 2.6) +
    p('M12 32 C18 27.6 32 27.6 38.4 30 C36 36.4 30 39 23.4 38.6 C17.4 38.2 13.4 35.6 12 32 Z', '#F9C96C', '#B5762B', 1.6) +
    c(26, 21, 1.8, '#3E1620') + c(34, 21, 1.8, '#3E1620') + l('M27.6 24.6 Q30 26.8 32.4 24.6', '#3E1620', 1.8),
  smallIntestine:
    l('M12 9 H33 A5 5 0 0 1 33 19 H15 A5 5 0 0 0 15 29 H33 A5 5 0 0 1 33 39 H14', '#A3560F', 11) +
    l('M12 9 H33 A5 5 0 0 1 33 19 H15 A5 5 0 0 0 15 29 H33 A5 5 0 0 1 33 39 H14', '#FBAA5E', 6.4) +
    l('M14 7.8 H22 M18 27.8 H26', '#FFDDB8', 1.8),
  largeIntestine:
    l('M11 40 V13 C11 9.6 13 8 16 8 H32 C35 8 37 9.6 37 13 V30 C37 34 33 34.6 28 34.6 C24.6 34.6 24 37 24 42', '#14694A', 12.4) +
    l('M11 40 V13 C11 9.6 13 8 16 8 H32 C35 8 37 9.6 37 13 V30 C37 34 33 34.6 28 34.6 C24.6 34.6 24 37 24 42', '#4CC79A', 7.6) +
    l('M7.6 31 H14.4 M7.6 23 H14.4 M18 4.6 V11.4 M25.6 4.6 V11.4 M33.6 17 H40.4 M33.6 25 H40.4', '#2A9A72', 2.2),
  broccoli:
    p('M19 26 H29 L31.6 36 C31.6 41 29 43 24 43 C19 43 16.4 41 16.4 36 Z', '#A9CF6B', '#3F6B22', 2.4) +
    p('M24 5 C28 5 31 7.4 32 10.4 C37 9.8 41.4 13 41.4 18 C44 20 44.4 25 41 27.4 C38 30 33 30 30.6 27.6 C27 30.4 21 30.4 17.4 27.6 C15 30 10 30 7 27.4 C3.6 25 4 20 6.6 18 C6.6 13 11 9.8 16 10.4 C17 7.4 20 5 24 5 Z', '#3F9A46', LEAF_EDGE, 2.6) +
    l('M13 16.4 Q15 13.6 18 14.6 M24 11 Q27 9.6 29 12 M31 19 Q34 17 36.4 19.4', '#8BD07E', 2.4),
  apple:
    l('M24 13 C24 9 26 6 29 4.4', '#5B3519', 3) + p('M25.4 9.8 C28 4.6 34 4 38 6.4 C35.6 11 30 12.6 25.4 9.8 Z', LEAF, LEAF_EDGE, 2) +
    p('M24 15 C28 11.6 41 11.6 41 25 C41 35 34 44 29 44 C26.6 44 25.6 42.8 24 42.8 C22.4 42.8 21.4 44 19 44 C14 44 7 35 7 25 C7 11.6 20 11.6 24 15 Z', '#E5483E', '#84201C', 2.6) +
    l('M13 25 C13 21.6 14.4 19.6 17 18.8', '#FFC9BF', 3),
  burger:
    p('M6 21 C6 11 14 7 24 7 C34 7 42 11 42 21 Z', '#E5A04B', '#84501A', 2.4) +
    p('M4.6 25 C8 21.4 11 27 15 24 C19 21.4 22 27 26 24 C30 21.4 33 27 37 24 C40 22 42 23 43.4 25 V29 H4.6 Z', '#6DBB4B', '#2F6A24', 2) +
    r(6, 27, 36, 7.4, 3.6, '#7C4425', '#42200E', 2.2) + p('M12 27 H32 L25 33 Z', '#F8C93E', AMBER_EDGE, 1.6) +
    p('M6.6 34.6 H41.4 V37 C41.4 40 39 42 36 42 H12 C9 42 6.6 40 6.6 37 Z', '#E5A04B', '#84501A', 2.4) +
    l('M17 13.4 L18.6 12.6 M24.4 11.8 H26 M31 14 L32.6 14.8', '#FFF0CC', 2.4),
  drumstick:
    p('M31 29 L37 35 C40 33.6 43.4 36 42 39.4 C41.4 41 40 41.6 39 41.4 C39.2 42.6 38 44.2 36 44 C33 43.6 32 40.4 33.6 38 L27 32 Z', '#FBF3E4', '#7E6B4E', 2.2) +
    p('M8 12 C13 4 25 4 31 11 C36.4 17.4 36 27 30 32 C24 36.4 15 33.6 9.4 27 C5.4 22 5.4 16.4 8 12 Z', '#CC7A38', '#6A3511', 2.6) +
    l('M12.4 15.4 C14.4 12 18 10.4 21.4 11', '#F5C28A', 3) + l('M22 24.6 Q26 23.6 27.6 20', '#A55A22', 2.2),
  milk:
    p('M12 9 H36 L33.6 41 C33.4 42.6 32.4 43.6 30.8 43.6 H17.2 C15.6 43.6 14.6 42.6 14.4 41 Z', '#E8F4F8', '#5B7C8A', 2.4) +
    p('M13.4 18 C18 16 22 20 27 18 C31 16.4 33 18 35 18 L33 39.6 C32.8 41 32 41.6 30.8 41.6 H17.2 C16 41.6 15.2 41 15 39.6 Z', '#FFFFFF') +
    l('M18.4 24 L19.4 35.6', '#D5E7EE', 3) + l('M28.4 14 L33 3.6 L38 5', '#1F87B8', 3.4),
  puzzle: p(
    'M7 15 H17 C15 9.6 17.6 5 22 5 C26.4 5 29 9.6 27 15 H37 V24.6 C42 22.8 45.4 25.4 45.4 29.6 C45.4 33.8 42 36.4 37 34.6 V43 H7 V34 C12 35.6 15 33 15 29 C15 25 12 22.4 7 24 Z',
    '#3FA39B', '#17514D', 2.6
  ) + l('M11.4 19.4 H17', '#B8E6E0', 2.8),
  meal:
    e(24, 27, 17, 14, '#F4F7F8', STEEL_EDGE, 2.4) + e(24, 27, 11, 8.6, '#E2EAEE') +
    g('translate(13.6 13.6) scale(.44)', p('M24 15 C28 11.6 41 11.6 41 25 C41 35 34 44 29 44 C26.6 44 25.6 42.8 24 42.8 C22.4 42.8 21.4 44 19 44 C14 44 7 35 7 25 C7 11.6 20 11.6 24 15 Z', '#E5483E', '#84201C', 4)) +
    l('M5 9 V16 M9 9 V16 M7 9 V40', '#7C8E97', 2.6) + l('M42 9 V40', '#7C8E97', 3) + p('M42 8 C38.6 11 38.6 20 42 23 Z', '#7C8E97'),
  chair:
    r(11, 5, 6, 25, 2.6, '#C9803F', '#6A3511', 2.2) + r(11, 25, 26, 7.6, 3, '#E29B55', '#6A3511', 2.2) +
    l('M14 33 V43 M34 33 V43', '#6A3511', 5.6) + l('M14 33 V42 M34 33 V42', '#C9803F', 2.2) + r(17.6, 18.6, 18, 7, 3.4, RED, RED_EDGE, 2),
  runner:
    c(30, 9, 5.6, '#F6C7A0', '#8E5232', 2.2) +
    l('M26 18 L20 29 L28 34 L25 44 M20 29 L14 37 L6 36', NAVY, 7.6) + l('M26 18 L20 29 L28 34 L25 43 M20 29 L14 36.6 L7 36', '#3C8F98', 4) +
    l('M26 18 L34 24 L41 20 M25 18.6 L16 17 L11 23', '#8E5232', 5.4) + l('M26 18 L34 24 L40.6 20.2 M25 18.6 L16 17 L11.4 22.4', '#F6C7A0', 2.6),
  churn:
    p('M7 22 H41 C41 34 34 42 24 42 C14 42 7 34 7 22 Z', '#EE7C84', '#8E2A3E', 2.6) +
    e(24, 22, 17, 6, '#F9C96C', '#8E2A3E', 2.2) + l('M15 22 C17 18.6 30 18.8 31 22 C31 25 21 25 21.4 22.4', '#B5762B', 2.2) +
    l('M27 21 L36 4.6', '#6A3511', 5.6) + l('M27 21 L36 5', '#D9A05B', 2.4),
  bubbles:
    c(18, 28, 12, '#C7E9A6', '#56792F', 2.4) + c(34, 15, 8, '#DDF2C4', '#56792F', 2.2) + c(36, 34, 5, '#DDF2C4', '#56792F', 2) +
    l('M11 26 C11.6 22.6 13.6 20.8 16.4 20.4 M29.8 13.4 C30.4 11.6 31.6 10.8 33 10.6', '#FFFFFF', 2.6),
  journey:
    l('M12 7 V16 C12 22 36 20 36 27 C36 34 14 30 14 38', '#97443E', 10) + l('M12 7 V16 C12 22 36 20 36 27 C36 34 14 30 14 38', '#F4A08F', 5.6) +
    p('M14 46.4 L4.6 35.4 H23.4 Z', AMBER, AMBER_EDGE, 2.2) + c(12, 8, 6, RED, RED_EDGE, 2) + l('M12 3.4 L14.6 1.6', LEAF_EDGE, 2.4),

  // Solar system
  sun:
    [0, 45, 90, 135, 180, 225, 270, 315].map((a) => g(`rotate(${a} 24 24)`, p('M20.4 10 L24 2.4 L27.6 10 Z', AMBER, AMBER_EDGE, 1.8))).join('') +
    c(24, 24, 12, '#FBD24F', AMBER_EDGE, 2.4) + c(20, 23, 1.6, '#5A3503') + c(28, 23, 1.6, '#5A3503') + l('M20.6 27.4 Q24 30.6 27.4 27.4', '#5A3503', 2),
  mercury: planet('mercury', 13),
  venus: planet('venus', 17),
  earth: planet('earth', 17),
  mars: planet('mars', 14.6),
  jupiter: planet('jupiter', 20),
  uranus: planet('uranus', 14),
  neptune: planet('neptune', 16),
  blossom:
    [0, 72, 144, 216, 288].map((a) => g(`rotate(${a} 24 24)`, p('M24 24 C15 19 15 7 20.4 5.4 L24 9 L27.6 5.4 C33 7 33 19 24 24 Z', '#F59CBC', '#9B3560', 2))).join('') +
    c(24, 24, 5, '#F7D04C', AMBER_EDGE, 2),
  autumnLeaf:
    l('M24 45 V28', '#6A3511', 3.6) +
    p('M24 3.6 L28 12 L34 9 L33.4 17 L43 16.6 L39 25 L43 29.6 L31.6 32 L30.6 37 L24 33 L17.4 37 L16.4 32 L5 29.6 L9 25 L5 16.6 L14.6 17 L14 9 L20 12 Z', '#E8792B', '#7E3508', 2.4) +
    l('M24 34 V14 M24 26 L32.6 20 M24 26 L15.4 20', '#A8480F', 2),
  snowflake:
    [0, 60, 120].map((a) => g(`rotate(${a} 24 24)`, l('M24 5 V43 M18 9 L24 14 L30 9 M18 39 L24 34 L30 39', '#2B7480', 6.4))).join('') +
    [0, 60, 120].map((a) => g(`rotate(${a} 24 24)`, l('M24 5 V43 M18 9 L24 14 L30 9 M18 39 L24 34 L30 39', '#D8F3F8', 2.8))).join(''),
  dayNight:
    c(24, 24, 18, '#2C3E75', '#1B274C', 2.6) + p('M24 6 A18 18 0 0 0 24 42 Z', '#8FD0EC') +
    p('M24 14 A10 10 0 0 0 24 34 Z', '#FBD24F', AMBER_EDGE, 1.8) + p('M29 17 A7.6 7.6 0 1 0 36.6 28 A8 8 0 0 1 29 17 Z', '#F4F1D8') +
    c(24, 24, 18, 'none', '#1B274C', 2.6),
  moon: p('M30 5 A19.4 19.4 0 1 0 43 31 A16 16 0 0 1 30 5 Z', '#F3E6B3', '#7C6A2E', 2.6) + c(17, 24, 2.8, '#D8C680') + c(24, 35, 2.2, '#D8C680') + c(20, 15, 1.7, '#D8C680'),
  eclipse:
    c(24, 24, 20, '#FBD24F', AMBER_EDGE, 2) + c(24, 24, 14.4, '#26314A', '#121A2B', 2.4) + c(36, 13.6, 3.4, '#FFFFFF') + c(18, 21, 2.2, '#3B4867') + c(27, 29, 2.8, '#3B4867'),
  telescope:
    l('M24 29 L15 44 M24 29 L33 44 M24 29 V44', '#6A3511', 4.6) +
    g('rotate(-24 24 22)', r(6, 15, 26, 13, 3, '#2E8C95', '#0E444B', 2.4) + r(31, 12.6, 11, 17.8, 3, '#E9A23B', AMBER_EDGE, 2.4) + r(2, 18, 6, 7, 2, STEEL, STEEL_EDGE, 2), l('M11 18.6 H27', '#A7DDE0', 2.4)),
  spinEarth:
    g('translate(24 24)', planetSvg('earth', 12)) + l('M6.6 29 C3 21 7 9 18 5.6 M41.4 19 C45 27 41 39 30 42.4', '#0E6F78', 4) +
    arrowHead(20, 5.2, -14, '#0E6F78', '#0E6F78', 0.9) + arrowHead(28, 42.8, 166, '#0E6F78', '#0E6F78', 0.9),

  // Space station
  cabin:
    r(2, 15, 10, 18, 2, '#2F6FB0', '#16365A', 2) + r(36, 15, 10, 18, 2, '#2F6FB0', '#16365A', 2) + l('M7 15 V33 M41 15 V33 M2 24 H12 M36 24 H46', '#8EC3EC', 1.6) +
    r(12, 21, 24, 6, 1, STEEL, STEEL_EDGE, 2) + r(15, 8, 18, 32, 7, '#F4F7F8', STEEL_EDGE, 2.4) + c(24, 18, 4.6, GLASS, NAVY, 2.2) + r(19, 28, 10, 7, 2, AMBER, AMBER_EDGE, 1.8),
  astronaut:
    p('M8 45 C8 35 14 32 24 32 C34 32 40 35 40 45 Z', '#F4F7F8', STEEL_EDGE, 2.4) + r(19, 36, 10, 7, 2, RED, RED_EDGE, 1.8) +
    c(24, 19, 15.6, '#F4F7F8', STEEL_EDGE, 2.4) + r(12, 11, 24, 17, 8, '#F6C7A0', NAVY, 2.4) +
    c(19.4, 19, 2, '#33201A') + c(28.6, 19, 2, '#33201A') + l('M20.6 23 Q24 26 27.4 23', '#33201A', 2) + l('M15.4 16.6 C16.4 14.6 18 14 20 14', '#FFFFFF', 2.4),
  crate:
    r(6, 9, 36, 32, 4, '#D9A05B', '#6A3511', 2.6) + l('M6 19 H42 M6 31 H42', '#9A6229', 2.2) + r(19, 9, 10, 32, 0, '#3FA39B', '#17514D', 2) + p('M24 20 L26.4 24.4 L24 28.8 L21.6 24.4 Z', '#FBE6A6'),
  sleepbag:
    r(12, 3.6, 24, 41, 11, '#2E8CC0', '#123F5C', 2.6) + c(24, 14, 7, '#F6C7A0', '#8E5232', 2) + p('M16.8 12.6 C17.4 6.4 30.6 6.4 31.2 12.6 C28 10.4 20 10.4 16.8 12.6 Z', '#4B2F20') +
    l('M20.4 14.6 Q21.6 15.8 22.8 14.6 M25.2 14.6 Q26.4 15.8 27.6 14.6', '#33201A', 1.7) + l('M13 25 H35 M13 34 H35', AMBER, 3.6) + l('M24 25 V43', '#A9DDF2', 1.8),
  treadmill:
    l('M37 38 L32 10 H24', STEEL_EDGE, 6) + l('M37 38 L32 10 H25', STEEL, 2.4) + r(4, 34, 38, 9, 4, '#3F4D55', '#1E282D', 2.2) + l('M10 38.4 H34', '#8FA1AA', 2.2) +
    c(17, 9, 4.4, '#F6C7A0', '#8E5232', 2) + l('M17 16 L15 24 L20 28 L18 33 M15 24 L10 30 L6 29', '#0E444B', 5.4) + l('M17 16 L15 24 L20 28 L18 32.4 M15 24 L10 29.6 L6.6 29', '#3C8F98', 2.4) + l('M17 17 L24 20', '#8E5232', 3.4),
  drop: p('M24 3.6 C31 13 38 20.6 38 29 C38 37.6 32 44 24 44 C16 44 10 37.6 10 29 C10 20.6 17 13 24 3.6 Z', '#5CC0E6', '#175673', 2.6) + l('M16.4 29.6 C16.4 33.4 18.4 36 21.4 37.2', '#E2F6FD', 3),
  mergeDrops:
    c(16, 18, 11.4, '#5CC0E6', '#175673', 2.4) + c(33, 15, 9.4, '#8AD6F0', '#175673', 2.4) + p('M24.4 11 C26 14 26 17 25 21 L22 23 L22 11 Z', '#5CC0E6') +
    l('M9.6 16 C10.2 13 12 11.4 14.6 11 M28 13.6 C28.6 11.6 30 10.6 31.8 10.4', '#FFFFFF', 2.6) + l('M4 41 H13 M44 41 H35', AMBER_EDGE, 5) + l('M4 41 H13 M44 41 H35', AMBER, 2.4) + p('M12 35 L21 41 L12 47 Z M36 35 L27 41 L36 47 Z', AMBER, AMBER_EDGE, 1.8),
  pouch:
    l('M28 13 V4 H35', RED_EDGE, 5) + l('M28 13 V4.4 H34.6', RED, 2.2) + p('M13 14 H35 L38 40 C38 42.4 36.6 44 34.4 44 H13.6 C11.4 44 10 42.4 10 40 Z', '#E8F4F8', '#4F6F7C', 2.4) +
    r(12, 11, 24, 6, 2, STEEL, STEEL_EDGE, 2) + p('M24 21 C27.6 26 30 29 30 32.6 C30 36 27.4 38.6 24 38.6 C20.6 38.6 18 36 18 32.6 C18 29 20.4 26 24 21 Z', '#5CC0E6', '#175673', 2),
  cookie:
    p('M24 5 C26 9.6 30 11 33.4 9.6 C34 14.6 37.6 17 42 16 C43.4 19 43.6 22 43 25 C41.6 36 33.6 43 24 43 C13 43 5 34.6 5 24 C5 13.4 13 5 24 5 Z', '#D99A4E', '#6E3E11', 2.6) +
    c(17, 17, 3, '#5B2F14') + c(15, 29, 2.6, '#5B2F14') + c(26, 24, 3, '#5B2F14') + c(25, 36, 2.6, '#5B2F14') + c(35, 28, 2.8, '#5B2F14'),
  radar:
    p('M20 34 L16 44 H34 L30 34 Z', '#6E808A', '#2B3940', 2.2) + g('rotate(-32 24 22)', p('M7 17 H41 C41 28 33.6 34 24 34 C14.4 34 7 28 7 17 Z', '#F4F7F8', STEEL_EDGE, 2.4), e(24, 17, 17, 4.6, '#C9D8E0', STEEL_EDGE, 2.2), l('M24 17 V7', STEEL_EDGE, 2.8), c(24, 6, 3, RED, RED_EDGE, 1.8)) +
    l('M34 5 C38 6.6 41 9.6 42.4 13.6', '#1F87B8', 2.8),
  satellite:
    g('rotate(-28 24 24)', r(1.6, 16.6, 13, 15, 1.6, '#2F6FB0', '#16365A', 2) + r(33.4, 16.6, 13, 15, 1.6, '#2F6FB0', '#16365A', 2), l('M8 16.6 V31.6 M40 16.6 V31.6 M1.6 24 H14.6 M33.4 24 H46.4', '#8EC3EC', 1.6), r(16, 14, 16, 20, 3, AMBER, AMBER_EDGE, 2.4), l('M24 14 V7', STEEL_EDGE, 2.6), c(24, 6, 2.6, RED, RED_EDGE, 1.6), l('M20 21 H28 M20 27 H28', AMBER_EDGE, 2)),
  magnet:
    p('M7 8 H17 V25 C17 29.4 20 32 24 32 C28 32 31 29.4 31 25 V8 H41 V25 C41 36 34 43 24 43 C14 43 7 36 7 25 Z', RED, RED_EDGE, 2.6) +
    p('M7 8 H17 V16 H7 Z M31 8 H41 V16 H31 Z', '#F4F7F8', STEEL_EDGE, 2.2) + l('M12 22 V26 C12 31 14.6 35 18.6 37', '#FFC2B4', 2.6),

  // Construction
  bulldozer:
    tracks(14, 34, 30) + p('M17 34 V22 H27 L29.6 11 H40 V34 Z', AMBER, AMBER_EDGE, 2.4) + p('M30.6 14.6 H37 V22.6 H28.6 Z', GLASS, NAVY, 1.8) + r(20, 13, 4, 10, 1.4, '#5D6E77', '#1E282D', 1.8) +
    l('M12 31 H18', '#1E282D', 4) + p('M5 19 H11.6 C9.6 25 10 33 13 40.6 H4 C6.4 33 7 26 5 19 Z', STEEL, STEEL_EDGE, 2.4),
  crane:
    r(20, 14, 8, 27, 1, AMBER, AMBER_EDGE, 2.2) + l('M20 21 L28 27 M28 21 L20 27 M20 33 L28 27 M28 33 L20 27', AMBER_EDGE, 1.8) + r(4, 9, 40, 6, 1.4, AMBER, AMBER_EDGE, 2.2) +
    r(37, 13, 8, 9, 1.6, '#5D6E77', '#1E282D', 2) + p('M24 2.6 L30 9 H18 Z', AMBER, AMBER_EDGE, 2) + l('M9 15 V27', '#1E282D', 2) + r(3.6, 27, 11, 9, 1.6, RED, RED_EDGE, 2.2) + r(14, 40, 20, 5, 1.6, '#5D6E77', '#1E282D', 2),
  bricks:
    r(4, 30, 19, 12, 2, '#D96A48', '#77290F', 2.2) + r(25, 30, 19, 12, 2, '#E07E5C', '#77290F', 2.2) + r(14, 17, 19, 12, 2, '#D96A48', '#77290F', 2.2) + g('rotate(16 33 10)', r(25, 4, 18, 11, 2, '#E07E5C', '#77290F', 2.2)) + l('M8 34 H14 M18 21 H24', '#F7BEA6', 2.2),
  lower: g('translate(24 0)', p('M-6 3 H6 V14 H13 L0 26 L-13 14 H-6 Z', 'currentColor', 'currentColor', 2)) + p('M8 30 H18 V35 H30 V30 H40 V44 H8 Z', AMBER, AMBER_EDGE, 2.4),
  lightBox:
    g('translate(24 13)', p('M0 -10 C7 -10 11 -5.6 11 0 C11 6 5 10 0 12 C-5 10 -11 6 -11 0 C-11 -5.6 -7 -10 0 -10 Z', RED, RED_EDGE, 2.2), l('M-5.4 -2 C-5 -4.6 -3 -6 -0.6 -6.2', '#FFC2B4', 2.2)) +
    l('M24 25 V31', STEEL_EDGE, 2.2) + r(13, 31, 22, 13, 2.4, '#D9A05B', '#6A3511', 2.4) + l('M24 31 V44', '#9A6229', 2.2),
  weight: p('M17 13 A7.6 7.6 0 1 1 31 13 L30 16 H35 C36.6 16 37.6 16.8 38 18.4 L43 40 C43.4 42 42.2 43.6 40 43.6 H8 C5.8 43.6 4.6 42 5 40 L10 18.4 C10.4 16.8 11.4 16 13 16 H18 Z M24 7.4 A3 3 0 1 0 24 13.6 A3 3 0 1 0 24 7.4 Z', '#6E808A', '#26343B', 2.4) + l('M14 22 L11.4 34', '#B4C3CB', 2.8) + l('M21 24 V37 M28.4 24 L22 30.4 L28.8 37', '#F4F7F8', 3),
  slide:
    l('M12 9 V43 M20 9 V43 M12 18 H20 M12 27 H20 M12 36 H20', '#0E444B', 4) + p('M9 5 H25 V12 H9 Z', RED, RED_EDGE, 2.2) +
    l('M21 14 C31 16 28 36 42 38', '#8A5605', 9.4) + l('M21 14 C31 16 28 36 42 38', AMBER, 5) + l('M4 44 H45', LEAF, 4),
  tower:
    p('M15 23 H33 L36 44 H12 Z', '#F4F7F8', STEEL_EDGE, 2.4) + p('M11 23 C11 12 17 7 24 7 C31 7 37 12 37 23 Z', '#2E8C95', '#0E444B', 2.4) + p('M22 9 L36 3.6 L39 10.4 L26 16 Z', AMBER, AMBER_EDGE, 2.2) + r(20.4, 33, 7.2, 11, 2, RED, RED_EDGE, 2) + l('M15.8 19 C16.6 15.4 18.6 13 21 12', '#A7DDE0', 2.4),
  windmill:
    p('M19 22 H29 L33 44 H15 Z', '#FBF3E4', '#7E6B4E', 2.4) + r(21, 34, 6, 10, 1.6, RED, RED_EDGE, 1.8) + p('M17 22 L24 14 L31 22 Z', RED, RED_EDGE, 2) +
    [20, 110, 200, 290].map((a) => g(`rotate(${a} 24 19)`, p('M23 17.6 L21.6 2.6 H29 L25 17.6 Z', '#5CB8C0', '#0E444B', 2))).join('') + c(24, 19, 3, AMBER, AMBER_EDGE, 2),
  ferrisWheel:
    l('M24 21 L13 44 M24 21 L35 44', STEEL_EDGE, 4) + c(24, 20, 14, 'none', '#0E6F78', 3.4) + l('M24 6 V34 M10 20 H38 M14 10 L34 30 M34 10 L14 30', '#6AAEB4', 2) + c(24, 20, 3, AMBER, AMBER_EDGE, 1.8) +
    [[24, 6, RED], [38, 20, AMBER], [24, 34, LEAF], [10, 20, '#2E8CC0'], [34, 10, LEAF], [14, 10, AMBER], [14, 30, RED], [34, 30, '#2E8CC0']].map(([x, y, f]) => c(+x, +y, 4, String(f), '#1E2F33', 1.8)).join(''),
  wobbly:
    g('rotate(14 24 30)', r(14, 20, 18, 12, 2, '#D96A48', '#77290F', 2.2)) + g('rotate(-9 24 14)', r(17, 7, 16, 11, 2, '#E07E5C', '#77290F', 2.2)) + p('M3 44 C8 34 13 42 18 37 C24 32 30 42 35 36 C40 33 43 38 45 44 Z', '#A9835C', '#573A1D', 2.4) +
    l('M5 13 C8 15 8 19 5.4 21.6 M43 8 C40 10.6 40 14.4 42.6 17', RED, 3),
  level:
    r(3, 17, 42, 16, 4, AMBER, AMBER_EDGE, 2.6) + r(14, 20.6, 20, 8.8, 4.4, '#BFE88F', '#3F6B22', 2) + l('M20 20.6 V29.4 M28 20.6 V29.4', '#3F6B22', 1.8) + e(24, 25, 3, 2.6, '#F7FFE9', '#3F6B22', 1.4) + c(8.6, 25, 1.8, AMBER_EDGE) + c(39.4, 25, 1.8, AMBER_EDGE) + l('M8 41 H40', LEAF, 4),
  sparkGround: p('M4 36 H44 L38 44 H10 Z', '#B9C6CB', STEEL_EDGE, 2.4) + l('M10 40 H34', '#E8EEF0', 2.2) + g('translate(12 0) scale(.5)', p(STAR, '#F7BD3B', AMBER_EDGE, 4)) + g('translate(2 15) scale(.34)', p(STAR, '#F7BD3B', AMBER_EDGE, 5)) + g('translate(30 14) scale(.34)', p(STAR, '#F7BD3B', AMBER_EDGE, 5)),
  party:
    p('M5 44 L16 17 L31 32 Z', AMBER, AMBER_EDGE, 2.4) + l('M11.6 28.6 L20.4 37.4 M8.6 36 L13.4 40.6', RED, 3) + l('M21 14 C20 10 22 6 26 5 M34 27 C38 28 42 26 43 22', '#2E8CC0', 3) + c(34, 8, 2.6, RED) + c(41, 13, 2.2, LEAF) + c(30, 17, 2.4, '#8A55D6') + p('M36 15 L38.6 19 L34 19.6 Z', AMBER),

  // Cabinet
  notebook:
    r(9, 5, 31, 38, 4, '#2E8C95', '#0E444B', 2.6) + r(15.6, 5, 24.4, 38, 3, '#F8F3E4', '#0E444B', 2.2) + l('M6 13 H12.6 M6 21 H12.6 M6 29 H12.6 M6 37 H12.6', STEEL_EDGE, 3) +
    p('M28 12 C34 14 34.6 21 28 25 C21.6 21 22 14 28 12 Z', LEAF, LEAF_EDGE, 2) + l('M28 15 V30 M22 34.6 H34', LEAF_EDGE, 2.2),
  wardrobe:
    l('M17 13 V9.6 C17 6 19.6 4 24 4 C28.4 4 31 6 31 9.6 V13', '#7A2D1C', 3.4) + r(8, 11, 32, 33, 10, '#E4684A', '#7A2D1C', 2.6) + r(13, 26, 22, 14, 4, '#F4A65C', '#7A2D1C', 2.2) + l('M13 31.6 H35', '#7A2D1C', 2) + r(21.6, 29.4, 4.8, 5.6, 1.4, '#FBE6A6', '#7A2D1C', 1.6) + l('M14 20 H34', '#FFC9B5', 2.6),
  flask: p('M19 5 H29 M20.6 5 V17 L8.6 37.6 C6.6 41.2 8.6 44 12.4 44 H35.6 C39.4 44 41.4 41.2 39.4 37.6 L27.4 17 V5 Z', '#EAF6F8', '#2B5F68', 2.6) + p('M14.6 31.6 C19 28.6 27 34 33.4 30.6 L37.4 38 C38.4 40.4 37.4 41.8 35.4 41.8 H12.6 C10.6 41.8 9.6 40.4 10.6 38 Z', '#46B7A2') + c(20, 36.6, 2, '#D9F4EE') + c(27.6, 38, 1.5, '#D9F4EE') + c(24, 26, 1.7, '#46B7A2'),
  gift: r(7, 19, 34, 25, 3, '#2E8C95', '#0E444B', 2.6) + r(4.6, 13, 38.8, 9, 3, '#3FA7B0', '#0E444B', 2.4) + r(20, 13, 8, 31, 0, AMBER, AMBER_EDGE, 2) + p('M24 13 C16 13 11 10.6 12.6 6.4 C14.4 2.4 22 4.4 24 13 C26 4.4 33.6 2.4 35.4 6.4 C37 10.6 32 13 24 13 Z', AMBER, AMBER_EDGE, 2.4),
  magnifier: l('M30 30 L42 42', '#5B3519', 8) + l('M30.6 30.6 L41.4 41.4', '#C9803F', 4) + c(20, 20, 14, GLASS, '#3C4F58', 3.4) + l('M12 19 C12.4 15 14.8 12.4 18.4 12', '#FFFFFF', 3),
  hat: e(24, 35, 21, 6, '#D9A05B', '#6A3511', 2.4) + p('M12 34 C12 18 15 10 20 10 C22 10 22.6 12 24 12 C25.4 12 26 10 28 10 C33 10 36 18 36 34 C30 37 18 37 12 34 Z', '#E6B473', '#6A3511', 2.4) + p('M12 29 C18 32 30 32 36 29 V34 C30 37 18 37 12 34 Z', RED, RED_EDGE, 2),
  shirt: p('M16 6 L4 14 L9 24 L14 21 V43 H34 V21 L39 24 L44 14 L32 6 C30 10.6 18 10.6 16 6 Z', '#3C8F98', '#0E444B', 2.6) + p('M17 5.6 C19 10.8 29 10.8 31 5.6 L24 17 Z', AMBER, AMBER_EDGE, 2) + l('M18 27 H30 M18 33 H30', '#A7DDE0', 2.6),
  bot: g('translate(24 27) scale(1.06)', botSvg('default-buddy')),
  roller: r(8, 6, 28, 12, 3, RED, RED_EDGE, 2.4) + l('M13 9.6 H26', '#FFC2B4', 2.4) + l('M36 12 H42 V22 H24 V29', STEEL_EDGE, 3.2) + r(20, 28, 8, 16, 3, AMBER, AMBER_EDGE, 2.4),
} as const;

export type DrawingId = keyof typeof DRAWINGS;

/** The locked data files still name their pictures with emoji. This is where each one is swapped. */
const FROM_DATA: Record<string, DrawingId> = {
  '🫀': 'heart', '🪐': 'saturn', '🚀': 'rocket', '🚜': 'excavator', '🧩': 'puzzle', '🍎': 'apple', '✨': 'star',
  '🥦': 'broccoli', '🍔': 'burger', '🏃': 'runner', '🌗': 'dayNight', '🍂': 'autumnLeaf', '🌙': 'moon', '🌑': 'eclipse',
  '🔭': 'telescope', '🛏️': 'sleepbag', '📡': 'radar', '🛰️': 'satellite', '💧': 'mergeDrops', '🍪': 'cookie', '🌍': 'earth',
  '🚧': 'bulldozer', '🏗️': 'crane', '🧱': 'bricks', '⚖️': 'weight', '🎡': 'ferrisWheel', '👄': 'mouth', '🥤': 'esophagus',
  '🫘': 'stomach', '🧶': 'smallIntestine', '➰': 'largeIntestine', '🍗': 'drumstick', '🥛': 'milk', '🪨': 'mercury',
  '🟡': 'venus', '🔴': 'mars', '🟠': 'jupiter', '🩵': 'uranus', '🔵': 'neptune', '🌸': 'blossom', '☀️': 'sun', '❄️': 'snowflake',
};

const STAR_DRAWINGS: Record<string, DrawingId> = { 'body-journey': 'journey' };

export const drawing = (id: DrawingId, cls = ''): string => svg(48, DRAWINGS[id], cls);

/** Turns an icon name, or a picture from the locked data, into its drawing. */
export function drawIcon(icon: string): string {
  if (icon in DRAWINGS) return drawing(icon as DrawingId);
  if (icon in CONTROLS) return CONTROLS[icon as keyof typeof CONTROLS];
  return drawing(FROM_DATA[icon] ?? 'star');
}

export const drawStarIcon = (star: { id: string; icon: string }): string =>
  drawIcon(STAR_DRAWINGS[star.id] ?? star.icon);

export const explorerBadge = (gender: DiscoveryAvatarGender): string =>
  svg(48, g('translate(24 25) scale(.96)', explorerBustSvg(gender)));

/** Badge words that name a drawing become that drawing; the rest, such as "2/4", stays text. */
export function drawBadge(badge: string): string {
  return badge
    .split(' ')
    .map((word) => (word in DRAWINGS || word in CONTROLS ? drawIcon(word) : `<span>${word}</span>`))
    .join('');
}

const pinnedCard = (x: number, y: number, tilt: number, art: DrawingId, paper: string): string =>
  g(
    `translate(${x} ${y}) rotate(${tilt})`,
    r(-35, -34, 70, 76, 6, '#8FA3A6'),
    r(-35, -38, 70, 76, 6, paper, '#1E2F33', 3),
    g('translate(-26 -27) scale(1.083)', DRAWINGS[art]),
    c(0, -38, 6, RED, RED_EDGE, 2.4),
    c(-1.8, -39.8, 1.8, '#FFD3C8')
  );

/** Hub card: the explorer and the robot in front of the four pinned specimens found inside. */
export function renderDiscoveryWorldCardArtSvg(): string {
  return `<svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    ${r(0, 0, 360, 220, 0, '#D9B27F')}
    ${p('M0 0 H360 V220 H0 Z M14 14 V206 H346 V14 Z', '#8C5A33')}
    ${l('M14 14 H346 V206 H14 Z', '#5E3719', 3)}
    ${[[40, 62], [92, 30], [148, 78], [206, 36], [262, 84], [320, 40], [30, 128], [330, 122], [120, 128], [240, 132]].map(([x, y]) => l(`M${x} ${y} h5`, '#C0955D', 3)).join('')}
    ${pinnedCard(66, 72, -5, 'saturn', '#26325C')}
    ${pinnedCard(294, 72, 5, 'heart', '#FFF6EA')}
    ${pinnedCard(52, 164, 4, 'excavator', '#FFF6EA')}
    ${pinnedCard(308, 164, -4, 'rocket', '#CBE9F1')}
    ${e(180, 209, 74, 9, '#A87B48')}
    ${g('translate(172 124) scale(2.45)', explorerBustSvg('boy', 'excited'))}
    ${g('translate(214 44) scale(1.34) rotate(8)', botSvg('default-buddy'))}
  </svg>`;
}
