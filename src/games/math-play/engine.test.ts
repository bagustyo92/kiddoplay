import { describe, expect, it } from 'vitest';
import { computeMathStars, MathPlaySession, MAX_MATH_HEARTS } from './engine';
import { ALL_MATH_STAGES, MATH_WORLDS, QUESTIONS_PER_STAGE } from './levels';
import { generateStageQuestions, generateSurpriseMixQuestions } from './questions';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('Math Play Levels & Question Generator', () => {
  it('defines 6 worlds × 5 stages = 30 stages', () => {
    expect(MATH_WORLDS.length).toBe(6);
    expect(ALL_MATH_STAGES.length).toBe(30);
    for (const w of MATH_WORLDS) {
      expect(w.stages.length).toBe(5);
    }
  });

  it('generates 5 valid questions for every stage under maxNumber = 10 and maxNumber = 5', () => {
    const rng = makeSeededRng(42);
    for (const maxCap of [10, 5] as const) {
      for (const stage of ALL_MATH_STAGES) {
        const qs = generateStageQuestions(stage, maxCap, rng);
        expect(qs.length).toBe(QUESTIONS_PER_STAGE);
        for (const q of qs) {
          if (q.skill === 'counting') {
            expect(q.answer).toBeGreaterThanOrEqual(1);
            expect(q.answer).toBeLessThanOrEqual(maxCap);
            if (q.variant !== 'feed-mascot') {
              expect(q.choices).toContain(q.answer);
              expect(q.choices.length).toBe(3);
            }
          } else if (q.skill === 'compare') {
            if (q.mode === 'make-equal') {
              expect(q.startCount).toBeLessThan(q.targetCount);
              expect(q.targetCount).toBeLessThanOrEqual(maxCap);
            } else {
              expect(q.leftCount).not.toBe(q.rightCount);
              expect(q.leftCount).toBeLessThanOrEqual(maxCap);
              expect(q.rightCount).toBeLessThanOrEqual(maxCap);
            }
          } else if (q.skill === 'addition') {
            expect(q.left + q.right).toBe(q.answer);
            expect(q.answer).toBeLessThanOrEqual(maxCap);
            expect(q.choices).toContain(q.answer);
          } else if (q.skill === 'subtraction') {
            expect(q.start - q.removed).toBe(q.answer);
            expect(q.start).toBeLessThanOrEqual(maxCap);
            expect(q.answer).toBeGreaterThanOrEqual(1);
            expect(q.choices).toContain(q.answer);
          } else if (q.skill === 'sequence') {
            expect(q.items[q.missingIndex]).toBeNull();
            expect(q.choices).toContain(q.answer);
          } else if (q.skill === 'tracing') {
            expect(q.targetNumber).toBeGreaterThanOrEqual(0);
            expect(q.targetNumber).toBeLessThanOrEqual(maxCap);
          }
        }
      }
    }
  });

  it('generates a 5-question Surprise Mix spanning distinct worlds', () => {
    const rng = makeSeededRng(77);
    const qs = generateSurpriseMixQuestions({ 1: 3, 2: 2, 3: 1, 4: 1, 5: 1, 6: 2 }, 10, rng);
    expect(qs.length).toBe(5);
    const uniqueSkills = new Set(qs.map((q) => q.skill));
    expect(uniqueSkills.size).toBe(5);
  });
});

describe('MathPlaySession State Machine (Persistent Hearts & Scaffolding)', () => {
  it('starts with 3 hearts, deducts 1 per wrong choice, and NEVER refills hearts on next phase', () => {
    const session = new MathPlaySession({
      stageId: 1, // World 1 Counting (garden-tap)
      maxNumber: 10,
      unlockedStageByWorld: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
      pickAndTraceEnabled: false,
      allowWritingToggle: true,
      rng: makeSeededRng(101),
    });

    expect(session.hearts).toBe(MAX_MATH_HEARTS);

    // Q1: 1 wrong choice -> hearts drops to 2, then answer right -> advance to Q2
    const q1 = session.currentQuestion;
    if (q1.skill !== 'counting' || q1.variant === 'feed-mascot') throw new Error('Expected choice');
    const q1Wrongs = q1.choices.filter((c) => c !== q1.answer);

    const r1 = session.submitChoice(q1Wrongs[0]);
    expect(r1.kind).toBe('retry-gentle');
    expect(session.hearts).toBe(2);
    expect(session.disabledChoices.has(q1Wrongs[0])).toBe(true);
    // Tapping dimmed wrong option again does NOT burn another heart
    expect(session.submitChoice(q1Wrongs[0]).kind).toBe('ignored');
    expect(session.hearts).toBe(2);

    expect(session.submitChoice(q1.answer).kind).toBe('correct');
    expect(session.advanceAfterCelebration()).toBe('next-question');

    // CRITICAL: Hearts stay at 2 on next question (never refilled!)
    expect(session.questionIndex).toBe(1);
    expect(session.hearts).toBe(2);

    // Q2: 1 wrong choice -> hearts drops to 1 & triggers visual count-along scaffold
    const q2 = session.currentQuestion;
    if (q2.skill !== 'counting' || q2.variant === 'feed-mascot') throw new Error('Expected choice');
    const q2Wrongs = q2.choices.filter((c) => c !== q2.answer);

    const r2 = session.submitChoice(q2Wrongs[0]);
    expect(r2.kind).toBe('retry-scaffold');
    expect(session.hearts).toBe(1);
    expect(session.autoCountAlongTriggered).toBe(true);
    expect(session.hintHighlightActive).toBe(true);

    // Another wrong choice drains final heart -> stage-failed (must replay from start!)
    const r3 = session.submitChoice(q2Wrongs[1]);
    expect(r3.kind).toBe('stage-failed');
    expect(session.hearts).toBe(0);
    expect(session.phase).toBe('stage-failed');
  });

  it('supports Pick & Trace (✏️) on Worlds 1–5 when enabled', () => {
    const session = new MathPlaySession({
      stageId: 11, // World 3 Addition
      maxNumber: 10,
      unlockedStageByWorld: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
      pickAndTraceEnabled: true,
      allowWritingToggle: true,
      rng: makeSeededRng(5),
    });

    const q = session.currentQuestion;
    if (q.skill !== 'addition') throw new Error('Expected addition');

    const res = session.submitChoice(q.answer);
    expect(res.kind).toBe('enter-pick-trace');
    expect(session.phase).toBe('pick-trace');
    expect(session.pickTraceTargetNumber).toBe(q.answer);

    const traced = session.completePickAndTrace();
    expect(traced.kind).toBe('correct');
    expect(session.phase).toBe('celebrate-q');
    expect(session.hearts).toBe(3);
    expect(session.skillDeltas.addition).toEqual({ answered: 1, firstTryCorrect: 1 });
    expect(session.skillDeltas.tracing).toEqual({ answered: 1, firstTryCorrect: 1 });
  });

  it('completes a full 5-question stage into 3-tap Surprise Egg hatch and awards 1–3 stars by hearts left', () => {
    const session = new MathPlaySession({
      stageId: 3, // Feed mascot stage
      maxNumber: 10,
      unlockedStageByWorld: { 1: 3, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
      pickAndTraceEnabled: false,
      allowWritingToggle: true,
      rng: makeSeededRng(12),
    });

    for (let i = 0; i < 5; i++) {
      const q = session.currentQuestion;
      if (q.skill === 'counting' && q.variant === 'feed-mascot') {
        for (let k = 0; k < q.targetCount; k++) {
          session.feedMascotOne();
        }
      }
      expect(session.phase).toBe('celebrate-q');
      const next = session.advanceAfterCelebration();
      if (i < 4) {
        expect(next).toBe('next-question');
      } else {
        expect(next).toBe('egg-hatch');
      }
    }

    expect(session.phase).toBe('egg-hatch');
    expect(session.tapSurpriseEgg()).toEqual({ taps: 1, hatched: false, starsEarned: 3 });
    expect(session.tapSurpriseEgg()).toEqual({ taps: 2, hatched: false, starsEarned: 3 });
    expect(session.tapSurpriseEgg()).toEqual({ taps: 3, hatched: true, starsEarned: 3 });
    expect(session.phase).toBe('stage-complete');
  });

  it('grades stars cleanly from misses (0 miss = 3★, 1 miss = 2★, 2 misses = 1★)', () => {
    expect(computeMathStars(0)).toBe(3);
    expect(computeMathStars(1)).toBe(2);
    expect(computeMathStars(2)).toBe(1);
  });
});
