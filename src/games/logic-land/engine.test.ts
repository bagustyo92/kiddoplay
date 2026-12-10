import { describe, expect, it } from 'vitest';
import { createDefaultLogicLandProgress } from '../../core/storage';
import { evaluateNewLogicAchievements, LOGIC_ACHIEVEMENTS } from './achievements';
import { LOGIC_STAGES, LOGIC_WORLDS, TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { LogicSessionEngine } from './engine';
import { generateMixAdventurePuzzles, generateStagePuzzles } from './generators';
import { ALL_WONDER_TOY_IDS, WONDER_TOYS } from './island';
import type { LogicPuzzle } from './types';

/** Helper that automatically solves any of the 8 puzzle kinds cleanly through LogicSessionEngine */
function solvePuzzle(engine: LogicSessionEngine, puzzle: LogicPuzzle): void {
  if (puzzle.kind === 'choice') {
    const res = engine.submitChoice(puzzle.correctOptionId);
    expect(res.puzzleSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'sort') {
    let lastSolved = false;
    for (const item of puzzle.items) {
      const res = engine.submitSortDrop(item.id, item.bucketId);
      expect(res.status === 'progress' || res.status === 'correct').toBe(true);
      lastSolved = res.puzzleSolved;
    }
    expect(lastSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'order') {
    let lastSolved = false;
    for (const id of puzzle.correctOrderIds) {
      const res = engine.submitOrderPick(id);
      expect(res.status === 'progress' || res.status === 'correct').toBe(true);
      lastSolved = res.puzzleSolved;
    }
    expect(lastSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'mix') {
    if (puzzle.mode === 'forward') {
      const res = engine.submitColorMixPick(puzzle.targetColor.id);
      expect(res.puzzleSolved).toBe(true);
    } else {
      const r1 = engine.submitColorMixPick(puzzle.sourceColors[0].id);
      expect(r1.status).toBe('progress');
      const r2 = engine.submitColorMixPick(puzzle.sourceColors[1].id);
      expect(r2.puzzleSolved).toBe(true);
    }
    return;
  }

  if (puzzle.kind === 'melody') {
    let lastSolved = false;
    for (const keyId of puzzle.sequence) {
      const res = engine.submitMelodyKey(keyId);
      expect(res.status === 'progress' || res.status === 'correct').toBe(true);
      lastSolved = res.puzzleSolved;
    }
    expect(lastSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'symmetry') {
    let lastSolved = false;
    for (let r = 0; r < puzzle.rows; r++) {
      for (let c = 0; c < puzzle.cols; c++) {
        if (puzzle.mode === 'mirror' && c < puzzle.cols / 2) continue;
        const targetVal = puzzle.targetGrid[r][c];
        if (targetVal > 0) {
          const res = engine.submitSymmetryPaint(r, c, targetVal);
          expect(res.status === 'progress' || res.status === 'correct').toBe(true);
          lastSolved = res.puzzleSolved;
        }
      }
    }
    expect(lastSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'sudoku') {
    let lastSolved = false;
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (puzzle.initialGrid[r][c] === -1) {
          const res = engine.submitSudokuPlace(r, c, puzzle.solutionGrid[r][c]);
          expect(res.status === 'progress' || res.status === 'correct').toBe(true);
          lastSolved = res.puzzleSolved;
        }
      }
    }
    expect(lastSolved).toBe(true);
    return;
  }

  if (puzzle.kind === 'slot-build') {
    const usedTileIds = new Set<string>();
    let lastSolved = false;
    for (const slot of puzzle.slots) {
      const tile = puzzle.tiles.find(
        (t) => t.matchKey === slot.expectedTileId && !usedTileIds.has(t.id)
      );
      expect(tile).toBeDefined();
      usedTileIds.add(tile!.id);
      const res = engine.submitSlotPlace(slot.id, tile!.id);
      expect(res.status === 'progress' || res.status === 'correct').toBe(true);
      lastSolved = res.puzzleSolved;
    }
    expect(lastSolved).toBe(true);
  }
}

describe('Logic Land — Catalog, Generators & Session Engine', () => {
  it('defines 9 worlds, 90 curated stages, 36 island toys, and 27 achievements', () => {
    expect(LOGIC_WORLDS).toHaveLength(9);
    expect(LOGIC_STAGES).toHaveLength(TOTAL_LOGIC_LAND_STAGES);
    expect(TOTAL_LOGIC_LAND_STAGES).toBe(90);
    expect(WONDER_TOYS).toHaveLength(36);
    expect(new Set(ALL_WONDER_TOY_IDS).size).toBe(36);
    expect(LOGIC_ACHIEVEMENTS).toHaveLength(27);

    // Every world has exactly 10 stages and 4 Wonder Island toys
    for (const w of LOGIC_WORLDS) {
      expect(LOGIC_STAGES.filter((s) => s.worldId === w.id)).toHaveLength(10);
      expect(WONDER_TOYS.filter((t) => t.worldId === w.id)).toHaveLength(4);
    }
  });

  it('generates 5 valid, solvable puzzles for EVERY SINGLE ONE of the 90 stages (450 puzzles total)', () => {
    const seenKinds = new Set<string>();

    for (let stageId = 1; stageId <= 90; stageId++) {
      const puzzles = generateStagePuzzles(stageId, 'id', stageId * 1337);
      expect(puzzles).toHaveLength(5);

      const engine = new LogicSessionEngine(puzzles, true);
      for (let i = 0; i < puzzles.length; i++) {
        const p = puzzles[i];
        seenKinds.add(p.kind);
        solvePuzzle(engine, p);
        if (i < puzzles.length - 1) {
          expect(engine.advanceToNextPuzzle()).toBe(true);
        }
      }
      const snap = engine.getSnapshot();
      expect(snap.finished).toBe(true);
      expect(snap.starsEarned).toBe(3);
      expect(snap.firstTryCount).toBe(5);
    }

    // Confirm all 8 distinct multi-tactile interaction engines are represented across the 90 stages
    expect(seenKinds).toEqual(
      new Set(['choice', 'sort', 'order', 'mix', 'melody', 'symmetry', 'sudoku', 'slot-build'])
    );
  });

  it('generates valid EN vocabulary puzzles for Letters stages (ID vs EN)', () => {
    const idWordStage = generateStagePuzzles(18, 'id', 42);
    const enWordStage = generateStagePuzzles(18, 'en', 42);
    expect(idWordStage).toHaveLength(5);
    expect(enWordStage).toHaveLength(5);
    const engine = new LogicSessionEngine(enWordStage, false);
    for (let i = 0; i < enWordStage.length; i++) {
      solvePuzzle(engine, enWordStage[i]);
      if (i < 4) engine.advanceToNextPuzzle();
    }
    expect(engine.getSnapshot().finished).toBe(true);
  });

  it('generates valid Mix Adventure sessions drawing from 5 distinct worlds', () => {
    const mix = generateMixAdventurePuzzles({ numbers: 6, music: 5, countries: 4 }, 'id', 2026);
    expect(mix).toHaveLength(5);
    const worlds = new Set(mix.map((p) => p.worldId));
    expect(worlds.size).toBe(5);

    const engine = new LogicSessionEngine(mix, true);
    for (let i = 0; i < mix.length; i++) {
      solvePuzzle(engine, mix[i]);
      if (i < 4) engine.advanceToNextPuzzle();
    }
    expect(engine.getSnapshot().finished).toBe(true);
  });

  it('enforces Zero Game Over, escalating hints, dimmed wrong options, and 1–3 star grading', () => {
    const puzzles = generateStagePuzzles(1, 'id', 99);
    const p0 = puzzles[0];
    expect(p0.kind).toBe('choice');
    if (p0.kind !== 'choice') return;

    // Standard mode: Miss #1 -> hintLevel 1, Miss #2 -> hintLevel 2
    const engine = new LogicSessionEngine(puzzles, false);
    const wrongOpts = p0.options.filter((o) => o.id !== p0.correctOptionId);

    const m1 = engine.submitChoice(wrongOpts[0].id);
    expect(m1.status).toBe('wrong');
    expect(engine.getSnapshot().current.hintLevel).toBe(1);
    expect(engine.getSnapshot().current.dimmedOptionIds).toContain(wrongOpts[0].id);

    // Repeating same dimmed wrong choice is ignored
    expect(engine.submitChoice(wrongOpts[0].id).status).toBe('ignored');

    // Miss #2 triggers full visual hint (hintLevel 2)
    const m2 = engine.submitChoice(wrongOpts[1].id);
    expect(m2.status).toBe('wrong');
    expect(engine.getSnapshot().current.hintLevel).toBe(2);

    // Correct choice still finishes puzzle happily (with 2 mistakes -> 2 stars)
    const ok = engine.submitChoice(p0.correctOptionId);
    expect(ok.puzzleSolved).toBe(true);
    expect(ok.firstTrySolved).toBe(false);
    expect(engine.getSnapshot().starsEarned).toBe(2);
  });

  it('triggers faster visual hint in Toddler Assist mode on first mistake', () => {
    const puzzles = generateStagePuzzles(1, 'id', 77);
    const p0 = puzzles[0];
    if (p0.kind !== 'choice') return;
    const wrong = p0.options.find((o) => o.id !== p0.correctOptionId)!;

    const engine = new LogicSessionEngine(puzzles, true);
    engine.submitChoice(wrong.id);
    expect(engine.getSnapshot().current.hintLevel).toBe(2);
  });

  it('verifies every Sudoku puzzle has a valid Latin-square solution and non-empty blanks', () => {
    // Stage 40 (shape-sudoku), Stage 49 (sudoku-3), Stage 50 (sudoku-4)
    for (const stageId of [40, 49, 50]) {
      const puzzles = generateStagePuzzles(stageId, 'id', 555);
      for (const p of puzzles) {
        expect(p.kind).toBe('sudoku');
        if (p.kind !== 'sudoku') continue;
        let blanks = 0;
        for (let r = 0; r < p.size; r++) {
          const rowVals = new Set(p.solutionGrid[r]);
          expect(rowVals.size).toBe(p.size);
          for (let c = 0; c < p.size; c++) {
            if (p.initialGrid[r][c] === -1) blanks++;
          }
        }
        for (let c = 0; c < p.size; c++) {
          const colVals = new Set(p.solutionGrid.map((row) => row[c]));
          expect(colVals.size).toBe(p.size);
        }
        expect(blanks).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('evaluates milestone, streak, island, and World Master Crown achievements accurately', () => {
    const prog = createDefaultLogicLandProgress();
    expect(evaluateNewLogicAchievements(prog)).toEqual([]);

    prog.statsByWorld.numbers.answered = 5;
    prog.statsByWorld.numbers.firstTryCorrect = 5;
    prog.totalStagesCompleted = 1;
    prog.bestFirstTryStreak = 5;
    prog.starsByStage[1] = 3;
    prog.mixCompletedCount = 1;

    const firstWave = evaluateNewLogicAchievements(prog);
    expect(firstWave).toContain('first-puzzle');
    expect(firstWave).toContain('first-stage');
    expect(firstWave).toContain('perfect-stage');
    expect(firstWave).toContain('streak-5');
    expect(firstWave).toContain('mix-explorer');

    // Complete all 10 stages of Numbers -> unlocks crown-numbers + stages-10
    for (let s = 1; s <= 10; s++) prog.starsByStage[s] = 3;
    prog.unlockedAchievementIds.push(...firstWave);
    const secondWave = evaluateNewLogicAchievements(prog);
    expect(secondWave).toContain('crown-numbers');
    expect(secondWave).toContain('stages-10');
  });
});
