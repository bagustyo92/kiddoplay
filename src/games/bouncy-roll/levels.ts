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
// Cursor-Anchored Course Builder (guarantees exact placement across long tracks!)
// ---------------------------------------------------------------------------

const FOAM_COLORS = ['#FF6B6B', '#FFD93D', '#6BCB77', '#4D96FF', '#FF8FAB', '#C77DFF'];

interface ZSpan {
  z0: number;
  z1: number;
  mid: number;
}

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

  get z(): number {
    return this.curZ;
  }

  private uid(prefix: string): string {
    this.seq += 1;
    return `${prefix}_${this.seq}`;
  }

  start(length = 14, width = 9.4, guard = true): ZSpan {
    const z0 = 0;
    const z1 = length;
    this.segments.push({
      id: this.uid('seg'),
      kind: 'start',
      zStart: z0,
      zEnd: z1,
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
    this.curZ = z1;
    this.curX = 0;
    this.curY = 0;
    return { z0, z1, mid: (z0 + z1) * 0.5 };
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
  }): ZSpan {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    const x0 = this.curX;
    const x1 = x0 + (opts.dx ?? 0);
    const y0 = this.curY;
    const y1 = y0 + (opts.dy ?? 0);
    const w0 = opts.w ?? (opts.kind === 'beam' ? 2.75 : 8.2);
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
    return { z0, z1, mid: (z0 + z1) * 0.5 };
  }

  beam(len: number, opts?: { dx?: number; dy?: number; w?: number; icy?: boolean }): ZSpan {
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

  ice(
    len: number,
    opts?: { dx?: number; dy?: number; w?: number; guard?: boolean | 'none'; tiltSlope?: number }
  ): ZSpan {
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

  crumble(len: number, opts?: { w?: number; dy?: number }): ZSpan {
    return this.seg({
      len,
      dy: opts?.dy,
      w: opts?.w ?? 5.6,
      kind: 'crumble',
      guard: 'none',
    });
  }

  gap(len: number, dy = -0.7, dx = 0): ZSpan {
    const z0 = this.curZ;
    const z1 = z0 + len;
    this.curZ = z1;
    this.curY += dy;
    this.curX += dx;
    return { z0, z1, mid: (z0 + z1) * 0.5 };
  }

  /** Safe boost-assisted sky gap: automatically places launch boost strip right on the takeoff lip! */
  boostJump(opts: { gapLen?: number; dy?: number; boostSpeed?: number; launchVy?: number; width?: number }): ZSpan {
    const gapLen = opts.gapLen ?? 6.0;
    const takeoffZ = this.curZ - 3.3;
    this.boost(takeoffZ, 0, opts.boostSpeed ?? 22.0, opts.launchVy ?? 9.7, opts.width ?? 4.2);
    return this.gap(gapLen, opts.dy ?? -0.7);
  }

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
  }): ZSpan {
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
    return { z0, z1, mid: (z0 + z1) * 0.5 };
  }

  splitTiers(opts: {
    len: number;
    lowerWidth?: number;
    upperWidth?: number;
    upperHeight?: number;
    upperKind?: 'normal' | 'beam';
    lowerGuard?: boolean;
  }): ZSpan & { upperY: number; lowerY: number } {
    const z0 = this.curZ;
    const z1 = z0 + opts.len;
    const y0 = this.curY;
    const upperY = y0 + (opts.upperHeight ?? 3.5);
    const baseX = this.curX;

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

    this.segments.push({
      id: this.uid('seg'),
      kind: opts.upperKind ?? 'beam',
      zStart: z0 + 6,
      zEnd: z1 - 6,
      xStart: baseX,
      xEnd: baseX,
      yStart: upperY,
      yEnd: upperY,
      widthStart: opts.upperWidth ?? 3.4,
      widthEnd: opts.upperWidth ?? 3.4,
      curveType: 'linear',
      guardLeft: false,
      guardRight: false,
    });

    this.curZ = z1;
    return { z0, z1, mid: (z0 + z1) * 0.5, upperY, lowerY: y0 };
  }

  movingBridge(opts: {
    len: number;
    w?: number;
    amp?: number;
    speed?: number;
    phase?: number;
  }): ZSpan {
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
    return { z0, z1, mid: (z0 + z1) * 0.5 };
  }

  /** Wide bowling alley finish deck with optional final turbo strip placed safely before the finish line */
  finishDeck(len = 34, width = 11.8, finalBoostSpeed = 23.0): number {
    this.boost(this.curZ - 6, 0, finalBoostSpeed);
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
      width: opts?.width ?? 4.4,
      length: opts?.length ?? 2.8,
      period: opts?.period ?? 3.1,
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
      radius: opts?.radius ?? 3.7,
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
      extendDist: opts?.extendDist ?? 3.7,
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

  gem(z: number, xOffset = 0, yOffset = 1.0, yHint?: number): this {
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
// WORLD 1: SKY PLAYGROUND (Stages 1–4) — Safe 350–430m playgrounds (~30–40s)
// ===========================================================================

const STAGE_1 = makeLevel(
  1,
  'Sunny Roll',
  'sky',
  1,
  { cruiseSpeed: 9.8, maxSpeed: 18.2, magnetRadius: 1.95, oneTryEnabled: false, pinCount: 10 },
  (b) => {
    b.start(14, 9.6, true);

    // Act 1: Gentle warm-up & sweeping bend
    const a1 = b.seg({ len: 42, w: 9.4, guard: true });
    b.coinLine(a1.z0 + 4, a1.z1 - 4, 10, 0, 2.0).gem(a1.mid, -3.2).gem(a1.mid, 3.2);

    const a2 = b.seg({ len: 42, dx: 5.5, dy: -2.4, w: 9.2, curve: 'smooth', guard: true });
    b.boost(a2.z0 + 6, 0, 19.0).coinDoubleRow(a2.z0 + 10, a2.z1 - 6, 6, 2.5).giantStar(a2.mid, 0);

    // Act 2: Cheerful hill climb, foam block fort & bonus gate
    const a3 = b.seg({ len: 44, dy: 2.6, w: 9.2, guard: true });
    b.bonusGate(a3.z0 + 4, 3).coinLine(a3.z0 + 10, a3.z1 - 6, 10, 0, -2.4).blockWall(a3.mid + 4, 4, 2);

    const a4 = b.seg({ len: 46, dx: -6.0, dy: -2.0, w: 9.2, curve: 'smooth', guard: true });
    b.boost(a4.z0 + 8, 0, 19.5).coinDoubleRow(a4.z0 + 10, a4.z1 - 8, 6, 2.6).gem(a4.mid, 3.2).giantStar(a4.mid, -2.2);

    // Act 3: Rolling toy park wave & final block party
    const a5 = b.seg({ len: 46, dx: 4.5, dy: 2.2, w: 9.2, curve: 'smooth', guard: true });
    b.bonusGate(a5.z0 + 4, 3).coinLine(a5.z0 + 8, a5.z1 - 6, 10, 0, 2.5).blockWall(a5.z1 - 12, 5, 2);

    const a6 = b.seg({ len: 46, dy: -2.4, w: 9.4, guard: true });
    b.boost(a6.z0 + 10, 0, 20.0).coinDoubleRow(a6.z0 + 12, a6.z1 - 6, 7, 2.5).gem(a6.mid, -3.2).gem(a6.mid, 3.2);

    const a7 = b.seg({ len: 42, w: 9.4, guard: true });
    b.coinLine(a7.z0 + 6, a7.z1 - 12, 8, 0, -2.0).blockWall(a7.mid, 5, 2).giantStar(a7.z1 - 14, 0);

    return b.finishDeck(34, 11.4, 22.0);
  }
);

const STAGE_2 = makeLevel(
  2,
  'Rainbow Ramps',
  'sky',
  2,
  { cruiseSpeed: 10.2, maxSpeed: 18.8, magnetRadius: 1.9, oneTryEnabled: false, pinCount: 11 },
  (b) => {
    b.start(14, 9.2, true);

    const r1 = b.seg({ len: 40, dy: 3.4, w: 9.0, guard: true });
    b.coinLine(r1.z0 + 4, r1.z1 - 4, 9, 0, 2.2).gem(r1.mid, -3.1).gem(r1.mid, 3.1);

    const r2 = b.seg({ len: 40, dy: -5.4, w: 9.0, guard: true });
    b.boost(r2.z0 + 5, 0, 20.5).coinDoubleRow(r2.z0 + 8, r2.z1 - 6, 7, 2.6).giantStar(r2.mid, 0);

    const r3 = b.seg({ len: 46, dx: -6.5, w: 9.0, curve: 'smooth', guard: true });
    b.bonusGate(r3.z0 + 4, 3).blockWall(r3.mid, 4, 2).coinLine(r3.z0 + 8, r3.z1 - 6, 10, 0, -2.5);

    const r4 = b.seg({ len: 44, dy: 4.0, w: 8.8, guard: true });
    b.coinDoubleRow(r4.z0 + 6, r4.z1 - 6, 6, 2.5).gem(r4.mid, 3.0);

    const r5 = b.seg({ len: 44, dx: 6.5, dy: -5.0, w: 9.0, curve: 'smooth', guard: true });
    b.boost(r5.z0 + 6, 0, 21.0).coinLine(r5.z0 + 8, r5.z1 - 6, 11, 0, 2.6).giantStar(r5.mid, -2.5);

    const r6 = b.seg({ len: 46, dy: 3.2, w: 9.0, guard: true });
    b.bonusGate(r6.z0 + 4, 3).blockWall(r6.mid - 4, 5, 2).coinDoubleRow(r6.z0 + 10, r6.z1 - 6, 6, 2.6);

    const r7 = b.seg({ len: 44, dy: -3.2, w: 9.2, guard: true });
    b.boost(r7.z0 + 8, 0, 21.0).coinLine(r7.z0 + 10, r7.z1 - 8, 10, 0, -2.2).gem(r7.mid, -3.1).gem(r7.mid, 3.1);

    const r8 = b.seg({ len: 40, w: 9.2, guard: true });
    b.blockWall(r8.mid - 4, 5, 3).coinDoubleRow(r8.z0 + 6, r8.z1 - 10, 5, 2.4).giantStar(r8.z1 - 12, 0);

    return b.finishDeck(34, 11.4, 22.5);
  }
);

const STAGE_3 = makeLevel(
  3,
  'Half-Pipe Fun',
  'sky',
  3,
  { cruiseSpeed: 10.4, maxSpeed: 19.2, magnetRadius: 1.88, oneTryEnabled: false, pinCount: 12 },
  (b) => {
    b.start(14, 9.0, true);

    const s1 = b.seg({ len: 40, dx: 5.5, w: 8.8, curve: 'smooth', guard: true });
    b.blockWall(s1.mid, 4, 2).coinLine(s1.z0 + 4, s1.z1 - 4, 9, 0, 2.2);

    const hp1 = b.seg({ len: 56, dy: -4.2, w: 9.4, kind: 'halfpipe', pipeDepth: 1.7, guard: true });
    b.boost(hp1.z0 + 5, 0, 21.0)
      .coinLine(hp1.z0 + 8, hp1.z1 - 8, 11, -3.4)
      .coinLine(hp1.z0 + 8, hp1.z1 - 8, 11, 3.4)
      .gem(hp1.mid, -3.6)
      .gem(hp1.mid, 3.6)
      .giantStar(hp1.mid, 0);

    const s2 = b.seg({ len: 46, dx: -6.5, dy: 2.6, w: 8.8, curve: 'smooth', guard: true });
    b.bonusGate(s2.z0 + 4, 3).blockWall(s2.mid + 4, 5, 2).coinLine(s2.z0 + 8, s2.z1 - 6, 10, 0, -2.5);

    const hp2 = b.seg({ len: 58, dy: -4.0, w: 9.4, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.boost(hp2.z0 + 6, 0, 21.0)
      .coinLine(hp2.z0 + 8, hp2.z1 - 8, 11, -3.5)
      .coinLine(hp2.z0 + 8, hp2.z1 - 8, 11, 3.5)
      .giantStar(hp2.mid, 3.2);

    const s3 = b.seg({ len: 46, dx: 5.5, dy: 2.4, w: 8.8, curve: 'smooth', guard: true });
    b.bonusGate(s3.z0 + 4, 3).coinDoubleRow(s3.z0 + 10, s3.z1 - 6, 7, 2.6).gem(s3.mid, -3.0);

    const hp3 = b.seg({ len: 54, dy: -3.2, w: 9.4, kind: 'halfpipe', pipeDepth: 1.7, guard: true });
    b.coinLine(hp3.z0 + 8, hp3.z1 - 8, 10, 0, 3.2).gem(hp3.mid, 3.5).gem(hp3.mid, -3.5);

    const s4 = b.seg({ len: 44, w: 9.2, guard: true });
    b.blockWall(s4.mid - 4, 5, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 6, 2.5).giantStar(s4.z1 - 12, 0);

    return b.finishDeck(34, 11.6, 22.5);
  }
);

const STAGE_4 = makeLevel(
  4,
  'Sky Sprint',
  'sky',
  4,
  { cruiseSpeed: 10.7, maxSpeed: 19.8, magnetRadius: 1.85, oneTryEnabled: false, pinCount: 13 },
  (b) => {
    b.start(14, 9.0, true);

    const s1 = b.seg({ len: 44, dy: -2.8, w: 9.0, tiltSlope: 0.12, guard: true });
    b.boost(s1.z0 + 6, 0, 21.0).coinLine(s1.z0 + 8, s1.z1 - 6, 10, -2.5).gem(s1.mid, 3.0);

    const hp1 = b.seg({ len: 54, dy: -3.6, w: 9.4, kind: 'halfpipe', pipeDepth: 1.65, guard: true });
    b.coinDoubleRow(hp1.z0 + 8, hp1.z1 - 8, 9, 3.3).giantStar(hp1.mid, 3.2);

    const s2 = b.seg({ len: 46, dx: 6.5, dy: 2.6, w: 8.8, curve: 'smooth', guard: true });
    b.bonusGate(s2.z0 + 4, 3).blockWall(s2.mid, 5, 2).coinLine(s2.z0 + 10, s2.z1 - 6, 10, 0, 2.6);

    const s3 = b.seg({ len: 46, dy: -2.4, w: 9.0, tiltSlope: -0.13, guard: true });
    b.boost(s3.z0 + 8, 0, 21.5).coinLine(s3.z0 + 10, s3.z1 - 6, 10, 2.5).gem(s3.mid, -3.2).giantStar(s3.mid, 2.8);

    const hp2 = b.seg({ len: 56, dy: -3.0, w: 9.4, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.coinLine(hp2.z0 + 8, hp2.z1 - 8, 12, 0, -3.2).gem(hp2.mid, -3.5).gem(hp2.mid, 3.5);

    const s4 = b.seg({ len: 48, dx: -6.5, dy: 2.8, w: 9.0, curve: 'smooth', guard: true });
    b.bonusGate(s4.z0 + 4, 3).blockWall(s4.mid, 5, 2).coinDoubleRow(s4.z0 + 10, s4.z1 - 8, 7, 2.6);

    const s5 = b.seg({ len: 48, dy: -3.2, w: 9.2, tiltSlope: 0.12, guard: true });
    b.boost(s5.z0 + 8, 0, 22.0).coinDoubleRow(s5.z0 + 10, s5.z1 - 8, 7, 2.8);

    const s6 = b.seg({ len: 44, w: 9.2, guard: true });
    b.blockWall(s6.mid - 4, 6, 3).coinLine(s6.z0 + 6, s6.z1 - 12, 8, 0).giantStar(s6.z1 - 12, 0);

    return b.finishDeck(34, 11.6, 23.0);
  }
);

// ===========================================================================
// WORLD 2: CANDY KINGDOM (Stages 5–8) — 420–470m courses (~38–46s)
// ===========================================================================

const STAGE_5 = makeLevel(
  5,
  'Mushroom Hop',
  'candy',
  1,
  { cruiseSpeed: 10.6, maxSpeed: 19.6, magnetRadius: 1.7, oneTryEnabled: true, pinCount: 14 },
  (b) => {
    b.start(14, 8.8, true);

    const s1 = b.seg({ len: 48, w: 8.4, guard: true });
    b.bounce(s1.mid, 0, 12.4).coinLine(s1.z0 + 4, s1.mid - 4, 6, 0).coinLine(s1.mid + 2, s1.mid + 12, 4, 0, 0, 3.5).giantStar(s1.mid + 6, 0, 3.8);

    const s2 = b.seg({ len: 48, dx: 6.0, w: 7.6, curve: 'smooth', guard: 'none' });
    b.coinLine(s2.z0 + 6, s2.z1 - 6, 11, 0, 2.2).gem(s2.mid - 6, 3.0).gem(s2.mid + 6, -3.0);

    const s3 = b.seg({ len: 50, dy: 2.4, w: 8.4, guard: true });
    b.bonusGate(s3.z0 + 4, 3).bounce(s3.mid + 4, 0, 12.8).coinDoubleRow(s3.z0 + 8, s3.mid - 2, 6, 2.5).gem(s3.mid + 9, 0, 3.7);

    const s4 = b.seg({ len: 52, dx: -6.5, dy: -2.2, w: 7.5, curve: 'smooth', guard: 'none' });
    b.boost(s4.z0 + 8, 0, 20.5).coinLine(s4.z0 + 10, s4.z1 - 8, 12, 0, -2.2).giantStar(s4.mid, 2.8);

    const s5 = b.seg({ len: 50, w: 8.4, guard: true });
    b.bonusGate(s5.z0 + 4, 3).bounce(s5.mid - 6, -1.6, 12.6).bounce(s5.mid + 8, 1.6, 12.6).coinDoubleRow(s5.z0 + 10, s5.z1 - 6, 7, 2.4);

    const s6 = b.seg({ len: 52, dx: 5.5, w: 7.4, curve: 'smooth', guard: 'none' });
    b.coinLine(s6.z0 + 6, s6.z1 - 6, 12, 0, 2.3).gem(s6.mid, -2.9).gem(s6.mid, 2.9);

    const s7 = b.seg({ len: 52, dy: -2.0, w: 8.6, guard: true });
    b.blockWall(s7.mid - 4, 5, 2).bounce(s7.mid + 8, 0, 12.6).coinDoubleRow(s7.z0 + 6, s7.z1 - 10, 7, 2.5).giantStar(s7.mid + 14, 0, 3.8);

    const s8 = b.seg({ len: 42, w: 8.8, guard: true });
    b.blockWall(s8.mid - 6, 5, 3).coinLine(s8.z0 + 6, s8.z1 - 10, 8, 0);

    return b.finishDeck(34, 11.6, 23.0);
  }
);

const STAGE_6 = makeLevel(
  6,
  'Sugar Jump',
  'candy',
  2,
  { cruiseSpeed: 10.8, maxSpeed: 20.0, magnetRadius: 1.68, oneTryEnabled: true, pinCount: 15 },
  (b) => {
    b.start(14, 8.8, true);

    const s1 = b.seg({ len: 44, dy: 1.8, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 8, 9, 0, 2.0);
    const g1 = b.boostJump({ gapLen: 5.8, boostSpeed: 21.5, launchVy: 9.5 });
    b.giantStar(g1.mid, 0, 3.0).gem(g1.mid, -2.1, 2.6).gem(g1.mid, 2.1, 2.6);

    const s2 = b.seg({ len: 48, w: 8.4, guard: true });
    b.bonusGate(s2.z0 + 8, 3).coinDoubleRow(s2.z0 + 12, s2.z1 - 6, 7, 2.6).blockWall(s2.mid + 6, 4, 2);

    const s3 = b.seg({ len: 50, dx: -6.0, w: 7.4, curve: 'smooth', guard: 'none' });
    b.bounce(s3.mid, -1.5, 12.4).coinLine(s3.z0 + 6, s3.z1 - 6, 11, 2.0).gem(s3.mid + 5, -1.5, 3.5);

    const s4 = b.seg({ len: 42, dy: 2.0, w: 8.2, guard: true });
    b.coinLine(s4.z0 + 6, s4.z1 - 8, 8, 0);
    const g2 = b.boostJump({ gapLen: 6.2, boostSpeed: 22.0, launchVy: 9.8 });
    b.giantStar(g2.mid, 0, 3.1);

    const s5 = b.seg({ len: 48, w: 8.4, guard: true });
    b.bonusGate(s5.z0 + 8, 3).coinDoubleRow(s5.z0 + 10, s5.z1 - 6, 7, 2.6).blockWall(s5.mid, 5, 2);

    const s6 = b.seg({ len: 52, dx: 6.5, dy: 1.8, w: 7.4, curve: 'smooth', guard: 'none' });
    b.coinLine(s6.z0 + 6, s6.z1 - 10, 10, 0, -2.2).gem(s6.mid, 2.8);
    const g3 = b.boostJump({ gapLen: 6.2, boostSpeed: 22.2, launchVy: 9.8 });
    b.gem(g3.mid, -2.0, 2.8).gem(g3.mid, 2.0, 2.8);

    const s7 = b.seg({ len: 50, w: 8.6, guard: true });
    b.coinDoubleRow(s7.z0 + 8, s7.z1 - 8, 7, 2.5).blockWall(s7.mid + 4, 5, 3);

    const s8 = b.seg({ len: 42, dx: -3.5, w: 8.2, curve: 'smooth', guard: 'none' });
    b.coinLine(s8.z0 + 6, s8.z1 - 10, 8, 0).giantStar(s8.mid, 2.4);

    return b.finishDeck(34, 11.6, 23.0);
  }
);

const STAGE_7 = makeLevel(
  7,
  'Wafer Beam',
  'candy',
  3,
  { cruiseSpeed: 10.8, maxSpeed: 20.2, magnetRadius: 1.65, oneTryEnabled: true, pinCount: 15 },
  (b) => {
    b.start(14, 8.8, true);

    const s1 = b.seg({ len: 38, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 6, 8, 0, 2.0);

    const b1 = b.beam(38, { w: 3.3 });
    b.coinLine(b1.z0 + 4, b1.z1 - 4, 10, 0).gem(b1.mid - 6, -1.0).gem(b1.mid + 6, 1.0).giantStar(b1.mid, 0, 1.45);

    const s2 = b.seg({ len: 46, w: 8.4, guard: true });
    b.bonusGate(s2.z0 + 6, 3).bounce(s2.mid, 0, 12.6).coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 7, 2.6).gem(s2.mid + 6, 0, 3.7);

    const s3 = b.seg({ len: 48, dx: 6.0, dy: -2.2, w: 7.4, curve: 'smooth', guard: 'none' });
    b.coinLine(s3.z0 + 6, s3.z1 - 6, 10, 0, -2.4);

    const b2 = b.beam(40, { w: 3.0 });
    b.coinLine(b2.z0 + 4, b2.z1 - 4, 11, 0, 0, 0.9, 'gem').giantStar(b2.mid, 0, 1.45);

    const s4 = b.seg({ len: 46, dy: 2.0, w: 8.4, guard: true });
    b.bonusGate(s4.z0 + 6, 3).blockWall(s4.mid, 5, 2).coinDoubleRow(s4.z0 + 10, s4.z1 - 8, 6, 2.6);

    const s5 = b.seg({ len: 44, dx: -5.5, w: 7.4, curve: 'smooth', guard: 'none' });
    b.coinLine(s5.z0 + 6, s5.z1 - 6, 10, 0, 2.2);

    const b3 = b.beam(38, { w: 2.95 });
    b.coinLine(b3.z0 + 4, b3.z1 - 4, 10, 0).gem(b3.mid, 0);

    const s6 = b.seg({ len: 46, w: 8.6, guard: true });
    b.blockWall(s6.mid - 4, 5, 3).coinDoubleRow(s6.z0 + 6, s6.z1 - 10, 6, 2.5).giantStar(s6.z1 - 12, 0);

    return b.finishDeck(34, 11.6, 23.0);
  }
);

const STAGE_8 = makeLevel(
  8,
  'Candy Curves',
  'candy',
  4,
  { cruiseSpeed: 11.0, maxSpeed: 20.5, magnetRadius: 1.62, oneTryEnabled: true, pinCount: 16 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 48, dx: 7.0, w: 7.3, curve: 'smooth', guard: 'none' });
    b.coinLine(s1.z0 + 6, s1.z1 - 6, 11, 0).gem(s1.mid - 6, 2.8).gem(s1.mid + 6, -2.8);

    const s2 = b.seg({ len: 44, dy: -2.6, w: 8.4, guard: true });
    b.boost(s2.z0 + 8, 0, 20.5).coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 7, 2.6).giantStar(s2.mid, 0);

    const s3 = b.seg({ len: 50, dx: -7.5, w: 7.2, curve: 'smooth', guard: 'none' });
    b.bonusGate(s3.z0 + 4, 3).bounce(s3.mid, -1.6, 12.6).coinLine(s3.z0 + 8, s3.z1 - 6, 11, 2.0).gem(s3.mid + 6, -1.6, 3.6);

    const s4 = b.seg({ len: 38, dy: 2.2, w: 8.2, guard: true });
    b.coinLine(s4.z0 + 6, s4.z1 - 8, 7, 0);
    const g1 = b.boostJump({ gapLen: 6.2, boostSpeed: 22.0, launchVy: 9.8 });
    b.giantStar(g1.mid, 0, 3.1);

    const hp = b.seg({ len: 58, dy: -3.4, w: 9.0, kind: 'halfpipe', pipeDepth: 1.7, guard: true });
    b.bonusGate(hp.z0 + 6, 3)
      .coinLine(hp.z0 + 10, hp.z1 - 8, 12, -3.3)
      .coinLine(hp.z0 + 10, hp.z1 - 8, 12, 3.3)
      .gem(hp.mid, 3.4);

    const s5 = b.seg({ len: 48, dx: 6.5, w: 7.2, curve: 'smooth', guard: 'none' });
    b.coinLine(s5.z0 + 6, s5.z1 - 6, 11, 0, -2.0).gem(s5.mid, 2.8);

    const b1 = b.beam(36, { w: 3.05 });
    b.coinLine(b1.z0 + 4, b1.z1 - 4, 9, 0, 0, 0.9, 'gem').giantStar(b1.mid, 0, 1.45);

    const s6 = b.seg({ len: 46, w: 8.6, guard: true });
    b.blockWall(s6.mid - 4, 5, 3).coinDoubleRow(s6.z0 + 6, s6.z1 - 10, 6, 2.5);

    return b.finishDeck(34, 11.6, 23.2);
  }
);

// ===========================================================================
// WORLD 3: OCEAN BOARDWALK (Stages 9–12) — 460–520m courses (~42–50s)
// ===========================================================================

const STAGE_9 = makeLevel(
  9,
  'Twin Bridges',
  'ocean',
  1,
  { cruiseSpeed: 11.0, maxSpeed: 20.6, magnetRadius: 1.5, oneTryEnabled: true, pinCount: 16 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 36, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 6, 8, 0);

    const sp1 = b.splitBridges({ len: 68, spread: 4.4, leftWidth: 4.8, rightWidth: 3.1, rightKind: 'beam', dy: -1.6 });
    b.blockWall(sp1.mid, 3, 2, -4.4)
      .boost(sp1.mid - 6, 4.4, 20.5)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 12, -4.4)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 9, 4.4, 0, 0.9, 'gem')
      .giantStar(sp1.mid + 4, 4.4);

    const s2 = b.seg({ len: 48, w: 8.4, guard: true });
    b.bonusGate(s2.z0 + 6, 3)
      .pillow(s2.mid - 6, { speed: 1.38, maxAngle: 0.58, color: '#FF7EB6' })
      .bounce(s2.mid + 10, 0, 12.6)
      .coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 7, 2.6);

    const s3 = b.seg({ len: 48, dx: 6.0, dy: 2.2, w: 7.4, curve: 'smooth', guard: 'none' });
    b.coinLine(s3.z0 + 6, s3.z1 - 6, 11, 0, 2.2).giantStar(s3.z0 + 6, 0, 3.6);

    const sp2 = b.splitBridges({ len: 68, spread: 4.4, leftWidth: 3.0, leftKind: 'beam', rightWidth: 4.8, dy: 0 });
    b.boost(sp2.mid - 6, -4.4, 20.5)
      .blockWall(sp2.mid, 3, 2, 4.4)
      .coinLine(sp2.z0 + 10, sp2.z1 - 10, 9, -4.4, 0, 0.9, 'gem')
      .coinLine(sp2.z0 + 10, sp2.z1 - 10, 12, 4.4)
      .giantStar(sp2.mid + 4, -4.4);

    const s4 = b.seg({ len: 52, w: 8.4, guard: true });
    b.bonusGate(s4.z0 + 6, 3)
      .pillow(s4.mid - 6, { speed: 1.45, maxAngle: 0.6, phase: 1.2, color: '#FFD93D' })
      .pillow(s4.mid + 10, { speed: 1.45, maxAngle: 0.6, phase: 2.8, color: '#5AC8FA' })
      .coinDoubleRow(s4.z0 + 10, s4.z1 - 6, 8, 2.6);

    const sp3 = b.splitBridges({ len: 64, spread: 4.4, leftWidth: 4.4, rightWidth: 3.0, rightKind: 'beam', dy: -1.4 });
    b.coinLine(sp3.z0 + 10, sp3.z1 - 10, 11, -4.4).coinLine(sp3.z0 + 10, sp3.z1 - 10, 8, 4.4, 0, 0.9, 'gem');

    const s5 = b.seg({ len: 46, w: 8.6, guard: true });
    b.blockWall(s5.mid - 4, 5, 3).coinDoubleRow(s5.z0 + 6, s5.z1 - 10, 6, 2.5);

    return b.finishDeck(34, 11.6, 23.2);
  }
);

const STAGE_10 = makeLevel(
  10,
  'Tilted Deck',
  'ocean',
  2,
  { cruiseSpeed: 11.1, maxSpeed: 20.8, magnetRadius: 1.48, oneTryEnabled: true, pinCount: 17 },
  (b) => {
    b.start(14, 8.6, true);

    const t1 = b.seg({ len: 56, w: 8.2, tiltSlope: 0.19, guard: 'none' });
    b.coinLine(t1.z0 + 6, t1.z1 - 6, 13, 2.2).gem(t1.mid - 10, -3.0).gem(t1.mid + 10, -3.0).giantStar(t1.mid, -2.5);

    const s1 = b.seg({ len: 46, w: 8.4, guard: true });
    b.bonusGate(s1.z0 + 6, 3).pillow(s1.mid, { speed: 1.42, maxAngle: 0.6, color: '#FFD93D' }).coinDoubleRow(s1.z0 + 10, s1.z1 - 6, 7, 2.5);

    const t2 = b.seg({ len: 58, w: 8.2, tiltSlope: -0.19, guard: 'none' });
    b.coinLine(t2.z0 + 6, t2.z1 - 6, 13, -2.2).gem(t2.mid - 10, 3.0).gem(t2.mid + 10, 3.0).giantStar(t2.mid, 2.5);

    const hp = b.seg({ len: 62, dy: -3.4, w: 9.0, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.boost(hp.z0 + 6, 0, 21.0).coinLine(hp.z0 + 10, hp.z1 - 8, 13, -3.4).coinLine(hp.z0 + 10, hp.z1 - 8, 13, 3.4);

    const t3 = b.seg({ len: 56, dx: -6.0, w: 7.6, tiltSlope: 0.17, curve: 'smooth', guard: 'none' });
    b.bonusGate(t3.z0 + 4, 3).pillow(t3.mid, { speed: 1.45, maxAngle: 0.58, phase: 1.2, color: '#5AC8FA' }).coinLine(t3.z0 + 10, t3.z1 - 6, 12, 1.8).gem(t3.mid + 12, -2.6);

    const t4 = b.seg({ len: 54, dx: 5.5, w: 7.6, tiltSlope: -0.18, curve: 'smooth', guard: 'none' });
    b.coinLine(t4.z0 + 6, t4.z1 - 6, 12, -1.8).gem(t4.mid - 8, 2.7).giantStar(t4.mid + 6, 2.4);

    const s2 = b.seg({ len: 48, w: 8.6, guard: true });
    b.blockWall(s2.mid - 4, 5, 3).coinDoubleRow(s2.z0 + 6, s2.z1 - 10, 7, 2.5);

    return b.finishDeck(34, 11.6, 23.2);
  }
);

const STAGE_11 = makeLevel(
  11,
  'Spike Reef',
  'ocean',
  3,
  { cruiseSpeed: 11.2, maxSpeed: 21.0, magnetRadius: 1.45, oneTryEnabled: true, pinCount: 18 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 62, w: 8.6, guard: true });
    b.spikeStrip(s1.z0 + 18, { xOffset: -2.0, width: 3.4, length: 1.8, popup: false })
      .spikeStrip(s1.z0 + 36, { xOffset: 2.0, width: 3.4, length: 1.8, popup: false })
      .spikeStrip(s1.z0 + 52, { xOffset: -2.0, width: 3.4, length: 1.8, popup: false })
      .coinLine(s1.z0 + 6, s1.z0 + 26, 6, 2.4)
      .gem(s1.z0 + 18, 2.6)
      .coinLine(s1.z0 + 30, s1.z0 + 44, 5, -2.4)
      .gem(s1.z0 + 36, -2.6)
      .gem(s1.z0 + 52, 2.6);

    const s2 = b.seg({ len: 54, dx: 6.0, w: 7.6, curve: 'smooth', guard: 'none' });
    b.spikeStrip(s2.mid, { xOffset: 0, width: 3.0, length: 1.8, popup: false })
      .coinLine(s2.z0 + 6, s2.z1 - 6, 11, -2.6)
      .coinLine(s2.z0 + 6, s2.z1 - 6, 11, 2.6)
      .giantStar(s2.mid, -2.6);

    const s3 = b.seg({ len: 62, w: 8.6, guard: true });
    b.bonusGate(s3.z0 + 6, 3)
      .bounce(s3.mid - 8, 0, 12.8)
      .spikeStrip(s3.mid - 2, { xOffset: 0, width: 5.8, length: 2.0, popup: false })
      .giantStar(s3.mid - 2, 0, 3.6)
      .coinLine(s3.mid + 8, s3.z1 - 10, 6, 0);
    const g1 = b.boostJump({ gapLen: 6.2, boostSpeed: 22.2, launchVy: 9.8 });
    b.gem(g1.mid, -2.0, 2.9).gem(g1.mid, 2.0, 2.9);

    const hp = b.seg({ len: 62, dy: -3.6, w: 9.2, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.bonusGate(hp.z0 + 6, 3)
      .coinLine(hp.z0 + 10, hp.z1 - 8, 12, 0, 2.8)
      .gem(hp.mid, -3.5)
      .gem(hp.mid, 3.5);

    const s4 = b.seg({ len: 56, dx: -5.5, w: 7.8, curve: 'smooth', guard: 'none' });
    b.spikeStrip(s4.z0 + 18, { xOffset: 2.0, width: 3.2, length: 1.8, popup: false })
      .spikeStrip(s4.z0 + 38, { xOffset: -2.0, width: 3.2, length: 1.8, popup: false })
      .coinLine(s4.z0 + 6, s4.z0 + 28, 7, -2.2)
      .coinLine(s4.z0 + 30, s4.z1 - 6, 7, 2.2)
      .gem(s4.z0 + 38, 2.4);

    const s5 = b.seg({ len: 54, w: 8.6, guard: true });
    b.spikeStrip(s5.mid - 6, { xOffset: -2.3, width: 3.0, length: 1.8, popup: false })
      .spikeStrip(s5.mid - 6, { xOffset: 2.3, width: 3.0, length: 1.8, popup: false })
      .giantStar(s5.mid - 6, 0)
      .blockWall(s5.mid + 10, 5, 2)
      .coinLine(s5.z0 + 6, s5.z1 - 12, 10, 0);

    return b.finishDeck(34, 11.8, 23.2);
  }
);

const STAGE_12 = makeLevel(
  12,
  'Lagoon Spin',
  'ocean',
  4,
  { cruiseSpeed: 11.3, maxSpeed: 21.0, magnetRadius: 1.42, oneTryEnabled: true, pinCount: 19 },
  (b) => {
    b.start(14, 8.6, true);

    const a1 = b.seg({ len: 58, w: 9.2, guard: true });
    b.sweeper(a1.mid, { radius: 3.9, speed: 1.38, color: '#FFD93D' })
      .coinDoubleRow(a1.z0 + 6, a1.z1 - 6, 10, 3.0)
      .gem(a1.mid, -3.4)
      .gem(a1.mid, 3.4)
      .giantStar(a1.mid, 0, 1.55);

    const t1 = b.seg({ len: 54, w: 8.0, tiltSlope: 0.17, guard: 'none' });
    b.spikeStrip(t1.mid, { xOffset: -2.0, width: 3.0, length: 1.8, popup: false })
      .coinLine(t1.z0 + 6, t1.z1 - 6, 12, 2.2)
      .gem(t1.mid, 2.6);

    const sp1 = b.splitBridges({ len: 68, spread: 4.3, leftWidth: 4.4, rightWidth: 3.0, rightKind: 'beam' });
    b.bonusGate(sp1.z0 + 2, 3)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 12, -4.3)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 9, 4.3, 0, 0.9, 'gem')
      .giantStar(sp1.mid, 4.3);

    const a2 = b.seg({ len: 62, w: 9.2, guard: 'none' });
    b.bonusGate(a2.z0 + 4, 3)
      .sweeper(a2.mid - 10, { radius: 4.0, speed: -1.55, color: '#FF7EB6' })
      .sweeper(a2.mid + 12, { radius: 4.0, speed: 1.6, phase: 1.2, color: '#5AC8FA' })
      .coinDoubleRow(a2.z0 + 10, a2.z1 - 6, 10, 3.0);

    const b1 = b.beam(38, { w: 2.9 });
    b.coinLine(b1.z0 + 4, b1.z1 - 4, 10, 0, 0, 0.9, 'gem').giantStar(b1.mid, 0);

    const t2 = b.seg({ len: 54, w: 8.0, tiltSlope: -0.17, guard: 'none' });
    b.coinLine(t2.z0 + 6, t2.z1 - 6, 12, -2.0).gem(t2.mid, 2.8);

    const a3 = b.seg({ len: 54, w: 9.0, guard: true });
    b.sweeper(a3.mid - 6, { radius: 3.8, speed: 1.5, color: '#FFD93D' })
      .blockWall(a3.mid + 10, 5, 3)
      .coinDoubleRow(a3.z0 + 6, a3.z1 - 10, 8, 2.8);

    return b.finishDeck(34, 11.8, 23.5);
  }
);

// ===========================================================================
// WORLD 4: STARRY GALAXY (Stages 13–16) — 500–560m courses (~45–54s)
// ===========================================================================

const STAGE_13 = makeLevel(
  13,
  'Star Bridges',
  'galaxy',
  1,
  { cruiseSpeed: 11.4, maxSpeed: 21.2, magnetRadius: 1.34, oneTryEnabled: true, pinCount: 19 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 38, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 6, 8, 0, 2.0);

    const m1 = b.movingBridge({ len: 38, w: 6.4, amp: 2.5, speed: 1.05, phase: 0 });
    b.coinLine(m1.z0 + 6, m1.z1 - 6, 8, 0, 0, 0.9, 'gem').giantStar(m1.mid, 0);

    const s2 = b.seg({ len: 54, w: 8.4, guard: true });
    b.bonusGate(s2.z0 + 6, 3)
      .pillow(s2.mid, { speed: 1.45, maxAngle: 0.6, color: '#C77DFF' })
      .coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 8, 2.5);

    const s3 = b.seg({ len: 52, dx: -6.0, dy: 2.2, w: 7.4, curve: 'smooth', guard: 'none' });
    b.spikeStrip(s3.mid, { xOffset: 1.8, width: 3.2, length: 1.8, popup: false })
      .coinLine(s3.z0 + 6, s3.z1 - 6, 11, -2.3)
      .gem(s3.mid, -2.5);

    const m2 = b.movingBridge({ len: 40, w: 6.0, amp: 2.7, speed: 1.2, phase: 1.5 });
    b.coinLine(m2.z0 + 6, m2.z1 - 6, 8, 0, 0, 0.9, 'gem').giantStar(m2.mid, 0);

    const s4 = b.seg({ len: 48, dy: -2.0, w: 8.4, guard: true });
    b.bonusGate(s4.z0 + 6, 3).coinDoubleRow(s4.z0 + 10, s4.z1 - 10, 6, 2.4);
    const g1 = b.boostJump({ gapLen: 6.4, boostSpeed: 22.4, launchVy: 9.9 });
    b.giantStar(g1.mid, 0, 3.1);

    const s5 = b.seg({ len: 52, w: 8.4, guard: true });
    b.pillow(s5.mid - 6, { speed: 1.5, maxAngle: 0.6, phase: 0.8, color: '#72EFDD' })
      .coinDoubleRow(s5.z0 + 8, s5.z1 - 6, 8, 2.6);

    const m3 = b.movingBridge({ len: 38, w: 5.9, amp: 2.8, speed: 1.25, phase: 2.6 });
    b.coinLine(m3.z0 + 6, m3.z1 - 6, 8, 0, 0, 0.9, 'gem');

    const s6 = b.seg({ len: 50, w: 8.8, guard: true });
    b.blockWall(s6.mid - 4, 5, 3).coinDoubleRow(s6.z0 + 6, s6.z1 - 10, 7, 2.5);

    return b.finishDeck(34, 11.8, 23.8);
  }
);

const STAGE_14 = makeLevel(
  14,
  'Upper Orbit',
  'galaxy',
  2,
  { cruiseSpeed: 11.5, maxSpeed: 21.4, magnetRadius: 1.32, oneTryEnabled: true, pinCount: 20 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 36, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 6, 7, 0);

    const t1 = b.splitTiers({ len: 70, lowerWidth: 8.4, upperWidth: 3.5, upperHeight: 3.5, lowerGuard: false });
    b.bounce(t1.z0 + 1.5, 0, 14.0, 1.75, t1.lowerY)
      .spikeStrip(t1.z0 + 28, { xOffset: -1.8, width: 3.4, length: 1.8, popup: false, yHint: t1.lowerY })
      .spikeStrip(t1.z0 + 48, { xOffset: 1.8, width: 3.4, length: 1.8, popup: false, yHint: t1.lowerY })
      .coinLine(t1.z0 + 10, t1.z1 - 10, 10, 0, 0, 0.9, 'gem', t1.upperY)
      .giantStar(t1.mid, 0, 1.4, t1.upperY)
      .coinLine(t1.z0 + 12, t1.z0 + 38, 6, 2.4, 0, 0.85, 'coin', t1.lowerY)
      .coinLine(t1.z0 + 42, t1.z1 - 10, 6, -2.4, 0, 0.85, 'coin', t1.lowerY);

    const s2 = b.seg({ len: 52, w: 8.6, guard: true });
    b.bonusGate(s2.z0 + 6, 3)
      .sweeper(s2.mid, { radius: 3.8, speed: 1.55, color: '#72EFDD' })
      .coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 8, 2.8);

    const s3 = b.seg({ len: 48, w: 8.2, tiltSlope: -0.17, guard: 'none' });
    b.coinLine(s3.z0 + 6, s3.z1 - 6, 11, -2.2).gem(s3.mid, 2.8);

    const t2 = b.splitTiers({ len: 70, lowerWidth: 8.4, upperWidth: 3.2, upperHeight: 3.5, lowerGuard: false });
    b.bounce(t2.z0 + 1.5, 0, 14.0, 1.75, t2.lowerY)
      .blockWall(t2.mid - 6, 4, 2, 0, t2.lowerY)
      .spikeStrip(t2.mid + 12, { xOffset: 0, width: 3.8, length: 1.8, popup: false, yHint: t2.lowerY })
      .coinLine(t2.z0 + 10, t2.z1 - 10, 10, 0, 0, 0.9, 'gem', t2.upperY)
      .giantStar(t2.mid, 0, 1.4, t2.upperY);

    const s4 = b.seg({ len: 52, dx: 5.5, w: 7.8, curve: 'smooth', guard: 'none' });
    b.bonusGate(s4.z0 + 6, 3).sweeper(s4.mid, { radius: 3.7, speed: -1.6, color: '#FF7EB6' }).coinDoubleRow(s4.z0 + 10, s4.z1 - 6, 8, 2.6);

    const t3 = b.splitTiers({ len: 68, lowerWidth: 8.4, upperWidth: 3.1, upperHeight: 3.5, lowerGuard: false });
    b.bounce(t3.z0 + 1.5, 0, 14.0, 1.75, t3.lowerY)
      .sweeper(t3.mid, { radius: 3.5, speed: 1.6, color: '#FFD93D', yHint: t3.lowerY })
      .coinLine(t3.z0 + 10, t3.z1 - 10, 9, 0, 0, 0.9, 'gem', t3.upperY)
      .giantStar(t3.mid, 0, 1.4, t3.upperY);

    const s5 = b.seg({ len: 48, w: 8.8, guard: true });
    b.blockWall(s5.mid - 4, 5, 3).coinDoubleRow(s5.z0 + 6, s5.z1 - 10, 7, 2.6);

    return b.finishDeck(34, 11.8, 23.8);
  }
);

const STAGE_15 = makeLevel(
  15,
  'Piston Pulse',
  'galaxy',
  3,
  { cruiseSpeed: 11.5, maxSpeed: 21.5, magnetRadius: 1.3, oneTryEnabled: true, pinCount: 21 },
  (b) => {
    b.start(14, 8.6, true);

    const a1 = b.seg({ len: 64, w: 7.4, guard: 'none' });
    b.pusher(a1.z0 + 16, 'left', { extendDist: 3.6, speed: 1.65, phase: 0, color: '#FF7EB6' })
      .pusher(a1.z0 + 34, 'right', { extendDist: 3.6, speed: 1.65, phase: 1.5, color: '#72EFDD' })
      .pusher(a1.z0 + 50, 'left', { extendDist: 3.6, speed: 1.7, phase: 3.0, color: '#FFD93D' })
      .coinLine(a1.z0 + 6, a1.z1 - 6, 15, 0, 2.2)
      .gem(a1.z0 + 16, -2.2)
      .gem(a1.z0 + 34, 2.2);

    const m1 = b.movingBridge({ len: 38, w: 6.2, amp: 2.5, speed: 1.15 });
    b.coinLine(m1.z0 + 6, m1.z1 - 6, 8, 0, 0, 0.9, 'gem').giantStar(m1.mid, 0);

    const a2 = b.seg({ len: 66, w: 7.4, guard: 'none' });
    b.bonusGate(a2.z0 + 4, 3)
      .pusher(a2.z0 + 18, 'right', { extendDist: 3.8, speed: 1.85, phase: 0.4, color: '#FFD93D' })
      .pusher(a2.z0 + 36, 'left', { extendDist: 3.8, speed: 1.85, phase: 2.0, color: '#FF7EB6' })
      .pusher(a2.z0 + 52, 'right', { extendDist: 3.8, speed: 1.85, phase: 3.6, color: '#72EFDD' })
      .coinLine(a2.z0 + 8, a2.z1 - 6, 15, 0, -2.3)
      .gem(a2.z0 + 36, -2.2);

    const b1 = b.beam(42, { w: 2.85 });
    b.coinLine(b1.z0 + 4, b1.z1 - 4, 11, 0, 0, 0.9, 'gem').giantStar(b1.mid, 0);

    const hp = b.seg({ len: 64, dy: -3.2, w: 9.0, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.bonusGate(hp.z0 + 6, 3)
      .coinLine(hp.z0 + 10, hp.z1 - 8, 13, -3.4)
      .coinLine(hp.z0 + 10, hp.z1 - 8, 13, 3.4)
      .giantStar(hp.mid, 0);

    const a3 = b.seg({ len: 64, w: 7.4, guard: 'none' });
    b.pusher(a3.z0 + 18, 'left', { extendDist: 3.8, speed: 1.9, phase: 0.2, color: '#FF7EB6' })
      .pusher(a3.z0 + 36, 'right', { extendDist: 3.8, speed: 1.9, phase: 1.8, color: '#FFD93D' })
      .pusher(a3.z0 + 52, 'left', { extendDist: 3.8, speed: 1.9, phase: 3.4, color: '#72EFDD' })
      .coinLine(a3.z0 + 6, a3.z1 - 6, 14, 0, 2.2);

    const s4 = b.seg({ len: 50, w: 8.8, guard: true });
    b.blockWall(s4.mid - 4, 5, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 7, 2.5);

    return b.finishDeck(34, 11.8, 24.0);
  }
);

const STAGE_16 = makeLevel(
  16,
  'Comet Spikes',
  'galaxy',
  4,
  { cruiseSpeed: 11.6, maxSpeed: 21.8, magnetRadius: 1.28, oneTryEnabled: true, pinCount: 22 },
  (b) => {
    b.start(14, 8.6, true);

    const a1 = b.seg({ len: 66, w: 8.4, guard: true });
    b.spikeStrip(a1.z0 + 18, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 3.1, phase: 0 })
      .spikeStrip(a1.z0 + 36, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 3.1, phase: 1.55 })
      .spikeStrip(a1.z0 + 54, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 3.1, phase: 0.6 })
      .coinDoubleRow(a1.z0 + 6, a1.z1 - 6, 12, 2.4)
      .gem(a1.z0 + 18, 0)
      .gem(a1.z0 + 36, 0)
      .giantStar(a1.z0 + 54, 0);

    const hp = b.seg({ len: 62, dy: -3.6, w: 9.0, kind: 'halfpipe', pipeDepth: 1.8, guard: true });
    b.coinLine(hp.z0 + 8, hp.z1 - 8, 13, -3.4).coinLine(hp.z0 + 8, hp.z1 - 8, 13, 3.4).giantStar(hp.mid, 0);

    const a2 = b.seg({ len: 68, w: 8.0, guard: 'none' });
    b.bonusGate(a2.z0 + 6, 3)
      .sweeper(a2.z0 + 24, { radius: 3.8, speed: 1.55, color: '#FF7EB6' })
      .spikeStrip(a2.z0 + 44, { xOffset: 0, width: 6.0, length: 2.0, popup: true, period: 2.9, phase: 0.7 })
      .spikeStrip(a2.z0 + 58, { xOffset: 0, width: 6.0, length: 2.0, popup: true, period: 2.9, phase: 2.1 })
      .coinDoubleRow(a2.z0 + 10, a2.z1 - 6, 11, 2.6)
      .gem(a2.z0 + 44, 0);

    const m1 = b.movingBridge({ len: 40, w: 6.0, amp: 2.6, speed: 1.2 });
    b.coinLine(m1.z0 + 6, m1.z1 - 6, 8, 0, 0, 0.9, 'gem').giantStar(m1.mid, 0);

    const a3 = b.seg({ len: 66, w: 8.2, guard: 'none' });
    b.bonusGate(a3.z0 + 6, 3)
      .pusher(a3.z0 + 22, 'right', { extendDist: 3.6, speed: 1.75, color: '#FFD93D' })
      .spikeStrip(a3.z0 + 40, { xOffset: 0, width: 6.2, length: 2.0, popup: true, period: 2.8, phase: 0.2 })
      .sweeper(a3.z0 + 56, { radius: 3.8, speed: -1.65, color: '#72EFDD' })
      .coinDoubleRow(a3.z0 + 10, a3.z1 - 6, 10, 2.5);

    const s4 = b.seg({ len: 52, w: 8.8, guard: true });
    b.spikeStrip(s4.mid - 8, { xOffset: 0, width: 6.0, length: 2.0, popup: true, period: 2.8, phase: 1.4 })
      .blockWall(s4.mid + 8, 5, 3)
      .coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 8, 2.5);

    return b.finishDeck(34, 12.0, 24.0);
  }
);

// ===========================================================================
// WORLD 5: FROSTY PEAKS (Stages 17–20) — 540–600m courses (~48–58s)
// ===========================================================================

const STAGE_17 = makeLevel(
  17,
  'Glacier Slide',
  'frost',
  1,
  { cruiseSpeed: 11.4, maxSpeed: 21.5, magnetRadius: 1.24, oneTryEnabled: true, pinCount: 22 },
  (b) => {
    b.start(14, 8.8, true);

    const i1 = b.ice(62, { w: 8.8, guard: true });
    b.boost(i1.z0 + 10, 0, 20.5).coinLine(i1.z0 + 6, i1.z1 - 6, 15, 0, 2.8).gem(i1.mid - 8, -3.2).gem(i1.mid + 8, 3.2);

    const i2 = b.ice(58, { dx: 6.5, w: 7.8, guard: 'none' });
    b.spikeStrip(i2.mid, { xOffset: -2.0, width: 3.2, length: 1.8, popup: false })
      .coinLine(i2.z0 + 6, i2.z1 - 6, 13, 2.4)
      .coinLine(i2.z0 + 6, i2.mid - 6, 4, -2.4)
      .coinLine(i2.mid + 6, i2.z1 - 6, 4, -2.4)
      .giantStar(i2.mid, 2.5);

    const i3 = b.ice(60, { w: 8.4, tiltSlope: 0.16, guard: 'none' });
    b.bonusGate(i3.z0 + 4, 3).coinLine(i3.z0 + 10, i3.z1 - 6, 14, 2.2).gem(i3.mid - 10, -3.0).gem(i3.mid + 10, -3.0).giantStar(i3.mid, -2.5);

    const hp = b.seg({ len: 62, dy: -3.6, w: 9.2, kind: 'halfpipe', pipeDepth: 1.75, guard: true });
    b.pillow(hp.mid, { speed: 1.45, maxAngle: 0.6, color: '#38BDF8' })
      .coinLine(hp.z0 + 8, hp.z1 - 8, 13, -3.4)
      .coinLine(hp.z0 + 8, hp.z1 - 8, 13, 3.4);

    const i4 = b.ice(60, { dx: -6.5, w: 8.0, guard: 'none' });
    b.bonusGate(i4.z0 + 4, 3).sweeper(i4.mid, { radius: 3.7, speed: 1.5, color: '#FFFFFF' }).coinLine(i4.z0 + 10, i4.z1 - 6, 14, 0, -2.5);

    const i5 = b.ice(58, { w: 8.2, tiltSlope: -0.16, guard: 'none' });
    b.coinLine(i5.z0 + 6, i5.z1 - 6, 13, -2.2).gem(i5.mid, 3.0).giantStar(i5.mid, 2.4);

    const s6 = b.seg({ len: 56, w: 8.8, guard: true });
    b.blockWall(s6.mid - 6, 5, 3).coinDoubleRow(s6.z0 + 6, s6.z1 - 10, 8, 2.6);

    return b.finishDeck(34, 12.0, 24.2);
  }
);

const STAGE_18 = makeLevel(
  18,
  'Frost Hammer',
  'frost',
  2,
  { cruiseSpeed: 11.4, maxSpeed: 21.6, magnetRadius: 1.22, oneTryEnabled: true, pinCount: 23 },
  (b) => {
    b.start(14, 8.8, true);

    const a1 = b.seg({ len: 68, w: 8.4, guard: true });
    b.hammer(a1.z0 + 22, { width: 4.6, length: 3.0, period: 3.3, phase: 0, color: '#38BDF8' })
      .hammer(a1.z0 + 46, { width: 4.6, length: 3.0, period: 3.3, phase: 1.65, color: '#60A5FA' })
      .coinLine(a1.z0 + 6, a1.z1 - 6, 15, 0)
      .gem(a1.z0 + 22, 0)
      .gem(a1.z0 + 46, 0)
      .giantStar(a1.z0 + 34, 0);

    const i1 = b.ice(56, { w: 7.8, guard: 'none' });
    b.coinDoubleRow(i1.z0 + 6, i1.z1 - 6, 10, 2.8);

    const a2 = b.seg({ len: 70, w: 8.2, guard: 'none' });
    b.bonusGate(a2.z0 + 4, 3)
      .hammer(a2.z0 + 22, { xOffset: -1.6, width: 4.2, length: 2.8, period: 3.0, phase: 0.4, color: '#38BDF8' })
      .hammer(a2.z0 + 42, { xOffset: 1.6, width: 4.2, length: 2.8, period: 3.0, phase: 1.9, color: '#818CF8' })
      .coinLine(a2.z0 + 8, a2.z1 - 10, 14, 0, 2.2)
      .gem(a2.z0 + 22, -1.6)
      .gem(a2.z0 + 42, 1.6);
    const g1 = b.boostJump({ gapLen: 6.4, boostSpeed: 22.5, launchVy: 9.9 });
    b.giantStar(g1.mid, 0, 3.1);

    const i2 = b.ice(62, { dx: 5.5, w: 8.0, guard: 'none' });
    b.bonusGate(i2.z0 + 6, 3)
      .spikeStrip(i2.mid, { xOffset: 0, width: 5.4, length: 1.8, popup: true, period: 3.0, phase: 0.5 })
      .coinDoubleRow(i2.z0 + 10, i2.z1 - 6, 10, 2.6);

    const a3 = b.seg({ len: 70, w: 8.2, guard: 'none' });
    b.hammer(a3.z0 + 18, { width: 4.6, length: 2.8, period: 2.9, phase: 0.2, color: '#60A5FA' })
      .spikeStrip(a3.z0 + 36, { xOffset: 0, width: 5.8, length: 1.8, popup: true, period: 2.9, phase: 1.5 })
      .hammer(a3.z0 + 54, { width: 4.6, length: 2.8, period: 2.9, phase: 1.6, color: '#38BDF8' })
      .coinLine(a3.z0 + 6, a3.z1 - 6, 15, 0)
      .giantStar(a3.z0 + 36, 0);

    const s4 = b.seg({ len: 54, w: 8.8, guard: true });
    b.blockWall(s4.mid - 6, 5, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 8, 2.6);

    return b.finishDeck(34, 12.0, 24.4);
  }
);

const STAGE_19 = makeLevel(
  19,
  'Icicle Beam',
  'frost',
  3,
  { cruiseSpeed: 11.5, maxSpeed: 21.8, magnetRadius: 1.2, oneTryEnabled: true, pinCount: 24 },
  (b) => {
    b.start(14, 8.6, true);

    const i1 = b.ice(38, { w: 8.0, guard: true });
    b.coinLine(i1.z0 + 4, i1.z1 - 4, 8, 0);

    const b1 = b.beam(42, { w: 2.75, icy: true });
    b.pusher(b1.mid, 'left', { edgeOffset: 1.5, extendDist: 2.8, speed: 1.6, color: '#7DD3FC' })
      .coinLine(b1.z0 + 4, b1.z1 - 4, 11, 0, 0, 0.9, 'gem')
      .giantStar(b1.mid, 0);

    const s1 = b.seg({ len: 38, w: 8.4, guard: true });
    b.bonusGate(s1.z0 + 6, 3).hammer(s1.mid + 2, { width: 4.4, length: 2.8, period: 3.1, phase: 0.2, color: '#38BDF8' });

    const tier = b.splitTiers({ len: 68, lowerWidth: 8.2, upperWidth: 3.1, upperHeight: 3.5, lowerGuard: false });
    b.bounce(tier.z0 + 1.5, 0, 14.0, 1.75, tier.lowerY)
      .blockWall(tier.mid - 6, 4, 2, 0, tier.lowerY)
      .spikeStrip(tier.mid + 12, { xOffset: 0, width: 5.6, length: 1.8, popup: true, period: 2.8, phase: 1.0, yHint: tier.lowerY })
      .coinLine(tier.z0 + 10, tier.z1 - 10, 10, 0, 0, 0.9, 'gem', tier.upperY)
      .giantStar(tier.mid, 0, 1.4, tier.upperY);

    const i2 = b.ice(58, { w: 7.8, tiltSlope: -0.17, guard: 'none' });
    b.bonusGate(i2.z0 + 4, 3).sweeper(i2.mid, { radius: 3.8, speed: 1.65, color: '#FFFFFF' }).coinDoubleRow(i2.z0 + 10, i2.z1 - 6, 10, 2.4);

    const b2 = b.beam(42, { w: 2.65, icy: true });
    b.coinLine(b2.z0 + 4, b2.z1 - 4, 11, 0, 0, 0.9, 'gem').giantStar(b2.mid, 0);

    const a3 = b.seg({ len: 60, w: 8.2, guard: 'none' });
    b.hammer(a3.mid - 10, { width: 4.5, length: 2.8, period: 2.9, phase: 0.8, color: '#38BDF8' })
      .pusher(a3.mid + 10, 'right', { extendDist: 3.6, speed: 1.8, color: '#7DD3FC' })
      .coinDoubleRow(a3.z0 + 6, a3.z1 - 6, 10, 2.5);

    const b3 = b.beam(36, { w: 2.7, icy: true });
    b.coinLine(b3.z0 + 4, b3.z1 - 4, 9, 0);

    const s4 = b.seg({ len: 48, w: 8.8, guard: true });
    b.blockWall(s4.mid - 4, 5, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 7, 2.5);

    return b.finishDeck(34, 12.0, 24.5);
  }
);

const STAGE_20 = makeLevel(
  20,
  'Avalanche Run',
  'frost',
  4,
  { cruiseSpeed: 11.7, maxSpeed: 22.0, magnetRadius: 1.18, oneTryEnabled: true, pinCount: 25 },
  (b) => {
    b.start(14, 8.6, true);

    const hp1 = b.seg({ len: 64, dy: -4.8, w: 9.2, kind: 'halfpipe', pipeDepth: 1.85, guard: true });
    b.boost(hp1.z0 + 8, 0, 21.8).coinLine(hp1.z0 + 10, hp1.z1 - 8, 13, -3.5).coinLine(hp1.z0 + 10, hp1.z1 - 8, 13, 3.5).giantStar(hp1.mid, 0);

    const i1 = b.ice(60, { w: 8.2, guard: 'none' });
    b.sweeper(i1.mid, { radius: 3.9, speed: -1.65, color: '#38BDF8' }).coinDoubleRow(i1.z0 + 6, i1.z1 - 6, 11, 2.8);

    const sp1 = b.splitBridges({ len: 68, spread: 4.4, leftWidth: 4.2, leftKind: 'ice', rightWidth: 2.8, rightKind: 'beam', rightIcy: true });
    b.bonusGate(sp1.z0 + 2, 3)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 12, -4.4)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 10, 4.4, 0, 0.9, 'gem')
      .giantStar(sp1.mid, 4.4);

    const a1 = b.seg({ len: 68, w: 8.2, guard: 'none' });
    b.bonusGate(a1.z0 + 4, 3)
      .hammer(a1.z0 + 20, { width: 4.6, length: 2.8, period: 2.9, phase: 0, color: '#60A5FA' })
      .hammer(a1.z0 + 38, { width: 4.6, length: 2.8, period: 2.9, phase: 1.45, color: '#38BDF8' })
      .spikeStrip(a1.z0 + 54, { xOffset: 0, width: 5.0, length: 1.8, popup: true, period: 2.8, phase: 0.7 })
      .coinLine(a1.z0 + 8, a1.z1 - 10, 14, 0)
      .gem(a1.z0 + 20, 0)
      .gem(a1.z0 + 38, 0);
    const g1 = b.boostJump({ gapLen: 6.4, boostSpeed: 22.8, launchVy: 10.0 });
    b.giantStar(g1.mid, 0, 3.1);

    const i2 = b.ice(64, { dx: -6.0, w: 8.0, tiltSlope: 0.16, guard: 'none' });
    b.coinLine(i2.z0 + 6, i2.z1 - 6, 14, 2.0).gem(i2.mid, -2.8);

    const hp2 = b.seg({ len: 62, dy: -4.2, w: 9.2, kind: 'halfpipe', pipeDepth: 1.8, guard: true });
    b.bonusGate(hp2.z0 + 6, 3)
      .boost(hp2.z0 + 10, 0, 22.0)
      .coinLine(hp2.z0 + 12, hp2.z1 - 8, 12, -3.5)
      .coinLine(hp2.z0 + 12, hp2.z1 - 8, 12, 3.5);

    const i3 = b.ice(56, { w: 8.6, guard: true });
    b.blockWall(i3.mid - 4, 6, 3).coinDoubleRow(i3.z0 + 6, i3.z1 - 10, 9, 2.6);

    return b.finishDeck(36, 12.2, 24.8);
  }
);

// ===========================================================================
// WORLD 6: LAVA TOYBOX (Stages 21–24) — 580–680m epic finales (~52–65s)
// ===========================================================================

const STAGE_21 = makeLevel(
  21,
  'Crumble Bridge',
  'lava',
  1,
  { cruiseSpeed: 11.6, maxSpeed: 22.0, magnetRadius: 1.16, oneTryEnabled: true, pinCount: 25 },
  (b) => {
    b.start(14, 8.6, true);

    const s1 = b.seg({ len: 38, w: 8.2, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 6, 8, 0).boost(s1.z1 - 3.0, 0, 20.5);

    const c1 = b.crumble(48, { w: 6.0 });
    b.coinDoubleRow(c1.z0 + 6, c1.z1 - 6, 10, 1.8).giantStar(c1.mid, 0, 1.5);

    const s2 = b.seg({ len: 54, w: 8.4, guard: true });
    b.bonusGate(s2.z0 + 6, 3)
      .hammer(s2.mid, { width: 4.6, length: 2.8, period: 3.0, phase: 0, color: '#FF595E' })
      .coinDoubleRow(s2.z0 + 10, s2.z1 - 6, 9, 2.6);

    const t1 = b.seg({ len: 54, dx: 6.0, w: 7.4, tiltSlope: 0.17, curve: 'smooth', guard: 'none' });
    b.spikeStrip(t1.mid, { xOffset: -2.0, width: 3.4, length: 1.8, popup: false })
      .coinLine(t1.z0 + 6, t1.z1 - 8, 12, 2.2)
      .giantStar(t1.mid, 2.4)
      .boost(t1.z1 - 3.0, 0, 21.0);

    const c2 = b.crumble(52, { w: 5.6 });
    b.coinLine(c2.z0 + 6, c2.z1 - 6, 12, 0, 1.5, 0.9, 'gem');

    const s3 = b.seg({ len: 58, w: 8.4, guard: 'none' });
    b.bonusGate(s3.z0 + 6, 3)
      .sweeper(s3.mid - 6, { radius: 3.8, speed: 1.6, color: '#FFD93D' })
      .pusher(s3.mid + 12, 'left', { extendDist: 3.6, speed: 1.8, color: '#FF922B' })
      .coinDoubleRow(s3.z0 + 10, s3.z1 - 10, 9, 2.5)
      .boost(s3.z1 - 3.0, 0, 21.2);

    const c3 = b.crumble(48, { w: 5.5 });
    b.coinDoubleRow(c3.z0 + 6, c3.z1 - 6, 9, 1.7).giantStar(c3.mid, 0, 1.5);

    const s4 = b.seg({ len: 54, w: 8.8, guard: true });
    b.blockWall(s4.mid - 4, 6, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 8, 2.6);

    return b.finishDeck(36, 12.2, 24.8);
  }
);

const STAGE_22 = makeLevel(
  22,
  'Hammer Foundry',
  'lava',
  2,
  { cruiseSpeed: 11.7, maxSpeed: 22.2, magnetRadius: 1.15, oneTryEnabled: true, pinCount: 26 },
  (b) => {
    b.start(14, 8.6, true);

    const a1 = b.seg({ len: 74, w: 8.2, guard: 'none' });
    b.hammer(a1.z0 + 18, { width: 4.6, length: 2.8, period: 2.8, phase: 0, color: '#FF595E' })
      .spikeStrip(a1.z0 + 36, { xOffset: 0, width: 6.2, length: 1.8, popup: true, period: 2.8, phase: 1.2 })
      .hammer(a1.z0 + 54, { width: 4.6, length: 2.8, period: 2.8, phase: 1.4, color: '#FF922B' })
      .coinLine(a1.z0 + 6, a1.z1 - 8, 16, 0)
      .gem(a1.z0 + 18, 0)
      .gem(a1.z0 + 36, 0)
      .gem(a1.z0 + 54, 0)
      .giantStar(a1.z0 + 36, 2.8)
      .boost(a1.z1 - 3.0, 0, 21.0);

    const c1 = b.crumble(44, { w: 5.8 });
    b.coinDoubleRow(c1.z0 + 6, c1.z1 - 6, 9, 1.8);

    const a2 = b.seg({ len: 74, w: 8.0, guard: 'none' });
    b.bonusGate(a2.z0 + 4, 3)
      .pusher(a2.z0 + 20, 'left', { extendDist: 3.8, speed: 1.9, phase: 0, color: '#FFD93D' })
      .hammer(a2.z0 + 38, { width: 4.8, length: 2.8, period: 2.7, phase: 0.6, color: '#FF595E' })
      .pusher(a2.z0 + 56, 'right', { extendDist: 3.8, speed: 1.9, phase: 1.8, color: '#FF7EB6' })
      .coinLine(a2.z0 + 8, a2.z1 - 6, 15, 0, 2.2)
      .gem(a2.z0 + 38, 0);

    const m1 = b.movingBridge({ len: 42, w: 5.8, amp: 2.7, speed: 1.25 });
    b.coinLine(m1.z0 + 6, m1.z1 - 6, 9, 0, 0, 0.9, 'gem').giantStar(m1.mid, 0);

    const a3 = b.seg({ len: 74, w: 8.2, guard: 'none' });
    b.bonusGate(a3.z0 + 4, 3)
      .sweeper(a3.z0 + 22, { radius: 4.0, speed: 1.75, color: '#FFD93D' })
      .hammer(a3.z0 + 42, { width: 4.8, length: 2.8, period: 2.7, phase: 0.2, color: '#FF922B' })
      .hammer(a3.z0 + 58, { width: 4.8, length: 2.8, period: 2.7, phase: 1.55, color: '#FF595E' })
      .coinDoubleRow(a3.z0 + 10, a3.z1 - 6, 12, 2.6);

    const c2 = b.crumble(44, { w: 5.6 });
    b.coinLine(c2.z0 + 6, c2.z1 - 6, 10, 0, 0, 0.9, 'gem');

    const a4 = b.seg({ len: 64, w: 8.6, guard: 'none' });
    b.sweeper(a4.mid - 6, { radius: 4.0, speed: -1.75, color: '#FF7EB6' })
      .giantStar(a4.mid - 6, 0, 1.55)
      .blockWall(a4.mid + 12, 6, 3)
      .coinDoubleRow(a4.z0 + 6, a4.z1 - 10, 9, 2.8);

    return b.finishDeck(36, 12.2, 25.0);
  }
);

const STAGE_23 = makeLevel(
  23,
  'Magma Gauntlet',
  'lava',
  3,
  { cruiseSpeed: 11.8, maxSpeed: 22.5, magnetRadius: 1.14, oneTryEnabled: true, pinCount: 27 },
  (b) => {
    b.start(14, 8.6, true);

    const t1 = b.seg({ len: 56, w: 7.8, tiltSlope: 0.2, guard: 'none' });
    b.spikeStrip(t1.mid, { xOffset: 1.8, width: 3.2, length: 1.8, popup: false })
      .coinLine(t1.z0 + 6, t1.z1 - 8, 12, -2.2)
      .gem(t1.mid, -2.6)
      .boost(t1.z1 - 3.0, 0, 21.0);

    const c1 = b.crumble(46, { w: 5.6 });
    b.coinLine(c1.z0 + 6, c1.z1 - 6, 11, 0, 0, 0.9, 'gem');

    const tier = b.splitTiers({ len: 68, lowerWidth: 8.2, upperWidth: 3.0, upperHeight: 3.5, lowerGuard: false });
    b.bounce(tier.z0 + 1.5, 0, 14.0, 1.75, tier.lowerY)
      .sweeper(tier.mid - 8, { radius: 3.6, speed: 1.7, color: '#FF922B', yHint: tier.lowerY })
      .spikeStrip(tier.mid + 12, { xOffset: 0, width: 6.0, length: 1.8, popup: true, period: 2.7, phase: 1.1, yHint: tier.lowerY })
      .coinLine(tier.z0 + 10, tier.z1 - 10, 10, 0, 0, 0.9, 'gem', tier.upperY)
      .giantStar(tier.mid, 0, 1.4, tier.upperY);

    const a1 = b.seg({ len: 66, w: 8.6, guard: 'none' });
    b.bonusGate(a1.z0 + 4, 3)
      .hammer(a1.z0 + 20, { width: 4.8, length: 2.8, period: 2.7, phase: 0, color: '#FF595E' })
      .sweeper(a1.z0 + 40, { radius: 4.0, speed: -1.8, color: '#FFD93D' })
      .pusher(a1.z0 + 56, 'left', { extendDist: 3.8, speed: 1.9, color: '#FF922B' })
      .coinDoubleRow(a1.z0 + 8, a1.z1 - 6, 11, 2.8);

    const b1 = b.beam(42, { w: 2.65 });
    b.coinLine(b1.z0 + 4, b1.z1 - 8, 10, 0, 0, 0.9, 'gem').giantStar(b1.mid, 0);
    const g1 = b.boostJump({ gapLen: 6.4, boostSpeed: 23.0, launchVy: 10.0, width: 2.5 });
    b.giantStar(g1.mid, 0, 3.1);

    const hp = b.seg({ len: 62, dy: -3.6, w: 9.2, kind: 'halfpipe', pipeDepth: 1.85, guard: true });
    b.bonusGate(hp.z0 + 6, 3).coinLine(hp.z0 + 10, hp.z1 - 8, 13, -3.5).coinLine(hp.z0 + 10, hp.z1 - 8, 13, 3.5);

    const a2 = b.seg({ len: 64, w: 8.2, guard: 'none' });
    b.hammer(a2.z0 + 20, { width: 4.8, length: 2.8, period: 2.7, phase: 0.9, color: '#FF595E' })
      .spikeStrip(a2.z0 + 40, { xOffset: 0, width: 6.2, length: 1.8, popup: true, period: 2.7, phase: 1.6 })
      .coinDoubleRow(a2.z0 + 6, a2.z1 - 6, 10, 2.6);

    const s4 = b.seg({ len: 52, w: 8.8, guard: true });
    b.blockWall(s4.mid - 4, 6, 3).coinDoubleRow(s4.z0 + 6, s4.z1 - 10, 8, 2.6);

    return b.finishDeck(36, 12.4, 25.2);
  }
);

const STAGE_24 = makeLevel(
  24,
  'Turbo Finale',
  'lava',
  4,
  { cruiseSpeed: 12.0, maxSpeed: 23.2, magnetRadius: 1.12, oneTryEnabled: true, pinCount: 28 },
  (b) => {
    b.start(14, 8.8, true);

    // Act 1: Sky jump onto Crumbling Lava Bridge
    const s1 = b.seg({ len: 44, dy: 2.2, w: 8.4, guard: true });
    b.coinLine(s1.z0 + 4, s1.z1 - 8, 9, 0);
    const g1 = b.boostJump({ gapLen: 6.6, boostSpeed: 22.8, launchVy: 10.0 });
    b.giantStar(g1.mid, 0, 3.1);

    const c1 = b.crumble(48, { w: 5.8 });
    b.coinDoubleRow(c1.z0 + 6, c1.z1 - 6, 10, 1.8);

    // Act 2: Comet Half-Pipe & Icy/Beam Split Bridges
    const hp = b.seg({ len: 64, dy: -4.2, w: 9.2, kind: 'halfpipe', pipeDepth: 1.85, guard: true });
    b.bonusGate(hp.z0 + 6, 3)
      .boost(hp.z0 + 10, 0, 22.5)
      .coinLine(hp.z0 + 12, hp.z1 - 8, 13, -3.5)
      .coinLine(hp.z0 + 12, hp.z1 - 8, 13, 3.5);

    const sp1 = b.splitBridges({ len: 68, spread: 4.4, leftWidth: 4.2, leftKind: 'ice', rightWidth: 2.75, rightKind: 'beam', rightIcy: true, dy: 1.5 });
    b.coinLine(sp1.z0 + 10, sp1.z1 - 10, 12, -4.4)
      .coinLine(sp1.z0 + 10, sp1.z1 - 10, 10, 4.4, 0, 0.9, 'gem')
      .giantStar(sp1.mid, 4.4);

    // Act 3: Full Hazard Gauntlet + Moving Bridge
    const a1 = b.seg({ len: 74, w: 8.2, guard: 'none' });
    b.bonusGate(a1.z0 + 4, 3)
      .hammer(a1.z0 + 20, { width: 4.8, length: 2.8, period: 2.7, phase: 0, color: '#FF595E' })
      .spikeStrip(a1.z0 + 38, { xOffset: 0, width: 6.2, length: 1.8, popup: true, period: 2.7, phase: 1.1 })
      .sweeper(a1.z0 + 56, { radius: 3.9, speed: 1.8, color: '#FFD93D' })
      .coinLine(a1.z0 + 8, a1.z1 - 6, 15, 0)
      .gem(a1.z0 + 20, 0)
      .gem(a1.z0 + 38, 0);

    const m1 = b.movingBridge({ len: 42, w: 5.8, amp: 2.8, speed: 1.25 });
    b.coinLine(m1.z0 + 6, m1.z1 - 6, 9, 0, 0, 0.9, 'gem').giantStar(m1.mid, 0);

    // Act 4: Elevated Split Tier + Tilted Piston Stretch + Crumble Finale!
    const tier = b.splitTiers({ len: 66, lowerWidth: 8.2, upperWidth: 3.0, upperHeight: 3.5, lowerGuard: false });
    b.bounce(tier.z0 + 1.5, 0, 14.0, 1.75, tier.lowerY)
      .sweeper(tier.mid, { radius: 3.6, speed: -1.75, color: '#FF7EB6', yHint: tier.lowerY })
      .coinLine(tier.z0 + 10, tier.z1 - 10, 10, 0, 0, 0.9, 'gem', tier.upperY);

    const t1 = b.seg({ len: 56, w: 8.0, tiltSlope: -0.18, guard: 'none' });
    b.bonusGate(t1.z0 + 4, 3)
      .pusher(t1.mid, 'right', { extendDist: 3.8, speed: 1.9, color: '#FF7EB6' })
      .coinLine(t1.z0 + 8, t1.z1 - 8, 12, -2.0)
      .boost(t1.z1 - 3.0, 0, 22.0);

    const c2 = b.crumble(44, { w: 5.6 });
    b.coinDoubleRow(c2.z0 + 6, c2.z1 - 6, 8, 1.8);

    const sFinal = b.seg({ len: 58, w: 9.0, guard: true });
    b.hammer(sFinal.z0 + 18, { width: 4.8, length: 2.8, period: 2.7, phase: 0.7, color: '#FF922B' })
      .blockWall(sFinal.z0 + 36, 6, 3)
      .coinDoubleRow(sFinal.z0 + 6, sFinal.z1 - 12, 9, 2.8);

    return b.finishDeck(38, 12.8, 26.0);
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
