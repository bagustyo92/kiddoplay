import { PROP_SPECS } from './catalog';
import { FIXED_STEP_SEC, type AlienRingEntity, type CityPlan, type LaneLoop, type PropInstance } from './types';

const DT = FIXED_STEP_SEC;
const CORNER_RADIUS = 2.4;
const QUARTER_ARC = (Math.PI / 2) * CORNER_RADIUS;
const CRUISE_SPEED = 5.6;
const BUMPER_GAP = 1.6;
export const MAX_WALKERS = 24;

const WALK_SPEED = 0.95;
const FLEE_SPEED = 3.7;
const HOP_HEIGHT = 0.16;

export const isHoleInPlay = (r: AlienRingEntity): boolean => r.respawnTimer <= 0 && !r.eliminated;

/** Where a vehicle starts: its loop, and how far round it is. */
export interface TrafficStart {
  id: number;
  lane: number;
  distance: number;
}

/** One loop as straight runs joined by quarter circles, addressed by distance driven. */
export class LanePath {
  readonly length: number;
  private readonly corners: LaneLoop['points'];
  /** Distance at which the run leaving corner i starts, after that corner's arc. */
  private readonly runStart: number[] = [];
  private readonly runLength: number[] = [];
  x = 0;
  z = 0;
  yaw = 0;

  constructor(loop: LaneLoop) {
    this.corners = loop.points;
    let s = 0;
    for (let i = 0; i < this.corners.length; i++) {
      const a = this.corners[i];
      const b = this.corners[(i + 1) % this.corners.length];
      const run = Math.abs(b.x - a.x) + Math.abs(b.z - a.z) - CORNER_RADIUS * 2;
      this.runStart.push(s);
      this.runLength.push(run);
      s += run + QUARTER_ARC;
    }
    this.length = s;
  }

  /** Writes the pose at a distance into x, z and yaw. */
  locate(distance: number): void {
    let s = distance % this.length;
    if (s < 0) s += this.length;
    const n = this.corners.length;
    let i = n - 1;
    while (i > 0 && this.runStart[i] > s) i--;
    const a = this.corners[i];
    const b = this.corners[(i + 1) % n];
    const dx = Math.sign(b.x - a.x);
    const dz = Math.sign(b.z - a.z);
    const along = s - this.runStart[i];
    const run = this.runLength[i];
    const heading = Math.atan2(dx, dz);
    if (along <= run) {
      this.x = a.x + dx * (CORNER_RADIUS + along);
      this.z = a.z + dz * (CORNER_RADIUS + along);
      this.yaw = heading;
      return;
    }
    // Right-hand turn: the circle's centre lies to the right of the direction of travel.
    const t = (along - run) / CORNER_RADIUS;
    const forward = Math.sin(t) * CORNER_RADIUS;
    const side = (1 - Math.cos(t)) * CORNER_RADIUS;
    this.x = b.x - dx * (CORNER_RADIUS - forward) - dz * side;
    this.z = b.z - dz * (CORNER_RADIUS - forward) + dx * side;
    this.yaw = heading - t;
  }
}

/** Drives every vehicle round its loop. It only moves props that are still on the street. */
export class Traffic {
  private readonly paths: LanePath[];
  private readonly ids: number[] = [];
  private readonly lane: number[] = [];
  private readonly distance: number[] = [];
  private readonly speed: number[] = [];
  /** Vehicle in front on the same loop, as an index into `ids`. */
  private readonly ahead: number[] = [];

  /** `starts` lists the vehicles of each loop in driving order. */
  constructor(
    plan: CityPlan,
    private readonly props: readonly PropInstance[],
    starts: readonly TrafficStart[],
  ) {
    this.paths = plan.lanes.map((l) => new LanePath(l));
    const firstOfLane = new Map<number, number>();
    starts.forEach(({ id, lane, distance }, i) => {
      this.ids.push(id);
      this.lane.push(lane);
      this.distance.push(distance);
      this.speed.push(CRUISE_SPEED);
      const first = firstOfLane.get(lane);
      if (first === undefined) firstOfLane.set(lane, i);
      else this.ahead[i - 1] = i;
      this.ahead.push(first ?? i);
    });
  }

  get vehicleIds(): readonly number[] {
    return this.ids;
  }

  private pose(i: number): void {
    const path = this.paths[this.lane[i]];
    const p = this.props[this.ids[i]];
    path.locate(this.distance[i]);
    p.x = path.x;
    p.z = path.z;
    p.yaw = path.yaw;
  }

  private onStreet(i: number): boolean {
    const state = this.props[this.ids[i]].state;
    return state === 'sleeping' || state === 'wobbling';
  }

  /** Clear road in front of the bumper, limited by the next vehicle and by holes too small to eat this one. */
  private clearance(i: number, rings: readonly AlienRingEntity[]): number {
    const p = this.props[this.ids[i]];
    const path = this.paths[this.lane[i]];
    const half = PROP_SPECS[p.archetype].halfZ;
    let room = 40;

    let next = this.ahead[i];
    for (let guard = 0; next !== i && !this.onStreet(next) && guard < this.ids.length; guard++) next = this.ahead[next];
    if (next !== i && this.onStreet(next)) {
      let gap = this.distance[next] - this.distance[i];
      if (gap <= 0) gap += path.length;
      room = gap - half - PROP_SPECS[this.props[this.ids[next]].archetype].halfZ;
    }

    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      if (ring.level >= p.level || !isHoleInPlay(ring)) continue;
      const reach = ring.radius + 14;
      if (Math.abs(ring.x - p.x) > reach || Math.abs(ring.z - p.z) > reach) continue;
      const touch = ring.radius * 0.85 + PROP_SPECS[p.archetype].halfX;
      for (let d = 0.6; d < 7.5; d += 1.2) {
        if (d >= room) break;
        path.locate(this.distance[i] + half + d);
        const dx = path.x - ring.x;
        const dz = path.z - ring.z;
        if (dx * dx + dz * dz < touch * touch) {
          room = Math.max(0, d - 0.6);
          break;
        }
      }
    }
    return room;
  }

  step(rings: readonly AlienRingEntity[]): void {
    for (let i = 0; i < this.ids.length; i++) {
      if (!this.onStreet(i)) continue;
      const room = this.clearance(i, rings) - BUMPER_GAP;
      const wanted = room <= 0 ? 0 : Math.min(CRUISE_SPEED, room * 1.6);
      // Brakes are stronger than the engine, so a car never slides into a hole that stops in front of it.
      const rate = wanted < this.speed[i] ? 22 : 5;
      const change = wanted - this.speed[i];
      this.speed[i] += Math.max(-rate * DT, Math.min(rate * DT, change));
      if (this.speed[i] < 0.01) continue;
      this.distance[i] = (this.distance[i] + this.speed[i] * DT) % this.paths[this.lane[i]].length;
      this.pose(i);
    }
  }

  /** Returns a swallowed vehicle to its loop at the furthest clear off-camera point with safe bumper gap. */
  respawnVehicle(
    propId: number,
    rings: readonly AlienRingEntity[],
    isVisible: (x: number, z: number, pad?: number) => boolean,
  ): boolean {
    const i = this.ids.indexOf(propId);
    if (i < 0) return false;
    const p = this.props[propId];
    if (p.state !== 'swallowed') return false;
    const path = this.paths[this.lane[i]];
    const halfZ = PROP_SPECS[p.archetype].halfZ;
    const player = rings[0];
    const startOffset = this.distance[i] + path.length * 0.5;
    let bestDist = -1;
    let bestScore = -1;

    for (let s = 0; s < 12; s++) {
      const cand = (startOffset + (s / 12) * path.length) % path.length;
      path.locate(cand);
      if (isVisible(path.x, path.z, 3)) continue;

      let clear = true;
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        if (!isHoleInPlay(ring)) continue;
        if (Math.hypot(ring.x - path.x, ring.z - path.z) < ring.radius + halfZ + 4) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      for (let j = 0; j < this.ids.length; j++) {
        if (j === i || this.lane[j] !== this.lane[i] || !this.onStreet(j)) continue;
        let gap = Math.abs(this.distance[j] - cand);
        gap = Math.min(gap, path.length - gap);
        const minGap = halfZ + PROP_SPECS[this.props[this.ids[j]].archetype].halfZ + BUMPER_GAP * 2.5;
        if (gap < minGap) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const score = Math.hypot(path.x - player.x, path.z - player.z);
      if (score > bestScore) {
        bestScore = score;
        bestDist = cand;
      }
    }
    if (bestDist < 0) return false;

    this.distance[i] = bestDist;
    this.speed[i] = CRUISE_SPEED * 0.6;
    this.pose(i);
    p.prevX = p.x;
    p.prevZ = p.z;
    p.prevYaw = p.yaw;
    p.y = 0;
    p.vx = p.vz = p.tiltX = p.tiltZ = p.tiltVx = p.tiltVz = 0;
    p.swallowProgress = 0;
    p.swallowedBy = -1;
    p.wiggleHint = 0;
    p.boingTimer = 0;
    p.state = 'sleeping';
    return true;
  }
}

export type IsClear = (x: number, z: number, radius: number) => boolean;

/** Toy figures and ducks: short hops round their own spot, quick hops away from any hole. */
export class Walkers {
  private readonly ids: number[] = [];
  private readonly homeX: Float32Array;
  private readonly homeZ: Float32Array;
  private readonly range: Float32Array;
  /** Rectangle the walker never leaves: its own block. */
  private readonly bounds: Float32Array;
  private readonly goalX: Float32Array;
  private readonly goalZ: Float32Array;
  private readonly pause: Float32Array;
  private readonly hop: Float32Array;

  constructor(
    plan: CityPlan,
    private readonly props: readonly PropInstance[],
    private readonly rng: () => number,
    private readonly isClear: IsClear,
  ) {
    for (const p of props) {
      if (p.behavior !== 'walker' || p.state === 'swallowed') continue;
      if (this.ids.length < MAX_WALKERS) this.ids.push(p.id);
      else p.behavior = 'static';
    }
    const n = this.ids.length;
    this.homeX = new Float32Array(n);
    this.homeZ = new Float32Array(n);
    this.range = new Float32Array(n);
    this.bounds = new Float32Array(n * 4);
    this.goalX = new Float32Array(n);
    this.goalZ = new Float32Array(n);
    this.pause = new Float32Array(n);
    this.hop = new Float32Array(n);
    this.ids.forEach((id, i) => {
      const p = props[id];
      this.homeX[i] = this.goalX[i] = p.x;
      this.homeZ[i] = this.goalZ[i] = p.z;
      this.range[i] = p.archetype === 'duck' ? 0.9 : 2.2;
      this.pause[i] = rng() * 2;
      const block = plan.blocks.find((b) => Math.abs(p.x - b.x) <= b.halfX && Math.abs(p.z - b.z) <= b.halfZ);
      const b = block ?? { x: 0, z: 0, halfX: plan.half, halfZ: plan.half };
      this.bounds.set([b.x - b.halfX + 0.5, b.x + b.halfX - 0.5, b.z - b.halfZ + 0.5, b.z + b.halfZ - 0.5], i * 4);
    });
  }

  get walkerIds(): readonly number[] {
    return this.ids;
  }

  private tryMove(i: number, p: PropInstance, dx: number, dz: number): boolean {
    const o = i * 4;
    const x = Math.max(this.bounds[o], Math.min(this.bounds[o + 1], p.x + dx));
    const z = Math.max(this.bounds[o + 2], Math.min(this.bounds[o + 3], p.z + dz));
    if (Math.abs(x - p.x) + Math.abs(z - p.z) < 0.004 || !this.isClear(x, z, 0.3)) return false;
    p.x = x;
    p.z = z;
    return true;
  }

  private turnTo(p: PropInstance, dx: number, dz: number): void {
    let turn = Math.atan2(dx, dz) - p.yaw;
    turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
    p.yaw += turn * Math.min(1, DT * 10);
  }

  step(rings: readonly AlienRingEntity[]): void {
    for (let i = 0; i < this.ids.length; i++) {
      const p = this.props[this.ids[i]];
      if (p.state === 'swallowing' || p.state === 'swallowed') continue;

      let awayX = 0;
      let awayZ = 0;
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        if (!isHoleInPlay(ring)) continue;
        const dx = p.x - ring.x;
        const dz = p.z - ring.z;
        const scare = ring.radius + 2.6;
        const d2 = dx * dx + dz * dz;
        if (d2 >= scare * scare || d2 < 1e-4) continue;
        const d = Math.sqrt(d2);
        const w = (1 - d / scare) / d;
        awayX += dx * w;
        awayZ += dz * w;
      }

      const away = Math.hypot(awayX, awayZ);
      let moving = false;
      let pace = 9;
      if (away > 1e-4) {
        const ux = awayX / away;
        const uz = awayZ / away;
        const d = FLEE_SPEED * DT;
        moving = this.tryMove(i, p, ux * d, uz * d) || this.tryMove(i, p, -uz * d, ux * d) || this.tryMove(i, p, uz * d, -ux * d);
        this.turnTo(p, ux, uz);
        this.goalX[i] = p.x;
        this.goalZ[i] = p.z;
        this.pause[i] = 0.5;
        pace = 17;
      } else if (this.pause[i] > 0) {
        this.pause[i] -= DT;
        if (this.pause[i] <= 0) {
          const a = this.rng() * Math.PI * 2;
          const reach = this.range[i] * (0.4 + this.rng() * 0.6);
          this.goalX[i] = this.homeX[i] + Math.cos(a) * reach;
          this.goalZ[i] = this.homeZ[i] + Math.sin(a) * reach;
        }
      } else {
        const dx = this.goalX[i] - p.x;
        const dz = this.goalZ[i] - p.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.08) {
          moving = this.tryMove(i, p, (dx / d) * WALK_SPEED * DT, (dz / d) * WALK_SPEED * DT);
          this.turnTo(p, dx, dz);
        }
        if (!moving) this.pause[i] = 0.5 + this.rng() * 1.8;
      }

      // A hop always lands before the figure stands still.
      const phase = this.hop[i];
      if (moving || phase > 0) {
        this.hop[i] = phase + DT * pace;
        if (this.hop[i] >= Math.PI) this.hop[i] = 0;
      }
      p.y = Math.sin(this.hop[i]) * HOP_HEIGHT * (pace > 10 ? 1.8 : 1);
    }
  }

  /** Returns a swallowed walker to a clear off-camera spot inside its home block. */
  respawnWalker(
    propId: number,
    rings: readonly AlienRingEntity[],
    isVisible: (x: number, z: number, pad?: number) => boolean,
  ): boolean {
    const i = this.ids.indexOf(propId);
    if (i < 0) return false;
    const p = this.props[propId];
    if (p.state !== 'swallowed') return false;
    const o = i * 4;
    const minX = this.bounds[o];
    const maxX = this.bounds[o + 1];
    const minZ = this.bounds[o + 2];
    const maxZ = this.bounds[o + 3];

    for (let attempt = 0; attempt < 9; attempt++) {
      let x = this.homeX[i];
      let z = this.homeZ[i];
      if (attempt > 0) {
        const a = this.rng() * Math.PI * 2;
        const r = this.range[i] * (0.4 + this.rng());
        x = Math.max(minX, Math.min(maxX, this.homeX[i] + Math.cos(a) * r));
        z = Math.max(minZ, Math.min(maxZ, this.homeZ[i] + Math.sin(a) * r));
      }
      if (isVisible(x, z, 2)) continue;
      if (!this.isClear(x, z, 0.45)) continue;
      let holeNear = false;
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        if (!isHoleInPlay(ring)) continue;
        if (Math.hypot(ring.x - x, ring.z - z) < ring.radius + 3.5) {
          holeNear = true;
          break;
        }
      }
      if (holeNear) continue;

      p.x = p.prevX = x;
      p.z = p.prevZ = z;
      p.y = 0;
      p.yaw = p.prevYaw = this.rng() * Math.PI * 2;
      p.vx = p.vz = p.tiltX = p.tiltZ = p.tiltVx = p.tiltVz = 0;
      p.swallowProgress = 0;
      p.swallowedBy = -1;
      p.wiggleHint = 0;
      p.boingTimer = 0;
      p.state = 'sleeping';
      this.goalX[i] = x;
      this.goalZ[i] = z;
      this.pause[i] = 0.5 + this.rng() * 1.2;
      this.hop[i] = 0;
      return true;
    }
    return false;
  }
}
