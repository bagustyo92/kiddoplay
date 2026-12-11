import type {
  BossDefinition,
  EnemyAttackArchetype,
  EnemyBulletTier,
  EnemyKind,
  StarPopStageConfig,
  StarPopWorldId,
  StarPopWorldTheme,
  WaveDefinition,
} from './types';

export const STAR_POP_WORLDS: readonly StarPopWorldTheme[] = [
  {
    id: 'cloudy',
    name: 'Cloudy Sky',
    worldNumber: 1,
    bgTop: '#4EA8DE',
    bgMid: '#7BDFF2',
    bgBottom: '#C7F2FF',
    accentColor: '#FFD93D',
    cardBg: 'linear-gradient(180deg, #B8EEFF 0%, #6ECBF5 100%)',
    cardBorder: '#2C8EC9',
    cardInk: '#124B73',
    decorTint: '#FFFFFF',
  },
  {
    id: 'candy',
    name: 'Candy Planet',
    worldNumber: 2,
    bgTop: '#B565D8',
    bgMid: '#F48FB1',
    bgBottom: '#FFD6E7',
    accentColor: '#FFF3B0',
    cardBg: 'linear-gradient(180deg, #FFDDF0 0%, #FF9EC4 100%)',
    cardBorder: '#D44D85',
    cardInk: '#7E1A48',
    decorTint: '#FFF3B0',
  },
  {
    id: 'bubble',
    name: 'Bubble Nebula',
    worldNumber: 3,
    bgTop: '#1D4E89',
    bgMid: '#00A8B5',
    bgBottom: '#64DFDF',
    accentColor: '#B2F7EF',
    cardBg: 'linear-gradient(180deg, #B9F6F6 0%, #48C9D4 100%)',
    cardBorder: '#157D94',
    cardInk: '#0B4B5C',
    decorTint: '#D8FFFF',
  },
  {
    id: 'galaxy',
    name: 'Starry Galaxy',
    worldNumber: 4,
    bgTop: '#241B5B',
    bgMid: '#4A3F9E',
    bgBottom: '#7B66D8',
    accentColor: '#FFD93D',
    cardBg: 'linear-gradient(180deg, #9C8DF0 0%, #5B4BC4 100%)',
    cardBorder: '#3B2C94',
    cardInk: '#FFFFFF',
    decorTint: '#FFE66D',
  },
  {
    id: 'cosmos',
    name: 'Crystal Cosmos',
    worldNumber: 5,
    bgTop: '#161142',
    bgMid: '#5B2A86',
    bgBottom: '#C850C0',
    accentColor: '#72EFDD',
    cardBg: 'linear-gradient(180deg, #F4B9FF 0%, #8E44AD 100%)',
    cardBorder: '#5B1E8C',
    cardInk: '#FFFFFF',
    decorTint: '#72EFDD',
  },
] as const;

export function getEnemyArchetype(kind: EnemyKind): EnemyAttackArchetype {
  switch (kind) {
    case 'balloon-cloud':
    case 'swirl-candy':
      return 'puffer';
    case 'paper-bird':
    case 'mini-comet':
    case 'meteor-crab':
      return 'burst';
    case 'donut-ufo':
    case 'goofy-alien':
    case 'bubble-clam':
      return 'aimed-fan';
    case 'windmill-spinner':
    case 'space-jelly':
    case 'starfish':
      return 'spinner';
    case 'gummy-tank':
      return 'split-orb';
    case 'prism-drone':
      return 'mini-laser';
    case 'crystal-captain':
      return 'mini-spiral';
    case 'bonus-pinata':
      return 'none';
  }
}

interface WorldPackSpec {
  worldId: StarPopWorldId;
  bulletTier: EnemyBulletTier;
  baseHp: number;
  baseBulletSpeed: number;
  baseFireInterval: number;
  enemies: [EnemyKind, EnemyKind, EnemyKind]; // [primary, swooper/alt, elite/captain]
  stageNames: [string, string, string, string];
  miniBoss: Omit<BossDefinition, 'maxHp' | 'bulletSpeed' | 'bulletCount' | 'fireInterval'>;
  miniBossBaseHp: number;
  giantBoss: BossDefinition;
}

export function getEnemyHpMultiplier(kind: EnemyKind): number {
  switch (kind) {
    case 'gummy-tank':
    case 'bubble-clam':
    case 'crystal-captain':
      return 2.3;
    case 'windmill-spinner':
    case 'donut-ufo':
    case 'space-jelly':
    case 'starfish':
    case 'goofy-alien':
    case 'prism-drone':
      return 1.4;
    case 'bonus-pinata':
      return 2.5;
    default:
      // balloon-cloud, paper-bird, swirl-candy, mini-comet, meteor-crab
      return 1.0;
  }
}

const WORLD_PACKS: readonly WorldPackSpec[] = [
  {
    worldId: 'cloudy',
    bulletTier: 1,
    baseHp: 3,
    baseBulletSpeed: 168,
    baseFireInterval: 2.82,
    enemies: ['balloon-cloud', 'paper-bird', 'windmill-spinner'],
    stageNames: ['Cloud Squadron', 'Breezy Loops', 'Windmill Fleet', 'King Puff Cloud'],
    miniBoss: {
      kind: 'fluffy-blimp',
      name: 'Fluffy Blimp',
      isGiant: false,
      radius: 62,
      moveSpeed: 98,
      patterns: ['wide-fan', 'radial-ring'],
      phase2Patterns: ['wide-fan', 'radial-ring', 'aimed-volley'],
      laserColor: '#7BDFF2',
    },
    miniBossBaseHp: 98,
    giantBoss: {
      kind: 'king-puff',
      name: 'King Puff Cloud',
      isGiant: true,
      maxHp: 175,
      radius: 76,
      fireInterval: 2.1,
      bulletSpeed: 184,
      bulletCount: 6,
      moveSpeed: 106,
      patterns: ['wide-fan', 'radial-ring', 'laser-beam'],
      phase2Patterns: ['wide-fan', 'laser-beam', 'radial-ring', 'sweeping-cross'],
      laserColor: '#64DFDF',
    },
  },
  {
    worldId: 'candy',
    bulletTier: 2,
    baseHp: 4,
    baseBulletSpeed: 184,
    baseFireInterval: 2.6,
    enemies: ['swirl-candy', 'donut-ufo', 'gummy-tank'],
    stageNames: ['Sprinkle Grid', 'Donut Swoopers', 'Gummy Fortress', 'Captain Donut UFO'],
    miniBoss: {
      kind: 'lollipop-turret',
      name: 'Lollipop Turret',
      isGiant: false,
      radius: 64,
      moveSpeed: 106,
      patterns: ['rotating-spiral', 'sweeping-cross'],
      phase2Patterns: ['rotating-spiral', 'sweeping-cross', 'wide-fan'],
      laserColor: '#FF8FAB',
    },
    miniBossBaseHp: 132,
    giantBoss: {
      kind: 'captain-donut',
      name: 'Captain Donut UFO',
      isGiant: true,
      maxHp: 225,
      radius: 78,
      fireInterval: 1.96,
      bulletSpeed: 198,
      bulletCount: 7,
      moveSpeed: 116,
      patterns: ['rotating-spiral', 'sweeping-cross', 'twin-laser'],
      phase2Patterns: ['rotating-spiral', 'twin-laser', 'split-barrage', 'radial-ring'],
      laserColor: '#FF9A44',
    },
  },
  {
    worldId: 'bubble',
    bulletTier: 3,
    baseHp: 5,
    baseBulletSpeed: 198,
    baseFireInterval: 2.45,
    enemies: ['space-jelly', 'starfish', 'bubble-clam'],
    stageNames: ['Jelly Carousel', 'Starfish Swirl', 'Pearl Guard', 'Giggle Octo'],
    miniBoss: {
      kind: 'starfish-boss',
      name: 'Starfish Spinner',
      isGiant: false,
      radius: 66,
      moveSpeed: 114,
      patterns: ['radial-ring', 'sweeping-cross'],
      phase2Patterns: ['radial-ring', 'rotating-spiral', 'split-barrage'],
      laserColor: '#64DFDF',
    },
    miniBossBaseHp: 168,
    giantBoss: {
      kind: 'giggle-octo',
      name: 'Giggle Octo',
      isGiant: true,
      maxHp: 275,
      radius: 80,
      fireInterval: 1.86,
      bulletSpeed: 210,
      bulletCount: 8,
      moveSpeed: 124,
      patterns: ['sweeping-cross', 'radial-ring', 'laser-beam', 'split-barrage'],
      phase2Patterns: ['laser-beam', 'radial-ring', 'rotating-spiral', 'aimed-volley'],
      laserColor: '#C77DFF',
    },
  },
  {
    worldId: 'galaxy',
    bulletTier: 4,
    baseHp: 6,
    baseBulletSpeed: 212,
    baseFireInterval: 2.32,
    enemies: ['goofy-alien', 'mini-comet', 'meteor-crab'],
    stageNames: ['Alien Armada', 'Comet Crossfire', 'Crab Nebula', 'Disco Alien King'],
    miniBoss: {
      kind: 'ufo-twins',
      name: 'UFO Twins',
      isGiant: false,
      radius: 68,
      moveSpeed: 128,
      patterns: ['wide-fan', 'aimed-volley', 'sweeping-cross'],
      phase2Patterns: ['wide-fan', 'rotating-spiral', 'aimed-volley'],
      laserColor: '#FFD93D',
    },
    miniBossBaseHp: 205,
    giantBoss: {
      kind: 'disco-king',
      name: 'Disco Alien King',
      isGiant: true,
      maxHp: 330,
      radius: 84,
      fireInterval: 1.76,
      bulletSpeed: 222,
      bulletCount: 9,
      moveSpeed: 136,
      patterns: ['rotating-spiral', 'wide-fan', 'laser-beam', 'radial-ring'],
      phase2Patterns: ['rotating-spiral', 'twin-laser', 'radial-ring', 'split-barrage', 'aimed-volley'],
      laserColor: '#FFD93D',
    },
  },
  {
    worldId: 'cosmos',
    bulletTier: 5,
    baseHp: 7,
    baseBulletSpeed: 224,
    baseFireInterval: 2.2,
    enemies: ['prism-drone', 'crystal-captain', 'meteor-crab'],
    stageNames: ['Prism Vanguard', 'Aurora Spiral', 'Crystal Citadel', 'Empress Nova'],
    miniBoss: {
      kind: 'prism-sentinel',
      name: 'Prism Sentinel',
      isGiant: false,
      radius: 70,
      moveSpeed: 134,
      patterns: ['radial-ring', 'laser-beam', 'rotating-spiral'],
      phase2Patterns: ['twin-laser', 'rotating-spiral', 'split-barrage'],
      laserColor: '#72EFDD',
    },
    miniBossBaseHp: 242,
    giantBoss: {
      kind: 'empress-nova',
      name: 'Empress Nova',
      isGiant: true,
      maxHp: 390,
      radius: 88,
      fireInterval: 1.66,
      bulletSpeed: 234,
      bulletCount: 10,
      moveSpeed: 144,
      patterns: ['rotating-spiral', 'twin-laser', 'split-barrage', 'radial-ring', 'wide-fan'],
      phase2Patterns: [
        'twin-laser',
        'rotating-spiral',
        'radial-ring',
        'split-barrage',
        'sweeping-cross',
      ],
      laserColor: '#72EFDD',
    },
  },
];

function buildWavesForStage(pack: WorldPackSpec, stageNum: number, worldIndex: number): WaveDefinition[] {
  const [e1, e2, e3] = pack.enemies;
  const hp = pack.baseHp + (worldIndex >= 3 ? 1 : 0);
  const bSpd = pack.baseBulletSpeed + (worldIndex - 1) * 4;
  const fi = Math.max(1.85, pack.baseFireInterval - (worldIndex - 1) * 0.08);
  const ripple = pack.bulletTier >= 2;

  const weaponCycle = ['starlight', 'bubble', 'rainbow', 'heart'] as const;
  const w0 = weaponCycle[(stageNum - 1) % 4];
  const wA = weaponCycle[stageNum % 4];
  const wB = weaponCycle[(stageNum + 2) % 4];

  const baseWaves: WaveDefinition[] = [
    // Wave 1: Lively Twin-Flank Multi-Row Grid + Early Weapon Upgrade Capsule!
    {
      formation: 'twin-flank-grid',
      enemyKind: e1,
      count: 12 + (worldIndex >= 3 ? 2 : 0),
      hp,
      speed: 78,
      shoots: true,
      fireInterval: fi * 1.04,
      bulletSpeed: bSpd * 0.96,
      rippleFire: ripple,
      guaranteedPowerUp: 'weapon',
      guaranteedWeaponType: w0,
    },
    // Wave 2: Sweeping Cross-Sweep or Figure-8 squadron + second Weapon Capsule!
    {
      formation: worldIndex % 2 === 1 ? 'cross-sweep' : 'figure-8',
      enemyKind: e2,
      count: 10 + (worldIndex >= 2 ? 2 : 0),
      hp,
      speed: 90,
      shoots: true,
      fireInterval: fi * 0.98,
      bulletSpeed: bSpd + 4,
      guaranteedPowerUp: 'weapon',
      guaranteedWeaponType: wA,
    },
    // Wave 3: Diving Grid with Galaga-style swoopers + Bonus Piñata!
    {
      formation: 'diving-grid',
      enemyKind: worldIndex >= 2 ? e3 : e1,
      secondaryKind: e2,
      count: 12 + (worldIndex >= 3 ? 2 : 0),
      hp,
      speed: 82,
      shoots: true,
      fireInterval: fi,
      bulletSpeed: bSpd,
      rippleFire: ripple,
      includesBonusPinata: true,
    },
    // Wave 4: Orbiting Carousel or Captain & Escorts + utility power-up!
    {
      formation: worldIndex % 2 === 0 ? 'captain-escort' : 'carousel',
      enemyKind: e3,
      secondaryKind: e1,
      count: 10 + (worldIndex >= 3 ? 2 : 0),
      hp,
      speed: 80,
      shoots: true,
      fireInterval: fi * 0.96,
      bulletSpeed: bSpd + 4,
      guaranteedPowerUp: worldIndex % 2 === 0 ? 'shield' : 'wingmen',
    },
    // Wave 5: Big Finale Swarm before Boss + second Weapon Capsule!
    {
      formation: worldIndex === 4 ? 'captain-escort' : 'figure-8',
      enemyKind: e2,
      secondaryKind: e3,
      count: 12 + (worldIndex >= 2 ? 2 : 0),
      hp,
      speed: 88,
      shoots: true,
      fireInterval: fi * 0.92,
      bulletSpeed: bSpd + 8,
      rippleFire: ripple,
      guaranteedPowerUp: 'weapon',
      guaranteedWeaponType: wB,
    },
  ];

  // Stages 3 and 4 of each world get a 6th bonus high-energy wave!
  if (worldIndex >= 3) {
    baseWaves.push({
      formation: 'twin-flank-grid',
      enemyKind: e3,
      secondaryKind: e1,
      count: 14,
      hp,
      speed: 84,
      shoots: true,
      fireInterval: fi * 0.92,
      bulletSpeed: bSpd + 8,
      rippleFire: true,
      guaranteedPowerUp: worldIndex === 4 ? 'nova' : 'magnet',
    });
  }

  return baseWaves;
}

export const STAR_POP_LEVELS: readonly StarPopStageConfig[] = WORLD_PACKS.flatMap(
  (pack, worldIdx) =>
    pack.stageNames.map((name, stageOffset): StarPopStageConfig => {
      const worldIndex = stageOffset + 1; // 1..4
      const id = worldIdx * 4 + worldIndex; // 1..20
      const isGiant = worldIndex === 4;

      const boss: BossDefinition = isGiant
        ? pack.giantBoss
        : {
            ...pack.miniBoss,
            name:
              worldIndex === 1
                ? pack.miniBoss.name
                : worldIndex === 2
                  ? `Turbo ${pack.miniBoss.name}`
                  : `Super ${pack.miniBoss.name}`,
            maxHp: pack.miniBossBaseHp + (worldIndex - 1) * 21,
            bulletSpeed: pack.baseBulletSpeed + 7 + (worldIndex - 1) * 5,
            bulletCount: 5 + Math.min(4, worldIdx + (worldIndex >= 3 ? 1 : 0)),
            fireInterval: Math.max(1.72, 2.25 - worldIdx * 0.08 - (worldIndex - 1) * 0.09),
          };

      const waves = buildWavesForStage(pack, id, worldIndex);
      const star2 = 2200 + id * 180;
      const star3 = 3400 + id * 260;

      return {
        id,
        name,
        worldId: pack.worldId,
        worldIndex,
        bulletTier: pack.bulletTier,
        starThresholds: [1, star2, star3],
        waves,
        boss,
      };
    })
);

export const TOTAL_STAR_POP_LEVELS = STAR_POP_LEVELS.length;

export function getStarPopWorldTheme(worldId: StarPopWorldId): StarPopWorldTheme {
  return STAR_POP_WORLDS.find((w) => w.id === worldId) ?? STAR_POP_WORLDS[0];
}

export function getStarPopStageConfig(stageId: number): StarPopStageConfig {
  return STAR_POP_LEVELS.find((l) => l.id === stageId) ?? STAR_POP_LEVELS[0];
}
