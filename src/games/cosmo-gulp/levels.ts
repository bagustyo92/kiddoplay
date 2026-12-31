/**
 * Deterministic seeded map generator for Cosmo Gulp:
 * - 20 Campaign Parts across 5 distinct chapters with 3 concentric unfolding zones
 * - Curated 28-prop interactive Tutorial arena
 * - Open-zone Free Sweep sandbox & Rival Scramble arena (5 smart AI rivals)
 * Pure TypeScript — zero DOM, zero Three.js dependencies.
 */

import {
  COSMO_GULP_CHAPTER_BY_ID,
  COSMO_GULP_PILOTS,
  COSMO_GULP_RINGS,
  COSMO_GULP_TRAILS,
  PROP_ARCHETYPE_SPECS,
  RIVAL_NAMES,
  TIER_RADIUS_THRESHOLDS,
  getCosmeticById,
  getPartByLevelId,
  getPartsForChapter,
} from './catalog';
import type {
  AlienRingEntity,
  ChapterDef,
  CosmoGulpChapterId,
  CosmoGulpMatchConfig,
  GateBarrier,
  PropArchetypeId,
  PropBehavior,
  PropInstance,
} from './types';

export interface LevelLayoutResult {
  worldRadius: number;
  props: PropInstance[];
  gates: GateBarrier[];
  rings: AlienRingEntity[];
  goalPropCount: number;
  star2Score: number;
  star3Score: number;
  timeLimitSec: number;
}

/** Deterministic Mulberry32 PRNG returning values in [0, 1). */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function parseHexColor(hex: string): number {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const parsed = Number.parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0x0d6a73;
}

interface ChapterPropPool {
  zone1Micro: readonly PropArchetypeId[];
  zone1EdgeT2: readonly PropArchetypeId[];
  zone2T2: readonly PropArchetypeId[];
  zone2T3: readonly PropArchetypeId[];
  zone3T3: readonly PropArchetypeId[];
  zone3T4: readonly PropArchetypeId[];
  rollingToy: PropArchetypeId;
  dominoToy: PropArchetypeId;
}

const CHAPTER_POOLS: Record<CosmoGulpChapterId, ChapterPropPool> = {
  'sunny-toytown': {
    zone1Micro: ['cone', 'flower', 'gift-box', 'bollard', 'snack', 'toy-ball'],
    zone1EdgeT2: ['fence', 'bench', 'lamp', 'barrel'],
    zone2T2: ['fence', 'bench', 'lamp', 'barrel', 'gumball'],
    zone2T3: ['car', 'tree', 'stall', 'cottage'],
    zone3T3: ['car', 'tree', 'cottage', 'stall'],
    zone3T4: ['apartment', 'tower', 'pier-arcade'],
    rollingToy: 'toy-ball',
    dominoToy: 'gift-box',
  },
  'golden-farmstead': {
    zone1Micro: ['flower', 'snack', 'gift-box', 'bollard', 'cone', 'toy-ball'],
    zone1EdgeT2: ['hay-bale', 'fence', 'barrel', 'bench'],
    zone2T2: ['hay-bale', 'fence', 'barrel', 'bench', 'lamp'],
    zone2T3: ['tractor', 'tree', 'stall', 'cottage'],
    zone3T3: ['tractor', 'tree', 'cottage', 'stall'],
    zone3T4: ['barn-wing', 'apartment', 'tower'],
    rollingToy: 'hay-bale',
    dominoToy: 'fence',
  },
  'coral-boardwalk': {
    zone1Micro: ['snack', 'flower', 'toy-ball', 'bollard', 'gift-box', 'cone'],
    zone1EdgeT2: ['umbrella', 'bench', 'barrel', 'lamp'],
    zone2T2: ['umbrella', 'bench', 'lamp', 'gumball', 'barrel'],
    zone2T3: ['car', 'tree', 'stall', 'cottage'],
    zone3T3: ['car', 'tree', 'stall', 'cottage'],
    zone3T4: ['pier-arcade', 'tower', 'apartment'],
    rollingToy: 'toy-ball',
    dominoToy: 'bollard',
  },
  'candy-carnival': {
    zone1Micro: ['snack', 'gift-box', 'toy-ball', 'cone', 'flower', 'bollard'],
    zone1EdgeT2: ['gumball', 'umbrella', 'lamp', 'barrel'],
    zone2T2: ['gumball', 'umbrella', 'lamp', 'fence', 'bench'],
    zone2T3: ['stall', 'cottage', 'car', 'tree'],
    zone3T3: ['stall', 'cottage', 'car', 'tree'],
    zone3T4: ['pier-arcade', 'apartment', 'tower'],
    rollingToy: 'toy-ball',
    dominoToy: 'gift-box',
  },
  'starlight-metro': {
    zone1Micro: ['crystal', 'bollard', 'cone', 'toy-ball', 'gift-box', 'snack'],
    zone1EdgeT2: ['lamp', 'bench', 'fence', 'barrel'],
    zone2T2: ['lamp', 'bench', 'fence', 'barrel', 'gumball'],
    zone2T3: ['car', 'stall', 'cottage', 'tree'],
    zone3T3: ['car', 'cottage', 'stall', 'tree'],
    zone3T4: ['tower', 'monorail', 'apartment'],
    rollingToy: 'toy-ball',
    dominoToy: 'bollard',
  },
};

function makeProp(
  id: number,
  archetype: PropArchetypeId,
  behavior: PropBehavior,
  zone: 1 | 2 | 3,
  x: number,
  z: number,
  rng: () => number,
  chapter: ChapterDef,
  overrides?: Partial<PropInstance>
): PropInstance {
  const spec = PROP_ARCHETYPE_SPECS[archetype];
  const isBuilding =
    spec.tier >= 4 || archetype === 'cottage' || archetype === 'stall' || archetype === 'monorail';
  const palette = isBuilding ? chapter.buildingPalette : chapter.propPalette;
  const colorHex = pick(rng, palette);
  const accentHex = pick(rng, chapter.propPalette);
  const scale = 0.9 + rng() * 0.24; // 0.9..1.14
  const scaleY = 0.92 + rng() * 0.24; // 0.92..1.16

  return {
    id,
    archetype,
    behavior,
    zone,
    tier: spec.tier,
    footprint: spec.footprint,
    massValue: spec.massValue,
    scoreValue: spec.scoreValue,
    x,
    y: 0,
    z,
    vx: 0,
    vz: 0,
    yaw: rng() * Math.PI * 2,
    tiltX: 0,
    tiltZ: 0,
    tiltVx: 0,
    tiltVz: 0,
    scale,
    scaleY,
    colorHex,
    accentHex,
    styleVariant: Math.floor(rng() * 4),
    state: 'sleeping',
    swallowProgress: 0,
    swallowedBy: -1,
    wiggleHint: 0,
    boingTimer: 0,
    activeSlot: -1,
    ...overrides,
  };
}

function createPlayerRing(config: CosmoGulpMatchConfig): AlienRingEntity {
  const ringDef = getCosmeticById(COSMO_GULP_RINGS, config.ringId);
  return {
    id: 0,
    isPlayer: true,
    name: 'You',
    pilotId: config.pilotId,
    ringId: config.ringId,
    trailId: config.trailId,
    colorHex: parseHexColor(ringDef.primaryHex),
    accentHex: parseHexColor(ringDef.accentHex),
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    facingYaw: Math.PI, // Facing north (-Z)
    radius: TIER_RADIUS_THRESHOLDS[0],
    targetRadius: TIER_RADIUS_THRESHOLDS[0],
    mass: 0,
    tier: 1,
    score: 0,
    combo: 1,
    comboCount: 0,
    comboTimer: 0,
    bestCombo: 1,
    surgeCharge: 0,
    surgeTimer: 0,
    boostTimer: 0,
    boingFlashTimer: 0,
    dizzyTimer: 0,
    celebrateTimer: 0,
    swallowedCount: 0,
    respawnTimer: 0,
  };
}

function createRivalRings(
  count: number,
  spawnRadius: number,
  rng: () => number
): AlienRingEntity[] {
  const rivals: AlienRingEntity[] = [];
  const startOffset = rng() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const angle = startOffset + (i / count) * Math.PI * 2;
    const pilotDef = COSMO_GULP_PILOTS[(i + 1) % COSMO_GULP_PILOTS.length];
    const ringDef = COSMO_GULP_RINGS[(i + 2) % COSMO_GULP_RINGS.length];
    const trailDef = COSMO_GULP_TRAILS[(i + 1) % COSMO_GULP_TRAILS.length];
    const dist = spawnRadius + (rng() - 0.5) * 4;
    const startR = TIER_RADIUS_THRESHOLDS[0] * (0.94 + rng() * 0.14);
    rivals.push({
      id: i + 1,
      isPlayer: false,
      name: RIVAL_NAMES[i % RIVAL_NAMES.length],
      pilotId: pilotDef.id,
      ringId: ringDef.id,
      trailId: trailDef.id,
      colorHex: parseHexColor(ringDef.primaryHex),
      accentHex: parseHexColor(ringDef.accentHex),
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      vx: 0,
      vz: 0,
      facingYaw: angle + Math.PI,
      radius: startR,
      targetRadius: startR,
      mass: 0,
      tier: 1,
      score: 0,
      combo: 1,
      comboCount: 0,
      comboTimer: 0,
      bestCombo: 1,
      surgeCharge: 0,
      surgeTimer: 0,
      boostTimer: 0,
      boingFlashTimer: 0,
      dizzyTimer: 0,
      celebrateTimer: 0,
      swallowedCount: 0,
      respawnTimer: 0,
    });
  }
  return rivals;
}

function canPlaceProp(
  x: number,
  z: number,
  footprint: number,
  placed: readonly PropInstance[],
  spacingFactor: number,
  landmarkPos: { x: number; z: number } | null
): boolean {
  if (x * x + z * z < 2.6 * 2.6) return false;
  if (landmarkPos) {
    const ldx = x - landmarkPos.x;
    const ldz = z - landmarkPos.z;
    const clearR = 6.8 + footprint * 0.4;
    if (ldx * ldx + ldz * ldz < clearR * clearR) return false;
  }

  for (let i = 0; i < placed.length; i++) {
    const p = placed[i];
    const minDist = (p.footprint + footprint) * spacingFactor;
    const dx = p.x - x;
    const dz = p.z - z;
    if (dx * dx + dz * dz < minDist * minDist) return false;
  }
  return true;
}

function buildTutorialLayout(config: CosmoGulpMatchConfig): LevelLayoutResult {
  const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
  const rng = createSeededRng(config.seed || 1601);
  const props: PropInstance[] = [];
  let nextId = 0;

  // Step 1: 8 tiny starter cones/balls in a neat inviting arc ahead of player (0, 0) toward -Z
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const angle = -Math.PI * 0.5 + (t - 0.5) * 1.15;
    const dist = i % 2 === 0 ? 4.4 : 5.4;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const archetype: PropArchetypeId = i % 3 === 1 ? 'toy-ball' : 'cone';
    const behavior: PropBehavior = archetype === 'toy-ball' ? 'rolling' : 'static';
    props.push(
      makeProp(nextId++, archetype, behavior, 1, x, z, rng, chapter, {
        yaw: angle + Math.PI * 0.5,
        scale: 1.0,
        scaleY: 1.0,
      })
    );
  }

  // Step 2: 2 bright toy cars (footprint: 2.0 so hitting Tier 2 immediately swallows them!)
  props.push(
    makeProp(nextId++, 'car', 'static', 1, -2.8, -9.2, rng, chapter, {
      tier: 2,
      footprint: 2.0,
      massValue: 18,
      scoreValue: 85,
      colorHex: 0xe64a3b,
      accentHex: 0xf2b738,
      yaw: Math.PI * 0.5,
      scale: 0.96,
      scaleY: 0.96,
    })
  );
  props.push(
    makeProp(nextId++, 'car', 'static', 1, 2.8, -9.2, rng, chapter, {
      tier: 2,
      footprint: 2.0,
      massValue: 18,
      scoreValue: 85,
      colorHex: 0x2d8fd5,
      accentHex: 0xf7ecd7,
      yaw: -Math.PI * 0.5,
      scale: 0.96,
      scaleY: 0.96,
    })
  );

  // Step 3: 1 cute mini cottage (footprint: 2.55) directly north
  props.push(
    makeProp(nextId++, 'cottage', 'static', 1, 0, -14.8, rng, chapter, {
      tier: 3,
      footprint: 2.55,
      massValue: 24,
      scoreValue: 180,
      colorHex: 0xf7ecd7,
      accentHex: 0xe36b54,
      yaw: 0,
      scale: 0.95,
      scaleY: 0.98,
    })
  );

  // Cluster of 17 energy crystals flanking the tutorial arena (total = 28 curated props)
  for (let i = 0; i < 17; i++) {
    const angle = (i / 17) * Math.PI * 2 + 0.18;
    const dist = i < 6 ? 12.6 + (i % 2) * 1.4 : 15.8 + (i % 3) * 1.2;
    let x = Math.cos(angle) * dist;
    let z = Math.sin(angle) * dist;
    // Keep clear corridor right in front of the cottage
    if (Math.abs(x) < 2.5 && z < -12 && z > -17.5) {
      x = x < 0 ? -4.2 : 4.2;
      z = -14.5;
    }
    props.push(
      makeProp(nextId++, 'crystal', 'static', 1, x, z, rng, chapter, {
        colorHex: 0x38d9cf,
        accentHex: 0xffd659,
      })
    );
  }

  return {
    worldRadius: 22,
    props,
    gates: [],
    rings: [createPlayerRing(config)],
    goalPropCount: props.length,
    star2Score: 150,
    star3Score: 280,
    timeLimitSec: -1,
  };
}

export function buildLevelLayout(config: CosmoGulpMatchConfig): LevelLayoutResult {
  if (config.mode === 'tutorial') {
    return buildTutorialLayout(config);
  }

  const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
  const pool = CHAPTER_POOLS[config.chapterId];
  const isCampaign = config.mode === 'campaign';
  const isFreeSweep = config.mode === 'free-sweep';
  const isRivalScramble = config.mode === 'rival-scramble';

  const chapterParts = getPartsForChapter(config.chapterId);
  const partDef = isCampaign
    ? getPartByLevelId(config.levelId)
    : chapterParts[Math.min(chapterParts.length - 1, Math.max(0, config.partIndex - 1))];

  const seed = config.seed || partDef.seed;
  const rng = createSeededRng(seed);

  const hasGate2 = isCampaign && partDef.partIndex >= 2;
  const hasLandmark = isCampaign && partDef.hasLandmark;
  const worldRadius = isCampaign && partDef.partIndex === 1 ? 46 : 54;
  const landmarkPos = hasLandmark ? { x: 0, z: -45 } : null;

  const props: PropInstance[] = [];
  let nextId = 0;

  // Helper to place props randomly within an annulus [minR, maxR]
  const scatterRing = (
    count: number,
    minR: number,
    maxR: number,
    zone: 1 | 2 | 3,
    archetypes: readonly PropArchetypeId[],
    spacingFactor: number,
    behaviorFor?: (arch: PropArchetypeId, idx: number) => PropBehavior
  ): void => {
    for (let i = 0; i < count; i++) {
      const arch = pick(rng, archetypes);
      const spec = PROP_ARCHETYPE_SPECS[arch];
      const behavior: PropBehavior = behaviorFor ? behaviorFor(arch, i) : 'static';
      let placed = false;
      for (let attempt = 0; attempt < 28; attempt++) {
        const angle = rng() * Math.PI * 2;
        const r = Math.sqrt(rng() * (maxR * maxR - minR * minR) + minR * minR);
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        if (canPlaceProp(x, z, spec.footprint, props, spacingFactor, landmarkPos)) {
          props.push(makeProp(nextId++, arch, behavior, zone, x, z, rng, chapter));
          placed = true;
          break;
        }
      }
      if (!placed) {
        // Guaranteed fallback with slightly looser placement so maps stay rich
        const angle = rng() * Math.PI * 2;
        const r = minR + rng() * (maxR - minR);
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        if (
          x * x + z * z > 3.0 * 3.0 &&
          (!landmarkPos ||
            (x - landmarkPos.x) ** 2 + (z - landmarkPos.z) ** 2 > 7.5 * 7.5)
        ) {
          props.push(makeProp(nextId++, arch, behavior, zone, x, z, rng, chapter));
        }
      }
    }
  };

  // --- Place Chapter Landmark Dramatically at (0, -45) on Part 4 ---
  if (landmarkPos) {
    props.push(
      makeProp(nextId++, 'landmark-core', 'landmark', 3, landmarkPos.x, landmarkPos.z, rng, chapter, {
        tier: 5,
        footprint: PROP_ARCHETYPE_SPECS['landmark-core'].footprint,
        scale: 1,
        scaleY: 1,
        yaw: 0,
        colorHex: parseHexColor(chapter.accentHex),
        accentHex: 0xffd659,
      })
    );
  }

  // --- Place 3 Hidden Golden Relics in reachable scenic corners ---
  const relicAngleBase = rng() * Math.PI * 2;
  const relicSpecs: ReadonlyArray<{ zone: 1 | 2 | 3; radius: number; angleOffset: number }> = [
    { zone: 1, radius: 13.8 + rng() * 2.2, angleOffset: 0.0 },
    { zone: 2, radius: 28.5 + rng() * 4.5, angleOffset: 2.15 },
    {
      zone: hasGate2 ? 3 : 2,
      radius: hasGate2 ? 43.0 + rng() * 4.0 : 34.0 + rng() * 3.0,
      angleOffset: 4.25,
    },
  ];
  for (const rs of relicSpecs) {
    const a = relicAngleBase + rs.angleOffset;
    let rx = Math.cos(a) * rs.radius;
    let rz = Math.sin(a) * rs.radius;
    if (landmarkPos && (rx - landmarkPos.x) ** 2 + (rz - landmarkPos.z) ** 2 < 8.5 * 8.5) {
      rx = -rx;
    }
    props.push(
      makeProp(nextId++, 'golden-relic', 'relic', rs.zone, rx, rz, rng, chapter, {
        colorHex: 0xffd24c,
        accentHex: 0xffffff,
        scale: 1.05,
        scaleY: 1.05,
        yaw: 0,
      })
    );
  }

  // --- Zone 1: Inner Starter Pocket (radius 2.9..17.2) ---
  // Inviting immediate arc of 6 micro toys right ahead of spawn so first drag gulps fast
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const angle = -Math.PI * 0.5 + (t - 0.5) * 1.1;
    const r = 3.5 + (i % 2) * 1.1;
    const arch = pool.zone1Micro[i % pool.zone1Micro.length];
    const beh: PropBehavior = arch === 'toy-ball' ? 'rolling' : 'static';
    props.push(makeProp(nextId++, arch, beh, 1, Math.cos(angle) * r, Math.sin(angle) * r, rng, chapter));
  }

  // Dense micro Tier 1 toys (ensures easily reaching Tier 2 at mass=28 within 20-35s!)
  scatterRing(50, 4.5, 16.4, 1, pool.zone1Micro, 0.72, (arch) =>
    arch === 'toy-ball' ? 'rolling' : 'static'
  );
  // Handful of Tier 2 props along Zone 1 outer rim
  scatterRing(10, 12.8, 16.8, 1, pool.zone1EdgeT2, 0.85, (arch) =>
    arch === 'hay-bale' ? 'rolling' : 'static'
  );

  // --- Zone 2: Main Plaza (radius 20.0..37.0) ---
  // Signature chapter interactive toy formations!
  const dominoCount = config.chapterId === 'sunny-toytown' ? 2 : 1;
  for (let line = 0; line < dominoCount; line++) {
    const baseAngle = relicAngleBase + 1.0 + line * Math.PI;
    const radius = 25.5 + line * 3.5;
    const chainLen = config.chapterId === 'sunny-toytown' ? 7 : 5;
    for (let k = 0; k < chainLen; k++) {
      const a = baseAngle + k * 0.085;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      if (canPlaceProp(x, z, 0.9, props, 0.55, landmarkPos)) {
        props.push(
          makeProp(nextId++, pool.dominoToy, 'domino', 2, x, z, rng, chapter, {
            yaw: a,
          })
        );
      }
    }
  }

  // Interactive rolling toys in Zone 2 (balls / hay bales / giant carnival donuts)
  const rollingCount =
    config.chapterId === 'golden-farmstead' || config.chapterId === 'coral-boardwalk' ? 12 : 8;
  scatterRing(rollingCount, 21.0, 35.5, 2, [pool.rollingToy], 0.82, () => 'rolling');

  // Piñata crates (extra festive in Carnival & Toytown Part 2 Twist)
  const pinataCount =
    config.chapterId === 'candy-carnival'
      ? 7
      : config.chapterId === 'sunny-toytown' && partDef.partIndex === 2
        ? 6
        : 3;
  scatterRing(pinataCount, 21.5, 35.0, 2, ['pinata'], 0.85, () => 'pinata');

  // Speed pads (always in Starlight Metro, light sprinkle in others)
  const speedPadCount = config.chapterId === 'starlight-metro' ? 5 : 2;
  for (let i = 0; i < speedPadCount; i++) {
    const a = relicAngleBase + 0.5 + (i / speedPadCount) * Math.PI * 2;
    const r = 24.5 + (i % 2) * 8.0;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (canPlaceProp(x, z, 1.5, props, 0.6, landmarkPos)) {
      props.push(
        makeProp(nextId++, 'speed-pad', 'speed-pad', 2, x, z, rng, chapter, {
          yaw: a + Math.PI * 0.5,
          scale: 1.0,
          scaleY: 1.0,
          colorHex: 0x38d9cf,
          accentHex: 0xffd659,
        })
      );
    }
  }

  // Zone 2 extra energy crystals for Starlight Metro
  if (config.chapterId === 'starlight-metro') {
    scatterRing(14, 21.0, 36.0, 2, ['crystal'], 0.65);
  }

  // Core Zone 2 micro filler for juicy sweeping chains
  scatterRing(34, 20.4, 36.4, 2, pool.zone1Micro, 0.68, (arch) =>
    arch === 'toy-ball' ? 'rolling' : 'static'
  );
  // Zone 2 Tier 2 street furniture
  const z2T2Count = partDef.partIndex === 1 ? 42 : 46;
  scatterRing(z2T2Count, 20.6, 36.5, 2, pool.zone2T2, 0.82, (arch) =>
    arch === 'hay-bale' ? 'rolling' : 'static'
  );
  // Zone 2 Tier 3 vehicles, trees, stalls, cottages
  const z2T3Count = partDef.partIndex === 1 ? 36 : 44;
  scatterRing(z2T3Count, 22.0, 36.6, 2, pool.zone2T3, 0.78);

  // --- Zone 3: Grand Skyline & Landmark Core (radius 40.0..worldRadius-2.5) ---
  const z3Min = hasGate2 ? 40.2 : 38.2;
  const z3Max = worldRadius - 2.6;
  const isPart1 = isCampaign && partDef.partIndex === 1;
  const z3T4Count = isPart1 ? 10 : hasLandmark ? 26 : 22;
  const z3T3Count = isPart1 ? 18 : 28;
  const z3SmallCount = isPart1 ? 16 : 24;

  scatterRing(z3T4Count, Math.min(z3Max - 2.0, z3Min + 1.5), z3Max, 3, pool.zone3T4, 0.66);
  scatterRing(z3T3Count, z3Min, z3Max, 3, pool.zone3T3, 0.72);
  scatterRing(z3SmallCount, z3Min, z3Max, 3, pool.zone2T2, 0.68, (arch) =>
    arch === 'hay-bale' ? 'rolling' : 'static'
  );

  if (config.chapterId === 'candy-carnival' && !isPart1) {
    scatterRing(4, z3Min + 0.5, z3Max - 1.5, 3, ['pinata'], 0.8, () => 'pinata');
  }
  if (config.chapterId === 'starlight-metro' && !isPart1) {
    scatterRing(8, z3Min + 0.5, z3Max - 1.5, 3, ['crystal'], 0.65);
  }

  // --- Unfolding Zone Gates ---
  const gates: GateBarrier[] = [];
  if (isCampaign) {
    gates.push({
      id: 'gate-zone-2',
      zoneToUnlock: 2,
      requiredTier: 2,
      ringBoundaryRadius: 18.5,
      opened: false,
      openAnim: 0,
    });
    if (hasGate2) {
      gates.push({
        id: 'gate-zone-3',
        zoneToUnlock: 3,
        requiredTier: 4,
        ringBoundaryRadius: 38.5,
        opened: false,
        openAnim: 0,
      });
    }
  }

  // --- Rings (Player + AI Alien Rivals) ---
  const rings: AlienRingEntity[] = [createPlayerRing(config)];
  if (isRivalScramble) {
    rings.push(...createRivalRings(5, 25, rng));
  } else if (isCampaign && partDef.rivalCount > 0) {
    rings.push(...createRivalRings(partDef.rivalCount, 26, rng));
  }

  // --- Goal & Timing Rules ---
  const totalSwallowable = props.filter((p) => p.behavior !== 'speed-pad').length;
  const goalPropCount = Math.max(20, Math.floor(totalSwallowable * 0.62));

  let timeLimitSec = -1;
  if (isFreeSweep) {
    timeLimitSec = -1;
  } else if (isRivalScramble) {
    timeLimitSec = 180;
  } else if (config.difficulty === 'cozy' || config.kidsAssist) {
    timeLimitSec = -1;
  } else if (config.difficulty === 'turbo') {
    timeLimitSec = Math.round(partDef.targetTimeSec * 0.82);
  } else {
    timeLimitSec = partDef.targetTimeSec;
  }

  const star2Score = isRivalScramble ? Math.round(partDef.star2Score * 0.85) : partDef.star2Score;
  const star3Score = isRivalScramble ? Math.round(partDef.star3Score * 0.9) : partDef.star3Score;

  return {
    worldRadius,
    props,
    gates,
    rings,
    goalPropCount,
    star2Score,
    star3Score,
    timeLimitSec,
  };
}
