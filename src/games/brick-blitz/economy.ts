import {
  isDebuffOrb,
  type EconomyProfile,
  type LevelBlueprint,
  type OrbKind,
} from './types';

export interface EconomyBag {
  shouldDropOrb(
    bricksBrokenSinceDrop: number,
    activeBalls: number,
    activeOrbs: number,
    hearts: number,
    maxHearts: number,
    isCampaign: boolean
  ): OrbKind | null;
  reset(): void;
}

export interface OverchargeTierState {
  tier: 0 | 1 | 2 | 3;
  progress: number;
  scoreMultiplier: number;
  damageMultiplier: number;
}

const SEGMENT_SIGNATURE_ORBS: readonly OrbKind[] = [
  'mul3', // Seg 1: Classic Vaults
  'mul3', // Seg 2: Neon Splitters
  'fire', // Seg 3: Blast Factory
  'wide', // Seg 4: Pinball Arcade
  'laser', // Seg 5: Cyber Fortress
  'mul3', // Seg 6: Portal Lab
  'mul5', // Seg 7: Gravity Foundry
  'mul5', // Seg 8: Chaos Citadel
];

const OVERCHARGE_T1 = 50;
const OVERCHARGE_T2 = 180;
const OVERCHARGE_T3 = 420;

function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

function classifyDensity(level: LevelBlueprint): 'boss' | 'dense' | 'puzzle' | 'mid' {
  if (level.isBoss || level.densityClass === 'boss_arena') return 'boss';
  if (level.densityClass === 'dense_vault' || level.destructibleCount >= 400) return 'dense';
  if (level.densityClass === 'puzzle_armor' || level.destructibleCount < 180) return 'puzzle';
  return 'mid';
}

export function computeEconomyProfile(
  level: LevelBlueprint,
  kidsAssist: boolean
): EconomyProfile {
  const B = Math.max(1, level.destructibleCount);
  const E = Math.max(B, level.totalEffectiveHp);
  const avgHp = E / B;
  const klass = classifyDensity(level);

  const rawDrops =
    klass === 'boss'
      ? Math.round(B * 0.065 + E * 0.015)
      : Math.round(B * 0.048 + E * 0.012);
  const targetDrops = clamp(rawDrops, 10, 42);
  const bricksPerDrop = Math.max(4, Math.floor(B / targetDrops));

  let earlyGuaranteeBreak: number;
  if (klass === 'dense' || klass === 'boss') {
    earlyGuaranteeBreak = 6;
  } else if (klass === 'puzzle') {
    earlyGuaranteeBreak = kidsAssist ? 7 : 8;
  } else {
    earlyGuaranteeBreak = kidsAssist ? 6 : 7;
  }

  const maxSimultaneousOrbs = klass === 'dense' ? 8 : klass === 'puzzle' ? 5 : 6;

  let swarmWeight: number;
  let pierceWeight: number;
  let debuffWeight: number;

  if (klass === 'dense') {
    swarmWeight = B >= 550 ? 1.8 : 1.65;
    pierceWeight = 0.75;
    debuffWeight = kidsAssist ? 0 : 0.9;
  } else if (klass === 'puzzle') {
    swarmWeight = 0.7;
    pierceWeight = 1.75;
    debuffWeight = kidsAssist ? 0 : 0.85;
  } else if (klass === 'boss') {
    swarmWeight = 1.2;
    pierceWeight = 1.35;
    debuffWeight = kidsAssist ? 0 : 0.75;
  } else {
    swarmWeight = 1.15;
    pierceWeight = 1.15;
    debuffWeight = kidsAssist ? 0 : 1.0;
  }

  if (avgHp >= 1.6) {
    pierceWeight = Math.round(pierceWeight * 1.15 * 100) / 100;
  }

  return {
    targetDrops,
    bricksPerDrop,
    earlyGuaranteeBreak,
    maxSimultaneousOrbs,
    swarmWeight,
    pierceWeight,
    debuffWeight,
  };
}

function shuffleInPlace(arr: OrbKind[], rng: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function buildPhaseDeck(
  phase: 'early' | 'ramp' | 'swarm',
  klass: 'boss' | 'dense' | 'puzzle' | 'mid',
  segmentIndex: number,
  kidsAssist: boolean
): OrbKind[] {
  const sigOrb = SEGMENT_SIGNATURE_ORBS[clamp(segmentIndex, 0, SEGMENT_SIGNATURE_ORBS.length - 1)];
  const hasLaserSegment = segmentIndex >= 4;
  const hasMegaSegment = segmentIndex >= 6;
  const deck: OrbKind[] = [];

  if (phase === 'early') {
    if (klass === 'dense') {
      deck.push('plus3', 'plus3', 'plus3', 'mul3', 'mul3', 'wide', sigOrb, 'fire');
    } else if (klass === 'puzzle') {
      deck.push('plus3', 'wide', 'fire', 'laser', 'mega', 'fire', 'mul3', 'wide');
    } else if (klass === 'boss') {
      deck.push('plus3', 'plus3', 'wide', 'mul3', 'fire', 'laser', sigOrb);
    } else {
      deck.push('plus3', 'plus3', 'mul3', 'wide', 'fire', sigOrb, hasLaserSegment ? 'laser' : 'wide');
    }
    return deck;
  }

  if (phase === 'ramp') {
    if (klass === 'dense') {
      deck.push(
        'mul3',
        'mul3',
        'mul3',
        'mul3',
        'plus3',
        'plus3',
        'plus3',
        sigOrb,
        hasMegaSegment ? 'mul5' : 'mul3',
        'fire',
        'wide',
        hasLaserSegment ? 'laser' : 'fire',
        hasMegaSegment ? 'mega' : 'wide'
      );
      if (!kidsAssist) {
        deck.push('shrink', 'fast', 'halve');
      }
    } else if (klass === 'puzzle') {
      deck.push(
        'fire',
        'fire',
        'laser',
        'laser',
        'mega',
        'mega',
        'wide',
        'wide',
        'plus3',
        'plus3',
        'mul3'
      );
      if (!kidsAssist) {
        deck.push('shrink', 'fast', 'halve');
      }
    } else if (klass === 'boss') {
      deck.push(
        'plus3',
        'plus3',
        'mul3',
        'mul3',
        sigOrb,
        'fire',
        'fire',
        'laser',
        'laser',
        'wide',
        'mega'
      );
      if (!kidsAssist) {
        deck.push('shrink', 'fast', 'halve');
      }
    } else {
      deck.push(
        'mul3',
        'mul3',
        'mul3',
        'plus3',
        'plus3',
        sigOrb,
        'fire',
        'fire',
        'wide',
        hasLaserSegment ? 'laser' : 'wide',
        hasMegaSegment ? 'mega' : 'laser'
      );
      if (!kidsAssist) {
        deck.push('shrink', 'fast', 'halve');
      }
    }
    return deck;
  }

  // Swarm phase (activeBalls >= 120): emphasize Overcharge triggers, pierce, and tense debuffs
  if (klass === 'puzzle') {
    deck.push('fire', 'fire', 'laser', 'laser', 'mega', 'wide', 'mul3', 'mul3');
    if (!kidsAssist) {
      deck.push('shrink', 'halve', 'fast');
    }
  } else {
    deck.push(
      'mul3',
      'mul3',
      'mul3',
      hasMegaSegment ? 'mul5' : 'mul3',
      sigOrb,
      'fire',
      'fire',
      'wide',
      hasMegaSegment ? 'mega' : 'laser',
      'plus3'
    );
    if (!kidsAssist) {
      deck.push('shrink', 'shrink', 'halve', 'halve', 'fast');
    }
  }
  return deck;
}

export function createEconomyBag(
  level: LevelBlueprint,
  kidsAssist: boolean,
  rng: () => number
): EconomyBag {
  const profile = computeEconomyProfile(level, kidsAssist);
  const klass = classifyDensity(level);
  const segmentIndex = level.segmentIndex;

  let earlyPlus3Delivered = false;
  let totalDropsDelivered = 0;
  let heartDropsDelivered = 0;

  let earlyDeck: OrbKind[] = [];
  let rampDeck: OrbKind[] = [];
  let swarmDeck: OrbKind[] = [];

  const drawFromPhase = (phase: 'early' | 'ramp' | 'swarm'): OrbKind => {
    let deck: OrbKind[];
    if (phase === 'early') {
      if (earlyDeck.length === 0) {
        earlyDeck = buildPhaseDeck('early', klass, segmentIndex, kidsAssist);
        shuffleInPlace(earlyDeck, rng);
      }
      deck = earlyDeck;
    } else if (phase === 'ramp') {
      if (rampDeck.length === 0) {
        rampDeck = buildPhaseDeck('ramp', klass, segmentIndex, kidsAssist);
        shuffleInPlace(rampDeck, rng);
      }
      deck = rampDeck;
    } else {
      if (swarmDeck.length === 0) {
        swarmDeck = buildPhaseDeck('swarm', klass, segmentIndex, kidsAssist);
        shuffleInPlace(swarmDeck, rng);
      }
      deck = swarmDeck;
    }
    const picked = deck.pop() ?? 'plus3';
    if (kidsAssist && isDebuffOrb(picked)) {
      return 'plus3';
    }
    return picked;
  };

  return {
    shouldDropOrb(
      bricksBrokenSinceDrop: number,
      activeBalls: number,
      activeOrbs: number,
      hearts: number,
      maxHearts: number,
      isCampaign: boolean
    ): OrbKind | null {
      if (activeOrbs >= profile.maxSimultaneousOrbs) {
        return null;
      }

      // Guaranteed early +3 orb within the first 6-10 broken bricks while ball count is low
      if (!earlyPlus3Delivered && activeBalls <= 3) {
        if (bricksBrokenSinceDrop >= profile.earlyGuaranteeBreak) {
          earlyPlus3Delivered = true;
          totalDropsDelivered += 1;
          return 'plus3';
        }
        if (totalDropsDelivered === 0) {
          return null;
        }
      }

      let spacing: number;
      if (activeBalls <= 3) {
        spacing = Math.max(4, Math.round(profile.bricksPerDrop * 0.72));
      } else if (activeBalls < 80) {
        spacing = profile.bricksPerDrop;
      } else if (activeBalls < 120) {
        spacing = Math.round(profile.bricksPerDrop * 1.15);
      } else {
        spacing = Math.round(profile.bricksPerDrop * 1.35);
      }

      if (bricksBrokenSinceDrop < spacing) {
        return null;
      }

      // Rare campaign heart drop when below max hearts (never in Ironman 1-heart mode)
      if (
        isCampaign &&
        maxHearts > 1 &&
        hearts < maxHearts &&
        heartDropsDelivered < 1 &&
        totalDropsDelivered >= 3
      ) {
        const heartChance = hearts <= 1 ? 0.24 : 0.14;
        if (rng() < heartChance) {
          heartDropsDelivered += 1;
          totalDropsDelivered += 1;
          return 'heart';
        }
      }

      const phase: 'early' | 'ramp' | 'swarm' =
        activeBalls <= 3 ? 'early' : activeBalls < 120 ? 'ramp' : 'swarm';
      const orb = drawFromPhase(phase);
      if (orb === 'plus3') {
        earlyPlus3Delivered = true;
      }
      totalDropsDelivered += 1;
      return orb;
    },

    reset(): void {
      earlyPlus3Delivered = false;
      totalDropsDelivered = 0;
      heartDropsDelivered = 0;
      earlyDeck = [];
      rampDeck = [];
      swarmDeck = [];
    },
  };
}

export function computeOverchargeTier(overflowEnergy: number): OverchargeTierState {
  const energy = overflowEnergy > 0 ? overflowEnergy : 0;

  if (energy >= OVERCHARGE_T3) {
    return {
      tier: 3,
      progress: 1,
      scoreMultiplier: 8,
      damageMultiplier: 5,
    };
  }
  if (energy >= OVERCHARGE_T2) {
    return {
      tier: 2,
      progress: clamp((energy - OVERCHARGE_T2) / (OVERCHARGE_T3 - OVERCHARGE_T2), 0, 1),
      scoreMultiplier: 4,
      damageMultiplier: 3,
    };
  }
  if (energy >= OVERCHARGE_T1) {
    return {
      tier: 1,
      progress: clamp((energy - OVERCHARGE_T1) / (OVERCHARGE_T2 - OVERCHARGE_T1), 0, 1),
      scoreMultiplier: 2,
      damageMultiplier: 2,
    };
  }
  return {
    tier: 0,
    progress: clamp(energy / OVERCHARGE_T1, 0, 1),
    scoreMultiplier: 1,
    damageMultiplier: 1,
  };
}
