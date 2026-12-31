import { COSMO_GULP_PARTS } from './catalog';
import type { CosmoGulpEngine } from './engine';
import { StreetGuide } from './rivals';
import { isHoleInPlay } from './traffic';
import { FIXED_STEP_SEC, type CosmoGulpInput, type CosmoGulpMatchConfig, type PartDef } from './types';

export const IDLE: CosmoGulpInput = { moveX: 0, moveZ: 0, triggerSurge: false };

export function makeConfig(overrides: Partial<CosmoGulpMatchConfig> = {}): CosmoGulpMatchConfig {
  return {
    mode: 'campaign',
    chapterId: 'sunny-toytown',
    partIndex: 1,
    levelId: 1,
    difficulty: 'cozy',
    seed: COSMO_GULP_PARTS[0].seed,
    pilotId: 'zib',
    ringId: 'brass-obs',
    trailId: 'teal-ripple',
    kidsAssist: false,
    ...overrides,
  };
}

export const configForPart = (part: PartDef, overrides: Partial<CosmoGulpMatchConfig> = {}): CosmoGulpMatchConfig =>
  makeConfig({ chapterId: part.chapterId, partIndex: part.partIndex, levelId: part.levelId, seed: part.seed, ...overrides });

/**
 * A plain player with a child's limits: it goes for the best bite on its screen, follows the streets
 * when a building is in the way, reacts slowly and does not hold the stick at full tilt.
 */
export class GreedyBot {
  private readonly input: CosmoGulpInput = { moveX: 0, moveZ: 0, triggerSurge: true };
  private readonly via = { x: 0, z: 0 };
  private readonly guide: StreetGuide;
  private target = -1;
  private thinkIn = 0;
  private routeIn = 0;
  private checkIn = 1;
  private checkX = 0;
  private checkZ = 0;
  private readonly skip = new Map<number, number>();

  constructor(
    private readonly engine: CosmoGulpEngine,
    private readonly effort = 0.8,
  ) {
    this.guide = new StreetGuide(engine.state.plan.half, (x, z, ring) => engine.blocksHole(x, z, ring));
  }

  next(): CosmoGulpInput {
    const { props, rings, goal, elapsed } = this.engine.state;
    const me = rings[0];
    this.thinkIn -= FIXED_STEP_SEC;
    const gone = this.target >= 0 && (props[this.target].state === 'swallowed' || props[this.target].state === 'swallowing');
    this.checkIn -= FIXED_STEP_SEC;
    if (this.checkIn <= 0) {
      if (Math.hypot(me.x - this.checkX, me.z - this.checkZ) < 2 && this.target >= 0) {
        this.skip.set(this.target, elapsed + 8);
        this.thinkIn = 0;
        this.routeIn = 0;
      }
      this.checkIn = 1.2;
      this.checkX = me.x;
      this.checkZ = me.z;
    }
    if (this.thinkIn <= 0 || gone) {
      this.thinkIn = 0.6;
      const before = this.target;
      const sight = 12 + me.radius * 4;
      let best = -1;
      let bestScore = 0;
      for (const p of props) {
        if (p.level > me.level || p.state === 'swallowed' || p.state === 'swallowing') continue;
        if ((this.skip.get(p.id) ?? 0) > elapsed) continue;
        const d = Math.hypot(p.x - me.x, p.z - me.z);
        let worth = Math.sqrt(p.xpValue + 0.5);
        if (goal.kind === 'collect' && p.archetype === goal.archetype) worth *= 4;
        if (p.behavior === 'landmark') worth *= 50;
        // Off screen it only has a rough idea of where things are.
        const score = ((worth * (p.id === before ? 1.4 : 1)) / (d + 3)) * (d < sight || p.behavior === 'landmark' ? 1 : 0.35);
        if (score > bestScore) {
          bestScore = score;
          best = p.id;
        }
      }
      this.target = best;
      if (best !== before) this.routeIn = 0;
    }
    if (this.target < 0) {
      this.input.moveX = -Math.sign(me.x);
      this.input.moveZ = -Math.sign(me.z);
      return this.input;
    }

    const t = props[this.target];
    this.routeIn -= FIXED_STEP_SEC;
    if (this.routeIn <= 0 || Math.hypot(this.via.x - me.x, this.via.z - me.z) < 1) {
      this.routeIn = 0.9;
      if (!this.guide.route(me, t.x, t.z, this.via)) {
        this.skip.set(this.target, elapsed + 8);
        this.thinkIn = 0;
      }
    }
    let x = this.via.x - me.x;
    let z = this.via.z - me.z;
    const len = Math.hypot(x, z) || 1;
    x /= len;
    z /= len;
    for (const r of rings) {
      if (r.isPlayer || !isHoleInPlay(r) || r.level <= me.level) continue;
      const dx = me.x - r.x;
      const dz = me.z - r.z;
      const d = Math.hypot(dx, dz) || 1;
      const reach = r.radius + me.radius + 3;
      if (d < reach) {
        x += (dx / d) * 2 * (1 - d / reach);
        z += (dz / d) * 2 * (1 - d / reach);
      }
    }
    const m = Math.max(1, Math.hypot(x, z));
    this.input.moveX = (x / m) * this.effort;
    this.input.moveZ = (z / m) * this.effort;
    return this.input;
  }
}
