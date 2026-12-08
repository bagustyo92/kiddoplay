import type {
  BonusGateDef,
  BoostPadDef,
  BouncePadDef,
  CoinDef,
  CoinKind,
  FoamBlockDef,
  RollLevelConfig,
  RollWorldId,
  RollWorldTheme,
  SidePusherDef,
  SmashingHammerDef,
  SpikeStripDef,
  SpinningSweeperDef,
  SwingPillowDef,
  TrackSegment,
} from './types';

export const ROLL_WORLDS: readonly RollWorldTheme[] = [
  {
    id: 'sky',
    name: 'Sky Playground',
    worldNumber: 1,
    skyTop: '#64C8FF',
    skyBottom: '#DDF6FF',
    fogColor: '#CBEFFF',
    trackMain: '#FFE28A',
    trackStripe: '#FFF6D1',
    trackTrim: '#F5A623',
    guardColorLeft: '#FF7EB6',
    guardColorRight: '#4FC3F7',
    cardBg: 'linear-gradient(180deg, #C7F2FF 0%, #89DCFF 100%)',
    cardBorder: '#269CE0',
    cardInk: '#0D5E8C',
    ambientLight: 0xffffff,
    sunLight: 0xfff8dc,
    decorKind: 'clouds',
  },
  {
    id: 'candy',
    name: 'Candy Kingdom',
    worldNumber: 2,
    skyTop: '#FF9ECB',
    skyBottom: '#FFF0F6',
    fogColor: '#FFE0EF',
    trackMain: '#FFF1C9',
    trackStripe: '#FFD6E7',
    trackTrim: '#FF7EB6',
    guardColorLeft: '#7EE09B',
    guardColorRight: '#FFD93D',
    cardBg: 'linear-gradient(180deg, #FFE2F0 0%, #FFB5D8 100%)',
    cardBorder: '#D94B8C',
    cardInk: '#8A1C52',
    ambientLight: 0xfff5fa,
    sunLight: 0xfff0cc,
    decorKind: 'candy',
  },
  {
    id: 'ocean',
    name: 'Ocean Boardwalk',
    worldNumber: 3,
    skyTop: '#48CAE4',
    skyBottom: '#CAF0F8',
    fogColor: '#B8ECFA',
    trackMain: '#F6C28B',
    trackStripe: '#FDE2BE',
    trackTrim: '#D98A42',
    guardColorLeft: '#FF6B6B',
    guardColorRight: '#48BFE3',
    cardBg: 'linear-gradient(180deg, #C4F5FA 0%, #7BDFF2 100%)',
    cardBorder: '#1598B5',
    cardInk: '#0B5C70',
    ambientLight: 0xf4fcff,
    sunLight: 0xfff7d6,
    decorKind: 'islands',
  },
  {
    id: 'galaxy',
    name: 'Starry Galaxy',
    worldNumber: 4,
    skyTop: '#2D246B',
    skyBottom: '#6D54B5',
    fogColor: '#4B398C',
    trackMain: '#8A7CE8',
    trackStripe: '#B8AEFF',
    trackTrim: '#FFD93D',
    guardColorLeft: '#FF7EB6',
    guardColorRight: '#72EFDD',
    cardBg: 'linear-gradient(180deg, #9B8BF4 0%, #5F4BB6 100%)',
    cardBorder: '#43328E',
    cardInk: '#3A2B7E',
    ambientLight: 0xd9d2ff,
    sunLight: 0xfff2b2,
    decorKind: 'stars',
  },
  {
    id: 'frost',
    name: 'Frosty Peaks',
    worldNumber: 5,
    skyTop: '#4EA8DE',
    skyBottom: '#E0F7FF',
    fogColor: '#D4F3FF',
    trackMain: '#B9EEFF',
    trackStripe: '#E8FAFF',
    trackTrim: '#38BDF8',
    guardColorLeft: '#FFFFFF',
    guardColorRight: '#7DD3FC',
    cardBg: 'linear-gradient(180deg, #E2F8FF 0%, #9EE4FF 100%)',
    cardBorder: '#0284C7',
    cardInk: '#075985',
    ambientLight: 0xf0fbff,
    sunLight: 0xffffff,
    decorKind: 'frost',
  },
  {
    id: 'lava',
    name: 'Lava Toybox',
    worldNumber: 6,
    skyTop: '#5C1E3C',
    skyBottom: '#FF7B4A',
    fogColor: '#D95B43',
    trackMain: '#5C4B5E',
    trackStripe: '#7A647D',
    trackTrim: '#FF922B',
    guardColorLeft: '#FFD93D',
    guardColorRight: '#FF595E',
    cardBg: 'linear-gradient(180deg, #FF9E6D 0%, #E04F5F 100%)',
    cardBorder: '#9B2226',
    cardInk: '#8F1D24',
    ambientLight: 0xffe8d6,
    sunLight: 0xffd199,
    decorKind: 'lava',
  },
] as const;

export function getRollWorldTheme(worldId: RollWorldId): RollWorldTheme {
  return ROLL_WORLDS.find((w) => w.id === worldId) ?? ROLL_WORLDS[0];
}

// ---------------------------------------------------------------------------
// Clean Course Builder supporting all 5 new terrains & 4 new hazard types
// ---------------------------------------------------------------------------

const FOAM_COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#FF8FAB', '#C77DFF'];

class CourseBuilder {
  segments: TrackSegment[] = [];
  boostPads: BoostPadDef[] = [];
  bouncePads: BouncePadDef[] = [];
  swingPillows: SwingPillowDef[] = [];
  hammers: SmashingHammerDef[] = [];
  spikes: SpikeStripDef[] = [];
  sweepers: SpinningSweeperDef[] = [];
  pushers: SidePusherDef[] = [];
  foamBlocks: FoamBlockDef[] = [];
  coins: CoinDef[] = [];
  bonusGates: BonusGateDef[] = [];

  private curZ = 0;
  private curX = 0;
  private curY = 0;
  private seq = 0;

  private uid(prefix: string): string {
    this.seq += 1;
    return `${prefix}_${this.seq}`;
  }

  start(length = 14, width = 9.4, guard = true): this {
    this.segments.push({
      id: this.uid('seg'),
      kind: 'start',
      zStart: 0,
      zEnd: length,
      xStart: 0,
      xEnd: 0,
      yStart: 0,
      yEnd: 0,
      widthStart: width,
      widthEnd: width,
      curveType: 'linear',
      guardLeft: guard,
      guardRight: guard,
    });
    this.curZ = length;
    this.curX = 0;
    this.curY = 0;
    return this;
  }

  seg(opts: {
    len: number;
    dx?: number;
    dy?: number;
    w?: number;
    wEnd?: number;
    curve?: 'linear' | 'smooth';
    guard?: boolean | 'left' | 'right' | 'none';
    kind?: 'normal' | 'halfpipe' | 'ice' | 'beam' | 'crumble';
    pipeDepth?: number;
    tiltSlope?: number;
    icy?: boolean;
  }): this {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    const x0 = this.curX;
    const x1 = x0 + (opts.dx ?? 0);
    const y0 = this.curY;
    const y1 = y0 + (opts.dy ?? 0);
    const w0 = opts.w ?? (opts.kind === 'beam' ? 2.75 : 8.0);
    const w1 = opts.wEnd ?? w0;
    const guardMode = opts.guard ?? (opts.kind === 'beam' || opts.kind === 'crumble' ? 'none' : true);
    const guardLeft = guardMode === true || guardMode === 'left';
    const guardRight = guardMode === true || guardMode === 'right';

    this.segments.push({
      id: this.uid('seg'),
      kind: opts.kind ?? 'normal',
      zStart: z0,
      zEnd: z1,
      xStart: x0,
      xEnd: x1,
      yStart: y0,
      yEnd: y1,
      widthStart: w0,
      widthEnd: w1,
      curveType: opts.curve ?? (opts.dx ? 'smooth' : 'linear'),
      guardLeft,
      guardRight,
      pipeDepth: opts.pipeDepth,
      tiltSlope: opts.tiltSlope,
      icy: opts.icy,
    });

    this.curZ = z1;
    this.curX = x1;
    this.curY = y1;
    return this;
  }

  /** Narrow open balance beam! */
  beam(len: number, opts?: { dx?: number; dy?: number; w?: number; icy?: boolean }): this {
    return this.seg({
      len,
      dx: opts?.dx,
      dy: opts?.dy,
      w: opts?.w ?? 2.8,
      kind: 'beam',
      guard: 'none',
      icy: opts?.icy,
    });
  }

  /** Slippery ice stretch (can also be tilted!) */
  ice(len: number, opts?: { dx?: number; dy?: number; w?: number; guard?: boolean | 'none'; tiltSlope?: number }): this {
    return this.seg({
      len,
      dx: opts?.dx,
      dy: opts?.dy,
      w: opts?.w ?? 8.2,
      kind: 'ice',
      guard: opts?.guard ?? 'none',
      tiltSlope: opts?.tiltSlope,
    });
  }

  /** Crumbling tile bridge that shakes & falls shortly after stepped on! */
  crumble(len: number, opts?: { w?: number; dy?: number }): this {
    return this.seg({
      len,
      dy: opts?.dy,
      w: opts?.w ?? 5.6,
      kind: 'crumble',
      guard: 'none',
    });
  }

  gap(len: number, dy = 0, dx = 0): this {
    this.curZ += len;
    this.curY += dy;
    this.curX += dx;
    return this;
  }

  /** Side-by-side split bridges (can give left & right different widths!) */
  splitBridges(opts: {
    len: number;
    spread: number;
    leftWidth: number;
    rightWidth?: number;
    dy?: number;
    guardOuter?: boolean;
    leftKind?: 'normal' | 'beam' | 'ice';
    rightKind?: 'normal' | 'beam' | 'ice';
    leftIcy?: boolean;
    rightIcy?: boolean;
  }): this {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    const y0 = this.curY;
    const y1 = y0 + (opts.dy ?? 0);
    const baseX = this.curX;
    const rw = opts.rightWidth ?? opts.leftWidth;
    const guardOuter = opts.guardOuter ?? false;

    this.segments.push({
      id: this.uid('seg'),
      kind: 'normal',
      zStart: z0,
      zEnd: z0 + 6,
      xStart: baseX,
      xEnd: baseX,
      yStart: y0,
      yEnd: y0,
      widthStart: Math.max(8.2, opts.spread * 2 + Math.max(opts.leftWidth, rw) - 1),
      widthEnd: opts.spread * 2 + Math.max(opts.leftWidth, rw),
      curveType: 'linear',
      guardLeft: guardOuter,
      guardRight: guardOuter,
    });

    this.segments.push({
      id: this.uid('seg'),
      kind: opts.leftKind ?? 'normal',
      zStart: z0 + 6,
      zEnd: z1 - 6,
      xStart: baseX - opts.spread,
      xEnd: baseX - opts.spread,
      yStart: y0,
      yEnd: y1,
      widthStart: opts.leftWidth,
      widthEnd: opts.leftWidth,
      curveType: 'linear',
      guardLeft: guardOuter,
      guardRight: false,
      icy: opts.leftIcy,
    });

    this.segments.push({
      id: this.uid('seg'),
      kind: opts.rightKind ?? 'normal',
      zStart: z0 + 6,
      zEnd: z1 - 6,
      xStart: baseX + opts.spread,
      xEnd: baseX + opts.spread,
      yStart: y0,
      yEnd: y1,
      widthStart: rw,
      widthEnd: rw,
      curveType: 'linear',
      guardLeft: false,
      guardRight: guardOuter,
      icy: opts.rightIcy,
    });

    this.segments.push({
      id: this.uid('seg'),
      kind: 'normal',
      zStart: z1 - 6,
      zEnd: z1,
      xStart: baseX,
      xEnd: baseX,
      yStart: y1,
      yEnd: y1,
      widthStart: opts.spread * 2 + Math.max(opts.leftWidth, rw),
      widthEnd: 8.4,
      curveType: 'linear',
      guardLeft: guardOuter,
      guardRight: guardOuter,
    });

    this.curZ = z1;
    this.curY = y1;
    return this;
  }

  /**
   * Elevated Split Tiers: a safer wider lower deck + a rewarding narrow upper sky deck
   * reached via a mushroom bounce pad placed right before z0!
   */
  splitTiers(opts: {
    len: number;
    lowerWidth?: number;
    upperWidth?: number;
    upperHeight?: number;
    upperKind?: 'normal' | 'beam';
    lowerGuard?: boolean;
  }): { zStart: number; zEnd: number; upperY: number; lowerY: number } {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    const y0 = this.curY;
    const upperY = y0 + (opts.upperHeight ?? 3.4);
    const baseX = this.curX;

    // Lower deck
    this.segments.push({
      id: this.uid('seg'),
      kind: 'normal',
      zStart: z0,
      zEnd: z1,
      xStart: baseX,
      xEnd: baseX,
      yStart: y0,
      yEnd: y0,
      widthStart: opts.lowerWidth ?? 8.2,
      widthEnd: opts.lowerWidth ?? 8.2,
      curveType: 'linear',
      guardLeft: opts.lowerGuard ?? false,
      guardRight: opts.lowerGuard ?? false,
    });

    // Upper sky tier (starts slightly after bounce takeoff, ends slightly before landing)
    this.segments.push({
      id: this.uid('seg'),
      kind: opts.upperKind ?? 'beam',
      zStart: z0 + 6,
      zEnd: z1 - 6,
      xStart: baseX,
      xEnd: baseX,
      yStart: upperY,
      yEnd: upperY,
      widthStart: opts.upperWidth ?? 3.6,
      widthEnd: opts.upperWidth ?? 3.6,
      curveType: 'linear',
      guardLeft: false,
      guardRight: false,
    });

    this.curZ = z1;
    return { zStart: z0, zEnd: z1, upperY, lowerY: y0 };
  }

  movingBridge(opts: {
    len: number;
    w?: number;
    amp?: number;
    speed?: number;
    phase?: number;
  }): this {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    this.segments.push({
      id: this.uid('seg'),
      kind: 'moving',
      zStart: z0,
      zEnd: z1,
      xStart: this.curX,
      xEnd: this.curX,
      yStart: this.curY,
      yEnd: this.curY,
      widthStart: opts.w ?? 6.2,
      widthEnd: opts.w ?? 6.2,
      curveType: 'linear',
      guardLeft: false,
      guardRight: false,
      moveAmp: opts.amp ?? 2.5,
      moveSpeed: opts.speed ?? 1.15,
      movePhase: opts.phase ?? 0,
    });
    this.curZ = z1;
    return this;
  }

  /** Extra-long wide bowling alley finish deck to fit up to 28 pins + Golden King Pin! */
  finishDeck(len = 32, width = 11.4): number {
    const z0 = this.curZ;
    const z1 = z0 + len;
    this.segments.push({
      id: this.uid('seg'),
      kind: 'finish',
      zStart: z0,
      zEnd: z1,
      xStart: this.curX,
      xEnd: this.curX,
      yStart: this.curY,
      yEnd: this.curY,
      widthStart: width,
      widthEnd: width,
      curveType: 'linear',
      guardLeft: true,
      guardRight: true,
    });
    const finishLineZ = z0 + 6;
    this.curZ = z1;
    return finishLineZ;
  }

  bonusGate(z: number, bonusCoins = 3, xOffset = 0): this {
    this.bonusGates.push({
      id: this.uid('gate'),
      x: this.sampleCenterXAt(z) + xOffset,
      z,
      bonusCoins,
    });
    return this;
  }

  boost(z: number, xOffset = 0, boostSpeed = 20.5, launchVy = 0, width = 3.2, yHint?: number): this {
    this.boostPads.push({
      id: this.uid('boost'),
      x: this.sampleCenterXAt(z) + xOffset,
      z,
      width,
      length: 4.2,
      boostSpeed,
      launchVy: launchVy > 0 ? launchVy : undefined,
      yHint,
    });
    return this;
  }

  bounce(z: number, xOffset = 0, bounceVy = 12.6, radius = 1.6, yHint?: number): this {
    this.bouncePads.push({
      id: this.uid('bounce'),
      x: this.sampleCenterXAt(z) + xOffset,
      z,
      radius,
      bounceVy,
      yHint,
    });
    return this;
  }

  pillow(
    z: number,
    opts?: { xOffset?: number; speed?: number; maxAngle?: number; phase?: number; color?: string }
  ): this {
    this.swingPillows.push({
      id: this.uid('pillow'),
      pivotX: this.sampleCenterXAt(z) + (opts?.xOffset ?? 0),
      z,
      armLength: 4.8,
      speed: opts?.speed ?? 1.45,
      maxAngle: opts?.maxAngle ?? 0.62,
      phase: opts?.phase ?? 0,
      pillowRadius: 1.05,
      color: opts?.color ?? '#FF8FAB',
    });
    return this;
  }

  hammer(
    z: number,
    opts?: { xOffset?: number; width?: number; length?: number; period?: number; phase?: number; color?: string; yHint?: number }
  ): this {
    this.hammers.push({
      id: this.uid('ham'),
      x: this.sampleCenterXAt(z) + (opts?.xOffset ?? 0),
      z,
      width: opts?.width ?? 4.2,
      length: opts?.length ?? 2.8,
      period: opts?.period ?? 3.2,
      phase: opts?.phase ?? 0,
      color: opts?.color ?? '#FF595E',
      yHint: opts?.yHint,
    });
    return this;
  }

  spikeStrip(
    z: number,
    opts?: {
      xOffset?: number;
      width?: number;
      length?: number;
      popup?: boolean;
      period?: number;
      phase?: number;
      yHint?: number;
    }
  ): this {
    this.spikes.push({
      id: this.uid('spk'),
      x: this.sampleCenterXAt(z) + (opts?.xOffset ?? 0),
      z,
      width: opts?.width ?? 3.4,
      length: opts?.length ?? 1.8,
      popup: opts?.popup ?? false,
      period: opts?.period ?? 3.0,
      phase: opts?.phase ?? 0,
      yHint: opts?.yHint,
    });
    return this;
  }

  sweeper(
    z: number,
    opts?: { xOffset?: number; radius?: number; speed?: number; phase?: number; color?: string; yHint?: number }
  ): this {
    this.sweepers.push({
      id: this.uid('swp'),
      x: this.sampleCenterXAt(z) + (opts?.xOffset ?? 0),
      z,
      radius: opts?.radius ?? 3.6,
      speed: opts?.speed ?? 1.55,
      phase: opts?.phase ?? 0,
      color: opts?.color ?? '#FFD93D',
      yHint: opts?.yHint,
    });
    return this;
  }

  pusher(
    z: number,
    side: 'left' | 'right',
    opts?: { edgeOffset?: number; width?: number; depth?: number; extendDist?: number; speed?: number; phase?: number; color?: string; yHint?: number }
  ): this {
    const cx = this.sampleCenterXAt(z);
    const halfW = opts?.edgeOffset ?? this.sampleHalfWidthAt(z);
    const anchorX = side === 'left' ? cx - halfW - 0.6 : cx + halfW + 0.6;
    this.pushers.push({
      id: this.uid('psh'),
      side,
      anchorX,
      z,
      width: opts?.width ?? 2.8,
      depth: opts?.depth ?? 2.6,
      extendDist: opts?.extendDist ?? 3.8,
      speed: opts?.speed ?? 1.8,
      phase: opts?.phase ?? 0,
      color: opts?.color ?? '#FF9F1C',
      yHint: opts?.yHint,
    });
    return this;
  }

  blockWall(z: number, cols = 4, rows = 2, xOffset = 0, yHint?: number): this {
    const cx = this.sampleCenterXAt(z) + xOffset;
    const size = 1.05;
    for (let r = 0; r < rows; r++) {
      const count = Math.max(1, cols - r);
      const startX = cx - ((count - 1) * (size + 0.08)) / 2;
      for (let c = 0; c < count; c++) {
        this.foamBlocks.push({
          id: this.uid('blk'),
          x: startX + c * (size + 0.08),
          yOffset: size * 0.5 + r * (size + 0.02),
          z,
          size,
          color: FOAM_COLORS[(r * 3 + c) % FOAM_COLORS.length],
          yHint,
        });
      }
    }
    return this;
  }

  coinLine(
    zStart: number,
    zEnd: number,
    count: number,
    xOffset = 0,
    waveAmp = 0,
    yOffset = 0.85,
    kind: CoinKind = 'coin',
    yHint?: number
  ): this {
    const value = kind === 'giant_star' ? 5 : kind === 'gem' ? 3 : 1;
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0.5 : i / (count - 1);
      const z = zStart + (zEnd - zStart) * t;
      const wave = waveAmp !== 0 ? Math.sin(t * Math.PI) * waveAmp : 0;
      const cx = this.sampleCenterXAt(z) + xOffset + wave;
      this.coins.push({
        id: this.uid(kind === 'gem' ? 'gem' : 'coin'),
        x: cx,
        yOffset,
        z,
        kind,
        isGiantStar: kind === 'giant_star',
        value,
        yHint,
      });
    }
    return this;
  }

  /** High-value Gem (+3) cluster placed in risky edge / hazard spots */
  gem(z: number, xOffset = 0, yOffset = 1.05, yHint?: number): this {
    this.coins.push({
      id: this.uid('gem'),
      x: this.sampleCenterXAt(z) + xOffset,
      yOffset,
      z,
      kind: 'gem',
      isGiantStar: false,
      value: 3,
      yHint,
    });
    return this;
  }

  /** Parallel double-row coin ribbon for satisfying sweeping collections */
  coinDoubleRow(zStart: number, zEnd: number, pairs: number, spread = 2.4, yOffset = 0.85): this {
    this.coinLine(zStart, zEnd, pairs, -spread, 0, yOffset);
    this.coinLine(zStart, zEnd, pairs, spread, 0, yOffset);
    return this;
  }

  giantStar(z: number, xOffset = 0, yOffset = 1.38, yHint?: number): this {
    this.coins.push({
      id: this.uid('gstar'),
      x: this.sampleCenterXAt(z) + xOffset,
      yOffset,
      z,
      kind: 'giant_star',
      isGiantStar: true,
      value: 5,
      yHint,
    });
    return this;
  }

  private sampleCenterXAt(z: number): number {
    let sumX = 0;
    let count = 0;
    for (const seg of this.segments) {
      if (z >= seg.zStart - 0.01 && z <= seg.zEnd + 0.01) {
        const len = Math.max(0.001, seg.zEnd - seg.zStart);
        const rawT = Math.max(0, Math.min(1, (z - seg.zStart) / len));
        const t = seg.curveType === 'smooth' ? rawT * rawT * (3 - 2 * rawT) : rawT;
        sumX += seg.xStart + (seg.xEnd - seg.xStart) * t;
        count += 1;
      }
    }
    if (count > 0) return sumX / count;

    let prevSeg: TrackSegment | null = null;
    let nextSeg: TrackSegment | null = null;
    for (const seg of this.segments) {
      if (seg.zEnd <= z && (!prevSeg || seg.zEnd > prevSeg.zEnd)) prevSeg = seg;
      if (seg.zStart >= z && (!nextSeg || seg.zStart < nextSeg.zStart)) nextSeg = seg;
    }
    if (prevSeg && nextSeg) {
      const span = Math.max(0.001, nextSeg.zStart - prevSeg.zEnd);
      const t = Math.max(0, Math.min(1, (z - prevSeg.zEnd) / span));
      return prevSeg.xEnd + (nextSeg.xStart - prevSeg.xEnd) * t;
    }
    if (prevSeg) return prevSeg.xEnd;
    if (nextSeg) return nextSeg.xStart;
    return this.curX;
  }

  private sampleHalfWidthAt(z: number): number {
    for (const seg of this.segments) {
      if (z >= seg.zStart - 0.01 && z <= seg.zEnd + 0.01) {
        const len = Math.max(0.001, seg.zEnd - seg.zStart);
        const t = Math.max(0, Math.min(1, (z - seg.zStart) / len));
        return (seg.widthStart + (seg.widthEnd - seg.widthStart) * t) * 0.5;
      }
    }
    return 4.0;
  }
}

function makeLevel(
  id: number,
  name: string,
  worldId: RollWorldId,
  worldIndex: number,
  opts: {
    cruiseSpeed: number;
    maxSpeed: number;
    magnetRadius: number;
    oneTryEnabled: boolean;
    pinCount: number;
  },
  builderFn: (b: CourseBuilder) => number
): RollLevelConfig {
  const b = new CourseBuilder();
  const finishZ = builderFn(b);
  return {
    id,
    name,
    worldId,
    worldIndex,
    cruiseSpeed: opts.cruiseSpeed,
    maxSpeed: opts.maxSpeed,
    magnetRadius: opts.magnetRadius,
    oneTryEnabled: opts.oneTryEnabled,
    finishZ,
    pinCount: opts.pinCount,
    segments: b.segments,
    boostPads: b.boostPads,
    bouncePads: b.bouncePads,
    swingPillows: b.swingPillows,
    hammers: b.hammers,
    spikes: b.spikes,
    sweepers: b.sweepers,
    pushers: b.pushers,
    foamBlocks: b.foamBlocks,
    coins: b.coins,
    bonusGates: b.bonusGates,
  };
}

// ===========================================================================
// WORLD 1: SKY PLAYGROUND (Stages 1–4) — Safe, cheerful warm-up playground
// ===========================================================================

const STAGE_1 = makeLevel(
  1,
  'Sunny Roll',
  'sky',
  1,
  { cruiseSpeed: 9.6, maxSpeed: 18.0, magnetRadius: 1.95, oneTryEnabled: false, pinCount: 10 },
  (b) => {
    b.start(14, 9.6, true)
      .seg({ len: 30, w: 9.2, guard: true })
      .seg({ len: 28, dx: 4.5, dy: -2.2, w: 9.0, curve: 'smooth', guard: true })
      .seg({ len: 30, dy: 2.0, w: 9.0, guard: true })
      .seg({ len: 30, dx: -4.5, w: 9.0, curve: 'smooth', guard: true })
      .seg({ len: 28, w: 9.2, guard: true });
    const fz = b.finishDeck(32, 11.2);

    b.bonusGate(72, 3)
      .boost(40, 0, 19.0)
      .boost(108, 0, 19.5)
      .boost(152, 0, 21.5) // Optional final bowling turbo!
      .blockWall(130, 4, 2)
      .coinLine(16, 38, 8, 0, 1.8)
      .gem(34, -3.2)
      .gem(34, 3.2)
      .coinDoubleRow(48, 66, 5, 2.5)
      .giantStar(58, 0)
      .coinLine(76, 102, 9, 0, -2.4)
      .gem(92, 3.1)
      .giantStar(114, -1.8)
      .coinDoubleRow(134, 150, 4, 2.4)
      .giantStar(146, 0);
    return fz;
  }
);

const STAGE_2 = makeLevel(
  2,
  'Rainbow Ramps',
  'sky',
  2,
  { cruiseSpeed: 10.0, maxSpeed: 18.5, magnetRadius: 1.9, oneTryEnabled: false, pinCount: 11 },
  (b) => {
    b.start(14, 9.2, true)
      .seg({ len: 28, dy: 3.0, w: 8.8, guard: true })
      .seg({ len: 26, dy: -4.8, w: 8.8, guard: true })
      .seg({ len: 30, dx: -5.5, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 28, dy: 3.2, w: 8.6, guard: true })
      .seg({ len: 30, dx: 5.5, dy: -2.8, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 28, w: 9.0, guard: true });
    const fz = b.finishDeck(32, 11.2);

    b.bonusGate(68, 3)
      .bonusGate(128, 3)
      .boost(42, 0, 20.0)
      .boost(122, 0, 20.0)
      .boost(174, 0, 22.0)
      .blockWall(88, 4, 2)
      .blockWall(156, 5, 2)
      .coinLine(16, 38, 8, 0, 2.2)
      .gem(28, -3.1)
      .gem(28, 3.1)
      .giantStar(54, 0)
      .coinDoubleRow(72, 96, 6, 2.6)
      .giantStar(108, -2.6)
      .coinLine(132, 154, 8, 0, -2.2)
      .gem(144, 3.0)
      .coinDoubleRow(160, 174, 4, 2.4)
      .giantStar(166, 0);
    return fz;
  }
);

const STAGE_3 = makeLevel(
  3,
  'Half-Pipe Fun',
  'sky',
  3,
  { cruiseSpeed: 10.3, maxSpeed: 19.0, magnetRadius: 1.88, oneTryEnabled: false, pinCount: 12 },
  (b) => {
    b.start(14, 9.0, true)
      .seg({ len: 28, dx: 5.5, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 44, dy: -3.8, w: 9.4, kind: 'halfpipe', pipeDepth: 1.65, guard: true })
      .seg({ len: 28, dx: -6.0, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 30, dy: 2.4, w: 8.6, guard: true })
      .seg({ len: 30, dx: 3.0, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 28, w: 9.0, guard: true });
    const fz = b.finishDeck(32, 11.4);

    b.bonusGate(86, 3)
      .bonusGate(144, 3)
      .boost(44, 0, 20.5)
      .boost(118, 0, 20.0)
      .boost(192, 0, 22.0)
      .blockWall(30, 4, 2)
      .blockWall(104, 5, 2)
      .blockWall(174, 5, 3)
      .coinLine(16, 40, 8, 0, 2.2)
      .coinLine(48, 82, 9, -3.4, 0, 0.85) // High left half-pipe wall!
      .coinLine(48, 82, 9, 3.4, 0, 0.85) // High right half-pipe wall!
      .gem(64, -3.6, 1.0)
      .gem(64, 3.6, 1.0)
      .giantStar(66, 0, 1.35)
      .coinLine(90, 114, 8, 0, -2.5)
      .giantStar(132, 2.6)
      .coinDoubleRow(148, 170, 5, 2.6)
      .giantStar(184, 0);
    return fz;
  }
);

const STAGE_4 = makeLevel(
  4,
  'Sky Sprint',
  'sky',
  4,
  { cruiseSpeed: 10.6, maxSpeed: 19.5, magnetRadius: 1.85, oneTryEnabled: false, pinCount: 13 },
  (b) => {
    b.start(14, 9.0, true)
      .seg({ len: 32, dy: -2.4, w: 9.0, tiltSlope: 0.12, guard: true })
      .seg({ len: 38, dy: -3.2, w: 9.4, kind: 'halfpipe', pipeDepth: 1.6, guard: true })
      .seg({ len: 32, dx: 6.0, dy: 2.2, w: 8.8, curve: 'smooth', guard: true })
      .seg({ len: 32, dy: -2.0, w: 9.0, tiltSlope: -0.12, guard: true })
      .seg({ len: 38, w: 9.4, kind: 'halfpipe', pipeDepth: 1.65, guard: true })
      .seg({ len: 28, w: 9.2, guard: true });
    const fz = b.finishDeck(32, 11.4);

    b.bonusGate(84, 3)
      .bonusGate(148, 3)
      .boost(20, 0, 20.5)
      .boost(98, 0, 21.0)
      .boost(160, 0, 21.0)
      .boost(204, 0, 22.5)
      .blockWall(128, 5, 2)
      .blockWall(194, 5, 3)
      .coinLine(18, 44, 9, -2.4)
      .gem(34, 3.0)
      .coinDoubleRow(50, 80, 7, 3.2, 0.85)
      .giantStar(66, 3.2, 1.25)
      .coinLine(88, 114, 9, 0, 2.6)
      .gem(132, -3.2)
      .giantStar(136, 2.8)
      .coinLine(154, 184, 10, 0, -2.8)
      .gem(170, -3.4, 1.0)
      .giantStar(200, 0);
    return fz;
  }
);

// ===========================================================================
// WORLD 2: CANDY KINGDOM (Stages 5–8) — One-Try begins! Open edges, hops, beams
// ===========================================================================

const STAGE_5 = makeLevel(
  5,
  'Mushroom Hop',
  'candy',
  1,
  { cruiseSpeed: 10.6, maxSpeed: 19.5, magnetRadius: 1.7, oneTryEnabled: true, pinCount: 14 },
  (b) => {
    b.start(14, 8.8, true)
      .seg({ len: 30, w: 8.4, guard: true })
      .seg({ len: 32, dy: 2.2, w: 8.0, guard: true })
      .seg({ len: 34, dx: 5.5, w: 7.4, curve: 'smooth', guard: 'none' })
      .seg({ len: 34, dy: -2.2, w: 8.0, guard: true })
      .seg({ len: 34, dx: -5.5, w: 7.4, curve: 'smooth', guard: 'none' })
      .seg({ len: 28, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.4);

    b.bonusGate(76, 3)
      .bonusGate(144, 3)
      .bounce(34, 0, 12.2)
      .bounce(126, 0, 12.6)
      .boost(94, 0, 20.0)
      .boost(196, 0, 22.5)
      .blockWall(172, 5, 2)
      .coinLine(16, 30, 6, 0)
      .coinLine(36, 44, 4, 0, 0, 3.4) // High arc over mushroom!
      .giantStar(40, 0, 3.8)
      .coinDoubleRow(50, 72, 6, 2.6)
      .coinLine(80, 108, 10, 0, 2.2)
      .gem(94, 2.9) // Risky open-edge gem!
      .gem(102, -2.9)
      .giantStar(132, 0, 3.9)
      .coinLine(148, 170, 8, -2.3)
      .gem(162, 2.9)
      .coinDoubleRow(178, 196, 5, 2.4)
      .giantStar(188, 0);
    return fz;
  }
);

const STAGE_6 = makeLevel(
  6,
  'Sugar Jump',
  'candy',
  2,
  { cruiseSpeed: 10.8, maxSpeed: 20.0, magnetRadius: 1.68, oneTryEnabled: true, pinCount: 15 },
  (b) => {
    b.start(14, 8.8, true)
      .seg({ len: 32, dy: 1.6, w: 8.2, guard: true })
      .gap(5.6, -0.6)
      .seg({ len: 34, w: 8.4, guard: true })
      .seg({ len: 32, dx: -5.5, w: 7.2, curve: 'smooth', guard: 'none' })
      .seg({ len: 28, dy: 2.0, w: 8.0, guard: true })
      .gap(6.0, -0.8)
      .seg({ len: 34, w: 8.4, guard: true })
      .seg({ len: 28, dx: 4.5, w: 7.8, curve: 'smooth', guard: 'none' });
    const fz = b.finishDeck(32, 11.4);

    // Gap 1: 46..51.6, Gap 2: 145.6..151.6
    b.bonusGate(58, 3)
      .bonusGate(158, 3)
      .boost(42.5, 0, 21.5, 9.4, 4.4)
      .boost(142.0, 0, 22.0, 9.7, 4.4)
      .boost(204, 0, 22.5)
      .bounce(98, -1.8, 12.2)
      .blockWall(182, 5, 2)
      .coinLine(16, 38, 8, 0, 1.8)
      .gem(48.8, -2.0, 2.6)
      .gem(48.8, 2.0, 2.6)
      .giantStar(48.8, 0, 3.0)
      .coinDoubleRow(62, 86, 6, 2.6)
      .coinLine(94, 114, 7, 2.2)
      .gem(103, -1.8, 3.5) // High above bounce pad!
      .coinLine(120, 138, 7, 0)
      .giantStar(148.6, 0, 3.1)
      .coinDoubleRow(162, 180, 5, 2.5)
      .gem(196, -2.8)
      .giantStar(198, 2.2);
    return fz;
  }
);

const STAGE_7 = makeLevel(
  7,
  'Wafer Beam',
  'candy',
  3,
  { cruiseSpeed: 10.8, maxSpeed: 20.0, magnetRadius: 1.65, oneTryEnabled: true, pinCount: 15 },
  (b) => {
    b.start(14, 8.8, true)
      .seg({ len: 26, w: 8.2, guard: true })
      .beam(28, { w: 3.3 }) // First fun wide-ish Balance Beam!
      .seg({ len: 30, w: 8.2, guard: true })
      .seg({ len: 30, dx: 5.0, dy: -2.0, w: 7.4, curve: 'smooth', guard: 'none' })
      .beam(30, { w: 3.0 }) // Second Balance Beam!
      .seg({ len: 32, dy: 1.8, w: 8.2, guard: true })
      .seg({ len: 26, w: 8.4, guard: true });
    const fz = b.finishDeck(32, 11.4);

    // Beam 1: 40..68, Beam 2: 128..158
    b.bonusGate(72, 3)
      .bonusGate(162, 3)
      .bounce(84, 0, 12.2)
      .boost(198, 0, 22.5)
      .blockWall(178, 5, 2)
      .coinLine(16, 36, 7, 0, 2.2)
      .coinLine(42, 66, 9, 0) // Precision beam line!
      .gem(54, -1.0)
      .gem(62, 1.0)
      .giantStar(54, 0, 1.45)
      .coinDoubleRow(74, 96, 6, 2.8)
      .giantStar(89, 0, 3.8)
      .coinLine(102, 124, 8, 0, -2.4)
      .coinLine(130, 156, 10, 0)
      .gem(142, 0.9)
      .gem(150, -0.9)
      .coinDoubleRow(166, 194, 6, 2.5)
      .giantStar(192, 0);
    return fz;
  }
);

const STAGE_8 = makeLevel(
  8,
  'Candy Curves',
  'candy',
  4,
  { cruiseSpeed: 11.0, maxSpeed: 20.5, magnetRadius: 1.62, oneTryEnabled: true, pinCount: 16 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 32, dx: 6.5, w: 7.2, curve: 'smooth', guard: 'none' })
      .seg({ len: 28, dy: -2.4, w: 8.2, guard: true })
      .seg({ len: 34, dx: -7.0, w: 7.0, curve: 'smooth', guard: 'none' })
      .seg({ len: 26, dy: 2.2, w: 8.0, guard: true })
      .gap(6.0, -0.7)
      .seg({ len: 38, w: 8.8, kind: 'halfpipe', pipeDepth: 1.65, guard: true })
      .beam(24, { w: 3.1 })
      .seg({ len: 24, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.4);

    // Gap: 134..140; Halfpipe: 140..178; Beam: 178..202
    b.bonusGate(76, 3)
      .bonusGate(144, 3)
      .boost(54, 0, 20.0)
      .boost(130.5, 0, 22.0, 9.7, 4.4)
      .boost(218, 0, 23.0)
      .bounce(96, -1.6, 12.2)
      .blockWall(210, 5, 2)
      .coinLine(16, 44, 9, 0)
      .gem(30, 2.9)
      .gem(40, -2.9)
      .giantStar(62, 0)
      .coinDoubleRow(78, 104, 7, 2.6)
      .giantStar(137, 0, 3.1)
      .coinLine(146, 174, 9, -3.2, 0, 0.85)
      .coinLine(146, 174, 9, 3.2, 0, 0.85)
      .gem(160, 3.4, 1.0)
      .coinLine(180, 200, 8, 0)
      .giantStar(190, 0, 1.45);
    return fz;
  }
);

// ===========================================================================
// WORLD 3: OCEAN BOARDWALK (Stages 9–12) — Split bridges, tilt, spikes, sweeper
// ===========================================================================

const STAGE_9 = makeLevel(
  9,
  'Twin Bridges',
  'ocean',
  1,
  { cruiseSpeed: 11.0, maxSpeed: 20.5, magnetRadius: 1.5, oneTryEnabled: true, pinCount: 16 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 24, w: 8.2, guard: true })
      .splitBridges({ len: 54, spread: 4.4, leftWidth: 4.8, rightWidth: 3.0, rightKind: 'beam', dy: -1.5 })
      .seg({ len: 30, w: 8.2, guard: true })
      .seg({ len: 32, dx: 5.5, dy: 2.0, w: 7.2, curve: 'smooth', guard: 'none' })
      .splitBridges({ len: 54, spread: 4.4, leftWidth: 3.0, leftKind: 'beam', rightWidth: 4.8, dy: 0 })
      .seg({ len: 28, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.4);

    // Split 1: 38..92; Split 2: 154..208
    b.bonusGate(96, 3)
      .bonusGate(150, 3)
      .pillow(108, { speed: 1.35, maxAngle: 0.58, color: '#FF7EB6' })
      .boost(64, 4.4, 20.5) // Narrow beam bonus speed!
      .blockWall(66, 3, 2, -4.4)
      .bounce(118, 0, 12.2)
      .boost(180, -4.4, 20.5)
      .blockWall(182, 3, 2, 4.4)
      .boost(228, 0, 23.0)
      .coinLine(16, 34, 6, 0)
      .coinLine(48, 84, 9, -4.4)
      .coinLine(48, 84, 7, 4.4, 0, 0.9, 'gem') // Narrow right beam is pure GEMS!
      .giantStar(66, 4.4)
      .coinLine(122, 148, 8, 0, 2.2)
      .giantStar(123, 0, 3.6)
      .coinLine(164, 200, 7, -4.4, 0, 0.9, 'gem') // Narrow left beam is pure GEMS!
      .coinLine(164, 200, 9, 4.4)
      .giantStar(182, -4.4)
      .coinDoubleRow(212, 228, 4, 2.5);
    return fz;
  }
);

const STAGE_10 = makeLevel(
  10,
  'Tilted Deck',
  'ocean',
  2,
  { cruiseSpeed: 11.1, maxSpeed: 20.6, magnetRadius: 1.48, oneTryEnabled: true, pinCount: 17 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 38, w: 8.2, tiltSlope: 0.19, guard: 'none' }) // Tilts down toward left!
      .seg({ len: 30, w: 8.4, guard: true })
      .seg({ len: 38, w: 8.2, tiltSlope: -0.19, guard: 'none' }) // Tilts down toward right!
      .seg({ len: 38, dy: -2.8, w: 9.0, kind: 'halfpipe', pipeDepth: 1.75, guard: true })
      .seg({ len: 34, dx: -5.0, w: 7.4, tiltSlope: 0.16, curve: 'smooth', guard: 'none' })
      .seg({ len: 28, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.4);

    b.bonusGate(84, 3)
      .bonusGate(158, 3)
      .pillow(68, { speed: 1.4, maxAngle: 0.6, color: '#FFD93D' })
      .pillow(176, { speed: 1.45, maxAngle: 0.6, phase: 1.2, color: '#5AC8FA' })
      .boost(124, 0, 20.5)
      .boost(210, 0, 23.0)
      .blockWall(200, 5, 2)
      .coinLine(18, 48, 10, 2.2) // Uphill safe-ish side
      .gem(26, -3.0) // Risky downhill tilted edge!
      .gem(38, -3.0)
      .giantStar(34, -2.5)
      .coinDoubleRow(56, 78, 5, 2.4)
      .coinLine(88, 118, 10, -2.2)
      .gem(98, 3.0) // Risky downhill right edge!
      .gem(110, 3.0)
      .giantStar(104, 2.5)
      .coinLine(126, 154, 9, -3.4, 0, 0.85)
      .coinLine(126, 154, 9, 3.4, 0, 0.85)
      .coinLine(162, 188, 9, 1.8)
      .giantStar(178, -2.2);
    return fz;
  }
);

const STAGE_11 = makeLevel(
  11,
  'Spike Reef',
  'ocean',
  3,
  { cruiseSpeed: 11.2, maxSpeed: 20.8, magnetRadius: 1.45, oneTryEnabled: true, pinCount: 18 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 42, w: 8.6, guard: true })
      .seg({ len: 36, dx: 5.5, w: 7.6, curve: 'smooth', guard: 'none' })
      .seg({ len: 42, w: 8.6, guard: true })
      .gap(6.0, -0.7)
      .seg({ len: 44, dy: -3.2, w: 9.2, kind: 'halfpipe', pipeDepth: 1.75, guard: true })
      .seg({ len: 32, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.5);

    // Gap: 134..140
    b.bonusGate(94, 3)
      .bonusGate(144, 3)
      .spikeStrip(32, { xOffset: -2.0, width: 3.4, length: 1.8, popup: false })
      .spikeStrip(46, { xOffset: 2.0, width: 3.4, length: 1.8, popup: false })
      .spikeStrip(74, { xOffset: 0, width: 3.0, length: 1.8, popup: false })
      .bounce(106, 0, 12.6)
      .spikeStrip(112, { xOffset: 0, width: 5.6, length: 2.0, popup: false }) // Jump right over with mushroom!
      .boost(130.5, 0, 22.0, 9.8, 4.4)
      .spikeStrip(196, { xOffset: -2.2, width: 3.0, length: 1.8, popup: false })
      .spikeStrip(196, { xOffset: 2.2, width: 3.0, length: 1.8, popup: false })
      .boost(208, 0, 23.0)
      .coinLine(18, 28, 4, 2.2)
      .gem(32, 2.6) // Safe lane beside spikes
      .gem(46, -2.6)
      .coinLine(58, 86, 8, -2.6)
      .coinLine(58, 86, 8, 2.6)
      .giantStar(74, -2.6)
      .giantStar(112, 0, 3.6) // Floating directly above the jumped spikes!
      .coinLine(148, 178, 10, 0, 2.6)
      .gem(162, -3.5, 1.0)
      .gem(162, 3.5, 1.0)
      .giantStar(196, 0);
    return fz;
  }
);

const STAGE_12 = makeLevel(
  12,
  'Lagoon Spin',
  'ocean',
  4,
  { cruiseSpeed: 11.3, maxSpeed: 21.0, magnetRadius: 1.42, oneTryEnabled: true, pinCount: 19 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 40, w: 9.2, guard: true })
      .seg({ len: 36, w: 8.0, tiltSlope: 0.16, guard: 'none' })
      .splitBridges({ len: 50, spread: 4.3, leftWidth: 4.4, rightWidth: 3.0, rightKind: 'beam' })
      .seg({ len: 42, w: 9.2, guard: 'none' })
      .beam(24, { w: 2.9 })
      .seg({ len: 28, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.5);

    // Split: 90..140; Sweeper arena 2: 140..182; Beam: 182..206
    b.bonusGate(92, 3)
      .bonusGate(142, 3)
      .sweeper(34, { radius: 3.8, speed: 1.35, color: '#FFD93D' })
      .spikeStrip(66, { xOffset: -2.0, width: 3.0, length: 1.8, popup: false })
      .sweeper(160, { radius: 4.0, speed: -1.55, color: '#FF7EB6' })
      .boost(224, 0, 23.0)
      .blockWall(214, 5, 3)
      .coinDoubleRow(18, 48, 8, 3.0)
      .gem(34, -3.4)
      .gem(34, 3.4)
      .giantStar(34, 0, 1.55)
      .coinLine(58, 84, 8, 2.0)
      .coinLine(98, 132, 8, -4.3)
      .coinLine(98, 132, 6, 4.3, 0, 0.9, 'gem')
      .giantStar(115, 4.3)
      .coinDoubleRow(146, 176, 7, 3.0)
      .coinLine(184, 204, 8, 0)
      .giantStar(194, 0);
    return fz;
  }
);

// ===========================================================================
// WORLD 4: STARRY GALAXY (Stages 13–16) — Moving bridges, tiers, pistons, pop-up spikes
// ===========================================================================

const STAGE_13 = makeLevel(
  13,
  'Star Bridges',
  'galaxy',
  1,
  { cruiseSpeed: 11.3, maxSpeed: 21.0, magnetRadius: 1.34, oneTryEnabled: true, pinCount: 19 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 28, w: 8.2, guard: true })
      .movingBridge({ len: 28, w: 6.4, amp: 2.4, speed: 1.05, phase: 0 })
      .seg({ len: 32, w: 8.4, guard: true })
      .seg({ len: 30, dx: -5.5, dy: 2.0, w: 7.4, curve: 'smooth', guard: 'none' })
      .movingBridge({ len: 28, w: 6.0, amp: 2.7, speed: 1.2, phase: 1.5 })
      .seg({ len: 32, dy: -2.0, w: 8.4, guard: true })
      .gap(6.2, -0.7)
      .seg({ len: 34, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.6);

    // Moving 1: 42..70; Moving 2: 132..160; Gap: 192..198.2
    b.bonusGate(74, 3)
      .bonusGate(164, 3)
      .pillow(86, { speed: 1.45, maxAngle: 0.6, color: '#C77DFF' })
      .spikeStrip(114, { xOffset: 1.8, width: 3.2, length: 1.8, popup: false })
      .boost(188.5, 0, 22.2, 9.9, 4.4)
      .boost(222, 0, 23.5)
      .blockWall(210, 5, 2)
      .coinLine(16, 38, 7, 0, 1.8)
      .coinLine(46, 66, 6, 0, 0, 0.9, 'gem')
      .giantStar(56, 0)
      .coinDoubleRow(78, 104, 6, 2.4)
      .coinLine(108, 126, 6, -2.2) // Safe lane beside spikes at z=114!
      .gem(114, -2.4)
      .coinLine(136, 156, 6, 0, 0, 0.9, 'gem')
      .giantStar(146, 0)
      .coinLine(168, 186, 6, 0)
      .giantStar(195.1, 0, 3.1)
      .coinDoubleRow(202, 222, 5, 2.5);
    return fz;
  }
);

const STAGE_14 = makeLevel(
  14,
  'Upper Orbit',
  'galaxy',
  2,
  { cruiseSpeed: 11.4, maxSpeed: 21.2, magnetRadius: 1.32, oneTryEnabled: true, pinCount: 20 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 24, w: 8.4, guard: true });
    const tier1 = b.splitTiers({ len: 56, lowerWidth: 8.4, upperWidth: 3.5, upperHeight: 3.4, lowerGuard: false });
    b.seg({ len: 30, w: 8.4, guard: true })
      .seg({ len: 32, w: 8.2, tiltSlope: -0.17, guard: 'none' });
    const tier2 = b.splitTiers({ len: 56, lowerWidth: 8.4, upperWidth: 3.2, upperHeight: 3.5, lowerGuard: false });
    b.seg({ len: 30, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.6);

    b.bonusGate(tier1.zEnd + 4, 3)
      .bonusGate(tier2.zStart - 4, 3)
      .bounce(tier1.zStart + 1.5, 0, 13.8, 1.75, tier1.lowerY) // Launches onto Upper Tier 1!
      .spikeStrip(tier1.zStart + 26, { xOffset: -1.8, width: 3.4, length: 1.8, popup: false, yHint: tier1.lowerY })
      .spikeStrip(tier1.zStart + 40, { xOffset: 1.8, width: 3.4, length: 1.8, popup: false, yHint: tier1.lowerY })
      .sweeper(tier1.zEnd + 15, { radius: 3.8, speed: 1.5, color: '#72EFDD' })
      .bounce(tier2.zStart + 1.5, 0, 14.0, 1.75, tier2.lowerY) // Launches onto Upper Tier 2!
      .blockWall(tier2.zStart + 28, 4, 2, 0, tier2.lowerY)
      .spikeStrip(tier2.zStart + 42, { xOffset: 0, width: 3.8, length: 1.8, popup: false, yHint: tier2.lowerY })
      .boost(tier2.zEnd + 20, 0, 23.5)
      .coinLine(16, 34, 6, 0)
      // Upper Tier 1 jackpot gems + Giant Star!
      .coinLine(tier1.zStart + 10, tier1.zEnd - 10, 7, 0, 0, 0.9, 'gem', tier1.upperY)
      .giantStar(tier1.zStart + 28, 0, 1.4, tier1.upperY)
      // Lower Tier 1 regular coins
      .coinLine(tier1.zStart + 12, tier1.zEnd - 10, 8, 2.4, 0, 0.85, 'coin', tier1.lowerY)
      .coinDoubleRow(tier1.zEnd + 6, tier2.zStart - 6, 8, 2.6)
      .giantStar(tier1.zEnd + 46, 2.6)
      // Upper Tier 2 jackpot gems + Giant Star!
      .coinLine(tier2.zStart + 10, tier2.zEnd - 10, 7, 0, 0, 0.9, 'gem', tier2.upperY)
      .giantStar(tier2.zStart + 28, 0, 1.4, tier2.upperY)
      .coinDoubleRow(tier2.zEnd + 6, tier2.zEnd + 24, 5, 2.4);
    return fz;
  }
);

const STAGE_15 = makeLevel(
  15,
  'Piston Pulse',
  'galaxy',
  3,
  { cruiseSpeed: 11.4, maxSpeed: 21.4, magnetRadius: 1.3, oneTryEnabled: true, pinCount: 21 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 46, w: 7.4, guard: 'none' })
      .movingBridge({ len: 28, w: 6.2, amp: 2.5, speed: 1.15 })
      .seg({ len: 46, w: 7.4, guard: 'none' })
      .beam(28, { w: 2.85 })
      .seg({ len: 44, dy: -2.8, w: 9.0, kind: 'halfpipe', pipeDepth: 1.75, guard: true })
      .seg({ len: 28, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.6);

    // Arena 1: 14..60; Moving: 60..88; Arena 2: 88..134; Beam: 134..162; Halfpipe: 162..206
    b.bonusGate(90, 3)
      .bonusGate(164, 3)
      .pusher(28, 'left', { extendDist: 3.6, speed: 1.65, phase: 0, color: '#FF7EB6' })
      .pusher(46, 'right', { extendDist: 3.6, speed: 1.65, phase: 1.6, color: '#72EFDD' })
      .pusher(102, 'left', { extendDist: 3.8, speed: 1.85, phase: 0.4, color: '#FFD93D' })
      .pusher(116, 'right', { extendDist: 3.8, speed: 1.85, phase: 2.1, color: '#FF7EB6' })
      .pusher(128, 'left', { extendDist: 3.8, speed: 1.85, phase: 3.5, color: '#72EFDD' })
      .boost(224, 0, 23.5)
      .blockWall(214, 5, 3)
      .coinLine(18, 56, 12, 0, 2.2)
      .gem(28, -2.2)
      .gem(46, 2.2)
      .giantStar(74, 0)
      .coinLine(94, 130, 12, 0, -2.4)
      .gem(102, -2.2)
      .gem(116, 2.2)
      .coinLine(136, 160, 8, 0, 0, 0.9, 'gem')
      .giantStar(148, 0)
      .coinLine(168, 200, 10, -3.4, 0, 0.85)
      .coinLine(168, 200, 10, 3.4, 0, 0.85)
      .giantStar(184, 0);
    return fz;
  }
);

const STAGE_16 = makeLevel(
  16,
  'Comet Spikes',
  'galaxy',
  4,
  { cruiseSpeed: 11.5, maxSpeed: 21.5, magnetRadius: 1.28, oneTryEnabled: true, pinCount: 22 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 48, w: 8.4, guard: true })
      .seg({ len: 42, dy: -3.2, w: 9.0, kind: 'halfpipe', pipeDepth: 1.8, guard: true })
      .seg({ len: 48, w: 8.0, guard: 'none' })
      .movingBridge({ len: 28, w: 6.0, amp: 2.6, speed: 1.2 })
      .seg({ len: 38, w: 8.6, guard: true });
    const fz = b.finishDeck(32, 11.8);

    // Arena 1: 14..62; Halfpipe: 62..104; Arena 2: 104..152; Moving: 152..180
    b.bonusGate(106, 3)
      .bonusGate(182, 3)
      .spikeStrip(30, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 3.1, phase: 0 })
      .spikeStrip(48, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 3.1, phase: 1.55 })
      .sweeper(122, { radius: 3.8, speed: 1.55, color: '#FF7EB6' })
      .spikeStrip(140, { xOffset: 0, width: 6.0, length: 2.0, popup: true, period: 2.9, phase: 0.7 })
      .pusher(194, 'right', { extendDist: 3.6, speed: 1.75, color: '#FFD93D' })
      .boost(208, 0, 23.5)
      .coinDoubleRow(18, 56, 10, 2.4)
      .gem(30, 0) // Right over pop-up spikes — time it!
      .gem(48, 0)
      .giantStar(48, 2.6)
      .coinLine(68, 98, 10, -3.4, 0, 0.85)
      .coinLine(68, 98, 10, 3.4, 0, 0.85)
      .giantStar(84, 0)
      .coinDoubleRow(110, 146, 8, 2.6)
      .gem(140, 0)
      .coinLine(156, 176, 6, 0, 0, 0.9, 'gem')
      .giantStar(166, 0);
    return fz;
  }
);

// ===========================================================================
// WORLD 5: FROSTY PEAKS (Stages 17–20) — Slippery Ice, Smashing Hammers, Frost Beams
// ===========================================================================

const STAGE_17 = makeLevel(
  17,
  'Glacier Slide',
  'frost',
  1,
  { cruiseSpeed: 11.4, maxSpeed: 21.5, magnetRadius: 1.24, oneTryEnabled: true, pinCount: 22 },
  (b) => {
    b.start(14, 8.8, true)
      .ice(44, { w: 8.8, guard: true })
      .ice(38, { dx: 6.0, w: 7.8, guard: 'none' })
      .ice(38, { w: 8.4, tiltSlope: 0.16, guard: 'none' })
      .seg({ len: 38, dy: -3.2, w: 9.2, kind: 'halfpipe', pipeDepth: 1.75, guard: true })
      .ice(36, { dx: -5.5, w: 8.0, guard: 'none' })
      .seg({ len: 28, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.8);

    b.bonusGate(98, 3)
      .bonusGate(174, 3)
      .boost(24, 0, 20.5)
      .spikeStrip(74, { xOffset: -2.0, width: 3.2, length: 1.8, popup: false })
      .pillow(148, { speed: 1.45, maxAngle: 0.6, color: '#38BDF8' })
      .boost(226, 0, 24.0)
      .blockWall(214, 5, 3)
      .coinLine(18, 54, 12, 0, 2.8)
      .gem(36, -3.2)
      .gem(48, 3.2)
      .coinLine(62, 92, 9, 2.4) // Clean lane beside static spikes at z=74 (xOffset=-2.0)
      .coinLine(62, 69, 3, -2.4)
      .coinLine(80, 92, 4, -2.4)
      .giantStar(76, 2.5)
      .coinLine(100, 130, 10, 2.2)
      .gem(110, -3.0)
      .gem(122, -3.0)
      .giantStar(116, -2.5)
      .coinLine(138, 168, 9, -3.4, 0, 0.85)
      .coinLine(138, 168, 9, 3.4, 0, 0.85)
      .coinLine(178, 204, 9, 0, -2.4)
      .giantStar(192, 0);
    return fz;
  }
);

const STAGE_18 = makeLevel(
  18,
  'Frost Hammer',
  'frost',
  2,
  { cruiseSpeed: 11.4, maxSpeed: 21.5, magnetRadius: 1.22, oneTryEnabled: true, pinCount: 23 },
  (b) => {
    b.start(14, 8.8, true)
      .seg({ len: 52, w: 8.4, guard: true })
      .ice(38, { w: 7.8, guard: 'none' })
      .seg({ len: 52, w: 8.0, guard: 'none' })
      .gap(6.2, -0.7)
      .ice(40, { dx: 4.5, w: 8.2, guard: 'none' })
      .seg({ len: 30, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 11.8);

    // Arena 1: 14..66; Ice: 66..104; Arena 2: 104..156; Gap: 156..162.2
    b.bonusGate(106, 3)
      .bonusGate(166, 3)
      .hammer(34, { width: 4.6, length: 3.0, period: 3.3, phase: 0, color: '#38BDF8' })
      .hammer(52, { width: 4.6, length: 3.0, period: 3.3, phase: 1.65, color: '#60A5FA' })
      .hammer(120, { xOffset: -1.6, width: 4.2, length: 2.8, period: 3.0, phase: 0.4, color: '#38BDF8' })
      .hammer(136, { xOffset: 1.6, width: 4.2, length: 2.8, period: 3.0, phase: 1.9, color: '#818CF8' })
      .boost(152.5, 0, 22.5, 9.9, 4.4)
      .spikeStrip(184, { xOffset: 0, width: 5.4, length: 1.8, popup: true, period: 3.0, phase: 0.5 })
      .boost(222, 0, 24.0)
      .coinLine(18, 60, 12, 0)
      .gem(34, 0) // Right under Hammer 1!
      .gem(52, 0) // Right under Hammer 2!
      .giantStar(43, 0)
      .coinDoubleRow(70, 98, 8, 2.8)
      .coinLine(110, 148, 12, 0, 2.2)
      .gem(120, -1.6)
      .gem(136, 1.6)
      .giantStar(159, 0, 3.1)
      .coinDoubleRow(170, 214, 9, 2.5)
      .giantStar(184, 0);
    return fz;
  }
);

const STAGE_19 = makeLevel(
  19,
  'Icicle Beam',
  'frost',
  3,
  { cruiseSpeed: 11.5, maxSpeed: 21.8, magnetRadius: 1.2, oneTryEnabled: true, pinCount: 24 },
  (b) => {
    b.start(14, 8.6, true)
      .ice(28, { w: 8.0, guard: true })
      .beam(30, { w: 2.75, icy: true })
      .seg({ len: 24, w: 8.4, guard: true });
    const tier = b.splitTiers({ len: 56, lowerWidth: 8.2, upperWidth: 3.1, upperHeight: 3.5, lowerGuard: false });
    b.ice(38, { w: 7.8, tiltSlope: -0.17, guard: 'none' })
      .beam(28, { w: 2.65, icy: true })
      .seg({ len: 28, w: 8.8, guard: true });
    const fz = b.finishDeck(32, 12.0);

    // Beam 1: 42..72; Tier: 96..152; Ice: 152..190; Beam 2: 190..218
    b.bonusGate(76, 3)
      .bonusGate(154, 3)
      .pusher(56, 'left', { edgeOffset: 1.5, extendDist: 2.8, speed: 1.6, color: '#7DD3FC' })
      .hammer(84, { width: 4.4, length: 2.8, period: 3.1, phase: 0.2, color: '#38BDF8' })
      .bounce(tier.zStart + 1.5, 0, 14.0, 1.75, tier.lowerY)
      .blockWall(tier.zStart + 26, 4, 2, 0, tier.lowerY)
      .spikeStrip(tier.zStart + 42, { xOffset: 0, width: 5.6, length: 1.8, popup: true, period: 2.8, phase: 1.0, yHint: tier.lowerY })
      .sweeper(170, { radius: 3.8, speed: 1.65, color: '#FFFFFF' })
      .boost(236, 0, 24.0)
      .blockWall(226, 5, 3)
      .coinLine(16, 38, 7, 0)
      .coinLine(44, 70, 8, 0, 0, 0.9, 'gem')
      .giantStar(57, 0)
      .coinLine(tier.zStart + 10, tier.zEnd - 10, 8, 0, 0, 0.9, 'gem', tier.upperY)
      .giantStar(tier.zStart + 28, 0, 1.4, tier.upperY)
      .coinDoubleRow(156, 186, 8, 2.4)
      .coinLine(192, 216, 8, 0, 0, 0.9, 'gem')
      .giantStar(204, 0);
    return fz;
  }
);

const STAGE_20 = makeLevel(
  20,
  'Avalanche Run',
  'frost',
  4,
  { cruiseSpeed: 11.7, maxSpeed: 22.0, magnetRadius: 1.18, oneTryEnabled: true, pinCount: 25 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 46, dy: -4.2, w: 9.2, kind: 'halfpipe', pipeDepth: 1.85, guard: true })
      .ice(42, { w: 8.2, guard: 'none' })
      .splitBridges({ len: 52, spread: 4.4, leftWidth: 4.2, leftKind: 'ice', rightWidth: 2.8, rightKind: 'beam', rightIcy: true })
      .seg({ len: 46, w: 8.2, guard: 'none' })
      .gap(6.4, -0.8)
      .ice(34, { w: 8.6, guard: true });
    const fz = b.finishDeck(32, 12.0);

    // Halfpipe: 14..60; Ice: 60..102; Split: 102..154; Arena: 154..200; Gap: 200..206.4
    b.bonusGate(104, 3)
      .bonusGate(156, 3)
      .boost(22, 0, 21.5)
      .sweeper(80, { radius: 3.9, speed: -1.65, color: '#38BDF8' })
      .hammer(170, { width: 4.6, length: 2.8, period: 2.9, phase: 0, color: '#60A5FA' })
      .hammer(184, { width: 4.6, length: 2.8, period: 2.9, phase: 1.45, color: '#38BDF8' })
      .spikeStrip(192, { xOffset: 0, width: 5.0, length: 1.8, popup: true, period: 2.8, phase: 0.7 })
      .boost(196.5, 0, 22.8, 10.0, 4.4)
      .boost(230, 0, 24.5)
      .coinLine(20, 54, 10, -3.5, 0, 0.85)
      .coinLine(20, 54, 10, 3.5, 0, 0.85)
      .giantStar(38, 0)
      .coinDoubleRow(64, 96, 8, 2.8)
      .coinLine(110, 146, 8, -4.4)
      .coinLine(110, 146, 7, 4.4, 0, 0.9, 'gem')
      .giantStar(128, 4.4)
      .coinLine(160, 194, 10, 0)
      .gem(170, 0)
      .gem(184, 0)
      .giantStar(203.2, 0, 3.1)
      .coinDoubleRow(210, 232, 6, 2.6);
    return fz;
  }
);

// ===========================================================================
// WORLD 6: LAVA TOYBOX (Stages 21–24) — Crumbling Tiles & Full Hazard Mastery!
// ===========================================================================

const STAGE_21 = makeLevel(
  21,
  'Crumble Bridge',
  'lava',
  1,
  { cruiseSpeed: 11.6, maxSpeed: 22.0, magnetRadius: 1.16, oneTryEnabled: true, pinCount: 25 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 28, w: 8.2, guard: true })
      .crumble(36, { w: 6.0 })
      .seg({ len: 34, w: 8.4, guard: true })
      .seg({ len: 32, dx: 5.5, w: 7.4, tiltSlope: 0.17, curve: 'smooth', guard: 'none' })
      .crumble(40, { w: 5.6 })
      .seg({ len: 32, w: 8.8, guard: true });
    const fz = b.finishDeck(34, 12.2);

    // Crumble 1: 42..78; Crumble 2: 144..184
    b.bonusGate(80, 3)
      .bonusGate(142, 3)
      .boost(39.0, 0, 20.5) // Solid launch approach right before Crumble 1!
      .hammer(96, { width: 4.6, length: 2.8, period: 3.0, phase: 0, color: '#FF595E' })
      .spikeStrip(126, { xOffset: -2.0, width: 3.4, length: 1.8, popup: false })
      .boost(141.0, 0, 21.0) // Solid launch approach right before Crumble 2!
      .blockWall(198, 5, 3)
      .boost(206, 0, 24.5)
      .coinLine(16, 38, 7, 0)
      .coinDoubleRow(46, 74, 8, 1.8)
      .gem(60, 0)
      .giantStar(60, 0, 1.5)
      .coinDoubleRow(84, 108, 6, 2.6)
      .coinLine(114, 138, 8, 2.0)
      .giantStar(126, 2.4)
      .coinLine(148, 180, 9, 0, 1.5, 0.9, 'gem')
      .giantStar(164, 0)
      .coinDoubleRow(188, 208, 6, 2.6);
    return fz;
  }
);

const STAGE_22 = makeLevel(
  22,
  'Hammer Foundry',
  'lava',
  2,
  { cruiseSpeed: 11.7, maxSpeed: 22.2, magnetRadius: 1.15, oneTryEnabled: true, pinCount: 26 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 56, w: 8.2, guard: 'none' })
      .crumble(32, { w: 5.8 })
      .seg({ len: 54, w: 8.0, guard: 'none' })
      .movingBridge({ len: 28, w: 5.8, amp: 2.7, speed: 1.25 })
      .seg({ len: 42, w: 8.6, guard: 'none' });
    const fz = b.finishDeck(34, 12.2);

    // Arena 1: 14..70; Crumble: 70..102; Arena 2: 102..156; Moving: 156..184; Arena 3: 184..226
    b.bonusGate(104, 3)
      .bonusGate(186, 3)
      .hammer(28, { width: 4.6, length: 2.8, period: 2.8, phase: 0, color: '#FF595E' })
      .spikeStrip(42, { xOffset: 0, width: 6.2, length: 1.8, popup: true, period: 2.8, phase: 1.2 })
      .hammer(56, { width: 4.6, length: 2.8, period: 2.8, phase: 1.4, color: '#FF922B' })
      .pusher(116, 'left', { extendDist: 3.8, speed: 1.9, phase: 0, color: '#FFD93D' })
      .hammer(130, { width: 4.8, length: 2.8, period: 2.7, phase: 0.6, color: '#FF595E' })
      .pusher(144, 'right', { extendDist: 3.8, speed: 1.9, phase: 1.8, color: '#FF7EB6' })
      .sweeper(202, { radius: 4.0, speed: 1.75, color: '#FFD93D' })
      .boost(218, 0, 24.5)
      .coinLine(18, 64, 14, 0)
      .gem(28, 0)
      .gem(42, 0)
      .gem(56, 0)
      .giantStar(42, 2.8)
      .coinDoubleRow(74, 98, 7, 1.8)
      .coinLine(108, 150, 12, 0, 2.2)
      .gem(130, 0)
      .giantStar(170, 0)
      .coinDoubleRow(190, 218, 8, 2.8)
      .giantStar(202, 0, 1.55);
    return fz;
  }
);

const STAGE_23 = makeLevel(
  23,
  'Magma Gauntlet',
  'lava',
  3,
  { cruiseSpeed: 11.8, maxSpeed: 22.4, magnetRadius: 1.14, oneTryEnabled: true, pinCount: 27 },
  (b) => {
    b.start(14, 8.6, true)
      .seg({ len: 36, w: 7.8, tiltSlope: 0.2, guard: 'none' })
      .crumble(34, { w: 5.6 });
    const tier = b.splitTiers({ len: 54, lowerWidth: 8.2, upperWidth: 3.0, upperHeight: 3.5, lowerGuard: false });
    b.seg({ len: 42, w: 8.6, guard: 'none' })
      .beam(30, { w: 2.6 })
      .gap(6.4, -0.8)
      .seg({ len: 32, w: 8.8, guard: true });
    const fz = b.finishDeck(34, 12.2);

    // Tilt: 14..50; Crumble: 50..84; Tier: 84..138; Arena: 138..180; Beam: 180..210; Gap: 210..216.4
    b.bonusGate(86, 3)
      .bonusGate(140, 3)
      .spikeStrip(32, { xOffset: 1.8, width: 3.2, length: 1.8, popup: false })
      .bounce(tier.zStart + 1.5, 0, 14.0, 1.75, tier.lowerY)
      .sweeper(tier.zStart + 24, { radius: 3.6, speed: 1.7, color: '#FF922B', yHint: tier.lowerY })
      .spikeStrip(tier.zStart + 40, { xOffset: 0, width: 6.0, length: 1.8, popup: true, period: 2.7, phase: 1.1, yHint: tier.lowerY })
      .hammer(148, { width: 4.8, length: 2.8, period: 2.7, phase: 0, color: '#FF595E' })
      .sweeper(162, { radius: 4.0, speed: -1.8, color: '#FFD93D' })
      .pusher(172, 'left', { extendDist: 3.8, speed: 1.9, color: '#FF922B' })
      .boost(206.5, 0, 23.0, 10.0, 2.5) // Narrow beam boost jump!
      .boost(238, 0, 25.0)
      .blockWall(228, 5, 3)
      .coinLine(18, 46, 9, -2.2)
      .gem(32, -2.6)
      .coinLine(54, 80, 8, 0, 0, 0.9, 'gem')
      .coinLine(tier.zStart + 10, tier.zEnd - 10, 8, 0, 0, 0.9, 'gem', tier.upperY)
      .giantStar(tier.zStart + 27, 0, 1.4, tier.upperY)
      .coinDoubleRow(144, 174, 8, 2.8)
      .coinLine(182, 204, 8, 0, 0, 0.9, 'gem')
      .giantStar(193, 0)
      .giantStar(213.2, 0, 3.1)
      .coinDoubleRow(220, 240, 6, 2.5);
    return fz;
  }
);

const STAGE_24 = makeLevel(
  24,
  'Turbo Finale',
  'lava',
  4,
  { cruiseSpeed: 12.0, maxSpeed: 23.0, magnetRadius: 1.12, oneTryEnabled: true, pinCount: 28 },
  (b) => {
    b.start(14, 8.8, true)
      .seg({ len: 34, dy: 2.0, w: 8.2, guard: true })
      .gap(6.4, -0.8)
      .crumble(34, { w: 5.8 })
      .seg({ len: 42, dy: -3.6, w: 9.2, kind: 'halfpipe', pipeDepth: 1.85, guard: true })
      .splitBridges({ len: 52, spread: 4.4, leftWidth: 4.2, leftKind: 'ice', rightWidth: 2.75, rightKind: 'beam' })
      .seg({ len: 44, w: 8.2, guard: 'none' })
      .movingBridge({ len: 28, w: 5.8, amp: 2.8, speed: 1.25 })
      .seg({ len: 36, w: 8.0, tiltSlope: -0.18, guard: 'none' })
      .seg({ len: 34, w: 9.0, guard: true });
    const fz = b.finishDeck(36, 12.6);

    // Gap: 48..54.4; Crumble: 54.4..88.4; Halfpipe: 88.4..130.4; Split: 130.4..182.4; Arena: 182.4..226.4; Moving: 226.4..254.4; Tilt: 254.4..290.4; Final: 290.4..324.4
    b.bonusGate(90, 3)
      .bonusGate(184, 3)
      .bonusGate(256, 3)
      .boost(44.5, 0, 22.5, 10.0, 4.4)
      .boost(94, 0, 22.0)
      .hammer(196, { width: 4.8, length: 2.8, period: 2.7, phase: 0, color: '#FF595E' })
      .spikeStrip(208, { xOffset: 0, width: 6.2, length: 1.8, popup: true, period: 2.7, phase: 1.1 })
      .sweeper(220, { radius: 3.9, speed: 1.8, color: '#FFD93D' })
      .pusher(270, 'right', { extendDist: 3.8, speed: 1.9, color: '#FF7EB6' })
      .blockWall(304, 6, 3)
      .boost(314, 0, 25.5) // Mega finale turbo into 28 pins + Golden King Pin!
      .coinLine(16, 42, 8, 0)
      .giantStar(51.2, 0, 3.1)
      .coinDoubleRow(58, 84, 7, 1.8)
      .coinLine(94, 124, 10, -3.5, 0, 0.85)
      .coinLine(94, 124, 10, 3.5, 0, 0.85)
      .coinLine(138, 174, 8, -4.4)
      .coinLine(138, 174, 8, 4.4, 0, 0.9, 'gem')
      .giantStar(156, 4.4)
      .coinLine(188, 222, 10, 0)
      .gem(196, 0)
      .gem(208, 0)
      .coinLine(230, 250, 6, 0, 0, 0.9, 'gem')
      .giantStar(240, 0)
      .coinLine(260, 286, 9, -2.0)
      .coinDoubleRow(296, 316, 6, 2.8);
    return fz;
  }
);

export const ROLL_LEVELS: readonly RollLevelConfig[] = [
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
  STAGE_17,
  STAGE_18,
  STAGE_19,
  STAGE_20,
  STAGE_21,
  STAGE_22,
  STAGE_23,
  STAGE_24,
] as const;

export const TOTAL_ROLL_LEVELS = ROLL_LEVELS.length;

export function getRollLevel(stageId: number): RollLevelConfig {
  return ROLL_LEVELS.find((l) => l.id === stageId) ?? ROLL_LEVELS[0];
}
