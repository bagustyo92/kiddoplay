import { CITY_GRID } from './catalog';
import type {
  CityBlock,
  CityPlan,
  CityRoad,
  CosmoGulpChapterId,
  DistrictKind,
  GroundFeature,
  GroundFeatureKind,
  GroundRect,
  LaneLoop,
} from './types';

/*
 * Conventions shared with `art/ground.ts` and `levels.ts`:
 * - +x is east, -z is north (away from the camera).
 * - A block rectangle includes its pavement: the outer `sidewalk` strip on all four sides.
 * - Every half size is a world extent. Feature yaw is only ever 0 or PI, so rotating a rectangle by
 *   it changes nothing except which end is the front: +z for 0, -z for PI.
 * - Features of one block never overlap each other. A driveway also crosses the pavement, so the
 *   kerb drops there.
 * - Roads run the full length of the city and cross at the junctions.
 */

const { block: BLOCK, road: ROAD, sidewalk: SIDEWALK } = CITY_GRID;
const PITCH = BLOCK + ROAD;

/** Half size of the part of a block inside its pavement. */
export const BLOCK_INNER_HALF = BLOCK / 2 - SIDEWALK;
/** Distance from the road's centre line to the middle of a lane. */
export const LANE_OFFSET = ROAD / 4;

/** Deterministic Mulberry32 generator returning values in [0, 1). */
export function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type MapCell = 'D' | 'L' | 'S' | 'H' | 'P' | 'K' | '*';

const DISTRICT_OF: Record<MapCell, DistrictKind> = {
  D: 'downtown',
  L: 'plaza',
  S: 'shops',
  H: 'homes',
  P: 'park',
  K: 'parking',
  '*': 'park',
};

/**
 * Row 0 is the north side. Districts are spread evenly across the 5x5 grid so small, medium, and
 * large props appear in every quadrant. Landmark Plaza (`L`) sits prominently near upper-center and
 * the spawn park (`*`) sits near lower-center with guaranteed starter density.
 */
const DISTRICT_MAPS: ReadonlyArray<readonly string[]> = [
  ['SHDKP', 'DPLHS', 'KSDPH', 'HS*KD', 'PDHKS'],
  ['KHSPD', 'SDLPK', 'PHDSH', 'DK*HS', 'SHKDP'],
  ['DSHKP', 'HPLDS', 'SKHPD', 'PD*SH', 'KSDHK'],
];

type LoopBlocks = readonly [col0: number, row0: number, col1: number, row1: number];

/**
 * Loops are driven clockwise on the inner lane. Clockwise loops around separate groups of blocks
 * can share a road but never a lane, so vehicles never meet head on or cross.
 */
const LOOP_SETS: ReadonlyArray<readonly LoopBlocks[]> = [
  [[0, 0, 1, 2], [2, 0, 4, 1], [3, 2, 4, 4], [0, 3, 2, 4], [2, 2, 2, 2]],
  [[0, 0, 2, 1], [3, 0, 4, 2], [2, 3, 4, 4], [0, 2, 1, 4], [2, 2, 2, 2]],
  [[0, 0, 4, 1], [0, 2, 1, 4], [2, 2, 2, 4], [3, 2, 4, 4]],
];

const CHAPTER_SALT: Record<CosmoGulpChapterId, number> = {
  'sunny-toytown': 0,
  'golden-farmstead': 1,
  'coral-boardwalk': 2,
  'candy-carnival': 3,
  'starlight-metro': 4,
};

interface Grid {
  half: number;
  blocks: CityBlock[];
  roads: CityRoad[];
  junctions: GroundRect[];
  roadCentre: (i: number) => number;
}

function makeGrid(size: number, districtAt: (col: number, row: number) => DistrictKind): Grid {
  const half = (size * BLOCK + (size + 1) * ROAD) / 2;
  const roadCentre = (i: number): number => -half + ROAD / 2 + i * PITCH;
  const blockCentre = (i: number): number => -half + ROAD + BLOCK / 2 + i * PITCH;

  const blocks: CityBlock[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      blocks.push({
        col,
        row,
        district: districtAt(col, row),
        x: blockCentre(col),
        z: blockCentre(row),
        halfX: BLOCK / 2,
        halfZ: BLOCK / 2,
      });
    }
  }

  const roads: CityRoad[] = [];
  const junctions: GroundRect[] = [];
  for (let i = 0; i <= size; i++) {
    roads.push({ axis: 'z', x: roadCentre(i), z: 0, halfX: ROAD / 2, halfZ: half });
    roads.push({ axis: 'x', x: 0, z: roadCentre(i), halfX: half, halfZ: ROAD / 2 });
    for (let j = 0; j <= size; j++) {
      junctions.push({ x: roadCentre(i), z: roadCentre(j), halfX: ROAD / 2, halfZ: ROAD / 2 });
    }
  }
  return { half, blocks, roads, junctions, roadCentre };
}

function makeLoop(grid: Grid, [col0, row0, col1, row1]: LoopBlocks): LaneLoop {
  const west = grid.roadCentre(col0) + LANE_OFFSET;
  const east = grid.roadCentre(col1 + 1) - LANE_OFFSET;
  const north = grid.roadCentre(row0) + LANE_OFFSET;
  const south = grid.roadCentre(row1 + 1) - LANE_OFFSET;
  return {
    points: [
      { x: west, z: north },
      { x: east, z: north },
      { x: east, z: south },
      { x: west, z: south },
    ],
  };
}

/** Collects features in block-local coordinates. */
class BlockPainter {
  constructor(
    private readonly block: GroundRect,
    private readonly out: GroundFeature[],
  ) {}

  add(kind: GroundFeatureKind, x: number, z: number, halfX: number, halfZ: number, yaw = 0): void {
    this.out.push({ kind, x: this.block.x + x, z: this.block.z + z, halfX, halfZ, yaw });
  }
}

const PATH_HALF = 0.95;
const QUARTER = 4;
type ParkCorner = 'pond' | 'playground-mat' | 'flowerbed' | 'sandpit';

/** Two paths crossing in the middle, with something different in each corner. */
function paintQuarterPark(p: BlockPainter, corners: readonly ParkCorner[]): void {
  const arm = (BLOCK_INNER_HALF - PATH_HALF) / 2;
  p.add('path', 0, 0, PATH_HALF, BLOCK_INNER_HALF);
  p.add('path', -(PATH_HALF + arm), 0, arm, PATH_HALF);
  p.add('path', PATH_HALF + arm, 0, arm, PATH_HALF);
  for (let i = 0; i < 4; i++) {
    const x = i % 2 === 0 ? -QUARTER : QUARTER;
    const z = i < 2 ? -QUARTER : QUARTER;
    switch (corners[i]) {
      case 'pond':
        p.add('pond', x, z, 2.2, 1.9);
        break;
      case 'playground-mat':
        p.add('playground-mat', x, z, 2.1, 2.1);
        break;
      case 'sandpit':
        p.add('sandpit', x, z, 1.8, 1.8);
        break;
      default:
        p.add('flowerbed', x, z - 1.4, 2.1, 0.7);
        p.add('flowerbed', x, z + 1.4, 2.1, 0.7);
    }
  }
}

/** One big pond with a path all the way round it. */
function paintLakePark(p: BlockPainter): void {
  const ringX = 6;
  const ringZ = 5;
  const w = 0.8;
  p.add('pond', 0, 0, 4.3, 3.3);
  p.add('path', 0, -ringZ, ringX + w, w);
  p.add('path', 0, ringZ, ringX + w, w);
  p.add('path', -ringX, 0, w, ringZ - w);
  p.add('path', ringX, 0, w, ringZ - w);
  p.add('flowerbed', -3.4, -6.8, 2.2, 0.6);
  p.add('flowerbed', 3.4, -6.8, 2.2, 0.6);
  p.add('flowerbed', -3.4, 6.8, 2.2, 0.6);
  p.add('flowerbed', 3.4, 6.8, 2.2, 0.6);
}

/** Driveways cut the front row of houses into plots. No driveway means a full terrace. */
function paintHomes(p: BlockPainter, rng: () => number): void {
  const reach = 6.2;
  const plans: ReadonlyArray<readonly number[]> = [[-1.6, 6.3], [-6.3, 1.6], [0], []];
  const first = Math.floor(rng() * plans.length);
  const rows = [plans[first], plans[(first + 1 + Math.floor(rng() * 2)) % plans.length]];
  rows.forEach((row, side) => {
    const sign = side === 0 ? -1 : 1;
    for (const x of row) {
      p.add('driveway', x, sign * (BLOCK / 2 - reach / 2), 1.2, reach / 2, side === 0 ? Math.PI : 0);
    }
  });
}

function paintShops(p: BlockPainter, rng: () => number): void {
  if (rng() < 0.4) {
    p.add('plaza-tiles', 0, 3.3, BLOCK_INNER_HALF, 4.6);
  } else {
    p.add('plaza-tiles', 0, 0, 3, 3);
  }
}

/** Four bays per side on the west end of a central aisle, leaving room on the east for a flanking shop/townhouse and kiosk. */
function paintParking(p: BlockPainter): void {
  p.add('driveway', 0, 0, BLOCK / 2, 2.6);
  for (let i = 0; i < 4; i++) {
    const x = -6.2 + i * 2.6;
    p.add('parking-bay', x, -4.85, 1.25, 2.05, 0);
    p.add('parking-bay', x, 4.85, 1.25, 2.05, Math.PI);
  }
}

/** Tiles in the shape of a plus, with a flowerbed in each corner. The landmark stands in the middle. */
function paintPlaza(p: BlockPainter): void {
  const bed = 1.35;
  const inner = BLOCK_INNER_HALF - bed * 2;
  const corner = BLOCK_INNER_HALF - bed;
  p.add('plaza-tiles', 0, 0, BLOCK_INNER_HALF, inner);
  p.add('plaza-tiles', 0, -corner, inner, bed);
  p.add('plaza-tiles', 0, corner, inner, bed);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add('flowerbed', sx * corner, sz * corner, bed, bed);
}

/** Most downtown blocks swap one corner building for a pocket square with a fountain and street clutter. */
function paintDowntown(p: BlockPainter, rng: () => number): void {
  if (rng() < 0.25) return;
  const sx = rng() < 0.5 ? -1 : 1;
  p.add('plaza-tiles', sx * 4.1, 4.1, 3.4, 3.4);
}

function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildCityPlan(chapterId: CosmoGulpChapterId, seed: number): CityPlan {
  const rng = createSeededRng(Math.imul(seed >>> 0, 0x9e3779b1) ^ (CHAPTER_SALT[chapterId] * 7919 + 17));
  const size = CITY_GRID.cols;
  const map = DISTRICT_MAPS[Math.floor(rng() * DISTRICT_MAPS.length)];
  const mirror = rng() < 0.5;
  const cellAt = (col: number, row: number): MapCell => map[row][mirror ? size - 1 - col : col] as MapCell;

  const grid = makeGrid(size, (col, row) => DISTRICT_OF[cellAt(col, row)]);
  const features: GroundFeature[] = [];
  const spawn = { x: 0, z: 0 };

  let parksPainted = 0;
  for (const block of grid.blocks) {
    const painter = new BlockPainter(block, features);
    switch (block.district) {
      case 'park':
        if (cellAt(block.col, block.row) === '*') {
          spawn.x = block.x;
          spawn.z = block.z;
          paintQuarterPark(painter, shuffled(['pond', 'playground-mat', 'flowerbed', 'sandpit'], rng));
        } else if (parksPainted++ % 2 === 0) {
          paintLakePark(painter);
        } else {
          paintQuarterPark(painter, shuffled(['playground-mat', 'flowerbed', 'flowerbed', 'sandpit'], rng));
        }
        break;
      case 'homes':
        paintHomes(painter, rng);
        break;
      case 'shops':
        paintShops(painter, rng);
        break;
      case 'parking':
        paintParking(painter);
        break;
      case 'plaza':
        paintPlaza(painter);
        break;
      case 'downtown':
        paintDowntown(painter, rng);
        break;
    }
  }

  const loops = LOOP_SETS[Math.floor(rng() * LOOP_SETS.length)];
  return {
    half: grid.half,
    blocks: grid.blocks,
    roads: grid.roads,
    junctions: grid.junctions,
    features,
    lanes: loops.map((loop) => makeLoop(grid, loop)),
    spawn,
  };
}

/** One park block with a road round it, small enough that nothing is ever out of reach. */
export function buildTutorialPlan(): CityPlan {
  const grid = makeGrid(1, () => 'park');
  const features: GroundFeature[] = [];
  paintQuarterPark(new BlockPainter(grid.blocks[0], features), ['flowerbed', 'pond', 'sandpit', 'flowerbed']);
  return {
    half: grid.half,
    blocks: grid.blocks,
    roads: grid.roads,
    junctions: grid.junctions,
    features,
    lanes: [makeLoop(grid, [0, 0, 0, 0])],
    spawn: { x: 0, z: 0 },
  };
}
