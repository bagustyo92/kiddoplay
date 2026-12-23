import type { ProfileId } from '../../core/types';
import { renderToySvg as renderFriendSvg } from '../../ui/icons';
import { disc } from './draw';
import type { MathPlaySession } from './engine';
import { blockTile, compareCue, fishTile, HAND, moodMark, RAYS, SCRIBBLE, SIGNS } from './icons';
import { engine, wagon } from './props';
import { renderLeftoverSvg, renderToySvg } from './toys';
import type { MascotMood, MathQuestion, ToyVisualId } from './types';

/** The player's own shelf toy, watching from beside the board. */
export function renderBuddy(profileId: ProfileId, mood: MascotMood): string {
  const mark = moodMark(mood);
  return `
    <div class="mp-buddy is-${mood}" aria-hidden="true">
      <div class="mp-buddy-toy">${renderFriendSvg(profileId)}</div>
      ${mark ? `<span class="mp-buddy-mark">${mark}</span>` : ''}
    </div>`;
}

/** Beads on a wire in the colours of the Montessori bead stair, one colour per number. */
function beadBar(count: number): string {
  const beads = Array.from({ length: count }, () => '<i></i>').join('');
  return `<span class="mp-beadbar" data-n="${count}" aria-hidden="true">${beads}</span>`;
}

const tile = (content: string | number, extra = '') =>
  `<span class="mp-tile mp-tile-still ${extra}"><b class="mp-num">${content}</b></span>`;

function countables(toy: ToyVisualId, count: number, from = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const idx = from + i;
    return `
      <button type="button" class="mp-toy" data-countable-idx="${idx}" aria-label="Count item ${idx + 1}" style="--i: ${idx}">
        <span class="mp-toy-art">${renderToySvg(toy)}</span>
        <span class="mp-toy-badge" aria-hidden="true"></span>
      </button>`;
  }).join('');
}

/** Columns and rows for a group: rows of up to five on a wide board, pairs like a ten frame on a tall one. */
function groupSize(count: number): string {
  const wide = count <= 5 ? count : count === 6 ? 3 : count <= 8 ? 4 : 5;
  const narrow = count === 1 ? 1 : count === 9 ? 3 : 2;
  const rows = (cols: number) => Math.ceil(count / cols);
  return `--cols: ${wide}; --rows: ${rows(wide)}; --cols-narrow: ${narrow}; --rows-narrow: ${rows(narrow)}`;
}

/** Two groups share the board: side by side when it is wide, one above the other when it is narrow. */
function podSize(count: number): string {
  const beside = count <= 1 ? 1 : count <= 4 ? 2 : 3;
  const stacked = Math.min(count, 5);
  return `--cols: ${beside}; --rows: ${Math.ceil(count / beside)}; --cols-narrow: ${stacked}; --rows-narrow: ${Math.ceil(count / stacked)}`;
}

/** The writing prompt stands beside the slate, or lies flat above it. */
function modelSize(count: number): string {
  const tall = count <= 3 ? 1 : count === 9 ? 3 : 2;
  const flat = count <= 3 ? count : count === 4 ? 2 : count <= 6 || count === 9 ? 3 : 4;
  return `--cols: ${tall}; --rows: ${Math.ceil(count / tall)}; --cols-narrow: ${flat}; --rows-narrow: ${Math.ceil(count / flat)}`;
}

/** Same idea for a scale pan, which is narrower than the board. */
function panSize(count: number): string {
  const wide = count <= 2 ? count : count <= 6 ? 3 : 4;
  const narrow = Math.min(count, 2);
  return `--cols: ${wide}; --rows: ${Math.ceil(count / wide)}; --cols-narrow: ${narrow}; --rows-narrow: ${Math.ceil(count / narrow)}`;
}

function sum(left: number, op: 'plus' | 'minus', right: number, answer: number, solved: boolean): string {
  const spoken = `${left} ${op} ${right} equals ${solved ? answer : 'what'}`;
  return `
    <div class="mp-sum" role="img" aria-label="${spoken}">
      ${tile(left)}
      <span class="mp-sign">${SIGNS[op]}</span>
      ${tile(right)}
      <span class="mp-sign">${SIGNS.equals}</span>
      ${solved ? tile(answer, 'is-solved') : '<span class="mp-slot"><b class="mp-num">?</b></span>'}
    </div>`;
}

export function renderQuestionScene(q: MathQuestion, session: MathPlaySession, profileId: ProfileId): string {
  const celebrating = session.phase === 'celebrate-q';
  const cheer = celebrating ? 'is-celebrating' : '';

  if (q.skill === 'counting' && q.variant === 'feed-mascot') {
    const plate = Array.from({ length: q.targetCount }, (_, i) =>
      i < session.fedCount
        ? `<span class="mp-bite is-eaten ${i === session.fedCount - 1 ? 'is-new' : ''}">${i + 1}</span>`
        : '<span class="mp-bite"></span>'
    ).join('');
    return `
      <div class="mp-scene mp-feed ${cheer}">
        <div class="mp-wish" role="img" aria-label="Feed ${q.targetCount}">
          ${tile(q.targetCount)}
          <span class="mp-wish-toy">${renderToySvg(q.toy)}</span>
        </div>
        <div class="mp-eater">${renderBuddy(profileId, session.mascotMood)}</div>
        <div class="mp-plate" role="img" aria-label="${session.fedCount} of ${q.targetCount} eaten">${plate}</div>
      </div>`;
  }

  if (q.skill === 'counting') {
    return `
      <div class="mp-scene ${cheer}">
        <div class="mp-group" style="${groupSize(q.count)}">${countables(q.toy, q.count)}</div>
      </div>`;
  }

  if (q.skill === 'compare' && q.mode === 'make-equal') {
    const lean = (current: number) => Math.max(-10, Math.min(0, -(q.targetCount - current) * 3.4));
    const current = session.equalCurrentCount;
    const before = current > q.startCount ? lean(current - 1) : current === q.startCount ? 0 : lean(current);
    return `
      <div class="mp-scene mp-weigh ${cheer}">
        <div class="mp-cue" role="img" aria-label="Make both the same">${compareCue('equal')}</div>
        ${scale(
          lean(current),
          before,
          q.targetCount,
          pan('left', '', countables(q.toy, q.targetCount), q.targetCount),
          pan('right', '', countables(q.toy, current, q.targetCount), current)
        )}
      </div>`;
  }

  if (q.skill === 'compare') {
    const biggest = Math.max(q.leftCount, q.rightCount);
    const side = (name: 'left' | 'right', count: number) => {
      const out = session.disabledSides.has(name);
      const hint = session.hintHighlightActive && q.correctSide === name;
      const won = celebrating && q.correctSide === name;
      const toys = Array.from({ length: count }, (_, i) => `<span class="mp-toy mp-tray-toy" style="--i: ${i}"><span class="mp-toy-art">${renderToySvg(q.toy)}</span></span>`).join('');
      return pan(
        name,
        `${out ? 'is-out' : ''} ${hint ? 'is-hint' : ''} ${won ? 'is-right' : ''}`,
        toys,
        session.autoCountAlongTriggered || celebrating ? count : null,
        `type="button" data-compare-side="${name}" ${out ? 'disabled' : ''} aria-label="Choose ${name} group (${count})"`
      );
    };
    const tilt = q.leftCount > q.rightCount ? -10 : 10;
    return `
      <div class="mp-scene mp-weigh ${cheer}">
        <div class="mp-cue" role="img" aria-label="${q.mode === 'more' ? 'Pick more' : 'Pick fewer'}">${compareCue(q.mode)}</div>
        ${scale(tilt, session.currentMisses > 0 || celebrating ? tilt : 0, biggest, side('left', q.leftCount), side('right', q.rightCount))}
      </div>`;
  }

  if (q.skill === 'addition') {
    const biggest = Math.max(q.left, q.right);
    const pod = (place: 'left' | 'right', toy: ToyVisualId, count: number, from: number) => `
      <div class="mp-pod mp-pod-${q.scene} is-${place}">
        ${q.scene === 'train' ? WAGON_WHEELS : ''}
        <div class="mp-group" style="${podSize(count)}">${countables(toy, count, from)}</div>
      </div>`;
    return `
      <div class="mp-scene mp-add ${cheer}">
        <div class="mp-pods is-${q.scene}" style="${podSize(biggest)}">
          ${pod('left', q.toyA, q.left, 0)}
          <span class="mp-sign mp-sign-big" aria-hidden="true">${SIGNS.plus}</span>
          ${pod('right', q.toyB, q.right, q.left)}
        </div>
        ${sum(q.left, 'plus', q.right, q.answer, celebrating)}
      </div>`;
  }

  if (q.skill === 'subtraction') {
    const gone = Array.from({ length: q.removed }, () => `<span class="mp-toy is-gone" aria-hidden="true"><span class="mp-toy-art">${renderLeftoverSvg(q.scene)}</span></span>`).join('');
    return `
      <div class="mp-scene mp-take ${cheer}">
        <div class="mp-pool mp-pool-${q.scene}">
          <div class="mp-group" style="${groupSize(q.start)}">${countables(q.toy, q.start - q.removed)}${gone}</div>
        </div>
        ${sum(q.start, 'minus', q.removed, q.answer, celebrating)}
      </div>`;
  }

  if (q.skill === 'sequence') {
    const train = q.scene === 'train';
    const cars = q.items
      .map((value, idx) => {
        const gap = value === null;
        const face = !gap ? tile(value) : celebrating ? tile(q.answer, 'is-solved') : '<span class="mp-slot"><b class="mp-num">?</b></span>';
        return `
          <div class="mp-car ${gap && !celebrating ? 'is-gap' : ''}" data-seq-idx="${idx}">
            ${face}
            ${train ? `<svg class="mp-car-base" viewBox="-42 -26 82 30" aria-hidden="true">${wagon(idx)}</svg>` : STONES[idx % STONES.length]}
          </div>`;
      })
      .join('');
    return `
      ${LINE_GROUND[q.scene]}
      <div class="mp-scene mp-line mp-line-${q.scene} ${cheer}">
        <div class="mp-cars">
          ${train ? `<svg class="mp-engine" viewBox="-64 -76 108 82" aria-hidden="true">${engine()}</svg>` : ''}
          ${cars}
        </div>
      </div>`;
  }

  const digit = celebrating || q.promptType === 'digit' ? tile(q.targetNumber, celebrating ? 'is-solved' : '') : '<span class="mp-slot"><b class="mp-num">?</b></span>';
  const group =
    q.targetNumber >= 1
      ? `<div class="mp-group" style="${modelSize(q.targetNumber)}">${countables(q.toy, q.targetNumber)}</div>`
      : '<div class="mp-empty-dish" role="img" aria-label="Zero"></div>';
  return `
    <div class="mp-scene mp-model ${cheer}">
      ${q.promptType === 'digit' ? digit + group : `${group}<span class="mp-sign" aria-hidden="true">${SIGNS.equals}</span>${digit}`}
    </div>`;
}

/** Balance scale. The arm turns by --tilt; each pan turns back, so the toys stay upright. */
function scale(tilt: number, from: number, biggest: number, left: string, right: string): string {
  return `
    <div class="mp-scale" style="--tilt: ${tilt}deg; --from: ${from}deg; ${panSize(biggest)}">
      <span class="mp-scale-post" aria-hidden="true"></span>
      <div class="mp-scale-arm ${tilt === from ? '' : 'is-moving'}">
        <span class="mp-scale-beam" aria-hidden="true"></span>
        ${left}${right}
      </div>
      <span class="mp-scale-cap" aria-hidden="true"></span>
    </div>`;
}

const CORDS =
  '<svg class="mp-pan-cords" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0L5 40M50 0L95 40" fill="none" stroke="var(--mp-cord)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>';

function pan(side: 'left' | 'right', state: string, toys: string, count: number | null, attrs = ''): string {
  const tag = attrs ? 'button' : 'div';
  return `
    <${tag} class="mp-pan mp-pan-${side} ${state}" ${attrs}>
      ${CORDS}
      <span class="mp-pan-load">${toys}</span>
      <span class="mp-pan-dish">${count === null ? '' : `<b class="mp-pan-num">${count}</b>`}</span>
      ${state.includes('is-hint') ? `<span class="mp-hand" aria-hidden="true">${HAND}</span>` : ''}
    </${tag}>`;
}


const WAGON_WHEELS = `<svg class="mp-pod-wheels" viewBox="0 0 200 30" aria-hidden="true">${[34, 166]
  .map((x) => disc(x, 14, 14, '#C9303A', '#5A1216', 3) + disc(x, 14, 4.6, '#FFCB2E', '#5A1216', 2.4))
  .join('')}</svg>`;

const REEDS = (x: number) =>
  `<g transform="translate(${x} 0)" fill="none" stroke-linecap="round"><path d="M12 176C12 130 6 112 0 88M36 172C38 132 46 118 54 102" stroke="#2F6B34" stroke-width="6"/><path d="M0 66V92M54 82V106" stroke="#5B3A1E" stroke-width="16"/><path d="M0 66V92M54 82V106" stroke="#A8713F" stroke-width="10"/></g>`;

/** Felt cut-outs behind the number line, so the cars and stones have ground to stand on. */
const LINE_GROUND = {
  train: `<svg class="mp-line-ground" viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M-10 262C90 196 190 200 290 250C390 196 520 178 640 232C710 204 770 206 820 226V430H-10Z" fill="var(--mp-hill)" stroke="#2F5C3A" stroke-width="3"/>
    <path d="M-10 316C140 280 270 306 410 300C560 294 690 276 820 306V430H-10Z" fill="var(--mp-hill-lo)" stroke="#2F5C3A" stroke-width="3"/>
    <g transform="translate(76 0)"><path d="M58 250v-46M58 226l-14-12M58 220l14-12" stroke="#5B3A1E" stroke-width="7" stroke-linecap="round"/><path d="M58 150C84 150 96 172 88 190C98 208 78 224 58 218C38 224 18 208 28 190C20 172 32 150 58 150Z" fill="#3F8A4A" stroke="#1F4D2A" stroke-width="3"/></g>
    <g transform="translate(-66 0)"><path d="M736 236v-40" stroke="#5B3A1E" stroke-width="7" stroke-linecap="round"/><path d="M736 118L770 176H756L778 212H694L716 176H702Z" fill="#3F8A4A" stroke="#1F4D2A" stroke-width="3" stroke-linejoin="round"/></g>
  </svg>
  <svg class="mp-line-sky" viewBox="0 0 300 70" aria-hidden="true">
    <circle cx="262" cy="34" r="27" fill="#FFCB2E" stroke="#7F5200" stroke-width="2.6"/>
    <path d="M18 44C18 30 36 26 44 35C50 18 78 19 81 38C97 35 104 53 90 58H26C14 58 9 47 18 44Z" fill="var(--mp-rim)" stroke="#5A4A7C" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`,
  stones: `<svg class="mp-line-ground" viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M-10 120C120 90 260 132 400 112C540 92 680 128 820 104V430H-10Z" fill="var(--mp-hill-lo)" stroke="#2F5C3A" stroke-width="3"/>
    <path d="M-10 172C130 146 270 184 410 166C550 150 690 180 820 158V430H-10Z" fill="var(--mp-patch-water)" stroke="#123F58" stroke-width="3"/>
    <path d="M60 214q26-12 52 0t52 0M610 206q26-12 52 0t52 0M330 392q26-12 52 0t52 0M40 366q22-10 44 0t44 0M660 372q22-10 44 0t44 0" fill="none" stroke="#DDF3F7" stroke-width="5" stroke-linecap="round"/>
    ${REEDS(120)}${REEDS(632)}
    <path d="M196 384C196 370 218 362 242 364L236 378L262 370C270 376 268 386 258 392C240 402 196 400 196 384ZM548 392C548 380 566 372 586 374L582 386L602 380C608 386 606 394 598 398C582 406 548 404 548 392Z" fill="#7DC46A" stroke="#1F4D2A" stroke-width="3" stroke-linejoin="round"/>
  </svg>`,
};

const STONE_SHAPES = [
  'M6 26C4 10 26 4 48 5C74 6 92 12 92 26C92 38 72 42 46 42C22 42 8 38 6 26Z',
  'M5 24C8 8 32 6 54 4C78 3 95 14 92 28C89 40 66 43 42 42C20 41 3 36 5 24Z',
  'M8 28C2 14 22 6 44 5C68 3 90 8 93 22C95 36 78 42 52 42C30 43 12 40 8 28Z',
  'M5 25C6 12 24 3 50 5C72 6 94 10 93 25C92 38 74 43 50 42C24 42 4 38 5 25Z',
];
const STONES = STONE_SHAPES.map(
  (d) =>
    `<svg class="mp-car-base" viewBox="0 0 98 50" aria-hidden="true"><path d="${d}" transform="translate(0 6)" fill="#5D6E74"/><path d="${d}" fill="#C6D0D2" stroke="#3F4F55" stroke-width="2.6"/><path d="M16 34C34 40 66 40 84 32" fill="none" stroke="#93A3A8" stroke-width="3" stroke-linecap="round"/><path d="M14 20C20 13 30 10.6 40 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-opacity=".8"/></svg>`
);

const BALLOON_PAINTS = [
  ['#EE5A6F', '#7F1530'],
  ['#4FB0E0', '#174E6E'],
  ['#FFC83D', '#7F5200'],
] as const;
const FISH_PAINTS = [
  ['#F9793A', '#7A2E08'],
  ['#4FB0E0', '#174E6E'],
  ['#EE7FB0', '#7A2350'],
] as const;
const BLOCK_PAINTS = [
  ['#5AAE61', '#1F4D2A'],
  ['#F2A33A', '#7A4210'],
  ['#8E7BE0', '#392B78'],
] as const;

function balloonLift(paint: string, edge: string): string {
  return `<svg class="mp-choice-lift" viewBox="0 0 100 92" aria-hidden="true"><path d="M50 74L24 91M50 74L76 91" stroke="${edge}" stroke-width="2.6" stroke-linecap="round"/><path d="M50 3C70 3 82 17 82 34C82 51 67 64 55 68L58 75H42L45 68C33 64 18 51 18 34C18 17 30 3 50 3Z" fill="${paint}"/><path d="M68 8C77 14 82 24 82 34C82 51 67 64 55 68L58 75H48C72 58 80 30 68 8Z" fill="#1D1420" fill-opacity=".16"/><path d="M50 3C70 3 82 17 82 34C82 51 67 64 55 68L58 75H42L45 68C33 64 18 51 18 34C18 17 30 3 50 3Z" fill="none" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/><path d="M29 34C29 24 34 17 42 15" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/></svg>`;
}

function choiceLook(q: MathQuestion): 'tile' | 'balloon' | 'fish' | 'block' {
  if (q.skill === 'counting' && q.variant === 'balloon-pop') return 'balloon';
  if (q.skill === 'subtraction') return 'fish';
  return q.skill === 'sequence' ? 'block' : 'tile';
}

/** What lies on the table: answer tiles, treats to feed, or the next toy for the light pan. */
export function renderDeck(q: MathQuestion, session: MathPlaySession): string {
  const celebrating = session.phase === 'celebrate-q';

  if (q.skill === 'counting' && q.variant === 'feed-mascot') {
    if (celebrating) return `<div class="mp-deck">${reward(tile(q.targetCount, 'is-solved'))}</div>`;
    const remaining = Math.max(0, q.targetCount - session.fedCount);
    const treats = Math.max(remaining, Math.min(6, q.targetCount + 1));
    return `<div class="mp-deck mp-treats ${treats > 5 ? 'is-many' : ''}">${Array.from(
      { length: treats },
      (_, i) => `<button type="button" class="mp-treat" data-feed-treat="${i}" aria-label="Feed treat">${renderToySvg(q.toy)}</button>`
    ).join('')}</div>`;
  }

  if (q.skill === 'compare' && q.mode === 'make-equal') {
    if (session.equalCurrentCount >= q.targetCount) {
      return `<div class="mp-deck">${reward(`${tile(q.targetCount)}<span class="mp-sign">${SIGNS.equals}</span>${tile(q.targetCount)}`)}</div>`;
    }
    return `<div class="mp-deck"><button type="button" class="mp-add-one" data-add-equal="1" aria-label="Add one"><span class="mp-sign">${SIGNS.plus}</span><b class="mp-num">1</b><span class="mp-add-toy">${renderToySvg(q.toy)}</span></button></div>`;
  }

  if (q.skill === 'tracing' || q.skill === 'compare') return '';

  const look = choiceLook(q);
  const showBeads = (q.skill === 'counting' && q.count <= 5) || session.hintHighlightActive;
  const buttons = q.choices
    .map((value, idx) => {
      const out = session.disabledChoices.has(value);
      const hint = session.hintHighlightActive && value === q.answer;
      const right = celebrating && value === q.answer;
      const state = `${out ? 'is-out' : ''} ${hint ? 'is-hint' : ''} ${right ? 'is-right' : ''}`;
      const [paint, edge] = (look === 'fish' ? FISH_PAINTS : look === 'block' ? BLOCK_PAINTS : BALLOON_PAINTS)[idx % 3];
      const art = look === 'fish' ? fishTile(paint, edge) : look === 'block' ? blockTile(paint, edge) : '';
      const face = look === 'tile' || look === 'balloon' ? 'mp-tile' : '';
      return `
        <button type="button" class="mp-choice mp-choice-${look} ${state}" data-choice="${value}" ${out ? 'disabled' : ''}
          aria-label="Answer ${value}" style="--i: ${idx}">
          ${right ? RAYS : ''}
          <span class="mp-choice-body">
            ${look === 'balloon' ? balloonLift(paint, edge) : ''}
            <span class="mp-choice-face ${face}">
              ${art}
              <b class="mp-num">${value}</b>
              ${showBeads && value <= 5 && value > 0 ? beadBar(value) : ''}
              ${out ? SCRIBBLE : ''}
            </span>
          </span>
          ${hint ? `<span class="mp-hand" aria-hidden="true">${HAND}</span>` : ''}
        </button>`;
    })
    .join('');
  return `<div class="mp-deck mp-deck-${look} ${celebrating ? 'is-answered' : ''}">${buttons}</div>`;
}

const reward = (content: string) => `<div class="mp-reward" aria-hidden="true">${RAYS}${content}</div>`;
