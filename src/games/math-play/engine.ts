import type { MathPlaySkillId, MathPlaySkillStats } from '../../core/types';
import { getMathStage, QUESTIONS_PER_STAGE } from './levels';
import { generateStageQuestions, generateSurpriseMixQuestions } from './questions';
import type { MascotMood, MathQuestion, MathStageDef, SessionPhase } from './types';

export interface MathSessionConfig {
  /** Stage ID 1..30, or null for Surprise Mix */
  stageId: number | null;
  maxNumber: 5 | 10;
  unlockedStageByWorld: Record<number, number>;
  pickAndTraceEnabled: boolean;
  allowWritingToggle: boolean;
  rng?: () => number;
}

export const MAX_MATH_HEARTS = 3;

export interface SubmitOutcome {
  kind:
    | 'correct'
    | 'enter-pick-trace'
    | 'retry-gentle'
    | 'retry-scaffold'
    | 'stage-failed'
    | 'ignored';
  targetNumber?: number;
}

export interface EggTapOutcome {
  taps: number;
  hatched: boolean;
  starsEarned: number;
}

/**
 * Pure TypeScript state machine for a 5-question Math Play stage.
 * Zero DOM dependencies so all retry, scaffolding, Pick & Trace, and star rules are unit-testable.
 */
export class MathPlaySession {
  readonly stageDef: MathStageDef | null;
  readonly isSurpriseMix: boolean;
  readonly questions: MathQuestion[];

  questionIndex = 0;
  phase: SessionPhase = 'answering';
  mascotMood: MascotMood = 'happy';

  /** Persistent hearts across all questions in a stage (never refilled on next question!) */
  readonly maxHearts = MAX_MATH_HEARTS;
  hearts = MAX_MATH_HEARTS;

  currentMisses = 0;
  totalMisses = 0;
  disabledChoices = new Set<number>();
  disabledSides = new Set<'left' | 'right'>();
  autoCountAlongTriggered = false;
  hintHighlightActive = false;

  /** Interactive counters for feed-mascot & make-equal questions */
  fedCount = 0;
  equalCurrentCount = 0;

  /** Number queued for Pick & Trace when ✏️ mode is enabled on Worlds 1–5 */
  pickTraceTargetNumber: number | null = null;

  /** Tracks whether Pick & Trace is currently active (user can toggle mid-stage) */
  pickAndTraceEnabled: boolean;
  allowWritingToggle: boolean;

  /** 3-tap surprise egg state */
  eggTaps = 0;
  starsEarned = 3;

  /** Per-skill stats accumulated during this session for Parent Gate Mini Report Card */
  readonly skillDeltas: Partial<Record<MathPlaySkillId, MathPlaySkillStats>> = {};

  constructor(config: MathSessionConfig) {
    this.isSurpriseMix = config.stageId === null;
    this.stageDef = config.stageId !== null ? getMathStage(config.stageId) : null;
    this.pickAndTraceEnabled = config.pickAndTraceEnabled;
    this.allowWritingToggle = config.allowWritingToggle;

    const rng = config.rng ?? Math.random;
    this.questions = this.stageDef
      ? generateStageQuestions(this.stageDef, config.maxNumber, rng)
      : generateSurpriseMixQuestions(config.unlockedStageByWorld, config.maxNumber, rng);

    this.initCurrentQuestion();
  }

  get currentQuestion(): MathQuestion {
    return this.questions[Math.min(this.questionIndex, this.questions.length - 1)];
  }

  get totalQuestions(): number {
    return this.questions.length || QUESTIONS_PER_STAGE;
  }

  get completedQuestions(): number {
    if (this.phase === 'egg-hatch' || this.phase === 'stage-complete') {
      return this.totalQuestions;
    }
    if (this.phase === 'celebrate-q') {
      return this.questionIndex + 1;
    }
    return this.questionIndex;
  }

  setPickAndTraceEnabled(enabled: boolean): void {
    this.pickAndTraceEnabled = Boolean(enabled);
  }

  private initCurrentQuestion(): void {
    this.currentMisses = 0;
    this.disabledChoices.clear();
    this.disabledSides.clear();
    this.autoCountAlongTriggered = false;
    this.hintHighlightActive = false;
    this.pickTraceTargetNumber = null;
    this.fedCount = 0;
    this.equalCurrentCount = 0;
    this.mascotMood = 'happy';
    this.phase = 'answering';

    const q = this.currentQuestion;
    if (q.skill === 'compare' && q.mode === 'make-equal') {
      this.equalCurrentCount = q.startCount;
    }
  }

  private recordSkillResult(skill: MathPlaySkillId, hadMiss: boolean): void {
    const prev = this.skillDeltas[skill] ?? { answered: 0, firstTryCorrect: 0 };
    this.skillDeltas[skill] = {
      answered: prev.answered + 1,
      firstTryCorrect: prev.firstTryCorrect + (hadMiss ? 0 : 1),
    };
  }

  private finishAnswerOrStartPickTrace(numericAnswer: number | null): SubmitOutcome {
    const q = this.currentQuestion;
    this.recordSkillResult(q.skill, this.currentMisses > 0);

    const shouldPickTrace =
      this.allowWritingToggle &&
      this.pickAndTraceEnabled &&
      q.skill !== 'tracing' &&
      numericAnswer !== null &&
      numericAnswer >= 0 &&
      numericAnswer <= 10;

    if (shouldPickTrace && numericAnswer !== null) {
      this.pickTraceTargetNumber = numericAnswer;
      this.phase = 'pick-trace';
      this.mascotMood = 'excited';
      return { kind: 'enter-pick-trace', targetNumber: numericAnswer };
    }

    this.phase = 'celebrate-q';
    this.mascotMood = 'cheering';
    return { kind: 'correct', targetNumber: numericAnswer ?? undefined };
  }

  private registerMiss(): SubmitOutcome {
    this.currentMisses += 1;
    this.totalMisses += 1;
    this.hearts = Math.max(0, this.hearts - 1);

    if (this.hearts <= 0) {
      this.phase = 'stage-failed';
      this.mascotMood = 'oops';
      return { kind: 'stage-failed' };
    }

    this.mascotMood = 'curious';

    if (this.currentMisses >= 2 || this.hearts === 1) {
      this.autoCountAlongTriggered = true;
      this.hintHighlightActive = true;
      return { kind: 'retry-scaffold' };
    }
    return { kind: 'retry-gentle' };
  }

  /** Submit a numeric choice for CountingChoice, Addition, Subtraction, or Sequence */
  submitChoice(value: number): SubmitOutcome {
    if (this.phase !== 'answering') return { kind: 'ignored' };
    const q = this.currentQuestion;
    if (
      !(
        (q.skill === 'counting' && q.variant !== 'feed-mascot') ||
        q.skill === 'addition' ||
        q.skill === 'subtraction' ||
        q.skill === 'sequence'
      )
    ) {
      return { kind: 'ignored' };
    }
    if (this.disabledChoices.has(value)) return { kind: 'ignored' };

    if (value === q.answer) {
      return this.finishAnswerOrStartPickTrace(q.answer);
    }

    this.disabledChoices.add(value);
    return this.registerMiss();
  }

  /** Tap a berry/treat into the mascot's mouth for CountingFeed questions */
  feedMascotOne(): { fedCount: number; completed: boolean; outcome: SubmitOutcome } {
    if (this.phase !== 'answering') {
      return { fedCount: this.fedCount, completed: false, outcome: { kind: 'ignored' } };
    }
    const q = this.currentQuestion;
    if (q.skill !== 'counting' || q.variant !== 'feed-mascot') {
      return { fedCount: this.fedCount, completed: false, outcome: { kind: 'ignored' } };
    }
    if (this.fedCount >= q.targetCount) {
      return { fedCount: this.fedCount, completed: true, outcome: { kind: 'ignored' } };
    }
    this.fedCount += 1;
    this.mascotMood = 'eating';
    if (this.fedCount >= q.targetCount) {
      const outcome = this.finishAnswerOrStartPickTrace(q.targetCount);
      return { fedCount: this.fedCount, completed: true, outcome };
    }
    return { fedCount: this.fedCount, completed: false, outcome: { kind: 'ignored' } };
  }

  /** Tap left or right tray for ComparePick (more/less) */
  submitCompareSide(side: 'left' | 'right'): SubmitOutcome {
    if (this.phase !== 'answering') return { kind: 'ignored' };
    const q = this.currentQuestion;
    if (q.skill !== 'compare' || q.mode === 'make-equal') return { kind: 'ignored' };
    if (this.disabledSides.has(side)) return { kind: 'ignored' };

    if (side === q.correctSide) {
      const winningCount = side === 'left' ? q.leftCount : q.rightCount;
      return this.finishAnswerOrStartPickTrace(winningCount);
    }

    this.disabledSides.add(side);
    return this.registerMiss();
  }

  /** Add one item to the lighter tray on CompareEqual (make-equal) */
  addEqualItem(): { currentCount: number; balanced: boolean; outcome: SubmitOutcome } {
    if (this.phase !== 'answering') {
      return { currentCount: this.equalCurrentCount, balanced: false, outcome: { kind: 'ignored' } };
    }
    const q = this.currentQuestion;
    if (q.skill !== 'compare' || q.mode !== 'make-equal') {
      return { currentCount: this.equalCurrentCount, balanced: false, outcome: { kind: 'ignored' } };
    }
    if (this.equalCurrentCount >= q.targetCount) {
      return { currentCount: this.equalCurrentCount, balanced: true, outcome: { kind: 'ignored' } };
    }
    this.equalCurrentCount += 1;
    this.mascotMood = 'excited';
    if (this.equalCurrentCount >= q.targetCount) {
      const outcome = this.finishAnswerOrStartPickTrace(q.targetCount);
      return { currentCount: this.equalCurrentCount, balanced: true, outcome };
    }
    return { currentCount: this.equalCurrentCount, balanced: false, outcome: { kind: 'ignored' } };
  }

  /** Called when a freehand tracing attempt in World 6 doesn't match yet */
  recordTracingMiss(): SubmitOutcome {
    if (this.phase !== 'answering') return { kind: 'ignored' };
    const q = this.currentQuestion;
    if (q.skill !== 'tracing') return { kind: 'ignored' };
    return this.registerMiss();
  }

  /** Called when the child finishes tracing/writing a World 6 question */
  completeTracingQuestion(): SubmitOutcome {
    if (this.phase !== 'answering') return { kind: 'ignored' };
    const q = this.currentQuestion;
    if (q.skill !== 'tracing') return { kind: 'ignored' };
    this.recordSkillResult('tracing', this.currentMisses > 0);
    this.phase = 'celebrate-q';
    this.mascotMood = 'cheering';
    return { kind: 'correct', targetNumber: q.targetNumber };
  }

  /** Called when the child finishes the Pick & Trace bonus card on Worlds 1–5 */
  completePickAndTrace(): SubmitOutcome {
    if (this.phase !== 'pick-trace') return { kind: 'ignored' };
    this.recordSkillResult('tracing', false);
    const num = this.pickTraceTargetNumber ?? undefined;
    this.pickTraceTargetNumber = null;
    this.phase = 'celebrate-q';
    this.mascotMood = 'cheering';
    return { kind: 'correct', targetNumber: num };
  }

  /** Moves from question celebration to next question, or to the 3-tap Surprise Egg! */
  advanceAfterCelebration(): 'next-question' | 'egg-hatch' {
    if (this.questionIndex + 1 < this.questions.length) {
      this.questionIndex += 1;
      this.initCurrentQuestion();
      return 'next-question';
    }
    this.starsEarned = computeMathStars(this.totalMisses);
    this.eggTaps = 0;
    this.phase = 'egg-hatch';
    this.mascotMood = 'excited';
    return 'egg-hatch';
  }

  /** 3 juicy taps hatch the Surprise Egg and transition to stage-complete */
  tapSurpriseEgg(): EggTapOutcome {
    if (this.phase !== 'egg-hatch') {
      return { taps: this.eggTaps, hatched: this.phase === 'stage-complete', starsEarned: this.starsEarned };
    }
    this.eggTaps = Math.min(3, this.eggTaps + 1);
    const hatched = this.eggTaps >= 3;
    if (hatched) {
      this.phase = 'stage-complete';
      this.mascotMood = 'cheering';
    }
    return { taps: this.eggTaps, hatched, starsEarned: this.starsEarned };
  }
}

export function computeMathStars(totalMisses: number): number {
  if (totalMisses <= 0) return 3;
  if (totalMisses === 1) return 2;
  return 1;
}
