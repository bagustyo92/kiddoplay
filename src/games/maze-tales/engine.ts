import type { ProfileId } from '../../core/types';
import { getChapterTheme } from './chapters';
import {
  ALL_DIRECTIONS,
  DIR_DELTA,
  canTraverseEdge,
  cellKey,
  findOptimalPath,
  findWalkablePath,
  generateMaze,
  manhattan,
  sameCell,
} from './generator';
import type {
  CellCoord,
  Direction,
  EpisodeConfig,
  GateColor,
  MazeChaser,
  MazeEvent,
  MazeRuntimeState,
} from './types';

export const INTRO_DURATION = 3.5;
export const OUTRO_DURATION = 2.6;
export const AUTO_HINT_IDLE_SECONDS = 12.0;

const BASE_SPEED = 4.15; // cells per second
const ICE_SPEED = 6.4;
const BOOST_SPEED = 6.6;
const SYRUP_MULT = 0.56;

const GATE_HEX: Record<GateColor, string> = {
  gold: '#FFD93D',
  coral: '#FF6B8A',
  aqua: '#38BDF8',
  violet: '#C084FC',
};

export interface CreateEngineOptions {
  profileId: ProfileId;
  hatId: string;
  episode: EpisodeConfig;
  toddlerAssist: boolean;
  compactMazes: boolean;
  peacefulMode?: boolean;
  landscape?: boolean;
  shuffleNonce?: number;
  skipIntro?: boolean;
}

export interface EngineInput {
  /** Active finger drag point in continuous cell coordinates (null if not dragging) */
  dragTarget: { x: number; y: number } | null;
  /** Held directional input from D-Pad or keyboard arrows/WASD */
  dirInput: Direction | null;
}

export function getUnlockedGatesMask(state: MazeRuntimeState): number {
  let mask = 0;
  for (let i = 0; i < state.maze.keyGates.length; i++) {
    if (state.maze.keyGates[i].unlocked) mask |= 1 << i;
  }
  return mask;
}

export function getActivatedBridgesMask(state: MazeRuntimeState): number {
  let mask = 0;
  for (let i = 0; i < state.maze.switchBridges.length; i++) {
    if (state.maze.switchBridges[i].activated) mask |= 1 << i;
  }
  return mask;
}

function revealLanternAround(state: MazeRuntimeState, cx: number, cy: number): void {
  if (!state.maze.lanternFog) return;
  const r2 = state.lanternRadius * state.lanternRadius;
  const minC = Math.max(0, Math.floor(cx - state.lanternRadius));
  const maxC = Math.min(state.maze.cols - 1, Math.ceil(cx + state.lanternRadius));
  const minR = Math.max(0, Math.floor(cy - state.lanternRadius));
  const maxR = Math.min(state.maze.rows - 1, Math.ceil(cy + state.lanternRadius));
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const dx = c + 0.5 - cx;
      const dy = r + 0.5 - cy;
      if (dx * dx + dy * dy <= r2) {
        state.litCells.add(cellKey(c, r));
      }
    }
  }
}

export function createMazeRuntime(opts: CreateEngineOptions): MazeRuntimeState {
  const theme = getChapterTheme(opts.episode.chapterId);
  const peacefulMode = Boolean(opts.peacefulMode);
  const maze = generateMaze({
    episode: opts.episode,
    shuffleNonce: opts.shuffleNonce ?? 0,
    compactMazes: opts.compactMazes,
    landscape: opts.landscape ?? false,
    peacefulMode,
  });

  const startX = maze.start.c + 0.5;
  const startY = maze.start.r + 0.5;
  const skipIntro = Boolean(opts.skipIntro);

  const state: MazeRuntimeState = {
    profileId: opts.profileId,
    hatId: opts.hatId,
    episode: opts.episode,
    theme,
    maze,
    phase: skipIntro ? 'playing' : 'intro',
    phaseTime: 0,
    elapsed: 0,
    cameraZoom: skipIntro ? 1 : 0,
    playerX: startX,
    playerY: startY,
    facing: 'right',
    walkCycle: 0,
    isMoving: false,
    slidingDir: null,
    boostTimer: 0,
    rainbowTimer: 0,
    rainbowMaxDuration: opts.toddlerAssist ? 7.0 : 5.2,
    caughtFlashTimer: 0,
    portalCooldown: 0,
    invulnTimer: 0,
    boingTimer: 0,
    goalNudgeTimer: 0,
    chaserThreat: false,
    tapQueue: [],
    visitedCells: new Set<string>([cellKey(maze.start.c, maze.start.r)]),
    footprints: [],
    dimmedDeadEnds: new Set<string>(),
    litCells: new Set<string>(),
    lanternRadius: 2.35,
    idleTimer: 0,
    butterfly: {
      active: false,
      autoPeek: false,
      path: [],
      x: startX,
      y: startY,
      pathIndex: 0,
      timer: 0,
    },
    beams: [],
    bursts: [],
    starsEarned: 0,
    nearGoal: false,
    toddlerAssist: opts.toddlerAssist,
    compactMazes: opts.compactMazes,
    peacefulMode,
  };

  revealLanternAround(state, startX, startY);
  return state;
}

export function skipIntroCutscene(state: MazeRuntimeState, events: MazeEvent[]): void {
  if (state.phase !== 'intro') return;
  state.phase = 'playing';
  state.phaseTime = 0;
  state.cameraZoom = 1;
  events.push({ type: 'phase_change', phase: 'playing' });
}

export function replayIntroCutscene(state: MazeRuntimeState, events: MazeEvent[]): void {
  if (state.phase !== 'playing') return;
  state.phase = 'intro';
  state.phaseTime = 0;
  state.cameraZoom = 0;
  state.tapQueue = [];
  state.slidingDir = null;
  events.push({ type: 'phase_change', phase: 'intro' });
  events.push({
    type: 'story_beat',
    mood: state.episode.story.introMood === 'intro_surprise' ? 'surprise' : 'curious',
  });
}

export function setTapTarget(state: MazeRuntimeState, cell: CellCoord): boolean {
  if (state.phase !== 'playing' || state.slidingDir !== null) return false;
  if (cell.c < 0 || cell.c >= state.maze.cols || cell.r < 0 || cell.r >= state.maze.rows) {
    return false;
  }
  const curCell = getPlayerCell(state);
  const path = findWalkablePath(
    state.maze,
    curCell,
    cell,
    getUnlockedGatesMask(state),
    getActivatedBridgesMask(state),
    22
  );
  if (!path || path.length <= 1) return false;
  state.tapQueue = path.slice(1);
  return true;
}

export function triggerGuideButterfly(
  state: MazeRuntimeState,
  events: MazeEvent[],
  auto = false
): boolean {
  if (state.phase !== 'playing') return false;
  const curCell = getPlayerCell(state);
  const optimal = findOptimalPath(
    state.maze,
    curCell,
    getUnlockedGatesMask(state),
    getActivatedBridgesMask(state),
    state.maze.requiredItem ? state.maze.requiredItem.collected : true
  );
  if (!optimal || optimal.length <= 1) return false;

  const previewSteps = auto ? 5 : 7;
  const slice = optimal.slice(0, Math.min(optimal.length, previewSteps));
  state.butterfly = {
    active: true,
    autoPeek: auto,
    path: slice,
    x: state.playerX,
    y: state.playerY,
    pathIndex: 1,
    timer: auto ? 5.2 : 7.5,
  };
  state.idleTimer = 0;
  events.push({ type: 'hint_appear', auto });
  return true;
}

export function getPlayerCell(state: MazeRuntimeState): CellCoord {
  return {
    c: Math.max(0, Math.min(state.maze.cols - 1, Math.floor(state.playerX))),
    r: Math.max(0, Math.min(state.maze.rows - 1, Math.floor(state.playerY))),
  };
}

function isCellImportantAndUnfinished(state: MazeRuntimeState, c: number, r: number): boolean {
  const target: CellCoord = { c, r };
  if (sameCell(target, state.maze.goal)) return true;
  if (state.maze.requiredItem && !state.maze.requiredItem.collected && sameCell(target, state.maze.requiredItem.cell)) {
    return true;
  }
  if (state.maze.bonuses.some((b) => !b.collected && sameCell(target, b.cell))) return true;
  if (state.maze.keyGates.some((kg) => !kg.unlocked && sameCell(target, kg.keyCell))) return true;
  if (state.maze.switchBridges.some((sb) => !sb.activated && sameCell(target, sb.switchCell))) {
    return true;
  }
  if (state.maze.portals.some((p) => sameCell(target, p.a) || sameCell(target, p.b))) return true;
  if (state.maze.fireflies.some((f) => !f.collected && sameCell(target, f.cell))) return true;
  if (state.maze.powerStars.some((p) => !p.collected && sameCell(target, p.cell))) return true;
  return false;
}

/**
 * Automatically dims visited dead-end cells (and cascading dead-end corridors) once
 * the hero leaves them and no uncollected items remain inside them.
 */
function updateDeadEndDimming(state: MazeRuntimeState, heroCell: CellCoord): void {
  const { cols, rows, cells } = state.maze;
  const gMask = getUnlockedGatesMask(state);
  const bMask = getActivatedBridgesMask(state);

  let changed = true;
  let passes = 0;
  while (changed && passes < 6) {
    changed = false;
    passes++;
    for (const key of state.visitedCells) {
      if (state.dimmedDeadEnds.has(key)) continue;
      const [cStr, rStr] = key.split(',');
      const c = Number(cStr);
      const r = Number(rStr);
      if (c === heroCell.c && r === heroCell.r) continue;
      if (isCellImportantAndUnfinished(state, c, r)) continue;

      // Count open non-dimmed neighbors (treat still-locked doors as potential future exits so we don't dim them!)
      let liveNeighbors = 0;
      for (const dir of ALL_DIRECTIONS) {
        if (cells[r][c].walls[dir]) continue;
        const { dc, dr } = DIR_DELTA[dir];
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nk = cellKey(nc, nr);
        // If there is a locked barrier on this edge, keep this cell bright so player remembers the door!
        const traversable = canTraverseEdge(state.maze, { c, r }, dir, gMask, bMask);
        if (!traversable) {
          liveNeighbors += 2;
          break;
        }
        if (!state.dimmedDeadEnds.has(nk)) {
          liveNeighbors++;
        }
      }
      if (liveNeighbors <= 1) {
        state.dimmedDeadEnds.add(key);
        changed = true;
      }
    }
  }
}

function canMoveDir(state: MazeRuntimeState, cell: CellCoord, dir: Direction): boolean {
  return (
    canTraverseEdge(
      state.maze,
      cell,
      dir,
      getUnlockedGatesMask(state),
      getActivatedBridgesMask(state)
    ) !== null
  );
}

function isIceCell(state: MazeRuntimeState, cell: CellCoord): boolean {
  return state.maze.iceCells.some((ic) => sameCell(ic, cell));
}

function isSyrupCell(state: MazeRuntimeState, cell: CellCoord): boolean {
  return state.maze.syrupCells.some((sc) => sameCell(sc, cell));
}

function isBoostCell(state: MazeRuntimeState, cell: CellCoord): boolean {
  return state.maze.boostCells.some((bc) => sameCell(bc, cell));
}

/**
 * Resolves desired movement direction from drag, D-Pad/keyboard, or tap-to-go waypoints,
 * with automatic Corner Assist so kids never get stuck on maze corners!
 */
function resolveDesiredDirection(
  state: MazeRuntimeState,
  input: EngineInput
): { dir: Direction | null; speedFactor: number } {
  const curCell = getPlayerCell(state);
  const cx = curCell.c + 0.5;
  const cy = curCell.r + 0.5;

  // 1. Ice glide takes over until ice strip ends or wall hit
  if (state.slidingDir !== null) {
    if (canMoveDir(state, curCell, state.slidingDir)) {
      return { dir: state.slidingDir, speedFactor: 1 };
    }
    const offset =
      state.slidingDir === 'right'
        ? cx - state.playerX
        : state.slidingDir === 'left'
          ? state.playerX - cx
          : state.slidingDir === 'down'
            ? cy - state.playerY
            : state.playerY - cy;
    if (offset > 0.04) {
      return { dir: state.slidingDir, speedFactor: 1 };
    }
    state.slidingDir = null;
  }

  // 2. Active finger drag (cancels tapQueue)
  if (input.dragTarget) {
    state.tapQueue = [];
    const dx = input.dragTarget.x - state.playerX;
    const dy = input.dragTarget.y - state.playerY;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.12) return { dir: null, speedFactor: 0 };

    const targetCell: CellCoord = {
      c: Math.max(0, Math.min(state.maze.cols - 1, Math.floor(input.dragTarget.x))),
      r: Math.max(0, Math.min(state.maze.rows - 1, Math.floor(input.dragTarget.y))),
    };

    // Smart Corner-Lookahead: if dragging to a different cell (even around a bend),
    // ask local BFS for the exact corridor step toward the finger!
    if (!sameCell(targetCell, curCell)) {
      const localPath = findWalkablePath(
        state.maze,
        curCell,
        targetCell,
        getUnlockedGatesMask(state),
        getActivatedBridgesMask(state),
        10
      );
      if (localPath && localPath.length >= 2) {
        const nextCell = localPath[1];
        const stepDir: Direction =
          nextCell.c > curCell.c
            ? 'right'
            : nextCell.c < curCell.c
              ? 'left'
              : nextCell.r > curCell.r
                ? 'down'
                : 'up';
        return { dir: stepDir, speedFactor: Math.min(1, 0.55 + dist * 0.6) };
      }
    }

    // Fallback direct-axis + corner-assist for smooth wall sliding
    const horizDir: Direction = dx >= 0 ? 'right' : 'left';
    const vertDir: Direction = dy >= 0 ? 'down' : 'up';
    const primary = Math.abs(dx) >= Math.abs(dy) ? horizDir : vertDir;
    const secondary = primary === horizDir ? vertDir : horizDir;

    if (canMoveDir(state, curCell, primary)) {
      return { dir: primary, speedFactor: Math.min(1, 0.5 + dist * 0.7) };
    }
    // Check if moving toward center along primary is still useful, otherwise try secondary
    const canMoveFurtherInCell =
      (primary === 'right' && state.playerX < cx - 0.05) ||
      (primary === 'left' && state.playerX > cx + 0.05) ||
      (primary === 'down' && state.playerY < cy - 0.05) ||
      (primary === 'up' && state.playerY > cy + 0.05);

    if (Math.abs(primary === horizDir ? dy : dx) > 0.14 && canMoveDir(state, curCell, secondary)) {
      return { dir: secondary, speedFactor: Math.min(1, 0.5 + dist * 0.7) };
    }
    if (canMoveFurtherInCell) {
      return { dir: primary, speedFactor: 0.65 };
    }
    return { dir: null, speedFactor: 0 };
  }

  // 3. Explicit D-Pad / Keyboard direction
  if (input.dirInput) {
    state.tapQueue = [];
    const dir = input.dirInput;
    if (canMoveDir(state, curCell, dir)) {
      return { dir, speedFactor: 1 };
    }
    // Corner Assist: if pressing perpendicular to current corridor slightly before/after a turn,
    // check adjacent open cell along perpendicular axis to see if a turn opens right next to us!
    const perpDirs: Direction[] =
      dir === 'left' || dir === 'right' ? ['up', 'down'] : ['left', 'right'];
    for (const pDir of perpDirs) {
      const neighbor = canTraverseEdge(
        state.maze,
        curCell,
        pDir,
        getUnlockedGatesMask(state),
        getActivatedBridgesMask(state)
      );
      if (neighbor && canMoveDir(state, neighbor, dir)) {
        // Only assist if hero is reasonably near that neighbor side
        const towardOffset =
          pDir === 'down'
            ? state.playerY - cy
            : pDir === 'up'
              ? cy - state.playerY
              : pDir === 'right'
                ? state.playerX - cx
                : cx - state.playerX;
        if (towardOffset > 0.1) {
          return { dir: pDir, speedFactor: 0.9 };
        }
      }
    }
    // Still let hero walk up to cell center before stopping neatly at wall
    const toCenter =
      (dir === 'right' && state.playerX < cx - 0.03) ||
      (dir === 'left' && state.playerX > cx + 0.03) ||
      (dir === 'down' && state.playerY < cy - 0.03) ||
      (dir === 'up' && state.playerY > cy + 0.03);
    return toCenter ? { dir, speedFactor: 0.8 } : { dir: null, speedFactor: 0 };
  }

  // 4. Tap-to-Go waypoint queue
  while (state.tapQueue.length > 0) {
    const target = state.tapQueue[0];
    const tx = target.c + 0.5;
    const ty = target.r + 0.5;
    const dx = tx - state.playerX;
    const dy = ty - state.playerY;
    if (Math.hypot(dx, dy) < 0.09) {
      state.playerX = tx;
      state.playerY = ty;
      state.tapQueue.shift();
      continue;
    }
    const dir: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (!canMoveDir(state, curCell, dir) && !sameCell(curCell, target)) {
      // Blocked unexpectedly (e.g. after a boing); clear queue cleanly
      state.tapQueue = [];
      return { dir: null, speedFactor: 0 };
    }
    return { dir, speedFactor: 0.96 };
  }

  return { dir: null, speedFactor: 0 };
}

function getChaserCell(ch: MazeChaser, cols: number, rows: number): CellCoord {
  return {
    c: Math.max(0, Math.min(cols - 1, Math.floor(ch.x))),
    r: Math.max(0, Math.min(rows - 1, Math.floor(ch.y))),
  };
}

function findLineOfSightDir(
  state: MazeRuntimeState,
  from: CellCoord,
  to: CellCoord,
  gMask: number,
  bMask: number
): Direction | null {
  if (from.c !== to.c && from.r !== to.r) return null;
  const dist = manhattan(from, to);
  if (dist < 2 || dist > 4) return null;
  const dir: Direction =
    to.c > from.c ? 'right' : to.c < from.c ? 'left' : to.r > from.r ? 'down' : 'up';
  let cur = from;
  for (let i = 0; i < dist; i++) {
    const nxt = canTraverseEdge(state.maze, cur, dir, gMask, bMask);
    if (!nxt) return null;
    cur = nxt;
  }
  return sameCell(cur, to) ? dir : null;
}

function computeAmbusherTarget(
  state: MazeRuntimeState,
  heroCell: CellCoord,
  gMask: number,
  bMask: number
): CellCoord {
  let cur = heroCell;
  for (let step = 0; step < 3; step++) {
    const nxt = canTraverseEdge(state.maze, cur, state.facing, gMask, bMask);
    if (!nxt) break;
    cur = nxt;
  }
  return cur;
}

function choosePatrolTarget(
  state: MazeRuntimeState,
  ch: MazeChaser,
  curCell: CellCoord,
  gMask: number,
  bMask: number
): CellCoord {
  // Gently roam open neighbors near homeCell
  const openDirs = ALL_DIRECTIONS.filter(
    (d) => canTraverseEdge(state.maze, curCell, d, gMask, bMask) !== null
  );
  if (openDirs.length === 0) return curCell;

  // Pick a walkable cell 2-3 steps around homeCell deterministically from elapsed time
  let best = curCell;
  let bestScore = -999;
  const phaseAngle = state.elapsed * 0.7 + ch.id * 2.1;
  const prefX = Math.cos(phaseAngle);
  const prefY = Math.sin(phaseAngle);

  for (const d of openDirs) {
    const nxt = canTraverseEdge(state.maze, curCell, d, gMask, bMask)!;
    const dx = nxt.c - curCell.c;
    const dy = nxt.r - curCell.r;
    const homeDist = manhattan(nxt, ch.homeCell);
    const homePull = homeDist > 3 ? -2.0 : 0.4;
    const align = dx * prefX + dy * prefY;
    const score = align + homePull;
    if (score > bestScore) {
      bestScore = score;
      best = nxt;
    }
  }
  return best;
}

function chooseFleeStep(
  state: MazeRuntimeState,
  curCell: CellCoord,
  gMask: number,
  bMask: number
): CellCoord {
  let best = curCell;
  let bestDist = Math.hypot(curCell.c + 0.5 - state.playerX, curCell.r + 0.5 - state.playerY);
  for (const dir of ALL_DIRECTIONS) {
    const nxt = canTraverseEdge(state.maze, curCell, dir, gMask, bMask);
    if (!nxt) continue;
    const d = Math.hypot(nxt.c + 0.5 - state.playerX, nxt.r + 0.5 - state.playerY);
    if (d > bestDist) {
      bestDist = d;
      best = nxt;
    }
  }
  return best;
}

function moveChaserAlongPath(ch: MazeChaser, speed: number, dt: number): void {
  if (ch.path.length === 0) return;
  const target = ch.path[0];
  const tx = target.c + 0.5;
  const ty = target.r + 0.5;
  const dx = tx - ch.x;
  const dy = ty - ch.y;
  const dist = Math.hypot(dx, dy);

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (Math.abs(dx) > 0.01) ch.facing = dx > 0 ? 'right' : 'left';
  } else if (Math.abs(dy) > 0.01) {
    ch.facing = dy > 0 ? 'down' : 'up';
  }

  const step = speed * dt;
  if (dist <= step + 0.03) {
    ch.x = tx;
    ch.y = ty;
    ch.path.shift();
  } else {
    ch.x += (dx / dist) * step;
    ch.y += (dy / dist) * step;
  }
}

function updateChasers(state: MazeRuntimeState, dt: number, events: MazeEvent[]): void {
  if (state.phase !== 'playing' || state.maze.chasers.length === 0) {
    state.chaserThreat = false;
    return;
  }

  const speedMult = state.toddlerAssist ? 0.65 : 1.0;
  const gMask = getUnlockedGatesMask(state);
  const bMask = getActivatedBridgesMask(state);
  const heroCell = getPlayerCell(state);
  const isRainbow = state.rainbowTimer > 0;
  let anyChasingClose = false;

  for (const ch of state.maze.chasers) {
    ch.alertTimer = Math.max(0, ch.alertTimer - dt);
    ch.confusedTimer = Math.max(0, ch.confusedTimer - dt);
    ch.dashCooldown = Math.max(0, ch.dashCooldown - dt);
    ch.repathTimer = Math.max(0, ch.repathTimer - dt);

    // 1. Napping at home after getting popped in Rainbow Power mode
    if (ch.mode === 'napping') {
      ch.napTimer -= dt;
      ch.x = ch.homeCell.c + 0.5;
      ch.y = ch.homeCell.r + 0.5;
      if (ch.napTimer <= 0) {
        ch.napTimer = 0;
        ch.mode = isRainbow ? 'flee' : ch.role === 'wanderer' ? 'patrol' : 'chase';
        ch.graceTimer = 0.7;
        ch.path = [];
      }
      continue;
    }

    // 2. Friendly start / post-reset wake-up grace
    if (ch.graceTimer > 0) {
      ch.graceTimer = Math.max(0, ch.graceTimer - dt);
      continue;
    }

    const curCell = getChaserCell(ch, state.maze.cols, state.maze.rows);
    const distToHero = Math.hypot(state.playerX - ch.x, state.playerY - ch.y);

    // 3. Fleeing in panic during Rainbow Power Star!
    if (isRainbow) {
      if (ch.mode !== 'flee') {
        ch.mode = 'flee';
        ch.dashTelegraph = 0;
        ch.dashTimer = 0;
        ch.dashDir = null;
        ch.path = [];
      }
      if (ch.path.length === 0) {
        const fleeTo = chooseFleeStep(state, curCell, gMask, bMask);
        if (!sameCell(fleeTo, curCell)) {
          ch.path = [fleeTo];
        }
      }
      moveChaserAlongPath(ch, ch.baseSpeed * speedMult * 0.72, dt);
    } else {
      // Recover cleanly after Rainbow Power ends
      if (ch.mode === 'flee') {
        ch.mode = ch.role === 'wanderer' ? 'patrol' : 'chase';
        ch.path = [];
        ch.repathTimer = 0;
      }

      // Wanderer proximity detection (Patrol -> Chase when close -> Confused back to Patrol!)
      if (ch.role === 'wanderer') {
        const detectDist = state.toddlerAssist ? 2.65 : 3.45;
        const loseDist = state.toddlerAssist ? 4.4 : 5.6;
        if (ch.mode === 'patrol' && distToHero <= detectDist) {
          ch.mode = 'chase';
          ch.alertTimer = 1.1;
          ch.repathTimer = 0;
          events.push({ type: 'chaser_alert', x: ch.x, y: ch.y });
        } else if (ch.mode === 'chase' && distToHero >= loseDist) {
          ch.mode = 'patrol';
          ch.confusedTimer = 1.1;
          ch.path = [];
        }
      }

      // Episode 5 Crowned Mini-Boss telegraphed short dash!
      if (ch.role === 'boss') {
        if (ch.dashTelegraph > 0) {
          ch.dashTelegraph -= dt;
          if (ch.dashTelegraph <= 0 && ch.dashDir) {
            ch.dashTimer = 0.36;
            events.push({ type: 'boss_dash', x: ch.x, y: ch.y });
          }
          // Freeze & wobble brightly during wind-up telegraph!
          continue;
        }
        if (ch.dashTimer > 0 && ch.dashDir) {
          ch.dashTimer -= dt;
          const dashSpeed = 5.0 * (state.toddlerAssist ? 0.74 : 1.0);
          const canStep = canTraverseEdge(state.maze, curCell, ch.dashDir, gMask, bMask);
          const cx = curCell.c + 0.5;
          const cy = curCell.r + 0.5;
          const { dc, dr } = DIR_DELTA[ch.dashDir];
          if (canStep) {
            ch.x += dc * dashSpeed * dt;
            ch.y += dr * dashSpeed * dt;
            if (dc !== 0) ch.y += (cy - ch.y) * Math.min(1, dt * 16);
            if (dr !== 0) ch.x += (cx - ch.x) * Math.min(1, dt * 16);
          } else {
            ch.x = cx;
            ch.y = cy;
            ch.dashTimer = 0;
            ch.dashDir = null;
          }
          if (ch.dashTimer <= 0) {
            ch.dashDir = null;
            ch.path = [];
            ch.repathTimer = 0;
          }
        } else {
          // Check if aligned for a playful telegraphed dash!
          if (ch.dashCooldown <= 0) {
            const losDir = findLineOfSightDir(state, curCell, heroCell, gMask, bMask);
            if (losDir) {
              ch.dashTelegraph = 0.65;
              ch.dashDir = losDir;
              ch.facing = losDir;
              ch.dashCooldown = state.toddlerAssist ? 7.5 : 5.2;
              ch.alertTimer = 0.9;
              events.push({ type: 'chaser_alert', x: ch.x, y: ch.y });
              continue;
            }
          }
        }
      }

      // Standard smooth BFS pathing when not mid-dash
      if (ch.dashTimer <= 0) {
        if (ch.repathTimer <= 0 || ch.path.length === 0) {
          ch.repathTimer = 0.42;
          if (ch.mode === 'patrol') {
            const pTarget = choosePatrolTarget(state, ch, curCell, gMask, bMask);
            ch.path = sameCell(pTarget, curCell) ? [] : [pTarget];
          } else {
            const targetCell =
              ch.role === 'ambusher' && manhattan(curCell, heroCell) > 2
                ? computeAmbusherTarget(state, heroCell, gMask, bMask)
                : heroCell;
            const found = findWalkablePath(state.maze, curCell, targetCell, gMask, bMask, 36);
            if (found && found.length >= 2) {
              ch.path = found.slice(1);
            } else {
              // If target is behind a still-locked gate, patrol gently near current area
              const pTarget = choosePatrolTarget(state, ch, curCell, gMask, bMask);
              ch.path = sameCell(pTarget, curCell) ? [] : [pTarget];
            }
          }
        }
        const moveSpeed = ch.baseSpeed * speedMult * (ch.mode === 'patrol' ? 0.72 : 1.0);
        moveChaserAlongPath(ch, moveSpeed, dt);
      }

      if (ch.mode === 'chase' && distToHero < 4.5) {
        anyChasingClose = true;
      }
    }

    // 4. Collision check with Hero!
    const postDist = Math.hypot(state.playerX - ch.x, state.playerY - ch.y);
    if (postDist < 0.44) {
      if (isRainbow && ch.mode === 'flee') {
        // POP! Hero turns the tables and pops the scared blue critter!
        const popX = ch.x;
        const popY = ch.y;
        ch.mode = 'napping';
        ch.napTimer = 5.2;
        ch.path = [];
        ch.x = ch.homeCell.c + 0.5;
        ch.y = ch.homeCell.r + 0.5;
        state.bursts.push({
          x: popX,
          y: popY,
          color: '#60A5FA',
          prop: 'gold-star',
          age: 0,
          maxAge: 0.75,
        });
        events.push({ type: 'chaser_pop', x: popX, y: popY });
      } else if (state.invulnTimer <= 0) {
        // Classic Arcade Caught! Poof back to Start; ALL unlocked doors/keys/stars/items STAY safe!
        const caughtX = state.playerX;
        const caughtY = state.playerY;
        state.playerX = state.maze.start.c + 0.5;
        state.playerY = state.maze.start.r + 0.5;
        state.invulnTimer = 2.2;
        state.boingTimer = 0.55;
        state.caughtFlashTimer = 0.65;
        state.slidingDir = null;
        state.tapQueue = [];
        state.bursts.push({
          x: caughtX,
          y: caughtY,
          color: '#FF7EB6',
          age: 0,
          maxAge: 0.65,
        });
        state.bursts.push({
          x: state.playerX,
          y: state.playerY,
          color: '#FFD93D',
          age: 0,
          maxAge: 0.55,
        });

        // Send all active chasers cleanly back to their home nests with grace so zero spawn-camping!
        for (const other of state.maze.chasers) {
          if (other.mode !== 'napping') {
            other.x = other.homeCell.c + 0.5;
            other.y = other.homeCell.r + 0.5;
            other.path = [];
            other.dashTelegraph = 0;
            other.dashTimer = 0;
            other.dashDir = null;
            other.graceTimer = 1.4;
            other.mode = other.role === 'wanderer' ? 'patrol' : 'chase';
          }
        }
        events.push({ type: 'caught_reset', x: caughtX, y: caughtY });
        state.chaserThreat = false;
        return;
      }
    }
  }

  state.chaserThreat = anyChasingClose && !isRainbow;
}

function updateButterfly(state: MazeRuntimeState, dt: number): void {
  const bf = state.butterfly;
  if (!bf.active) return;
  bf.timer -= dt;
  if (bf.timer <= 0 || bf.path.length <= 1) {
    bf.active = false;
    return;
  }

  const target = bf.path[Math.min(bf.path.length - 1, bf.pathIndex)];
  const tx = target.c + 0.5;
  const ty = target.r + 0.5;
  const dx = tx - bf.x;
  const dy = ty - bf.y;
  const dist = Math.hypot(dx, dy);
  const speed = 3.2;

  if (dist < 0.1) {
    if (bf.pathIndex < bf.path.length - 1) {
      bf.pathIndex++;
    } else {
      // Gently hover at the end of the preview trail, then loop back once if time remains
      if (bf.timer > 2.2) {
        bf.x = state.playerX;
        bf.y = state.playerY;
        bf.pathIndex = 1;
      }
    }
  } else {
    bf.x += (dx / dist) * Math.min(dist, speed * dt);
    bf.y += (dy / dist) * Math.min(dist, speed * dt);
  }
}

function handleCellInteractions(
  state: MazeRuntimeState,
  cell: CellCoord,
  prevCell: CellCoord,
  events: MazeEvent[]
): void {
  const movedCell = !sameCell(cell, prevCell);

  if (movedCell) {
    const k = cellKey(cell.c, cell.r);
    if (!state.visitedCells.has(k)) {
      state.visitedCells.add(k);
      state.idleTimer = 0;
    }
    state.footprints.push({ x: prevCell.c + 0.5, y: prevCell.r + 0.5, alpha: 0.85 });
    if (state.footprints.length > 48) {
      state.footprints.shift();
    }

    updateDeadEndDimming(state, cell);

    // Footstep sound based on surface
    const surface = isSyrupCell(state, cell)
      ? 'syrup'
      : isIceCell(state, cell)
        ? 'ice'
        : state.theme.footstepSurface;
    events.push({ type: 'footstep', surface });

    if (isSyrupCell(state, cell)) {
      events.push({ type: 'syrup_splash', x: cell.c + 0.5, y: cell.r + 0.5 });
      state.bursts.push({
        x: cell.c + 0.5,
        y: cell.r + 0.5,
        color: '#FF7EB6',
        age: 0,
        maxAge: 0.45,
      });
    }

    if (isBoostCell(state, cell)) {
      state.boostTimer = 1.35;
      events.push({ type: 'boost_pad', x: cell.c + 0.5, y: cell.r + 0.5 });
      state.bursts.push({
        x: cell.c + 0.5,
        y: cell.r + 0.5,
        color: '#4ADE80',
        age: 0,
        maxAge: 0.5,
      });
    }

    // Enter slippery ice strip -> start smooth glide!
    if (isIceCell(state, cell) && state.slidingDir === null) {
      if (canMoveDir(state, cell, state.facing)) {
        state.slidingDir = state.facing;
        state.tapQueue = [];
      }
    } else if (!isIceCell(state, cell) && state.slidingDir !== null) {
      // Glided off ice onto normal tile -> stop smoothly at center
      state.slidingDir = null;
    }
  }

  // Reveal lantern fog continuously around player
  revealLanternAround(state, state.playerX, state.playerY);

  // Bonus collectibles (stars / chapter treats)
  for (const bonus of state.maze.bonuses) {
    if (!bonus.collected && Math.hypot(state.playerX - (bonus.cell.c + 0.5), state.playerY - (bonus.cell.r + 0.5)) < 0.45) {
      bonus.collected = true;
      state.idleTimer = 0;
      const count = state.maze.bonuses.filter((b) => b.collected).length;
      state.bursts.push({
        x: bonus.cell.c + 0.5,
        y: bonus.cell.r + 0.5,
        color: '#FFD93D',
        prop: bonus.prop,
        age: 0,
        maxAge: 0.7,
      });
      events.push({
        type: 'bonus_collect',
        count,
        total: state.maze.bonuses.length,
        x: bonus.cell.c + 0.5,
        y: bonus.cell.r + 0.5,
      });
    }
  }

  // Required Story Item
  if (
    state.maze.requiredItem &&
    !state.maze.requiredItem.collected &&
    Math.hypot(
      state.playerX - (state.maze.requiredItem.cell.c + 0.5),
      state.playerY - (state.maze.requiredItem.cell.r + 0.5)
    ) < 0.48
  ) {
    state.maze.requiredItem.collected = true;
    state.idleTimer = 0;
    state.bursts.push({
      x: state.maze.requiredItem.cell.c + 0.5,
      y: state.maze.requiredItem.cell.r + 0.5,
      color: '#FFE066',
      prop: state.maze.requiredItem.prop,
      age: 0,
      maxAge: 0.85,
    });
    events.push({
      type: 'required_collect',
      prop: state.maze.requiredItem.prop,
      x: state.maze.requiredItem.cell.c + 0.5,
      y: state.maze.requiredItem.cell.r + 0.5,
    });
  }

  // Firefly Pickups (expand permanent lantern glow!)
  for (const ff of state.maze.fireflies) {
    if (!ff.collected && Math.hypot(state.playerX - (ff.cell.c + 0.5), state.playerY - (ff.cell.r + 0.5)) < 0.48) {
      ff.collected = true;
      state.lanternRadius = Math.min(4.6, state.lanternRadius + 0.8);
      revealLanternAround(state, state.playerX, state.playerY);
      state.bursts.push({
        x: ff.cell.c + 0.5,
        y: ff.cell.r + 0.5,
        color: '#FFF380',
        prop: 'firefly',
        age: 0,
        maxAge: 0.75,
      });
      events.push({ type: 'firefly_catch', x: ff.cell.c + 0.5, y: ff.cell.r + 0.5 });
    }
  }

  // Rainbow Power Stars (Pac-Man Turn-the-Tables!)
  for (const ps of state.maze.powerStars) {
    if (!ps.collected && Math.hypot(state.playerX - (ps.cell.c + 0.5), state.playerY - (ps.cell.r + 0.5)) < 0.48) {
      ps.collected = true;
      state.idleTimer = 0;
      const duration = state.toddlerAssist ? 7.0 : 5.2;
      state.rainbowTimer = duration;
      state.rainbowMaxDuration = duration;
      for (const ch of state.maze.chasers) {
        if (ch.mode !== 'napping') {
          ch.mode = 'flee';
          ch.dashTelegraph = 0;
          ch.dashTimer = 0;
          ch.dashDir = null;
          ch.path = [];
          ch.repathTimer = 0;
        }
      }
      state.bursts.push({
        x: ps.cell.c + 0.5,
        y: ps.cell.r + 0.5,
        color: '#FF7EB6',
        prop: 'gold-star',
        age: 0,
        maxAge: 0.85,
      });
      events.push({
        type: 'rainbow_power_start',
        duration,
        x: ps.cell.c + 0.5,
        y: ps.cell.r + 0.5,
      });
    }
  }

  // Color Keys -> Sparkle Magic Beam opens matching Gate immediately!
  for (const kg of state.maze.keyGates) {
    if (
      !kg.unlocked &&
      Math.hypot(state.playerX - (kg.keyCell.c + 0.5), state.playerY - (kg.keyCell.r + 0.5)) < 0.46
    ) {
      kg.unlocked = true;
      state.idleTimer = 0;
      const gateX = (kg.gateFrom.c + kg.gateTo.c) * 0.5 + 0.5;
      const gateY = (kg.gateFrom.r + kg.gateTo.r) * 0.5 + 0.5;
      state.beams.push({
        fromX: kg.keyCell.c + 0.5,
        fromY: kg.keyCell.r + 0.5,
        toX: gateX,
        toY: gateY,
        color: GATE_HEX[kg.color],
        progress: 0,
      });
      state.bursts.push({
        x: gateX,
        y: gateY,
        color: GATE_HEX[kg.color],
        age: 0,
        maxAge: 0.8,
      });
      events.push({ type: 'key_gate_open', color: kg.color, x: gateX, y: gateY });
    }
  }

  // Floor Switches -> Extend matching Bridge immediately!
  for (const sb of state.maze.switchBridges) {
    if (
      !sb.activated &&
      Math.hypot(state.playerX - (sb.switchCell.c + 0.5), state.playerY - (sb.switchCell.r + 0.5)) < 0.46
    ) {
      sb.activated = true;
      state.idleTimer = 0;
      const bridgeX = (sb.bridgeFrom.c + sb.bridgeTo.c) * 0.5 + 0.5;
      const bridgeY = (sb.bridgeFrom.r + sb.bridgeTo.r) * 0.5 + 0.5;
      state.beams.push({
        fromX: sb.switchCell.c + 0.5,
        fromY: sb.switchCell.r + 0.5,
        toX: bridgeX,
        toY: bridgeY,
        color: GATE_HEX[sb.color],
        progress: 0,
      });
      state.bursts.push({
        x: bridgeX,
        y: bridgeY,
        color: GATE_HEX[sb.color],
        age: 0,
        maxAge: 0.8,
      });
      events.push({ type: 'switch_bridge_open', color: sb.color, x: bridgeX, y: bridgeY });
    }
  }

  // Color Portals (warp hero to paired portal with brief cooldown)
  if (state.portalCooldown <= 0) {
    for (const portal of state.maze.portals) {
      const distA = Math.hypot(state.playerX - (portal.a.c + 0.5), state.playerY - (portal.a.r + 0.5));
      const distB = Math.hypot(state.playerX - (portal.b.c + 0.5), state.playerY - (portal.b.r + 0.5));
      let dest: CellCoord | null = null;
      if (distA < 0.34) dest = portal.b;
      else if (distB < 0.34) dest = portal.a;

      if (dest) {
        state.playerX = dest.c + 0.5;
        state.playerY = dest.r + 0.5;
        state.portalCooldown = 0.95;
        state.slidingDir = null;
        state.tapQueue = [];
        state.visitedCells.add(cellKey(dest.c, dest.r));
        revealLanternAround(state, state.playerX, state.playerY);
        state.bursts.push({
          x: state.playerX,
          y: state.playerY,
          color: GATE_HEX[portal.color],
          age: 0,
          maxAge: 0.7,
        });
        events.push({
          type: 'portal_warp',
          color: portal.color,
          x: state.playerX,
          y: state.playerY,
        });
        break;
      }
    }
  }

  // Near-goal music sparkle detector
  const goalDist = Math.hypot(
    state.playerX - (state.maze.goal.c + 0.5),
    state.playerY - (state.maze.goal.r + 0.5)
  );
  const reqReady = !state.maze.requiredItem || state.maze.requiredItem.collected;
  state.nearGoal = reqReady && goalDist < 3.2;

  // Goal completion check!
  if (goalDist < 0.48) {
    if (!reqReady) {
      // Friendly reminder nudge: show butterfly pointing toward the missing required story item!
      if (state.goalNudgeTimer <= 0) {
        state.goalNudgeTimer = 2.0;
        events.push({ type: 'goal_locked_nudge' });
        triggerGuideButterfly(state, events, false);
      }
      return;
    }

    // Calculate stress-free 1..3 stars!
    // Finishing always earns >= 1 star; half+ bonuses = 2 stars; all bonuses = 3 stars!
    const totalBonuses = state.maze.bonuses.length;
    const collectedBonuses = state.maze.bonuses.filter((b) => b.collected).length;
    let stars = 1;
    if (totalBonuses > 0) {
      if (collectedBonuses >= totalBonuses) stars = 3;
      else if (collectedBonuses >= Math.ceil(totalBonuses / 2)) stars = 2;
    } else {
      stars = 3;
    }

    state.starsEarned = stars;
    state.phase = 'outro';
    state.phaseTime = 0;
    state.isMoving = false;
    state.slidingDir = null;
    state.tapQueue = [];
    state.butterfly.active = false;
    state.playerX = state.maze.goal.c + 0.5;
    state.playerY = state.maze.goal.r + 0.5;

    events.push({ type: 'phase_change', phase: 'outro' });
    events.push({ type: 'story_beat', mood: 'happy' });
    events.push({ type: 'episode_complete', stars });
  }
}

export function stepMazeEngine(
  state: MazeRuntimeState,
  rawDt: number,
  input: EngineInput
): MazeEvent[] {
  const dt = Math.min(0.05, Math.max(0, rawDt));
  const events: MazeEvent[] = [];
  state.elapsed += dt;
  state.phaseTime += dt;

  // Update visual effects (magic beams & floating bursts)
  for (let i = state.beams.length - 1; i >= 0; i--) {
    state.beams[i].progress += dt * 2.2;
    if (state.beams[i].progress >= 1) state.beams.splice(i, 1);
  }
  for (let i = state.bursts.length - 1; i >= 0; i--) {
    state.bursts[i].age += dt;
    if (state.bursts[i].age >= state.bursts[i].maxAge) state.bursts.splice(i, 1);
  }

  // ---- Phase 1: Live Animated Intro Vignette -> Smooth Zoom-Out to Full Maze ----
  if (state.phase === 'intro') {
    if (state.phaseTime < 0.08 && state.elapsed < 0.1) {
      events.push({
        type: 'story_beat',
        mood: state.episode.story.introMood === 'intro_surprise' ? 'surprise' : 'curious',
      });
    }
    // Vignette plays from 0..2.5s, then zooms smoothly out to maze during 2.5..3.5s
    const zoomStart = INTRO_DURATION - 0.95;
    if (state.phaseTime >= zoomStart) {
      const t = Math.min(1, (state.phaseTime - zoomStart) / 0.95);
      state.cameraZoom = 1 - Math.pow(1 - t, 3);
    } else {
      state.cameraZoom = 0;
    }

    if (state.phaseTime >= INTRO_DURATION) {
      state.phase = 'playing';
      state.phaseTime = 0;
      state.cameraZoom = 1;
      events.push({ type: 'phase_change', phase: 'playing' });
    }
    return events;
  }

  // ---- Phase 3: Outro Celebration + Visual Cliffhanger ----
  if (state.phase === 'outro') {
    const prevT = state.phaseTime - dt;
    if (
      state.episode.story.cliffhangerAction !== 'none' &&
      prevT < 1.35 &&
      state.phaseTime >= 1.35
    ) {
      events.push({ type: 'story_beat', mood: 'cliffhanger' });
    }
    // Zoom smoothly in for storybook resolution scene
    const zt = Math.min(1, state.phaseTime / 0.55);
    state.cameraZoom = 1 - zt;

    if (state.phaseTime >= OUTRO_DURATION) {
      state.phase = 'victory';
      state.phaseTime = 0;
      state.cameraZoom = 0;
      events.push({ type: 'phase_change', phase: 'victory' });
    }
    return events;
  }

  if (state.phase === 'victory') {
    return events;
  }

  // ---- Phase 2: Active Maze Gameplay ----
  state.cameraZoom = 1;
  state.boostTimer = Math.max(0, state.boostTimer - dt);
  state.rainbowTimer = Math.max(0, state.rainbowTimer - dt);
  state.caughtFlashTimer = Math.max(0, state.caughtFlashTimer - dt);
  state.portalCooldown = Math.max(0, state.portalCooldown - dt);
  state.invulnTimer = Math.max(0, state.invulnTimer - dt);
  state.boingTimer = Math.max(0, state.boingTimer - dt);
  state.goalNudgeTimer = Math.max(0, state.goalNudgeTimer - dt);

  updateChasers(state, dt, events);
  updateButterfly(state, dt);

  // Subtle footprint decay so trail stays clean and uncluttered
  for (const fp of state.footprints) {
    fp.alpha = Math.max(0.28, fp.alpha - dt * 0.015);
  }

  const prevCell = getPlayerCell(state);
  const { dir, speedFactor } = resolveDesiredDirection(state, input);

  if (dir && speedFactor > 0) {
    state.facing = dir;
    state.isMoving = true;

    let speed = BASE_SPEED * speedFactor;
    if (state.slidingDir !== null) {
      speed = ICE_SPEED;
    } else if (state.boostTimer > 0) {
      speed = BOOST_SPEED;
    } else if (isSyrupCell(state, prevCell)) {
      speed *= SYRUP_MULT;
    }

    const step = speed * dt;
    const cx = prevCell.c + 0.5;
    const cy = prevCell.r + 0.5;
    const centerPull = Math.min(1, dt * 14);

    if (dir === 'left' || dir === 'right') {
      // Smoothly center Y into the corridor (Corner Assist!)
      state.playerY += (cy - state.playerY) * centerPull;
      const nextX = state.playerX + (dir === 'right' ? step : -step);
      const canCross = canMoveDir(state, prevCell, dir);
      if (canCross) {
        state.playerX = Math.max(0.35, Math.min(state.maze.cols - 0.35, nextX));
      } else {
        state.playerX = dir === 'right' ? Math.min(cx, nextX) : Math.max(cx, nextX);
      }
    } else {
      // Smoothly center X into the corridor (Corner Assist!)
      state.playerX += (cx - state.playerX) * centerPull;
      const nextY = state.playerY + (dir === 'down' ? step : -step);
      const canCross = canMoveDir(state, prevCell, dir);
      if (canCross) {
        state.playerY = Math.max(0.35, Math.min(state.maze.rows - 0.35, nextY));
      } else {
        state.playerY = dir === 'down' ? Math.min(cy, nextY) : Math.max(cy, nextY);
      }
    }

    state.walkCycle += dt * (state.boostTimer > 0 ? 18 : 12);
  } else {
    state.isMoving = false;
  }

  const curCell = getPlayerCell(state);
  handleCellInteractions(state, curCell, prevCell, events);

  // Toddler Assist: gentle auto-peek Guide Butterfly after ~12s without discovering new cells
  if (state.phase === 'playing') {
    state.idleTimer += dt;
    if (
      state.toddlerAssist &&
      !state.butterfly.active &&
      state.idleTimer >= AUTO_HINT_IDLE_SECONDS
    ) {
      triggerGuideButterfly(state, events, true);
    }
  }

  return events;
}
