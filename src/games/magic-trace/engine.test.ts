import { describe, expect, it } from 'vitest';
import {
  MAGIC_TRACE_CATEGORIES,
  MAGIC_TRACE_SHEETS,
  TOTAL_MAGIC_TRACE_SHEETS,
  getMagicTraceSheet,
  getNextSheetId,
  getSheetsByCategory,
  pickSurpriseSheetId,
} from './catalog';
import {
  ALL_CHARACTER_GUIDE_IDS,
  ALL_MAGIC_BRUSH_IDS,
  CHEST_UNLOCK_ORDER,
} from './cosmetics';
import {
  IDLE_HINT_DELAY_SEC,
  createMagicTraceEngine,
  getGuidePose,
  getIdleDemoPoint,
  getTracingProgress,
  handleEnginePointerDown,
  handleEnginePointerMove,
  handleEnginePointerUp,
  tickMagicTraceEngine,
} from './engine';

describe('Magic Trace catalog integrity', () => {
  it('contains 114 unique sheets across all 6 categories with valid geometry', () => {
    expect(TOTAL_MAGIC_TRACE_SHEETS).toBe(114);
    expect(MAGIC_TRACE_CATEGORIES).toHaveLength(6);

    expect(getSheetsByCategory('prewriting')).toHaveLength(16);
    expect(getSheetsByCategory('uppercase')).toHaveLength(26);
    expect(getSheetsByCategory('lowercase')).toHaveLength(26);
    expect(getSheetsByCategory('numbers')).toHaveLength(10);
    expect(getSheetsByCategory('drawings')).toHaveLength(24);
    expect(getSheetsByCategory('dots')).toHaveLength(12);

    const ids = new Set<string>();
    for (const sheet of MAGIC_TRACE_SHEETS) {
      expect(ids.has(sheet.id)).toBe(false);
      ids.add(sheet.id);
      expect(sheet.title.length).toBeGreaterThan(0);
      expect(sheet.artworkId.startsWith('art-')).toBe(true);

      if (sheet.mode === 'trace') {
        expect(sheet.strokes.length).toBeGreaterThan(0);
        for (const stroke of sheet.strokes) {
          expect(stroke.length).toBeGreaterThanOrEqual(2);
          for (const p of stroke) {
            expect(p.x).toBeGreaterThanOrEqual(0.05);
            expect(p.x).toBeLessThanOrEqual(0.95);
            expect(p.y).toBeGreaterThanOrEqual(0.05);
            expect(p.y).toBeLessThanOrEqual(0.95);
          }
        }
      } else {
        expect(sheet.dots).toBeDefined();
        expect(sheet.dots!.length).toBeGreaterThanOrEqual(5);
        for (const d of sheet.dots!) {
          expect(d.x).toBeGreaterThanOrEqual(0.05);
          expect(d.x).toBeLessThanOrEqual(0.95);
          expect(d.y).toBeGreaterThanOrEqual(0.05);
          expect(d.y).toBeLessThanOrEqual(0.95);
        }
      }
    }
  });

  it('has 8 magic brushes, 6 character guides, and 12 unique chest unlockables', () => {
    expect(ALL_MAGIC_BRUSH_IDS).toHaveLength(8);
    expect(ALL_CHARACTER_GUIDE_IDS).toHaveLength(6);
    expect(CHEST_UNLOCK_ORDER).toHaveLength(12);

    const brushSet = new Set(ALL_MAGIC_BRUSH_IDS);
    const guideSet = new Set(ALL_CHARACTER_GUIDE_IDS);
    const seen = new Set<string>();
    for (const r of CHEST_UNLOCK_ORDER) {
      const key = `${r.kind}:${r.id}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      if (r.kind === 'brush') expect(brushSet.has(r.id as never)).toBe(true);
      else expect(guideSet.has(r.id as never)).toBe(true);
    }
  });

  it('supports sequential Next flow and Surprise picker prioritizing uncompleted sheets', () => {
    const first = MAGIC_TRACE_SHEETS[0].id;
    const second = MAGIC_TRACE_SHEETS[1].id;
    const last = MAGIC_TRACE_SHEETS[MAGIC_TRACE_SHEETS.length - 1].id;

    expect(getNextSheetId(first)).toBe(second);
    expect(getNextSheetId(last)).toBe(first);

    const completedAllExceptOne = MAGIC_TRACE_SHEETS.slice(0, -1).map((s) => s.id);
    expect(pickSurpriseSheetId(first, completedAllExceptOne, () => 0)).toBe(last);

    // Even when all are completed, avoids repeating currentId
    const allIds = MAGIC_TRACE_SHEETS.map((s) => s.id);
    expect(pickSurpriseSheetId(first, allIds, () => 0)).not.toBe(first);
  });
});

describe('Magic Trace engine mechanics', () => {
  it('advances smoothly along magnetic corridor, preserves progress on finger lift, and celebrates instant sheets', () => {
    const sheet = getMagicTraceSheet('upper-A'); // 3 strokes, instant reveal
    const engine = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });
    expect(engine.phase).toBe('tracing');
    expect(engine.strokesCheckpoints).toHaveLength(3);

    // Trace first half of stroke 0, then lift finger and drift away
    const s0 = engine.strokesCheckpoints[0];
    handleEnginePointerDown(engine, s0[0]);
    for (let i = 1; i <= Math.floor(s0.length / 2); i++) {
      handleEnginePointerMove(engine, s0[i]);
    }
    const midCursor = engine.cursor;
    expect(midCursor).toBeGreaterThan(3);

    // Lift finger & tap far away — progress must NEVER reset!
    handleEnginePointerUp(engine);
    handleEnginePointerDown(engine, { x: 0.95, y: 0.95 });
    handleEnginePointerUp(engine);
    expect(engine.strokeIndex).toBe(0);
    expect(engine.cursor).toBe(midCursor);

    // Resume and finish all 3 strokes sequentially
    let strokeDoneCount = 0;
    let completed = false;
    for (let sIdx = 0; sIdx < engine.strokesCheckpoints.length; sIdx++) {
      const pts = engine.strokesCheckpoints[sIdx];
      handleEnginePointerDown(engine, pts[sIdx === 0 ? engine.cursor : 0]);
      for (const p of pts) {
        const ev = handleEnginePointerMove(engine, p);
        if (ev.strokeCompleted) strokeDoneCount += 1;
        if (ev.sheetCompleted) completed = true;
      }
      handleEnginePointerUp(engine);
    }

    expect(strokeDoneCount).toBe(3);
    expect(completed).toBe(true);
    expect(engine.phase).toBe('celebrating');
    expect(engine.balloons.length).toBeGreaterThanOrEqual(5);
    expect(getTracingProgress(engine)).toBe(1);
  });

  it('respects toddler (wide) vs standard (tighter) track tolerances', () => {
    const sheet = getMagicTraceSheet('line-01'); // vertical line at x = 0.5
    const toddlerEng = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });
    const standardEng = createMagicTraceEngine({ sheet, trackWidth: 'standard' });

    // Point offset 0.135 away from x=0.5 (inside toddler 0.165, outside standard 0.105)
    const offsetPt = { x: 0.635, y: 0.18 };
    const evToddler = handleEnginePointerDown(toddlerEng, offsetPt);
    const evStandard = handleEnginePointerDown(standardEng, offsetPt);

    expect(evToddler.advanced).toBe(true);
    expect(evStandard.advanced).toBe(false);
  });

  it('prevents skipping across curves/loops on a single far jump', () => {
    const sheet = getMagicTraceSheet('num-8');
    const engine = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });
    const pts = engine.strokesCheckpoints[0];

    // Touch near the middle/end of '8' directly without tracing the start loop
    handleEnginePointerDown(engine, pts[Math.floor(pts.length * 0.75)]);
    expect(engine.cursor).toBeLessThan(6);
    expect(engine.phase).toBe('tracing');
  });

  it('does not race ahead when holding or wiggling stationary at the start', () => {
    const sheet = getMagicTraceSheet('line-01');
    const engine = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });
    const start = engine.strokesCheckpoints[0][0];

    handleEnginePointerDown(engine, start);
    for (let i = 0; i < 15; i++) {
      handleEnginePointerMove(engine, { x: start.x + (i % 2) * 0.005, y: start.y });
    }
    expect(engine.cursor).toBeLessThanOrEqual(2);
    expect(engine.phase).toBe('tracing');
  });

  it('triggers idle demo hint after 3 seconds and clears it on interaction', () => {
    const sheet = getMagicTraceSheet('line-02');
    const engine = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });

    expect(getIdleDemoPoint(engine)).toBeNull();
    for (let i = 0; i < 35; i++) {
      tickMagicTraceEngine(engine, 0.1);
    }
    expect(engine.idleSeconds).toBeGreaterThanOrEqual(IDLE_HINT_DELAY_SEC);
    expect(getIdleDemoPoint(engine)).not.toBeNull();
    expect(getGuidePose(engine)).not.toBeNull();

    // Interacting resets idle timer
    handleEnginePointerDown(engine, engine.strokesCheckpoints[0][0]);
    expect(engine.idleSeconds).toBe(0);
    expect(getIdleDemoPoint(engine)).toBeNull();
  });

  it('runs Connect-the-Dots -> Magic Paint Reveal -> Celebration -> Balloon Pop flow', () => {
    const sheet = getMagicTraceSheet('dots-starfish');
    const engine = createMagicTraceEngine({ sheet, trackWidth: 'toddler' });

    // Connect all dots by tapping/dragging sequentially
    let enteredReveal = false;
    for (const dot of sheet.dots!) {
      const ev = handleEnginePointerDown(engine, dot);
      expect(ev.dotConnected).toBe(true);
      handleEnginePointerUp(engine);
      if (ev.enteredMagicReveal) enteredReveal = true;
    }

    expect(enteredReveal).toBe(true);
    expect(engine.phase).toBe('magic-reveal');

    // Scrub across the canvas until Magic Paint Reveal finishes
    let finished = false;
    handleEnginePointerDown(engine, { x: 0.2, y: 0.2 });
    for (let y = 0.2; y <= 0.85 && !finished; y += 0.12) {
      for (let x = 0.2; x <= 0.85 && !finished; x += 0.12) {
        const ev = handleEnginePointerMove(engine, { x, y });
        if (ev.sheetCompleted) finished = true;
      }
    }
    handleEnginePointerUp(engine);

    expect(finished).toBe(true);
    expect(engine.phase).toBe('celebrating');
    expect(engine.revealProgress).toBe(1);

    // Pop a floating celebration balloon!
    tickMagicTraceEngine(engine, 0.1);
    const b0 = engine.balloons[0];
    const popEv = handleEnginePointerDown(engine, { x: b0.x, y: b0.y });
    expect(popEv.balloonPopped).not.toBeNull();
    expect(engine.balloons[0].popped).toBe(true);
  });
});
