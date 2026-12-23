import { guideParts, plumpStar, shapesOf } from './artwork';
import { brushColor } from './brushes';
import { INK, line, mark, mix, oval, placed, poly, shapesToSvg, slab, solid, type Shape } from './shapes';
import type { MagicBrushId, MagicTraceCategoryId } from './types';

const icon = (body: string) => `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${body}</svg>`;

const pip = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="2.3" fill="var(--mgc-surface)"/>`;

export const MGC_ICONS = {
  back: icon(
    '<path d="M13.3 4.9 3.3 14.2a2.4 2.4 0 0 0 0 3.6l10 9.3c1.6 1.4 4 .3 4-1.8V21.5H26a3 3 0 0 0 3-3v-5a3 3 0 0 0-3-3h-8.7V6.7c0-2.1-2.4-3.2-4-1.8Z"/>'
  ),
  gear: icon(
    '<path fill-rule="evenodd" d="M13.3 2.6a1 1 0 0 1 1-.8h3.4a1 1 0 0 1 1 .8l.7 3.3 2.3 1 2.9-1.9a1 1 0 0 1 1.2.1l2.4 2.4a1 1 0 0 1 .1 1.3l-1.8 2.8.9 2.3 3.4.7a1 1 0 0 1 .8 1v3.3a1 1 0 0 1-.8 1l-3.4.7-.9 2.3 1.8 2.9a1 1 0 0 1-.1 1.2l-2.4 2.4a1 1 0 0 1-1.2.2l-2.9-1.9-2.3.9-.7 3.4a1 1 0 0 1-1 .8h-3.4a1 1 0 0 1-1-.8l-.7-3.4-2.3-.9-2.9 1.9a1 1 0 0 1-1.2-.2L3.8 27a1 1 0 0 1-.1-1.2l1.8-2.9-.9-2.3-3.3-.7a1 1 0 0 1-.8-1v-3.3a1 1 0 0 1 .8-1l3.3-.7.9-2.3-1.8-2.8a1 1 0 0 1 .1-1.3l2.4-2.4a1 1 0 0 1 1.2-.1l2.9 1.9 2.3-1Zm2.7 8.9a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4Z"/>'
  ),
  dice: icon(
    `<rect x="3" y="3" width="26" height="26" rx="6.5"/>${pip(10, 10)}${pip(22, 10)}${pip(16, 16)}${pip(10, 22)}${pip(22, 22)}`
  ),
  album: icon(
    '<path d="M6 5.5A3.5 3.5 0 0 1 9.5 2H25a2 2 0 0 1 2 2v24a2 2 0 0 1-2 2H9.5A3.5 3.5 0 0 1 6 26.5Z"/><path d="M3 8h6M3 16h6M3 24h6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path fill="var(--mgc-surface)" d="m18 8.5 2.2 4.7 5.1.6-3.8 3.5 1 5.1-4.5-2.6-4.5 2.6 1-5.1-3.8-3.5 5.1-.6Z"/>'
  ),
  replay: icon(
    '<path d="M16 6.5a9.7 9.7 0 1 0 9.5 11.7" fill="none" stroke="currentColor" stroke-width="4.6" stroke-linecap="round"/><path d="M14.6 1.5v10.2a1.2 1.2 0 0 0 1.9 1l7-5a1.3 1.3 0 0 0 0-2.1l-7-5a1.2 1.2 0 0 0-1.9.9Z"/>'
  ),
  next: icon(
    '<path d="M18.7 4.9 28.7 14.2a2.4 2.4 0 0 1 0 3.6l-10 9.3c-1.6 1.4-4 .3-4-1.8V21.5H6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3h8.7V6.7c0-2.1 2.4-3.2 4-1.8Z"/>'
  ),
  close: icon(
    '<path d="M7.5 7.5l17 17M24.5 7.5l-17 17" stroke="currentColor" stroke-width="5.4" stroke-linecap="round"/>'
  ),
  undo: icon(
    '<path d="M11.5 3.6 3.3 10.7a1.7 1.7 0 0 0 0 2.6l8.2 7.1c1.1.9 2.8.1 2.8-1.3v-3.6h4.6a4.9 4.9 0 0 1 0 9.8h-6.2a2.5 2.5 0 0 0 0 5h6.2a9.9 9.9 0 0 0 0-19.8h-4.6V4.9c0-1.4-1.7-2.2-2.8-1.3Z"/>'
  ),
  eraser: icon(
    '<path d="M17.9 4.2a3.6 3.6 0 0 1 5.1 0l5 5a3.6 3.6 0 0 1 0 5.1L15.7 26.5H9.3L4 21.2a3.6 3.6 0 0 1 0-5.1Z"/><path d="m11 11.1 10.2 10.2" stroke="var(--mgc-surface)" stroke-width="2.6"/><path d="M5 29h22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'
  ),
  stamp: icon(
    '<path d="M16 2a6 6 0 0 0-5.4 8.6c1 2 1.9 3.7 1.9 5.9H8a4 4 0 0 0-4 4V24h24v-3.5a4 4 0 0 0-4-4h-4.5c0-2.2.9-3.9 1.9-5.9A6 6 0 0 0 16 2Z"/><path d="M6 28.5h20" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>'
  ),
  star: `<svg viewBox="14 14 72 72" aria-hidden="true">${shapesToSvg(plumpStar('#ffc933', 34))}</svg>`,
  pencil: icon(
    '<path d="M21.8 3.3a3.2 3.2 0 0 1 4.5 0l2.4 2.4a3.2 3.2 0 0 1 0 4.5L12.2 26.7l-8.3 2.2a.9.9 0 0 1-1-1.1l2.2-8.2Z"/><path d="m18.7 6.9 6.4 6.4" stroke="var(--mgc-surface)" stroke-width="2.2"/>'
  ),
  sizeSmall: icon('<circle cx="16" cy="16" r="5.5"/>'),
  sizeBig: icon('<circle cx="16" cy="16" r="11.5"/>'),
} as const;

const glyph = (text: string) =>
  `<svg viewBox="0 0 32 32" aria-hidden="true"><text x="16" y="26" text-anchor="middle" font-family="var(--kp-font-kids)" font-weight="700" font-size="29" fill="currentColor">${text}</text></svg>`;

export const CATEGORY_ICONS: Record<MagicTraceCategoryId, string> = {
  prewriting: icon(
    '<path d="M3.5 19.5c3.2-9.5 8-9.5 11 -3.5s7.8 6 14-3.5" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>'
  ),
  uppercase: glyph('A'),
  lowercase: glyph('a'),
  numbers: glyph('1'),
  drawings: icon(
    '<path d="M15 3.6 2.7 14.1a1.6 1.6 0 0 0 1 2.8h1.8V26A3 3 0 0 0 8.5 29h15a3 3 0 0 0 3-3v-9.1h1.8a1.6 1.6 0 0 0 1-2.8L17 3.6a1.6 1.6 0 0 0-2 0Z"/><path fill="var(--mgc-surface)" d="M12.8 29v-6.4a3.2 3.2 0 0 1 6.4 0V29Z"/>'
  ),
  dots: icon(
    '<path d="M6.5 24.5 11 8.5l14 3.5-3 13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="1.5 4" stroke-linecap="round"/><circle cx="6.5" cy="24.5" r="4.3"/><circle cx="11" cy="7.5" r="4.3"/><circle cx="25.3" cy="12" r="4.3"/><circle cx="21.5" cy="25.5" r="4.3"/>'
  ),
};

/* ---- the surprise box: shelf, play view and the opening scene show this same box ---- */

const WOOD = '#d8954f';
const TIN = '#4d63d9';

const BOX_FRONT: Shape[] = [
  solid(slab(12, 46, 76, 42, 5), WOOD, 3, 3),
  line('M14 60H86M14 74H86', mix(WOOD, INK, 0.34), 1.8),
  solid('M22 46H33V88H22ZM67 46H78V88H67Z', TIN, 0, 2.2),
  mark(oval(27.5, 53, 1.7) + oval(72.5, 53, 1.7) + oval(27.5, 81, 1.7) + oval(72.5, 81, 1.7), '#dfe5ff'),
];

const BOX_LID: Shape[] = [
  solid('M9 48V38C9 27 17 20 29 20H71C83 20 91 27 91 38V48Z', mix(WOOD, '#ffffff', 0.16), 3, 3),
  line('M12 36C16 28 22 27 29 27H71', mix(WOOD, '#ffffff', 0.55), 2.4),
  solid('M22 48V21.5C25.5 20 29 20 33 20V48ZM67 48V20C71 20 74.5 20 78 21.5V48Z', TIN, 0, 2.2),
];

const BOX_LOCK: Shape[] = placed(plumpStar('#ffc933', 38), 50, 50, 0.31);

export const boxArt = (): string =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg([...BOX_FRONT, ...BOX_LID, ...BOX_LOCK])}</svg>`;

/** Lid thrown back: its inside shows above the box. */
const BOX_OPEN: Shape[] = [
  solid('M9 52L16 13H84L91 52Z', mix(WOOD, '#ffffff', 0.16), 0, 3),
  solid('M18 52L23 20H77L82 52Z', '#7d4a22', 0, 2.4),
  solid(slab(12, 42, 76, 24, 4), '#4f2c12', 0, 3),
];

/** The same box with its lid as a separate piece, so that CSS can flip it open. */
export const boxParts = () => ({
  back: `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg(BOX_OPEN)}</svg>`,
  front: `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg(BOX_FRONT)}</svg>`,
  lid: `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg([...BOX_LID, ...BOX_LOCK])}</svg>`,
});

/** Wrapped present: a brush or a guide that is still to come. */
export const GIFT: Shape[] = [
  solid(slab(20, 46, 60, 40, 5), '#aab2e6'),
  solid(slab(15, 32, 70, 17, 5), '#c3c9f2'),
  solid('M44 32H56V86H44Z', '#f28c38', 0, 2.2),
  solid('M50 32C38 32 27 26 31 17C35 9 47 16 50 32C53 16 65 9 69 17C73 26 62 32 50 32Z', '#f8a65c'),
];

export const paintBrushArt = (): string =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg([
    solid('M58 44L84 12C88 7 95 13 91 18L66 51Z', '#4d63d9', 2, 3.4),
    solid(poly(50, 48, 60, 40, 70, 49, 62, 59), '#d5dbf2', 2, 3.4),
    solid('M51 47L62 59C62 74 46 88 14 86C26 78 27 70 30 62C33 53 42 46 51 47Z', '#ff6b8f', 2.4, 3.4),
    line('M36 64C34 72 30 78 26 81', '#ffc2d1', 3.4),
  ])}</svg>`;

/** Flat crayon for the hub card. In the game the barrel carries the real ink texture instead. */
const flatCrayon = (id: MagicBrushId): Shape[] => {
  const color = brushColor(id);
  return [
    solid('M36 34L46 8C47.5 4 52.5 4 54 8L64 34Z', mix(color, '#ffffff', 0.2), 2, 3),
    solid(slab(32, 32, 36, 76, 4), color, 2, 3),
    mark('M32 42H68V49H32ZM32 90H68V97H32Z', mix(color, INK, 0.4)),
  ];
};

export function renderMagicTraceCardArtSvg(): string {
  const letterLane = 'M126 44L80 162M126 44L172 162M96 124H156';
  const guide = guideParts('star').flatMap((p) => p.shapes);
  const crayons: MagicBrushId[] = ['crayon', 'sparkles', 'bubbles', 'neon'];
  return `
  <svg viewBox="0 0 360 220" class="card-art-svg" aria-hidden="true">
    <clipPath id="mgcCardClip"><rect width="360" height="220" rx="28"/></clipPath>
    <g clip-path="url(#mgcCardClip)">
      <rect width="360" height="220" fill="#e7c08c"/>
      <path d="M0 74H360M0 148H360" stroke="#c4935a" stroke-width="3"/>
      <path d="M0 22C70 14 130 30 230 20S330 26 360 20M0 52C90 60 170 44 360 54M0 100C120 92 210 112 360 98M0 126C80 134 220 118 360 128M0 176C100 168 230 186 360 174M0 202C120 210 240 196 360 204" fill="none" stroke="#d7ab73" stroke-width="2.6"/>
      <g transform="rotate(-3 130 110)">
        <rect x="35" y="20" width="190" height="190" fill="#a87443" opacity="0.45"/>
        <rect x="31" y="14" width="190" height="190" fill="#fffaeb"/>
        <path d="M31 44H221M31 164H221" stroke="#a9b6e8" stroke-width="2.6"/>
        <path d="M31 104H221" stroke="#a9b6e8" stroke-width="2.6" stroke-dasharray="8 7"/>
        <path d="M52 14V204" stroke="#f2a7b5" stroke-width="2.6"/>
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="${letterLane}" stroke="#3d4fb8" stroke-width="24"/>
          <path d="${letterLane}" stroke="#ffffff" stroke-width="18"/>
          <path d="${letterLane}" stroke="#7f8cdb" stroke-width="3.4" stroke-dasharray="0.5 9"/>
          <path d="M126 44L103 103" stroke="#a83046" stroke-width="24"/>
          <path d="M126 44L103 103" stroke="#ff5d73" stroke-width="19"/>
          <path d="M122 48L102 100" stroke="#ff9aa8" stroke-width="4"/>
        </g>
        <path d="M108 8h38v17h-38z" fill="#f28c38" opacity="0.85"/>
        ${shapesToSvg(placed(guide, 101, 108, 0.62))}
      </g>
      ${shapesToSvg(placed(shapesOf('art-apple'), 288, 62, 0.94))}
      <rect x="230" y="136" width="152" height="96" rx="12" fill="#3d4fb8"/>
      <rect x="238" y="144" width="136" height="90" rx="7" fill="#26348a"/>
      ${crayons.map((id, i) => shapesToSvg(placed(flatCrayon(id), 258 + i * 29, 178, 0.84, 0))).join('')}
      <rect x="230" y="194" width="152" height="40" fill="#4d63d9"/>
      <path d="M230 194H382" stroke="#26348a" stroke-width="4"/>
    </g>
  </svg>`;
}
