import { describe, expect, it, vi } from 'vitest';
import { JellyBlocksEngine } from './engine';
import {
  AUTO_HINT_IDLE_SECONDS,
  FALLING_COLS,
  FALLING_ROWS,
  FALLING_SHAPES,
  LINES_PER_SPEED_LEVEL,
  PLACEMENT_COLS,
  PLACEMENT_ROWS,
  PLACEMENT_SHAPES,
  computeStarsForScore,
} from './pieces';

describe('JellyBlocksEngine — Falling Mode (8x12)', () => {
  it('initializes an 8x12 grid with active and next piece, and moves/rotates within bounds', () => {
    const engine = new JellyBlocksEngine({
      mode: 'falling',
      speedPreset: 'medium',
      randomFn: () => 0.3,
    });

    expect(engine.rows).toBe(FALLING_ROWS);
    expect(engine.cols).toBe(FALLING_COLS);
    expect(engine.activePiece).not.toBeNull();
    expect(engine.nextPiece).not.toBeNull();

    const startCol = engine.activePiece!.col;
    expect(engine.moveLeft()).toBe(true);
    expect(engine.activePiece!.col).toBe(startCol - 1);
    expect(engine.moveRight()).toBe(true);
    expect(engine.activePiece!.col).toBe(startCol);

    // Move all the way to left wall and verify it stays in bounds
    for (let i = 0; i < 12; i++) engine.moveLeft();
    expect(engine.activePiece!.col).toBe(0);
    expect(engine.moveLeft()).toBe(false);
  });

  it('clears full rows, increments score, and increases speed level every 4 lines', () => {
    const onLineClear = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'falling', speedPreset: 'slow', randomFn: () => 0.0 },
      { onLineClear }
    );

    const initialInterval = engine.getDropInterval();

    // Fill bottom row except col 0, and force active piece to be a 1x1 dot at col 0
    for (let c = 1; c < engine.cols; c++) {
      engine.grid[engine.rows - 1][c] = {
        colorId: 'mint',
        special: 'none',
        faceSeed: c,
        spawnBounce: 0,
        moodJump: 0,
      };
    }
    engine.activePiece = {
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      row: 0,
      col: 0,
      colorId: 'lemon',
      special: 'none',
      specialCellIdx: -1,
      faceSeed: 1,
    };

    engine.hardDrop();
    expect(onLineClear).toHaveBeenCalledWith(1, 1);
    expect(engine.linesCleared).toBe(1);
    expect(engine.score).toBeGreaterThanOrEqual(100);
    expect(engine.grid[engine.rows - 1][0]).toBeNull();

    // Clear 3 more rows to hit LINES_PER_SPEED_LEVEL (4)
    for (let round = 0; round < LINES_PER_SPEED_LEVEL - 1; round++) {
      for (let c = 1; c < engine.cols; c++) {
        engine.grid[engine.rows - 1][c] = {
          colorId: 'sky',
          special: 'none',
          faceSeed: c,
          spawnBounce: 0,
          moodJump: 0,
        };
      }
      engine.activePiece = {
        shapeId: 'dot',
        cells: [{ r: 0, c: 0 }],
        row: 0,
        col: 0,
        colorId: 'lemon',
        special: 'none',
        specialCellIdx: -1,
        faceSeed: 2,
      };
      engine.hardDrop();
    }

    expect(engine.linesCleared).toBe(LINES_PER_SPEED_LEVEL);
    expect(engine.speedLevel).toBe(2);
    // Clearing 4 consecutive rows also fills Rainbow Fever; once Fever expires, drop speed is faster
    expect(engine.isFeverActive).toBe(true);
    engine.feverRemaining = 0;
    expect(engine.getDropInterval()).toBeLessThan(initialInterval);
  });

  it('triggers special blocks (Star row clear, Bomb 3x3 clear, Snow slow-mo)', () => {
    const onBombPop = vi.fn();
    const onSnowSlow = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'falling', speedPreset: 'fast', randomFn: () => 0.1 },
      { onBombPop, onSnowSlow }
    );

    // Put some blocks on bottom row & drop a Star block onto it
    engine.grid[engine.rows - 1][2] = { colorId: 'grape', special: 'none', faceSeed: 1, spawnBounce: 0, moodJump: 0 };
    engine.grid[engine.rows - 1][5] = { colorId: 'sky', special: 'none', faceSeed: 2, spawnBounce: 0, moodJump: 0 };
    engine.activePiece = {
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      row: 0,
      col: 0,
      colorId: 'rainbow',
      special: 'star',
      specialCellIdx: 0,
      faceSeed: 1,
    };
    engine.hardDrop();
    expect(engine.grid[engine.rows - 1].every((c) => c === null)).toBe(true);

    // Put blocks near (rows-1, 3) and drop a Bomb at col 3
    engine.grid[engine.rows - 1][2] = { colorId: 'mint', special: 'none', faceSeed: 1, spawnBounce: 0, moodJump: 0 };
    engine.grid[engine.rows - 1][4] = { colorId: 'mint', special: 'none', faceSeed: 2, spawnBounce: 0, moodJump: 0 };
    engine.activePiece = {
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      row: 0,
      col: 3,
      colorId: 'strawberry',
      special: 'bomb',
      specialCellIdx: 0,
      faceSeed: 3,
    };
    engine.hardDrop();
    expect(onBombPop).toHaveBeenCalledTimes(1);
    expect(engine.grid[engine.rows - 1][2]).toBeNull();
    expect(engine.grid[engine.rows - 1][3]).toBeNull();
    expect(engine.grid[engine.rows - 1][4]).toBeNull();

    // Drop a Snow block and verify drop interval slows down
    const normalInterval = engine.getDropInterval();
    engine.activePiece = {
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      row: 0,
      col: 1,
      colorId: 'sky',
      special: 'snow',
      specialCellIdx: 0,
      faceSeed: 4,
    };
    engine.hardDrop();
    expect(onSnowSlow).toHaveBeenCalledTimes(1);
    expect(engine.isSnowSlowActive).toBe(true);
    expect(engine.getDropInterval()).toBeGreaterThan(normalInterval);
  });

  it('shows auto-hint after idle and auto-assists cleanly on 2nd hint tap', () => {
    const onHintShown = vi.fn();
    const onHintAssist = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'falling', speedPreset: 'slow', randomFn: () => 0.0 },
      { onHintShown, onHintAssist }
    );

    // Put 7 filled cells on bottom row leaving col 7 open
    for (let c = 0; c < engine.cols - 1; c++) {
      engine.grid[engine.rows - 1][c] = {
        colorId: 'mint',
        special: 'none',
        faceSeed: c,
        spawnBounce: 0,
        moodJump: 0,
      };
    }
    engine.activePiece = {
      shapeId: 'dot',
      cells: [{ r: 0, c: 0 }],
      row: 0,
      col: 0,
      colorId: 'lemon',
      special: 'none',
      specialCellIdx: -1,
      faceSeed: 1,
    };

    // Advance idle timer to trigger auto-hint
    for (let i = 0; i < 60; i++) {
      engine.step(AUTO_HINT_IDLE_SECONDS / 55);
    }
    expect(onHintShown).toHaveBeenCalledWith(true);
    expect(engine.activeHint?.mode).toBe('falling');
    expect(engine.activeHint?.targetCol).toBe(7);

    // 2nd tap on Hint triggers Auto-Assist, sliding & locking into col 7 to clear the row!
    expect(engine.triggerHintAction()).toBe('assisted');
    expect(onHintAssist).toHaveBeenCalledTimes(1);

    for (let i = 0; i < 20; i++) {
      engine.step(0.08);
    }
    expect(engine.linesCleared).toBe(1);
  });

  it('ends falling mode with top_out when spawn area is blocked', () => {
    const onGameOver = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'falling', speedPreset: 'fast', randomFn: () => 0.2 },
      { onGameOver }
    );

    for (let i = 0; i < 60 && !engine.gameOver; i++) {
      engine.hardDrop();
    }

    expect(engine.gameOver).toBe(true);
    expect(engine.endedBy).toBe('top_out');
    expect(onGameOver).toHaveBeenCalledTimes(1);
  });
});

describe('JellyBlocksEngine — Placement Mode (8x8 Block Blast)', () => {
  it('initializes an 8x8 board, 3-piece tray, and strict countdown timer', () => {
    const engine = new JellyBlocksEngine({
      mode: 'placement',
      timerPreset: 60,
      randomFn: () => 0.2,
    });

    expect(engine.rows).toBe(PLACEMENT_ROWS);
    expect(engine.cols).toBe(PLACEMENT_COLS);
    expect(engine.timeRemaining).toBe(60);
    expect(engine.tray.filter((p) => p !== null)).toHaveLength(3);
  });

  it('clears full rows AND columns simultaneously and refills tray after 3 placements', () => {
    const onLineClear = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'placement', timerPreset: 120, randomFn: () => 0.1 },
      { onLineClear }
    );

    // Fill row 3 (except col 3) and col 3 (except row 3)
    for (let c = 0; c < engine.cols; c++) {
      if (c !== 3) {
        engine.grid[3][c] = { colorId: 'sky', special: 'none', faceSeed: c, spawnBounce: 0, moodJump: 0 };
      }
    }
    for (let r = 0; r < engine.rows; r++) {
      if (r !== 3) {
        engine.grid[r][3] = { colorId: 'mint', special: 'none', faceSeed: r, spawnBounce: 0, moodJump: 0 };
      }
    }

    // Place a 1x1 piece at (3, 3) -> clears BOTH row 3 and col 3 at once!
    engine.tray[0] = {
      uid: 99,
      shapeId: 'p_dot',
      cells: [{ r: 0, c: 0 }],
      rows: 1,
      cols: 1,
      colorId: 'lemon',
      special: 'none',
      specialCellIdx: -1,
      faceSeed: 5,
    };

    expect(engine.placeTrayPiece(0, 3, 3)).toBe(true);
    expect(onLineClear).toHaveBeenCalledWith(2, 1);
    expect(engine.linesCleared).toBe(2);
    expect(engine.grid[3].every((c) => c === null)).toBe(true);
    for (let r = 0; r < engine.rows; r++) {
      expect(engine.grid[r][3]).toBeNull();
    }

    // Clear remaining 2 tray slots with 1x1 dots to verify automatic refill
    engine.tray[1] = { ...engine.tray[0]!, uid: 100, shapeId: 'p_dot', cells: [{ r: 0, c: 0 }], rows: 1, cols: 1, colorId: 'sky', special: 'none', specialCellIdx: -1, faceSeed: 6 };
    engine.tray[2] = { ...engine.tray[1]!, uid: 101 };
    expect(engine.placeTrayPiece(1, 0, 0)).toBe(true);
    expect(engine.placeTrayPiece(2, 0, 1)).toBe(true);
    expect(engine.tray.filter((p) => p !== null)).toHaveLength(3);
  });

  it('triggers Rainbow Auto-Rescue when no tray piece fits before time runs out', () => {
    const onAutoRescue = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'placement', timerPreset: 120, randomFn: () => 0.1 },
      { onAutoRescue }
    );

    // Every row and column has at least one hole (and row 0 / col 0 have two holes)
    // so placing a 1x1 at (0,0) clears nothing, and no 2x2 block can fit anywhere.
    for (let r = 0; r < engine.rows; r++) {
      for (let c = 0; c < engine.cols; c++) {
        const isHole = c === (r * 3) % 8 || (r === 0 && c === 3) || (r === 3 && c === 0);
        if (isHole) continue;
        engine.grid[r][c] = { colorId: 'grape', special: 'none', faceSeed: r + c, spawnBounce: 0, moodJump: 0 };
      }
    }

    // Tray has one 1x1 (we place at 0,0) and one 2x2 that won't fit anywhere afterward
    engine.tray = [
      {
        uid: 1,
        shapeId: 'p_dot',
        cells: [{ r: 0, c: 0 }],
        rows: 1,
        cols: 1,
        colorId: 'lemon',
        special: 'none',
        specialCellIdx: -1,
        faceSeed: 1,
      },
      {
        uid: 2,
        shapeId: 'p_O',
        cells: [
          { r: 0, c: 0 },
          { r: 0, c: 1 },
          { r: 1, c: 0 },
          { r: 1, c: 1 },
        ],
        rows: 2,
        cols: 2,
        colorId: 'strawberry',
        special: 'none',
        specialCellIdx: -1,
        faceSeed: 2,
      },
      null,
    ];

    expect(engine.placeTrayPiece(0, 0, 0)).toBe(true);
    expect(onAutoRescue).toHaveBeenCalledTimes(1);
    expect(engine.gameOver).toBe(false);
    expect(engine.hasAnyValidPlacementMove()).toBe(true);
  });

  it('strictly ends when countdown timer hits zero and supports 2-step Hint auto-assist', () => {
    const onGameOver = vi.fn();
    const engine = new JellyBlocksEngine(
      { mode: 'placement', timerPreset: 60, randomFn: () => 0.1 },
      { onGameOver }
    );

    // 1st hint tap shows hint; 2nd hint tap flies piece onto board
    expect(engine.triggerHintAction()).toBe('shown');
    expect(engine.activeHint?.mode).toBe('placement');
    expect(engine.triggerHintAction()).toBe('assisted');
    expect(engine.flyingAssist).not.toBeNull();

    // Complete flying assist animation
    for (let i = 0; i < 6; i++) engine.step(0.08);
    expect(engine.flyingAssist).toBeNull();
    expect(engine.score).toBeGreaterThan(0);

    // Strict timer: never exceeds 60s, runs down to 0 and triggers time_up
    for (let i = 0; i < 700 && !engine.gameOver; i++) {
      engine.step(0.1);
    }
    expect(engine.timeRemaining).toBe(0);
    expect(engine.gameOver).toBe(true);
    expect(engine.endedBy).toBe('time_up');
    expect(onGameOver).toHaveBeenCalledTimes(1);
  });

  it('computes 0 to 3 stars per mode accurately', () => {
    expect(computeStarsForScore('falling', 100)).toBe(0);
    expect(computeStarsForScore('falling', 250)).toBe(1);
    expect(computeStarsForScore('falling', 700)).toBe(2);
    expect(computeStarsForScore('falling', 1400)).toBe(3);

    expect(computeStarsForScore('placement', 100)).toBe(0);
    expect(computeStarsForScore('placement', 250)).toBe(1);
    expect(computeStarsForScore('placement', 650)).toBe(2);
    expect(computeStarsForScore('placement', 1250)).toBe(3);
  });

  it('never includes 1-block or 2-block shapes in regular falling or placement pools', () => {
    for (const shape of FALLING_SHAPES) {
      expect(shape.cells.length).toBeGreaterThanOrEqual(3);
    }
    for (const shape of PLACEMENT_SHAPES) {
      expect(shape.cells.length).toBeGreaterThanOrEqual(3);
    }
  });
});
