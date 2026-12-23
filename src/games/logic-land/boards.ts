import type { LogicLabelLang } from '../../core/types';
import { faceStyle, renderPaint, renderPrint, renderTokenSvg } from './artwork';
import type { LogicSessionEngine } from './engine';
import { picture, shared } from './glyphs';
import { c, e, l, p } from './glyphs/pen';
import { HAND } from './glyphs/signs';
import { star } from './icons';
import {
  resolveLabel,
  type ChoicePuzzle,
  type ColorMixPuzzle,
  type LogicPuzzle,
  type MelodyPuzzle,
  type OrderPuzzle,
  type SlotBuilderPuzzle,
  type SortPuzzle,
  type SudokuPuzzle,
  type SymmetryPuzzle,
  type VisualToken,
} from './types';

export type PuzzleSnapshot = ReturnType<LogicSessionEngine['getSnapshot']>['current'];

/** What the child has picked up or is pointing at, held by the view between redraws. */
export interface Cursor {
  sortItemId: string | null;
  paintIdx: number;
  sudokuCell: [number, number] | null;
  slotId: string | null;
}

interface Tile {
  token: VisualToken;
  /** Data attribute the view listens to. */
  hook: string;
  state?: string;
  off?: boolean;
  hint?: boolean;
  extra?: string;
  name?: string;
}

const each = <T>(items: readonly T[], draw: (item: T, index: number) => string): string => items.map(draw).join('');

const hand = (): string => `<span class="ll-hand">${shared('hand', HAND)}</span>`;

const word = (token: VisualToken, lang: LogicLabelLang): string => {
  const text = resolveLabel(token.label, lang);
  return text ? `<span class="ll-word">${text}</span>` : '';
};

const spokenName = (token: VisualToken, lang: LogicLabelLang, fallback: string): string =>
  resolveLabel(token.label, lang === 'off' ? 'id' : lang) ||
  (token.kind === 'count-dots' ? String(token.count) : token.kind === 'number' || token.kind === 'letter' ? token.glyph : (token.shape ?? token.texture)) ||
  fallback;

const isBlank = (token: VisualToken): boolean => token.glyph === '?' && (token.kind === 'number' || token.kind === 'letter');

const blank = (cls = ''): string => `<span class="ll-slot ${cls}"><b>?</b></span>`;

/** A printed card that only shows something. It lies flat, so it does not look pressable. */
const card = (token: VisualToken, lang: LogicLabelLang, cls = ''): string =>
  isBlank(token) ? blank(cls) : `<span class="ll-card ${cls}" style="${faceStyle(token)}">${renderTokenSvg(token)}${word(token, lang)}</span>`;

/** A thick piece the child can press. */
const tile = (t: Tile, lang: LogicLabelLang, index: number): string => `
  <button type="button" class="ll-tile ${t.state ?? ''} ${t.hint ? 'is-hint' : ''}" ${t.hook} style="${faceStyle(t.token)}"
    aria-label="${t.name ?? spokenName(t.token, lang, `${index + 1}`)}" ${t.off ? 'disabled' : ''}>
    ${renderTokenSvg(t.token)}${word(t.token, lang)}${t.extra ?? ''}${t.hint ? hand() : ''}
  </button>`;

const seal = (): string => `<span class="ll-seal">${star()}</span>`;

const sign = (glyph: string): string => `<span class="ll-sign">${glyph === '=' || glyph === '+' ? `<b>${glyph}</b>` : picture(glyph === '→' ? '➡️' : glyph)}</span>`;

function choicePrompt(q: ChoicePuzzle, lang: LogicLabelLang): string {
  const meta = q.promptMeta;
  switch (q.layout) {
    case 'odd-one-out':
      return '';
    case 'pattern':
      return `<div class="ll-prompt ll-strip" style="--n:${q.promptTokens.length}">${each(q.promptTokens, (t) => card(t, 'off'))}</div>`;
    case 'matrix-2x2':
      return `<div class="ll-prompt ll-quad">${each(q.promptTokens, (t) => card(t, 'off'))}</div>`;
    case 'pair-arrow':
      return `<div class="ll-prompt ll-pair">${card(q.promptTokens[0], lang)}${sign(meta?.operator ?? '→')}${blank()}</div>`;
    case 'balance': {
      const side = (tokens: readonly VisualToken[]) => `<div class="ll-pan">${each(tokens, (t) => card(t, lang))}</div>`;
      return `
        <div class="ll-prompt ll-seesaw is-${meta?.tilt ?? 'level'}">
          <div class="ll-plank">${side(meta?.leftTokens ?? [])}${side(meta?.rightTokens ?? [])}</div>
          <svg class="ll-stand" viewBox="0 0 100 60" aria-hidden="true"><path d="M50 4 L82 56 H18 Z" fill="#F0584E" stroke="#8A1A14" stroke-width="4" stroke-linejoin="round"/><circle cx="50" cy="28" r="6" fill="#FFC23D" stroke="#8F6200" stroke-width="3"/></svg>
        </div>`;
    }
    case 'magic-sum': {
      const v = meta?.gridValues ?? [1, 1, 1, null];
      const rows = meta?.rowSums ?? [2, 2];
      const cols = meta?.colSums ?? [2, 2];
      const cell = (n: number | null) => (n === null ? blank() : `<span class="ll-card">${renderPrint(String(n), '#2459B5')}</span>`);
      const sum = (n: number) => `<span class="ll-sum"><small>=</small>${n}</span>`;
      return `<div class="ll-prompt ll-sums">${cell(v[0])}${cell(v[1])}${sum(rows[0])}${cell(v[2])}${cell(v[3])}${sum(rows[1])}${sum(cols[0])}${sum(cols[1])}</div>`;
    }
    case 'sound':
      return `
        <div class="ll-prompt">
          <button type="button" class="ll-tile ll-listen" data-listen aria-label="Play Sound">
            <span class="ll-token">${picture('🔊')}</span><span class="ll-motif">${picture(meta?.audioCue?.icon ?? '🎵')}</span>
          </button>
        </div>`;
    default:
      return `<div class="ll-prompt">${card(q.promptTokens[0], lang, 'is-hero')}</div>`;
  }
}

function choiceBoard(q: ChoicePuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang): string {
  const prompt = choicePrompt(q, lang);
  return `
    <div class="ll-board is-${q.layout} has-${q.options.length}">
      ${prompt}
      <div class="ll-answers n-${q.options.length}">
        ${each(q.options, (opt, i) => {
          const right = opt.id === q.correctOptionId;
          const down = snap.dimmedOptionIds.includes(opt.id);
          return tile(
            {
              token: opt.token,
              hook: `data-choice-id="${opt.id}"`,
              state: down ? 'is-down' : snap.solved && right ? 'is-right' : '',
              off: down || snap.solved,
              hint: snap.hintLevel >= 2 && right && !snap.solved,
              extra: snap.solved && right ? seal() : '',
            },
            lang,
            i
          );
        })}
      </div>
    </div>`;
}

function sortBoard(q: SortPuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang, cursor: Cursor): string {
  const active = q.items.find((it) => it.id === cursor.sortItemId && !snap.sortedItemIds.includes(it.id)) ?? q.items.find((it) => !snap.sortedItemIds.includes(it.id));
  return `
    <div class="ll-board is-sort">
      <div class="ll-bins n-${q.buckets.length}">
        ${each(q.buckets, (b) => {
          const inside = q.items.filter((it) => it.bucketId === b.id && snap.sortedItemIds.includes(it.id));
          const hint = snap.hintLevel >= 2 && active?.bucketId === b.id;
          return `
            <button type="button" class="ll-bin ${hint ? 'is-hint' : ''}" data-bucket-id="${b.id}" style="--bin:${b.color}"
              aria-label="${spokenName(b.token, lang, b.id)}, ${inside.length}">
              <span class="ll-bin-inside">${each(inside, (it) => renderTokenSvg(it.token))}</span>
              <span class="ll-bin-front"><span class="ll-bin-plate" style="${faceStyle(b.token)}">${renderTokenSvg(b.token)}${word(b.token, lang)}</span></span>
              ${hint ? hand() : ''}
            </button>`;
        })}
      </div>
      <div class="ll-tray n-${q.items.length}">
        ${each(q.items, (it, i) => {
          const gone = snap.sortedItemIds.includes(it.id);
          return tile({ token: it.token, hook: `data-sort-item="${it.id}"`, state: gone ? 'is-gone' : it === active ? 'is-held' : '', off: gone }, lang, i);
        })}
      </div>
    </div>`;
}

function orderBoard(q: OrderPuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang): string {
  const nextId = q.correctOrderIds[snap.orderedIds.length];
  return `
    <div class="ll-board is-order">
      <div class="ll-line n-${q.items.length}">
        ${each(q.correctOrderIds, (_, i) => {
          const placed = q.items.find((it) => it.id === snap.orderedIds[i]);
          const arrow = i ? `<span class="ll-step-arrow">${picture(q.directionIcon)}</span>` : '';
          return arrow + (placed ? card(placed, lang, 'is-set') : `<span class="ll-slot ${i === snap.orderedIds.length ? 'is-next' : ''}"><b>${i + 1}</b></span>`);
        })}
      </div>
      <div class="ll-tray n-${q.items.length}">
        ${each(q.items, (it, i) => {
          const used = snap.orderedIds.includes(it.id);
          return tile({ token: it, hook: `data-order-item="${it.id}"`, state: used ? 'is-gone' : '', off: used || snap.solved, hint: snap.hintLevel >= 2 && it.id === nextId }, lang, i);
        })}
      </div>
    </div>`;
}

/** An open pot. The paint inside is the only thing that changes. */
const potArt = (paint: string): string =>
  p('M10 34 C10 22 90 22 90 34 L84 88 C82 98 18 98 16 88 Z', '#DCE6F5', '#3A4B66') + e(50, 34, 40, 11, paint, '#3A4B66') + l('M10 38 C0 54 8 70 18 72', '#3A4B66', 5) + p('M30 60 H70 V80 H30 Z', '#FFFFFF', '#3A4B66', 3.4);

const pot = (color: string | null): string =>
  color ? `<span class="ll-token">${shared(`pot/${color}`, potArt(color) + p('M22 39 C24 62 36 62 38 43 C42 45 46 45 48 44 C50 72 62 72 64 43 L64 40 H22 Z', color))}</span>` : `<span class="ll-token">${shared('pot/empty', potArt('#FFFFFF'))}</span>`;

function mixBoard(q: ColorMixPuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang): string {
  const forward = q.mode === 'forward';
  const colorOf = (id: string | undefined): string | null => q.palette.find((x) => x.id === id)?.color ?? null;
  const paint = (color: string | null) => (color ? `<span class="ll-card is-set"><span class="ll-token">${renderPaint(color)}</span></span>` : blank());
  const [one, two] = forward ? q.sourceColors.map((x) => x.color) : [colorOf(snap.selectedMixIds[0]), colorOf(snap.selectedMixIds[1])];
  const result = !forward || snap.solved ? q.targetColor.color : null;
  return `
    <div class="ll-board is-mix">
      <div class="ll-prompt ll-recipe">
        ${paint(one)}${sign('+')}${paint(two)}${sign('=')}
        <span class="ll-pot ${snap.solved ? 'is-right' : ''}">${pot(result)}${result ? '' : '<b>?</b>'}</span>
      </div>
      <div class="ll-answers n-${q.palette.length}">
        ${each(q.palette, (opt, i) => {
          const down = snap.dimmedOptionIds.includes(opt.id);
          const picked = snap.selectedMixIds.includes(opt.id);
          const right = forward ? opt.id === q.targetColor.id : q.sourceColors.some((x) => x.id === opt.id);
          return tile(
            {
              token: { id: opt.id, kind: 'color-swatch', color: opt.color, label: opt.label },
              hook: `data-mix-id="${opt.id}"`,
              state: down ? 'is-down' : picked ? 'is-gone' : '',
              off: down || picked || snap.solved,
              hint: snap.hintLevel >= 2 && right && !picked && !snap.solved,
            },
            lang,
            i
          );
        })}
      </div>
    </div>`;
}

const drumArt = (color: string): string =>
  p('M8 36 V72 C8 98 92 98 92 72 V36 Z', color, '#1F2F46') + l('M9 50 L26 86 L42 56 L58 56 L74 86 L91 50', '#FFFFFF', 5) + e(50, 36, 42, 20, '#FFF4DC', '#1F2F46') + c(50, 36, 12, 'none', '#E3C994', 4);

function melodyBoard(q: MelodyPuzzle, snap: PuzzleSnapshot): string {
  const done = snap.melodyInputIds.length;
  const drums = q.instrumentMode === 'drum';
  return `
    <div class="ll-board is-melody">
      <div class="ll-prompt ll-tune">
        <button type="button" class="ll-tile ll-listen" data-replay-melody aria-label="Play Melody Again">
          <span class="ll-token">${picture('🔊')}</span><span class="ll-motif">${picture(drums ? '🥁' : '🎵')}</span>
        </button>
        <ol class="ll-notes" aria-label="${done} / ${q.sequence.length}">
          ${each(q.sequence, (_, i) => `<li class="${i < done ? 'is-done' : i === done ? 'is-next' : ''}">${i < done ? picture('🎵') : ''}</li>`)}
        </ol>
      </div>
      <div class="ll-keys is-${q.instrumentMode}">
        ${each(q.keys, (k, i) => {
          const hint = snap.hintLevel >= 2 && k.id === q.sequence[done];
          return `
            <button type="button" class="ll-key ${hint ? 'is-hint' : ''}" data-melody-key="${k.id}" style="--key:${k.color};--long:${100 - i * 8}%" aria-label="${k.noteLabel}" ${snap.solved ? 'disabled' : ''}>
              ${drums ? shared(`drum/${k.color}`, drumArt(k.color)) : '<i></i>'}
              <span class="ll-key-name">${k.noteLabel}</span>
              ${hint ? hand() : ''}
            </button>`;
        })}
      </div>
    </div>`;
}

function hintCell(q: SymmetryPuzzle, snap: PuzzleSnapshot): string {
  if (snap.hintLevel < 2) return '';
  for (let r = 0; r < q.rows; r++) {
    for (let col = q.mode === 'mirror' ? q.cols / 2 : 0; col < q.cols; col++) {
      if (q.targetGrid[r][col] > 0 && snap.symmetryGrid[r][col] !== q.targetGrid[r][col]) return `${r}/${col}`;
    }
  }
  return '';
}

function symmetryBoard(q: SymmetryPuzzle, snap: PuzzleSnapshot, cursor: Cursor): string {
  const hinted = hintCell(q, snap);
  const paint = (val: number) => (val > 0 ? `--paint:${q.palette[val - 1]}` : '');
  const canvas = each(snap.symmetryGrid, (row, r) =>
    each(row, (val, col) => {
      const locked = q.mode === 'mirror' && col < q.cols / 2;
      const hint = hinted === `${r}/${col}`;
      return `
        <button type="button" class="ll-peg ${val > 0 ? 'is-painted' : ''} ${locked ? 'is-locked' : ''} ${hint ? 'is-hint' : ''}" data-sym-r="${r}" data-sym-c="${col}"
          style="${paint(val)}" aria-label="${r + 1}, ${col + 1}" ${locked || snap.solved ? 'disabled' : ''}>
          ${hint ? `<i style="${paint(q.targetGrid[r][col])}"></i>${hand()}` : ''}
        </button>`;
    })
  );
  const grid = (inner: string, cls: string) => `<div class="ll-grid ${cls}" style="--n:${q.cols}">${inner}</div>`;
  const model = q.mode === 'mosaic' ? grid(each(q.referenceGrid, (row) => each(row, (val) => `<span class="ll-peg is-model ${val > 0 ? 'is-painted' : ''}" style="${paint(val)}"></span>`)), 'is-model') + sign('→') : '';
  return `
    <div class="ll-board is-${q.mode}">
      <div class="ll-canvas">${model}${grid(canvas, q.mode === 'mirror' ? 'is-mirror' : '')}</div>
      ${
        q.palette.length > 1
          ? `<div class="ll-paints">${each(q.palette, (hex, i) => `
              <button type="button" class="ll-tile ll-paint ${cursor.paintIdx === i + 1 ? 'is-held' : ''}" data-sym-color="${i + 1}" aria-pressed="${cursor.paintIdx === i + 1}" aria-label="Color ${i + 1}">
                <span class="ll-token">${renderPaint(hex)}</span>
              </button>`)}</div>`
          : ''
      }
    </div>`;
}

function sudokuBoard(q: SudokuPuzzle, snap: PuzzleSnapshot, cursor: Cursor): string {
  const [ar, ac] = cursor.sudokuCell ?? [-1, -1];
  const wanted = snap.hintLevel >= 2 && ar >= 0 ? q.solutionGrid[ar][ac] : -1;
  return `
    <div class="ll-board is-sudoku size-${q.size}">
      <div class="ll-grid" style="--n:${q.size}">
        ${each(snap.sudokuGrid, (row, r) =>
          each(row, (sym, col) => {
            const given = q.initialGrid[r][col] !== -1;
            const here = r === ar && col === ac;
            return `
              <button type="button" class="ll-cell ${given ? 'is-given' : sym !== -1 ? 'is-set' : 'is-empty'} ${here ? 'is-next' : ''}" data-sud-r="${r}" data-sud-c="${col}"
                ${sym === -1 ? '' : `style="${faceStyle(q.symbols[sym])}"`} aria-label="${r + 1}, ${col + 1}" ${given || snap.solved ? 'disabled' : ''}>
                ${sym === -1 ? '<b>?</b>' : renderTokenSvg(q.symbols[sym])}
              </button>`;
          })
        )}
      </div>
      <div class="ll-tray n-${q.symbols.length}">
        ${each(q.symbols, (sym, i) => tile({ token: sym, hook: `data-sud-sym="${i}"`, off: snap.solved, hint: wanted === i }, 'off', i))}
      </div>
    </div>`;
}

function slotBoard(q: SlotBuilderPuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang, cursor: Cursor): string {
  const active = q.slots.find((s) => s.id === cursor.slotId);
  const used = new Set(Object.values(snap.filledSlots));
  const inSlot = (slotId: string): VisualToken | undefined => q.tiles.find((t) => t.id === snap.filledSlots[slotId])?.token;
  const attrs = (slotId: string, index: number, cls: string) =>
    `type="button" class="${cls} ${snap.filledSlots[slotId] ? 'is-set' : ''} ${active?.id === slotId ? 'is-next' : ''}" data-slot-id="${slotId}" aria-label="${index + 1}"`;

  let stage: string;
  if (q.variant === 'word') {
    stage = `
      ${card(q.heroToken, 'off', 'is-hero')}
      <div class="ll-letters">
        ${each(q.slots, (slot, i) => {
          const placed = inSlot(slot.id);
          return `<button ${attrs(slot.id, i, 'll-cell')}>${placed ? renderTokenSvg(placed) : '<b>?</b>'}</button>`;
        })}
      </div>`;
  } else if (q.variant === 'tangram') {
    stage = `
      ${card(q.heroToken, lang, 'is-model')}${sign('→')}
      <div class="ll-shape-board">
        ${each(q.slots, (slot, i) => {
          const token = inSlot(slot.id) ?? slot.hintToken;
          return `<button ${attrs(slot.id, i, 'll-hole')} style="left:${slot.xPct ?? 50}%;top:${slot.yPct ?? 50}%;width:${slot.sizePct ?? 36}%;height:${slot.sizePct ?? 36}%">${token ? renderTokenSvg(token) : ''}</button>`;
        })}
      </div>`;
  } else {
    const kind = q.flagOrientation ?? 'horizontal';
    stage = `
      ${card(q.heroToken, lang === 'off' ? 'id' : lang, 'is-model')}${sign('→')}
      <div class="ll-flag is-${kind}">
        ${each(q.slots, (slot, i) => {
          const color = inSlot(slot.id)?.color;
          return `<button ${attrs(slot.id, i, 'll-stripe')} style="${color ? `--paint:${color}` : ''}">${color ? '' : `<b>${i + 1}</b>`}</button>`;
        })}
      </div>`;
  }

  return `
    <div class="ll-board is-${q.variant}">
      <div class="ll-prompt ll-build">${stage}</div>
      <div class="ll-tray n-${q.tiles.length}">
        ${each(q.tiles, (t, i) => {
          const gone = used.has(t.id);
          return tile({ token: t.token, hook: `data-tile-id="${t.id}"`, state: gone ? 'is-gone' : '', off: gone || snap.solved, hint: snap.hintLevel >= 2 && !gone && t.matchKey === active?.expectedTileId }, 'off', i);
        })}
      </div>
    </div>`;
}

export function renderBoard(q: LogicPuzzle, snap: PuzzleSnapshot, lang: LogicLabelLang, cursor: Cursor): string {
  switch (q.kind) {
    case 'choice':
      return choiceBoard(q, snap, lang);
    case 'sort':
      return sortBoard(q, snap, lang, cursor);
    case 'order':
      return orderBoard(q, snap, lang);
    case 'mix':
      return mixBoard(q, snap, lang);
    case 'melody':
      return melodyBoard(q, snap);
    case 'symmetry':
      return symmetryBoard(q, snap, cursor);
    case 'sudoku':
      return sudokuBoard(q, snap, cursor);
    case 'slot-build':
      return slotBoard(q, snap, lang, cursor);
  }
}
