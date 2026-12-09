import type {
  TurboBoostPadDef,
  TurboBossDef,
  TurboCoinDef,
  TurboGooDef,
  TurboGooVariant,
  TurboHazardDef,
  TurboHazardVariant,
  TurboLevelConfig,
  TurboOpenEdgeDef,
  TurboOpenEdgeSide,
  TurboPropDef,
  TurboPropKind,
  TurboRampDef,
  TurboTrackSpan,
  TurboTunnelDef,
  TurboWorldId,
  TurboWorldTheme,
} from './types';

/* ---------------------------------- Worlds ---------------------------------- */

export const TURBO_WORLDS: readonly TurboWorldTheme[] = [
  {
    id: 'sunny',
    name: 'Sunny Speedway',
    worldNumber: 1,
    emoji: '☀️',
    skyTop: '#5EC8FF',
    skyBottom: '#DFF6FF',
    fogColor: '#CFEFFF',
    fogNear: 90,
    fogFar: 420,
    groundColor: '#7BD65A',
    groundAccent: '#5DBB44',
    roadColor: '#5A5F73',
    roadStripe: '#FFFFFF',
    roadEdge: '#FFE14D',
    curbA: '#FF4D4D',
    curbB: '#FFFFFF',
    guardrailA: '#FF7EB6',
    guardrailB: '#4FC3F7',
    guardrailPost: '#FFFFFF',
    boostPadColor: '#FFB53D',
    rampColor: '#FFD23F',
    rampStripe: '#FF6B3D',
    tunnelStyle: 'rainbow',
    tunnelColors: ['#FF5A5A', '#FFA53D', '#FFE14D', '#4DDB7A', '#4DB8FF', '#9B6BFF'],
    sceneryKind: 'hills',
    sceneryColors: ['#5DBB44', '#FF6B6B', '#FFD23F', '#4DB8FF', '#FFFFFF'],
    ambientLight: 0xffffff,
    sunLight: 0xfff4d6,
    ambientIntensity: 0.75,
    sunIntensity: 1.15,
    glow: 0,
    cardBg: 'linear-gradient(180deg, #C9F1FF 0%, #8FDBFF 100%)',
    cardBorder: '#269CE0',
    cardInk: '#0D5E8C',
  },
  {
    id: 'beach',
    name: 'Beach Boardwalk',
    worldNumber: 2,
    emoji: '🏖️',
    skyTop: '#3DD6F5',
    skyBottom: '#E9FFFB',
    fogColor: '#C8F7F2',
    fogNear: 90,
    fogFar: 420,
    groundColor: '#2EC4C9',
    groundAccent: '#FFE3A3',
    roadColor: '#C98D52',
    roadStripe: '#FFF1D6',
    roadEdge: '#8C5A2B',
    curbA: '#FFFFFF',
    curbB: '#3DB7FF',
    guardrailA: '#FF9A44',
    guardrailB: '#FFFFFF',
    guardrailPost: '#8C5A2B',
    boostPadColor: '#3DF5C8',
    rampColor: '#FF9A44',
    rampStripe: '#FFFFFF',
    tunnelStyle: 'ocean',
    tunnelColors: ['#3DB7FF', '#3DF5C8', '#FFFFFF', '#FFE14D'],
    sceneryKind: 'beach',
    sceneryColors: ['#2E9E4F', '#8C5A2B', '#FFE3A3', '#FF5A5A', '#FFFFFF'],
    ambientLight: 0xffffff,
    sunLight: 0xfff0c8,
    ambientIntensity: 0.8,
    sunIntensity: 1.1,
    glow: 0,
    cardBg: 'linear-gradient(180deg, #D3FFF6 0%, #7FE8DE 100%)',
    cardBorder: '#16A9A0',
    cardInk: '#08605A',
  },
  {
    id: 'candy',
    name: 'Candy Highway',
    worldNumber: 3,
    emoji: '🍭',
    skyTop: '#FF9ECB',
    skyBottom: '#FFF0F7',
    fogColor: '#FFE0EF',
    fogNear: 80,
    fogFar: 400,
    groundColor: '#FFC4E1',
    groundAccent: '#B9F0FF',
    roadColor: '#8E5A8C',
    roadStripe: '#FFFFFF',
    roadEdge: '#FFD6A5',
    curbA: '#E8B26A',
    curbB: '#FFF1D6',
    guardrailA: '#FF5AA5',
    guardrailB: '#FFFFFF',
    guardrailPost: '#FFD6A5',
    boostPadColor: '#5CF2FF',
    rampColor: '#FF5AA5',
    rampStripe: '#FFFFFF',
    tunnelStyle: 'candy',
    tunnelColors: ['#FF5AA5', '#FFFFFF', '#5CF2FF', '#FFE14D'],
    sceneryKind: 'candy',
    sceneryColors: ['#FF5AA5', '#FFD23F', '#5CF2FF', '#8C5BFF', '#E8B26A'],
    ambientLight: 0xfff4fa,
    sunLight: 0xffe8f2,
    ambientIntensity: 0.85,
    sunIntensity: 1.0,
    glow: 0.15,
    cardBg: 'linear-gradient(180deg, #FFE6F3 0%, #FFB3D8 100%)',
    cardBorder: '#E04D8E',
    cardInk: '#8C1F55',
  },
  {
    id: 'neon',
    name: 'Neon Galaxy',
    worldNumber: 4,
    emoji: '🌌',
    skyTop: '#1B1446',
    skyBottom: '#4B2D8F',
    fogColor: '#2A1E66',
    fogNear: 70,
    fogFar: 360,
    groundColor: '#1E1850',
    groundAccent: '#3A2C8A',
    roadColor: '#26215C',
    roadStripe: '#5CF2FF',
    roadEdge: '#FF4DD8',
    curbA: '#5CF2FF',
    curbB: '#FF4DD8',
    guardrailA: '#5CF2FF',
    guardrailB: '#FF4DD8',
    guardrailPost: '#B8A6FF',
    boostPadColor: '#5CF2FF',
    rampColor: '#FF4DD8',
    rampStripe: '#5CF2FF',
    tunnelStyle: 'neon',
    tunnelColors: ['#5CF2FF', '#FF4DD8', '#B8A6FF', '#FFE14D'],
    sceneryKind: 'neon',
    sceneryColors: ['#5CF2FF', '#FF4DD8', '#FFE14D', '#B8A6FF', '#FFFFFF'],
    ambientLight: 0xb8a6ff,
    sunLight: 0xd8ccff,
    ambientIntensity: 0.7,
    sunIntensity: 0.8,
    glow: 1,
    cardBg: 'linear-gradient(180deg, #5A3FB0 0%, #2A1E66 100%)',
    cardBorder: '#8C5BFF',
    cardInk: '#F2ECFF',
  },
];

export function getTurboWorldTheme(worldId: TurboWorldId): TurboWorldTheme {
  return TURBO_WORLDS.find((w) => w.id === worldId) ?? TURBO_WORLDS[0];
}

/* ---------------------------------- Bosses ---------------------------------- */

export const TURBO_BOSSES: Record<TurboWorldId, TurboBossDef> = {
  sunny: {
    kind: 'monster_king',
    name: 'King Monster Truck',
    emoji: '👑',
    carId: 'monster-truck',
    paintId: 'lemon-yellow',
    dropKind: 'foam_cone',
  },
  beach: {
    kind: 'shark_buggy',
    name: 'Shark Buggy',
    emoji: '🦈',
    carId: 'classic',
    paintId: 'sky-blue',
    dropKind: 'rolling_ball',
  },
  candy: {
    kind: 'cupcake_dozer',
    name: 'Cupcake Dozer',
    emoji: '🧁',
    carId: 'ice-cream',
    paintId: 'bubblegum-pink',
    dropKind: 'goo_puddle',
  },
  neon: {
    kind: 'astro_rocket',
    name: 'Astro Rocket Boss',
    emoji: '🚀',
    carId: 'rocket',
    paintId: 'galaxy-purple',
    dropKind: 'star_ball',
  },
};

/* ---------------------------------- Builder ---------------------------------- */

/** Mirrors engine constants so airborne coin arcs line up with real jumps. */
const RAMP_LENGTH = 7;
const RAMP_HEIGHT = 1.4;
const RAMP_LAUNCH_VY = 8.5;
const ARC_GRAVITY = 24;
const ARC_SPEED = 42;

interface WorldFlavor {
  goo: TurboGooVariant;
  prop: TurboPropKind;
  gate: TurboHazardVariant;
  slider: TurboHazardVariant;
  roller: TurboHazardVariant;
}

const FLAVORS: Record<TurboWorldId, WorldFlavor> = {
  sunny: { goo: 'water', prop: 'foam_cone', gate: 'foam', slider: 'foam', roller: 'beach' },
  beach: { goo: 'water', prop: 'beach_ball', gate: 'foam', slider: 'foam', roller: 'beach' },
  candy: { goo: 'strawberry', prop: 'foam_cone', gate: 'candy', slider: 'candy', roller: 'candy' },
  neon: { goo: 'neon', prop: 'foam_cone', gate: 'neon', slider: 'neon', roller: 'star' },
};

class StageBuilder {
  readonly boostPads: TurboBoostPadDef[] = [];
  readonly ramps: TurboRampDef[] = [];
  readonly tunnels: TurboTunnelDef[] = [];
  readonly props: TurboPropDef[] = [];
  readonly goos: TurboGooDef[] = [];
  readonly hazards: TurboHazardDef[] = [];
  readonly openEdges: TurboOpenEdgeDef[] = [];
  readonly coinList: TurboCoinDef[] = [];
  private counter = 0;
  private readonly flavor: WorldFlavor;

  constructor(
    private readonly stageId: number,
    private readonly world: TurboWorldTheme
  ) {
    this.flavor = FLAVORS[world.id];
  }

  private nextId(tag: string): string {
    this.counter += 1;
    return `s${this.stageId}-${tag}${this.counter}`;
  }

  /** Straight coin line starting at s. */
  coins(s: number, count: number, u = 0, spacing = 5): this {
    for (let i = 0; i < count; i++) {
      this.coins_push(s + i * spacing, u, 0.9);
    }
    return this;
  }

  /** Coin line sweeping laterally from uFrom to uTo. */
  coinSweep(s: number, count: number, uFrom: number, uTo: number, spacing = 5): this {
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1);
      this.coins_push(s + i * spacing, uFrom + (uTo - uFrom) * t, 0.9);
    }
    return this;
  }

  private coins_push(s: number, u: number, h: number): void {
    this.coinList.push({ id: this.nextId('c'), s, u, h });
  }

  boost(s: number, u = 0, width = 3.8): this {
    this.boostPads.push({ id: this.nextId('b'), s, u, width, length: 4 });
    return this;
  }

  /** Jump ramp + 5 airborne coins along the expected flight arc. */
  ramp(s: number, u = 0, width = 4.6): this {
    this.ramps.push({
      id: this.nextId('r'),
      s,
      u,
      width,
      length: RAMP_LENGTH,
      height: RAMP_HEIGHT,
      launchVy: RAMP_LAUNCH_VY,
    });
    for (let i = 1; i <= 5; i++) {
      const t = i * 0.13;
      const h = RAMP_HEIGHT + RAMP_LAUNCH_VY * t - 0.5 * ARC_GRAVITY * t * t;
      this.coins_push(s + RAMP_LENGTH + ARC_SPEED * t, u, Math.max(0.9, h + 0.3));
    }
    return this;
  }

  tunnel(sStart: number, sEnd: number): this {
    this.tunnels.push({ id: this.nextId('t'), sStart, sEnd, style: this.world.tunnelStyle });
    return this;
  }

  props_(s: number, us: readonly number[], kind: TurboPropKind = this.flavor.prop): this {
    for (const u of us) {
      this.props.push({ id: this.nextId('p'), s, u, kind });
    }
    return this;
  }

  cones(s: number, ...us: number[]): this {
    return this.props_(s, us, 'foam_cone');
  }

  balls(s: number, ...us: number[]): this {
    return this.props_(s, us, 'beach_ball');
  }

  /** World-flavored bouncy props. */
  toys(s: number, ...us: number[]): this {
    return this.props_(s, us);
  }

  goo(s: number, u = 0, length = 7, width = 4): this {
    this.goos.push({ id: this.nextId('g'), s, u, length, width, variant: this.flavor.goo });
    return this;
  }

  gate(s: number, u = 0, size = 3.2, speed = 1.3, phase = 0): this {
    this.hazards.push({
      id: this.nextId('h'),
      kind: 'spin_gate',
      variant: this.flavor.gate,
      s,
      u,
      amplitude: 0,
      speed,
      phase,
      size,
    });
    return this;
  }

  slider(s: number, amplitude = 3.6, speed = 1.2, phase = 0, size = 1.6): this {
    this.hazards.push({
      id: this.nextId('h'),
      kind: 'slide_bumper',
      variant: this.flavor.slider,
      s,
      u: 0,
      amplitude,
      speed,
      phase,
      size,
    });
    return this;
  }

  roller(s: number, amplitude = 4.2, speed = 1.0, phase = 0, radius = 1.2): this {
    this.hazards.push({
      id: this.nextId('h'),
      kind: 'rolling_ball',
      variant: this.flavor.roller,
      s,
      u: 0,
      amplitude,
      speed,
      phase,
      size: radius,
    });
    return this;
  }

  /** Heavy chunky striped roadblock covering 1-2 lanes -> Cloud Rescue Respawn on hit. */
  roadblock(s: number, u = 0, halfWidth = 2.1): this {
    this.hazards.push({
      id: this.nextId('rb'),
      kind: 'roadblock',
      variant: this.flavor.slider,
      s,
      u,
      amplitude: 0,
      speed: 0,
      phase: 0,
      size: halfWidth,
    });
    return this;
  }

  /** Giant rhythmic overhead foam hammer -> Cloud Rescue Respawn when slammed. */
  hammer(s: number, u = 0, radius = 1.85, speed = 1.65, phase = 0): this {
    this.hazards.push({
      id: this.nextId('hm'),
      kind: 'smash_hammer',
      variant: this.flavor.gate,
      s,
      u,
      amplitude: 0,
      speed,
      phase,
      size: radius,
    });
    return this;
  }

  /** Guardrail-free bridge/cliff segment (active in Arcade & Pro; safe rails kept in Toddler). */
  openEdge(sStart: number, sEnd: number, side: TurboOpenEdgeSide = 'both'): this {
    this.openEdges.push({
      id: this.nextId('oe'),
      sStart,
      sEnd,
      side,
    });
    return this;
  }
}

/** Compact span helper: [length, turnDegrees(+right), rise, halfWidth?] */
type SpanTuple = readonly [number, number?, number?, number?];

function spans(list: readonly SpanTuple[]): TurboTrackSpan[] {
  return list.map(([length, turn = 0, rise = 0, halfWidth]) => {
    const span: TurboTrackSpan = { length, turn, rise };
    if (halfWidth !== undefined) span.halfWidth = halfWidth;
    return span;
  });
}

const WORLD_ORDER: readonly TurboWorldId[] = ['sunny', 'beach', 'candy', 'neon'];
const WORLD_AI_SCALE: Record<TurboWorldId, number> = {
  sunny: 1.005,
  beach: 1.02,
  candy: 1.035,
  neon: 1.05,
};
const WORLD_HALF_WIDTH: Record<TurboWorldId, number> = {
  sunny: 7.5,
  beach: 7.2,
  candy: 7,
  neon: 6.8,
};

function defineStage(
  id: number,
  name: string,
  track: readonly SpanTuple[],
  build: (b: StageBuilder) => void
): TurboLevelConfig {
  const worldIndex = Math.floor((id - 1) / 4) + 1;
  const stageInWorld = ((id - 1) % 4) + 1;
  const worldId = WORLD_ORDER[worldIndex - 1];
  const theme = getTurboWorldTheme(worldId);
  const isBoss = stageInWorld === 4;
  const b = new StageBuilder(id, theme);
  build(b);
  return {
    id,
    name,
    worldId,
    worldIndex,
    stageInWorld,
    isBoss,
    boss: isBoss ? TURBO_BOSSES[worldId] : null,
    halfWidth: WORLD_HALF_WIDTH[worldId],
    spans: spans(track),
    aiSpeedScale: WORLD_AI_SCALE[worldId] + (stageInWorld - 1) * 0.005,
    boostPads: b.boostPads,
    ramps: b.ramps,
    tunnels: b.tunnels,
    props: b.props,
    goos: b.goos,
    hazards: b.hazards,
    openEdges: b.openEdges,
    coins: b.coinList,
  };
}

/* ---------------------------------- World 1: Sunny Speedway ---------------------------------- */

const STAGE_1 = defineStage(
  1,
  'Sunny Start',
  [
    [80],
    [120],
    [100, 50],
    [80],
    [110, -60, 6],
    [90, 0, -6],
    [120, 45],
    [100, 0, 8],
    [120, -70],
    [80, 0, -8],
    [130, 60],
    [100],
    [110, -40],
    [120, 0, 4],
    [100, 35, -4],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(130)
      .roadblock(220, 2.4, 2.1)
      .coins(190, 5, -3)
      .goo(300, -2.8, 7, 3.8)
      .coins(280, 5, 3)
      .ramp(380)
      .cones(470, -4, 4)
      .roller(520, 4.0, 1.05)
      .coins(530, 5)
      .tunnel(600, 700)
      .coins(620, 6)
      .roadblock(720, -2.5, 2.1)
      .boost(760, 3)
      .coinSweep(820, 5, -3, 3)
      .slider(890, 3.6, 1.15)
      .cones(940, -2, 2)
      .ramp(990)
      .goo(1100, -2.8, 7, 3.8)
      .coins(1090, 5, 3)
      .boost(1170)
      .roadblock(1260, 0, 2.0)
      .coins(1240, 5, -3.5)
      .roller(1340, 4.2, 1.15, 1.2)
      .coins(1370, 5, 3)
      .ramp(1440)
      .coins(1540, 5)
      .boost(1600)
);

const STAGE_2 = defineStage(
  2,
  'Balloon Bends',
  [
    [80],
    [100],
    [90, 55],
    [70],
    [100, -70, 5],
    [80, 0, -5],
    [110, 60],
    [90],
    [100, -55, 6],
    [80],
    [110, 70, -6],
    [90],
    [120, -60],
    [80, 0, 5],
    [100, 40, -5],
    [90, -30],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .coinSweep(130, 5, 0, 4)
      .roadblock(185, -2.4, 2.1)
      .boost(220, 3)
      .slider(285, 3.8, 1.2)
      .coins(310, 5, -3)
      .ramp(400, -2)
      .goo(495, -2.8, 7, 3.8)
      .coins(500, 5, 2.5)
      .tunnel(560, 680)
      .coinSweep(580, 6, 3, -3)
      .boost(700)
      .roadblock(775, 2.4, 2.2)
      .roller(835, 4.2, 1.15, 0.8)
      .coins(820, 5, -3)
      .ramp(910, 2)
      .gate(1020, 0, 3.0, 1.2)
      .coins(1010, 5, -3.5)
      .boost(1090, -3)
      .roadblock(1155, -2.2, 2.1)
      .coinSweep(1200, 6, -3, 3)
      .goo(1265, 2.8, 7, 3.8)
      .ramp(1320)
      .slider(1425, 3.8, 1.25, 1.4)
      .coins(1420, 5, 3)
      .roadblock(1495, 0, 2.1)
      .boost(1560, -3)
      .coins(1600, 5)
);

const STAGE_3 = defineStage(
  3,
  'Rainbow Loops',
  [
    [80],
    [110, 0, 4],
    [100, 65],
    [90, 0, -4],
    [110, -75],
    [80],
    [100, 60, 7],
    [100, 0, -7],
    [120, -65],
    [90],
    [100, 75],
    [110, 0, 6],
    [100, -50, -6],
    [90],
    [120, 55],
    [80, -30],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(120)
      .tunnel(180, 300)
      .roadblock(250, -2.4, 2.1)
      .coins(200, 6, 2.5)
      .roller(345, 4.2, 1.15)
      .coinSweep(380, 5, -4, 4)
      .ramp(470)
      .goo(565, -2.8, 7, 3.8)
      .boost(570, 3)
      .roadblock(640, 2.6, 2.2)
      .coins(620, 5, -3)
      .gate(720, 0, 3.1, 1.25)
      .coins(750, 5, 3.5)
      .tunnel(820, 960)
      .slider(890, 3.8, 1.2, 0.5)
      .coinSweep(840, 6, 3, -3)
      .boost(990)
      .ramp(1060, -2)
      .roadblock(1165, -2.2, 2.1)
      .roller(1225, 4.4, 1.2, 1.8)
      .coins(1200, 5, 3)
      .boost(1280, -3)
      .goo(1280, 3, 7, 3.6)
      .ramp(1360, 2)
      .gate(1465, 0, 3.1, 1.3, 1.1)
      .coins(1460, 5, -3.5)
      .roadblock(1540, 2.4, 2.1)
      .coins(1580, 5, -2.5)
);

const STAGE_4 = defineStage(
  4,
  'King of the Hill',
  [
    [90],
    [110],
    [100, 45, 6],
    [90, 0, -6],
    [110, -65],
    [100, 0, 8],
    [110, 70, -8],
    [80],
    [120, -60],
    [100, 0, 6],
    [110, 55, -6],
    [90],
    [120, -50],
    [100, 40],
    [130],
    [60],
  ],
  (b) =>
    b
      .coins(70, 5)
      .boost(140)
      .roadblock(215, -2.4, 2.2)
      .coins(200, 5, 3)
      .ramp(290)
      .roller(390, 4.2, 1.15)
      .goo(440, 2.8, 7, 3.8)
      .coinSweep(430, 5, -3, 3)
      .tunnel(520, 640)
      .roadblock(590, 2.4, 2.1)
      .coins(540, 6, -2.5)
      .boost(680, -3)
      .slider(750, 3.8, 1.25, 0.7)
      .coins(740, 5, 3)
      .ramp(830)
      .gate(935, 0, 3.1, 1.25)
      .coins(970, 5, -3.5)
      .boost(1050)
      .roadblock(1125, -2.5, 2.1)
      .coinSweep(1110, 6, 3, -3)
      .ramp(1220)
      .goo(1320, -2.8, 7, 3.8)
      .roller(1370, 4.4, 1.25, 1.5)
      .coins(1360, 5, 3)
      .roadblock(1425, 0, 2.1)
      .boost(1465, -3)
      .coins(1500, 5, 3)
);

/* ---------------------------------- World 2: Beach Boardwalk ---------------------------------- */

const STAGE_5 = defineStage(
  5,
  'Seashell Shore',
  [
    [80],
    [110],
    [100, -55],
    [90],
    [110, 65, 4],
    [90, 0, -4],
    [120, -60],
    [90],
    [100, 70],
    [100, 0, 5],
    [110, -55, -5],
    [90],
    [120, 50],
    [100],
    [110, -40],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(130)
      .roadblock(205, 2.4, 2.1)
      .coins(190, 5, -3)
      .roller(275, 4.2, 1.15)
      .hammer(345, -2.0, 1.8, 1.55, 0)
      .coins(320, 5, 3)
      .ramp(400)
      .goo(500, -3)
      .coins(500, 5, 3)
      .tunnel(580, 700)
      .roadblock(650, -2.3, 2.1)
      .coins(600, 6, 2.5)
      .openEdge(735, 815, 'both')
      .boost(790)
      .roller(870, 4.4, 1.2, 1.5)
      .coinSweep(910, 5, -3, 3)
      .ramp(1000, 2)
      .goo(1100, 3)
      .hammer(1145, -2.2, 1.85, 1.65, 1.2)
      .coins(1100, 5, -3)
      .boost(1180, 2.5)
      .roadblock(1255, 0, 2.1)
      .coins(1290, 5, 3)
      .roller(1370, 4.2, 1.25, 0.5)
      .ramp(1440)
      .roadblock(1535, -2.4, 2.1)
      .coins(1540, 5, 3)
      .boost(1600)
);

const STAGE_6 = defineStage(
  6,
  'Palm Tree Run',
  [
    [80],
    [100, 0, 3],
    [100, 60],
    [80, 0, -3],
    [110, -70],
    [90],
    [110, 55, 6],
    [100, 0, -6],
    [120, -70],
    [80],
    [110, 65],
    [100, 0, 4],
    [100, -50, -4],
    [90],
    [110, 45],
    [90, -25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .roller(140, 4.2, 1.15)
      .roadblock(190, -2.5, 2.1)
      .boost(200, 3)
      .hammer(275, 2.2, 1.85, 1.6, 0.4)
      .coins(250, 5, -3)
      .goo(330, 0, 7, 4.4)
      .coinSweep(330, 5, -4.5, -4.5)
      .ramp(420, -2)
      .openEdge(510, 590, 'right')
      .roadblock(545, -2.2, 2.0)
      .coins(560, 5, 2.5)
      .tunnel(640, 780)
      .hammer(715, 0, 1.85, 1.7, 1.6)
      .coinSweep(660, 6, -3, 3)
      .roller(820, 4.4, 1.25, 1)
      .boost(880)
      .roadblock(940, 2.5, 2.1)
      .coins(930, 5, -3)
      .ramp(1010, 2)
      .goo(1110, -3)
      .coins(1110, 5, 3)
      .openEdge(1175, 1255, 'both')
      .slider(1210, 3.6, 1.25)
      .boost(1260)
      .roller(1340, 4.4, 1.25, 2)
      .hammer(1410, -2.0, 1.85, 1.7, 0.8)
      .coinSweep(1390, 5, 3, -3)
      .ramp(1480)
      .roadblock(1565, -2.2, 2.0)
      .coins(1580, 5, 2.5)
);

const STAGE_7 = defineStage(
  7,
  'Splashy Pier',
  [
    [80],
    [110],
    [100, -65, 5],
    [90, 0, -5],
    [110, 70],
    [90],
    [100, -60],
    [110, 0, 7],
    [110, 65, -7],
    [80],
    [120, -70],
    [100],
    [100, 55, 5],
    [90, 0, -5],
    [110, -45],
    [80, 25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(120)
      .goo(190, 3)
      .roadblock(215, -2.5, 2.1)
      .coins(190, 5, -3)
      .roller(275, 4.4, 1.2)
      .ramp(340)
      .openEdge(440, 520, 'both')
      .hammer(475, -2.0, 1.85, 1.7, 0.5)
      .coins(480, 5, 2.5)
      .tunnel(560, 700)
      .roadblock(630, 2.2, 2.1)
      .coins(580, 6, -2.5)
      .goo(720, -3)
      .boost(720, 3)
      .roller(800, 4.4, 1.3, 2)
      .hammer(865, 2.0, 1.85, 1.75, 1.4)
      .coinSweep(850, 5, -3, 3)
      .ramp(940, -2)
      .goo(1040, 2)
      .roadblock(1075, -2.4, 2.1)
      .coins(1040, 5, -3)
      .roller(1130, 4.6, 1.3, 0.5)
      .boost(1180)
      .openEdge(1240, 1320, 'left')
      .gate(1280, 0, 3.0, 1.3)
      .coins(1300, 5)
      .ramp(1390, 2)
      .goo(1490, -3)
      .hammer(1525, 0, 1.9, 1.8, 0.2)
      .coins(1490, 5, 3)
      .boost(1570)
);

const STAGE_8 = defineStage(
  8,
  'Shark Bay Showdown',
  [
    [90],
    [110],
    [100, 50, 4],
    [90, 0, -4],
    [110, -65],
    [100],
    [110, 60, 6],
    [90, 0, -6],
    [120, -55],
    [100],
    [110, 65],
    [100, 0, 5],
    [100, -45, -5],
    [100, 30],
    [130],
    [60],
  ],
  (b) =>
    b
      .coins(70, 5)
      .boost(140)
      .roller(210, 4.2, 1.15)
      .roadblock(265, -2.4, 2.1)
      .coins(250, 5, 3)
      .ramp(330)
      .goo(430, -3)
      .hammer(475, 2.2, 1.85, 1.7, 0.3)
      .coins(430, 5, 3)
      .tunnel(510, 640)
      .roadblock(580, 0, 2.0)
      .coins(530, 6, -3)
      .openEdge(665, 740, 'both')
      .boost(720)
      .slider(790, 3.8, 1.25)
      .coinSweep(780, 5, 3, -3)
      .ramp(870)
      .roller(970, 4.4, 1.25, 1)
      .roadblock(1030, 2.5, 2.1)
      .coins(1010, 5, -3)
      .boost(1090)
      .goo(1160, 3)
      .hammer(1200, -2.0, 1.85, 1.8, 1.1)
      .coins(1160, 5, -3)
      .ramp(1250)
      .roadblock(1360, -2.2, 2.1)
      .roller(1415, 4.2, 1.3, 0.6)
      .coins(1390, 5, 3)
      .boost(1460)
      .coins(1500, 5)
);

/* ---------------------------------- World 3: Candy Highway ---------------------------------- */

const STAGE_9 = defineStage(
  9,
  'Lollipop Lane',
  [
    [80],
    [110],
    [100, 60],
    [90, 0, 5],
    [110, -70, -5],
    [90],
    [110, 65],
    [100, 0, 6],
    [110, -60, -6],
    [80],
    [120, 70],
    [100],
    [110, -55, 4],
    [90, 0, -4],
    [110, 40],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(130)
      .roadblock(190, 2.4, 2.1)
      .gate(240, 0, 3.1, 1.3)
      .coins(260, 5, -4)
      .ramp(340)
      .goo(440, 3)
      .hammer(475, -2.2, 1.85, 1.75, 0)
      .coins(440, 5, -3)
      .tunnel(520, 660)
      .roadblock(595, -2.4, 2.1)
      .coins(540, 6, 2.5)
      .openEdge(680, 755, 'both')
      .boost(740)
      .gate(820, 0, 3.2, 1.35, 1)
      .coinSweep(860, 5, -4, 4)
      .roller(950, 4.2, 1.25)
      .ramp(1010, 2)
      .goo(1110, -3)
      .roadblock(1150, 2.3, 2.1)
      .coins(1110, 5, 3)
      .boost(1190)
      .gate(1270, 0, 3.2, 1.4, 2)
      .hammer(1335, 2.0, 1.85, 1.8, 1.3)
      .coins(1310, 5, -3.5)
      .ramp(1400)
      .roadblock(1505, -2.2, 2.1)
      .roadblock(1555, 2.4, 2.1)
      .coins(1540, 5, -2.5)
      .boost(1600)
);

const STAGE_10 = defineStage(
  10,
  'Gumdrop Gulch',
  [
    [80],
    [100, 0, 4],
    [100, -60],
    [80, 0, -4],
    [110, 70],
    [90],
    [100, -65, 6],
    [100, 0, -6],
    [120, 70],
    [80],
    [110, -60],
    [100, 0, 5],
    [100, 55, -5],
    [90],
    [110, -45],
    [90, 25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .gate(140, 0, 3.1, 1.3)
      .roadblock(190, -2.4, 2.1)
      .boost(200, 3)
      .goo(260, -3)
      .hammer(300, 2.0, 1.85, 1.8, 0.5)
      .coins(260, 5, 3)
      .ramp(340, -2)
      .roller(440, 4.4, 1.25)
      .roadblock(495, 2.3, 2.1)
      .coins(480, 5, -3)
      .tunnel(560, 700)
      .slider(635, 3.8, 1.3)
      .coinSweep(580, 6, -3, 3)
      .gate(740, 0, 3.2, 1.4, 1)
      .boost(800)
      .openEdge(840, 920, 'both')
      .goo(870, 3)
      .coins(870, 5, -3)
      .ramp(950, 2)
      .hammer(1055, -2.0, 1.85, 1.85, 1.1)
      .hammer(1105, 2.0, 1.85, 1.85, 2.6)
      .coins(1090, 5, -3)
      .gate(1170, 0, 3.2, 1.45, 2)
      .boost(1230)
      .roller(1310, 4.4, 1.3, 1)
      .roadblock(1380, -2.3, 2.1)
      .coinSweep(1360, 5, 3, -3)
      .ramp(1450)
      .goo(1550, 0, 6, 3.6)
      .roadblock(1585, -2.4, 2.0)
      .coins(1550, 5, 4.5)
      .boost(1610)
);

const STAGE_11 = defineStage(
  11,
  'Cotton Candy Climb',
  [
    [80],
    [110, 0, 6],
    [100, 65],
    [100, 0, -6],
    [110, -70],
    [90],
    [110, 60, 8],
    [100, 0, -8],
    [110, -70],
    [80],
    [120, 65],
    [100, 0, 6],
    [100, -55, -6],
    [90],
    [110, 50],
    [80, -25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(120)
      .gate(200, -2, 3.1, 1.35)
      .roadblock(265, 2.4, 2.1)
      .coins(240, 5, -3)
      .goo(320, -3)
      .hammer(355, 0, 1.9, 1.85, 0.2)
      .ramp(390, 2)
      .tunnel(490, 640)
      .roadblock(565, -2.3, 2.1)
      .coins(510, 6, 2.5)
      .roller(670, 4.4, 1.3)
      .boost(730)
      .openEdge(765, 845, 'both')
      .gate(805, 2, 3.1, 1.4, 1)
      .coins(840, 5, -3)
      .goo(920, 3)
      .roadblock(950, -2.2, 2.1)
      .ramp(990, -2)
      .hammer(1095, -2.2, 1.9, 1.9, 0.7)
      .slider(1155, 3.8, 1.35)
      .coinSweep(1130, 5, -3, 3)
      .gate(1220, 0, 3.4, 1.45, 2)
      .boost(1280)
      .openEdge(1315, 1390, 'right')
      .roller(1350, 4.6, 1.35, 0.5)
      .ramp(1420)
      .goo(1520, -3)
      .roadblock(1555, 2.2, 2.1)
      .coins(1520, 5, 3)
      .boost(1590)
);

const STAGE_12 = defineStage(
  12,
  'Cupcake Kingdom',
  [
    [90],
    [110],
    [100, -50, 5],
    [90, 0, -5],
    [110, 65],
    [100],
    [110, -60, 6],
    [90, 0, -6],
    [120, 55],
    [100],
    [110, -65],
    [100, 0, 5],
    [100, 45, -5],
    [100, -30],
    [130],
    [60],
  ],
  (b) =>
    b
      .coins(70, 5)
      .boost(140)
      .gate(210, 0, 3.1, 1.3)
      .roadblock(275, 2.4, 2.1)
      .coins(250, 5, -3.5)
      .ramp(330)
      .goo(430, 3)
      .hammer(475, -2.0, 1.9, 1.85, 0.4)
      .coins(430, 5, -3)
      .tunnel(510, 640)
      .roadblock(580, -2.2, 2.1)
      .coins(530, 6, 2.5)
      .roller(670, 4.4, 1.3)
      .boost(720)
      .openEdge(755, 830, 'both')
      .slider(795, 3.8, 1.35)
      .coinSweep(780, 5, -3, 3)
      .ramp(870)
      .gate(970, 0, 3.3, 1.4, 1)
      .roadblock(1035, -2.4, 2.1)
      .coins(1010, 5, 3.5)
      .boost(1090)
      .goo(1160, -3)
      .hammer(1205, 2.2, 1.9, 1.9, 1.5)
      .coins(1160, 5, 3)
      .ramp(1250)
      .roadblock(1355, 0, 2.1)
      .roller(1415, 4.4, 1.35, 1.1)
      .coins(1390, 5, -3)
      .boost(1460)
      .coins(1500, 5)
);

/* ---------------------------------- World 4: Neon Galaxy ---------------------------------- */

const STAGE_13 = defineStage(
  13,
  'Starlight Strip',
  [
    [80],
    [110],
    [100, 60],
    [90, 0, 5],
    [110, -70, -5],
    [90],
    [110, 65],
    [100, 0, 6],
    [110, -60, -6],
    [80],
    [120, 70],
    [100],
    [110, -55, 4],
    [90, 0, -4],
    [110, 40],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(120)
      .slider(200, 3.8, 1.3)
      .roadblock(260, 2.4, 2.1)
      .coins(240, 5, -3)
      .ramp(320)
      .tunnel(420, 620)
      .hammer(495, -2.0, 1.9, 1.85, 0)
      .coins(440, 6, 2.5)
      .goo(560, 3)
      .roadblock(600, -2.2, 2.1)
      .gate(660, 0, 3.2, 1.4)
      .boost(720, -3)
      .openEdge(755, 830, 'both')
      .coins(760, 5, 3)
      .roller(840, 4.4, 1.35)
      .ramp(910)
      .slider(1010, 3.8, 1.35, 1)
      .hammer(1075, 2.0, 1.9, 1.9, 1.2)
      .coinSweep(1050, 5, 3, -3)
      .boost(1130)
      .goo(1200, -3)
      .roadblock(1240, 2.3, 2.1)
      .coins(1200, 5, 3)
      .gate(1290, 0, 3.3, 1.45, 1)
      .ramp(1360)
      .openEdge(1450, 1525, 'both')
      .roadblock(1480, -2.1, 2.0)
      .coins(1500, 5, 2.5)
      .boost(1580)
);

const STAGE_14 = defineStage(
  14,
  'Comet Corkscrew',
  [
    [80],
    [100, 0, 5],
    [100, -65],
    [80, 0, -5],
    [110, 75],
    [90],
    [100, -70, 7],
    [100, 0, -7],
    [120, 70],
    [80],
    [110, -65],
    [100, 0, 5],
    [100, 60, -5],
    [90],
    [110, -45],
    [90, 25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .slider(140, 3.8, 1.3)
      .roadblock(190, -2.4, 2.1)
      .boost(200, 3)
      .goo(260, -3)
      .hammer(300, 2.0, 1.9, 1.9, 0.3)
      .coins(260, 5, 3)
      .ramp(340, -2)
      .tunnel(440, 640)
      .roller(470, 4.4, 1.3)
      .roadblock(540, 2.2, 2.1)
      .coinSweep(510, 6, -3, 3)
      .gate(600, 0, 3.3, 1.45, 1)
      .boost(680)
      .openEdge(715, 795, 'both')
      .slider(760, 4.0, 1.4, 2)
      .coins(800, 5, -3)
      .ramp(880, 2)
      .goo(980, 3)
      .hammer(1020, -2.0, 1.9, 1.95, 1.0)
      .coins(980, 5, -3)
      .gate(1070, 0, 3.3, 1.5, 2)
      .boost(1130)
      .roller(1210, 4.4, 1.35, 1)
      .roadblock(1285, -2.3, 2.1)
      .coinSweep(1260, 5, 3, -3)
      .slider(1340, 4.0, 1.45, 0.5)
      .ramp(1410)
      .openEdge(1495, 1565, 'left')
      .hammer(1525, 2.0, 1.9, 1.95, 0.6)
      .coins(1510, 5, -2.5)
      .boost(1590)
);

const STAGE_15 = defineStage(
  15,
  'Nebula Twister',
  [
    [80],
    [110, 0, 6],
    [100, 70],
    [100, 0, -6],
    [110, -75],
    [90],
    [110, 65, 8],
    [100, 0, -8],
    [110, -70],
    [80],
    [120, 70],
    [100, 0, 6],
    [100, -60, -6],
    [90],
    [110, 50],
    [80, -25],
    [120],
    [60],
  ],
  (b) =>
    b
      .coins(60, 5)
      .boost(120)
      .gate(190, -2, 3.2, 1.4)
      .slider(250, 3.8, 1.35, 1)
      .roadblock(310, -2.3, 2.1)
      .coins(290, 5, 3)
      .ramp(370, 2)
      .tunnel(460, 700)
      .hammer(515, 2.0, 1.9, 1.95, 0)
      .coins(480, 6, -2.5)
      .goo(570, -3)
      .roadblock(605, 2.2, 2.1)
      .roller(655, 4.4, 1.35)
      .boost(720)
      .openEdge(750, 835, 'both')
      .gate(795, 2, 3.2, 1.45, 1)
      .coins(830, 5, -3)
      .slider(910, 4.0, 1.45, 2)
      .ramp(980, -2)
      .goo(1080, 3)
      .hammer(1120, -2.0, 1.9, 2.0, 1.2)
      .coins(1080, 5, -3)
      .gate(1170, 0, 3.4, 1.5, 2)
      .boost(1230)
      .openEdge(1265, 1345, 'both')
      .roller(1305, 4.6, 1.4, 0.5)
      .roadblock(1370, 0, 2.0)
      .coinSweep(1340, 5, -3, 3)
      .ramp(1420)
      .slider(1520, 4.0, 1.45, 1)
      .hammer(1565, -2.0, 1.9, 2.0, 0.4)
      .coins(1550, 5, 3)
      .boost(1610)
);

const STAGE_16 = defineStage(
  16,
  'Astro Grand Prix',
  [
    [90],
    [110],
    [100, 55, 5],
    [90, 0, -5],
    [110, -70],
    [100],
    [110, 65, 6],
    [90, 0, -6],
    [120, -60],
    [100],
    [110, 70],
    [100, 0, 5],
    [100, -50, -5],
    [100, 30],
    [130],
    [60],
  ],
  (b) =>
    b
      .coins(70, 5)
      .boost(140)
      .slider(210, 3.8, 1.35)
      .roadblock(275, -2.3, 2.1)
      .coins(250, 5, 3)
      .ramp(330)
      .tunnel(430, 660)
      .hammer(500, 2.0, 1.9, 1.95, 0.2)
      .coins(450, 6, -2.5)
      .goo(560, -3)
      .roadblock(600, 2.2, 2.1)
      .gate(645, 0, 3.2, 1.4, 1)
      .boost(700)
      .openEdge(735, 815, 'both')
      .coinSweep(760, 5, 3, -3)
      .ramp(850)
      .roller(950, 4.4, 1.35)
      .hammer(1015, -2.0, 1.9, 2.0, 1.1)
      .coins(990, 5, 3)
      .boost(1070)
      .slider(1140, 3.8, 1.4, 2)
      .roadblock(1195, -2.2, 2.1)
      .coins(1180, 5, 3)
      .ramp(1250)
      .openEdge(1320, 1395, 'both')
      .gate(1355, 0, 3.3, 1.45, 2)
      .roadblock(1420, 2.2, 2.1)
      .coins(1390, 5, -3.5)
      .boost(1460)
      .coins(1500, 5)
);

export const TURBO_LEVELS: readonly TurboLevelConfig[] = [
  STAGE_1,
  STAGE_2,
  STAGE_3,
  STAGE_4,
  STAGE_5,
  STAGE_6,
  STAGE_7,
  STAGE_8,
  STAGE_9,
  STAGE_10,
  STAGE_11,
  STAGE_12,
  STAGE_13,
  STAGE_14,
  STAGE_15,
  STAGE_16,
];

export const TOTAL_TURBO_LEVELS = TURBO_LEVELS.length;

export function getTurboLevel(stageId: number): TurboLevelConfig {
  return TURBO_LEVELS.find((l) => l.id === stageId) ?? TURBO_LEVELS[0];
}

/** Stage ids for a world number (1..4). */
export function getTurboWorldStageIds(worldNumber: number): number[] {
  const start = (Math.max(1, Math.min(4, Math.floor(worldNumber))) - 1) * 4 + 1;
  return [start, start + 1, start + 2, start + 3];
}
