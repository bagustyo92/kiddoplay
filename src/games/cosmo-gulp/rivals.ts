import { CITY_GRID } from './catalog';
import type { SpatialHash2D } from './spatialHash';
import { isHoleInPlay } from './traffic';
import {
  FIXED_STEP_SEC,
  type AlienRingEntity,
  type CityPlan,
  type CosmoGulpDifficulty,
  type PropInstance,
  type RivalPersona,
} from './types';

const DT = FIXED_STEP_SEC;
const PITCH = CITY_GRID.block + CITY_GRID.road;

/** What a rival may know about the city. The engine implements it. */
export interface RivalWorld {
  readonly plan: CityPlan;
  readonly props: readonly PropInstance[];
  readonly rings: readonly AlienRingEntity[];
  readonly hash: SpatialHash2D;
  readonly difficulty: CosmoGulpDifficulty;
  /** True when bigger rivals must leave the player alone. */
  readonly gentle: boolean;
  mayHuntPlayer(): boolean;
  rng(): number;
  canTake(ring: AlienRingEntity, prop: PropInstance): boolean;
  /** True when something too big for this hole stands at the point. */
  isBlocked(x: number, z: number, ring: AlienRingEntity): boolean;
  /** Ring id of the current #1 leader, or -1 if unavailable. */
  getCrownId?(): number;
}

interface Traits {
  /** How far it looks for the next bite, on top of its own size. */
  sight: number;
  /** Extra distance at which it starts to run from a bigger hole. */
  caution: number;
  /** Radians per second. */
  agility: number;
  /** Seconds it sticks with one target. */
  patience: number;
}

const TRAITS: Record<RivalPersona, Traits> = {
  grazer: { sight: 11, caution: 6.5, agility: 5, patience: 3 },
  racer: { sight: 9, caution: 5, agility: 6.2, patience: 2.4 },
  hunter: { sight: 12, caution: 4, agility: 5.8, patience: 3 },
  sneak: { sight: 10, caution: 2.6, agility: 5.4, patience: 2.2 },
};

/** Share of its radius by which a hole stays inside the city edge. */
export const EDGE_SLIP = 0.6;
const CELL = 1.1;
const MAX_VISITS = 1500;
const STEP_X = [1, -1, 0, 0, 1, 1, -1, -1];
const STEP_Z = [0, 0, 1, -1, 1, -1, 1, -1];

export type Blocked = (x: number, z: number, ring: AlienRingEntity) => boolean;

/**
 * Finds the way round buildings with A* on a coarse grid. All buffers are reused, and cells are only
 * tested when the search reaches them, so a normal request costs a few dozen lookups.
 */
export class StreetGuide {
  private readonly size: number;
  private readonly cost: Float32Array;
  private readonly from: Int32Array;
  /** Search number in which a cell was last opened, and last closed. */
  private readonly opened: Uint32Array;
  private readonly closed: Uint32Array;
  private readonly heap: Int32Array;
  private readonly rank: Float32Array;
  private heapSize = 0;
  private search = 0;

  constructor(
    private readonly half: number,
    private readonly blocked: Blocked,
  ) {
    this.size = Math.ceil((half * 2) / CELL);
    const cells = this.size * this.size;
    this.cost = new Float32Array(cells);
    this.from = new Int32Array(cells);
    this.opened = new Uint32Array(cells);
    this.closed = new Uint32Array(cells);
    this.heap = new Int32Array(cells * 2);
    this.rank = new Float32Array(cells * 2);
  }

  private cellOf(v: number): number {
    return Math.max(0, Math.min(this.size - 1, Math.floor((v + this.half) / CELL)));
  }

  private centre(i: number): number {
    return -this.half + (i + 0.5) * CELL;
  }

  private push(cell: number, rank: number): void {
    const { heap, rank: ranks } = this;
    if (this.heapSize >= heap.length) return;
    let i = this.heapSize++;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (ranks[up] <= rank) break;
      heap[i] = heap[up];
      ranks[i] = ranks[up];
      i = up;
    }
    heap[i] = cell;
    ranks[i] = rank;
  }

  private pop(): number {
    const { heap, rank: ranks } = this;
    const top = heap[0];
    const last = heap[--this.heapSize];
    const lastRank = ranks[this.heapSize];
    let i = 0;
    for (;;) {
      let child = i * 2 + 1;
      if (child >= this.heapSize) break;
      if (child + 1 < this.heapSize && ranks[child + 1] < ranks[child]) child++;
      if (ranks[child] >= lastRank) break;
      heap[i] = heap[child];
      ranks[i] = ranks[child];
      i = child;
    }
    heap[i] = last;
    ranks[i] = lastRank;
    return top;
  }

  /** True when the hole can glide straight to the point. */
  isOpen(ring: AlienRingEntity, tx: number, tz: number): boolean {
    const dx = tx - ring.x;
    const dz = tz - ring.z;
    const d = Math.hypot(dx, dz);
    const near = Math.max(0, d - ring.radius * 0.8);
    for (let s = 1.2; s < near; s += 1.4) {
      if (this.blocked(ring.x + (dx * s) / d, ring.z + (dz * s) / d, ring)) return false;
    }
    return true;
  }

  /** Writes the next point to steer for into `out`. False when the target cannot be reached. */
  route(ring: AlienRingEntity, tx: number, tz: number, out: { x: number; z: number }): boolean {
    out.x = tx;
    out.z = tz;
    if (this.isOpen(ring, tx, tz)) return true;

    const { size, cost, from, opened, closed } = this;
    const search = ++this.search;
    const start = this.cellOf(ring.z) * size + this.cellOf(ring.x);
    const reach = ring.radius * 0.8;
    // The city edge stops the middle of a hole here, so no path may run further out.
    const limit = this.half - ring.radius * EDGE_SLIP;
    this.heapSize = 0;
    cost[start] = 0;
    from[start] = -1;
    opened[start] = search;
    this.push(start, 0);
    let end = -1;
    for (let visits = 0; this.heapSize > 0 && visits < MAX_VISITS; visits++) {
      const cell = this.pop();
      if (closed[cell] === search) continue;
      closed[cell] = search;
      const cx = cell % size;
      const cz = (cell - cx) / size;
      if (Math.hypot(this.centre(cx) - tx, this.centre(cz) - tz) < Math.max(CELL, reach)) {
        end = cell;
        break;
      }
      for (let k = 0; k < 8; k++) {
        const nx = cx + STEP_X[k];
        const nz = cz + STEP_Z[k];
        if (nx < 0 || nz < 0 || nx >= size || nz >= size) continue;
        const next = nz * size + nx;
        if (closed[next] === search) continue;
        const known = opened[next] === search;
        const total = cost[cell] + (k < 4 ? CELL : CELL * 1.42);
        if (known && total >= cost[next]) continue;
        const x = this.centre(nx);
        const z = this.centre(nz);
        if (!known && (Math.abs(x) > limit || Math.abs(z) > limit || this.blocked(x, z, ring))) {
          closed[next] = search;
          continue;
        }
        opened[next] = search;
        cost[next] = total;
        from[next] = cell;
        this.push(next, total + Math.hypot(x - tx, z - tz));
      }
    }
    if (end < 0) return false;

    // The furthest point of the path that is in plain sight, so the hole cuts corners smoothly.
    for (let cell = end; cell >= 0 && cell !== start; cell = from[cell]) {
      const cx = cell % size;
      out.x = this.centre(cx);
      out.z = this.centre((cell - cx) / size);
      if (this.isOpen(ring, out.x, out.z)) return true;
    }
    return true;
  }
}

class Mind {
  prop = -1;
  hole = -1;
  /** A place to go to when nothing close is worth it. */
  pointX = 0;
  pointZ = 0;
  hasPoint = false;
  decideIn = 0;
  routeIn = 0;
  readonly via = { x: 0, z: 0 };
  heading = 0;
  fleeFor = 0;
  fleeX = 0;
  fleeZ = 0;
  chaseFor = 0;
  restFor = 0;
  checkIn = 0.6;
  checkX = 0;
  checkZ = 0;
  detourFor = 0;
  detourX = 0;
  detourZ = 0;
  /** The last few targets that could not be reached. */
  readonly avoid = new Int32Array(6).fill(-1);
  avoidAt = 0;
  avoidFor = 0;
}

/** Decides where each rival wants to go. The engine turns that into movement. */
export class RivalMinds {
  /** Result of the last `think`: a unit direction. */
  moveX = 0;
  moveZ = 0;
  private readonly minds: Mind[] = [];
  private readonly found: number[] = [];
  private readonly blockWorth: Float32Array;
  private readonly guide: StreetGuide;

  constructor(private readonly world: RivalWorld) {
    for (const ring of world.rings) {
      const mind = new Mind();
      mind.heading = world.rng() * Math.PI * 2;
      // Staggered, so the rivals never all think in the same step.
      mind.decideIn = ring.id * 0.07;
      mind.checkX = ring.x;
      mind.checkZ = ring.z;
      this.minds.push(mind);
    }
    this.guide = new StreetGuide(world.plan.half, (x, z, ring) => world.isBlocked(x, z, ring));
    this.blockWorth = new Float32Array(world.plan.blocks.length);
  }

  /** Forgets everything after a rival was eaten or put somewhere else. */
  reset(ring: AlienRingEntity): void {
    const m = this.minds[ring.id];
    m.prop = m.hole = -1;
    m.hasPoint = false;
    m.decideIn = m.fleeFor = m.chaseFor = m.detourFor = 0;
    m.checkIn = 0.8;
    m.checkX = ring.x;
    m.checkZ = ring.z;
  }

  think(ring: AlienRingEntity): void {
    const m = this.minds[ring.id];
    const persona = ring.persona ?? 'grazer';
    const traits = TRAITS[persona];
    m.decideIn -= DT;
    m.routeIn -= DT;
    m.fleeFor -= DT;
    m.chaseFor -= DT;
    m.restFor -= DT;
    m.detourFor -= DT;
    m.avoidFor -= DT;

    this.lookForDanger(ring, m, persona, traits);
    this.checkProgress(ring, m);

    let wantX: number;
    let wantZ: number;
    if (m.fleeFor > 0) {
      wantX = m.fleeX;
      wantZ = m.fleeZ;
      m.prop = -1;
      m.hole = -1;
      m.decideIn = 0;
    } else if (m.detourFor > 0) {
      wantX = m.detourX;
      wantZ = m.detourZ;
    } else {
      if (m.decideIn <= 0 || !this.stillWanted(ring, m)) this.decide(ring, m, persona, traits);
      let tx = m.pointX;
      let tz = m.pointZ;
      if (m.hole >= 0) {
        const prey = this.world.rings[m.hole];
        // Aim a little ahead of a moving hole.
        tx = prey.x + prey.vx * 0.25;
        tz = prey.z + prey.vz * 0.25;
      } else if (m.prop >= 0) {
        tx = this.world.props[m.prop].x;
        tz = this.world.props[m.prop].z;
      }
      if (m.routeIn <= 0 || (m.hole >= 0 && m.routeIn < 0.5)) {
        m.routeIn = 0.8;
        if (!this.guide.route(ring, tx, tz, m.via)) {
          this.giveUp(ring, m);
          m.routeIn = 0.3;
        }
      }
      wantX = m.via.x - ring.x;
      wantZ = m.via.z - ring.z;
      if (Math.abs(wantX) + Math.abs(wantZ) < 1) {
        m.routeIn = 0;
        if (m.hasPoint && Math.abs(tx - ring.x) + Math.abs(tz - ring.z) < 3) m.decideIn = 0;
      }
    }

    if (Math.abs(wantX) + Math.abs(wantZ) > 0.05) {
      let turn = Math.atan2(wantX, wantZ) - m.heading;
      turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      const limit = traits.agility * (m.fleeFor > 0 ? 1.5 : 1) * DT;
      m.heading += turn > limit ? limit : turn < -limit ? -limit : turn;
    }
    this.moveX = Math.sin(m.heading);
    this.moveZ = Math.cos(m.heading);
  }

  private lookForDanger(ring: AlienRingEntity, m: Mind, persona: RivalPersona, traits: Traits): void {
    if (ring.shieldTimer > 0) return;
    let x = 0;
    let z = 0;
    let close = 0;
    for (const other of this.world.rings) {
      if (other.id === ring.id || !isHoleInPlay(other)) continue;
      const bigger = other.level > ring.level;
      // While the player is off limits, a bigger rival also keeps out of the way.
      const polite = other.isPlayer && !bigger && !this.world.mayHuntPlayer();
      if (!bigger && !polite) continue;
      const dx = ring.x - other.x;
      const dz = ring.z - other.z;
      const d = Math.hypot(dx, dz) || 0.01;
      const margin = polite ? 2 : traits.caution + (persona === 'sneak' ? 0 : other.level - ring.level) * 0.4;
      const reach = other.radius + ring.radius * 0.5 + margin;
      if (d >= reach) continue;
      const w = 1 - d / reach;
      x += (dx / d) * w;
      z += (dz / d) * w;
      if (w > close) close = w;
    }
    // A running hole keeps its line for a moment instead of changing its mind every step.
    if (close <= 0 || (m.fleeFor > 0.12 && close < 0.45)) return;
    const len = Math.hypot(x, z);
    if (len < 1e-3) return;
    x /= len;
    z /= len;

    // Near the edge the outward part turns into running along it, towards the longer side.
    const limit = this.world.plan.half - 7;
    if (Math.abs(ring.x) > limit && x * ring.x > 0) {
      x = -Math.sign(ring.x) * 0.25;
      z = Math.abs(z) > 0.3 ? Math.sign(z) : ring.z > 0 ? -1 : 1;
    }
    if (Math.abs(ring.z) > limit && z * ring.z > 0) {
      z = -Math.sign(ring.z) * 0.25;
      x = Math.abs(x) > 0.3 ? Math.sign(x) : ring.x > 0 ? -1 : 1;
    }
    m.fleeX = x;
    m.fleeZ = z;
    m.fleeFor = 0.4;
  }

  /** Notices when a rival has not moved for a while and sends it another way. */
  private checkProgress(ring: AlienRingEntity, m: Mind): void {
    m.checkIn -= DT;
    if (m.checkIn > 0) return;
    const moved = Math.hypot(ring.x - m.checkX, ring.z - m.checkZ);
    m.checkIn = 0.5;
    m.checkX = ring.x;
    m.checkZ = ring.z;
    if (moved > 1.1 || ring.dizzyTimer > 0) return;
    this.giveUp(ring, m);
    m.fleeFor = 0;
    // The first open direction, starting from a random side.
    const start = Math.floor(this.world.rng() * 8);
    for (let i = 0; i < 8; i++) {
      const a = ((start + i) / 8) * Math.PI * 2;
      const x = Math.sin(a);
      const z = Math.cos(a);
      const step = ring.radius + 2.5;
      const edge = this.world.plan.half - ring.radius;
      if (Math.abs(ring.x + x * step) > edge || Math.abs(ring.z + z * step) > edge) continue;
      if (this.world.isBlocked(ring.x + x * step, ring.z + z * step, ring)) continue;
      m.detourX = x;
      m.detourZ = z;
      m.heading = a;
      m.detourFor = 0.7;
      return;
    }
  }

  private stillWanted(ring: AlienRingEntity, m: Mind): boolean {
    if (m.hole >= 0) {
      const prey = this.world.rings[m.hole];
      return m.chaseFor > 0 && isHoleInPlay(prey) && prey.shieldTimer <= 0 && prey.level < ring.level;
    }
    if (m.prop >= 0) {
      const prop = this.world.props[m.prop];
      return prop.state !== 'swallowed' && prop.state !== 'swallowing' && this.world.canTake(ring, prop);
    }
    return m.hasPoint;
  }

  /** Drops a target that cannot be reached, leaves it alone for a while and strolls to a crossing. */
  private giveUp(ring: AlienRingEntity, m: Mind): void {
    if (m.prop >= 0) {
      m.avoid[m.avoidAt] = m.prop;
      m.avoidAt = (m.avoidAt + 1) % m.avoid.length;
      m.avoidFor = 9;
    }
    m.prop = m.hole = -1;
    this.goToCrossing(ring, m);
  }

  /** A crossing one or two blocks away. Streets are always open, so this never fails. */
  private goToCrossing(ring: AlienRingEntity, m: Mind): void {
    const { junctions } = this.world.plan;
    const first = Math.floor(this.world.rng() * junctions.length);
    for (let i = 0; i < junctions.length; i++) {
      const j = junctions[(first + i) % junctions.length];
      const d = Math.hypot(j.x - ring.x, j.z - ring.z);
      if (d < 14 || d > 45) continue;
      this.goTo(m, j.x, j.z);
      break;
    }
    m.decideIn = 2.2;
    m.routeIn = 0;
  }

  private decide(ring: AlienRingEntity, m: Mind, persona: RivalPersona, traits: Traits): void {
    m.prop = -1;
    m.hole = -1;
    m.hasPoint = false;
    m.routeIn = 0;
    m.decideIn = traits.patience * (0.7 + this.world.rng() * 0.6);

    if (this.chooseHole(ring, m, persona)) return;

    // A sneak feeds itself first. At LV 1 or 2 there is nothing in the leftovers it could eat.
    if (persona === 'sneak' && ring.level >= 3) {
      const host = this.biggestOther(ring);
      if (host) {
        const speed = Math.hypot(host.vx, host.vz) || 1;
        const back = host.radius + ring.radius + 5;
        const x = host.x - (host.vx / speed) * back;
        const z = host.z - (host.vz / speed) * back;
        if (Math.hypot(x - ring.x, z - ring.z) > 16) {
          this.goTo(m, x, z);
          return;
        }
      }
    }

    m.prop = this.bestProp(ring, m, traits.sight + ring.radius * 2);
    // A racer leaves for the next busy block as soon as the current one runs dry.
    if (m.prop >= 0 && (persona !== 'racer' || this.found.length > 5)) return;
    if (this.goToBusyBlock(ring, m, persona === 'racer' ? 60 : 24)) m.prop = -1;
    else if (m.prop < 0) this.goToCrossing(ring, m);
  }

  private goTo(m: Mind, x: number, z: number): void {
    const edge = this.world.plan.half - 4;
    m.pointX = Math.max(-edge, Math.min(edge, x));
    m.pointZ = Math.max(-edge, Math.min(edge, z));
    m.hasPoint = true;
  }

  private chooseHole(ring: AlienRingEntity, m: Mind, persona: RivalPersona): boolean {
    if (m.restFor > 0) return false;
    const { difficulty } = this.world;
    const crownId = this.world.getCrownId?.() ?? -1;
    const baseRange = persona === 'hunter' ? 32 : 12;
    let best = -1;
    let bestScore = 0;
    for (const prey of this.world.rings) {
      if (prey.id === ring.id || !isHoleInPlay(prey) || prey.shieldTimer > 0 || prey.level >= ring.level) continue;
      const isCrown = prey.id === crownId;
      if (prey.isPlayer) {
        if (!this.world.mayHuntPlayer()) continue;
        if (difficulty === 'arcade' && persona !== 'hunter' && (!isCrown || this.world.rng() > 0.65)) continue;
      }
      const d = Math.hypot(prey.x - ring.x, prey.z - ring.z);
      const range = isCrown ? Math.max(baseRange, 22) : baseRange;
      if (d > range + ring.radius) continue;
      const crownBoost = isCrown ? 1.8 : 1;
      const score = ((6 + prey.level) * crownBoost) / (d + 4);
      if (score > bestScore) {
        bestScore = score;
        best = prey.id;
      }
    }
    if (best < 0) return false;
    m.hole = best;
    m.chaseFor = persona === 'hunter' || best === crownId ? 5 : 2.2;
    m.decideIn = m.chaseFor;
    m.restFor = m.chaseFor + (persona === 'hunter' ? 3 : 6.5) + this.world.rng() * 3;
    return true;
  }

  private biggestOther(ring: AlienRingEntity): AlienRingEntity | null {
    let best: AlienRingEntity | null = null;
    for (const other of this.world.rings) {
      if (other.id === ring.id || !isHoleInPlay(other)) continue;
      if (other.isPlayer && this.world.gentle) continue;
      if (!best || other.xp > best.xp) best = other;
    }
    return best;
  }

  private bestProp(ring: AlienRingEntity, m: Mind, range: number): number {
    const { hash, props } = this.world;
    const count = hash.queryCircle(ring.x, ring.z, range, this.found);
    const hx = Math.sin(m.heading);
    const hz = Math.cos(m.heading);
    let best = -1;
    let bestScore = 0;
    let usable = 0;
    for (let i = 0; i < count; i++) {
      const p = props[this.found[i]];
      if (p.state === 'swallowed' || p.state === 'swallowing' || !this.world.canTake(ring, p)) continue;
      if (m.avoidFor > 0 && m.avoid.includes(p.id)) continue;
      this.found[usable++] = p.id;
      const dx = p.x - ring.x;
      const dz = p.z - ring.z;
      const d = Math.hypot(dx, dz) + 0.01;
      const ahead = (dx * hx + dz * hz) / d;
      const worth = p.behavior === 'loot-convoy' ? 26 : p.behavior === 'powerup' ? 14 : p.xpValue;
      // Things ahead win over things behind, so it sweeps along instead of zigzagging.
      const score = (Math.sqrt(worth) * (1.25 + ahead * 0.55)) / (d + 2.5);
      if (score > bestScore) {
        bestScore = score;
        best = p.id;
      }
    }
    this.found.length = usable;
    return best;
  }

  /** Heads for the block with the most to eat. A larger `stride` makes far blocks more attractive. */
  private goToBusyBlock(ring: AlienRingEntity, m: Mind, stride: number): boolean {
    const { plan, props } = this.world;
    const worth = this.blockWorth;
    worth.fill(0);
    const cols = Math.round(Math.sqrt(plan.blocks.length));
    for (const p of props) {
      if (p.state !== 'sleeping' || !this.world.canTake(ring, p)) continue;
      const col = Math.max(0, Math.min(cols - 1, Math.floor((p.x + plan.half - CITY_GRID.road / 2) / PITCH)));
      const row = Math.max(0, Math.min(cols - 1, Math.floor((p.z + plan.half - CITY_GRID.road / 2) / PITCH)));
      worth[row * cols + col] += p.xpValue;
    }
    let best = -1;
    let bestScore = 0;
    for (let i = 0; i < plan.blocks.length; i++) {
      const b = plan.blocks[i];
      const d = Math.hypot(b.x - ring.x, b.z - ring.z);
      let crowd = 0;
      for (const other of this.world.rings) {
        if (other.id !== ring.id && isHoleInPlay(other) && Math.hypot(other.x - b.x, other.z - b.z) < 16) crowd++;
      }
      const score = (worth[i] * (0.8 + this.world.rng() * 0.4)) / ((d + stride) * (1 + crowd * 0.6));
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best < 0) return false;
    const b = plan.blocks[best];
    this.goTo(m, b.x + (this.world.rng() - 0.5) * 8, b.z + (this.world.rng() - 0.5) * 8);
    m.decideIn = 3.5;
    return true;
  }
}
