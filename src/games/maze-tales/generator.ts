import { getChapterTheme } from './chapters';
import type {
  BonusItem,
  CellCoord,
  ChaserRole,
  Direction,
  EpisodeConfig,
  FireflyPickup,
  GateColor,
  GeneratedMaze,
  KeyGate,
  MazeCell,
  MazeChaser,
  PortalPair,
  RainbowPowerStar,
  RequiredStoryItem,
  SwitchBridge,
} from './types';

export const ALL_DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

export const DIR_DELTA: Record<Direction, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
  right: { dc: 1, dr: 0 },
};

export const OPPOSITE_DIR: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const GATE_COLORS: readonly GateColor[] = ['gold', 'coral', 'aqua', 'violet'];

export function cellKey(c: number, r: number): string {
  return `${c},${r}`;
}

export function sameCell(a: CellCoord, b: CellCoord): boolean {
  return a.c === b.c && a.r === b.r;
}

export function manhattan(a: CellCoord, b: CellCoord): number {
  return Math.abs(a.c - b.c) + Math.abs(a.r - b.r);
}

/** Fast deterministic Mulberry32 PRNG */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function edgeMatches(
  a: CellCoord,
  b: CellCoord,
  from: CellCoord,
  to: CellCoord
): boolean {
  return (sameCell(a, from) && sameCell(b, to)) || (sameCell(a, to) && sameCell(b, from));
}

export function canTraverseEdge(
  maze: GeneratedMaze,
  from: CellCoord,
  dir: Direction,
  unlockedGatesMask: number,
  activatedBridgesMask: number
): CellCoord | null {
  const cell = maze.cells[from.r]?.[from.c];
  if (!cell || cell.walls[dir]) return null;
  const { dc, dr } = DIR_DELTA[dir];
  const nc = from.c + dc;
  const nr = from.r + dr;
  if (nc < 0 || nc >= maze.cols || nr < 0 || nr >= maze.rows) return null;
  const next: CellCoord = { c: nc, r: nr };

  for (let i = 0; i < maze.keyGates.length; i++) {
    const kg = maze.keyGates[i];
    if (((unlockedGatesMask >> i) & 1) === 0 && edgeMatches(from, next, kg.gateFrom, kg.gateTo)) {
      return null;
    }
  }
  for (let i = 0; i < maze.switchBridges.length; i++) {
    const sb = maze.switchBridges[i];
    if (
      ((activatedBridgesMask >> i) & 1) === 0 &&
      edgeMatches(from, next, sb.bridgeFrom, sb.bridgeTo)
    ) {
      return null;
    }
  }
  return next;
}

/**
 * Computes the exact optimal cell path from `from` to `maze.goal` respecting locked gates,
 * unactivated switches, required story items, and portals via full state-space BFS.
 */
export function findOptimalPath(
  maze: GeneratedMaze,
  from: CellCoord,
  initialGatesMask: number,
  initialBridgesMask: number,
  initialHasRequired: boolean
): CellCoord[] | null {
  const needsReq = maze.requiredItem !== null;
  const startReq = needsReq ? (initialHasRequired ? 1 : 0) : 1;

  interface Node {
    c: number;
    r: number;
    gMask: number;
    bMask: number;
    req: number;
    parent: number;
  }

  const encode = (c: number, r: number, gMask: number, bMask: number, req: number): string =>
    `${c},${r}|${gMask}|${bMask}|${req}`;

  // Apply pickups already at starting cell
  let g0 = initialGatesMask;
  let b0 = initialBridgesMask;
  let r0 = startReq;
  for (let i = 0; i < maze.keyGates.length; i++) {
    if (sameCell(from, maze.keyGates[i].keyCell)) g0 |= 1 << i;
  }
  for (let i = 0; i < maze.switchBridges.length; i++) {
    if (sameCell(from, maze.switchBridges[i].switchCell)) b0 |= 1 << i;
  }
  if (maze.requiredItem && sameCell(from, maze.requiredItem.cell)) {
    r0 = 1;
  }

  const queue: Node[] = [{ c: from.c, r: from.r, gMask: g0, bMask: b0, req: r0, parent: -1 }];
  const visited = new Set<string>([encode(from.c, from.r, g0, b0, r0)]);

  let head = 0;
  let foundIdx = -1;
  const maxNodes = 60000;

  while (head < queue.length && queue.length < maxNodes) {
    const cur = queue[head];
    if (cur.c === maze.goal.c && cur.r === maze.goal.r && cur.req === 1) {
      foundIdx = head;
      break;
    }

    const candidates: CellCoord[] = [];
    for (const dir of ALL_DIRECTIONS) {
      const nxt = canTraverseEdge(maze, { c: cur.c, r: cur.r }, dir, cur.gMask, cur.bMask);
      if (nxt) candidates.push(nxt);
    }

    // Portal warp transitions
    for (const p of maze.portals) {
      if (cur.c === p.a.c && cur.r === p.a.r) {
        candidates.push(p.b);
      } else if (cur.c === p.b.c && cur.r === p.b.r) {
        candidates.push(p.a);
      }
    }

    for (const nxt of candidates) {
      let ng = cur.gMask;
      let nb = cur.bMask;
      let nr = cur.req;
      for (let i = 0; i < maze.keyGates.length; i++) {
        if (sameCell(nxt, maze.keyGates[i].keyCell)) ng |= 1 << i;
      }
      for (let i = 0; i < maze.switchBridges.length; i++) {
        if (sameCell(nxt, maze.switchBridges[i].switchCell)) nb |= 1 << i;
      }
      if (maze.requiredItem && sameCell(nxt, maze.requiredItem.cell)) {
        nr = 1;
      }
      const k = encode(nxt.c, nxt.r, ng, nb, nr);
      if (!visited.has(k)) {
        visited.add(k);
        queue.push({ c: nxt.c, r: nxt.r, gMask: ng, bMask: nb, req: nr, parent: head });
      }
    }
    head++;
  }

  if (foundIdx === -1) return null;

  const path: CellCoord[] = [];
  let idx = foundIdx;
  while (idx !== -1) {
    const n = queue[idx];
    path.push({ c: n.c, r: n.r });
    idx = n.parent;
  }
  path.reverse();
  return path;
}

/**
 * Simple walkable BFS on the current unlocked maze (for Tap-to-Go & local drag corner assist).
 */
export function findWalkablePath(
  maze: GeneratedMaze,
  from: CellCoord,
  to: CellCoord,
  unlockedGatesMask: number,
  activatedBridgesMask: number,
  maxDist = 64
): CellCoord[] | null {
  if (sameCell(from, to)) return [from];
  interface BfsNode {
    c: number;
    r: number;
    dist: number;
    parent: number;
  }
  const queue: BfsNode[] = [{ c: from.c, r: from.r, dist: 0, parent: -1 }];
  const visited = new Set<string>([cellKey(from.c, from.r)]);
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head];
    if (cur.dist >= maxDist) {
      head++;
      continue;
    }
    for (const dir of ALL_DIRECTIONS) {
      const nxt = canTraverseEdge(maze, { c: cur.c, r: cur.r }, dir, unlockedGatesMask, activatedBridgesMask);
      if (!nxt) continue;
      const k = cellKey(nxt.c, nxt.r);
      if (visited.has(k)) continue;
      visited.add(k);
      const nextIdx = queue.length;
      queue.push({ c: nxt.c, r: nxt.r, dist: cur.dist + 1, parent: head });
      if (sameCell(nxt, to)) {
        const out: CellCoord[] = [];
        let p = nextIdx;
        while (p !== -1) {
          out.push({ c: queue[p].c, r: queue[p].r });
          p = queue[p].parent;
        }
        out.reverse();
        return out;
      }
    }
    head++;
  }
  return null;
}

export function verifyMazeSolvable(maze: GeneratedMaze): boolean {
  const path = findOptimalPath(maze, maze.start, 0, 0, false);
  return path !== null && path.length >= 2;
}

function getTreeDistances(
  cells: MazeCell[][],
  cols: number,
  rows: number,
  origin: CellCoord,
  blockedEdges: Array<{ a: CellCoord; b: CellCoord }> = []
): { dist: number[][]; parent: Array<Array<CellCoord | null>> } {
  const dist: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const parent: Array<Array<CellCoord | null>> = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );
  const queue: CellCoord[] = [origin];
  dist[origin.r][origin.c] = 0;
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    const cell = cells[cur.r][cur.c];
    for (const dir of ALL_DIRECTIONS) {
      if (cell.walls[dir]) continue;
      const { dc, dr } = DIR_DELTA[dir];
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      if (dist[nr][nc] !== -1) continue;
      const nxt: CellCoord = { c: nc, r: nr };
      if (blockedEdges.some((e) => edgeMatches(cur, nxt, e.a, e.b))) continue;
      dist[nr][nc] = dist[cur.r][cur.c] + 1;
      parent[nr][nc] = cur;
      queue.push(nxt);
    }
  }
  return { dist, parent };
}

function reconstructTreePath(
  parent: Array<Array<CellCoord | null>>,
  goal: CellCoord
): CellCoord[] {
  const out: CellCoord[] = [];
  let cur: CellCoord | null = goal;
  while (cur) {
    out.push(cur);
    cur = parent[cur.r][cur.c];
  }
  out.reverse();
  return out;
}

function directionBetween(a: CellCoord, b: CellCoord): Direction {
  if (b.c > a.c) return 'right';
  if (b.c < a.c) return 'left';
  if (b.r > a.r) return 'down';
  return 'up';
}

function chaserBaseSpeed(role: ChaserRole, chapterId: number, episodeNum: number): number {
  const chapterBoost = (chapterId - 1) * 0.045;
  const epBoost = (episodeNum - 1) * 0.05;
  switch (role) {
    case 'wanderer':
      return 2.1 + chapterBoost * 0.6;
    case 'ambusher':
      return 2.3 + chapterBoost + epBoost * 0.7;
    case 'boss':
      return 2.55 + chapterBoost + epBoost * 0.6;
    case 'chaser':
    default:
      return 2.38 + chapterBoost + epBoost * 0.75;
  }
}

export interface GenerateMazeOptions {
  episode: EpisodeConfig;
  shuffleNonce?: number;
  compactMazes?: boolean;
  landscape?: boolean;
  peacefulMode?: boolean;
}

function buildMazeAttempt(
  episode: EpisodeConfig,
  cols: number,
  rows: number,
  seed: number,
  peacefulMode: boolean
): GeneratedMaze {
  const rng = createRng(seed);

  // 1. Initialize solid wall grid
  const cells: MazeCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      c,
      r,
      walls: { up: true, down: true, left: true, right: true },
    }))
  );

  // 2. Carve perfect spanning tree using Randomized DFS with gentle corridor momentum
  const start: CellCoord = { c: 0, r: 0 };
  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack: Array<{ c: number; r: number; lastDir: Direction | null }> = [
    { c: start.c, r: start.r, lastDir: null },
  ];
  visited[start.r][start.c] = true;

  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const neighbors: Array<{ dir: Direction; c: number; r: number }> = [];
    for (const dir of ALL_DIRECTIONS) {
      const { dc, dr } = DIR_DELTA[dir];
      const nc = top.c + dc;
      const nr = top.r + dr;
      if (nc >= 0 && nc < cols && nr >= 0 && nr < rows && !visited[nr][nc]) {
        neighbors.push({ dir, c: nc, r: nr });
      }
    }
    if (neighbors.length === 0) {
      stack.pop();
      continue;
    }

    // Slight corridor-continuation preference (~32%) makes corridors cleaner & enables ice runs
    let pick = neighbors[Math.floor(rng() * neighbors.length)];
    if (top.lastDir && rng() < 0.32) {
      const straight = neighbors.find((n) => n.dir === top.lastDir);
      if (straight) pick = straight;
    }

    cells[top.r][top.c].walls[pick.dir] = false;
    cells[pick.r][pick.c].walls[OPPOSITE_DIR[pick.dir]] = false;
    visited[pick.r][pick.c] = true;
    stack.push({ c: pick.c, r: pick.r, lastDir: pick.dir });
  }

  // 3. Pick goal as one of the farthest cells from start (prefer bottom-right quadrant feel)
  const { dist: baseDist, parent: baseParent } = getTreeDistances(cells, cols, rows, start);
  let goal: CellCoord = { c: cols - 1, r: rows - 1 };
  let bestGoalScore = -1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (c === start.c && r === start.r) continue;
      const d = baseDist[r][c];
      const cornerBias = (c + r) * 0.35;
      const score = d + cornerBias;
      if (score > bestGoalScore) {
        bestGoalScore = score;
        goal = { c, r };
      }
    }
  }

  const mainPath = reconstructTreePath(baseParent, goal);
  const mainPathKeys = new Set(mainPath.map((p) => cellKey(p.c, p.r)));

  // Track occupied cells so toys never collide awkwardly
  const occupied = new Set<string>([cellKey(start.c, start.r), cellKey(goal.c, goal.r)]);

  // 4. Constructively place Key+Gate and Switch+Bridge along the spanning-tree main path!
  // Because the maze is currently a tree, cutting an edge on mainPath strictly partitions
  // reachable cells into pre-cut vs post-cut regions -> guaranteed 100% solvable!
  const keyGates: KeyGate[] = [];
  const switchBridges: SwitchBridge[] = [];
  const cutEdges: Array<{ a: CellCoord; b: CellCoord }> = [];

  const desiredGates = Math.min(2, episode.mechanics.keyGates ?? 0);
  const desiredBridges = Math.min(1, episode.mechanics.switchBridges ?? 0);
  const totalBarriers = desiredGates + desiredBridges;

  // Build ordered list of barrier kinds to place along main path
  const barrierPlan: Array<'gate' | 'bridge'> = [];
  for (let i = 0; i < desiredGates; i++) barrierPlan.push('gate');
  for (let i = 0; i < desiredBridges; i++) barrierPlan.push('bridge');

  const usedCutIndices = new Set<number>();
  let colorIdx = 0;

  for (let bIdx = 0; bIdx < barrierPlan.length; bIdx++) {
    if (mainPath.length < 5) break;
    const fraction = (bIdx + 1) / (totalBarriers + 1);
    let cutIdx = Math.max(2, Math.min(mainPath.length - 2, Math.round(mainPath.length * fraction)));
    while (usedCutIndices.has(cutIdx) && cutIdx < mainPath.length - 2) cutIdx++;
    if (usedCutIndices.has(cutIdx)) continue;

    const from = mainPath[cutIdx - 1];
    const to = mainPath[cutIdx];
    const testBlocked = [...cutEdges, { a: from, b: to }];
    const { dist: preDist } = getTreeDistances(cells, cols, rows, start, testBlocked);

    // Find candidate trigger cells strictly reachable BEFORE this cut (prefer side branches!)
    const preCandidates: CellCoord[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (preDist[r][c] < 2) continue;
        const k = cellKey(c, r);
        if (occupied.has(k)) continue;
        if (sameCell({ c, r }, from) || sameCell({ c, r }, to)) continue;
        preCandidates.push({ c, r });
      }
    }
    if (preCandidates.length === 0) continue;

    // Sort candidates: prefer off-main-path side alcoves, farthest from start
    preCandidates.sort((a, b) => {
      const aOff = mainPathKeys.has(cellKey(a.c, a.r)) ? 0 : 1;
      const bOff = mainPathKeys.has(cellKey(b.c, b.r)) ? 0 : 1;
      if (aOff !== bOff) return bOff - aOff;
      return preDist[b.r][b.c] - preDist[a.r][a.c];
    });

    const pickPool = preCandidates.slice(0, Math.min(4, preCandidates.length));
    const triggerCell = pickPool[Math.floor(rng() * pickPool.length)];
    const color = GATE_COLORS[colorIdx % GATE_COLORS.length];
    colorIdx++;

    cutEdges.push({ a: from, b: to });
    usedCutIndices.add(cutIdx);
    occupied.add(cellKey(triggerCell.c, triggerCell.r));

    if (barrierPlan[bIdx] === 'gate') {
      keyGates.push({
        id: keyGates.length,
        color,
        keyCell: triggerCell,
        gateFrom: from,
        gateTo: to,
        gateDir: directionBetween(from, to),
        unlocked: false,
      });
    } else {
      switchBridges.push({
        id: switchBridges.length,
        color,
        switchCell: triggerCell,
        bridgeFrom: from,
        bridgeTo: to,
        bridgeDir: directionBetween(from, to),
        activated: false,
      });
    }
  }

  // Compute component ID for each cell relative to cutEdges so braid loops & portals never
  // accidentally short-circuit across a locked gate or unactivated bridge!
  const regionId: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  let nextRegion = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (regionId[r][c] !== -1) continue;
      const { dist: regDist } = getTreeDistances(cells, cols, rows, { c, r }, cutEdges);
      for (let rr = 0; rr < rows; rr++) {
        for (let cc = 0; cc < cols; cc++) {
          if (regDist[rr][cc] !== -1) regionId[rr][cc] = nextRegion;
        }
      }
      nextRegion++;
    }
  }

  // 5. Add Pac-Man Escape Loops (ONLY within the same cut-region so Key/Gates & Switches stay meaningful!)
  const braidRatio = episode.mechanics.braidRatio ?? 0;
  if (braidRatio > 0) {
    const deadEnds: CellCoord[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const w = cells[r][c].walls;
        const wallCount =
          (w.up ? 1 : 0) + (w.down ? 1 : 0) + (w.left ? 1 : 0) + (w.right ? 1 : 0);
        if (wallCount === 3) deadEnds.push({ c, r });
      }
    }
    shuffleInPlace(deadEnds, rng);
    const maxOpen = Math.max(2, Math.floor(cols * rows * braidRatio));
    let opened = 0;

    // First remove dead-end pockets to form smooth Pac-Man escape loops
    for (const de of deadEnds) {
      if (opened >= maxOpen) break;
      const closedDirs = shuffleInPlace(
        ALL_DIRECTIONS.filter((d) => cells[de.r][de.c].walls[d]),
        rng
      );
      for (const dir of closedDirs) {
        const { dc, dr } = DIR_DELTA[dir];
        const nc = de.c + dc;
        const nr = de.r + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        if (regionId[nr][nc] !== regionId[de.r][de.c]) continue;
        cells[de.r][de.c].walls[dir] = false;
        cells[nr][nc].walls[OPPOSITE_DIR[dir]] = false;
        opened++;
        break;
      }
    }

    // If still below loop target, open a few additional interior walls within the same region
    if (opened < maxOpen) {
      const interiorWalls: Array<{ c: number; r: number; dir: Direction; nc: number; nr: number }> = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          for (const dir of ['right', 'down'] as const) {
            if (!cells[r][c].walls[dir]) continue;
            const { dc, dr } = DIR_DELTA[dir];
            const nc = c + dc;
            const nr = r + dr;
            if (nc >= cols || nr >= rows) continue;
            if (regionId[nr][nc] !== regionId[r][c]) continue;
            interiorWalls.push({ c, r, dir, nc, nr });
          }
        }
      }
      shuffleInPlace(interiorWalls, rng);
      for (const w of interiorWalls) {
        if (opened >= maxOpen) break;
        cells[w.r][w.c].walls[w.dir] = false;
        cells[w.nr][w.nc].walls[OPPOSITE_DIR[w.dir]] = false;
        opened++;
      }
    }
  }

  const allFreeCells = (): CellCoord[] => {
    const list: CellCoord[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!occupied.has(cellKey(c, r))) {
          list.push({ c, r });
        }
      }
    }
    return list;
  };

  // Helper to check if a cell touches a gate or bridge edge
  const touchesBarrier = (cell: CellCoord): boolean =>
    cutEdges.some((e) => sameCell(e.a, cell) || sameCell(e.b, cell));

  // 6. Required Story Item
  let requiredItem: RequiredStoryItem | null = null;
  if (episode.mechanics.requiredItem) {
    const candidates = allFreeCells().filter(
      (cell) => !touchesBarrier(cell) && manhattan(cell, start) >= 2 && manhattan(cell, goal) >= 2
    );
    // Prefer off-main-path branches in an early region
    candidates.sort((a, b) => {
      const aOff = mainPathKeys.has(cellKey(a.c, a.r)) ? 0 : 1;
      const bOff = mainPathKeys.has(cellKey(b.c, b.r)) ? 0 : 1;
      if (aOff !== bOff) return bOff - aOff;
      return baseDist[b.r][b.c] - baseDist[a.r][a.c];
    });
    const pick =
      candidates[Math.floor(rng() * Math.min(4, Math.max(1, candidates.length)))] ??
      allFreeCells()[0];
    if (pick) {
      occupied.add(cellKey(pick.c, pick.r));
      requiredItem = { cell: pick, prop: episode.mechanics.requiredItem, collected: false };
    }
  }

  // 7. Color Portals (placed within same cut-region so barriers aren't bypassed, far apart for fun!)
  const portals: PortalPair[] = [];
  const portalCount = Math.min(2, episode.mechanics.portalPairs ?? 0);
  const portalColors: GateColor[] = ['aqua', 'violet'];
  for (let p = 0; p < portalCount; p++) {
    const free = shuffleInPlace(
      allFreeCells().filter((c) => !touchesBarrier(c) && manhattan(c, start) >= 1),
      rng
    );
    let pairFound: [CellCoord, CellCoord] | null = null;
    for (let i = 0; i < free.length && !pairFound; i++) {
      for (let j = i + 1; j < free.length; j++) {
        const a = free[i];
        const b = free[j];
        if (regionId[a.r][a.c] !== regionId[b.r][b.c]) continue;
        if (manhattan(a, b) >= Math.max(3, Math.floor((cols + rows) * 0.35))) {
          pairFound = [a, b];
          break;
        }
      }
    }
    if (pairFound) {
      occupied.add(cellKey(pairFound[0].c, pairFound[0].r));
      occupied.add(cellKey(pairFound[1].c, pairFound[1].r));
      portals.push({
        id: p,
        color: portalColors[p % portalColors.length],
        a: pairFound[0],
        b: pairFound[1],
      });
    }
  }

  // 8. Bonus Collectibles (2 or 3 stars/treats placed in inviting side alcoves!)
  const bonuses: BonusItem[] = [];
  const bonusTarget = Math.max(2, Math.min(3, episode.mechanics.bonusCount));
  const bonusCandidates = allFreeCells().filter((c) => !touchesBarrier(c));
  // Prefer dead-ends and side branches spread apart
  bonusCandidates.sort((a, b) => {
    const wa = cells[a.r][a.c].walls;
    const wb = cells[b.r][b.c].walls;
    const degA = (wa.up ? 0 : 1) + (wa.down ? 0 : 1) + (wa.left ? 0 : 1) + (wa.right ? 0 : 1);
    const degB = (wb.up ? 0 : 1) + (wb.down ? 0 : 1) + (wb.left ? 0 : 1) + (wb.right ? 0 : 1);
    const aOff = mainPathKeys.has(cellKey(a.c, a.r)) ? 0 : 1;
    const bOff = mainPathKeys.has(cellKey(b.c, b.r)) ? 0 : 1;
    const scoreA = aOff * 4 + (degA === 1 ? 3 : 0) + rng() * 1.5;
    const scoreB = bOff * 4 + (degB === 1 ? 3 : 0) + rng() * 1.5;
    return scoreB - scoreA;
  });

  for (const cand of bonusCandidates) {
    if (bonuses.length >= bonusTarget) break;
    if (bonuses.some((b) => manhattan(b.cell, cand) < 2)) continue;
    occupied.add(cellKey(cand.c, cand.r));
    bonuses.push({
      id: bonuses.length,
      cell: cand,
      prop: episode.bonusProp,
      collected: false,
    });
  }
  // Fallback if spread constraint was too tight on tiny 5x5 grids
  if (bonuses.length < bonusTarget) {
    for (const cand of allFreeCells()) {
      if (bonuses.length >= bonusTarget) break;
      occupied.add(cellKey(cand.c, cand.r));
      bonuses.push({
        id: bonuses.length,
        cell: cand,
        prop: episode.bonusProp,
        collected: false,
      });
    }
  }

  // 9. Slippery Ice Strips (straight open 2-3 cell corridor runs)
  const iceCells: CellCoord[] = [];
  const iceUsed = new Set<string>();
  const desiredIce = episode.mechanics.iceStrips ?? 0;
  if (desiredIce > 0) {
    const stripCandidates: CellCoord[][] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Horizontal run
        const hRun: CellCoord[] = [];
        let cc = c;
        while (cc < cols && !occupied.has(cellKey(cc, r)) && !touchesBarrier({ c: cc, r })) {
          hRun.push({ c: cc, r });
          if (cells[r][cc].walls.right || hRun.length >= 3) break;
          cc++;
        }
        if (hRun.length >= 2) stripCandidates.push(hRun);

        // Vertical run
        const vRun: CellCoord[] = [];
        let rr = r;
        while (rr < rows && !occupied.has(cellKey(c, rr)) && !touchesBarrier({ c, r: rr })) {
          vRun.push({ c, r: rr });
          if (cells[rr][c].walls.down || vRun.length >= 3) break;
          rr++;
        }
        if (vRun.length >= 2) stripCandidates.push(vRun);
      }
    }
    shuffleInPlace(stripCandidates, rng);
    let placedStrips = 0;
    for (const run of stripCandidates) {
      if (placedStrips >= desiredIce) break;
      if (run.some((cell) => iceUsed.has(cellKey(cell.c, cell.r)))) continue;
      for (const cell of run) {
        const k = cellKey(cell.c, cell.r);
        iceUsed.add(k);
        occupied.add(k);
        iceCells.push(cell);
      }
      placedStrips++;
    }
  }

  // 10. Boost Pads & Sticky Syrup Puddles
  const boostCells: CellCoord[] = [];
  const syrupCells: CellCoord[] = [];
  const floorPool = shuffleInPlace(
    allFreeCells().filter((c) => !touchesBarrier(c)),
    rng
  );
  const desiredBoost = episode.mechanics.boostCount ?? 0;
  for (let i = 0; i < desiredBoost && floorPool.length > 0; i++) {
    const pick = floorPool.pop()!;
    occupied.add(cellKey(pick.c, pick.r));
    boostCells.push(pick);
  }
  const desiredSyrup = episode.mechanics.syrupCount ?? 0;
  for (let i = 0; i < desiredSyrup && floorPool.length > 0; i++) {
    const pick = floorPool.pop()!;
    occupied.add(cellKey(pick.c, pick.r));
    syrupCells.push(pick);
  }

  // 11. Firefly Pickups (Chapter 6 Lantern Fog)
  const fireflies: FireflyPickup[] = [];
  const desiredFireflies = episode.mechanics.fireflyCount ?? 0;
  const fireflyPool = shuffleInPlace(
    allFreeCells().filter((c) => manhattan(c, start) >= 2),
    rng
  );
  for (let i = 0; i < desiredFireflies && fireflyPool.length > 0; i++) {
    const pick = fireflyPool.pop()!;
    occupied.add(cellKey(pick.c, pick.r));
    fireflies.push({ id: i, cell: pick, collected: false });
  }

  // 12. Rainbow Power Stars & Pac-Man Chasers (skipped cleanly when Peaceful Mode is ON!)
  const powerStars: RainbowPowerStar[] = [];
  const chasers: MazeChaser[] = [];

  if (!peacefulMode) {
    const startRegion = regionId[start.r][start.c];
    const desiredStars = Math.min(2, episode.mechanics.powerStars ?? 1);
    const starCandidates = shuffleInPlace(
      allFreeCells().filter((c) => !touchesBarrier(c) && manhattan(c, start) >= 2),
      rng
    );
    // Prefer placing first Power Star inside hero's starting region so kids can always reach it!
    starCandidates.sort((a, b) => {
      const aStartReg = regionId[a.r][a.c] === startRegion ? 1 : 0;
      const bStartReg = regionId[b.r][b.c] === startRegion ? 1 : 0;
      return bStartReg - aStartReg;
    });

    for (const cand of starCandidates) {
      if (powerStars.length >= desiredStars) break;
      if (powerStars.some((s) => manhattan(s.cell, cand) < 3)) continue;
      occupied.add(cellKey(cand.c, cand.r));
      powerStars.push({ id: powerStars.length, cell: cand, collected: false });
    }
    if (powerStars.length === 0 && starCandidates.length > 0) {
      const fallback = starCandidates[0];
      occupied.add(cellKey(fallback.c, fallback.r));
      powerStars.push({ id: 0, cell: fallback, collected: false });
    }

    // Place Chasers far from Start so kids always have safe reaction time!
    const desiredRoles = episode.mechanics.chasers ?? ['wanderer'];
    const kind = getChapterTheme(episode.chapterId).critterKind;
    const minDistFromStart = Math.max(3, Math.floor((cols + rows) * 0.34));

    const chaserCandidates: CellCoord[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell: CellCoord = { c, r };
        if (
          sameCell(cell, start) ||
          sameCell(cell, goal) ||
          touchesBarrier(cell) ||
          occupied.has(cellKey(c, r))
        ) {
          continue;
        }
        if (manhattan(cell, start) < minDistFromStart) continue;
        chaserCandidates.push(cell);
      }
    }

    // Fallback pool for tiny 5x5 grids
    if (chaserCandidates.length < desiredRoles.length) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cell: CellCoord = { c, r };
          if (sameCell(cell, start) || sameCell(cell, goal)) continue;
          if (manhattan(cell, start) >= 3 && !chaserCandidates.some((x) => sameCell(x, cell))) {
            chaserCandidates.push(cell);
          }
        }
      }
    }

    shuffleInPlace(chaserCandidates, rng);
    // Prefer starting region for first chaser so it can immediately patrol & engage!
    chaserCandidates.sort((a, b) => {
      const aReg = regionId[a.r][a.c] === startRegion ? 1 : 0;
      const bReg = regionId[b.r][b.c] === startRegion ? 1 : 0;
      if (aReg !== bReg) return bReg - aReg;
      return manhattan(b, start) - manhattan(a, start);
    });

    for (let i = 0; i < desiredRoles.length; i++) {
      const role = desiredRoles[i];
      const pick =
        chaserCandidates.find((cand) =>
          chasers.every((existing) => manhattan(existing.homeCell, cand) >= 2)
        ) ?? chaserCandidates[i];
      if (!pick) break;

      chasers.push({
        id: i,
        role,
        kind,
        homeCell: pick,
        x: pick.c + 0.5,
        y: pick.r + 0.5,
        facing: 'left',
        baseSpeed: chaserBaseSpeed(role, episode.chapterId, episode.episodeNum),
        mode: role === 'wanderer' ? 'patrol' : 'chase',
        graceTimer: 1.6 + i * 0.5,
        alertTimer: 0,
        confusedTimer: 0,
        napTimer: 0,
        dashCooldown: 4.5,
        dashTelegraph: 0,
        dashTimer: 0,
        dashDir: null,
        path: [],
        repathTimer: 0.25 * i,
      });
    }
  }

  return {
    cols,
    rows,
    cells,
    start,
    goal,
    bonuses,
    requiredItem,
    portals,
    keyGates,
    switchBridges,
    syrupCells,
    boostCells,
    iceCells,
    fireflies,
    powerStars,
    chasers,
    lanternFog: Boolean(episode.mechanics.lanternFog),
  };
}

/**
 * Generates a deterministic, mathematically verified solvable maze for the given episode.
 */
export function generateMaze({
  episode,
  shuffleNonce = 0,
  compactMazes = false,
  landscape = false,
  peacefulMode = false,
}: GenerateMazeOptions): GeneratedMaze {
  let cols = compactMazes ? Math.min(7, episode.cols) : episode.cols;
  let rows = compactMazes ? Math.min(7, episode.rows) : episode.rows;

  // In landscape (e.g. iPad), orient rectangular mazes wider than tall for bigger touch corridors
  if (landscape && rows > cols) {
    [cols, rows] = [rows, cols];
  }

  const baseSeed = episode.seed + shuffleNonce * 7919 + (compactMazes ? 313 : 0) + (landscape ? 17 : 0);

  for (let attempt = 0; attempt < 24; attempt++) {
    const candidate = buildMazeAttempt(episode, cols, rows, baseSeed + attempt * 997, peacefulMode);
    if (verifyMazeSolvable(candidate)) {
      return candidate;
    }
  }

  // Absolute failsafe: pure spanning tree with bonuses only (mathematically impossible to fail)
  const fallbackEpisode: EpisodeConfig = {
    ...episode,
    mechanics: { bonusCount: episode.mechanics.bonusCount, braidRatio: 0.16 },
  };
  return buildMazeAttempt(fallbackEpisode, cols, rows, baseSeed + 99991, peacefulMode);
}
