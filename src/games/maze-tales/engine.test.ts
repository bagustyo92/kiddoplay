import { describe, expect, it } from 'vitest';
import { CHAPTER_THEMES, EPISODES, TOTAL_MAZE_LEVELS } from './chapters';
import {
  AUTO_HINT_IDLE_SECONDS,
  INTRO_DURATION,
  OUTRO_DURATION,
  createMazeRuntime,
  getActivatedBridgesMask,
  getPlayerCell,
  getUnlockedGatesMask,
  setTapTarget,
  skipIntroCutscene,
  stepMazeEngine,
  triggerGuideButterfly,
} from './engine';
import { findOptimalPath, generateMaze, verifyMazeSolvable } from './generator';

describe('Maze Tales — 40 Episodes & Solvability', () => {
  it('defines 8 chapters and 40 distinct episodic levels', () => {
    expect(CHAPTER_THEMES).toHaveLength(8);
    expect(EPISODES).toHaveLength(TOTAL_MAZE_LEVELS);
    expect(TOTAL_MAZE_LEVELS).toBe(40);

    const seenIds = new Set(EPISODES.map((e) => e.levelId));
    expect(seenIds.size).toBe(40);
  });

  it('guarantees 100% solvability for every single one of the 40 curated episodes (portrait, landscape, compact, and shuffled)', () => {
    for (const ep of EPISODES) {
      // Curated portrait seed
      const mPortrait = generateMaze({ episode: ep, shuffleNonce: 0, compactMazes: false, landscape: false });
      expect(verifyMazeSolvable(mPortrait), `Episode ${ep.levelId} portrait`).toBe(true);

      // Landscape orientation
      const mLandscape = generateMaze({ episode: ep, shuffleNonce: 0, compactMazes: false, landscape: true });
      expect(verifyMazeSolvable(mLandscape), `Episode ${ep.levelId} landscape`).toBe(true);

      // Toddler compact mode (max 7x7)
      const mCompact = generateMaze({ episode: ep, shuffleNonce: 0, compactMazes: true, landscape: false });
      expect(mCompact.cols).toBeLessThanOrEqual(7);
      expect(mCompact.rows).toBeLessThanOrEqual(7);
      expect(verifyMazeSolvable(mCompact), `Episode ${ep.levelId} compact`).toBe(true);

      // Shuffled replay seed
      const mShuffled = generateMaze({ episode: ep, shuffleNonce: 3, compactMazes: false, landscape: false });
      expect(verifyMazeSolvable(mShuffled), `Episode ${ep.levelId} shuffled`).toBe(true);
    }
  });
});

describe('Maze Tales — Engine Simulation & Mechanics', () => {
  it('transitions cleanly through intro cutscene -> playing -> outro -> victory', () => {
    const state = createMazeRuntime({
      profileId: 'dino',
      hatId: 'none',
      episode: EPISODES[0],
      toddlerAssist: true,
      compactMazes: false,
    });
    expect(state.phase).toBe('intro');
    expect(state.cameraZoom).toBe(0);

    // Advance partway through intro (dt clamped to 0.05s per frame)
    for (let i = 0; i < 20; i++) {
      stepMazeEngine(state, 0.05, { dragTarget: null, dirInput: null });
    }
    expect(state.phase).toBe('intro');

    // Finish intro automatically
    const remainingFrames = Math.ceil((INTRO_DURATION - 1.0) / 0.05) + 5;
    for (let i = 0; i < remainingFrames; i++) {
      stepMazeEngine(state, 0.05, { dragTarget: null, dirInput: null });
    }
    expect(state.phase).toBe('playing');
    expect(state.cameraZoom).toBe(1);

    // Move hero directly onto goal to trigger outro
    state.playerX = state.maze.goal.c + 0.5;
    state.playerY = state.maze.goal.r + 0.5;
    const finishEvents = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(state.phase).toBe('outro');
    expect(finishEvents.some((e) => e.type === 'episode_complete')).toBe(true);
    expect(state.starsEarned).toBeGreaterThanOrEqual(1);

    // Advance through outro into victory
    const outroFrames = Math.ceil(OUTRO_DURATION / 0.05) + 5;
    for (let i = 0; i < outroFrames; i++) {
      stepMazeEngine(state, 0.05, { dragTarget: null, dirInput: null });
    }
    expect(state.phase).toBe('victory');
  });

  it('allows skipping intro immediately on tap', () => {
    const state = createMazeRuntime({
      profileId: 'bunny',
      hatId: 'carrot-crown',
      episode: EPISODES[0],
      toddlerAssist: true,
      compactMazes: false,
    });
    const events: ReturnType<typeof stepMazeEngine> = [];
    skipIntroCutscene(state, events);
    expect(state.phase).toBe('playing');
    expect(state.cameraZoom).toBe(1);
    expect(events.some((e) => e.type === 'phase_change' && e.phase === 'playing')).toBe(true);
  });

  it('unlocks matching Key Gate and Switch Bridge when hero picks up key/switch', () => {
    // Episode 29 (Ch 6 Ep 4) has both keyGate and switchBridge
    const ep = EPISODES.find((e) => e.levelId === 29)!;
    const state = createMazeRuntime({
      profileId: 'fox',
      hatId: 'none',
      episode: ep,
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });

    expect(state.maze.keyGates.length).toBeGreaterThanOrEqual(1);
    expect(state.maze.switchBridges.length).toBeGreaterThanOrEqual(1);
    expect(getUnlockedGatesMask(state)).toBe(0);
    expect(getActivatedBridgesMask(state)).toBe(0);

    // Step onto key cell
    const keyCell = state.maze.keyGates[0].keyCell;
    state.playerX = keyCell.c + 0.5;
    state.playerY = keyCell.r + 0.5;
    const keyEvents = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(state.maze.keyGates[0].unlocked).toBe(true);
    expect(getUnlockedGatesMask(state)).toBe(1);
    expect(keyEvents.some((e) => e.type === 'key_gate_open')).toBe(true);
    expect(state.beams.length).toBeGreaterThanOrEqual(1);

    // Step onto switch cell
    const swCell = state.maze.switchBridges[0].switchCell;
    state.playerX = swCell.c + 0.5;
    state.playerY = swCell.r + 0.5;
    const swEvents = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(state.maze.switchBridges[0].activated).toBe(true);
    expect(getActivatedBridgesMask(state)).toBe(1);
    expect(swEvents.some((e) => e.type === 'switch_bridge_open')).toBe(true);
  });

  it('warps hero through Color Portals with cooldown so it never ping-pongs', () => {
    const ep = EPISODES.find((e) => e.levelId === 11)!; // Ch 3 Ep 1 has portal
    const state = createMazeRuntime({
      profileId: 'dino',
      hatId: 'none',
      episode: ep,
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });
    expect(state.maze.portals.length).toBeGreaterThanOrEqual(1);
    const p = state.maze.portals[0];

    state.playerX = p.a.c + 0.5;
    state.playerY = p.a.r + 0.5;
    const ev1 = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(ev1.some((e) => e.type === 'portal_warp')).toBe(true);
    expect(getPlayerCell(state)).toEqual(p.b);

    // Immediate next frame does NOT bounce back to p.a
    const ev2 = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(ev2.some((e) => e.type === 'portal_warp')).toBe(false);
    expect(getPlayerCell(state)).toEqual(p.b);
  });

  it('requires collecting story item before finishing and awards 3 stars when all bonuses collected', () => {
    const ep = EPISODES.find((e) => e.levelId === 3)!; // Ch 1 Ep 3 has requiredItem
    const state = createMazeRuntime({
      profileId: 'bunny',
      hatId: 'none',
      episode: ep,
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });
    expect(state.maze.requiredItem).not.toBeNull();

    // Touch goal without required item -> nudge + butterfly hint, stays playing
    state.playerX = state.maze.goal.c + 0.5;
    state.playerY = state.maze.goal.r + 0.5;
    const nudgeEv = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(state.phase).toBe('playing');
    expect(nudgeEv.some((e) => e.type === 'goal_locked_nudge')).toBe(true);
    expect(state.butterfly.active).toBe(true);

    // Collect all bonuses and required item
    for (const b of state.maze.bonuses) {
      state.playerX = b.cell.c + 0.5;
      state.playerY = b.cell.r + 0.5;
      stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    }
    const req = state.maze.requiredItem!;
    state.playerX = req.cell.c + 0.5;
    state.playerY = req.cell.r + 0.5;
    stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(req.collected).toBe(true);

    // Now reach goal -> 3 stars!
    state.playerX = state.maze.goal.c + 0.5;
    state.playerY = state.maze.goal.r + 0.5;
    stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(state.phase).toBe('outro');
    expect(state.starsEarned).toBe(3);
  });

  it('auto-peeks Guide Butterfly after idle threshold when Toddler Assist is ON, and walks Tap-to-Go paths', () => {
    const state = createMazeRuntime({
      profileId: 'dino',
      hatId: 'none',
      episode: EPISODES[0],
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });

    // Simulate idle for AUTO_HINT_IDLE_SECONDS
    let appeared = false;
    for (let i = 0; i < 300; i++) {
      const evs = stepMazeEngine(state, 0.05, { dragTarget: null, dirInput: null });
      if (evs.some((e) => e.type === 'hint_appear' && e.auto)) {
        appeared = true;
        break;
      }
    }
    expect(state.idleTimer).toBeLessThan(AUTO_HINT_IDLE_SECONDS);
    expect(appeared).toBe(true);
    expect(state.butterfly.active).toBe(true);

    // Manual trigger returns optimal path
    const opt = findOptimalPath(state.maze, getPlayerCell(state), 0, 0, true);
    expect(opt).not.toBeNull();
    const target = opt![Math.min(2, opt!.length - 1)];
    expect(setTapTarget(state, target)).toBe(true);
    for (let i = 0; i < 80; i++) {
      stepMazeEngine(state, 0.04, { dragTarget: null, dirInput: null });
    }
    expect(getPlayerCell(state)).toEqual(target);
  });

  it('permanently reveals lantern fog cells and expands glow on firefly pickup', () => {
    const ep = EPISODES.find((e) => e.levelId === 26)!; // Ch 6 Ep 1 lanternFog
    const state = createMazeRuntime({
      profileId: 'fox',
      hatId: 'none',
      episode: ep,
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });
    expect(state.maze.lanternFog).toBe(true);
    const initialRadius = state.lanternRadius;
    const initialLitCount = state.litCells.size;
    expect(initialLitCount).toBeGreaterThan(0);

    expect(state.maze.fireflies.length).toBeGreaterThan(0);
    const ff = state.maze.fireflies[0];
    state.playerX = ff.cell.c + 0.5;
    state.playerY = ff.cell.r + 0.5;
    const ev = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(ev.some((e) => e.type === 'firefly_catch')).toBe(true);
    expect(state.lanternRadius).toBeGreaterThan(initialRadius);
    expect(state.litCells.size).toBeGreaterThanOrEqual(initialLitCount);
  });

  it('spawns chasers & Rainbow Power Stars across all 40 episodes (Ep 1 wanderer -> Ep 5 mini-boss) and respects Peaceful Mode', () => {
    for (const ep of EPISODES) {
      const m = generateMaze({ episode: ep });
      expect(m.chasers.length, `Episode ${ep.levelId} chasers`).toBeGreaterThanOrEqual(1);
      expect(m.powerStars.length, `Episode ${ep.levelId} powerStars`).toBeGreaterThanOrEqual(1);
      if (ep.episodeNum === 1) {
        expect(m.chasers[0].role).toBe('wanderer');
      }
      if (ep.episodeNum === 5) {
        expect(m.chasers.some((c) => c.role === 'boss')).toBe(true);
      }
    }

    const peaceful = createMazeRuntime({
      profileId: 'dino',
      hatId: 'none',
      episode: EPISODES[0],
      toddlerAssist: true,
      compactMazes: false,
      peacefulMode: true,
      skipIntro: true,
    });
    expect(peaceful.maze.chasers).toHaveLength(0);
    expect(peaceful.maze.powerStars).toHaveLength(0);
  });

  it('returns hero to Start on catch while preserving all unlocked keys, gates, and collected stars', () => {
    const ep = EPISODES.find((e) => e.levelId === 13)!; // Ch 3 Ep 3 has keyGate + chasers
    const state = createMazeRuntime({
      profileId: 'dino',
      hatId: 'none',
      episode: ep,
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });

    const manualEv: ReturnType<typeof stepMazeEngine> = [];
    expect(triggerGuideButterfly(state, manualEv, false)).toBe(true);
    expect(manualEv.some((e) => e.type === 'hint_appear' && !e.auto)).toBe(true);

    // Collect 1 bonus & unlock the key gate first
    const bonus = state.maze.bonuses[0];
    state.playerX = bonus.cell.c + 0.5;
    state.playerY = bonus.cell.r + 0.5;
    stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(bonus.collected).toBe(true);

    const kg = state.maze.keyGates[0];
    state.playerX = kg.keyCell.c + 0.5;
    state.playerY = kg.keyCell.r + 0.5;
    stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(kg.unlocked).toBe(true);

    // Wake chaser past grace period & trigger catch
    const ch = state.maze.chasers[0];
    ch.graceTimer = 0;
    state.playerX = ch.x;
    state.playerY = ch.y;
    const catchEv = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(catchEv.some((e) => e.type === 'caught_reset')).toBe(true);
    expect(state.phase).toBe('playing'); // Classic Arcade reset, zero Game Over!
    expect(getPlayerCell(state)).toEqual(state.maze.start);
    expect(state.invulnTimer).toBeGreaterThan(1.5);
    // All progress strictly preserved!
    expect(bonus.collected).toBe(true);
    expect(kg.unlocked).toBe(true);
    // Chaser safely reset to its home cell with grace timer (no spawn-camping!)
    expect(Math.floor(ch.x)).toBe(ch.homeCell.c);
    expect(Math.floor(ch.y)).toBe(ch.homeCell.r);
    expect(ch.graceTimer).toBeGreaterThan(1.0);
  });

  it('activates Rainbow Power Star (fleeing scared critters) and pops them into napping on touch', () => {
    const state = createMazeRuntime({
      profileId: 'bunny',
      hatId: 'none',
      episode: EPISODES[1], // Ch 1 Ep 2 has direct chaser + power star
      toddlerAssist: true,
      compactMazes: false,
      skipIntro: true,
    });
    const ps = state.maze.powerStars[0];
    const ch = state.maze.chasers[0];
    ch.graceTimer = 0;

    // Pick up Rainbow Power Star
    state.playerX = ps.cell.c + 0.5;
    state.playerY = ps.cell.r + 0.5;
    const powerEv = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(powerEv.some((e) => e.type === 'rainbow_power_start')).toBe(true);
    expect(ps.collected).toBe(true);
    expect(state.rainbowTimer).toBeGreaterThan(6.5); // 7.0s in Toddler Assist!
    expect(ch.mode).toBe('flee');

    // Touch fleeing critter -> POP into napping at homeCell!
    state.playerX = ch.x;
    state.playerY = ch.y;
    const popEv = stepMazeEngine(state, 0.02, { dragTarget: null, dirInput: null });
    expect(popEv.some((e) => e.type === 'chaser_pop')).toBe(true);
    expect(ch.mode).toBe('napping');
    expect(ch.napTimer).toBeGreaterThan(4.5);
  });
});
