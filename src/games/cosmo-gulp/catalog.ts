import type {
  ChapterDef,
  CosmeticItemDef,
  CosmoGulpChapterId,
  CosmoGulpPilotId,
  CosmoGulpRingId,
  CosmoGulpTrailId,
  PartDef,
  PropArchetypeId,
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

const PART_BLUEPRINTS: ReadonlyArray<{
  partIndex: 1 | 2 | 3 | 4;
  kind: PartDef['kind'];
  suffix: string;
  targetTimeSec: number;
  baseStar2: number;
  baseStar3: number;
  rivalCount: number;
  hasLandmark: boolean;
}> = [
  {
    partIndex: 1,
    kind: 'explore',
    suffix: 'Pocket Park',
    targetTimeSec: 170,
    baseStar2: 950,
    baseStar3: 1550,
    rivalCount: 0,
    hasLandmark: false,
  },
  {
    partIndex: 2,
    kind: 'twist',
    suffix: 'Toy Parade',
    targetTimeSec: 190,
    baseStar2: 1450,
    baseStar3: 2300,
    rivalCount: 0,
    hasLandmark: false,
  },
  {
    partIndex: 3,
    kind: 'rival',
    suffix: 'Rival Rush',
    targetTimeSec: 200,
    baseStar2: 1950,
    baseStar3: 3000,
    rivalCount: 3,
    hasLandmark: false,
  },
  {
    partIndex: 4,
    kind: 'landmark',
    suffix: 'Grand Finale',
    targetTimeSec: 225,
    baseStar2: 2600,
    baseStar3: 3900,
    rivalCount: 2,
    hasLandmark: true,
  },
];

export const COSMO_GULP_PARTS: readonly PartDef[] = COSMO_GULP_CHAPTERS.flatMap((chapter) =>
  PART_BLUEPRINTS.map((bp) => {
    const levelId = (chapter.index - 1) * 4 + bp.partIndex;
    const scaleMult = 1 + (chapter.index - 1) * 0.14;
    return {
      levelId,
      chapterId: chapter.id,
      chapterIndex: chapter.index,
      partIndex: bp.partIndex,
      name: bp.partIndex === 4 ? chapter.landmarkName : `${chapter.shortName} ${bp.suffix}`,
      kind: bp.kind,
      targetTimeSec: bp.targetTimeSec,
      star2Score: Math.round((bp.baseStar2 * scaleMult) / 50) * 50,
      star3Score: Math.round((bp.baseStar3 * scaleMult) / 50) * 50,
      rivalCount: bp.rivalCount,
      hasLandmark: bp.hasLandmark,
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

export const ALL_PROP_ARCHETYPES: readonly PropArchetypeId[] = [
  'cone',
  'flower',
  'gift-box',
  'bollard',
  'snack',
  'crystal',
  'toy-ball',
  'fence',
  'bench',
  'lamp',
  'hay-bale',
  'umbrella',
  'gumball',
  'barrel',
  'car',
  'tractor',
  'tree',
  'stall',
  'cottage',
  'speed-pad',
  'pinata',
  'apartment',
  'barn-wing',
  'pier-arcade',
  'monorail',
  'tower',
  'landmark-core',
  'golden-relic',
];

export interface PropArchetypeSpec {
  tier: 1 | 2 | 3 | 4 | 5;
  footprint: number;
  massValue: number;
  scoreValue: number;
  baseHeight: number;
}

export const PROP_ARCHETYPE_SPECS: Record<PropArchetypeId, PropArchetypeSpec> = {
  // Tier 1 (ring starts at radius ~1.25 -> easily eats footprint <= 1.15)
  cone: { tier: 1, footprint: 0.72, massValue: 1.0, scoreValue: 12, baseHeight: 0.9 },
  flower: { tier: 1, footprint: 0.78, massValue: 1.05, scoreValue: 12, baseHeight: 0.7 },
  'gift-box': { tier: 1, footprint: 0.85, massValue: 1.2, scoreValue: 15, baseHeight: 0.85 },
  bollard: { tier: 1, footprint: 0.68, massValue: 0.95, scoreValue: 10, baseHeight: 0.85 },
  snack: { tier: 1, footprint: 0.82, massValue: 1.15, scoreValue: 15, baseHeight: 0.8 },
  crystal: { tier: 1, footprint: 0.9, massValue: 1.35, scoreValue: 20, baseHeight: 1.15 },
  'toy-ball': { tier: 1, footprint: 0.88, massValue: 1.25, scoreValue: 18, baseHeight: 0.9 },
  // Tier 2 (unlocked at radius >= 1.9)
  fence: { tier: 2, footprint: 1.48, massValue: 2.3, scoreValue: 28, baseHeight: 1.0 },
  bench: { tier: 2, footprint: 1.55, massValue: 2.5, scoreValue: 32, baseHeight: 1.0 },
  lamp: { tier: 2, footprint: 1.42, massValue: 2.4, scoreValue: 30, baseHeight: 2.4 },
  'hay-bale': { tier: 2, footprint: 1.65, massValue: 2.8, scoreValue: 36, baseHeight: 1.35 },
  umbrella: { tier: 2, footprint: 1.72, massValue: 2.9, scoreValue: 38, baseHeight: 2.1 },
  gumball: { tier: 2, footprint: 1.58, massValue: 2.7, scoreValue: 36, baseHeight: 1.8 },
  barrel: { tier: 2, footprint: 1.45, massValue: 2.4, scoreValue: 30, baseHeight: 1.25 },
  // Tier 3 (unlocked at radius >= 2.95)
  car: { tier: 3, footprint: 2.45, massValue: 5.5, scoreValue: 75, baseHeight: 1.45 },
  tractor: { tier: 3, footprint: 2.65, massValue: 6.2, scoreValue: 85, baseHeight: 1.85 },
  tree: { tier: 3, footprint: 2.35, massValue: 5.2, scoreValue: 70, baseHeight: 3.1 },
  stall: { tier: 3, footprint: 2.75, massValue: 6.5, scoreValue: 90, baseHeight: 2.3 },
  cottage: { tier: 3, footprint: 3.05, massValue: 8.0, scoreValue: 115, baseHeight: 2.8 },
  'speed-pad': { tier: 3, footprint: 99, massValue: 0, scoreValue: 0, baseHeight: 0.2 },
  pinata: { tier: 3, footprint: 1.85, massValue: 4.0, scoreValue: 95, baseHeight: 1.9 },
  // Tier 4 (unlocked at radius >= 4.45)
  apartment: { tier: 4, footprint: 4.1, massValue: 14.0, scoreValue: 210, baseHeight: 4.4 },
  'barn-wing': { tier: 4, footprint: 4.25, massValue: 15.0, scoreValue: 225, baseHeight: 3.9 },
  'pier-arcade': { tier: 4, footprint: 4.2, massValue: 14.8, scoreValue: 220, baseHeight: 3.6 },
  monorail: { tier: 4, footprint: 3.95, massValue: 13.5, scoreValue: 205, baseHeight: 2.6 },
  tower: { tier: 4, footprint: 4.55, massValue: 17.5, scoreValue: 260, baseHeight: 6.2 },
  // Tier 5 (Landmark & Golden Relic)
  'landmark-core': { tier: 5, footprint: 5.85, massValue: 32.0, scoreValue: 550, baseHeight: 7.8 },
  'golden-relic': { tier: 1, footprint: 1.05, massValue: 3.5, scoreValue: 180, baseHeight: 1.35 },
};

/** Growth tier thresholds by ring radius. */
export const TIER_RADIUS_THRESHOLDS: readonly [number, number, number, number, number] = [
  1.25, // Tier 1 start
  2.0, // Tier 2 -> opens Zone 2
  3.1, // Tier 3
  4.65, // Tier 4 -> opens Zone 3
  6.2, // Tier 5 -> Landmark / Mega Sweep
];

export const RIVAL_NAMES: readonly string[] = ['Zork', 'Mimi', 'Pebble', 'Fizz', 'Orbit'];

export function getCosmeticById<TId extends string>(
  list: readonly CosmeticItemDef<TId>[],
  id: string
): CosmeticItemDef<TId> {
  return list.find((item) => item.id === id) ?? list[0];
}
