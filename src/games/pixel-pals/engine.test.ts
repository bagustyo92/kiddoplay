import { describe, expect, it } from 'vitest';
import {
  IDLE_HINT_DELAY,
  createPixelGame,
  exportSnapshot,
  getGameResult,
  interactCell,
  isHintActive,
  mirrorCellIndex,
  selectColor,
  stepGame,
  tapPowerUpSlot,
  triggerMagnifier,
} from './engine';
import { LEVELS, getLevel } from './levels';
import { ALL_PICTURES, getPicture, hasPicture } from './pictures';
import { COMBO_METER_TARGET, comboMultiplier } from './scoring';
import type { LevelDef, PictureDef } from './types';

const SAMPLE_CLASSIC: PictureDef = {
  id: 'test-classic',
  name: 'Test Classic',
  palette: { A: '#FF4444', B: '#44AAFF', C: '#FFD93D' },
  rows: [
    'AAAA',
    'ABBA',
    'ACCA',
    'BBBB',
  ],
  alive: { motion: 'bounce' },
};

const SAMPLE_MIRROR: PictureDef = {
  id: 'test-mirror',
  name: 'Test Mirror',
  palette: { A: '#FF4444', B: '#44AAFF' },
  rows: [
    'ABBA',
    'BAAB',
    'AAAA',
    'BBBB',
  ],
  alive: { motion: 'wiggle' },
};

const SAMPLE_LAYER: PictureDef = {
  id: 'test-layer',
  name: 'Test Layer',
  palette: { A: '#88DDFF', B: '#FF88AA', C: '#333333' },
  rows: [
    'AAAA',
    'AAAA',
    'AAAA',
    'AAAA',
  ],
  layer: [
    '....',
    '.BB.',
    '.CC.',
    '....',
  ],
  alive: { motion: 'pulse' },
};

function makeLevel(overrides: Partial<LevelDef> = {}): LevelDef {
  return {
    levelId: 99,
    worldId: 1,
    index: 1,
    pictureId: 'test',
    twists: ['classic'],
    isBoss: false,
    sparkleCount: 0,
    ...overrides,
  };
}

function solvePicture(
  level: LevelDef,
  picture: PictureDef,
  opts: {
    mistakeEvery?: number;
    magnifiers?: number;
    elapsedRatio?: number;
  } = {}
) {
  const state = createPixelGame(level, picture);
  let stepCount = 0;

  while (state.phase === 'playing') {
    const color = state.stageColors.find((c) => state.remaining[c] > 0);
    if (color === undefined) break;
    selectColor(state, color);

    const maxX = state.mirror ? Math.ceil(state.cols / 2) : state.cols;
    for (let y = 0; y < state.rows && state.phase === 'playing'; y++) {
      for (let x = 0; x < maxX && state.phase === 'playing'; x++) {
        const idx = y * state.cols + x;
        if (state.target[idx] !== color || state.painted[idx]) continue;

        if (opts.mistakeEvery && stepCount > 0 && stepCount % opts.mistakeEvery === 0) {
          // Find a cell of a different color to tap as a mistake
          const wrongIdx = Array.from(state.target).findIndex(
            (c, i) =>
              c >= 0 &&
              c !== color &&
              !state.painted[i] &&
              (!state.mirror || i % state.cols < maxX)
          );
          if (wrongIdx >= 0) {
            interactCell(state, wrongIdx % state.cols, Math.floor(wrongIdx / state.cols), 'tap');
          }
        }
        interactCell(state, x, y, 'tap');
        stepCount++;
      }
    }
  }

  for (let m = 0; m < (opts.magnifiers ?? 0); m++) {
    state.magnifierUses += 1;
  }
  const baseResult = getGameResult(state);
  if (opts.elapsedRatio !== undefined) {
    state.elapsed = baseResult.parTime * opts.elapsedRatio;
  }
  return { state, result: getGameResult(state) };
}

describe('Pixel Pals engine', () => {
  it('paints matching cells, skips wrong cells on drag, penalizes wrong tap', () => {
    const state = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    expect(state.selectedColor).toBe(0); // 'A'

    // Correct tap on (0,0) = A
    const ev1 = interactCell(state, 0, 0, 'tap');
    expect(ev1.some((e) => e.type === 'paint')).toBe(true);
    expect(state.painted[0]).toBe(1);
    expect(state.streak).toBe(1);
    expect(state.mistakes).toBe(0);

    // Drag over wrong cell (1,1) = B -> skipped silently, no mistake, streak intact
    const ev2 = interactCell(state, 1, 1, 'drag');
    expect(ev2).toEqual([]);
    expect(state.painted[5]).toBe(0);
    expect(state.streak).toBe(1);
    expect(state.mistakes).toBe(0);

    // Tap on wrong cell (1,1) = B -> wrong event, streak reset, mistake++
    const ev3 = interactCell(state, 1, 1, 'tap');
    expect(ev3).toEqual([{ type: 'wrong', cell: 5 }]);
    expect(state.painted[5]).toBe(0);
    expect(state.streak).toBe(0);
    expect(state.mistakes).toBe(1);
  });

  it('awards Color Clear bonus when finishing a color and advances combo multipliers', () => {
    expect(comboMultiplier(9)).toBe(1);
    expect(comboMultiplier(10)).toBe(2);
    expect(comboMultiplier(25)).toBe(3);

    const state = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    selectColor(state, 2); // 'C' has 2 cells: (1,2) and (2,2)
    interactCell(state, 1, 2, 'tap');
    const ev = interactCell(state, 2, 2, 'tap');
    expect(ev.some((e) => e.type === 'color_clear' && e.colorIndex === 2)).toBe(true);
    expect(state.colorClearPoints).toBe(50);
  });

  it('Mirror twist paints left half and mirrors to right, ignoring direct right-half taps', () => {
    const level = makeLevel({ twists: ['mirror'] });
    const state = createPixelGame(level, SAMPLE_MIRROR);
    expect(state.mirror).toBe(true);
    expect(state.actionCells).toBe(8);
    expect(state.totalCells).toBe(16);

    // Touching right half (3, 0) should be ignored with no mistake
    selectColor(state, 1);
    const ignored = interactCell(state, 3, 0, 'tap');
    expect(ignored).toEqual([]);
    expect(state.mistakes).toBe(0);

    // Painting left half (0, 0) = A mirrors to (3, 0)
    selectColor(state, 0);
    const ev = interactCell(state, 0, 0, 'tap');
    expect(state.painted[0]).toBe(1);
    expect(state.painted[mirrorCellIndex(0, 4)]).toBe(1);
    expect(ev.some((e) => e.type === 'paint' && e.source === 'mirror')).toBe(true);
    expect(state.paintedCount).toBe(2);
  });

  it('Mystery twist stays hidden until 50% painted, then emits mystery_reveal once', () => {
    const level = makeLevel({ twists: ['mystery'] });
    const state = createPixelGame(level, SAMPLE_CLASSIC);
    expect(state.mysteryRevealed).toBe(false);

    let reveals = 0;
    for (const color of state.stageColors) {
      selectColor(state, color);
      for (let i = 0; i < state.target.length; i++) {
        if (state.target[i] !== color) continue;
        const ev = interactCell(state, i % state.cols, Math.floor(i / state.cols), 'tap');
        if (ev.some((e) => e.type === 'mystery_reveal')) reveals++;
      }
    }
    expect(reveals).toBe(1);
    expect(state.mysteryRevealed).toBe(true);
    expect(state.phase).toBe('complete');
  });

  it('Layer Reveal transitions from Stage 1 to Stage 2 and preserves Stage 1 underneath', () => {
    const level = makeLevel({ twists: ['layer'] });
    const state = createPixelGame(level, SAMPLE_LAYER);
    expect(state.hasLayer).toBe(true);
    expect(state.stage).toBe(1);
    expect(state.stageColors).toEqual([0]); // only 'A' in stage 1
    expect(state.totalCells).toBe(20); // 16 base + 4 overlay

    let stageCompleted = false;
    for (let i = 0; i < 16; i++) {
      const ev = interactCell(state, i % 4, Math.floor(i / 4), 'tap');
      if (ev.some((e) => e.type === 'stage_complete')) stageCompleted = true;
    }
    expect(stageCompleted).toBe(true);
    expect(state.stage).toBe(2);
    expect(state.phase).toBe('playing');
    expect(state.stageColors).toEqual([1, 2]); // 'B' and 'C'
    // Non-overlay cells keep their base color in underColor
    expect(state.underColor[0]).toBe(0);
    // Overlay cells (1,1), (2,1), (1,2), (2,2) are unpainted for stage 2
    expect(state.painted[5]).toBe(0);
    expect(state.painted[0]).toBe(1);

    // Finish stage 2
    selectColor(state, 1);
    interactCell(state, 1, 1, 'tap');
    interactCell(state, 2, 1, 'tap');
    selectColor(state, 2);
    interactCell(state, 1, 2, 'tap');
    const finalEv = interactCell(state, 2, 2, 'tap');
    expect(finalEv.some((e) => e.type === 'complete')).toBe(true);
    expect(state.phase).toBe('complete');
  });

  it('Sparkle Hunt awards +100 per hidden sparkle cell', () => {
    const level = makeLevel({ twists: ['sparkle'], sparkleCount: 3 });
    const { state } = solvePicture(level, SAMPLE_CLASSIC);
    expect(state.sparkleCells.size).toBe(3);
    expect(state.sparkleFound.size).toBe(3);
    expect(state.sparklePoints).toBe(300);
  });

  it('Power-ups: Bucket, Row Roller, Paint Bomb, Rainbow Burst all paint correctly and award points', () => {
    // Bucket fills connected region of same color
    const s1 = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    s1.powerUps = ['bucket'];
    tapPowerUpSlot(s1, 0);
    expect(s1.armedPowerUp).toBe(0);
    const evBucket = interactCell(s1, 0, 0, 'tap');
    expect(evBucket.some((e) => e.type === 'powerup_use' && e.kind === 'bucket')).toBe(true);
    expect(s1.powerUps).toEqual([]);
    // Top row + side A's are all 4-connected (8 'A' cells)
    expect(s1.remaining[0]).toBe(0);
    expect(s1.cellPoints).toBe(80);

    // Row Roller fills matching cells in row
    const s2 = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    selectColor(s2, 1); // 'B'
    s2.powerUps = ['row'];
    tapPowerUpSlot(s2, 0);
    const evRow = interactCell(s2, 0, 3, 'tap'); // row 3 is 'BBBB'
    expect(evRow.some((e) => e.type === 'powerup_use' && e.kind === 'row')).toBe(true);
    expect(s2.painted[12]).toBe(1);
    expect(s2.painted[15]).toBe(1);

    // Paint Bomb fills 3x3 with each cell's true color
    const s3 = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    s3.powerUps = ['bomb'];
    tapPowerUpSlot(s3, 0);
    const evBomb = interactCell(s3, 1, 1, 'tap');
    expect(evBomb.some((e) => e.type === 'powerup_use' && e.kind === 'bomb')).toBe(true);
    expect(s3.paintedCount).toBe(9);

    // Rainbow Burst finishes 1 remaining color immediately on slot tap
    const s4 = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    s4.powerUps = ['rainbow'];
    const evRain = tapPowerUpSlot(s4, 0);
    expect(evRain.some((e) => e.type === 'powerup_use' && e.kind === 'rainbow')).toBe(true);
    expect(evRain.some((e) => e.type === 'color_clear')).toBe(true);
    expect(s4.powerUps).toEqual([]);
  });

  it('earns a power-up after COMBO_METER_TARGET correct cells', () => {
    const big: PictureDef = {
      id: 'big',
      name: 'Big',
      palette: { A: '#FF0000', B: '#00AAFF' },
      rows: Array.from({ length: 6 }, () => 'AAABBB'),
      alive: { motion: 'bounce' },
    };
    const state = createPixelGame(makeLevel(), big);
    let gained = 0;
    for (const color of [0, 1]) {
      selectColor(state, color);
      for (let i = 0; i < 36; i++) {
        if (state.target[i] !== color) continue;
        const ev = interactCell(state, i % 6, Math.floor(i / 6), 'tap');
        if (ev.some((e) => e.type === 'powerup_gain')) gained++;
      }
    }
    expect(COMBO_METER_TARGET).toBe(30);
    expect(gained).toBe(1);
    expect(state.powerUps.length).toBe(1);
  });

  it('activates auto-hint after IDLE_HINT_DELAY and magnifier on demand', () => {
    const state = createPixelGame(makeLevel(), SAMPLE_CLASSIC);
    expect(isHintActive(state, true)).toBe(false);
    stepGame(state, IDLE_HINT_DELAY + 0.1);
    // Clamped dt per step -> step repeatedly
    for (let i = 0; i < 40; i++) stepGame(state, 0.25);
    expect(isHintActive(state, true)).toBe(true);
    expect(isHintActive(state, false)).toBe(false);

    state.idleTime = 0;
    triggerMagnifier(state);
    expect(state.magnifierUses).toBe(1);
    expect(isHintActive(state, false)).toBe(true);
  });

  it('round-trips snapshot cleanly mid-picture', () => {
    const level = makeLevel({ twists: ['sparkle'], sparkleCount: 2 });
    const s1 = createPixelGame(level, SAMPLE_CLASSIC);
    selectColor(s1, 0);
    interactCell(s1, 0, 0, 'tap');
    interactCell(s1, 1, 0, 'tap');
    interactCell(s1, 1, 1, 'tap'); // mistake
    stepGame(s1, 0.2);

    const snap = exportSnapshot(s1);
    const s2 = createPixelGame(level, SAMPLE_CLASSIC, snap);
    expect(s2.paintedCount).toBe(s1.paintedCount);
    expect(s2.cellPoints).toBe(s1.cellPoints);
    expect(s2.mistakes).toBe(s1.mistakes);
    expect(s2.streak).toBe(s1.streak);
    expect(s2.remaining).toEqual(s1.remaining);
  });

  it('validates scoring star bands across all authored levels (perfect=3★, casual=2★, sloppy=1★)', () => {
    const authoredLevels = LEVELS.filter((l) => hasPicture(l.pictureId));
    expect(authoredLevels.length).toBeGreaterThan(0);

    for (const lvl of authoredLevels) {
      const pic = getPicture(lvl.pictureId);

      // Perfect focused run (~45% of par time, 0 mistakes) -> must earn 3 stars
      const perfect = solvePicture(lvl, pic, { elapsedRatio: 0.45 });
      expect(perfect.result.stars, `${lvl.pictureId} perfect`).toBe(3);

      // Casual run (~4 mistakes spaced across the picture, ~85% par time, 1 magnifier) -> >= 2 stars
      const casualGap = Math.max(15, Math.floor(perfect.state.actionCells / 4));
      const casual = solvePicture(lvl, pic, {
        mistakeEvery: casualGap,
        magnifiers: 1,
        elapsedRatio: 0.85,
      });
      expect(casual.result.stars, `${lvl.pictureId} casual`).toBeGreaterThanOrEqual(2);

      // Sloppy run (frequent mistakes every 4 actions, 3 magnifiers, over par time) -> 1 star
      const sloppy = solvePicture(lvl, pic, {
        mistakeEvery: 4,
        magnifiers: 3,
        elapsedRatio: 1.5,
      });
      expect(sloppy.result.stars, `${lvl.pictureId} sloppy`).toBe(1);
    }
  });

  it('has 36 levels across 6 worlds with bosses at index 6', () => {
    expect(LEVELS.length).toBe(36);
    expect(getLevel(6).isBoss).toBe(true);
    expect(getLevel(36).worldId).toBe(6);
    expect(ALL_PICTURES.length).toBeGreaterThanOrEqual(1);
  });
});
