import { describe, expect, it } from 'vitest';
import {
  advanceGuidedTrace,
  createGuidedTraceState,
  DIGIT_PATHS,
  recognizeFreehandDigit,
  resamplePolyline,
  splitNumberToDigits,
} from './tracing';

describe('Math Play Tracing & Freehand Recognizer', () => {
  it('splits single digits and 10 cleanly', () => {
    expect(splitNumberToDigits(0)).toEqual([0]);
    expect(splitNumberToDigits(7)).toEqual([7]);
    expect(splitNumberToDigits(10)).toEqual([1, 0]);
  });

  it('completes guided tracing smoothly for every digit 0–9 including multi-stroke 4 and 5', () => {
    for (let d = 0; d <= 9; d++) {
      const state = createGuidedTraceState(d);
      const path = DIGIT_PATHS[d];
      expect(path.strokes.length).toBeGreaterThanOrEqual(1);

      let completed = false;
      for (const stroke of path.strokes) {
        const dense = resamplePolyline(stroke, 28);
        for (const pt of dense) {
          // Simulate slightly wobbly toddler finger offset (±0.04 normalized)
          const res = advanceGuidedTrace(state, { x: pt.x + 0.03, y: pt.y - 0.025 });
          if (res.digitCompleted) {
            completed = true;
          }
        }
      }
      expect(completed).toBe(true);
      expect(state.completed).toBe(true);
    }
  });

  it('keeps guided tracing progress when toddler lifts finger or drifts far away', () => {
    const state = createGuidedTraceState(1);
    const dense = resamplePolyline(DIGIT_PATHS[1].strokes[0], 24);

    // Trace first half
    for (let i = 0; i < 10; i++) {
      advanceGuidedTrace(state, dense[i]);
    }
    const midCursor = state.cursor;
    expect(midCursor).toBeGreaterThan(5);

    // Stray touches far away should NOT reset progress
    const stray = advanceGuidedTrace(state, { x: 0.05, y: 0.95 });
    expect(stray.advanced).toBe(false);
    expect(state.cursor).toBe(midCursor);

    // Resuming finishes the stroke cleanly
    for (let i = 10; i < dense.length; i++) {
      advanceGuidedTrace(state, dense[i]);
    }
    expect(state.completed).toBe(true);
  });

  it('recognizes freehand canonical digits 0–9 with toddler wobble', () => {
    for (let d = 0; d <= 9; d++) {
      const wobblyStrokes = DIGIT_PATHS[d].strokes.map((stroke) =>
        resamplePolyline(stroke, 20).map((pt, idx) => ({
          x: pt.x + Math.sin(idx) * 0.022,
          y: pt.y + Math.cos(idx) * 0.022,
        }))
      );
      const result = recognizeFreehandDigit(wobblyStrokes);
      expect(result.valid).toBe(true);
      expect(result.matchesTarget(d)).toBe(true);
    }
  });

  it('recognizes alternate toddler stroke styles (clockwise 0, hooked 1, open-top 4)', () => {
    const clockwiseZero = [[...DIGIT_PATHS[0].strokes[0]].reverse()];
    expect(recognizeFreehandDigit(clockwiseZero).matchesTarget(0)).toBe(true);

    const hookedOne = [
      [
        { x: 0.36, y: 0.28 },
        { x: 0.52, y: 0.16 },
        { x: 0.52, y: 0.86 },
      ],
    ];
    expect(recognizeFreehandDigit(hookedOne).matchesTarget(1)).toBe(true);

    const openFour = [
      [
        { x: 0.3, y: 0.18 },
        { x: 0.3, y: 0.58 },
        { x: 0.74, y: 0.58 },
      ],
      [
        { x: 0.64, y: 0.16 },
        { x: 0.64, y: 0.86 },
      ],
    ];
    expect(recognizeFreehandDigit(openFour).matchesTarget(4)).toBe(true);
  });

  it('rejects tiny accidental dot taps as invalid freehand strokes', () => {
    const dot = [
      [
        { x: 0.5, y: 0.5 },
        { x: 0.51, y: 0.51 },
      ],
    ];
    const res = recognizeFreehandDigit(dot);
    expect(res.valid).toBe(false);
    expect(res.matchesTarget(1)).toBe(false);
  });
});
