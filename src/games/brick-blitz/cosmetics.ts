import type { BallTrailDef, PaddleSkinDef } from './types';

/**
 * 8 unlockable Paddle Skins matching ALL_PADDLE_SKIN_IDS and storage.ts
 * segment clear milestones. Strictly cosmetic with distinct architectural
 * chassis silhouettes.
 */
export const PADDLE_SKINS: readonly PaddleSkinDef[] = [
  {
    id: 'vault-terracotta',
    name: 'Vault Copper',
    unlockHint: 'Starter',
    unlockSegmentClear: 0,
    bodyFill: '#D95D39',
    edgeStroke: '#FFF1E6',
    coreAccent: '#F5C518',
    chassisStyle: 'chamfer',
  },
  {
    id: 'prism-cyan',
    name: 'Prism Vector',
    unlockHint: 'Seg 1 Clear',
    unlockSegmentClear: 1,
    bodyFill: '#00B4D8',
    edgeStroke: '#E0FBF7',
    coreAccent: '#E07A5F',
    chassisStyle: 'prism',
  },
  {
    id: 'foundry-brass',
    name: 'Foundry Plate',
    unlockHint: 'Seg 2 Clear',
    unlockSegmentClear: 2,
    bodyFill: '#D4A037',
    edgeStroke: '#FFF1C1',
    coreAccent: '#D95D39',
    chassisStyle: 'riveted',
  },
  {
    id: 'arcade-crimson',
    name: 'Cabinet Striker',
    unlockHint: 'Seg 3 Clear',
    unlockSegmentClear: 3,
    bodyFill: '#E63946',
    edgeStroke: '#F4D35E',
    coreAccent: '#4CC9F0',
    chassisStyle: 'bumper',
  },
  {
    id: 'cyber-titanium',
    name: 'Aegis Rail',
    unlockHint: 'Seg 4 Clear',
    unlockSegmentClear: 4,
    bodyFill: '#2EC4B6',
    edgeStroke: '#DCE6EA',
    coreAccent: '#FF9F1C',
    chassisStyle: 'fortress',
  },
  {
    id: 'portal-alloy',
    name: 'Wormhole Bridge',
    unlockHint: 'Seg 5 Clear',
    unlockSegmentClear: 5,
    bodyFill: '#38A3A5',
    edgeStroke: '#F6BD60',
    coreAccent: '#F28482',
    chassisStyle: 'ringed',
  },
  {
    id: 'gravity-obsidian',
    name: 'Titan Ram',
    unlockHint: 'Seg 6 Clear',
    unlockSegmentClear: 6,
    bodyFill: '#545B6B',
    edgeStroke: '#F7D060',
    coreAccent: '#C85A32',
    chassisStyle: 'heavy',
  },
  {
    id: 'citadel-imperial',
    name: 'Citadel Crest',
    unlockHint: 'Seg 7 Clear',
    unlockSegmentClear: 7,
    bodyFill: '#E5E7EB',
    edgeStroke: '#FFB703',
    coreAccent: '#C1121F',
    chassisStyle: 'imperial',
  },
];

/**
 * 8 unlockable Ball Trails matching ALL_BALL_TRAIL_IDS and storage.ts
 * star milestones (0, 15, 35, 60, 90, 125, 165, 210).
 */
export const BALL_TRAILS: readonly BallTrailDef[] = [
  {
    id: 'kinetic-white',
    name: 'Kinetic White',
    unlockHint: 'Starter',
    unlockStarsRequired: 0,
    headColor: '#FFFFFF',
    tailColor: '#A6B5C2',
    sparkColor: '#F5C518',
    style: 'crisp',
  },
  {
    id: 'prism-beam',
    name: 'Prism Beam',
    unlockHint: '15 Stars',
    unlockStarsRequired: 15,
    headColor: '#FFFFFF',
    tailColor: '#00B4D8',
    sparkColor: '#B8F2E6',
    style: 'prism',
  },
  {
    id: 'ember-spark',
    name: 'Ember Spark',
    unlockHint: '35 Stars',
    unlockStarsRequired: 35,
    headColor: '#FFF1C1',
    tailColor: '#D95D39',
    sparkColor: '#E9B44C',
    style: 'ember',
  },
  {
    id: 'marquee-gold',
    name: 'Marquee Gold',
    unlockHint: '60 Stars',
    unlockStarsRequired: 60,
    headColor: '#FFF9DB',
    tailColor: '#F4D35E',
    sparkColor: '#4CC9F0',
    style: 'gold-dot',
  },
  {
    id: 'cyber-pulse',
    name: 'Cyber Pulse',
    unlockHint: '90 Stars',
    unlockStarsRequired: 90,
    headColor: '#E8FFF9',
    tailColor: '#2EC4B6',
    sparkColor: '#FF9F1C',
    style: 'pulse',
  },
  {
    id: 'ion-ribbon',
    name: 'Ion Ribbon',
    unlockHint: '125 Stars',
    unlockStarsRequired: 125,
    headColor: '#FFF5F4',
    tailColor: '#F28482',
    sparkColor: '#38A3A5',
    style: 'ribbon',
  },
  {
    id: 'solar-comet',
    name: 'Solar Comet',
    unlockHint: '165 Stars',
    unlockStarsRequired: 165,
    headColor: '#FFF8D6',
    tailColor: '#F7D060',
    sparkColor: '#C85A32',
    style: 'comet',
  },
  {
    id: 'citadel-crown',
    name: 'Citadel Crown',
    unlockHint: '210 Stars',
    unlockStarsRequired: 210,
    headColor: '#FFFFFF',
    tailColor: '#FFB703',
    sparkColor: '#C1121F',
    style: 'crown',
  },
];

const PADDLE_BY_ID: ReadonlyMap<string, PaddleSkinDef> = new Map(
  PADDLE_SKINS.map((skin) => [skin.id, skin])
);

const TRAIL_BY_ID: ReadonlyMap<string, BallTrailDef> = new Map(
  BALL_TRAILS.map((trail) => [trail.id, trail])
);

export function getPaddleSkin(id: string): PaddleSkinDef {
  return PADDLE_BY_ID.get(id) ?? PADDLE_SKINS[0];
}

export function getBallTrail(id: string): BallTrailDef {
  return TRAIL_BY_ID.get(id) ?? BALL_TRAILS[0];
}
