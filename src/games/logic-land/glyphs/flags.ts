import type { CountryId } from '../types';
import { c, g, l, p, r, starPath } from './pen';

/** Flags are drawn on a 90 x 60 cloth, then placed on the 100 x 100 picture. */
const bands = (upright: boolean, ...fills: string[]): string =>
  fills
    .map((fill, i) => {
      const step = (upright ? 90 : 60) / fills.length;
      return upright ? r(i * step, 0, step, 60, 0, fill) : r(0, i * step, 90, step, 0, fill);
    })
    .join('');

const cut = (x: number, y: number, w: number, h: number, art: string): string =>
  `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 90 60" preserveAspectRatio="none" overflow="hidden" style="overflow:hidden;width:${w}px;height:${h}px">${art}</svg>`;

const star = (x: number, y: number, size: number, fill: string, points = 5, turn = 0): string =>
  `<path d="${starPath(0, 0, size, size * (points === 7 ? 0.46 : 0.382), points)}" fill="${fill}" transform="translate(${x} ${y}) rotate(${turn})"/>`;

const UNION_JACK =
  r(0, 0, 90, 60, 0, '#012169') +
  `<path d="M0 0 L90 60 M90 0 L0 60" stroke="#FFFFFF" stroke-width="12" stroke-linecap="butt"/>` +
  p('M45 30 L90 60 L92.2 56.7 L47.2 26.7 Z M0 0 L45 30 L42.8 33.3 L-2.2 3.3 Z M45 30 L90 0 L87.8 -3.3 L42.8 26.7 Z M45 30 L0 60 L2.2 63.3 L47.2 33.3 Z', '#C8102E') +
  `<path d="M45 0 V60 M0 30 H90" stroke="#FFFFFF" stroke-width="20" stroke-linecap="butt"/><path d="M45 0 V60 M0 30 H90" stroke="#C8102E" stroke-width="12" stroke-linecap="butt"/>`;

const bars = (x: number, y: number, turn: number, rows: readonly boolean[]): string =>
  g(
    `translate(${x} ${y}) rotate(${turn})`,
    rows.map((whole, i) => (whole ? r(-7.5, i * 4.6 - 5.8, 15, 2.6, 0, '#1B1B1F') : r(-7.5, i * 4.6 - 5.8, 6.7, 2.6, 0, '#1B1B1F') + r(0.8, i * 4.6 - 5.8, 6.7, 2.6, 0, '#1B1B1F'))).join('')
  );

const CLOTH: Readonly<Record<CountryId, string>> = {
  id: bands(false, '#EF2B2D', '#FFFFFF'),
  jp: r(0, 0, 90, 60, 0, '#FFFFFF') + c(45, 30, 18, '#BC002D'),
  fr: bands(true, '#0055A4', '#FFFFFF', '#EF4135'),
  it: bands(true, '#009246', '#FFFFFF', '#CE2B37'),
  nl: bands(false, '#AE1C28', '#FFFFFF', '#21468B'),
  eg:
    bands(false, '#CE1126', '#FFFFFF', '#111827') +
    p('M45 21 C47 21 48 23 47.4 25 L54 23.4 V34 L48.6 36 H51 V38.6 H39 V36 H41.4 L36 34 V23.4 L42.6 25 C42 23 43 21 45 21 Z', '#C09300') + p('M42.6 27.6 H47.4 V32 L45 34.4 L42.6 32 Z', '#FFFFFF'),
  us:
    Array.from({ length: 13 }, (_, i) => r(0, (i * 60) / 13, 90, 60 / 13 + 0.1, 0, i % 2 ? '#FFFFFF' : '#B22234')).join('') +
    r(0, 0, 38, 32.3, 0, '#3C3B6E') +
    Array.from({ length: 9 }, (_, row) => Array.from({ length: row % 2 ? 5 : 6 }, (_, i) => star((row % 2 ? 6.3 : 3.2) + i * 6.32, 3.4 + row * 3.2, 1.75, '#FFFFFF')).join('')).join(''),
  gb: UNION_JACK,
  cn:
    r(0, 0, 90, 60, 0, '#DE2910') + star(15, 15, 9, '#FFDE00') +
    [[30, 6, -59], [36, 12, -8], [36, 21, 16], [30, 27, 39]].map(([x, y, turn]) => star(x, y, 3.2, '#FFDE00', 5, turn)).join(''),
  au:
    r(0, 0, 90, 60, 0, '#00008B') + cut(0, 0, 45, 30, UNION_JACK) + star(22.5, 45, 9, '#FFFFFF', 7) +
    star(67.5, 50, 4.6, '#FFFFFF', 7) + star(56.3, 26.3, 4.6, '#FFFFFF', 7) + star(67.5, 10, 4.6, '#FFFFFF', 7) + star(77.5, 22.3, 4.6, '#FFFFFF', 7) + star(72, 32.5, 2.9, '#FFFFFF'),
  br:
    r(0, 0, 90, 60, 0, '#009C3B') + p('M7.7 30 L45 7.3 L82.3 30 L45 52.7 Z', '#FFDF00') + c(45, 30, 15, '#002776') +
    p('M30.4 26.6 C41 24.6 53 28.4 59.2 35.4 L58 37.6 C51.6 31.2 41 27.4 30 29.6 Z', '#FFFFFF') +
    [[37, 36], [42, 40], [47, 36.6], [51, 41], [44, 33.4], [54, 36.6], [49, 23]].map(([x, y]) => c(x, y, 0.95, '#FFFFFF')).join(''),
  in:
    bands(false, '#FF9933', '#FFFFFF', '#138808') + c(45, 30, 8.4, 'none', '#000080', 1.5) + c(45, 30, 1.7, '#000080') +
    `<path d="${Array.from({ length: 12 }, (_, i) => { const a = (Math.PI * i) / 12; const x = Math.cos(a) * 8; const y = Math.sin(a) * 8; return `M${(45 - x).toFixed(1)} ${(30 - y).toFixed(1)}L${(45 + x).toFixed(1)} ${(30 + y).toFixed(1)}`; }).join('')}" stroke="#000080" stroke-width="0.7"/>`,
  mx:
    bands(true, '#006847', '#FFFFFF', '#CE1126') +
    p('M44 20 C49 18 53 22 52.4 26 L56 29 L51 31 C51 35 47 37.6 43.4 36.4 C39 35.6 37 31 39.4 27.4 C41 25 43 25 44.4 23.4 L41.4 22.6 Z', '#8A5A2B', '#5A3614', 1.2) + c(46.4, 22.4, 0.9, '#FFFFFF') +
    l('M37 34 C38 43 52 43 54 34', '#1F7A3A', 2.8) + l('M45 37 V41', '#1F7A3A', 2.4),
  kr:
    r(0, 0, 90, 60, 0, '#FFFFFF') +
    g('translate(45 30) rotate(-56.31) scale(1.25)', c(0, 0, 12, '#CD2E3A'), p('M0 -12 A6 6 0 0 0 0 0 A6 6 0 0 1 0 12 A12 12 0 0 1 0 -12 Z', '#0047A0')) +
    bars(17.9, 12, -56.31, [true, true, true]) + bars(72.1, 12, 56.31, [false, true, false]) + bars(17.9, 48, 56.31, [true, false, true]) + bars(72.1, 48, -56.31, [false, false, false]),
  ca:
    r(0, 0, 90, 60, 0, '#FFFFFF') + r(0, 0, 22.5, 60, 0, '#FF0000') + r(67.5, 0, 22.5, 60, 0, '#FF0000') +
    `<path fill="#FF0000" transform="translate(45 30) scale(0.0116) translate(-4800 -2400)" d="M4890 4430l-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z"/>`,
};

const flag = (cloth: string): string =>
  `<svg x="3" y="18.7" width="94" height="62.6" viewBox="0 0 90 60" overflow="hidden" style="overflow:hidden;width:94px;height:62.6px">${cloth}</svg><rect x="3" y="18.7" width="94" height="62.6" rx="2" fill="none" stroke="#33425E" stroke-width="3.6"/>`;

export const FLAGS = Object.fromEntries(
  Object.entries(CLOTH).map(([id, cloth]) => [id, flag(cloth)])
) as Readonly<Record<CountryId, string>>;

