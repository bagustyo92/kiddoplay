import {
  ACCENT_PALETTE,
  CITY_GRID,
  COSMO_GULP_BURSTS,
  COSMO_GULP_CHAPTER_BY_ID,
  COSMO_GULP_PILOTS,
  COSMO_GULP_RINGS,
  COSMO_GULP_TRAILS,
  COSMO_GULP_VORTICES,
  HOLE_LEVELS,
  PROP_SPECS,
  RIVAL_NAMES,
  SIGNATURE_TOY,
  getCosmeticById,
  getPartByLevelId,
  getPartsForChapter,
} from './catalog';
import { BLOCK_INNER_HALF, buildCityPlan, buildTutorialPlan, createSeededRng } from './cityLayout';
import { LanePath, type TrafficStart } from './traffic';
import type {
  AlienRingEntity,
  ChapterDef,
  CityBlock,
  CityPlan,
  CosmoGulpChapterId,
  CosmoGulpMatchConfig,
  GroundFeature,
  GroundFeatureKind,
  GroundRect,
  PartDef,
  PropArchetypeId,
  PropBehavior,
  PropInstance,
  RivalPersona,
  StageGoal,
} from './types';

export { createSeededRng } from './cityLayout';

export interface LevelLayoutResult {
  plan: CityPlan;
  /** Everything in the city, then `spareCount` hidden objects the engine brings in during play. */
  props: PropInstance[];
  spareCount: number;
  /** The props that drive, with their place on the traffic loops. */
  traffic: TrafficStart[];
  rings: AlienRingEntity[];
  goal: StageGoal;
  star2Score: number;
  star3Score: number;
  /** Seconds, or -1 when untimed. */
  timeLimitSec: number;
  hasLandmark: boolean;
}

export const LANE_HALF_WIDTH = 1.3;
export const SCRAMBLE_TIME_SEC = 180;
/** Signature toys out at the start of a collecting stage. The rest arrive as the hole grows. */
export const FIRST_TOY_WAVE = 4;
const SIDEWALK_MID = CITY_GRID.sidewalk / 2;
const INNER = BLOCK_INNER_HALF;
const SPAWN_CLEAR = 2.3;

const parseHex = (hex: string): number => Number.parseInt(hex.slice(1), 16);
const pick = <T>(rng: () => number, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

const FOLIAGE: Record<CosmoGulpChapterId, readonly number[]> = {
  'sunny-toytown': [0x5fae4b, 0x78bd52, 0x4a9a58, 0x8ec65a],
  'golden-farmstead': [0x86a53c, 0xc79a34, 0x6b9440, 0xa8b04a],
  'coral-boardwalk': [0x3fae74, 0x5fbf6b, 0x2f9c7c, 0x86c95e],
  'candy-carnival': [0xf08fb0, 0x6cc7a4, 0xe8739c, 0x8fd08a],
  'starlight-metro': [0x37b8a6, 0x4f9fd0, 0x58cf9b, 0x7a8fe0],
};

/** Main and second colour must be further apart than this, or a house looks painted in one colour. */
export const MIN_ACCENT_DISTANCE = 120;

/** Straight-line distance in sRGB, 0..441. */
export function colorDistance(a: number, b: number): number {
  return Math.hypot((a >> 16) - (b >> 16), ((a >> 8) & 255) - ((b >> 8) & 255), (a & 255) - (b & 255));
}

/** Objects whose colour is part of what they are. Everything else takes a chapter colour. */
const OWN_COLOR: Partial<Record<PropArchetypeId, number>> = {
  'cone': 0xf07a32,
  'hydrant': 0xe64a3b,
  'taxi': 0xf5b52e,
  'duck': 0xf7cf4a,
  'golden-truck': 0xffc83d,
  'golden-ufo': 0xffd659,
  'golden-relic': 0xffd24c,
  'power-magnet': 0xe64a3b,
  'power-turbo': 0x2d8fd5,
  'star-crate': 0xf5b52e,
};

const BEHAVIOR: Partial<Record<PropArchetypeId, PropBehavior>> = {
  'toy-ball': 'rolling',
  'pinata': 'pinata',
  'golden-truck': 'loot-convoy',
  'golden-ufo': 'loot-convoy',
  'landmark': 'landmark',
  'golden-relic': 'relic',
  'power-magnet': 'powerup',
  'power-turbo': 'powerup',
  'star-crate': 'powerup',
};

/** Surfaces an object may stand on, besides plain lawn and pavement. */
const OPEN_SURFACES: readonly GroundFeatureKind[] = ['plaza-tiles', 'playground-mat', 'sandpit'];

function allowedOn(id: PropArchetypeId): readonly GroundFeatureKind[] {
  const family = PROP_SPECS[id].family;
  if (family === 'vehicle') return ['driveway', 'parking-bay'];
  if (family === 'building') return id === 'kiosk' ? ['plaza-tiles'] : [];
  if (family === 'landmark') return ['plaza-tiles'];
  if (id === 'duck') return ['pond', 'plaza-tiles'];
  if (id === 'toy-ball') return [...OPEN_SURFACES, 'path', 'pond'];
  if (id === 'flower-patch' || id === 'bush') return ['flowerbed', 'plaza-tiles'];
  if (id === 'tree-round' || id === 'tree-tall') return ['flowerbed', 'plaza-tiles'];
  if (family === 'figure' || family === 'pickup' || family === 'toy') return [...OPEN_SURFACES, 'path'];
  return OPEN_SURFACES;
}

export const overlaps = (a: GroundRect, b: GroundRect, gap = 0): boolean =>
  Math.abs(a.x - b.x) < a.halfX + b.halfX + gap && Math.abs(a.z - b.z) < a.halfZ + b.halfZ + gap;

const contains = (outer: GroundRect, inner: GroundRect): boolean =>
  Math.abs(inner.x - outer.x) + inner.halfX <= outer.halfX + 1e-6 &&
  Math.abs(inner.z - outer.z) + inner.halfZ <= outer.halfZ + 1e-6;

/** World-aligned box round an object at any yaw. */
export function footprintOf(id: PropArchetypeId, x: number, z: number, yaw: number): GroundRect {
  const spec = PROP_SPECS[id];
  const c = Math.abs(Math.cos(yaw));
  const s = Math.abs(Math.sin(yaw));
  return { x, z, halfX: c * spec.halfX + s * spec.halfZ, halfZ: s * spec.halfX + c * spec.halfZ };
}

/** The strip of road each traffic loop drives through. Parked things keep out of it. */
export function laneCorridors(plan: CityPlan): GroundRect[] {
  const out: GroundRect[] = [];
  for (const lane of plan.lanes) {
    lane.points.forEach((a, i) => {
      const b = lane.points[(i + 1) % lane.points.length];
      out.push({
        x: (a.x + b.x) / 2,
        z: (a.z + b.z) / 2,
        halfX: Math.abs(a.x - b.x) / 2 + LANE_HALF_WIDTH,
        halfZ: Math.abs(a.z - b.z) / 2 + LANE_HALF_WIDTH,
      });
    });
  }
  return out;
}

type Side = 'n' | 's' | 'e' | 'w';
const SIDES: readonly Side[] = ['s', 'n', 'e', 'w'];
const SIDE_YAW: Record<Side, number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

interface PlaceOptions {
  behavior?: PropBehavior;
  color?: number;
  /** Extra clear space kept round the object. */
  gap?: number;
}

/** Fills one city. Every object goes through `place`, which refuses anything that would not fit. */
class CityBuilder {
  readonly props: PropInstance[] = [];
  private readonly boxes: GroundRect[] = [];
  private readonly corridors: GroundRect[];
  /** In a collecting stage the ordinary toys give way, so the wanted ones only come from the parade. */
  standIn: { wanted: PropArchetypeId; instead: PropArchetypeId } | null = null;
  private lastColor = 0;
  private lastFoliage = 0;
  private lastAccent = 0;
  private readonly lastVariant = new Map<PropArchetypeId, number>();

  constructor(
    readonly plan: CityPlan,
    readonly chapter: ChapterDef,
    readonly rng: () => number,
  ) {
    this.corridors = laneCorridors(plan);
  }

  private stepIndex(last: number, length: number): number {
    return (last + 1 + Math.floor(this.rng() * (length - 1))) % length;
  }

  private colorFor(id: PropArchetypeId): number {
    const own = OWN_COLOR[id];
    if (own !== undefined) return own;
    const family = PROP_SPECS[id].family;
    if (family === 'landmark') return parseHex(this.chapter.accentHex);
    if (family === 'nature' && id !== 'flower-patch' && id !== 'fountain') {
      const greens = FOLIAGE[this.chapter.id];
      this.lastFoliage = this.stepIndex(this.lastFoliage, greens.length);
      return greens[this.lastFoliage];
    }
    const palette = family === 'building' ? this.chapter.buildingPalette : this.chapter.propPalette;
    this.lastColor = this.stepIndex(this.lastColor, palette.length);
    return palette[this.lastColor % palette.length];
  }

  /** A second colour that stands out from the main one and from the previous object's accent. */
  private accentFor(color: number): number {
    let accent = this.stepIndex(this.lastAccent, ACCENT_PALETTE.length);
    for (let i = 0; i < ACCENT_PALETTE.length && colorDistance(color, ACCENT_PALETTE[accent]) < MIN_ACCENT_DISTANCE; i++) {
      accent = (accent + 1) % ACCENT_PALETTE.length;
    }
    return accent;
  }

  /** Adds without any check. For vehicles on lanes and for the hidden spares. */
  add(id: PropArchetypeId, x: number, z: number, yaw: number, opts: PlaceOptions = {}): PropInstance {
    const spec = PROP_SPECS[id];
    const variant = this.lastVariant.has(id) ? this.lastVariant.get(id)! + 1 : Math.floor(this.rng() * 6);
    this.lastVariant.set(id, variant);
    const color = opts.color ?? this.colorFor(id);
    this.lastAccent = this.accentFor(color);
    const natural = spec.family === 'nature' && id !== 'fountain';
    const prop: PropInstance = {
      id: this.props.length,
      archetype: id,
      behavior: opts.behavior ?? BEHAVIOR[id] ?? 'static',
      level: spec.level,
      radius: Math.max(spec.halfX, spec.halfZ),
      xpValue: spec.xp,
      scoreValue: spec.score,
      x,
      y: 0,
      z,
      prevX: x,
      prevZ: z,
      prevYaw: yaw,
      vx: 0,
      vz: 0,
      yaw,
      tiltX: 0,
      tiltZ: 0,
      tiltVx: 0,
      tiltVz: 0,
      scale: natural ? 0.86 + this.rng() * 0.14 : 1,
      scaleY: natural ? 0.85 + this.rng() * 0.25 : spec.family === 'building' ? 0.94 + this.rng() * 0.1 : 1,
      colorHex: color,
      accentIndex: this.lastAccent,
      variant,
      state: 'sleeping',
      swallowProgress: 0,
      swallowedBy: -1,
      wiggleHint: 0,
      boingTimer: 0,
      activeSlot: -1,
    };
    this.props.push(prop);
    this.boxes.push(footprintOf(id, x, z, yaw));
    return prop;
  }

  fits(id: PropArchetypeId, x: number, z: number, yaw: number, gap = 0.06): boolean {
    const { plan } = this;
    const box = footprintOf(id, x, z, yaw);
    if (Math.abs(x) + box.halfX > plan.half || Math.abs(z) + box.halfZ > plan.half) return false;
    const onBlock = plan.blocks.some((b) => contains(b, box));
    if (!onBlock) {
      if (PROP_SPECS[id].family !== 'vehicle' && id !== 'cone' && PROP_SPECS[id].family !== 'pickup') return false;
      if (plan.blocks.some((b) => overlaps(b, box))) return false;
      if (plan.junctions.some((j) => overlaps(j, box))) return false;
      if (this.corridors.some((c) => overlaps(c, box))) return false;
    } else {
      const allowed = allowedOn(id);
      for (const f of plan.features) {
        if (overlaps(f, box) && !allowed.includes(f.kind)) return false;
      }
    }
    if (Math.hypot(x - plan.spawn.x, z - plan.spawn.z) < SPAWN_CLEAR + Math.max(box.halfX, box.halfZ)) return false;
    for (const other of this.boxes) if (overlaps(other, box, gap)) return false;
    return true;
  }

  place(asked: PropArchetypeId, x: number, z: number, yaw = 0, opts: PlaceOptions = {}): PropInstance | null {
    const id = this.standIn?.wanted === asked ? this.standIn.instead : asked;
    return this.fits(id, x, z, yaw, opts.gap) ? this.add(id, x, z, yaw, opts) : null;
  }
}

/** Places things relative to one block: `u` runs along a street front, `v` goes inward from it. */
class BlockSite {
  readonly features: GroundFeature[];

  constructor(
    readonly city: CityBuilder,
    readonly block: CityBlock,
  ) {
    this.features = city.plan.features.filter((f) => overlaps(block, f));
  }

  get rng(): () => number {
    return this.city.rng;
  }

  toWorld(side: Side, u: number, v: number): { x: number; z: number } {
    const { x, z } = this.block;
    switch (side) {
      case 's':
        return { x: x + u, z: z + INNER - v };
      case 'n':
        return { x: x - u, z: z - INNER + v };
      case 'e':
        return { x: x + INNER - v, z: z - u };
      case 'w':
        return { x: x - INNER + v, z: z + u };
    }
  }

  local(id: PropArchetypeId, x: number, z: number, yaw = 0, opts?: PlaceOptions): PropInstance | null {
    return this.city.place(id, this.block.x + x, this.block.z + z, yaw, opts);
  }

  front(id: PropArchetypeId, side: Side, u: number, v: number, turn = 0, opts?: PlaceOptions): PropInstance | null {
    const p = this.toWorld(side, u, v);
    return this.city.place(id, p.x, p.z, SIDE_YAW[side] + turn, opts);
  }

  /** Lines a street front with buildings, evenly spaced, leaving out plots taken by a feature. */
  row(side: Side, ids: readonly PropArchetypeId[], from: number, to: number, setback: number, minGap = 0.25): number {
    const depth = Math.max(...ids.map((id) => PROP_SPECS[id].halfZ * 2));
    const cuts: Array<[number, number]> = [];
    for (const f of this.features) {
      const mid = this.toWorld(side, 0, setback + depth / 2);
      const along = side === 'n' || side === 's' ? 'x' : 'z';
      const strip: GroundRect =
        along === 'x'
          ? { x: mid.x, z: mid.z, halfX: INNER, halfZ: depth / 2 }
          : { x: mid.x, z: mid.z, halfX: depth / 2, halfZ: INNER };
      if (!overlaps(strip, f)) continue;
      const sign = side === 's' || side === 'w' ? 1 : -1;
      const centre = (along === 'x' ? f.x - this.block.x : f.z - this.block.z) * sign;
      const half = along === 'x' ? f.halfX : f.halfZ;
      cuts.push([centre - half, centre + half]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    cuts.push([to, to]);

    let turn = 0;
    let placed = 0;
    let start = from;
    for (const [cutFrom, cutTo] of cuts) {
      const room = Math.min(cutFrom, to) - start;
      const chosen: PropArchetypeId[] = [];
      let used = 0;
      for (let miss = 0; miss < ids.length; ) {
        const id = ids[turn % ids.length];
        const need = PROP_SPECS[id].halfX * 2 + minGap;
        turn++;
        if (used + need <= room + 1e-6) {
          chosen.push(id);
          used += need;
          miss = 0;
        } else {
          miss++;
        }
      }
      const spacing = chosen.length ? (room - used) / chosen.length + minGap : 0;
      let u = start + spacing / 2;
      for (const id of chosen) {
        const spec = PROP_SPECS[id];
        u += spec.halfX;
        if (this.front(id, side, u, setback + spec.halfZ, 0, { gap: 0.02 })) placed++;
        u += spec.halfX + spacing;
      }
      start = Math.max(start, cutTo);
    }
    return placed;
  }

  /** A straight run of fence or hedge pieces. */
  line(id: 'fence' | 'hedge', side: Side, from: number, to: number, v: number): void {
    const pitch = PROP_SPECS[id].halfX * 2 + 0.12;
    const count = Math.floor((to - from + 0.12) / pitch);
    const start = (from + to) / 2 - ((count - 1) * pitch) / 2;
    const paint = id === 'hedge' ? FOLIAGE[this.city.chapter.id] : this.city.chapter.propPalette;
    const color = pick(this.rng, paint);
    for (let i = 0; i < count; i++) this.front(id, side, start + i * pitch, v, 0, { color });
  }
}

const TOYS: readonly PropArchetypeId[] = ['toy-ball', 'toy-block', 'gift-box', 'cupcake'];

interface Furniture {
  items: readonly PropArchetypeId[];
  chance: number;
}

const FURNITURE: Record<CityBlock['district'], Furniture> = {
  park: { items: ['trash-bin', 'bollard', 'hydrant', 'bench', 'sign-post'], chance: 0.6 },
  homes: { items: ['mailbox', 'trash-bin', 'hydrant', 'mailbox', 'scooter'], chance: 0.55 },
  shops: { items: ['bollard', 'trash-bin', 'bench', 'scooter', 'sign-post', 'mailbox'], chance: 0.6 },
  parking: { items: ['sign-post', 'bollard', 'trash-bin', 'hydrant'], chance: 0.5 },
  downtown: { items: ['bollard', 'trash-bin', 'bench', 'hydrant', 'mailbox'], chance: 0.58 },
  plaza: { items: ['bollard', 'bench', 'trash-bin', 'bollard'], chance: 0.7 },
};

function furnishPavement(site: BlockSite, index: number, nearSpawn: boolean): void {
  const { items, chance } = FURNITURE[site.block.district];
  const { rng } = site;
  let turn = index * 2;
  for (const side of SIDES) {
    const lit = index % 2 === 0 ? side === 's' || side === 'n' : side === 'e' || side === 'w';
    if (lit) site.front('street-lamp', side, 3.8, -SIDEWALK_MID);
    if ((side === 's' || side === 'n') && index % 5 === 1 && site.block.district !== 'parking') {
      site.front('bus-stop', side, -1.4, -SIDEWALK_MID);
    }
    for (const u of [-6.6, -1.4, 7.1]) {
      const id = nearSpawn ? pick(rng, ['cone', 'hydrant', 'trash-bin', 'mailbox', 'bollard'] as const) : items[turn++ % items.length];
      if (nearSpawn || rng() < chance * (u > 0 ? 0.2 : 0.68)) {
        site.front(id, side, u, -SIDEWALK_MID, id === 'scooter' ? Math.PI / 2 : 0);
      }
    }
  }
  if ((site.block.col + site.block.row) % 2 === 0 && site.block.row < 4) site.front('traffic-light', 's', 8.75, -SIDEWALK_MID);
}

function fillPark(site: BlockSite, isSpawn: boolean): void {
  const { rng, block } = site;
  for (const f of site.features) {
    const x = f.x - block.x;
    const z = f.z - block.z;
    switch (f.kind) {
      case 'pond': {
        const count = f.halfX > 3 ? 5 : 4;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + 0.5;
          site.local('duck', x + Math.cos(a) * f.halfX * 0.62, z + Math.sin(a) * f.halfZ * 0.62, a, { behavior: 'walker' });
        }
        break;
      }
      case 'playground-mat':
        site.local('slide', x - 1.25, z, 0);
        site.local('toy-ball', x + 0.2, z - 1.5);
        site.local('toy-ball', x + 1.5, z + 1.5);
        site.local('toy-block', x + 0.2, z + 1.3, 0.1);
        site.local('toy-block', x + 1.5, z - 1.2, 0.2);
        site.local('gift-box', x + 0.3, z - 0.1, 0.1);
        site.local('peg-figure', x + 1.5, z + 0.2, 1, { behavior: 'walker' });
        break;
      case 'sandpit':
        for (const [dx, dz] of [[-1.1, -1.1], [0.2, -0.4], [1.2, 1.1], [-0.9, 1.0]]) {
          site.local('toy-block', x + dx, z + dz, rng() * 1.5);
        }
        site.local('toy-ball', x + 1.2, z - 1.2);
        site.local('peg-figure', x - 0.4, z + 0.3, 0, { behavior: 'walker' });
        break;
      case 'flowerbed': {
        const n = Math.max(1, Math.floor((f.halfX * 2) / 1.08));
        for (let i = 0; i < n; i++) site.local('flower-patch', x + (i - (n - 1) / 2) * 1.08, z);
        break;
      }
    }
  }

  const lake = site.features.some((f) => f.kind === 'pond' && f.halfX > 3);
  if (isSpawn) {
    // A ring of toys so that the first drag in any direction finds something to eat.
    const starters: readonly PropArchetypeId[] = ['toy-ball', 'cupcake', 'toy-block', 'gift-box'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.26;
      const r = i % 2 === 0 ? 3.1 : 4.3;
      site.local(starters[i % 4], Math.sin(a) * r, Math.cos(a) * r, a);
    }
    for (const s of [-1, 1]) {
      site.local('flower-patch', s * 1.7, -7.2);
      site.local('flower-patch', s * 1.7, 7.2);
      site.local('cupcake', s * 7.2, -1.8);
      site.local('gift-box', s * 7.2, 1.8, 0.4);
    }
    site.local('kiosk', -6.6, -6.7, Math.PI / 4);
    site.local('bush', 7.0, -7.0);
    site.local('bush', -7.0, 7.0);
    site.local('peg-figure', 5.6, 0, -1.5, { behavior: 'walker' });
    site.local('peg-figure', 0, -5.8, 0, { behavior: 'walker' });
    return;
  }

  if (lake) {
    for (const s of [-1, 1]) {
      site.local(s < 0 ? 'tree-round' : 'tree-tall', s * 6.9, -6.9);
      site.local(s < 0 ? 'tree-tall' : 'tree-round', s * 6.9, 6.9);
    }
    site.local('kiosk', -5.4, 6.7, 0);
    site.local('scooter', 5.4, 6.8, Math.PI / 2);
    site.local('bench', 0, 6.8, 0);
    site.local('peg-figure', -6, 1.5, 0, { behavior: 'walker' });
    site.local('peg-figure', 3, 5, 1, { behavior: 'walker' });
    return;
  }

  // Domino run beside the path, plus mixed-tier park furniture & perimeter kiosk/fountain.
  for (let i = 0; i < 5; i++) site.local('toy-block', 1.46, -7.3 + i * 1.12, 0, { behavior: 'domino' });
  for (const [x, z] of [[-7.25, -7.25], [7.25, -7.25], [-7.25, 7.25], [7.25, 7.25]] as const) {
    site.local(rng() < 0.5 ? 'tree-round' : 'tree-tall', x, z, 0);
  }
  site.local('picnic-table', -2.3, 7.0);
  site.local('bench', -1.5, -2.2, Math.PI / 2);
  site.local('balloon-cart', 3.2, 7.2);
  site.local('kiosk', -4.2, -6.7, Math.PI);
  for (const s of [-1, 1]) {
    site.local('bush', s * 7.1, 1.75);
    site.local('bush', s * 7.1, -1.75);
    site.local('bush', s * 7.1, 4);
  }
  site.local('peg-figure', 0, 4.5, 0, { behavior: 'walker' });
  site.local('peg-figure', -4.5, 0, 0, { behavior: 'walker' });
}

const GARDENS = 5;

function fillHomes(site: BlockSite): void {
  const { rng } = site;
  const cornerBig = rng() < 0.55;
  const terrace: readonly PropArchetypeId[] = cornerBig ? ['townhouse', 'cottage', 'shop'] : ['townhouse'];
  const villas: readonly PropArchetypeId[] = cornerBig ? ['apartment', 'cottage', 'townhouse'] : ['cottage', 'townhouse'];
  let deepest = 0;
  for (const side of ['n', 's'] as const) {
    const sign = side === 'n' ? -1 : 1;
    const drives = site.features.filter((f) => f.kind === 'driveway' && Math.sign(f.z - site.block.z) === sign);
    const setback = drives.length ? 1.15 : 0.3;
    site.row(side, drives.length ? villas : terrace, -INNER, INNER, setback, 0.3);
    deepest = Math.max(deepest, setback + 4.2);
    for (const d of drives) {
      if (rng() < 0.78) {
        site.local(rng() < 0.72 ? 'car' : 'van', d.x - site.block.x, sign * 5.4, side === 'n' ? Math.PI : 0);
      }
      const u = (d.x - site.block.x) * sign;
      site.front('flower-patch', side, u - 1.85, 0.56);
    }
  }

  const depth = INNER - deepest;
  const kind = rng() < 0.5 ? 'hedge' : 'fence';
  site.line(kind, 'e', -depth, depth, 0.45);
  site.line(kind, 'w', -depth, depth, 0.45);
  // Back gardens, one per plot. The order changes per block, so no two lawns are the same.
  const first = Math.floor(rng() * GARDENS);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 3.7;
    const z = i % 2 === 0 ? -0.7 : 0.7;
    switch ((first + i) % GARDENS) {
      case 0:
        site.local('tree-round', x, z);
        site.local('flower-patch', x + 0.4, z > 0 ? z - 1.7 : z + 1.7);
        break;
      case 1:
        site.local('picnic-table', x, z);
        break;
      case 2:
        site.local('tree-tall', x, z);
        site.local('toy-ball', x + 0.9, z > 0 ? z - 1.6 : z + 1.6);
        break;
      case 3:
        site.local('bush', x - 0.7, z);
        site.local(pick(rng, TOYS), x + 0.7, -z, 0.3);
        break;
      default:
        site.local('bench', x, z);
        site.local('bush', x, z > 0 ? z - 1.5 : z + 1.5);
    }
  }
}

function fillShops(site: BlockSite, index: number): void {
  const midRise = index % 3 === 0;
  const fronts: readonly PropArchetypeId[] = midRise
    ? ['office', 'cafe', 'shop']
    : index % 2 === 0
      ? ['shop', 'cafe', 'shop']
      : ['cafe', 'shop', 'shop'];
  site.row('n', fronts, -INNER, INNER, 0.2, 0.12);
  const market = site.features.some((f) => f.halfX > 5);
  if (market) {
    for (let i = 0; i < 3; i++) site.local('kiosk', (i - 1) * 4.6, 1.9, 0);
    for (const s of [-1, 1]) {
      site.local('picnic-table', s * 2.6, 4.9);
      site.local(s < 0 ? 'tree-round' : 'tree-tall', s * 6.7, 6.6);
      site.local('peg-figure', s * 4.6, 6, 0, { behavior: 'walker' });
    }
    // A row of seats, planters and scooters between the shops' back doors and the market.
    for (const s of [-1, 1]) {
      site.local('bench', s * 2.3, -2.3);
      site.local('bush', s * 4.4, -2.4);
      site.local('scooter', s * 6.4, -2.4, Math.PI / 2);
    }
    site.local('balloon-cart', 0, 6.6);
    site.local('pinata', -6.6, 3.9);
    site.local('gift-box', 6.6, 3.9, 0.3);
    site.local('cupcake', 5.4, 3.9);
    return;
  }
  site.row('s', index % 2 === 0 ? ['shop', 'cafe'] : ['cafe', 'shop'], -INNER, INNER, 0.2, 0.12);
  // One side stays open, so the courtyard is never sealed off from a small hole.
  site.row(index % 2 === 0 ? 'e' : 'w', ['shop', 'cafe'], -3.45, 3.45, 0.2);
  const open = index % 2 === 0 ? -1 : 1;
  site.local('tree-round', 0, 0);
  site.local('picnic-table', 0, 2.2);
  site.local('gift-box', -1.8, -1.8);
  site.local('kiosk', open * 5.2, -1.4, open * (Math.PI / 2));
  site.local('scooter', open * 6.4, 1.3, open * (Math.PI / 2));
  site.local('scooter', open * 6.4, 2.3, open * (Math.PI / 2));
  site.local('bush', open * 4.2, 2.2);
  site.local('cupcake', -open * 1.4, 2.1);
}

function fillParking(site: BlockSite): void {
  const { rng } = site;
  const parked: readonly PropArchetypeId[] = ['car', 'taxi', 'van', 'car', 'ice-cream-van', 'truck', 'car'];
  let turn = Math.floor(rng() * parked.length);
  for (const f of site.features) {
    if (f.kind !== 'parking-bay' || rng() > 0.78) continue;
    site.local(parked[turn++ % parked.length], f.x - site.block.x, f.z - site.block.z, f.yaw, { gap: 0.02 });
  }
  // Flanking building strip on the east side keeps parking blocks mixed-tier.
  site.local(rng() < 0.5 ? 'shop' : 'townhouse', 5.3, -5.2, Math.PI);
  site.local('kiosk', 5.3, 4.9, 0);
  site.local('cone', -5.4, 0);
  site.local('cone', -1.8, 0.6);
  site.local('scooter', 5.4, 6.7, Math.PI / 2);
  site.line('hedge', 's', -INNER, 2.6, 0.42);
}

function fillDowntown(site: BlockSite, index: number): void {
  const big: readonly PropArchetypeId[] = ['office', 'apartment', 'tower', 'apartment', 'office'];
  for (let i = 0; i < 4; i++) {
    const west = i % 2 === 0;
    const north = i < 2;
    const id = big[(index * 3 + i) % big.length];
    // Seat buildings near the block rim so the central boulevard stays wide enough for mid-level holes.
    const x = (west ? -1 : 1) * (INNER - 0.2 - PROP_SPECS[id].halfX);
    const z = (north ? -1 : 1) * (INNER - 0.2 - PROP_SPECS[id].halfZ);
    site.local(id, x, z, north ? Math.PI : 0);
  }
  // Street-level clutter and low-tier pickups along the open central boulevard and pocket plaza.
  for (const x of [-4.4, 0, 4.4]) site.local(x === 0 ? 'bush' : 'tree-tall', x, 0);
  site.local('cone', -6.8, 0);
  site.local('scooter', 6.8, 0, Math.PI / 2);
  for (const f of site.features) {
    if (f.kind !== 'plaza-tiles') continue;
    const x = f.x - site.block.x;
    const z = f.z - site.block.z;
    site.local('fountain', x, z);
    const sx = x >= 0 ? 1 : -1;
    site.local('kiosk', x - sx * 2.2, z + 2.4, 0);
    site.local('bench', x + sx * 2.1, z + 2.7, 0);
    site.local('toy-ball', x + sx * 2.4, z - 2.3);
    site.local('cupcake', x + sx * 0.2, z - 2.8);
    site.local('gift-box', x - sx * 2.4, z - 2.2, 0.4);
    site.local('flower-patch', x - sx * 2.5, z + 0.2);
  }
}

function fillPlaza(site: BlockSite, hasLandmark: boolean): void {
  site.local(hasLandmark ? 'landmark' : 'fountain', 0, 0);
  for (const f of site.features) {
    if (f.kind !== 'flowerbed') continue;
    const x = f.x - site.block.x;
    const z = f.z - site.block.z;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) site.local('flower-patch', x + sx * 0.72, z + sz * 0.72, sx);
  }
  for (const s of [-1, 1]) {
    site.local('kiosk', s * 6.5, 0, (s * Math.PI) / 2);
    site.local('bench', s * 2.6, 7.2);
    site.local('bench', s * 2.6, -7.2, Math.PI);
    site.local('peg-figure', s * 5.4, 4.6, 0, { behavior: 'walker' });
    site.local('tree-tall', s * 4.6, -6.6);
  }
  site.local('balloon-cart', 0, 6.6);
  site.local('pinata', 0, -6.4);
}

/** Parked vehicles end this far from the middle of a block, clear of the zebra crossings. */
const KERB_REACH = 7;

/** Parked vehicles along kerbs without traffic, and two closed lanes marked with cones. */
function fillKerbs(city: CityBuilder, limit: number): void {
  const vehicles: readonly PropArchetypeId[] = ['car', 'taxi', 'car', 'truck', 'car', 'van', 'bus', 'car', 'scooter', 'ice-cream-van'];
  const { rng } = city;
  let turn = Math.floor(rng() * vehicles.length);
  let parked = 0;
  let roadworks = 0;
  const order = city.plan.blocks.slice();
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const block of order) {
    const site = new BlockSite(city, block);
    for (const side of SIDES) {
      if (roadworks < 2 && rng() < 0.3) {
        let cones = 0;
        for (let i = 0; i < 5; i++) if (site.front('cone', side, -3.2 + i * 1.6, -2.5 - (i % 2) * 0.9)) cones++;
        if (cones) {
          roadworks++;
          continue;
        }
      }
      for (const u of [-5, 0, 5]) {
        if (parked >= limit || rng() > 0.5) continue;
        const id = vehicles[turn % vehicles.length];
        if (Math.abs(u) + PROP_SPECS[id].halfZ > KERB_REACH) {
          turn++;
          continue;
        }
        const v = -(CITY_GRID.sidewalk + 0.22 + PROP_SPECS[id].halfX);
        if (site.front(id, side, u, v, -Math.PI / 2)) {
          parked++;
          turn++;
        }
      }
    }
  }
}

function placeRelics(city: CityBuilder): void {
  const { plan } = city;
  const wanted: ReadonlyArray<readonly CityBlock['district'][]> = [['park'], ['homes'], ['plaza', 'downtown']];
  const spots: ReadonlyArray<readonly [number, number]> = [
    [0, -7.0], [0, 0], [0, 6.4], [-3.4, 0], [3.4, 0], [6.8, 3], [-6.8, 3], [3.2, -3.4], [-3.2, 3.6], [0, 4.9], [6, 0], [-6, 0],
    [8.7, 5.6], [-8.7, 5.6], [5.6, 8.7],
  ];
  for (const districts of wanted) {
    const blocks = plan.blocks.filter((b) => districts.includes(b.district) && (b.x !== plan.spawn.x || b.z !== plan.spawn.z));
    const first = Math.floor(city.rng() * blocks.length);
    search: for (let i = 0; i < blocks.length; i++) {
      const block = blocks[(first + i) % blocks.length];
      for (const [x, z] of spots) if (city.place('golden-relic', block.x + x, block.z + z)) break search;
    }
  }
}

/** The first of the chapter's toys, on street corners in different blocks. */
function placeSignatureToys(city: CityBuilder, toy: PropArchetypeId, count: number): void {
  const blocks = city.plan.blocks.filter((b) => b.x !== city.plan.spawn.x || b.z !== city.plan.spawn.z);
  const first = Math.floor(city.rng() * blocks.length);
  let placed = 0;
  for (let i = 0; i < blocks.length * 4 && placed < count; i++) {
    const block = blocks[(first + i * 7) % blocks.length];
    const corner = Math.floor(i / blocks.length) + i;
    const sx = corner % 2 === 0 ? -1 : 1;
    const sz = corner % 4 < 2 ? -1 : 1;
    if (city.place(toy, block.x + sx * 8.75, block.z + sz * 7.9, corner, { behavior: 'static' })) placed++;
  }
}

function addTraffic(city: CityBuilder, count: number): TrafficStart[] {
  const fleet: readonly PropArchetypeId[] = ['car', 'taxi', 'bus', 'car', 'van', 'truck', 'car', 'ice-cream-van', 'taxi', 'car', 'scooter', 'van', 'car', 'bus'];
  const paths = city.plan.lanes.map((l) => new LanePath(l));
  const total = paths.reduce((sum, path) => sum + path.length, 0);
  const starts: TrafficStart[] = [];
  paths.forEach((path, lane) => {
    // The longest loops get the most vehicles, and none is left empty.
    const quota = Math.max(1, Math.round((path.length / total) * count));
    for (let i = 0; i < quota; i++) {
      const distance = ((i + 0.35) / quota) * path.length;
      path.locate(distance);
      const { id } = city.add(fleet[starts.length % fleet.length], path.x, path.z, path.yaw, { behavior: 'vehicle' });
      starts.push({ id, lane, distance });
    }
  });
  return starts;
}

/** Upper limit for one stage, hidden spares included. */
export const MAX_PROPS = 760;
/** Room kept free for traffic, roadworks and spares, which are added last. */
const RESERVED = 70;

/** Hidden objects of a fixed kind per slot, so an id never changes shape once the stage has started. */
function addSpares(city: CityBuilder, goal: StageGoal): number {
  const kinds: Array<readonly [PropArchetypeId, number]> = [
    ['power-magnet', 2],
    ['power-turbo', 2],
    ['star-crate', 2],
    ['cupcake', 12],
    ['gift-box', 12],
    ['golden-truck', 1],
    ['golden-ufo', 1],
  ];
  if (city.chapter.midEventKind === 'pinata-rain') kinds.push(['pinata', 6]);
  if (city.chapter.midEventKind === 'rolling-convoy') kinds.push(['toy-ball', 8]);
  if (goal.kind === 'collect') kinds.push([goal.archetype, goal.target]);
  const before = city.props.length;
  for (const [id, count] of kinds) {
    for (let i = 0; i < count; i++) {
      const prop = city.add(id, 0, 0, 0, { behavior: BEHAVIOR[id] ?? 'static' });
      prop.state = 'swallowed';
      prop.y = -40;
    }
  }
  return city.props.length - before;
}

function makeRing(
  id: number,
  x: number,
  z: number,
  cosmetics: Pick<AlienRingEntity, 'name' | 'persona' | 'pilotId' | 'ringId' | 'trailId' | 'vortexId' | 'burstId'>,
): AlienRingEntity {
  const ring = getCosmeticById(COSMO_GULP_RINGS, cosmetics.ringId);
  const radius = HOLE_LEVELS[0].radius;
  return {
    id,
    isPlayer: id === 0,
    ...cosmetics,
    colorHex: parseHex(ring.primaryHex),
    accentHex: parseHex(ring.accentHex),
    x,
    z,
    prevX: x,
    prevZ: z,
    vx: 0,
    vz: 0,
    facingYaw: 0,
    radius,
    prevRadius: radius,
    targetRadius: radius,
    level: 1,
    xp: 0,
    levelProgress: 0,
    score: 0,
    combo: 1,
    comboCount: 0,
    comboTimer: 0,
    bestCombo: 1,
    surgeCharge: 0,
    surgeTimer: 0,
    magnetTimer: 0,
    turboTimer: 0,
    boingFlashTimer: 0,
    dizzyTimer: 0,
    celebrateTimer: 0,
    dangerTimer: 0,
    feverActive: false,
    swallowedCount: 0,
    rivalsEaten: 0,
    respawnTimer: 0,
    shieldTimer: 0,
    eliminated: false,
  };
}

const PERSONA_ORDER: readonly RivalPersona[] = ['grazer', 'racer', 'hunter', 'sneak'];

function makeRings(config: CosmoGulpMatchConfig, plan: CityPlan, rivalCount: number, rng: () => number): AlienRingEntity[] {
  const playerVortex = config.vortexId ?? 'cosmic-nebula';
  const playerBurst = config.burstId ?? 'classic-star';
  const player = makeRing(0, plan.spawn.x, plan.spawn.z, {
    name: 'You',
    persona: null,
    pilotId: config.pilotId,
    ringId: config.ringId,
    trailId: config.trailId,
    vortexId: playerVortex,
    burstId: playerBurst,
  });
  const rings = [player];
  const pilots = COSMO_GULP_PILOTS.filter((p) => p.id !== config.pilotId);
  const styles = COSMO_GULP_RINGS.filter((r) => r.id !== config.ringId);
  const trails = COSMO_GULP_TRAILS.filter((t) => t.id !== config.trailId);
  const vortices = COSMO_GULP_VORTICES;
  const bursts = COSMO_GULP_BURSTS;
  // Prefer junctions well away from spawn; fall back to all inner junctions when spawning up to 12 rivals.
  const farSpots = plan.junctions.filter(
    (j) => Math.hypot(j.x - plan.spawn.x, j.z - plan.spawn.z) > 32 && Math.abs(j.x) < plan.half - 8 && Math.abs(j.z) < plan.half - 8,
  );
  const innerSpots = plan.junctions.filter(
    (j) => Math.abs(j.x) < plan.half - 8 && Math.abs(j.z) < plan.half - 8,
  );
  const spots = farSpots.length >= rivalCount ? farSpots : innerSpots.length >= rivalCount ? innerSpots : plan.junctions;
  const used = new Set<number>();
  for (let i = 0; i < rivalCount; i++) {
    let bestIdx = Math.floor(rng() * spots.length);
    let bestDist = -1;
    for (let si = 0; si < spots.length; si++) {
      if (used.has(si) && used.size < spots.length) continue;
      const s = spots[si];
      let nearest = i === 0 ? rng() * 10 : Math.hypot(player.x - s.x, player.z - s.z) * 0.45;
      for (let r = 1; r < rings.length; r++) nearest = Math.min(nearest, Math.hypot(rings[r].x - s.x, rings[r].z - s.z));
      if (nearest > bestDist) {
        bestDist = nearest;
        bestIdx = si;
      }
    }
    used.add(bestIdx);
    const best = spots[bestIdx];
    rings.push(
      makeRing(i + 1, best.x, best.z, {
        name: RIVAL_NAMES[i % RIVAL_NAMES.length],
        persona: PERSONA_ORDER[i % PERSONA_ORDER.length],
        pilotId: pilots[i % pilots.length].id,
        ringId: styles[i % styles.length].id,
        trailId: trails[i % trails.length].id,
        vortexId: vortices[(i + 1) % vortices.length].id,
        burstId: bursts[(i + 1) % bursts.length].id,
      }),
    );
  }
  return rings;
}

function buildTutorialLayout(config: CosmoGulpMatchConfig): LevelLayoutResult {
  const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
  const plan = buildTutorialPlan();
  const rng = createSeededRng(config.seed || 1601);
  const city = new CityBuilder(plan, chapter, rng);

  // The cars wait on the lawn's edge, close to the first toys. Small enough for the hole at LV 2.
  for (const s of [-1, 1]) {
    const car = city.add('car', s * 4.6, -14.2, (s * Math.PI) / 2);
    car.level = 2;
  }
  fillPark(new BlockSite(city, plan.blocks[0]), true);
  furnishPavement(new BlockSite(city, plan.blocks[0]), 0, true);

  const rings = makeRings(config, plan, 0, rng);
  const pilots = COSMO_GULP_PILOTS.filter((p) => p.id !== config.pilotId);
  const styles = COSMO_GULP_RINGS.filter((r) => r.id !== config.ringId);
  const buddy = makeRing(1, 0, 13, {
    name: RIVAL_NAMES[1],
    persona: 'grazer',
    pilotId: pilots[0].id,
    ringId: styles[0].id,
    trailId: 'solar-spark',
    vortexId: COSMO_GULP_VORTICES[1].id,
    burstId: COSMO_GULP_BURSTS[1].id,
  });
  rings.push(buddy);

  const goal: StageGoal = { kind: 'level', target: 3 };
  return { plan, props: city.props, spareCount: 0, traffic: [], rings, goal, star2Score: 150, star3Score: 280, timeLimitSec: -1, hasLandmark: false };
}

function partFor(config: CosmoGulpMatchConfig): PartDef {
  if (config.mode === 'campaign') return getPartByLevelId(config.levelId);
  const parts = getPartsForChapter(config.chapterId);
  return parts[Math.min(parts.length, Math.max(1, config.partIndex)) - 1];
}

function timeLimit(config: CosmoGulpMatchConfig, part: PartDef): number {
  if (config.mode === 'rival-scramble') return SCRAMBLE_TIME_SEC;
  if (config.mode === 'free-sweep' || config.difficulty === 'cozy' || config.mode === 'tutorial') return -1;
  return config.difficulty === 'turbo' ? Math.round(part.targetTimeSec * 1.15) : Math.round(part.targetTimeSec * 1.4);
}

export function buildLevelLayout(config: CosmoGulpMatchConfig): LevelLayoutResult {
  if (config.mode === 'tutorial') return buildTutorialLayout(config);

  const chapter = COSMO_GULP_CHAPTER_BY_ID[config.chapterId];
  const part = partFor(config);
  const seed = config.seed || part.seed;
  const plan = buildCityPlan(config.chapterId, seed);
  const rng = createSeededRng(seed);
  const city = new CityBuilder(plan, chapter, rng);
  const hasLandmark = config.mode === 'campaign' && part.hasLandmark;
  const goal: StageGoal = config.mode === 'campaign' ? part.goal : { kind: 'level', target: 10 };

  if (goal.kind === 'collect') {
    city.standIn = { wanted: goal.archetype, instead: goal.archetype === 'toy-ball' ? 'toy-block' : 'toy-ball' };
  }
  const sites = plan.blocks.map((b) => new BlockSite(city, b));
  sites.forEach((site, i) => {
    const isSpawn = site.block.x === plan.spawn.x && site.block.z === plan.spawn.z;
    switch (site.block.district) {
      case 'park':
        fillPark(site, isSpawn);
        break;
      case 'homes':
        fillHomes(site);
        break;
      case 'shops':
        fillShops(site, i);
        break;
      case 'parking':
        fillParking(site);
        break;
      case 'downtown':
        fillDowntown(site, i);
        break;
      case 'plaza':
        fillPlaza(site, hasLandmark);
        break;
    }
  });
  placeRelics(city);
  if (goal.kind === 'collect') {
    city.standIn = null;
    placeSignatureToys(city, SIGNATURE_TOY[chapter.id], FIRST_TOY_WAVE);
  }
  sites.forEach((site, i) => {
    furnishPavement(site, i, site.block.x === plan.spawn.x && site.block.z === plan.spawn.z);
  });
  fillKerbs(city, Math.min(20, MAX_PROPS - RESERVED - city.props.length));
  const traffic = addTraffic(city, 12);
  const spareCount = addSpares(city, goal);

  let rivalCount = 0;
  if (config.mode !== 'free-sweep') {
    rivalCount = config.mode === 'rival-scramble' ? 12 : part.rivalCount;
    if (config.difficulty === 'cozy') rivalCount = Math.max(6, rivalCount - 2);
  }

  const scale = config.mode === 'rival-scramble' ? 0.85 : 1;
  return {
    plan,
    props: city.props,
    spareCount,
    traffic,
    rings: makeRings(config, plan, rivalCount, rng),
    goal,
    star2Score: Math.round(part.star2Score * scale),
    star3Score: Math.round(part.star3Score * scale),
    timeLimitSec: timeLimit(config, part),
    hasLandmark,
  };
}
