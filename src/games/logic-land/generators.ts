import type { LogicLabelLang, LogicWorldId } from '../../core/types';
import {
  COLOR_DATASET,
  COLOR_MIX_RECIPES,
  COUNTRIES_DATASET,
  getLogicStage,
  INSTRUMENT_DATASET,
  LETTER_VOCAB_EN,
  LETTER_VOCAB_ID,
  LOGIC_WORLDS,
  SHAPE_DATASET,
  WORDS_3_EN,
  WORDS_3_ID,
  WORDS_4_EN,
  WORDS_4_ID,
} from './catalog';
import type {
  ChoiceOption,
  ColorMixPuzzle,
  LogicPuzzle,
  MelodyKeyDef,
  MelodyPuzzle,
  ShapeKind,
  SlotBuilderPuzzle,
  SudokuPuzzle,
  SymmetryPuzzle,
  TextureKind,
  VisualToken,
} from './types';

// ---- Seeded deterministic PRNG (Mulberry32) ----
export function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickN<T>(arr: readonly T[], n: number, rng: () => number): T[] {
  return shuffle(arr, rng).slice(0, Math.min(n, arr.length));
}

function ensureScrambled<T extends { id: string }>(
  items: T[],
  correctOrderIds: string[],
  rng: () => number
): T[] {
  const shuffled = shuffle(items, rng);
  const same = shuffled.every((it, idx) => it.id === correctOrderIds[idx]);
  if (same && shuffled.length >= 2) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }
  return shuffled;
}

const NUMBER_COLORS = ['#FF595E', '#F97316', '#EAB308', '#22C55E', '#0EA5E9', '#8B5CF6', '#EC4899'];
const COUNT_GLYPHS = ['🍎', '⭐', '🍓', '🐝', '🎈', '🧁', '🐠', '🦋'];

function numberToken(n: number, idPrefix = 'num'): VisualToken {
  return {
    id: `${idPrefix}-${n}`,
    kind: 'number',
    glyph: String(n),
    color: NUMBER_COLORS[Math.abs(n) % NUMBER_COLORS.length],
  };
}

function letterToken(ch: string, idPrefix = 'let', colorIdx = 0): VisualToken {
  return {
    id: `${idPrefix}-${ch}`,
    kind: 'letter',
    glyph: ch,
    color: NUMBER_COLORS[Math.abs(ch.charCodeAt(0) + colorIdx) % NUMBER_COLORS.length],
  };
}

// ============================================================
// WORLD 1: NUMBERS
// ============================================================
function generateNumbersPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `numbers-${tag}-${qIdx}`;
  const glyph = COUNT_GLYPHS[(qIdx + randInt(rng, 0, COUNT_GLYPHS.length - 1)) % COUNT_GLYPHS.length];
  const accent = NUMBER_COLORS[qIdx % NUMBER_COLORS.length];

  if (tag === 'count-easy' || tag === 'count-med') {
    const min = tag === 'count-easy' ? 1 : 5;
    const max = tag === 'count-easy' ? 4 : 10;
    const target = min + ((qIdx + randInt(rng, 0, max - min)) % (max - min + 1));
    const pool = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((n) => n !== target);
    const distractors = pickN(pool, tag === 'count-easy' ? 2 : 3, rng);
    const options: ChoiceOption[] = shuffle([target, ...distractors], rng).map((n) => ({
      id: `opt-${n}`,
      token: numberToken(n, `${pid}-o`),
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'numbers',
      promptBadge: '🔢',
      layout: 'hero',
      promptTokens: [{ id: `${pid}-dots`, kind: 'count-dots', count: target, color: accent, glyph }],
      options,
      correctOptionId: `opt-${target}`,
    };
  }

  if (tag === 'equal-groups') {
    const target = randInt(rng, 2, 6);
    const otherGlyph = COUNT_GLYPHS[(COUNT_GLYPHS.indexOf(glyph) + 2) % COUNT_GLYPHS.length];
    const wrongCounts = pickN([1, 2, 3, 4, 5, 6, 7].filter((n) => n !== target), 2, rng);
    const options: ChoiceOption[] = shuffle([target, ...wrongCounts], rng).map((n, i) => ({
      id: `eq-${n}`,
      token: {
        id: `${pid}-opt-${i}`,
        kind: 'count-dots',
        count: n,
        color: NUMBER_COLORS[(qIdx + i + 1) % NUMBER_COLORS.length],
        glyph: otherGlyph,
      },
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'numbers',
      promptBadge: '=',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-src`, kind: 'count-dots', count: target, color: accent, glyph }],
      promptMeta: { operator: '=' },
      options,
      correctOptionId: `eq-${target}`,
    };
  }

  if (tag === 'sort-size') {
    const smalls = pickN([1, 2, 3, 4], 2, rng);
    const bigs = pickN([7, 8, 9, 10], 2, rng);
    const items = shuffle(
      [
        ...smalls.map((n) => ({ id: `${pid}-s-${n}`, token: numberToken(n, `${pid}-it`), bucketId: 'small' })),
        ...bigs.map((n) => ({ id: `${pid}-b-${n}`, token: numberToken(n, `${pid}-it`), bucketId: 'big' })),
      ],
      rng
    );
    return {
      kind: 'sort',
      id: pid,
      worldId: 'numbers',
      promptBadge: '1–4 | 7–10',
      buckets: [
        {
          id: 'small',
          color: '#38BDF8',
          token: { id: `${pid}-bk-s`, kind: 'emoji-badge', glyph: '🐣', color: '#E0F2FE', label: { id: 'Kecil (1–4)', en: 'Small (1–4)' } },
        },
        {
          id: 'big',
          color: '#F97316',
          token: { id: `${pid}-bk-b`, kind: 'emoji-badge', glyph: '🐘', color: '#FFEDD5', label: { id: 'Besar (7–10)', en: 'Big (7–10)' } },
        },
      ],
      items,
    };
  }

  if (tag === 'order-easy' || tag === 'order-hard') {
    const count = tag === 'order-easy' ? 3 : 4;
    const maxVal = tag === 'order-easy' ? 8 : 15;
    const chosen = pickN(Array.from({ length: maxVal }, (_, i) => i + 1), count, rng).sort((a, b) => a - b);
    const tokens = chosen.map((n) => numberToken(n, `${pid}-ord`));
    const correctOrderIds = tokens.map((t) => t.id);
    return {
      kind: 'order',
      id: pid,
      worldId: 'numbers',
      promptBadge: '1 → 2 → 3',
      directionIcon: '⬆️',
      items: ensureScrambled(tokens, correctOrderIds, rng),
      correctOrderIds,
    };
  }

  if (tag === 'balance-num' || tag === 'block-sum') {
    const a = randInt(rng, 1, 5);
    const b = randInt(rng, 1, 5);
    const total = a + b;
    const wrong = pickN([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== total), 3, rng);
    const options: ChoiceOption[] = shuffle([total, ...wrong], rng).map((n) => ({
      id: `sum-${n}`,
      token: numberToken(n, `${pid}-sum`),
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'numbers',
      promptBadge: tag === 'balance-num' ? '⚖️ =' : '➕',
      layout: 'balance',
      promptTokens: [],
      promptMeta: {
        leftTokens: [
          { id: `${pid}-l1`, kind: 'count-dots', count: a, color: '#FF595E', glyph: '●' },
          { id: `${pid}-l2`, kind: 'count-dots', count: b, color: '#38BDF8', glyph: '●' },
        ],
        rightTokens: [{ id: `${pid}-r`, kind: 'number', glyph: '?', color: '#94A3B8' }],
        tilt: 'level',
      },
      options,
      correctOptionId: `sum-${total}`,
    };
  }

  if (tag === 'skip-pattern') {
    const step = qIdx % 2 === 0 ? 2 : qIdx % 3 === 0 ? 1 : 3;
    const start = randInt(rng, 1, step === 3 ? 3 : 4);
    const seq = [start, start + step, start + step * 2, start + step * 3];
    const missingIdx = qIdx % 2 === 0 ? 3 : 2;
    const answer = seq[missingIdx];
    const promptTokens = seq.map((n, i) =>
      i === missingIdx
        ? { id: `${pid}-q`, kind: 'number' as const, glyph: '?', color: '#CBD5E1' }
        : numberToken(n, `${pid}-p${i}`)
    );
    const wrong = pickN(
      [answer - 2, answer - 1, answer + 1, answer + 2, answer + 3].filter((n) => n > 0 && n !== answer),
      3,
      rng
    );
    return {
      kind: 'choice',
      id: pid,
      worldId: 'numbers',
      promptBadge: `+${step}`,
      layout: 'pattern',
      promptTokens,
      options: shuffle([answer, ...wrong], rng).map((n) => ({
        id: `sk-${n}`,
        token: numberToken(n, `${pid}-o`),
      })),
      correctOptionId: `sk-${answer}`,
    };
  }

  // magic-sum 2x2
  const a = randInt(rng, 1, 5);
  const b = randInt(rng, 1, 5);
  const c = randInt(rng, 1, 5);
  const d = randInt(rng, 1, 5);
  const rowSums: [number, number] = [a + b, c + d];
  const colSums: [number, number] = [a + c, b + d];
  const wrong = pickN([1, 2, 3, 4, 5, 6, 7, 8].filter((n) => n !== d), 3, rng);
  return {
    kind: 'choice',
    id: pid,
    worldId: 'numbers',
    promptBadge: '✨ +',
    layout: 'magic-sum',
    promptTokens: [],
    promptMeta: {
      gridValues: [a, b, c, null],
      rowSums,
      colSums,
    },
    options: shuffle([d, ...wrong], rng).map((n) => ({
      id: `ms-${n}`,
      token: numberToken(n, `${pid}-o`),
    })),
    correctOptionId: `ms-${d}`,
  };
}

// ============================================================
// WORLD 2: LETTERS
// ============================================================
function generateLettersPuzzle(
  tag: string,
  qIdx: number,
  lang: LogicLabelLang,
  rng: () => number
): LogicPuzzle {
  const pid = `letters-${tag}-${qIdx}`;
  const isEn = lang === 'en';
  const vocab = isEn ? LETTER_VOCAB_EN : LETTER_VOCAB_ID;

  if (tag === 'case-aj' || tag === 'case-kz') {
    const letters = (tag === 'case-aj' ? 'ABCDEFGHIJ' : 'KLMNOPQRSTUVWXYZ').split('');
    const target = letters[(qIdx * 2 + randInt(rng, 0, letters.length - 1)) % letters.length];
    const distractors = pickN(letters.filter((c) => c !== target), 3, rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'letters',
      promptBadge: 'A ↔ a',
      layout: 'pair-arrow',
      promptTokens: [letterToken(target, `${pid}-big`)],
      promptMeta: { operator: '↔' },
      options: shuffle([target, ...distractors], rng).map((ch) => ({
        id: `case-${ch}`,
        token: letterToken(ch.toLowerCase(), `${pid}-sm`, 2),
      })),
      correctOptionId: `case-${target}`,
    };
  }

  if (tag === 'odd-letter') {
    const pairs: Array<[string, string]> = [
      ['A', 'V'],
      ['B', 'D'],
      ['M', 'W'],
      ['O', 'Q'],
      ['E', 'F'],
      ['P', 'R'],
      ['C', 'G'],
      ['S', 'Z'],
    ];
    const [common, odd] = pairs[(qIdx + randInt(rng, 0, pairs.length - 1)) % pairs.length];
    const color = NUMBER_COLORS[qIdx % NUMBER_COLORS.length];
    const cards: ChoiceOption[] = shuffle(
      [
        { id: 'c1', token: { id: `${pid}-1`, kind: 'letter', glyph: common, color } },
        { id: 'c2', token: { id: `${pid}-2`, kind: 'letter', glyph: common, color } },
        { id: 'c3', token: { id: `${pid}-3`, kind: 'letter', glyph: common, color } },
        { id: 'odd', token: { id: `${pid}-odd`, kind: 'letter', glyph: odd, color } },
      ],
      rng
    );
    return {
      kind: 'choice',
      id: pid,
      worldId: 'letters',
      promptBadge: '🔍 ≠',
      layout: 'odd-one-out',
      promptTokens: [],
      options: cards,
      correctOptionId: 'odd',
    };
  }

  if (tag === 'first-letter-easy' || tag === 'first-letter-all') {
    const subset = tag === 'first-letter-easy' ? vocab.slice(0, 10) : vocab;
    const target = subset[(qIdx * 2 + randInt(rng, 0, subset.length - 1)) % subset.length];
    const distractors = pickN(
      vocab.filter((v) => v.letter !== target.letter),
      3,
      rng
    ).map((v) => v.letter);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'letters',
      promptBadge: '🅰️ → 🖼️',
      layout: 'pair-arrow',
      promptTokens: [
        {
          id: `${pid}-img`,
          kind: 'emoji-badge',
          glyph: target.glyph,
          color: '#FFF7ED',
          label: { id: target.word, en: target.word },
        },
      ],
      promptMeta: { operator: '→' },
      options: shuffle([target.letter, ...distractors], rng).map((ch) => ({
        id: `fl-${ch}`,
        token: letterToken(ch, `${pid}-o`),
      })),
      correctOptionId: `fl-${target.letter}`,
    };
  }

  if (tag === 'sort-letters') {
    const pool = shuffle(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'K', 'M'], rng);
    const l1 = pool[0];
    const l2 = pool[1];
    const items = shuffle(
      [
        { id: `${pid}-a1`, token: letterToken(l1, `${pid}-1`), bucketId: l1 },
        { id: `${pid}-a2`, token: letterToken(l1.toLowerCase(), `${pid}-2`), bucketId: l1 },
        { id: `${pid}-b1`, token: letterToken(l2, `${pid}-3`), bucketId: l2 },
        { id: `${pid}-b2`, token: letterToken(l2.toLowerCase(), `${pid}-4`), bucketId: l2 },
      ],
      rng
    );
    return {
      kind: 'sort',
      id: pid,
      worldId: 'letters',
      promptBadge: `${l1} | ${l2}`,
      buckets: [
        { id: l1, color: '#F97316', token: letterToken(l1, `${pid}-bk1`, 0) },
        { id: l2, color: '#3B82F6', token: letterToken(l2, `${pid}-bk2`, 4) },
      ],
      items,
    };
  }

  if (tag === 'abc-missing') {
    const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const startIdx = randInt(rng, 0, alpha.length - 5);
    const seq = alpha.slice(startIdx, startIdx + 4).split('');
    const missingIdx = qIdx % 2 === 0 ? 2 : 3;
    const answer = seq[missingIdx];
    const promptTokens = seq.map((ch, i) =>
      i === missingIdx
        ? { id: `${pid}-q`, kind: 'letter' as const, glyph: '?', color: '#CBD5E1' }
        : letterToken(ch, `${pid}-p${i}`)
    );
    const distractors = pickN(alpha.split('').filter((c) => !seq.includes(c)), 3, rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'letters',
      promptBadge: '🚂 A B ?',
      layout: 'pattern',
      promptTokens,
      options: shuffle([answer, ...distractors], rng).map((ch) => ({
        id: `abc-${ch}`,
        token: letterToken(ch, `${pid}-o`),
      })),
      correctOptionId: `abc-${answer}`,
    };
  }

  if (tag === 'abc-order') {
    const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const len = qIdx < 2 ? 3 : 4;
    const startIdx = randInt(rng, 0, alpha.length - len - 1);
    const seq = alpha.slice(startIdx, startIdx + len).split('');
    const tokens = seq.map((ch) => letterToken(ch, `${pid}-ord`));
    const correctOrderIds = tokens.map((t) => t.id);
    return {
      kind: 'order',
      id: pid,
      worldId: 'letters',
      promptBadge: 'A → B → C',
      directionIcon: '➡️',
      items: ensureScrambled(tokens, correctOrderIds, rng),
      correctOrderIds,
    };
  }

  // word-3 or word-4 (Slot Builder)
  const list =
    tag === 'word-3' ? (isEn ? WORDS_3_EN : WORDS_3_ID) : isEn ? WORDS_4_EN : WORDS_4_ID;
  const entry = list[(qIdx + randInt(rng, 0, list.length - 1)) % list.length];
  const letters = entry.word.split('');
  const extraPool = 'AEIOUBKMPRST'.split('').filter((c) => !letters.includes(c));
  const distractors = pickN(extraPool, 2, rng);
  const allLetters = shuffle([...letters, ...distractors], rng);
  const puzzle: SlotBuilderPuzzle = {
    kind: 'slot-build',
    id: pid,
    worldId: 'letters',
    promptBadge: '🧩 ABC',
    variant: 'word',
    heroToken: {
      id: `${pid}-hero`,
      kind: 'emoji-badge',
      glyph: entry.glyph,
      color: entry.bg,
    },
    slots: letters.map((ch, idx) => ({
      id: `${pid}-slot-${idx}`,
      expectedTileId: ch,
    })),
    tiles: allLetters.map((ch, idx) => ({
      id: `${pid}-tile-${idx}-${ch}`,
      matchKey: ch,
      token: letterToken(ch, `${pid}-t${idx}`),
    })),
  };
  return puzzle;
}

// ============================================================
// WORLD 3: COLORS
// ============================================================
function generateColorsPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `colors-${tag}-${qIdx}`;

  if (tag === 'object-color') {
    const target = COLOR_DATASET[(qIdx + randInt(rng, 0, COLOR_DATASET.length - 1)) % COLOR_DATASET.length];
    const obj = target.objects[randInt(rng, 0, target.objects.length - 1)];
    const distractors = pickN(COLOR_DATASET.filter((c) => c.id !== target.id), 3, rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'colors',
      promptBadge: '🎨',
      layout: 'pair-arrow',
      promptTokens: [
        { id: `${pid}-obj`, kind: 'emoji-badge', glyph: obj.glyph, color: '#FFFDF7', label: obj.label },
      ],
      promptMeta: { operator: '→' },
      options: shuffle([target, ...distractors], rng).map((c) => ({
        id: `col-${c.id}`,
        token: { id: `${pid}-${c.id}`, kind: 'color-swatch', color: c.hex, label: c.name },
      })),
      correctOptionId: `col-${target.id}`,
    };
  }

  if (tag === 'sort-2color' || tag === 'sort-3color') {
    const numBuckets = tag === 'sort-2color' ? 2 : 3;
    const pickedColors = pickN(COLOR_DATASET.slice(0, 6), numBuckets, rng);
    const perBucket = numBuckets === 2 ? 2 : 2;
    const items = shuffle(
      pickedColors.flatMap((c) =>
        pickN(c.objects, perBucket, rng).map((obj, i) => ({
          id: `${pid}-${c.id}-${i}`,
          bucketId: c.id,
          token: { id: `${pid}-it-${c.id}-${i}`, kind: 'emoji-badge' as const, glyph: obj.glyph, color: '#FFFFFF', label: obj.label },
        }))
      ),
      rng
    );
    return {
      kind: 'sort',
      id: pid,
      worldId: 'colors',
      promptBadge: '🪣🎨',
      buckets: pickedColors.map((c) => ({
        id: c.id,
        color: c.hex,
        token: { id: `${pid}-bk-${c.id}`, kind: 'color-swatch', color: c.hex, label: c.name },
      })),
      items,
    };
  }

  if (tag === 'odd-color') {
    const [common, odd] = pickN(COLOR_DATASET, 2, rng);
    const shape: ShapeKind = (['circle', 'star', 'heart', 'square'] as const)[qIdx % 4];
    const options: ChoiceOption[] = shuffle(
      [
        { id: 'c1', token: { id: `${pid}-1`, kind: 'shape', shape, color: common.hex } },
        { id: 'c2', token: { id: `${pid}-2`, kind: 'shape', shape, color: common.hex } },
        { id: 'c3', token: { id: `${pid}-3`, kind: 'shape', shape, color: common.hex } },
        { id: 'odd', token: { id: `${pid}-odd`, kind: 'shape', shape, color: odd.hex } },
      ],
      rng
    );
    return {
      kind: 'choice',
      id: pid,
      worldId: 'colors',
      promptBadge: '🔍 ≠',
      layout: 'odd-one-out',
      promptTokens: [],
      options,
      correctOptionId: 'odd',
    };
  }

  if (tag === 'pattern-ab' || tag === 'pattern-abc') {
    const colors = pickN(COLOR_DATASET.slice(0, 6), 4, rng);
    const seqColors =
      tag === 'pattern-ab'
        ? [colors[0], colors[1], colors[0], colors[1], colors[0]]
        : [colors[0], colors[1], colors[2], colors[0], colors[1]];
    const answer = tag === 'pattern-ab' ? colors[1] : colors[2];
    const promptTokens: VisualToken[] = [
      ...seqColors.map((c, i) => ({
        id: `${pid}-p${i}`,
        kind: 'color-swatch' as const,
        color: c.hex,
      })),
      { id: `${pid}-q`, kind: 'number', glyph: '?', color: '#CBD5E1' },
    ];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'colors',
      promptBadge: '🔴🔵 ?',
      layout: 'pattern',
      promptTokens,
      options: shuffle(colors.slice(0, tag === 'pattern-ab' ? 3 : 4), rng).map((c) => ({
        id: `pat-${c.id}`,
        token: { id: `${pid}-o-${c.id}`, kind: 'color-swatch', color: c.hex, label: c.name },
      })),
      correctOptionId: `pat-${answer.id}`,
    };
  }

  if (tag === 'mix-forward' || tag === 'mix-reverse') {
    const recipe = COLOR_MIX_RECIPES[(qIdx + randInt(rng, 0, COLOR_MIX_RECIPES.length - 1)) % COLOR_MIX_RECIPES.length];
    const basePaints = [
      { id: 'red', color: '#EF4444', label: { id: 'Merah', en: 'Red' } },
      { id: 'yellow', color: '#FACC15', label: { id: 'Kuning', en: 'Yellow' } },
      { id: 'blue', color: '#3B82F6', label: { id: 'Biru', en: 'Blue' } },
      { id: 'white', color: '#F8FAFC', label: { id: 'Putih', en: 'White' } },
      { id: 'green', color: '#22C55E', label: { id: 'Hijau', en: 'Green' } },
    ];
    const resultChoices = [
      { id: 'orange', color: '#F97316', label: { id: 'Oranye', en: 'Orange' } },
      { id: 'green', color: '#22C55E', label: { id: 'Hijau', en: 'Green' } },
      { id: 'purple', color: '#8B5CF6', label: { id: 'Ungu', en: 'Purple' } },
      { id: 'pink', color: '#F472B6', label: { id: 'Pink', en: 'Pink' } },
      { id: 'sky', color: '#7DD3FC', label: { id: 'Biru Muda', en: 'Sky Blue' } },
      { id: 'mint', color: '#86EFAC', label: { id: 'Hijau Muda', en: 'Mint' } },
    ];

    let palette =
      tag === 'mix-forward'
        ? shuffle([recipe.result, ...pickN(resultChoices.filter((r) => r.id !== recipe.result.id), 3, rng)], rng)
        : shuffle(
            [
              recipe.a,
              recipe.b,
              ...pickN(
                basePaints.filter((p) => p.id !== recipe.a.id && p.id !== recipe.b.id),
                2,
                rng
              ),
            ],
            rng
          );

    const puzzle: ColorMixPuzzle = {
      kind: 'mix',
      id: pid,
      worldId: 'colors',
      promptBadge: '🧪🎨',
      mode: tag === 'mix-forward' ? 'forward' : 'reverse',
      sourceColors: [recipe.a, recipe.b],
      targetColor: recipe.result,
      palette,
    };
    return puzzle;
  }

  if (tag === 'shade-order') {
    const shadeSets: Array<Array<{ hex: string; label: { id: string; en: string } }>> = [
      [
        { hex: '#DBEAFE', label: { id: 'Sangat Muda', en: 'Lightest' } },
        { hex: '#60A5FA', label: { id: 'Muda', en: 'Light' } },
        { hex: '#2563EB', label: { id: 'Sedang', en: 'Medium' } },
        { hex: '#1E3A8A', label: { id: 'Tua', en: 'Darkest' } },
      ],
      [
        { hex: '#FCE7F3', label: { id: 'Sangat Muda', en: 'Lightest' } },
        { hex: '#F472B6', label: { id: 'Muda', en: 'Light' } },
        { hex: '#DB2777', label: { id: 'Sedang', en: 'Medium' } },
        { hex: '#831843', label: { id: 'Tua', en: 'Darkest' } },
      ],
      [
        { hex: '#DCFCE7', label: { id: 'Sangat Muda', en: 'Lightest' } },
        { hex: '#4ADE80', label: { id: 'Muda', en: 'Light' } },
        { hex: '#16A34A', label: { id: 'Sedang', en: 'Medium' } },
        { hex: '#14532D', label: { id: 'Tua', en: 'Darkest' } },
      ],
      [
        { hex: '#FEF3C7', label: { id: 'Sangat Muda', en: 'Lightest' } },
        { hex: '#FBBF24', label: { id: 'Muda', en: 'Light' } },
        { hex: '#D97706', label: { id: 'Sedang', en: 'Medium' } },
        { hex: '#78350F', label: { id: 'Tua', en: 'Darkest' } },
      ],
    ];
    const chosen = shadeSets[(qIdx + randInt(rng, 0, shadeSets.length - 1)) % shadeSets.length];
    const items: VisualToken[] = chosen.map((s, idx) => ({
      id: `${pid}-sh-${idx}`,
      kind: 'color-swatch',
      color: s.hex,
    }));
    const correctOrderIds = items.map((it) => it.id);
    return {
      kind: 'order',
      id: pid,
      worldId: 'colors',
      promptBadge: '☀️ → 🌙',
      directionIcon: '➡️',
      items: ensureScrambled(items, correctOrderIds, rng),
      correctOrderIds,
    };
  }

  // color-matrix 2x2 (row = shape, col = color)
  const [c1, c2, c3] = pickN(COLOR_DATASET.slice(0, 6), 3, rng);
  const [s1, s2] = pickN(SHAPE_DATASET.slice(0, 6), 2, rng);
  const promptTokens: VisualToken[] = [
    { id: `${pid}-00`, kind: 'shape', shape: s1.shape, color: c1.hex },
    { id: `${pid}-01`, kind: 'shape', shape: s1.shape, color: c2.hex },
    { id: `${pid}-10`, kind: 'shape', shape: s2.shape, color: c1.hex },
    { id: `${pid}-11`, kind: 'number', glyph: '?', color: '#CBD5E1' },
  ];
  const options: ChoiceOption[] = shuffle(
    [
      { id: 'ans', token: { id: `${pid}-a`, kind: 'shape', shape: s2.shape, color: c2.hex } },
      { id: 'w1', token: { id: `${pid}-w1`, kind: 'shape', shape: s1.shape, color: c2.hex } },
      { id: 'w2', token: { id: `${pid}-w2`, kind: 'shape', shape: s2.shape, color: c1.hex } },
      { id: 'w3', token: { id: `${pid}-w3`, kind: 'shape', shape: s2.shape, color: c3.hex } },
    ],
    rng
  );
  return {
    kind: 'choice',
    id: pid,
    worldId: 'colors',
    promptBadge: '2×2 ✨',
    layout: 'matrix-2x2',
    promptTokens,
    options,
    correctOptionId: 'ans',
  };
}

// ============================================================
// WORLD 4: SHAPES
// ============================================================
function generateSudokuPuzzle(
  pid: string,
  worldId: LogicWorldId,
  size: 3 | 4,
  symbols: VisualToken[],
  rng: () => number
): SudokuPuzzle {
  // Base valid Latin square, then permute rows, cols, and symbols
  const base =
    size === 3
      ? [
          [0, 1, 2],
          [1, 2, 0],
          [2, 0, 1],
        ]
      : [
          [0, 1, 2, 3],
          [2, 3, 0, 1],
          [1, 0, 3, 2],
          [3, 2, 1, 0],
        ];
  const rowPerm = shuffle(Array.from({ length: size }, (_, i) => i), rng);
  const colPerm = shuffle(Array.from({ length: size }, (_, i) => i), rng);
  const symPerm = shuffle(Array.from({ length: size }, (_, i) => i), rng);

  const solutionGrid = rowPerm.map((r) => colPerm.map((c) => symPerm[base[r][c]]));
  const initialGrid = solutionGrid.map((row) => [...row]);

  // Blank 1 cell per distinct row & column -> 100% unique & toddler-deducible!
  const blankCount = size === 3 ? 3 : 4;
  const blankCols = shuffle(Array.from({ length: size }, (_, i) => i), rng);
  for (let r = 0; r < blankCount; r++) {
    initialGrid[r][blankCols[r]] = -1;
  }

  return {
    kind: 'sudoku',
    id: pid,
    worldId,
    promptBadge: `${size}×${size} 🧩`,
    size,
    symbols: symbols.slice(0, size),
    initialGrid,
    solutionGrid,
  };
}

function generateShapesPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `shapes-${tag}-${qIdx}`;

  if (tag === 'shape-match' || tag === 'shadow-match') {
    const target = SHAPE_DATASET[(qIdx * 2 + randInt(rng, 0, SHAPE_DATASET.length - 1)) % SHAPE_DATASET.length];
    const distractors = pickN(SHAPE_DATASET.filter((s) => s.shape !== target.shape), 3, rng);
    const isShadow = tag === 'shadow-match';
    return {
      kind: 'choice',
      id: pid,
      worldId: 'shapes',
      promptBadge: isShadow ? '👤' : '🔷',
      layout: 'hero',
      promptTokens: [
        {
          id: `${pid}-src`,
          kind: 'shape',
          shape: target.shape,
          color: target.color,
          silhouette: isShadow,
          label: isShadow ? undefined : target.name,
        },
      ],
      options: shuffle([target, ...distractors], rng).map((s) => ({
        id: `sh-${s.shape}`,
        token: {
          id: `${pid}-o-${s.shape}`,
          kind: 'shape',
          shape: s.shape,
          color: s.color,
          label: s.name,
        },
      })),
      correctOptionId: `sh-${target.shape}`,
    };
  }

  if (tag === 'real-shapes') {
    const target = SHAPE_DATASET[(qIdx * 2 + randInt(rng, 0, SHAPE_DATASET.length - 1)) % SHAPE_DATASET.length];
    const distractors = pickN(SHAPE_DATASET.filter((s) => s.shape !== target.shape), 3, rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'shapes',
      promptBadge: '🍕 → 🔺',
      layout: 'pair-arrow',
      promptTokens: [
        {
          id: `${pid}-real`,
          kind: 'emoji-badge',
          glyph: target.realObject.glyph,
          color: '#F0F9FF',
          label: target.realObject.label,
        },
      ],
      promptMeta: { operator: '→' },
      options: shuffle([target, ...distractors], rng).map((s) => ({
        id: `rs-${s.shape}`,
        token: { id: `${pid}-o-${s.shape}`, kind: 'shape', shape: s.shape, color: s.color, label: s.name },
      })),
      correctOptionId: `rs-${target.shape}`,
    };
  }

  if (tag === 'sort-shapes') {
    const curved = pickN(SHAPE_DATASET.filter((s) => s.curved), 2, rng);
    const straight = pickN(SHAPE_DATASET.filter((s) => !s.curved), 2, rng);
    const items = shuffle(
      [
        ...curved.map((s) => ({
          id: `${pid}-${s.shape}`,
          bucketId: 'curved',
          token: { id: `${pid}-it-${s.shape}`, kind: 'shape' as const, shape: s.shape, color: s.color, label: s.name },
        })),
        ...straight.map((s) => ({
          id: `${pid}-${s.shape}`,
          bucketId: 'straight',
          token: { id: `${pid}-it-${s.shape}`, kind: 'shape' as const, shape: s.shape, color: s.color, label: s.name },
        })),
      ],
      rng
    );
    return {
      kind: 'sort',
      id: pid,
      worldId: 'shapes',
      promptBadge: '⭕ | 📐',
      buckets: [
        {
          id: 'curved',
          color: '#EC4899',
          token: { id: `${pid}-bk-c`, kind: 'shape', shape: 'circle', color: '#EC4899', label: { id: 'Lengkung', en: 'Curved' } },
        },
        {
          id: 'straight',
          color: '#0EA5E9',
          token: { id: `${pid}-bk-s`, kind: 'shape', shape: 'square', color: '#0EA5E9', label: { id: 'Bersudut', en: 'Straight' } },
        },
      ],
      items,
    };
  }

  if (tag === 'tangram-easy' || tag === 'tangram-hard') {
    const blueprints: Array<{
      name: { id: string; en: string };
      heroGlyph: string;
      parts: Array<{ shape: ShapeKind; color: string; xPct: number; yPct: number; sizePct: number }>;
    }> =
      tag === 'tangram-easy'
        ? [
            {
              name: { id: 'Rumah', en: 'House' },
              heroGlyph: '🏠',
              parts: [
                { shape: 'triangle', color: '#EF4444', xPct: 50, yPct: 30, sizePct: 44 },
                { shape: 'square', color: '#FACC15', xPct: 50, yPct: 70, sizePct: 44 },
              ],
            },
            {
              name: { id: 'Es Krim', en: 'Ice Cream' },
              heroGlyph: '🍦',
              parts: [
                { shape: 'circle', color: '#F472B6', xPct: 50, yPct: 32, sizePct: 42 },
                { shape: 'triangle', color: '#F59E0B', xPct: 50, yPct: 70, sizePct: 42 },
              ],
            },
            {
              name: { id: 'Pohon', en: 'Tree' },
              heroGlyph: '🌲',
              parts: [
                { shape: 'triangle', color: '#22C55E', xPct: 50, yPct: 32, sizePct: 46 },
                { shape: 'square', color: '#92400E', xPct: 50, yPct: 72, sizePct: 34 },
              ],
            },
            {
              name: { id: 'Manusia Salju', en: 'Snowman' },
              heroGlyph: '⛄',
              parts: [
                { shape: 'circle', color: '#38BDF8', xPct: 50, yPct: 30, sizePct: 36 },
                { shape: 'circle', color: '#0EA5E9', xPct: 50, yPct: 68, sizePct: 48 },
              ],
            },
          ]
        : [
            {
              name: { id: 'Roket', en: 'Rocket' },
              heroGlyph: '🚀',
              parts: [
                { shape: 'triangle', color: '#EF4444', xPct: 50, yPct: 20, sizePct: 34 },
                { shape: 'square', color: '#38BDF8', xPct: 50, yPct: 52, sizePct: 34 },
                { shape: 'diamond', color: '#F97316', xPct: 50, yPct: 82, sizePct: 30 },
              ],
            },
            {
              name: { id: 'Pohon Natal', en: 'Star Tree' },
              heroGlyph: '🎄',
              parts: [
                { shape: 'star', color: '#FACC15', xPct: 50, yPct: 18, sizePct: 30 },
                { shape: 'triangle', color: '#22C55E', xPct: 50, yPct: 50, sizePct: 42 },
                { shape: 'square', color: '#92400E', xPct: 50, yPct: 82, sizePct: 28 },
              ],
            },
            {
              name: { id: 'Kastil', en: 'Castle' },
              heroGlyph: '🏰',
              parts: [
                { shape: 'triangle', color: '#8B5CF6', xPct: 50, yPct: 20, sizePct: 36 },
                { shape: 'hexagon', color: '#EC4899', xPct: 50, yPct: 52, sizePct: 36 },
                { shape: 'square', color: '#F59E0B', xPct: 50, yPct: 82, sizePct: 34 },
              ],
            },
          ];

    const bp = blueprints[(qIdx + randInt(rng, 0, blueprints.length - 1)) % blueprints.length];
    const usedShapes = bp.parts.map((p) => p.shape);
    const distractor = pickN(SHAPE_DATASET.filter((s) => !usedShapes.includes(s.shape)), 1, rng)[0];

    const tiles = shuffle(
      [
        ...bp.parts.map((p, idx) => ({
          id: `${pid}-t-${idx}`,
          matchKey: `${p.shape}`,
          token: { id: `${pid}-tk-${idx}`, kind: 'shape' as const, shape: p.shape, color: p.color },
        })),
        {
          id: `${pid}-dist`,
          matchKey: `${distractor.shape}`,
          token: { id: `${pid}-dk`, kind: 'shape' as const, shape: distractor.shape, color: distractor.color },
        },
      ],
      rng
    );

    return {
      kind: 'slot-build',
      id: pid,
      worldId: 'shapes',
      promptBadge: '🧩',
      variant: 'tangram',
      tangramName: bp.name,
      heroToken: { id: `${pid}-h`, kind: 'emoji-badge', glyph: bp.heroGlyph, color: '#F0F9FF', label: bp.name },
      slots: bp.parts.map((p, idx) => ({
        id: `${pid}-sl-${idx}`,
        expectedTileId: `${p.shape}`,
        xPct: p.xPct,
        yPct: p.yPct,
        sizePct: p.sizePct,
        hintToken: { id: `${pid}-ht-${idx}`, kind: 'shape', shape: p.shape, silhouette: true },
      })),
      tiles,
    };
  }

  if (tag === 'shape-pattern') {
    const [s1, s2, s3] = pickN(SHAPE_DATASET.slice(0, 8), 3, rng);
    const isABC = qIdx >= 2;
    const seq = isABC ? [s1, s2, s3, s1, s2] : [s1, s2, s1, s2, s1];
    const answer = isABC ? s3 : s2;
    return {
      kind: 'choice',
      id: pid,
      worldId: 'shapes',
      promptBadge: '🔷⭐ ?',
      layout: 'pattern',
      promptTokens: [
        ...seq.map((s, i) => ({ id: `${pid}-p${i}`, kind: 'shape' as const, shape: s.shape, color: s.color })),
        { id: `${pid}-q`, kind: 'number', glyph: '?', color: '#CBD5E1' },
      ],
      options: shuffle([s1, s2, s3], rng).map((s) => ({
        id: `sp-${s.shape}`,
        token: { id: `${pid}-o-${s.shape}`, kind: 'shape', shape: s.shape, color: s.color },
      })),
      correctOptionId: `sp-${answer.shape}`,
    };
  }

  if (tag === 'hidden-shape') {
    // Show compound illustration (TwinArt House/Rocket/Boat) and ask which shape hides in it
    const cases: Array<{ variant: number; shape: ShapeKind; color: string }> = [
      { variant: 0, shape: 'triangle', color: '#EF4444' }, // House roof
      { variant: 1, shape: 'circle', color: '#38BDF8' }, // Rocket window
      { variant: 2, shape: 'triangle', color: '#FACC15' }, // Sailboat sail
      { variant: 3, shape: 'circle', color: '#EF4444' }, // Cupcake cherry
    ];
    const c = cases[(qIdx + randInt(rng, 0, cases.length - 1)) % cases.length];
    const distractors = pickN(SHAPE_DATASET.filter((s) => s.shape !== c.shape && s.shape !== 'square'), 3, rng);
    const targetInfo = SHAPE_DATASET.find((s) => s.shape === c.shape)!;
    return {
      kind: 'choice',
      id: pid,
      worldId: 'shapes',
      promptBadge: '🔎',
      layout: 'hidden-shape',
      promptTokens: [{ id: `${pid}-art`, kind: 'twin-art', variant: c.variant, mutation: 0 }],
      options: shuffle([targetInfo, ...distractors], rng).map((s) => ({
        id: `hs-${s.shape}`,
        token: { id: `${pid}-o-${s.shape}`, kind: 'shape', shape: s.shape, color: s.color, label: s.name },
      })),
      correctOptionId: `hs-${c.shape}`,
    };
  }

  if (tag === 'count-sides') {
    const polygonShapes = SHAPE_DATASET.filter((s) => s.sides >= 3 && s.sides <= 6);
    const target = polygonShapes[(qIdx + randInt(rng, 0, polygonShapes.length - 1)) % polygonShapes.length];
    const distractors = pickN([3, 4, 5, 6, 8].filter((n) => n !== target.sides), 3, rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'shapes',
      promptBadge: '📐 #',
      layout: 'pair-arrow',
      promptTokens: [
        { id: `${pid}-sh`, kind: 'shape', shape: target.shape, color: target.color, label: target.name },
      ],
      promptMeta: { operator: '→' },
      options: shuffle([target.sides, ...distractors], rng).map((n) => ({
        id: `sd-${n}`,
        token: numberToken(n, `${pid}-o`),
      })),
      correctOptionId: `sd-${target.sides}`,
    };
  }

  // shape-sudoku 3x3
  const syms = pickN(SHAPE_DATASET.slice(0, 7), 3, rng).map((s) => ({
    id: `${pid}-sym-${s.shape}`,
    kind: 'shape' as const,
    shape: s.shape,
    color: s.color,
  }));
  return generateSudokuPuzzle(pid, 'shapes', 3, syms, rng);
}

// ============================================================
// WORLD 5: LOGIC (Signature LogicLike Puzzles!)
// ============================================================
function generateLogicPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `logic-${tag}-${qIdx}`;

  if (tag === 'odd-easy' || tag === 'odd-tricky') {
    const groups: Array<{
      common: Array<{ glyph: string; label: { id: string; en: string } }>;
      odd: { glyph: string; label: { id: string; en: string } };
    }> =
      tag === 'odd-easy'
        ? [
            {
              common: [
                { glyph: '🍎', label: { id: 'Apel', en: 'Apple' } },
                { glyph: '🍌', label: { id: 'Pisang', en: 'Banana' } },
                { glyph: '🍇', label: { id: 'Anggur', en: 'Grapes' } },
              ],
              odd: { glyph: '🚗', label: { id: 'Mobil', en: 'Car' } },
            },
            {
              common: [
                { glyph: '🐶', label: { id: 'Anjing', en: 'Dog' } },
                { glyph: '🐱', label: { id: 'Kucing', en: 'Cat' } },
                { glyph: '🐰', label: { id: 'Kelinci', en: 'Bunny' } },
              ],
              odd: { glyph: '👟', label: { id: 'Sepatu', en: 'Shoe' } },
            },
            {
              common: [
                { glyph: '🚌', label: { id: 'Bus', en: 'Bus' } },
                { glyph: '🚂', label: { id: 'Kereta', en: 'Train' } },
                { glyph: '✈️', label: { id: 'Pesawat', en: 'Plane' } },
              ],
              odd: { glyph: '🍰', label: { id: 'Kue', en: 'Cake' } },
            },
            {
              common: [
                { glyph: '🌸', label: { id: 'Bunga', en: 'Flower' } },
                { glyph: '🌻', label: { id: 'Matahari', en: 'Sunflower' } },
                { glyph: '🌷', label: { id: 'Tulip', en: 'Tulip' } },
              ],
              odd: { glyph: '⚽', label: { id: 'Bola', en: 'Ball' } },
            },
            {
              common: [
                { glyph: '🐟', label: { id: 'Ikan', en: 'Fish' } },
                { glyph: '🐳', label: { id: 'Paus', en: 'Whale' } },
                { glyph: '🐙', label: { id: 'Gurita', en: 'Octopus' } },
              ],
              odd: { glyph: '🎸', label: { id: 'Gitar', en: 'Guitar' } },
            },
          ]
        : [
            {
              common: [
                { glyph: '🦅', label: { id: 'Elang', en: 'Eagle' } },
                { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' } },
                { glyph: '🐝', label: { id: 'Lebah', en: 'Bee' } },
              ],
              odd: { glyph: '🐢', label: { id: 'Kura-kura', en: 'Turtle' } },
            },
            {
              common: [
                { glyph: '❄️', label: { id: 'Salju', en: 'Snow' } },
                { glyph: '⛄', label: { id: 'Manusia Salju', en: 'Snowman' } },
                { glyph: '🍦', label: { id: 'Es Krim', en: 'Ice Cream' } },
              ],
              odd: { glyph: '🔥', label: { id: 'Api', en: 'Fire' } },
            },
            {
              common: [
                { glyph: '☀️', label: { id: 'Matahari', en: 'Sun' } },
                { glyph: '⚽', label: { id: 'Bola', en: 'Ball' } },
                { glyph: '🍊', label: { id: 'Jeruk', en: 'Orange' } },
              ],
              odd: { glyph: '📘', label: { id: 'Buku', en: 'Book' } },
            },
            {
              common: [
                { glyph: '🥄', label: { id: 'Sendok', en: 'Spoon' } },
                { glyph: '🍴', label: { id: 'Garpu', en: 'Fork' } },
                { glyph: '🥣', label: { id: 'Mangkuk', en: 'Bowl' } },
              ],
              odd: { glyph: '🖍️', label: { id: 'Krayon', en: 'Crayon' } },
            },
            {
              common: [
                { glyph: '🚲', label: { id: 'Sepeda', en: 'Bike' } },
                { glyph: '🚗', label: { id: 'Mobil', en: 'Car' } },
                { glyph: '🚌', label: { id: 'Bus', en: 'Bus' } },
              ],
              odd: { glyph: '⛵', label: { id: 'Perahu', en: 'Boat' } },
            },
          ];

    const g = groups[(qIdx + randInt(rng, 0, groups.length - 1)) % groups.length];
    const options: ChoiceOption[] = shuffle(
      [
        ...g.common.map((it, idx) => ({
          id: `c-${idx}`,
          token: { id: `${pid}-c-${idx}`, kind: 'emoji-badge' as const, glyph: it.glyph, color: '#F5F3FF', label: it.label },
        })),
        {
          id: 'odd',
          token: { id: `${pid}-odd`, kind: 'emoji-badge' as const, glyph: g.odd.glyph, color: '#F5F3FF', label: g.odd.label },
        },
      ],
      rng
    );
    return {
      kind: 'choice',
      id: pid,
      worldId: 'logic',
      promptBadge: '🔍 ≠',
      layout: 'odd-one-out',
      promptTokens: [],
      options,
      correctOptionId: 'odd',
    };
  }

  if (tag === 'logic-pairs') {
    const pairs = [
      { a: { glyph: '🔑', label: { id: 'Kunci', en: 'Key' } }, b: { glyph: '🔒', label: { id: 'Gembok', en: 'Lock' } } },
      { a: { glyph: '☂️', label: { id: 'Payung', en: 'Umbrella' } }, b: { glyph: '🌧️', label: { id: 'Hujan', en: 'Rain' } } },
      { a: { glyph: '🖌️', label: { id: 'Kuas', en: 'Brush' } }, b: { glyph: '🎨', label: { id: 'Cat', en: 'Paint' } } },
      { a: { glyph: '🪥', label: { id: 'Sikat Gigi', en: 'Toothbrush' } }, b: { glyph: '🦷', label: { id: 'Gigi', en: 'Tooth' } } },
      { a: { glyph: '🐝', label: { id: 'Lebah', en: 'Bee' } }, b: { glyph: '🍯', label: { id: 'Madu', en: 'Honey' } } },
      { a: { glyph: '🔨', label: { id: 'Palu', en: 'Hammer' } }, b: { glyph: '🪵', label: { id: 'Kayu', en: 'Wood' } } },
      { a: { glyph: '🧦', label: { id: 'Kaus Kaki', en: 'Sock' } }, b: { glyph: '👟', label: { id: 'Sepatu', en: 'Shoe' } } },
    ];
    const target = pairs[(qIdx + randInt(rng, 0, pairs.length - 1)) % pairs.length];
    const distractors = pickN(pairs.filter((p) => p.a.glyph !== target.a.glyph), 3, rng).map((p) => p.b);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'logic',
      promptBadge: '🔗',
      layout: 'pair-arrow',
      promptTokens: [
        { id: `${pid}-a`, kind: 'emoji-badge', glyph: target.a.glyph, color: '#EDE9FE', label: target.a.label },
      ],
      promptMeta: { operator: '↔' },
      options: shuffle([target.b, ...distractors], rng).map((it, i) => ({
        id: it.glyph === target.b.glyph ? 'ans' : `w-${i}`,
        token: { id: `${pid}-o-${i}`, kind: 'emoji-badge', glyph: it.glyph, color: '#FFFFFF', label: it.label },
      })),
      correctOptionId: 'ans',
    };
  }

  if (tag === 'size-order') {
    const glyphs = ['🐻', '🚀', '🌳', '⭐', '🍎'];
    const g = glyphs[(qIdx + randInt(rng, 0, glyphs.length - 1)) % glyphs.length];
    const scales = [0.64, 0.84, 1.04, 1.24];
    const items: VisualToken[] = scales.map((sc, i) => ({
      id: `${pid}-sz-${i}`,
      kind: 'emoji-badge',
      glyph: g,
      color: '#F5F3FF',
      scale: sc,
    }));
    const correctOrderIds = items.map((it) => it.id);
    return {
      kind: 'order',
      id: pid,
      worldId: 'logic',
      promptBadge: '📏 ⬆️',
      directionIcon: '⬆️',
      items: ensureScrambled(items, correctOrderIds, rng),
      correctOrderIds,
    };
  }

  if (tag === 'cause-effect') {
    const stories: Array<Array<{ glyph: string; label: { id: string; en: string } }>> = [
      [
        { glyph: '🥚', label: { id: 'Telur', en: 'Egg' } },
        { glyph: '🐣', label: { id: 'Menetas', en: 'Hatch' } },
        { glyph: '🐓', label: { id: 'Ayam', en: 'Chicken' } },
      ],
      [
        { glyph: '🌰', label: { id: 'Biji', en: 'Seed' } },
        { glyph: '🌱', label: { id: 'Tunas', en: 'Sprout' } },
        { glyph: '🌻', label: { id: 'Bunga', en: 'Flower' } },
      ],
      [
        { glyph: '🐛', label: { id: 'Ulat', en: 'Caterpillar' } },
        { glyph: '🫘', label: { id: 'Kepompong', en: 'Cocoon' } },
        { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' } },
      ],
      [
        { glyph: '☁️', label: { id: 'Awan', en: 'Cloud' } },
        { glyph: '🌧️', label: { id: 'Hujan', en: 'Rain' } },
        { glyph: '🌈', label: { id: 'Pelangi', en: 'Rainbow' } },
      ],
      [
        { glyph: '🌾', label: { id: 'Gandum', en: 'Wheat' } },
        { glyph: '🥣', label: { id: 'Adonan', en: 'Dough' } },
        { glyph: '🍞', label: { id: 'Roti', en: 'Bread' } },
      ],
    ];
    const st = stories[(qIdx + randInt(rng, 0, stories.length - 1)) % stories.length];
    const items: VisualToken[] = st.map((step, i) => ({
      id: `${pid}-st-${i}`,
      kind: 'emoji-badge',
      glyph: step.glyph,
      color: '#F5F3FF',
      label: step.label,
    }));
    const correctOrderIds = items.map((it) => it.id);
    return {
      kind: 'order',
      id: pid,
      worldId: 'logic',
      promptBadge: '1 → 2 → 3',
      directionIcon: '➡️',
      items: ensureScrambled(items, correctOrderIds, rng),
      correctOrderIds,
    };
  }

  if (tag === 'logic-sort') {
    const sets = [
      {
        b1: { id: 'eat', glyph: '🍽️', label: { id: 'Makanan', en: 'Food' }, color: '#F97316' },
        b2: { id: 'ride', glyph: '🛣️', label: { id: 'Kendaraan', en: 'Vehicles' }, color: '#3B82F6' },
        items: [
          { glyph: '🍕', label: { id: 'Pizza', en: 'Pizza' }, bucketId: 'eat' },
          { glyph: '🍎', label: { id: 'Apel', en: 'Apple' }, bucketId: 'eat' },
          { glyph: '🚗', label: { id: 'Mobil', en: 'Car' }, bucketId: 'ride' },
          { glyph: '✈️', label: { id: 'Pesawat', en: 'Plane' }, bucketId: 'ride' },
        ],
      },
      {
        b1: { id: 'hot', glyph: '🔥', label: { id: 'Panas', en: 'Hot' }, color: '#EF4444' },
        b2: { id: 'cold', glyph: '❄️', label: { id: 'Dingin', en: 'Cold' }, color: '#0EA5E9' },
        items: [
          { glyph: '☀️', label: { id: 'Matahari', en: 'Sun' }, bucketId: 'hot' },
          { glyph: '☕', label: { id: 'Teh Panas', en: 'Hot Tea' }, bucketId: 'hot' },
          { glyph: '🍦', label: { id: 'Es Krim', en: 'Ice Cream' }, bucketId: 'cold' },
          { glyph: '⛄', label: { id: 'Salju', en: 'Snowman' }, bucketId: 'cold' },
        ],
      },
      {
        b1: { id: 'fly', glyph: '☁️', label: { id: 'Terbang', en: 'Flies' }, color: '#38BDF8' },
        b2: { id: 'swim', glyph: '🌊', label: { id: 'Berenang', en: 'Swims' }, color: '#14B8A6' },
        items: [
          { glyph: '🦅', label: { id: 'Elang', en: 'Eagle' }, bucketId: 'fly' },
          { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' }, bucketId: 'fly' },
          { glyph: '🐳', label: { id: 'Paus', en: 'Whale' }, bucketId: 'swim' },
          { glyph: '🐟', label: { id: 'Ikan', en: 'Fish' }, bucketId: 'swim' },
        ],
      },
    ];
    const s = sets[(qIdx + randInt(rng, 0, sets.length - 1)) % sets.length];
    return {
      kind: 'sort',
      id: pid,
      worldId: 'logic',
      promptBadge: '🧺🧠',
      buckets: [
        { id: s.b1.id, color: s.b1.color, token: { id: `${pid}-b1`, kind: 'emoji-badge', glyph: s.b1.glyph, color: '#FFFDF7', label: s.b1.label } },
        { id: s.b2.id, color: s.b2.color, token: { id: `${pid}-b2`, kind: 'emoji-badge', glyph: s.b2.glyph, color: '#FFFDF7', label: s.b2.label } },
      ],
      items: shuffle(
        s.items.map((it, i) => ({
          id: `${pid}-it-${i}`,
          bucketId: it.bucketId,
          token: { id: `${pid}-tk-${i}`, kind: 'emoji-badge', glyph: it.glyph, color: '#FFFFFF', label: it.label },
        })),
        rng
      ),
    };
  }

  if (tag === 'logic-matrix') {
    const [s1, s2, s3] = pickN(SHAPE_DATASET.slice(0, 6), 3, rng);
    const [c1, c2] = pickN(COLOR_DATASET.slice(0, 6), 2, rng);
    const promptTokens: VisualToken[] = [
      { id: `${pid}-00`, kind: 'shape', shape: s1.shape, color: c1.hex },
      { id: `${pid}-01`, kind: 'shape', shape: s2.shape, color: c1.hex },
      { id: `${pid}-10`, kind: 'shape', shape: s1.shape, color: c2.hex },
      { id: `${pid}-11`, kind: 'number', glyph: '?', color: '#CBD5E1' },
    ];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'logic',
      promptBadge: '2×2 🧠',
      layout: 'matrix-2x2',
      promptTokens,
      options: shuffle(
        [
          { id: 'ans', token: { id: `${pid}-a`, kind: 'shape', shape: s2.shape, color: c2.hex } },
          { id: 'w1', token: { id: `${pid}-w1`, kind: 'shape', shape: s1.shape, color: c2.hex } },
          { id: 'w2', token: { id: `${pid}-w2`, kind: 'shape', shape: s2.shape, color: c1.hex } },
          { id: 'w3', token: { id: `${pid}-w3`, kind: 'shape', shape: s3.shape, color: c2.hex } },
        ],
        rng
      ),
      correctOptionId: 'ans',
    };
  }

  if (tag === 'heavy-balance') {
    const matchups = [
      { heavy: { glyph: '🐘', label: { id: 'Gajah', en: 'Elephant' } }, light: { glyph: '🪶', label: { id: 'Bulu', en: 'Feather' } } },
      { heavy: { glyph: '🐳', label: { id: 'Paus', en: 'Whale' } }, light: { glyph: '🎈', label: { id: 'Balon', en: 'Balloon' } } },
      { heavy: { glyph: '🍉', label: { id: 'Semangka', en: 'Watermelon' } }, light: { glyph: '🍓', label: { id: 'Stroberi', en: 'Strawberry' } } },
      { heavy: { glyph: '🚗', label: { id: 'Mobil', en: 'Car' } }, light: { glyph: '🚲', label: { id: 'Sepeda', en: 'Bike' } } },
      { heavy: { glyph: '🐻', label: { id: 'Beruang', en: 'Bear' } }, light: { glyph: '🐭', label: { id: 'Tikus', en: 'Mouse' } } },
    ];
    const m = matchups[(qIdx + randInt(rng, 0, matchups.length - 1)) % matchups.length];
    const heavyLeft = qIdx % 2 === 0;
    const leftToken: VisualToken = {
      id: `${pid}-l`,
      kind: 'emoji-badge',
      glyph: heavyLeft ? m.heavy.glyph : m.light.glyph,
      color: '#FEF3C7',
      label: heavyLeft ? m.heavy.label : m.light.label,
    };
    const rightToken: VisualToken = {
      id: `${pid}-r`,
      kind: 'emoji-badge',
      glyph: heavyLeft ? m.light.glyph : m.heavy.glyph,
      color: '#E0F2FE',
      label: heavyLeft ? m.light.label : m.heavy.label,
    };
    return {
      kind: 'choice',
      id: pid,
      worldId: 'logic',
      promptBadge: '⚖️ ⬇️',
      layout: 'balance',
      promptTokens: [],
      promptMeta: {
        leftTokens: [leftToken],
        rightTokens: [rightToken],
        tilt: heavyLeft ? 'left' : 'right',
        highlightHintText: { id: 'Mana yang lebih berat?', en: 'Which is heavier?' },
      },
      options: shuffle<ChoiceOption>(
        [
          { id: 'heavy', token: { id: `${pid}-oh`, kind: 'emoji-badge', glyph: m.heavy.glyph, color: '#F5F3FF', label: m.heavy.label } },
          { id: 'light', token: { id: `${pid}-ol`, kind: 'emoji-badge', glyph: m.light.glyph, color: '#F5F3FF', label: m.light.label } },
        ],
        rng
      ),
      correctOptionId: 'heavy',
    };
  }

  // sudoku-3 or sudoku-4
  const symPool: VisualToken[] = [
    { id: `${pid}-s0`, kind: 'emoji-badge', glyph: '🍎', color: '#FFE4E6' },
    { id: `${pid}-s1`, kind: 'emoji-badge', glyph: '⭐', color: '#FEF9C3' },
    { id: `${pid}-s2`, kind: 'emoji-badge', glyph: '🐳', color: '#DBEAFE' },
    { id: `${pid}-s3`, kind: 'emoji-badge', glyph: '🐸', color: '#DCFCE7' },
    { id: `${pid}-s4`, kind: 'emoji-badge', glyph: '🧁', color: '#FCE7F3' },
  ];
  return generateSudokuPuzzle(pid, 'logic', tag === 'sudoku-4' ? 4 : 3, pickN(symPool, 4, rng), rng);
}

// ============================================================
// WORLD 6: ART
// ============================================================
function generateArtPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `art-${tag}-${qIdx}`;

  if (tag === 'spot-twin') {
    const variant = (qIdx + randInt(rng, 0, 3)) % 4;
    const options: ChoiceOption[] = shuffle([0, 1, 2, 3], rng).map((mut) => ({
      id: `tw-${mut}`,
      token: { id: `${pid}-o-${mut}`, kind: 'twin-art', variant, mutation: mut },
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'art',
      promptBadge: '🖼️ = 🖼️',
      layout: 'twin',
      promptTokens: [{ id: `${pid}-ref`, kind: 'twin-art', variant, mutation: 0 }],
      options,
      correctOptionId: 'tw-0',
    };
  }

  if (tag === 'texture-match') {
    const textures: Array<{ kind: TextureKind; label: { id: string; en: string } }> = [
      { kind: 'polka', label: { id: 'Polkadot', en: 'Polka Dots' } },
      { kind: 'stripes', label: { id: 'Garis', en: 'Stripes' } },
      { kind: 'checker', label: { id: 'Kotak', en: 'Checker' } },
      { kind: 'zigzag', label: { id: 'Zig-Zag', en: 'Zig-Zag' } },
      { kind: 'waves', label: { id: 'Ombak', en: 'Waves' } },
      { kind: 'stars', label: { id: 'Bintang', en: 'Stars' } },
    ];
    const target = textures[(qIdx + randInt(rng, 0, textures.length - 1)) % textures.length];
    const distractors = pickN(textures.filter((t) => t.kind !== target.kind), 3, rng);
    const c1 = COLOR_DATASET[qIdx % 5];
    const c2 = COLOR_DATASET[(qIdx + 2) % 5];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'art',
      promptBadge: '🧶',
      layout: 'hero',
      promptTokens: [
        { id: `${pid}-ref`, kind: 'texture', texture: target.kind, color: c1.hex, accent: '#FFFDF7', label: target.label },
      ],
      options: shuffle([target, ...distractors], rng).map((t) => ({
        id: `tx-${t.kind}`,
        token: { id: `${pid}-o-${t.kind}`, kind: 'texture', texture: t.kind, color: c2.hex, accent: '#FFFDF7', label: t.label },
      })),
      correctOptionId: `tx-${target.kind}`,
    };
  }

  if (tag === 'tile-mosaic') {
    const c1 = COLOR_DATASET[qIdx % 6].hex;
    const c2 = COLOR_DATASET[(qIdx + 2) % 6].hex;
    const targetVar = qIdx % 4;
    const otherVar = (targetVar + 1) % 4;
    const promptTokens: VisualToken[] = [
      { id: `${pid}-00`, kind: 'tile-pattern', variant: targetVar, color: c1, accent: c2 },
      { id: `${pid}-01`, kind: 'tile-pattern', variant: otherVar, color: c1, accent: c2 },
      { id: `${pid}-10`, kind: 'tile-pattern', variant: otherVar, color: c1, accent: c2 },
      { id: `${pid}-11`, kind: 'number', glyph: '?', color: '#CBD5E1' },
    ];
    const options: ChoiceOption[] = shuffle([0, 1, 2, 3], rng).map((v) => ({
      id: `tm-${v}`,
      token: { id: `${pid}-o-${v}`, kind: 'tile-pattern', variant: v, color: c1, accent: c2 },
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'art',
      promptBadge: '💠 2×2',
      layout: 'matrix-2x2',
      promptTokens,
      options,
      correctOptionId: `tm-${targetVar}`,
    };
  }

  if (tag === 'layers-front') {
    const cases: Array<{ variant: number; front: VisualToken; back: VisualToken }> = [
      {
        variant: 0,
        front: { id: `${pid}-f0`, kind: 'emoji-badge', glyph: '☁️', color: '#E0F2FE', label: { id: 'Awan', en: 'Cloud' } },
        back: { id: `${pid}-b0`, kind: 'emoji-badge', glyph: '☀️', color: '#FEF9C3', label: { id: 'Matahari', en: 'Sun' } },
      },
      {
        variant: 1,
        front: { id: `${pid}-f1`, kind: 'shape', shape: 'star', color: '#EF4444', label: { id: 'Bintang', en: 'Star' } },
        back: { id: `${pid}-b1`, kind: 'shape', shape: 'square', color: '#38BDF8', label: { id: 'Persegi', en: 'Square' } },
      },
      {
        variant: 2,
        front: { id: `${pid}-f2`, kind: 'shape', shape: 'heart', color: '#EC4899', label: { id: 'Hati', en: 'Heart' } },
        back: { id: `${pid}-b2`, kind: 'emoji-badge', glyph: '🌳', color: '#DCFCE7', label: { id: 'Pohon', en: 'Tree' } },
      },
      {
        variant: 3,
        front: { id: `${pid}-f3`, kind: 'shape', shape: 'circle', color: '#FACC15', label: { id: 'Lingkaran', en: 'Circle' } },
        back: { id: `${pid}-b3`, kind: 'shape', shape: 'crescent', color: '#8B5CF6', label: { id: 'Bulan', en: 'Moon' } },
      },
    ];
    const c = cases[(qIdx + randInt(rng, 0, cases.length - 1)) % cases.length];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'art',
      promptBadge: '👀 ⬆️',
      layout: 'hero',
      promptTokens: [{ id: `${pid}-sc`, kind: 'layer-scene', variant: c.variant }],
      promptMeta: { highlightHintText: { id: 'Mana yang di depan?', en: 'Which is in front?' } },
      options: shuffle(
        [
          { id: 'front', token: c.front },
          { id: 'back', token: c.back },
        ],
        rng
      ),
      correctOptionId: 'front',
    };
  }

  if (tag === 'warm-cool-sort') {
    const warms = pickN(COLOR_DATASET.filter((c) => c.warm), 2, rng);
    const cools = pickN(COLOR_DATASET.filter((c) => !c.warm), 2, rng);
    return {
      kind: 'sort',
      id: pid,
      worldId: 'art',
      promptBadge: '☀️ | ❄️',
      buckets: [
        { id: 'warm', color: '#F97316', token: { id: `${pid}-bw`, kind: 'emoji-badge', glyph: '☀️', color: '#FFEDD5', label: { id: 'Hangat', en: 'Warm' } } },
        { id: 'cool', color: '#0EA5E9', token: { id: `${pid}-bc`, kind: 'emoji-badge', glyph: '❄️', color: '#E0F2FE', label: { id: 'Sejuk', en: 'Cool' } } },
      ],
      items: shuffle(
        [
          ...warms.map((c) => ({ id: `${pid}-${c.id}`, bucketId: 'warm', token: { id: `${pid}-t-${c.id}`, kind: 'color-swatch' as const, color: c.hex, label: c.name } })),
          ...cools.map((c) => ({ id: `${pid}-${c.id}`, bucketId: 'cool', token: { id: `${pid}-t-${c.id}`, kind: 'color-swatch' as const, color: c.hex, label: c.name } })),
        ],
        rng
      ),
    };
  }

  if (tag === 'mirror-easy' || tag === 'mirror-med' || tag === 'mirror-hard') {
    const palettes = [
      ['#F43F5E', '#FACC15'],
      ['#3B82F6', '#EC4899'],
      ['#22C55E', '#F97316'],
      ['#8B5CF6', '#38BDF8'],
    ];
    const pal = palettes[(qIdx + randInt(rng, 0, palettes.length - 1)) % palettes.length];
    const templatesEasy: number[][][] = [
      [
        [1, 0],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
      [
        [0, 1],
        [1, 1],
        [0, 1],
        [0, 0],
      ],
      [
        [1, 1],
        [0, 1],
        [1, 1],
        [0, 0],
      ],
    ];
    const templatesMed: number[][][] = [
      [
        [1, 0],
        [1, 2],
        [2, 1],
        [0, 1],
      ],
      [
        [0, 1],
        [1, 2],
        [1, 1],
        [0, 2],
      ],
      [
        [2, 1],
        [1, 2],
        [0, 1],
        [1, 0],
      ],
    ];
    const leftHalf =
      tag === 'mirror-easy'
        ? templatesEasy[(qIdx + randInt(rng, 0, templatesEasy.length - 1)) % templatesEasy.length]
        : templatesMed[(qIdx + randInt(rng, 0, templatesMed.length - 1)) % templatesMed.length];

    const targetGrid = leftHalf.map((row) => [row[0], row[1], row[1], row[0]]);
    const referenceGrid = leftHalf.map((row) => [row[0], row[1], 0, 0]);
    const puzzle: SymmetryPuzzle = {
      kind: 'symmetry',
      id: pid,
      worldId: 'art',
      promptBadge: '🦋 | 🦋',
      mode: 'mirror',
      rows: 4,
      cols: 4,
      palette: tag === 'mirror-easy' ? [pal[0]] : pal,
      referenceGrid,
      targetGrid,
    };
    return puzzle;
  }

  // mosaic-3 or mosaic-4 (Copy mini pixel art)
  const size = tag === 'mosaic-4' ? 4 : 3;
  const pal = ['#FF595E', '#38BDF8'];
  const grids3: number[][][] = [
    [
      [1, 0, 1],
      [0, 2, 0],
      [1, 0, 1],
    ],
    [
      [0, 1, 0],
      [1, 2, 1],
      [0, 1, 0],
    ],
    [
      [2, 2, 2],
      [0, 1, 0],
      [0, 1, 0],
    ],
    [
      [1, 0, 0],
      [1, 2, 0],
      [1, 2, 2],
    ],
  ];
  const grids4: number[][][] = [
    [
      [0, 1, 1, 0],
      [1, 2, 2, 1],
      [1, 2, 2, 1],
      [0, 1, 1, 0],
    ],
    [
      [1, 0, 0, 1],
      [0, 2, 2, 0],
      [0, 2, 2, 0],
      [1, 0, 0, 1],
    ],
    [
      [0, 1, 0, 0],
      [1, 1, 1, 0],
      [0, 2, 0, 2],
      [0, 2, 2, 2],
    ],
  ];
  const chosen =
    size === 3
      ? grids3[(qIdx + randInt(rng, 0, grids3.length - 1)) % grids3.length]
      : grids4[(qIdx + randInt(rng, 0, grids4.length - 1)) % grids4.length];
  return {
    kind: 'symmetry',
    id: pid,
    worldId: 'art',
    promptBadge: `🎨 ${size}×${size}`,
    mode: 'mosaic',
    rows: size,
    cols: size,
    palette: pal,
    referenceGrid: chosen.map((r) => [...r]),
    targetGrid: chosen.map((r) => [...r]),
  };
}

// ============================================================
// WORLD 7: MUSIC (100% Real Synthesized Web Audio!)
// ============================================================
const XYLOPHONE_KEYS: readonly MelodyKeyDef[] = [
  { id: 'C', freq: 523.25, color: '#EF4444', noteLabel: 'Do', instrument: 'xylophone' },
  { id: 'D', freq: 587.33, color: '#F97316', noteLabel: 'Re', instrument: 'xylophone' },
  { id: 'E', freq: 659.25, color: '#FACC15', noteLabel: 'Mi', instrument: 'xylophone' },
  { id: 'G', freq: 783.99, color: '#22C55E', noteLabel: 'Sol', instrument: 'xylophone' },
  { id: 'A', freq: 880.0, color: '#3B82F6', noteLabel: 'La', instrument: 'xylophone' },
];

const DRUM_KEYS: readonly MelodyKeyDef[] = [
  { id: 'LOW', freq: 145, color: '#EF4444', noteLabel: 'BUM', instrument: 'drum' },
  { id: 'MID', freq: 215, color: '#FACC15', noteLabel: 'TAK', instrument: 'drum' },
  { id: 'HI', freq: 310, color: '#38BDF8', noteLabel: 'TING', instrument: 'drum' },
];

function generateMusicPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `music-${tag}-${qIdx}`;

  if (tag === 'inst-sound') {
    const target = INSTRUMENT_DATASET[(qIdx + randInt(rng, 0, INSTRUMENT_DATASET.length - 1)) % INSTRUMENT_DATASET.length];
    const distractors = pickN(INSTRUMENT_DATASET.filter((i) => i.id !== target.id), 2, rng);
    const notes = target.demoFreqs.map((f, idx) => ({
      instrument: target.id,
      freq: f,
      delay: idx * 0.22,
      duration: 0.34,
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'music',
      promptBadge: '🔊 🎵',
      layout: 'sound',
      promptTokens: [],
      promptMeta: { audioCue: { notes, icon: '🎵' } },
      options: shuffle([target, ...distractors], rng).map((inst) => ({
        id: `inst-${inst.id}`,
        token: { id: `${pid}-${inst.id}`, kind: 'instrument', instrument: inst.id, label: inst.name },
      })),
      correctOptionId: `inst-${target.id}`,
    };
  }

  if (tag === 'high-low') {
    const isHigh = (qIdx + randInt(rng, 0, 1)) % 2 === 0;
    const notes = isHigh
      ? [
          { instrument: 'bell' as const, freq: 1046.5, delay: 0, duration: 0.36 },
          { instrument: 'bell' as const, freq: 1318.51, delay: 0.24, duration: 0.4 },
        ]
      : [
          { instrument: 'piano' as const, freq: 146.83, delay: 0, duration: 0.36 },
          { instrument: 'piano' as const, freq: 130.81, delay: 0.24, duration: 0.42 },
        ];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'music',
      promptBadge: '🔊 ⬆️⬇️',
      layout: 'sound',
      promptTokens: [],
      promptMeta: { audioCue: { notes, icon: '🎶' } },
      options: [
        {
          id: 'high',
          token: { id: `${pid}-hi`, kind: 'emoji-badge', glyph: '🐦', color: '#E0F2FE', label: { id: 'Nada Tinggi', en: 'High Note' } },
        },
        {
          id: 'low',
          token: { id: `${pid}-lo`, kind: 'emoji-badge', glyph: '🐻', color: '#FEF3C7', label: { id: 'Nada Rendah', en: 'Low Note' } },
        },
      ],
      correctOptionId: isHigh ? 'high' : 'low',
    };
  }

  if (tag === 'fast-slow') {
    const isFast = (qIdx + randInt(rng, 0, 1)) % 2 === 0;
    const step = isFast ? 0.14 : 0.44;
    const notes = [0, 1, 2, 3].map((i) => ({
      instrument: 'drum' as const,
      freq: i % 2 === 0 ? 160 : 220,
      delay: i * step,
      duration: 0.18,
    }));
    return {
      kind: 'choice',
      id: pid,
      worldId: 'music',
      promptBadge: '🥁 🐇🐢',
      layout: 'sound',
      promptTokens: [],
      promptMeta: { audioCue: { notes, icon: '🥁' } },
      options: [
        {
          id: 'fast',
          token: { id: `${pid}-fa`, kind: 'emoji-badge', glyph: '🐇', color: '#DCFCE7', label: { id: 'Cepat', en: 'Fast' } },
        },
        {
          id: 'slow',
          token: { id: `${pid}-sl`, kind: 'emoji-badge', glyph: '🐢', color: '#FEF3C7', label: { id: 'Pelan', en: 'Slow' } },
        },
      ],
      correctOptionId: isFast ? 'fast' : 'slow',
    };
  }

  if (tag === 'sort-inst') {
    const perc = INSTRUMENT_DATASET.filter((i) => i.family === 'percussion').slice(0, 2);
    const mel = INSTRUMENT_DATASET.filter((i) => i.family === 'melodic').slice(0, 2);
    return {
      kind: 'sort',
      id: pid,
      worldId: 'music',
      promptBadge: '🥁 | 🎸',
      buckets: [
        {
          id: 'percussion',
          color: '#EF4444',
          token: { id: `${pid}-bp`, kind: 'emoji-badge', glyph: '🥁', color: '#FFE4E6', label: { id: 'Dipukul', en: 'Hit / Tap' } },
        },
        {
          id: 'melodic',
          color: '#0D9488',
          token: { id: `${pid}-bm`, kind: 'emoji-badge', glyph: '🎹', color: '#CCFBF1', label: { id: 'Tuts / Senar', en: 'Keys / String' } },
        },
      ],
      items: shuffle(
        [
          ...perc.map((i) => ({
            id: `${pid}-${i.id}`,
            bucketId: 'percussion',
            token: { id: `${pid}-it-${i.id}`, kind: 'instrument' as const, instrument: i.id, label: i.name },
          })),
          ...mel.map((i) => ({
            id: `${pid}-${i.id}`,
            bucketId: 'melodic',
            token: { id: `${pid}-it-${i.id}`, kind: 'instrument' as const, instrument: i.id, label: i.name },
          })),
        ],
        rng
      ),
    };
  }

  if (tag === 'song-ending') {
    // Classic ascending/cadence phrases — hear phrase, pick the right musical resolution!
    const songs = [
      {
        lead: [523.25, 523.25, 783.99, 783.99, 880.0, 880.0], // Twinkle Twinkle -> Sol (783.99)
        answer: { id: 'G', freq: 783.99, color: '#22C55E', label: 'Sol ⭐' },
        wrongs: [
          { id: 'C', freq: 523.25, color: '#EF4444', label: 'Do' },
          { id: 'D', freq: 587.33, color: '#F97316', label: 'Re' },
        ],
      },
      {
        lead: [523.25, 587.33, 659.25, 783.99], // Do Re Mi Sol -> Do' (1046.5)
        answer: { id: 'C6', freq: 1046.5, color: '#8B5CF6', label: 'Do↑ ⭐' },
        wrongs: [
          { id: 'C', freq: 523.25, color: '#EF4444', label: 'Do' },
          { id: 'D', freq: 587.33, color: '#F97316', label: 'Re' },
        ],
      },
      {
        lead: [659.25, 587.33, 523.25, 587.33, 659.25, 659.25], // Mary Had a Little Lamb -> Mi (659.25)
        answer: { id: 'E', freq: 659.25, color: '#FACC15', label: 'Mi ⭐' },
        wrongs: [
          { id: 'A', freq: 880.0, color: '#3B82F6', label: 'La' },
          { id: 'C', freq: 523.25, color: '#EF4444', label: 'Do' },
        ],
      },
    ];
    const s = songs[qIdx % songs.length];
    const notes = s.lead.map((f, idx) => ({
      instrument: 'piano' as const,
      freq: f,
      delay: idx * 0.25,
      duration: 0.26,
    }));
    const allOpts = shuffle([s.answer, ...s.wrongs], rng);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'music',
      promptBadge: '🎵 → ?',
      layout: 'sound',
      promptTokens: [],
      promptMeta: { audioCue: { notes, icon: '🎹' } },
      options: allOpts.map((o) => ({
        id: `sn-${o.id}`,
        token: { id: `${pid}-${o.id}`, kind: 'number', glyph: o.label.split(' ')[0], color: o.color },
        audioCue: { notes: [{ instrument: 'piano', freq: o.freq, delay: 0, duration: 0.35 }] },
      })),
      correctOptionId: `sn-${s.answer.id}`,
    };
  }

  // Melody / Drum Echo (echo-2, echo-3, echo-4, echo-5, drum-echo)
  const isDrum = tag === 'drum-echo';
  const length =
    tag === 'echo-2' ? 2 : tag === 'echo-3' ? 3 : tag === 'drum-echo' ? 3 : tag === 'echo-4' ? 4 : 5;
  const keys = isDrum ? [...DRUM_KEYS] : XYLOPHONE_KEYS.slice(0, length <= 2 ? 4 : 5);
  const sequence: string[] = [];
  for (let i = 0; i < length; i++) {
    const k = keys[randInt(rng, 0, keys.length - 1)];
    sequence.push(k.id);
  }
  const puzzle: MelodyPuzzle = {
    kind: 'melody',
    id: pid,
    worldId: 'music',
    promptBadge: isDrum ? `🥁 ×${length}` : `🌈 ×${length}`,
    instrumentMode: isDrum ? 'drum' : 'xylophone',
    keys,
    sequence,
    stepMs: isDrum ? 430 : 480,
  };
  return puzzle;
}

// ============================================================
// WORLD 8: NATURAL WORLD
// ============================================================
function generateNaturePuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `nature-${tag}-${qIdx}`;

  if (tag === 'habitats') {
    const data = [
      { a: { glyph: '🐳', label: { id: 'Paus', en: 'Whale' } }, h: { id: 'sea', glyph: '🌊', label: { id: 'Laut', en: 'Ocean' } } },
      { a: { glyph: '🐧', label: { id: 'Penguin', en: 'Penguin' } }, h: { id: 'ice', glyph: '🧊', label: { id: 'Kutub', en: 'Arctic' } } },
      { a: { glyph: '🐒', label: { id: 'Monyet', en: 'Monkey' } }, h: { id: 'forest', glyph: '🌴', label: { id: 'Hutan', en: 'Jungle' } } },
      { a: { glyph: '🐪', label: { id: 'Unta', en: 'Camel' } }, h: { id: 'desert', glyph: '🏜️', label: { id: 'Gurun', en: 'Desert' } } },
      { a: { glyph: '🐙', label: { id: 'Gurita', en: 'Octopus' } }, h: { id: 'sea', glyph: '🌊', label: { id: 'Laut', en: 'Ocean' } } },
      { a: { glyph: '🐻‍❄️', label: { id: 'Beruang Kutub', en: 'Polar Bear' } }, h: { id: 'ice', glyph: '🧊', label: { id: 'Kutub', en: 'Arctic' } } },
    ];
    const habitats = [
      { id: 'sea', glyph: '🌊', label: { id: 'Laut', en: 'Ocean' }, color: '#BAE6FD' },
      { id: 'ice', glyph: '🧊', label: { id: 'Kutub', en: 'Arctic' }, color: '#E0F2FE' },
      { id: 'forest', glyph: '🌴', label: { id: 'Hutan', en: 'Jungle' }, color: '#DCFCE7' },
      { id: 'desert', glyph: '🏜️', label: { id: 'Gurun', en: 'Desert' }, color: '#FEF3C7' },
    ];
    const item = data[(qIdx + randInt(rng, 0, data.length - 1)) % data.length];
    return {
      kind: 'choice',
      id: pid,
      worldId: 'nature',
      promptBadge: '🏠🌿',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-an`, kind: 'emoji-badge', glyph: item.a.glyph, color: '#F0FDF4', label: item.a.label }],
      promptMeta: { operator: '→' },
      options: shuffle(habitats, rng).map((h) => ({
        id: `hab-${h.id}`,
        token: { id: `${pid}-${h.id}`, kind: 'emoji-badge', glyph: h.glyph, color: h.color, label: h.label },
      })),
      correctOptionId: `hab-${item.h.id}`,
    };
  }

  if (tag === 'mom-baby') {
    const pairs = [
      { m: { glyph: '🐔', label: { id: 'Induk Ayam', en: 'Hen' } }, b: { glyph: '🐣', label: { id: 'Anak Ayam', en: 'Chick' } } },
      { m: { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' } }, b: { glyph: '🐛', label: { id: 'Ulat', en: 'Caterpillar' } } },
      { m: { glyph: '🐸', label: { id: 'Katak', en: 'Frog' } }, b: { glyph: '🥚', label: { id: 'Telur Katak', en: 'Frog Egg' } } },
      { m: { glyph: '🦘', label: { id: 'Kanguru', en: 'Kangaroo' } }, b: { glyph: '🦘', label: { id: 'Bayi Kanguru', en: 'Joey' }, scale: 0.7 } },
      { m: { glyph: '🐑', label: { id: 'Domba', en: 'Sheep' } }, b: { glyph: '🐑', label: { id: 'Anak Domba', en: 'Lamb' }, scale: 0.72 } },
      { m: { glyph: '🦆', label: { id: 'Bebek', en: 'Duck' } }, b: { glyph: '🐥', label: { id: 'Anak Bebek', en: 'Duckling' } } },
    ];
    const target = pairs[(qIdx + randInt(rng, 0, pairs.length - 1)) % pairs.length];
    const distractors = pickN(pairs.filter((p) => p.m.glyph !== target.m.glyph), 2, rng).map((p) => p.b);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'nature',
      promptBadge: '❤️ 🐣',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-m`, kind: 'emoji-badge', glyph: target.m.glyph, color: '#F0FDF4', label: target.m.label }],
      promptMeta: { operator: '↔' },
      options: shuffle([target.b, ...distractors], rng).map((b, i) => ({
        id: b === target.b ? 'ans' : `w-${i}`,
        token: { id: `${pid}-b-${i}`, kind: 'emoji-badge', glyph: b.glyph, color: '#FEF9C3', label: b.label, scale: b.scale },
      })),
      correctOptionId: 'ans',
    };
  }

  if (tag === 'animal-food') {
    const pairs = [
      { a: { glyph: '🐰', label: { id: 'Kelinci', en: 'Bunny' } }, f: { glyph: '🥕', label: { id: 'Wortel', en: 'Carrot' } } },
      { a: { glyph: '🐼', label: { id: 'Panda', en: 'Panda' } }, f: { glyph: '🎋', label: { id: 'Bambu', en: 'Bamboo' } } },
      { a: { glyph: '🐒', label: { id: 'Monyet', en: 'Monkey' } }, f: { glyph: '🍌', label: { id: 'Pisang', en: 'Banana' } } },
      { a: { glyph: '🐝', label: { id: 'Lebah', en: 'Bee' } }, f: { glyph: '🌻', label: { id: 'Bunga', en: 'Flower' } } },
      { a: { glyph: '🐱', label: { id: 'Kucing', en: 'Cat' } }, f: { glyph: '🐟', label: { id: 'Ikan', en: 'Fish' } } },
      { a: { glyph: '🐭', label: { id: 'Tikus', en: 'Mouse' } }, f: { glyph: '🧀', label: { id: 'Keju', en: 'Cheese' } } },
    ];
    const target = pairs[(qIdx + randInt(rng, 0, pairs.length - 1)) % pairs.length];
    const distractors = pickN(pairs.filter((p) => p.a.glyph !== target.a.glyph), 3, rng).map((p) => p.f);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'nature',
      promptBadge: '😋 🍽️',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-a`, kind: 'emoji-badge', glyph: target.a.glyph, color: '#F0FDF4', label: target.a.label }],
      promptMeta: { operator: '→' },
      options: shuffle([target.f, ...distractors], rng).map((f, i) => ({
        id: f === target.f ? 'ans' : `w-${i}`,
        token: { id: `${pid}-f-${i}`, kind: 'emoji-badge', glyph: f.glyph, color: '#FFFDF7', label: f.label },
      })),
      correctOptionId: 'ans',
    };
  }

  if (tag === 'sort-land-sea' || tag === 'sort-3-habitats') {
    const sea = [
      { glyph: '🐳', label: { id: 'Paus', en: 'Whale' } },
      { glyph: '🐙', label: { id: 'Gurita', en: 'Octopus' } },
      { glyph: '🐟', label: { id: 'Ikan', en: 'Fish' } },
    ];
    const jungle = [
      { glyph: '🦁', label: { id: 'Singa', en: 'Lion' } },
      { glyph: '🐘', label: { id: 'Gajah', en: 'Elephant' } },
      { glyph: '🐒', label: { id: 'Monyet', en: 'Monkey' } },
    ];
    const polar = [
      { glyph: '🐧', label: { id: 'Penguin', en: 'Penguin' } },
      { glyph: '🐻‍❄️', label: { id: 'Beruang Kutub', en: 'Polar Bear' } },
    ];

    if (tag === 'sort-land-sea') {
      return {
        kind: 'sort',
        id: pid,
        worldId: 'nature',
        promptBadge: '🌿 | 🌊',
        buckets: [
          { id: 'land', color: '#22C55E', token: { id: `${pid}-bl`, kind: 'emoji-badge', glyph: '🌳', color: '#DCFCE7', label: { id: 'Darat', en: 'Land' } } },
          { id: 'sea', color: '#0EA5E9', token: { id: `${pid}-bs`, kind: 'emoji-badge', glyph: '🌊', color: '#BAE6FD', label: { id: 'Laut', en: 'Sea' } } },
        ],
        items: shuffle(
          [
            ...pickN(jungle, 2, rng).map((a, i) => ({ id: `${pid}-l-${i}`, bucketId: 'land', token: { id: `${pid}-tl-${i}`, kind: 'emoji-badge' as const, glyph: a.glyph, color: '#FFFFFF', label: a.label } })),
            ...pickN(sea, 2, rng).map((a, i) => ({ id: `${pid}-s-${i}`, bucketId: 'sea', token: { id: `${pid}-ts-${i}`, kind: 'emoji-badge' as const, glyph: a.glyph, color: '#FFFFFF', label: a.label } })),
          ],
          rng
        ),
      };
    }

    return {
      kind: 'sort',
      id: pid,
      worldId: 'nature',
      promptBadge: '🌊 | 🌴 | 🧊',
      buckets: [
        { id: 'sea', color: '#0EA5E9', token: { id: `${pid}-b1`, kind: 'emoji-badge', glyph: '🌊', color: '#BAE6FD', label: { id: 'Laut', en: 'Ocean' } } },
        { id: 'jungle', color: '#22C55E', token: { id: `${pid}-b2`, kind: 'emoji-badge', glyph: '🌴', color: '#DCFCE7', label: { id: 'Hutan', en: 'Jungle' } } },
        { id: 'polar', color: '#38BDF8', token: { id: `${pid}-b3`, kind: 'emoji-badge', glyph: '🧊', color: '#E0F2FE', label: { id: 'Kutub', en: 'Polar' } } },
      ],
      items: shuffle(
        [
          ...pickN(sea, 2, rng).map((a, i) => ({ id: `${pid}-s-${i}`, bucketId: 'sea', token: { id: `${pid}-ts-${i}`, kind: 'emoji-badge' as const, glyph: a.glyph, color: '#FFFFFF', label: a.label } })),
          ...pickN(jungle, 2, rng).map((a, i) => ({ id: `${pid}-j-${i}`, bucketId: 'jungle', token: { id: `${pid}-tj-${i}`, kind: 'emoji-badge' as const, glyph: a.glyph, color: '#FFFFFF', label: a.label } })),
          ...pickN(polar, 2, rng).map((a, i) => ({ id: `${pid}-p-${i}`, bucketId: 'polar', token: { id: `${pid}-tp-${i}`, kind: 'emoji-badge' as const, glyph: a.glyph, color: '#FFFFFF', label: a.label } })),
        ],
        rng
      ),
    };
  }

  if (tag === 'animal-patterns') {
    const patterns: Array<{
      tex: TextureKind;
      color: string;
      accent: string;
      animal: { glyph: string; label: { id: string; en: string } };
    }> = [
      { tex: 'stripes', color: '#111827', accent: '#FFFFFF', animal: { glyph: '🦓', label: { id: 'Zebra', en: 'Zebra' } } },
      { tex: 'polka', color: '#B45309', accent: '#FDE047', animal: { glyph: '🦒', label: { id: 'Jerapah', en: 'Giraffe' } } },
      { tex: 'stripes', color: '#111827', accent: '#FACC15', animal: { glyph: '🐝', label: { id: 'Lebah', en: 'Bee' } } },
      { tex: 'polka', color: '#111827', accent: '#EF4444', animal: { glyph: '🐞', label: { id: 'Kepik', en: 'Ladybug' } } },
      { tex: 'checker', color: '#15803D', accent: '#86EFAC', animal: { glyph: '🐢', label: { id: 'Kura-kura', en: 'Turtle' } } },
    ];
    const target = patterns[(qIdx + randInt(rng, 0, patterns.length - 1)) % patterns.length];
    const distractors = pickN(patterns.filter((p) => p.animal.glyph !== target.animal.glyph), 3, rng).map((p) => p.animal);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'nature',
      promptBadge: '🦓🔍',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-tex`, kind: 'texture', texture: target.tex, color: target.color, accent: target.accent }],
      promptMeta: { operator: '→' },
      options: shuffle([target.animal, ...distractors], rng).map((a, i) => ({
        id: a.glyph === target.animal.glyph ? 'ans' : `w-${i}`,
        token: { id: `${pid}-o-${i}`, kind: 'emoji-badge', glyph: a.glyph, color: '#F0FDF4', label: a.label },
      })),
      correctOptionId: 'ans',
    };
  }

  if (tag === 'weather-match' || tag === 'day-night') {
    const pairs =
      tag === 'weather-match'
        ? [
            { w: { glyph: '🌧️', label: { id: 'Hujan', en: 'Rain' } }, item: { glyph: '☂️', label: { id: 'Payung', en: 'Umbrella' } } },
            { w: { glyph: '❄️', label: { id: 'Salju', en: 'Snow' } }, item: { glyph: '🧤', label: { id: 'Sarung Tangan', en: 'Gloves' } } },
            { w: { glyph: '☀️', label: { id: 'Cerah', en: 'Sunny' } }, item: { glyph: '🕶️', label: { id: 'Kacamata', en: 'Sunglasses' } } },
            { w: { glyph: '💨', label: { id: 'Berangin', en: 'Windy' } }, item: { glyph: '🪁', label: { id: 'Layangan', en: 'Kite' } } },
          ]
        : [
            { w: { glyph: '🌙', label: { id: 'Malam', en: 'Night' } }, item: { glyph: '🦉', label: { id: 'Burung Hantu', en: 'Owl' } } },
            { w: { glyph: '☀️', label: { id: 'Siang', en: 'Day' } }, item: { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' } } },
            { w: { glyph: '🌙', label: { id: 'Malam', en: 'Night' } }, item: { glyph: '⭐', label: { id: 'Bintang', en: 'Stars' } } },
            { w: { glyph: '☀️', label: { id: 'Siang', en: 'Day' } }, item: { glyph: '🌈', label: { id: 'Pelangi', en: 'Rainbow' } } },
          ];
    const target = pairs[(qIdx + randInt(rng, 0, pairs.length - 1)) % pairs.length];
    const distractors = pickN(
      pairs.filter((p) => p.w.glyph !== target.w.glyph && p.item.glyph !== target.item.glyph),
      tag === 'weather-match' ? 3 : 2,
      rng
    ).map((p) => p.item);
    return {
      kind: 'choice',
      id: pid,
      worldId: 'nature',
      promptBadge: tag === 'weather-match' ? '🌦️' : '☀️🌙',
      layout: 'pair-arrow',
      promptTokens: [{ id: `${pid}-w`, kind: 'emoji-badge', glyph: target.w.glyph, color: '#E0F2FE', label: target.w.label }],
      promptMeta: { operator: '→' },
      options: shuffle([target.item, ...distractors], rng).map((it, i) => ({
        id: it.glyph === target.item.glyph ? 'ans' : `w-${i}`,
        token: { id: `${pid}-o-${i}`, kind: 'emoji-badge', glyph: it.glyph, color: '#FFFDF7', label: it.label },
      })),
      correctOptionId: 'ans',
    };
  }

  // life-cycles or nature-chain (Order!)
  const cycles: Array<Array<{ glyph: string; label: { id: string; en: string } }>> =
    tag === 'life-cycles'
      ? [
          [
            { glyph: '🌰', label: { id: 'Biji', en: 'Seed' } },
            { glyph: '🌱', label: { id: 'Tunas', en: 'Sprout' } },
            { glyph: '🌳', label: { id: 'Pohon', en: 'Tree' } },
          ],
          [
            { glyph: '🥚', label: { id: 'Telur', en: 'Egg' } },
            { glyph: '🐛', label: { id: 'Ulat', en: 'Caterpillar' } },
            { glyph: '🦋', label: { id: 'Kupu-kupu', en: 'Butterfly' } },
          ],
          [
            { glyph: '🥚', label: { id: 'Telur', en: 'Egg' } },
            { glyph: '🐣', label: { id: 'Anak Ayam', en: 'Chick' } },
            { glyph: '🐓', label: { id: 'Ayam', en: 'Chicken' } },
          ],
          [
            { glyph: '🌧️', label: { id: 'Hujan', en: 'Rain' } },
            { glyph: '🌱', label: { id: 'Tumbuh', en: 'Grow' } },
            { glyph: '🍎', label: { id: 'Buah', en: 'Fruit' } },
          ],
        ]
      : [
          [
            { glyph: '☀️', label: { id: 'Matahari', en: 'Sun' } },
            { glyph: '🌿', label: { id: 'Rumput', en: 'Grass' } },
            { glyph: '🐰', label: { id: 'Kelinci', en: 'Bunny' } },
          ],
          [
            { glyph: '🌿', label: { id: 'Daun', en: 'Leaf' } },
            { glyph: '🐛', label: { id: 'Ulat', en: 'Caterpillar' } },
            { glyph: '🐦', label: { id: 'Burung', en: 'Bird' } },
          ],
          [
            { glyph: '🌻', label: { id: 'Bunga', en: 'Flower' } },
            { glyph: '🐝', label: { id: 'Lebah', en: 'Bee' } },
            { glyph: '🍯', label: { id: 'Madu', en: 'Honey' } },
          ],
        ];
  const cyc = cycles[(qIdx + randInt(rng, 0, cycles.length - 1)) % cycles.length];
  const items: VisualToken[] = cyc.map((st, i) => ({
    id: `${pid}-c-${i}`,
    kind: 'emoji-badge',
    glyph: st.glyph,
    color: '#F0FDF4',
    label: st.label,
  }));
  const correctOrderIds = items.map((it) => it.id);
  return {
    kind: 'order',
    id: pid,
    worldId: 'nature',
    promptBadge: '🌿 1 → 2 → 3',
    directionIcon: '➡️',
    items: ensureScrambled(items, correctOrderIds, rng),
    correctOrderIds,
  };
}

// ============================================================
// WORLD 9: COUNTRIES (15 Countries starring Indonesia!)
// ============================================================
function generateCountriesPuzzle(tag: string, qIdx: number, rng: () => number): LogicPuzzle {
  const pid = `countries-${tag}-${qIdx}`;

  if (tag === 'landmark-easy' || tag === 'landmark-all' || tag === 'flag-landmark-reverse') {
    const pool = tag === 'landmark-easy' ? COUNTRIES_DATASET.slice(0, 6) : COUNTRIES_DATASET;
    const target = pool[(qIdx + randInt(rng, 0, pool.length - 1)) % pool.length];
    const distractors = pickN(pool.filter((c) => c.id !== target.id), 3, rng);
    const reverse = tag === 'flag-landmark-reverse';
    return {
      kind: 'choice',
      id: pid,
      worldId: 'countries',
      promptBadge: reverse ? '🏛️ → 🚩' : '🚩 → 🏛️',
      layout: 'pair-arrow',
      promptTokens: [
        reverse
          ? { id: `${pid}-lm`, kind: 'landmark', countryId: target.id, label: target.landmarkName }
          : { id: `${pid}-fl`, kind: 'flag', countryId: target.id, label: target.name },
      ],
      promptMeta: { operator: '→' },
      options: shuffle([target, ...distractors], rng).map((c) => ({
        id: `ct-${c.id}`,
        token: reverse
          ? { id: `${pid}-o-${c.id}`, kind: 'flag', countryId: c.id, label: c.name }
          : { id: `${pid}-o-${c.id}`, kind: 'landmark', countryId: c.id, label: c.landmarkName },
      })),
      correctOptionId: `ct-${target.id}`,
    };
  }

  if (tag === 'country-animals' || tag === 'country-foods' || tag === 'country-culture' || tag === 'country-grand-mix') {
    const mode =
      tag === 'country-grand-mix'
        ? (['landmark', 'animal', 'food', 'culture'] as const)[qIdx % 4]
        : tag === 'country-animals'
          ? 'animal'
          : tag === 'country-foods'
            ? 'food'
            : 'culture';
    const featuredIds =
      mode === 'animal'
        ? ['id', 'cn', 'au', 'us', 'eg', 'br', 'in', 'ca']
        : mode === 'food'
          ? ['id', 'jp', 'it', 'fr', 'mx', 'us', 'cn', 'nl', 'kr']
          : COUNTRIES_DATASET.map((c) => c.id);
    const pool = COUNTRIES_DATASET.filter((c) => featuredIds.includes(c.id));
    const target = pool[(qIdx + randInt(rng, 0, pool.length - 1)) % pool.length];
    const distractors = pickN(pool.filter((c) => c.id !== target.id), 3, rng);

    const promptToken: VisualToken =
      mode === 'landmark'
        ? { id: `${pid}-p`, kind: 'landmark', countryId: target.id, label: target.landmarkName }
        : mode === 'animal'
          ? { id: `${pid}-p`, kind: 'emoji-badge', glyph: target.animal.glyph, color: '#EFF6FF', label: target.animal.label }
          : mode === 'food'
            ? { id: `${pid}-p`, kind: 'emoji-badge', glyph: target.food.glyph, color: '#FFF7ED', label: target.food.label }
            : { id: `${pid}-p`, kind: 'emoji-badge', glyph: target.culture.glyph, color: '#FDF2F8', label: target.culture.label };

    return {
      kind: 'choice',
      id: pid,
      worldId: 'countries',
      promptBadge: mode === 'animal' ? '🐼 → 🚩' : mode === 'food' ? '🍣 → 🚩' : '🌍 → 🚩',
      layout: 'pair-arrow',
      promptTokens: [promptToken],
      promptMeta: { operator: '→' },
      options: shuffle([target, ...distractors], rng).map((c) => ({
        id: `cf-${c.id}`,
        token: { id: `${pid}-o-${c.id}`, kind: 'flag', countryId: c.id, label: c.name },
      })),
      correctOptionId: `cf-${target.id}`,
    };
  }

  if (tag === 'sort-continent') {
    const asia = pickN(COUNTRIES_DATASET.filter((c) => c.continent === 'asia'), 2, rng);
    const europe = pickN(COUNTRIES_DATASET.filter((c) => c.continent === 'europe'), 2, rng);
    return {
      kind: 'sort',
      id: pid,
      worldId: 'countries',
      promptBadge: '🌏 | 🌍',
      buckets: [
        { id: 'asia', color: '#EF4444', token: { id: `${pid}-ba`, kind: 'emoji-badge', glyph: '🌏', color: '#FFE4E6', label: { id: 'Asia', en: 'Asia' } } },
        { id: 'europe', color: '#3B82F6', token: { id: `${pid}-be`, kind: 'emoji-badge', glyph: '🏰', color: '#DBEAFE', label: { id: 'Eropa', en: 'Europe' } } },
      ],
      items: shuffle(
        [
          ...asia.map((c) => ({ id: `${pid}-${c.id}`, bucketId: 'asia', token: { id: `${pid}-t-${c.id}`, kind: 'flag' as const, countryId: c.id, label: c.name } })),
          ...europe.map((c) => ({ id: `${pid}-${c.id}`, bucketId: 'europe', token: { id: `${pid}-t-${c.id}`, kind: 'flag' as const, countryId: c.id, label: c.name } })),
        ],
        rng
      ),
    };
  }

  // flag-build-easy or flag-build-hard (Interactive Flag Painter!)
  const withRecipes = COUNTRIES_DATASET.filter((c) => c.flagRecipe);
  const easyPool = withRecipes.filter((c) => c.id === 'id' || c.id === 'jp' || c.id === 'fr' || c.id === 'it');
  const pool = tag === 'flag-build-easy' ? easyPool : withRecipes;
  const target = pool[(qIdx + randInt(rng, 0, pool.length - 1)) % pool.length];
  const recipe = target.flagRecipe!;
  const extraHexes = ['#EF2B2D', '#FFFFFF', '#0055A4', '#009246', '#FACC15', '#111827', '#FF9933'];
  const uniqueRecipeHexes = Array.from(new Set(recipe.colors));
  const distractorHex = extraHexes.find((h) => !uniqueRecipeHexes.includes(h)) ?? '#FACC15';
  const tileHexes = shuffle([...recipe.colors, distractorHex], rng);

  const puzzle: SlotBuilderPuzzle = {
    kind: 'slot-build',
    id: pid,
    worldId: 'countries',
    promptBadge: '🎨 🚩',
    variant: 'flag',
    flagOrientation: recipe.orientation,
    heroToken: {
      id: `${pid}-hero`,
      kind: 'flag',
      countryId: target.id,
      label: target.name,
    },
    slots: recipe.colors.map((hex, idx) => ({
      id: `${pid}-stripe-${idx}`,
      expectedTileId: hex,
      stripeStyle: recipe.orientation === 'japan-circle' ? (idx === 0 ? 'horizontal' : 'circle') : recipe.orientation,
    })),
    tiles: tileHexes.map((hex, idx) => ({
      id: `${pid}-c-${idx}`,
      matchKey: hex,
      token: { id: `${pid}-sw-${idx}`, kind: 'color-swatch', color: hex },
    })),
  };
  return puzzle;
}

// ============================================================
// PUBLIC ENTRYPOINTS: 90 Stages + Mix Adventure
// ============================================================
export function generateStagePuzzles(
  stageId: number,
  lang: LogicLabelLang = 'id',
  seed: number = stageId * 7919
): LogicPuzzle[] {
  const stage = getLogicStage(stageId);
  const rng = createRng(seed);
  const puzzles: LogicPuzzle[] = [];

  for (let qIdx = 0; qIdx < 5; qIdx++) {
    let p: LogicPuzzle;
    switch (stage.worldId) {
      case 'numbers':
        p = generateNumbersPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'letters':
        p = generateLettersPuzzle(stage.mechanicTag, qIdx, lang, rng);
        break;
      case 'colors':
        p = generateColorsPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'shapes':
        p = generateShapesPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'logic':
        p = generateLogicPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'art':
        p = generateArtPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'music':
        p = generateMusicPuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'nature':
        p = generateNaturePuzzle(stage.mechanicTag, qIdx, rng);
        break;
      case 'countries':
        p = generateCountriesPuzzle(stage.mechanicTag, qIdx, rng);
        break;
    }
    puzzles.push(p);
  }

  return puzzles;
}

/** Mix Adventure: draws 5 varied puzzles from 5 different worlds scaled to the player's unlocked progress! */
export function generateMixAdventurePuzzles(
  unlockedStageByWorld: Partial<Record<LogicWorldId, number>>,
  lang: LogicLabelLang = 'id',
  seed: number = Date.now()
): LogicPuzzle[] {
  const rng = createRng(seed);
  const pickedWorlds = pickN(LOGIC_WORLDS, 5, rng);
  return pickedWorlds.map((world, idx) => {
    const maxStage = Math.max(1, Math.min(10, unlockedStageByWorld[world.id] ?? 1));
    // Allow sampling up to maxStage + 1 (capped at 10) for delightful discovery
    const chosenStageNum = randInt(rng, 1, Math.min(10, Math.max(3, maxStage)));
    const stageId = world.index * 10 + chosenStageNum;
    const batch = generateStagePuzzles(stageId, lang, seed + idx * 997);
    return batch[idx % batch.length];
  });
}
