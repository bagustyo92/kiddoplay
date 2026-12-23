import { artFor } from './glyphs';
import { c, e, g, l, p, r } from './glyphs/pen';

/** Colours come from the stylesheet, so one drawing is a sunny day in light and a calm night in dark. */
const hue = (name: string): string => `var(--sc-${name})`;

const cloud = (x: number, y: number, size: number): string =>
  g(`translate(${x} ${y}) scale(${size})`, p('M-44 14 C-60 14 -60 -8 -42 -10 C-42 -28 -16 -34 -8 -20 C4 -34 30 -26 28 -8 C46 -10 50 14 32 14 Z', hue('cloud')), p('M-44 14 C-52 14 -56 8 -54 2 C-40 10 20 10 44 2 C46 8 42 14 32 14 Z', hue('cloud-low')));

const palm = (x: number, y: number, size: number, lean: number): string =>
  g(
    `translate(${x} ${y}) scale(${size * lean} ${size})`,
    p('M-5 0 C-2 -30 -4 -56 -16 -78 L-7 -82 C6 -58 10 -30 8 0 Z', hue('bark'), hue('bark-edge'), 3), l('M-2 -24 L7 -26 M-3 -44 L5 -47 M-8 -62 L0 -66', hue('bark-edge'), 3),
    p('M-12 -80 C-32 -100 -58 -92 -64 -70 C-50 -78 -40 -76 -34 -70 C-46 -68 -50 -54 -46 -42 C-36 -58 -22 -64 -12 -76 C0 -64 18 -60 24 -44 C32 -56 26 -68 16 -72 C26 -78 40 -74 48 -66 C46 -88 18 -100 -8 -82 C-4 -96 -14 -106 -28 -106 C-22 -98 -16 -90 -12 -80 Z', hue('leaf'), hue('leaf-edge'), 3)
  );

const tuft = (x: number, y: number): string => l(`M${x} ${y} C${x - 2} ${y - 7} ${x - 6} ${y - 9} ${x - 9} ${y - 9} M${x} ${y} C${x} ${y - 9} ${x + 1} ${y - 12} ${x + 2} ${y - 14} M${x} ${y} C${x + 3} ${y - 6} ${x + 7} ${y - 8} ${x + 10} ${y - 8}`, hue('leaf-edge'), 2.6);

const blossom = (x: number, y: number, fill: string): string =>
  Array.from({ length: 5 }, (_, i) => { const a = (Math.PI * 2 * i) / 5 - 1.57; return c(Number((x + Math.cos(a) * 5).toFixed(1)), Number((y + Math.sin(a) * 5).toFixed(1)), 3.8, fill); }).join('') + c(x, y, 3, '#FFC23D');

const pebble = (x: number, y: number, w: number): string => e(x, y, w, w * 0.46, hue('stone')) + e(x - w * 0.16, y - w * 0.12, w * 0.6, w * 0.2, hue('stone-lit'));

const stars = [[70, 60], [160, 30], [330, 70], [420, 28], [520, 66], [610, 34], [250, 112], [470, 120], [740, 100], [40, 130]]
  .map(([x, y], i) => c(x, y, i % 3 ? 2 : 3, '#FFF3C4'))
  .join('');

/** The ground the island toys stand on. Quiet in the middle, detailed along the shore. */
export function islandScene(): string {
  return `<svg viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    ${r(0, 0, 800, 270, 0, hue('sky'))}${p('M0 150 C140 120 260 176 400 146 C540 118 660 170 800 138 V270 H0 Z', hue('sky-low'))}
    <g class="ll-night-only">${stars}${g('translate(640 26) scale(0.78)', artFor('🌙') ?? '')}</g>
    <g class="ll-day-only">${g('translate(640 20) scale(0.86)', artFor('☀️') ?? '')}</g>
    ${cloud(170, 78, 1.15)}${cloud(420, 54, 0.8)}${cloud(560, 118, 0.64)}
    ${r(0, 224, 800, 236, 0, hue('sea'))}${p('M0 224 H800 V240 C700 232 560 246 400 238 C240 246 100 230 0 240 Z', hue('sea-lit'))}
    ${p('M54 226 C84 188 128 186 152 206 C172 194 204 206 216 226 Z', hue('hill-far'))}${p('M604 226 C628 200 664 196 688 212 C706 204 728 212 738 226 Z', hue('hill-far'))}
    ${l('M20 262 C32 256 42 256 52 262 M744 270 C754 264 766 264 778 270 M22 410 C36 402 50 402 64 410 M726 420 C740 412 756 412 770 420 M96 442 C110 434 124 434 138 442 M640 446 C654 438 668 438 682 446', hue('sea-lit'), 5)}
    ${p('M34 330 C30 254 190 226 400 226 C610 226 770 254 766 330 C762 412 620 444 400 444 C180 444 38 412 34 330 Z', hue('foam'))}
    ${p('M50 328 C46 262 200 236 400 236 C600 236 754 262 750 328 C746 402 608 432 400 432 C192 432 54 402 50 328 Z', hue('sand'))}
    ${p('M84 322 C80 268 220 244 400 244 C584 244 720 266 716 322 C712 384 590 410 400 408 C206 410 88 380 84 322 Z', hue('sand-edge'))}
    ${p('M92 316 C86 270 210 238 400 240 C590 238 714 268 708 316 C704 374 588 398 400 398 C212 398 98 370 92 316 Z', hue('grass'))}
    ${p('M112 306 C120 262 226 250 330 256 C430 262 398 312 300 322 C214 332 110 344 112 306 Z', hue('grass-lit'))}${p('M470 348 C520 318 640 304 684 326 C690 356 604 384 520 384 C462 384 436 368 470 348 Z', hue('grass-lit'))}
    ${p('M470 246 C520 226 600 232 640 258 C660 276 600 292 548 288 C492 288 444 266 470 246 Z', hue('grass-low'))}
    ${pebble(312, 420, 13)}${pebble(342, 426, 8)}${pebble(640, 398, 11)}${pebble(118, 388, 10)}
    ${palm(120, 300, 0.92, 1)}${palm(700, 312, 1.04, -1)}
    ${[[196, 284], [268, 356], [372, 270], [448, 374], [560, 262], [620, 344], [330, 318], [512, 322]].map(([x, y]) => tuft(x, y)).join('')}
    ${blossom(226, 372, '#FF8FB8')}${blossom(420, 290, '#FFFFFF')}${blossom(586, 368, '#FF8FB8')}${blossom(654, 296, '#FFFFFF')}${blossom(170, 330, '#FFFFFF')}
    ${g('translate(380 398)', p('M0 0 H40 L46 46 H-6 Z', hue('bark'), hue('bark-edge'), 3), l('M-2 14 H42 M-4 30 H44', hue('bark-edge'), 3))}
  </svg>`;
}
