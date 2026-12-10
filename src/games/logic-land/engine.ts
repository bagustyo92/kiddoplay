import type { LogicWorldId } from '../../core/types';
import type { LogicPuzzle } from './types';

export interface PuzzleRuntimeState {
  puzzle: LogicPuzzle;
  mistakesOnCurrent: number;
  hintLevel: 0 | 1 | 2;
  solved: boolean;
  /** Choice puzzles: option IDs dimmed after a miss */
  dimmedOptionIds: string[];
  /** Sort puzzles: item IDs already sorted cleanly */
  sortedItemIds: string[];
  /** Order puzzles: item IDs placed in order slots so far */
  orderedIds: string[];
  /** Color Mix reverse mode: selected paint IDs (up to 2) */
  selectedMixIds: string[];
  /** Melody echo: player's entered key IDs so far */
  melodyInputIds: string[];
  /** Symmetry / Mosaic: player's painted grid */
  symmetryGrid: number[][];
  /** Sudoku: current board (0-based symbol index, -1 empty) */
  sudokuGrid: number[][];
  /** Slot Builder: slotId -> placed tileId */
  filledSlots: Record<string, string>;
}

export interface SessionSnapshot {
  puzzles: readonly LogicPuzzle[];
  currentIndex: number;
  current: PuzzleRuntimeState;
  totalMistakes: number;
  firstTryCount: number;
  finished: boolean;
  starsEarned: number;
}

export interface ActionOutcome {
  status: 'correct' | 'progress' | 'wrong' | 'ignored';
  puzzleSolved: boolean;
  firstTrySolved: boolean;
  worldId: LogicWorldId;
  hintTriggered: boolean;
  sessionFinished: boolean;
  starsEarned: number;
}

function initPuzzleRuntime(puzzle: LogicPuzzle): PuzzleRuntimeState {
  const symmetryGrid =
    puzzle.kind === 'symmetry'
      ? puzzle.mode === 'mirror'
        ? puzzle.referenceGrid.map((r) => [...r])
        : Array.from({ length: puzzle.rows }, () => Array.from({ length: puzzle.cols }, () => 0))
      : [];

  const sudokuGrid =
    puzzle.kind === 'sudoku' ? puzzle.initialGrid.map((r) => [...r]) : [];

  return {
    puzzle,
    mistakesOnCurrent: 0,
    hintLevel: 0,
    solved: false,
    dimmedOptionIds: [],
    sortedItemIds: [],
    orderedIds: [],
    selectedMixIds: [],
    melodyInputIds: [],
    symmetryGrid,
    sudokuGrid,
    filledSlots: {},
  };
}

/**
 * Pure TypeScript session engine for Logic Land (no DOM).
 * Manages all 8 multi-tactile puzzle engines, Zero-Game-Over escalating hints,
 * first-try tracking, and 1–3 star stage grading.
 */
export class LogicSessionEngine {
  private puzzles: readonly LogicPuzzle[];
  private currentIndex = 0;
  private current: PuzzleRuntimeState;
  private totalMistakes = 0;
  private firstTryCount = 0;
  private finished = false;
  private toddlerAssist: boolean;

  constructor(puzzles: readonly LogicPuzzle[], toddlerAssist = true) {
    if (puzzles.length === 0) {
      throw new Error('LogicSessionEngine requires at least one puzzle');
    }
    this.puzzles = puzzles;
    this.toddlerAssist = toddlerAssist;
    this.current = initPuzzleRuntime(puzzles[0]);
  }

  getSnapshot(): SessionSnapshot {
    return {
      puzzles: this.puzzles,
      currentIndex: this.currentIndex,
      current: {
        ...this.current,
        dimmedOptionIds: [...this.current.dimmedOptionIds],
        sortedItemIds: [...this.current.sortedItemIds],
        orderedIds: [...this.current.orderedIds],
        selectedMixIds: [...this.current.selectedMixIds],
        melodyInputIds: [...this.current.melodyInputIds],
        symmetryGrid: this.current.symmetryGrid.map((r) => [...r]),
        sudokuGrid: this.current.sudokuGrid.map((r) => [...r]),
        filledSlots: { ...this.current.filledSlots },
      },
      totalMistakes: this.totalMistakes,
      firstTryCount: this.firstTryCount,
      finished: this.finished,
      starsEarned: this.computeStars(),
    };
  }

  computeStars(): number {
    if (this.totalMistakes <= 1) return 3;
    if (this.totalMistakes <= 4) return 2;
    return 1;
  }

  advanceToNextPuzzle(): boolean {
    if (this.finished || !this.current.solved) return false;
    if (this.currentIndex + 1 >= this.puzzles.length) {
      this.finished = true;
      return false;
    }
    this.currentIndex++;
    this.current = initPuzzleRuntime(this.puzzles[this.currentIndex]);
    return true;
  }

  triggerManualHint(): 0 | 1 | 2 {
    if (this.current.solved) return this.current.hintLevel;
    this.current.hintLevel = this.current.hintLevel < 2 ? 2 : 2;
    return this.current.hintLevel;
  }

  private recordMistake(): boolean {
    this.current.mistakesOnCurrent++;
    this.totalMistakes++;
    const thresholdForVisualHint = this.toddlerAssist ? 1 : 2;
    const prevHint = this.current.hintLevel;
    if (this.current.mistakesOnCurrent >= thresholdForVisualHint) {
      this.current.hintLevel = 2;
    } else if (this.current.hintLevel === 0) {
      this.current.hintLevel = 1;
    }
    return this.current.hintLevel > prevHint;
  }

  private completeCurrentPuzzle(): ActionOutcome {
    const firstTrySolved = this.current.mistakesOnCurrent === 0;
    if (firstTrySolved) {
      this.firstTryCount++;
    }
    this.current.solved = true;
    const isLast = this.currentIndex + 1 >= this.puzzles.length;
    if (isLast) {
      this.finished = true;
    }
    return {
      status: 'correct',
      puzzleSolved: true,
      firstTrySolved,
      worldId: this.current.puzzle.worldId,
      hintTriggered: false,
      sessionFinished: isLast,
      starsEarned: this.computeStars(),
    };
  }

  private wrongOutcome(hintTriggered: boolean): ActionOutcome {
    return {
      status: 'wrong',
      puzzleSolved: false,
      firstTrySolved: false,
      worldId: this.current.puzzle.worldId,
      hintTriggered,
      sessionFinished: false,
      starsEarned: this.computeStars(),
    };
  }

  private progressOutcome(): ActionOutcome {
    return {
      status: 'progress',
      puzzleSolved: false,
      firstTrySolved: false,
      worldId: this.current.puzzle.worldId,
      hintTriggered: false,
      sessionFinished: false,
      starsEarned: this.computeStars(),
    };
  }

  private ignoredOutcome(): ActionOutcome {
    return {
      status: 'ignored',
      puzzleSolved: false,
      firstTrySolved: false,
      worldId: this.current.puzzle.worldId,
      hintTriggered: false,
      sessionFinished: this.finished,
      starsEarned: this.computeStars(),
    };
  }

  // ---- 1. Choice Puzzle ----
  submitChoice(optionId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'choice' || this.current.solved) return this.ignoredOutcome();
    if (this.current.dimmedOptionIds.includes(optionId)) return this.ignoredOutcome();

    if (optionId === p.correctOptionId) {
      return this.completeCurrentPuzzle();
    }
    this.current.dimmedOptionIds.push(optionId);
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 2. Sort-to-Bucket Puzzle ----
  submitSortDrop(itemId: string, bucketId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'sort' || this.current.solved) return this.ignoredOutcome();
    if (this.current.sortedItemIds.includes(itemId)) return this.ignoredOutcome();
    const item = p.items.find((it) => it.id === itemId);
    if (!item) return this.ignoredOutcome();

    if (item.bucketId === bucketId) {
      this.current.sortedItemIds.push(itemId);
      if (this.current.sortedItemIds.length >= p.items.length) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 3. Order Sequence Puzzle ----
  submitOrderPick(itemId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'order' || this.current.solved) return this.ignoredOutcome();
    if (this.current.orderedIds.includes(itemId)) return this.ignoredOutcome();

    const nextIdx = this.current.orderedIds.length;
    if (p.correctOrderIds[nextIdx] === itemId) {
      this.current.orderedIds.push(itemId);
      if (this.current.orderedIds.length >= p.correctOrderIds.length) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 4. Color Mixing Lab ----
  submitColorMixPick(colorId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'mix' || this.current.solved) return this.ignoredOutcome();

    if (p.mode === 'forward') {
      if (this.current.dimmedOptionIds.includes(colorId)) return this.ignoredOutcome();
      if (colorId === p.targetColor.id) {
        return this.completeCurrentPuzzle();
      }
      this.current.dimmedOptionIds.push(colorId);
      const hintTriggered = this.recordMistake();
      return this.wrongOutcome(hintTriggered);
    }

    // Reverse mode: pick the 2 source colors in any order
    if (this.current.selectedMixIds.includes(colorId)) return this.ignoredOutcome();
    const validSources = [p.sourceColors[0].id, p.sourceColors[1].id];
    if (validSources.includes(colorId)) {
      this.current.selectedMixIds.push(colorId);
      if (this.current.selectedMixIds.length >= 2) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 5. Melody / Drum Echo ----
  submitMelodyKey(keyId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'melody' || this.current.solved) return this.ignoredOutcome();

    const nextIdx = this.current.melodyInputIds.length;
    if (p.sequence[nextIdx] === keyId) {
      this.current.melodyInputIds.push(keyId);
      if (this.current.melodyInputIds.length >= p.sequence.length) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }

    // Reset partial attempt cleanly so kid hears/tries the phrase freshly
    this.current.melodyInputIds = [];
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 6. Symmetry / Pixel Mosaic ----
  submitSymmetryPaint(row: number, col: number, colorIdx: number): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'symmetry' || this.current.solved) return this.ignoredOutcome();
    if (row < 0 || row >= p.rows || col < 0 || col >= p.cols) return this.ignoredOutcome();
    if (p.mode === 'mirror' && col < p.cols / 2) return this.ignoredOutcome();

    const expected = p.targetGrid[row][col];
    // Toggle off if tapping already-correct cell, or paint chosen color
    if (this.current.symmetryGrid[row][col] === colorIdx && colorIdx !== expected) {
      this.current.symmetryGrid[row][col] = 0;
      return this.progressOutcome();
    }

    if (colorIdx === expected) {
      this.current.symmetryGrid[row][col] = colorIdx;
      if (this.isSymmetrySolved()) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }

    // Wrong cell or wrong paint color
    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  private isSymmetrySolved(): boolean {
    const p = this.current.puzzle;
    if (p.kind !== 'symmetry') return false;
    for (let r = 0; r < p.rows; r++) {
      for (let c = 0; c < p.cols; c++) {
        if (this.current.symmetryGrid[r][c] !== p.targetGrid[r][c]) return false;
      }
    }
    return true;
  }

  // ---- 7. Mini Picture Sudoku ----
  submitSudokuPlace(row: number, col: number, symbolIdx: number): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'sudoku' || this.current.solved) return this.ignoredOutcome();
    if (row < 0 || row >= p.size || col < 0 || col >= p.size) return this.ignoredOutcome();
    if (p.initialGrid[row][col] !== -1) return this.ignoredOutcome();

    if (p.solutionGrid[row][col] === symbolIdx) {
      this.current.sudokuGrid[row][col] = symbolIdx;
      const allFilled = this.current.sudokuGrid.every((r) => r.every((cell) => cell !== -1));
      if (allFilled) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }

    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }

  // ---- 8. Slot Builder (Word / Tangram / Flag) ----
  submitSlotPlace(slotId: string, tileId: string): ActionOutcome {
    const p = this.current.puzzle;
    if (p.kind !== 'slot-build' || this.current.solved) return this.ignoredOutcome();
    if (this.current.filledSlots[slotId]) return this.ignoredOutcome();

    const alreadyUsedTiles = Object.values(this.current.filledSlots);
    if (alreadyUsedTiles.includes(tileId)) return this.ignoredOutcome();

    const slot = p.slots.find((s) => s.id === slotId);
    const tile = p.tiles.find((t) => t.id === tileId);
    if (!slot || !tile) return this.ignoredOutcome();

    if (tile.matchKey === slot.expectedTileId) {
      this.current.filledSlots[slotId] = tileId;
      if (Object.keys(this.current.filledSlots).length >= p.slots.length) {
        return this.completeCurrentPuzzle();
      }
      return this.progressOutcome();
    }

    const hintTriggered = this.recordMistake();
    return this.wrongOutcome(hintTriggered);
  }
}
