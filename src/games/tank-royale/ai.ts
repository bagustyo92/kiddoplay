import { getWeaponDef } from './catalog';
import type { DestructibleTerrain } from './terrain';
import type { TankBattleState, TankEntity, WeaponId } from './types';

export const MAX_LAUNCH_SPEED = 1120;
export const MIN_POWER = 0.14;
export const WIND_ACCEL_SCALE = 7.5;

export interface AiShotPlan {
  targetId: string;
  moveDir: -1 | 0 | 1;
  moveTime: number;
  aimAngleRad: number;
  aimPower: number;
  weaponId: WeaponId;
}

/**
 * Smart-Fair FFA target selector:
 * - In 'duel' alliance mode, AI always targets player1.
 * - In 'ffa' mode, AI evaluates ALL other living tanks fairly using distance,
 *   low-HP opportunity, retaliation against whoever hit it last, and lowers
 *   priority against tanks that chose Skip Turn (guarding/hiding).
 */
export function selectAiTarget(
  state: TankBattleState,
  shooter: TankEntity,
  rng: () => number
): TankEntity | null {
  const candidates = state.tanks.filter((t) => t.alive && t.id !== shooter.id);
  if (candidates.length === 0) return null;

  if (state.alliance === 'duel') {
    const player = candidates.find((t) => t.controller === 'player1');
    return player ?? candidates[0];
  }

  let best = candidates[0];
  let bestScore = -Infinity;

  for (const cand of candidates) {
    const dist = Math.abs(cand.x - shooter.x);
    const normDist = dist / Math.max(600, state.worldWidth);
    const proximityScore = (1 - Math.min(1, normDist)) * 45;
    const lowHpScore = (1 - cand.hp / Math.max(1, cand.maxHp)) * 28;
    const retaliationScore = shooter.lastAttackerId === cand.id ? 26 : 0;
    const skipPenalty = cand.skippedLastTurn ? -28 : 0;
    const randomSpice = rng() * 18;

    const total = proximityScore + lowHpScore + retaliationScore + skipPenalty + randomSpice;
    if (total > bestScore) {
      bestScore = total;
      best = cand;
    }
  }

  return best;
}

/** Choose a fun, sensible weapon from the AI tank's available arsenal */
export function chooseAiWeapon(
  shooter: TankEntity,
  target: TankEntity,
  state: TankBattleState,
  rng: () => number
): WeaponId {
  const readySpecials = shooter.weapons.filter((w) => {
    const def = getWeaponDef(w);
    return def.isSpecial && (shooter.cooldowns[w] ?? 0) <= 0;
  });

  // Strong wind encourages wind-immune weapons if owned & ready
  if (Math.abs(state.wind) >= 14) {
    const windProof = readySpecials.find((w) => getWeaponDef(w).windImmune);
    if (windProof && rng() < 0.72) return windProof;
  }

  // Use a ready special ~48% of the time so battles look lively & varied
  if (readySpecials.length > 0 && rng() < 0.48) {
    return readySpecials[Math.floor(rng() * readySpecials.length) % readySpecials.length];
  }

  const dist = Math.abs(target.x - shooter.x);
  if (dist < 420 && rng() < 0.35) return 'triple';
  if (rng() < 0.25) return 'bouncer';
  return 'shell';
}

/** Checks if a parabolic trajectory clears intervening hills between shooter and target */
function trajectoryClearsTerrain(
  sx: number,
  sy: number,
  vx: number,
  vy: number,
  windAccel: number,
  gravity: number,
  flightTime: number,
  terrain: DestructibleTerrain
): boolean {
  const samples = 14;
  for (let i = 1; i < samples; i++) {
    const t = (flightTime * i) / samples;
    const x = sx + vx * t + 0.5 * windAccel * t * t;
    const y = sy + vy * t + 0.5 * gravity * t * t;
    if (x < 0 || x > terrain.width) return false;
    // Allow close clearance near end of arc
    const pad = i >= samples - 2 ? 18 : 6;
    if (y > terrain.sampleHeight(x) - pad) {
      return false;
    }
  }
  return true;
}

/**
 * Closed-form ballistic solver + chapter-scaled human-like jitter.
 */
export function planAiTurn(
  state: TankBattleState,
  terrain: DestructibleTerrain,
  shooter: TankEntity,
  aiAccuracy: number,
  rng: () => number = Math.random
): AiShotPlan | null {
  const target = selectAiTarget(state, shooter, rng);
  if (!target) return null;

  const weaponId = chooseAiWeapon(shooter, target, state, rng);
  const wDef = getWeaponDef(weaponId);

  // Brief repositioning: chase a close crate or nudge slightly out of deep craters
  let moveDir: -1 | 0 | 1 = 0;
  let moveTime = 0;
  const nearCrate = state.crates.find(
    (c) => c.landed && Math.abs(c.x - shooter.x) < 160 && Math.abs(c.x - shooter.x) > 22
  );
  if (shooter.frozenTurns <= 0 && shooter.fuel > 15) {
    if (nearCrate) {
      moveDir = nearCrate.x > shooter.x ? 1 : -1;
      moveTime = Math.min(0.65, Math.abs(nearCrate.x - shooter.x) / 140);
    } else if (rng() < 0.35) {
      moveDir = rng() < 0.5 ? -1 : 1;
      moveTime = 0.2 + rng() * 0.3;
    }
  }

  const sx = shooter.x;
  const sy = shooter.y - 18;
  const tx = target.x;
  const ty = target.y - 12;
  const dx = tx - sx;
  const dy = ty - sy;
  const dist = Math.hypot(dx, dy);

  const acc = Math.max(0.25, Math.min(0.96, aiAccuracy));
  const inaccuracy = 1 - acc; // ~0.62 in Ch1 -> ~0.08 in Ch5

  let aimAngleRad: number;
  let aimPower: number;

  if (wDef.kind === 'laser') {
    aimAngleRad = Math.atan2(dy, dx);
    aimPower = 0.88;
    // Slight laser aim wobble based on chapter accuracy
    aimAngleRad += (rng() - 0.5) * inaccuracy * 0.16;
  } else if (wDef.kind === 'roller') {
    const dir = dx >= 0 ? 1 : -1;
    aimAngleRad = dir > 0 ? -0.35 : -Math.PI + 0.35;
    aimPower = Math.max(0.32, Math.min(0.82, dist / 950));
    aimPower = Math.max(MIN_POWER, Math.min(1, aimPower + (rng() - 0.5) * inaccuracy * 0.22));
  } else {
    // AI estimates wind better in higher chapters
    const windEstFactor = wDef.windImmune ? 0 : 0.45 + acc * 0.55;
    const estWindAccel = state.wind * WIND_ACCEL_SCALE * windEstFactor;
    const g = state.gravity;

    // Candidate flight times from snappy low-mid arcs to high lobbing arcs
    const baseT = Math.max(0.55, Math.min(2.6, dist / 520));
    const candidatesT = [baseT, baseT * 1.28, baseT * 1.62, baseT * 0.82, baseT * 2.05];

    let chosenVx = (dx >= 0 ? 1 : -1) * 520;
    let chosenVy = -520;
    let foundClear = false;

    for (const t of candidatesT) {
      const vx = (dx - 0.5 * estWindAccel * t * t) / t;
      const vy = (dy - 0.5 * g * t * t) / t;
      const speed = Math.hypot(vx, vy);
      if (speed > MAX_LAUNCH_SPEED * 0.98 || speed < MAX_LAUNCH_SPEED * MIN_POWER) continue;
      if (vy > 120) continue; // Don't shoot sharply into the ground

      if (trajectoryClearsTerrain(sx, sy, vx, vy, estWindAccel, g, t, terrain)) {
        chosenVx = vx;
        chosenVy = vy;
        foundClear = true;
        break;
      }
      if (!foundClear) {
        chosenVx = vx;
        chosenVy = vy;
      }
    }

    const exactSpeed = Math.hypot(chosenVx, chosenVy);
    aimAngleRad = Math.atan2(chosenVy, chosenVx);
    aimPower = Math.max(MIN_POWER, Math.min(1.0, exactSpeed / MAX_LAUNCH_SPEED));

    // Apply friendly, realistic chapter-scaled jitter
    const angleNoise = (rng() - 0.5) * inaccuracy * 0.24;
    const powerNoise = (rng() - 0.5) * inaccuracy * 0.28;
    aimAngleRad += angleNoise;
    aimPower = Math.max(MIN_POWER, Math.min(1.0, aimPower + powerNoise));
  }

  return {
    targetId: target.id,
    moveDir,
    moveTime,
    aimAngleRad,
    aimPower,
    weaponId,
  };
}
