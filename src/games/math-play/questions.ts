import { ALL_MATH_STAGES, MATH_WORLDS, QUESTIONS_PER_STAGE } from './levels';
import type {
  AdditionQuestion,
  CompareEqualQuestion,
  ComparePickQuestion,
  CountingChoiceQuestion,
  CountingFeedQuestion,
  MathQuestion,
  MathStageDef,
  SequenceQuestion,
  SubtractionQuestion,
  ToyVisualId,
  TracingQuestion,
} from './types';

function randInt(min: number, max: number, rng: () => number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  return arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates 3 toddler-friendly numeric choices including `answer`,
 * bounded cleanly inside [minVal, maxVal].
 */
export function buildNumberChoices(
  answer: number,
  minVal: number,
  maxVal: number,
  rng: () => number,
  count = 3
): number[] {
  const lo = Math.min(minVal, answer);
  const hi = Math.max(maxVal, answer);
  const candidates: number[] = [];
  for (let n = lo; n <= hi; n++) {
    if (n !== answer) candidates.push(n);
  }
  // Prefer nearby distractors (+1/-1/+2/-2) for educational value, then pad if needed
  const nearby = shuffle(
    candidates.filter((n) => Math.abs(n - answer) <= 2),
    rng
  );
  const far = shuffle(
    candidates.filter((n) => Math.abs(n - answer) > 2),
    rng
  );
  const distractors = [...nearby, ...far].slice(0, count - 1);
  return shuffle([answer, ...distractors], rng);
}

const ALL_TOYS: readonly ToyVisualId[] = [
  'apple',
  'strawberry',
  'cupcake',
  'duck',
  'fish',
  'balloon',
  'star',
  'frog',
  'donut',
  'carrot',
];

function generateSingleForStage(
  stage: MathStageDef,
  qIndex: number,
  maxCap: 5 | 10,
  rng: () => number,
  usedKeys: Set<string>
): MathQuestion {
  const cap = maxCap;
  const effMax = Math.max(2, Math.min(stage.maxNum, cap));
  const effMin = Math.max(0, Math.min(stage.minNum, effMax - 1));
  const id = `s${stage.stageId}-q${qIndex}-${Math.floor(rng() * 1e6)}`;

  const recipe = stage.recipe;

  if (recipe.kind === 'counting') {
    const minC = Math.max(1, effMin);
    const maxC = Math.max(minC + 1, effMax);
    let count = randInt(minC, maxC, rng);
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = randInt(minC, maxC, rng);
      if (!usedKeys.has(`cnt-${candidate}`)) {
        count = candidate;
        break;
      }
    }
    usedKeys.add(`cnt-${count}`);
    const toy = pick(recipe.toys, rng);
    const variant = pick(recipe.variants, rng);
    if (variant === 'feed-mascot') {
      const q: CountingFeedQuestion = {
        id,
        skill: 'counting',
        variant: 'feed-mascot',
        toy,
        targetCount: Math.min(count, Math.min(6, cap)), // feeding > 6 taps gets tedious for toddlers
        answer: Math.min(count, Math.min(6, cap)),
      };
      return q;
    }
    const q: CountingChoiceQuestion = {
      id,
      skill: 'counting',
      variant,
      toy,
      count,
      choices: buildNumberChoices(count, 1, Math.max(4, cap), rng, 3),
      answer: count,
    };
    return q;
  }

  if (recipe.kind === 'compare') {
    const mode = pick(recipe.modes, rng);
    const toy = pick(recipe.toys, rng);
    if (mode === 'make-equal') {
      const hi = Math.max(2, Math.min(effMax, Math.min(7, cap)));
      const target = randInt(Math.max(2, Math.min(effMin + 1, hi)), hi, rng);
      const maxDiff = Math.min(3, target - 1);
      const diff = randInt(1, Math.max(1, maxDiff), rng);
      const start = Math.max(1, target - diff);
      const q: CompareEqualQuestion = {
        id,
        skill: 'compare',
        mode: 'make-equal',
        toy,
        targetCount: target,
        startCount: start,
        answer: target,
      };
      return q;
    }
    const minVal = Math.max(1, effMin);
    const maxVal = Math.max(minVal + 1, effMax);
    const gap = Math.min(recipe.minGap, maxVal - minVal);
    let left = minVal;
    let right = maxVal;
    for (let attempt = 0; attempt < 12; attempt++) {
      const a = randInt(minVal, maxVal, rng);
      const b = randInt(minVal, maxVal, rng);
      if (Math.abs(a - b) >= Math.max(1, gap) && !usedKeys.has(`cmp-${mode}-${a}-${b}`)) {
        left = a;
        right = b;
        break;
      }
    }
    if (left === right) {
      right = left < maxVal ? left + 1 : Math.max(1, left - 1);
    }
    usedKeys.add(`cmp-${mode}-${left}-${right}`);
    const correctSide: 'left' | 'right' =
      mode === 'more' ? (left > right ? 'left' : 'right') : left < right ? 'left' : 'right';
    const q: ComparePickQuestion = {
      id,
      skill: 'compare',
      mode,
      toy,
      leftCount: left,
      rightCount: right,
      correctSide,
    };
    return q;
  }

  if (recipe.kind === 'addition') {
    const maxSum = Math.max(2, Math.min(recipe.maxSum, cap));
    const minSum = Math.min(maxSum, Math.max(2, effMin + 1));
    let left = 1;
    let right = 1;
    for (let attempt = 0; attempt < 16; attempt++) {
      const sum = randInt(minSum, maxSum, rng);
      const a = randInt(1, sum - 1, rng);
      const b = sum - a;
      if (!usedKeys.has(`add-${a}-${b}`)) {
        left = a;
        right = b;
        break;
      }
    }
    usedKeys.add(`add-${left}-${right}`);
    const answer = left + right;
    const scene = pick(recipe.scenes, rng);
    const sceneToys: Record<AdditionQuestion['scene'], [ToyVisualId, ToyVisualId]> = {
      fruits: ['apple', 'strawberry'],
      train: ['star', 'cupcake'],
      ducks: ['duck', 'frog'],
      bakery: ['cupcake', 'donut'],
    };
    const [toyA, toyB] = sceneToys[scene];
    const q: AdditionQuestion = {
      id,
      skill: 'addition',
      scene,
      toyA,
      toyB,
      left,
      right,
      choices: buildNumberChoices(answer, 2, Math.max(5, cap), rng, 3),
      answer,
    };
    return q;
  }

  if (recipe.kind === 'subtraction') {
    const maxStart = Math.max(2, Math.min(recipe.maxStart, cap));
    let start = 2;
    let removed = 1;
    for (let attempt = 0; attempt < 16; attempt++) {
      const s = randInt(2, maxStart, rng);
      const maxRem = Math.min(recipe.maxRemoved, s - 1);
      const r = randInt(1, Math.max(1, maxRem), rng);
      if (!usedKeys.has(`sub-${s}-${r}`)) {
        start = s;
        removed = r;
        break;
      }
    }
    usedKeys.add(`sub-${start}-${removed}`);
    const answer = start - removed;
    const scene = pick(recipe.scenes, rng);
    const sceneToyMap: Record<SubtractionQuestion['scene'], ToyVisualId> = {
      chomp: 'apple',
      fishing: 'fish',
      balloons: 'balloon',
      frogs: 'frog',
    };
    const q: SubtractionQuestion = {
      id,
      skill: 'subtraction',
      scene,
      toy: sceneToyMap[scene],
      start,
      removed,
      choices: buildNumberChoices(answer, 1, Math.max(4, cap - 1), rng, 3),
      answer,
    };
    return q;
  }

  if (recipe.kind === 'sequence') {
    const seqLen = 4;
    const maxEnd = Math.max(seqLen, Math.min(stage.maxNum, cap));
    const minStart = Math.max(1, Math.min(stage.minNum, maxEnd - seqLen + 1));
    const maxStart = Math.max(minStart, maxEnd - seqLen + 1);
    let start = randInt(minStart, maxStart, rng);
    let missingIndex =
      recipe.gapPosition === 'end'
        ? seqLen - 1
        : recipe.gapPosition === 'middle'
          ? randInt(1, seqLen - 2, rng)
          : randInt(0, seqLen - 1, rng);
    for (let attempt = 0; attempt < 12; attempt++) {
      const s = randInt(minStart, maxStart, rng);
      const mi =
        recipe.gapPosition === 'end'
          ? seqLen - 1
          : recipe.gapPosition === 'middle'
            ? randInt(1, seqLen - 2, rng)
            : randInt(0, seqLen - 1, rng);
      if (!usedKeys.has(`seq-${s}-${mi}`)) {
        start = s;
        missingIndex = mi;
        break;
      }
    }
    usedKeys.add(`seq-${start}-${missingIndex}`);
    const full = Array.from({ length: seqLen }, (_, i) => start + i);
    const answer = full[missingIndex];
    const items: Array<number | null> = full.map((val, idx) => (idx === missingIndex ? null : val));
    const q: SequenceQuestion = {
      id,
      skill: 'sequence',
      scene: pick(recipe.scenes, rng),
      items,
      missingIndex,
      choices: buildNumberChoices(answer, 1, Math.max(5, cap), rng, 3),
      answer,
    };
    return q;
  }

  // Tracing (World 6)
  const allowedDigits = recipe.digits.filter((d) => d <= cap);
  const pool = allowedDigits.length > 0 ? allowedDigits : [1, 2, 3, 4, 5];
  // Cycle cleanly through stage digits so a 5-question stage covers distinct numbers!
  const unpicked = pool.filter((d) => !usedKeys.has(`tr-${d}`));
  const targetNumber =
    unpicked.length > 0 ? unpicked[qIndex % unpicked.length] : pick(pool, rng);
  usedKeys.add(`tr-${targetNumber}`);

  const canCountWrite = targetNumber >= 1 && targetNumber <= cap;
  const promptType: TracingQuestion['promptType'] =
    canCountWrite && rng() < recipe.countAndWriteChance ? 'count-and-write' : 'digit';

  const q: TracingQuestion = {
    id,
    skill: 'tracing',
    guidance: recipe.guidance,
    targetNumber,
    showVisualDots: targetNumber >= 1,
    promptType,
    toy: pick(ALL_TOYS, rng),
  };
  return q;
}

export function generateStageQuestions(
  stage: MathStageDef,
  maxCap: 5 | 10 = 10,
  rng: () => number = Math.random
): MathQuestion[] {
  const usedKeys = new Set<string>();
  const questions: MathQuestion[] = [];
  for (let i = 0; i < QUESTIONS_PER_STAGE; i++) {
    questions.push(generateSingleForStage(stage, i, maxCap, rng, usedKeys));
  }
  return questions;
}

/**
 * Generates a playful 5-question Surprise Mix spanning different worlds
 * respecting the child's unlocked stages & Parent Gate maxNumber cap.
 */
export function generateSurpriseMixQuestions(
  unlockedStageByWorld: Record<number, number>,
  maxCap: 5 | 10 = 10,
  rng: () => number = Math.random
): MathQuestion[] {
  const usedKeys = new Set<string>();
  const worldOrder = shuffle(MATH_WORLDS, rng).slice(0, QUESTIONS_PER_STAGE);
  return worldOrder.map((world, idx) => {
    const maxStageInWorld = Math.max(1, Math.min(5, unlockedStageByWorld[world.id] ?? 1));
    const chosenStageInWorld = randInt(1, maxStageInWorld, rng);
    const stageDef =
      world.stages.find((s) => s.stageInWorld === chosenStageInWorld) ??
      ALL_MATH_STAGES[0];
    return generateSingleForStage(stageDef, idx, maxCap, rng, usedKeys);
  });
}
