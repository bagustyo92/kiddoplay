import type {
  ChapterDef,
  CosmeticItemDef,
  CosmoGulpBurstId,
  CosmoGulpChapterId,
  CosmoGulpPilotId,
  CosmoGulpRingId,
  CosmoGulpTrailId,
  CosmoGulpVortexId,
  PartDef,
  PropArchetypeId,
  PropFamily,
  HoleLevel,
  StageGoal,
} from './types';

export const COSMO_GULP_CHAPTERS: readonly ChapterDef[] = [
  {
    id: 'sunny-toytown',
    index: 1,
    name: 'Sunny Toytown',
    shortName: 'Toytown',
    ambienceId: 'morning',
    landmarkName: 'Grand Clocktower',
    accentHex: '#D95D24',
    skyTopHex: '#63B8E8',
    skyBottomHex: '#E5F6FF',
    groundTintHex: '#8CC97B',
    propPalette: [0xe64a3b, 0xf2b738, 0x2d8fd5, 0x43a867, 0xf07a32, 0xe86c9a],
    buildingPalette: [0xf7ecd7, 0xe36b54, 0x4a94c7, 0xf0c14b, 0x5ab079],
    midEventKind: 'pinata-rain',
    musicBpm: 118,
  },
  {
    id: 'golden-farmstead',
    index: 2,
    name: 'Golden Farmstead',
    shortName: 'Farmstead',
    ambienceId: 'sunset',
    landmarkName: 'Red Barn Windmill',
    accentHex: '#C96A1B',
    skyTopHex: '#E68A5C',
    skyBottomHex: '#FCE2B0',
    groundTintHex: '#B8B85C',
    propPalette: [0xd94836, 0xebb134, 0x6ba345, 0xc77738, 0xe3cf88, 0x3f88a8],
    buildingPalette: [0xc43c2d, 0xf2e2be, 0x9e693a, 0xdba038, 0x5c8c42],
    midEventKind: 'rolling-convoy',
    musicBpm: 114,
  },
  {
    id: 'coral-boardwalk',
    index: 3,
    name: 'Coral Boardwalk',
    shortName: 'Boardwalk',
    ambienceId: 'tropical',
    landmarkName: 'Pier Ferris Wheel',
    accentHex: '#0F8B9C',
    skyTopHex: '#2FA9D9',
    skyBottomHex: '#CCF2FA',
    groundTintHex: '#E8D29B',
    propPalette: [0xf25c54, 0x27b0b8, 0xffc83d, 0xff8a47, 0x4cc27c, 0x5288e0],
    buildingPalette: [0xfcf5e6, 0x27a3b5, 0xf06d59, 0xf5c84c, 0x8cc9b6],
    midEventKind: 'star-shower',
    musicBpm: 122,
  },
  {
    id: 'candy-carnival',
    index: 4,
    name: 'Candy Carnival',
    shortName: 'Carnival',
    ambienceId: 'twilight',
    landmarkName: 'Cake Carousel',
    accentHex: '#C73E73',
    skyTopHex: '#2B2B52',
    skyBottomHex: '#8A5476',
    groundTintHex: '#C98FA7',
    propPalette: [0xf25c84, 0xffc745, 0x45c4b0, 0xff8243, 0x9a77e0, 0x73d168],
    buildingPalette: [0xfff0e6, 0xe85a80, 0x48bfa9, 0xf7be42, 0xd9759b],
    midEventKind: 'pinata-rain',
    musicBpm: 126,
  },
  {
    id: 'starlight-metro',
    index: 5,
    name: 'Starlight Metro',
    shortName: 'Starlight',
    ambienceId: 'aurora',
    landmarkName: 'Orbital Spaceport',
    accentHex: '#18A0B8',
    skyTopHex: '#0D1C2E',
    skyBottomHex: '#214A63',
    groundTintHex: '#314B61',
    propPalette: [0x38d9cf, 0xff9f38, 0x5eb8ff, 0x7ce677, 0xff6b5e, 0xffd659],
    buildingPalette: [0x4c6b85, 0x2d4861, 0x3ba8b5, 0xe08d38, 0x62809c],
    midEventKind: 'crystal-surge',
    musicBpm: 130,
  },
];

export const COSMO_GULP_CHAPTER_BY_ID: Record<CosmoGulpChapterId, ChapterDef> = {
  'sunny-toytown': COSMO_GULP_CHAPTERS[0],
  'golden-farmstead': COSMO_GULP_CHAPTERS[1],
  'coral-boardwalk': COSMO_GULP_CHAPTERS[2],
  'candy-carnival': COSMO_GULP_CHAPTERS[3],
  'starlight-metro': COSMO_GULP_CHAPTERS[4],
};

export const SIGNATURE_TOY: Record<CosmoGulpChapterId, PropArchetypeId> = {
  'sunny-toytown': 'toy-block',
  'golden-farmstead': 'toy-ball',
  'coral-boardwalk': 'duck',
  'candy-carnival': 'cupcake',
  'starlight-metro': 'gift-box',
};

const PART_BLUEPRINTS: ReadonlyArray<{
  partIndex: 1 | 2 | 3 | 4;
  kind: PartDef['kind'];
  suffix: string;
  targetTimeSec: number;
  star2Score: number;
  star3Score: number;
  rivalCount: number;
  hasLandmark: boolean;
  /** null: collect the chapter's signature toy. */
  goal: StageGoal | null;
}> = [
  {
    partIndex: 1,
    kind: 'explore',
    suffix: 'Pocket Park',
    targetTimeSec: 170,
    star2Score: 35000,
    star3Score: 55000,
    rivalCount: 8,
    goal: { kind: 'level', target: 6 },
    hasLandmark: false,
  },
  {
    partIndex: 2,
    kind: 'twist',
    suffix: 'Toy Parade',
    targetTimeSec: 190,
    star2Score: 35000,
    star3Score: 55000,
    rivalCount: 9,
    goal: null,
    hasLandmark: false,
  },
  {
    partIndex: 3,
    kind: 'rival',
    suffix: 'Rival Rush',
    targetTimeSec: 200,
    star2Score: 50000,
    star3Score: 85000,
    rivalCount: 10,
    goal: { kind: 'lead', target: 7 },
    hasLandmark: false,
  },
  {
    partIndex: 4,
    kind: 'landmark',
    suffix: 'Grand Finale',
    targetTimeSec: 225,
    star2Score: 85000,
    star3Score: 135000,
    rivalCount: 12,
    goal: { kind: 'landmark' },
    hasLandmark: true,
  },
];

export const COSMO_GULP_PARTS: readonly PartDef[] = COSMO_GULP_CHAPTERS.flatMap((chapter) =>
  PART_BLUEPRINTS.map((bp) => {
    const levelId = (chapter.index - 1) * 4 + bp.partIndex;
    return {
      levelId,
      chapterId: chapter.id,
      chapterIndex: chapter.index,
      partIndex: bp.partIndex,
      name: bp.partIndex === 4 ? chapter.landmarkName : `${chapter.shortName} ${bp.suffix}`,
      kind: bp.kind,
      targetTimeSec: bp.targetTimeSec,
      star2Score: bp.star2Score,
      star3Score: bp.star3Score,
      rivalCount: bp.rivalCount,
      hasLandmark: bp.hasLandmark,
      goal: bp.goal ?? { kind: 'collect', archetype: SIGNATURE_TOY[chapter.id], target: 12 },
      seed: 1600 + chapter.index * 107 + bp.partIndex * 31,
    };
  })
);

export function getPartByLevelId(levelId: number): PartDef {
  return COSMO_GULP_PARTS[Math.max(0, Math.min(COSMO_GULP_PARTS.length - 1, levelId - 1))];
}

export function getPartsForChapter(chapterId: CosmoGulpChapterId): PartDef[] {
  return COSMO_GULP_PARTS.filter((p) => p.chapterId === chapterId);
}

export const COSMO_GULP_PILOTS: readonly CosmeticItemDef<CosmoGulpPilotId>[] = [
  {
    id: 'zib',
    slot: 'pilot',
    name: 'Zib',
    cost: 0,
    primaryHex: '#52C46E',
    secondaryHex: '#FFF6D6',
    accentHex: '#D95D24',
  },
  {
    id: 'luma',
    slot: 'pilot',
    name: 'Luma',
    cost: 0,
    primaryHex: '#3EB8C4',
    secondaryHex: '#E8FAFC',
    accentHex: '#F2B738',
  },
  {
    id: 'bloop',
    slot: 'pilot',
    name: 'Bloop',
    cost: 80,
    primaryHex: '#F07A32',
    secondaryHex: '#FFF2DC',
    accentHex: '#0D6A73',
  },
  {
    id: 'kiki',
    slot: 'pilot',
    name: 'Kiki',
    cost: 140,
    primaryHex: '#E86A92',
    secondaryHex: '#FFF0F5',
    accentHex: '#FFC640',
  },
  {
    id: 'boto',
    slot: 'pilot',
    name: 'Boto',
    cost: 220,
    primaryHex: '#5C82A8',
    secondaryHex: '#E8F2FA',
    accentHex: '#FF8A47',
  },
  {
    id: 'nova',
    slot: 'pilot',
    name: 'Nova',
    cost: 320,
    primaryHex: '#F5B82E',
    secondaryHex: '#183642',
    accentHex: '#65CED4',
  },
];

export const COSMO_GULP_RINGS: readonly CosmeticItemDef<CosmoGulpRingId>[] = [
  {
    id: 'brass-obs',
    slot: 'ring',
    name: 'Brass Rim',
    cost: 0,
    primaryHex: '#0D6A73',
    secondaryHex: '#D9A441',
    accentHex: '#65CED4',
  },
  {
    id: 'mint-saucer',
    slot: 'ring',
    name: 'Mint Disc',
    cost: 0,
    primaryHex: '#2C9E7E',
    secondaryHex: '#E8F7F1',
    accentHex: '#F2B738',
  },
  {
    id: 'farm-hoop',
    slot: 'ring',
    name: 'Barn Hoop',
    cost: 100,
    primaryHex: '#C94A2D',
    secondaryHex: '#F2D28B',
    accentHex: '#FFF4D6',
  },
  {
    id: 'coral-reef',
    slot: 'ring',
    name: 'Coral Ring',
    cost: 160,
    primaryHex: '#158FA3',
    secondaryHex: '#FF7D61',
    accentHex: '#FFE066',
  },
  {
    id: 'candy-swirl',
    slot: 'ring',
    name: 'Candy Rim',
    cost: 240,
    primaryHex: '#D64B7B',
    secondaryHex: '#FFF3E8',
    accentHex: '#48C9B0',
  },
  {
    id: 'aurora-halo',
    slot: 'ring',
    name: 'Aurora Halo',
    cost: 320,
    primaryHex: '#1C5B7A',
    secondaryHex: '#5CE6C8',
    accentHex: '#FFA854',
  },
];

export const COSMO_GULP_TRAILS: readonly CosmeticItemDef<CosmoGulpTrailId>[] = [
  {
    id: 'teal-ripple',
    slot: 'trail',
    name: 'Teal Ripple',
    cost: 0,
    primaryHex: '#42C7C9',
    secondaryHex: '#B8F2EE',
    accentHex: '#0D6A73',
  },
  {
    id: 'solar-spark',
    slot: 'trail',
    name: 'Solar Spark',
    cost: 0,
    primaryHex: '#F28A30',
    secondaryHex: '#FFE08A',
    accentHex: '#C44A14',
  },
  {
    id: 'meadow-petals',
    slot: 'trail',
    name: 'Petals',
    cost: 90,
    primaryHex: '#6CC46A',
    secondaryHex: '#FFE875',
    accentHex: '#F0759A',
  },
  {
    id: 'ocean-bubbles',
    slot: 'trail',
    name: 'Bubbles',
    cost: 150,
    primaryHex: '#38B8E0',
    secondaryHex: '#D4F5FF',
    accentHex: '#FF9166',
  },
  {
    id: 'confetti-twist',
    slot: 'trail',
    name: 'Confetti',
    cost: 220,
    primaryHex: '#F05B86',
    secondaryHex: '#FFD24C',
    accentHex: '#45C9B0',
  },
  {
    id: 'starlight-comet',
    slot: 'trail',
    name: 'Comet',
    cost: 300,
    primaryHex: '#65E6D4',
    secondaryHex: '#FFF1A8',
    accentHex: '#FF9A66',
  },
];

export const COSMO_GULP_VORTICES: readonly CosmeticItemDef<CosmoGulpVortexId>[] = [
  {
    id: 'cosmic-nebula',
    slot: 'vortex',
    name: 'Nebula',
    cost: 0,
    primaryHex: '#0A2B3C',
    secondaryHex: '#42D4CA',
    accentHex: '#FFF1B5',
  },
  {
    id: 'solar-flare',
    slot: 'vortex',
    name: 'Solar Flare',
    cost: 0,
    primaryHex: '#3B180B',
    secondaryHex: '#FF8C32',
    accentHex: '#FFE47A',
  },
  {
    id: 'molten-lava',
    slot: 'vortex',
    name: 'Molten Core',
    cost: 120,
    primaryHex: '#2E0B0E',
    secondaryHex: '#E8412C',
    accentHex: '#FFC640',
  },
  {
    id: 'candy-portal',
    slot: 'vortex',
    name: 'Candy Swirl',
    cost: 180,
    primaryHex: '#3D1536',
    secondaryHex: '#F26B9E',
    accentHex: '#6EE6C8',
  },
  {
    id: 'cyber-grid',
    slot: 'vortex',
    name: 'Cyber Grid',
    cost: 240,
    primaryHex: '#091829',
    secondaryHex: '#32E0FF',
    accentHex: '#A78BFA',
  },
  {
    id: 'ocean-abyss',
    slot: 'vortex',
    name: 'Ocean Abyss',
    cost: 300,
    primaryHex: '#062030',
    secondaryHex: '#24B8C7',
    accentHex: '#A6F4FF',
  },
];

export const COSMO_GULP_BURSTS: readonly CosmeticItemDef<CosmoGulpBurstId>[] = [
  {
    id: 'classic-star',
    slot: 'burst',
    name: 'Starburst',
    cost: 0,
    primaryHex: '#FFD34D',
    secondaryHex: '#FFF4C2',
    accentHex: '#5CE0DC',
  },
  {
    id: 'confetti-pop',
    slot: 'burst',
    name: 'Confetti',
    cost: 0,
    primaryHex: '#F05B86',
    secondaryHex: '#FFD24C',
    accentHex: '#45C9B0',
  },
  {
    id: 'pixel-cubes',
    slot: 'burst',
    name: 'Pixel Pop',
    cost: 110,
    primaryHex: '#38D9CF',
    secondaryHex: '#FF9F38',
    accentHex: '#7CE677',
  },
  {
    id: 'bubble-pop',
    slot: 'burst',
    name: 'Bubble Pop',
    cost: 160,
    primaryHex: '#49C7ED',
    secondaryHex: '#E0F9FF',
    accentHex: '#FF9BB8',
  },
  {
    id: 'lightning-zap',
    slot: 'burst',
    name: 'Volt Zap',
    cost: 230,
    primaryHex: '#FFE14D',
    secondaryHex: '#63E5FF',
    accentHex: '#FFFFFF',
  },
  {
    id: 'rainbow-nova',
    slot: 'burst',
    name: 'Prism Nova',
    cost: 320,
    primaryHex: '#F26B9E',
    secondaryHex: '#FFE066',
    accentHex: '#42D4CA',
  },
];

/** City grid in world units: 5x5 blocks with a road on every side. Half size = 67. */
export const CITY_GRID = { cols: 5, rows: 5, block: 19, road: 6.5, sidewalk: 1.6 } as const;

export interface PropArchetypeSpec {
  family: PropFamily;
  /** Hole level needed to swallow it. */
  level: HoleLevel;
  /** Footprint in world units. The mesh must stay inside it. +Z is the front. */
  halfX: number;
  halfZ: number;
  height: number;
  xp: number;
  score: number;
}

/** Single source of truth for size and value. Art fits inside it, the engine reads it. */
export const PROP_SPECS: Record<PropArchetypeId, PropArchetypeSpec> = {
  'cone': { family: 'street', level: 1, halfX: 0.35, halfZ: 0.35, height: 0.9, xp: 1, score: 10 },
  'hydrant': { family: 'street', level: 1, halfX: 0.35, halfZ: 0.35, height: 0.95, xp: 1, score: 12 },
  'bollard': { family: 'street', level: 1, halfX: 0.25, halfZ: 0.25, height: 0.9, xp: 1, score: 10 },
  'mailbox': { family: 'street', level: 1, halfX: 0.4, halfZ: 0.35, height: 1.15, xp: 1.2, score: 14 },
  'trash-bin': { family: 'street', level: 1, halfX: 0.4, halfZ: 0.4, height: 1.05, xp: 1.2, score: 14 },
  'sign-post': { family: 'street', level: 2, halfX: 0.35, halfZ: 0.15, height: 2.2, xp: 1.8, score: 20 },
  'bench': { family: 'street', level: 3, halfX: 1.0, halfZ: 0.45, height: 0.95, xp: 2.4, score: 30 },
  'fence': { family: 'street', level: 3, halfX: 1.2, halfZ: 0.12, height: 0.95, xp: 2.2, score: 26 },
  'street-lamp': { family: 'street', level: 3, halfX: 0.5, halfZ: 0.3, height: 3.6, xp: 2.6, score: 34 },
  'traffic-light': { family: 'street', level: 3, halfX: 0.4, halfZ: 0.4, height: 3.4, xp: 2.8, score: 36 },
  'bus-stop': { family: 'street', level: 5, halfX: 1.7, halfZ: 0.8, height: 2.5, xp: 5.5, score: 75 },
  'flower-patch': { family: 'nature', level: 1, halfX: 0.5, halfZ: 0.5, height: 0.55, xp: 1, score: 10 },
  'bush': { family: 'nature', level: 2, halfX: 0.7, halfZ: 0.7, height: 0.95, xp: 1.6, score: 18 },
  'hedge': { family: 'nature', level: 3, halfX: 1.2, halfZ: 0.4, height: 0.95, xp: 2.2, score: 26 },
  'tree-round': { family: 'nature', level: 4, halfX: 1.0, halfZ: 1.0, height: 3.2, xp: 4, score: 52 },
  'tree-tall': { family: 'nature', level: 4, halfX: 0.85, halfZ: 0.85, height: 4.2, xp: 4.4, score: 56 },
  'fountain': { family: 'nature', level: 6, halfX: 2.3, halfZ: 2.3, height: 2.4, xp: 9, score: 120 },
  'toy-ball': { family: 'toy', level: 1, halfX: 0.45, halfZ: 0.45, height: 0.9, xp: 1.2, score: 16 },
  'gift-box': { family: 'toy', level: 1, halfX: 0.45, halfZ: 0.45, height: 0.9, xp: 1.2, score: 16 },
  'toy-block': { family: 'toy', level: 1, halfX: 0.45, halfZ: 0.45, height: 0.9, xp: 1.3, score: 18 },
  'cupcake': { family: 'toy', level: 1, halfX: 0.4, halfZ: 0.4, height: 0.9, xp: 1.1, score: 14 },
  'picnic-table': { family: 'toy', level: 3, halfX: 1.1, halfZ: 0.95, height: 0.95, xp: 2.8, score: 36 },
  'balloon-cart': { family: 'toy', level: 4, halfX: 0.8, halfZ: 0.6, height: 3.0, xp: 3.8, score: 60 },
  'slide': { family: 'toy', level: 4, halfX: 0.75, halfZ: 1.5, height: 2.2, xp: 4.2, score: 58 },
  'pinata': { family: 'toy', level: 3, halfX: 0.8, halfZ: 0.8, height: 1.7, xp: 3.2, score: 80 },
  'peg-figure': { family: 'figure', level: 1, halfX: 0.3, halfZ: 0.3, height: 1.05, xp: 1.2, score: 18 },
  'duck': { family: 'figure', level: 1, halfX: 0.35, halfZ: 0.45, height: 0.7, xp: 1.2, score: 18 },
  'scooter': { family: 'vehicle', level: 2, halfX: 0.3, halfZ: 0.7, height: 1.2, xp: 1.8, score: 24 },
  'car': { family: 'vehicle', level: 4, halfX: 0.85, halfZ: 1.6, height: 1.4, xp: 5, score: 70 },
  'taxi': { family: 'vehicle', level: 4, halfX: 0.85, halfZ: 1.65, height: 1.6, xp: 5.4, score: 78 },
  'van': { family: 'vehicle', level: 5, halfX: 0.95, halfZ: 1.9, height: 2.0, xp: 6.5, score: 90 },
  'ice-cream-van': { family: 'vehicle', level: 5, halfX: 1.0, halfZ: 1.95, height: 2.6, xp: 7.5, score: 115 },
  'truck': { family: 'vehicle', level: 6, halfX: 1.1, halfZ: 2.6, height: 2.6, xp: 8.5, score: 125 },
  'bus': { family: 'vehicle', level: 6, halfX: 1.15, halfZ: 3.2, height: 2.7, xp: 10, score: 145 },
  'golden-truck': { family: 'vehicle', level: 3, halfX: 1.05, halfZ: 2.2, height: 2.3, xp: 18, score: 350 },
  'golden-ufo': { family: 'vehicle', level: 3, halfX: 1.2, halfZ: 1.2, height: 1.8, xp: 20, score: 400 },
  'kiosk': { family: 'building', level: 4, halfX: 1.2, halfZ: 1.0, height: 2.5, xp: 4.8, score: 68 },
  'cottage': { family: 'building', level: 6, halfX: 2.0, halfZ: 1.8, height: 3.4, xp: 9, score: 130 },
  'townhouse': { family: 'building', level: 6, halfX: 1.7, halfZ: 2.1, height: 5.2, xp: 10.5, score: 150 },
  'shop': { family: 'building', level: 7, halfX: 2.5, halfZ: 2.1, height: 4.0, xp: 12.5, score: 180 },
  'cafe': { family: 'building', level: 7, halfX: 2.4, halfZ: 2.2, height: 3.8, xp: 12.5, score: 185 },
  'apartment': { family: 'building', level: 8, halfX: 2.9, halfZ: 2.5, height: 8.4, xp: 18, score: 260 },
  'office': { family: 'building', level: 8, halfX: 3.0, halfZ: 2.8, height: 10.5, xp: 20, score: 290 },
  'tower': { family: 'building', level: 9, halfX: 3.4, halfZ: 3.4, height: 15, xp: 27, score: 380 },
  'landmark': { family: 'landmark', level: 9, halfX: 4.2, halfZ: 4.2, height: 18, xp: 48, score: 800 },
  'golden-relic': { family: 'pickup', level: 1, halfX: 0.5, halfZ: 0.5, height: 1.35, xp: 3.5, score: 180 },
  'power-magnet': { family: 'pickup', level: 1, halfX: 0.5, halfZ: 0.5, height: 1.2, xp: 0, score: 25 },
  'power-turbo': { family: 'pickup', level: 1, halfX: 0.5, halfZ: 0.5, height: 1.2, xp: 0, score: 25 },
  'star-crate': { family: 'pickup', level: 1, halfX: 0.55, halfZ: 0.55, height: 1.1, xp: 9, score: 60 },
};

export const ALL_PROP_ARCHETYPES = Object.keys(PROP_SPECS) as readonly PropArchetypeId[];

export interface HoleLevelSpec {
  radius: number;
  /** Total XP at which the level starts. */
  xp: number;
}

/** Index 0 is LV 1. Tuned by `pacing.test.ts`. */
export const HOLE_LEVELS: readonly HoleLevelSpec[] = [
  { radius: 1.25, xp: 0 },
  { radius: 1.6, xp: 18 },
  { radius: 2.0, xp: 58 },
  { radius: 2.5, xp: 150 },
  { radius: 3.1, xp: 360 },
  { radius: 3.8, xp: 750 },
  { radius: 4.65, xp: 1010 },
  { radius: 5.6, xp: 1280 },
  { radius: 6.8, xp: 1590 },
  { radius: 8.2, xp: 2100 },
];

/** Second paint colour, shared by every chapter so it fits in one uniform array. */
export const ACCENT_PALETTE: readonly number[] = [
  0xfff3d9, 0xe4513f, 0xf5b52e, 0x2f8fd0, 0x3fa968, 0xf08a3c, 0xe8739c, 0x2a4858,
];

export const RIVAL_NAMES: readonly string[] = [
  'Zork',
  'Mimi',
  'Pebble',
  'Fizz',
  'Orbit',
  'Tumbo',
  'Kip',
  'Pip',
  'Bramble',
  'Sprout',
  'Cosmo',
  'Pippa',
  'Ziggy',
  'Tater',
  'Glimmer',
  'Bloopo',
];

export function getCosmeticById<TId extends string>(
  list: readonly CosmeticItemDef<TId>[],
  id: string
): CosmeticItemDef<TId> {
  return list.find((item) => item.id === id) ?? list[0];
}
