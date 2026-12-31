/**
 * Fast, low-allocation 2D Spatial Hash Grid for O(1) broadphase queries.
 * Pure TypeScript — zero DOM, zero Three.js dependencies.
 *
 * Uses numeric packed cell keys `((cx + 512) << 12) | (cz + 512)` to avoid
 * per-cell string allocations, and a stamped Int32Array query epoch so
 * `queryCircle` deduplicates without allocating Sets or arrays.
 */

const KEY_OFFSET = 512;
const KEY_MIN = -KEY_OFFSET;
const KEY_MAX = KEY_OFFSET - 1;
const KEY_SHIFT = 12;
const INITIAL_CAPACITY = 512;

function packCellKey(cx: number, cz: number): number {
  const clampedX = cx < KEY_MIN ? KEY_MIN : cx > KEY_MAX ? KEY_MAX : cx;
  const clampedZ = cz < KEY_MIN ? KEY_MIN : cz > KEY_MAX ? KEY_MAX : cz;
  return ((clampedX + KEY_OFFSET) << KEY_SHIFT) | (clampedZ + KEY_OFFSET);
}

export class SpatialHash2D {
  private readonly invCellSize: number;
  private readonly buckets = new Map<number, number[]>();
  private readonly activeKeys: number[] = [];
  private capacity: number;

  private present: Uint8Array;
  private posX: Float32Array;
  private posZ: Float32Array;
  private radii: Float32Array;
  private minCxArr: Int16Array;
  private maxCxArr: Int16Array;
  private minCzArr: Int16Array;
  private maxCzArr: Int16Array;
  private stamp: Int32Array;
  private queryEpoch = 0;

  constructor(cellSize = 5) {
    const safeCellSize = cellSize > 0.001 ? cellSize : 5;
    this.invCellSize = 1 / safeCellSize;
    this.capacity = INITIAL_CAPACITY;
    this.present = new Uint8Array(this.capacity);
    this.posX = new Float32Array(this.capacity);
    this.posZ = new Float32Array(this.capacity);
    this.radii = new Float32Array(this.capacity);
    this.minCxArr = new Int16Array(this.capacity);
    this.maxCxArr = new Int16Array(this.capacity);
    this.minCzArr = new Int16Array(this.capacity);
    this.maxCzArr = new Int16Array(this.capacity);
    this.stamp = new Int32Array(this.capacity);
  }

  private ensureCapacity(id: number): void {
    if (id < this.capacity) return;
    let nextCap = this.capacity;
    while (nextCap <= id) {
      nextCap *= 2;
    }

    const growUint8 = (src: Uint8Array): Uint8Array => {
      const dst = new Uint8Array(nextCap);
      dst.set(src);
      return dst;
    };
    const growFloat32 = (src: Float32Array): Float32Array => {
      const dst = new Float32Array(nextCap);
      dst.set(src);
      return dst;
    };
    const growInt16 = (src: Int16Array): Int16Array => {
      const dst = new Int16Array(nextCap);
      dst.set(src);
      return dst;
    };
    const growInt32 = (src: Int32Array): Int32Array => {
      const dst = new Int32Array(nextCap);
      dst.set(src);
      return dst;
    };

    this.present = growUint8(this.present);
    this.posX = growFloat32(this.posX);
    this.posZ = growFloat32(this.posZ);
    this.radii = growFloat32(this.radii);
    this.minCxArr = growInt16(this.minCxArr);
    this.maxCxArr = growInt16(this.maxCxArr);
    this.minCzArr = growInt16(this.minCzArr);
    this.maxCzArr = growInt16(this.maxCzArr);
    this.stamp = growInt32(this.stamp);
    this.capacity = nextCap;
  }

  clear(): void {
    for (let i = 0; i < this.activeKeys.length; i++) {
      const bucket = this.buckets.get(this.activeKeys[i]);
      if (bucket) bucket.length = 0;
    }
    this.activeKeys.length = 0;
    this.present.fill(0);
    this.stamp.fill(0);
    this.queryEpoch = 0;
  }

  private addToCell(key: number, id: number): void {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = [];
      this.buckets.set(key, bucket);
    }
    if (bucket.length === 0) {
      this.activeKeys.push(key);
    }
    bucket.push(id);
  }

  private removeFromCell(key: number, id: number): void {
    const bucket = this.buckets.get(key);
    if (!bucket) return;
    const len = bucket.length;
    for (let i = 0; i < len; i++) {
      if (bucket[i] === id) {
        const last = bucket[len - 1];
        bucket[i] = last;
        bucket.pop();
        return;
      }
    }
  }

  private clampCellCoord(worldCoord: number): number {
    const raw = Math.floor(worldCoord * this.invCellSize);
    return raw < KEY_MIN ? KEY_MIN : raw > KEY_MAX ? KEY_MAX : raw;
  }

  insert(id: number, x: number, z: number, radius: number): void {
    if (id < 0) return;
    this.ensureCapacity(id);
    if (this.present[id] === 1) {
      this.update(id, x, z, radius);
      return;
    }

    const r = radius > 0 ? radius : 0;
    const minCx = this.clampCellCoord(x - r);
    const maxCx = this.clampCellCoord(x + r);
    const minCz = this.clampCellCoord(z - r);
    const maxCz = this.clampCellCoord(z + r);

    this.present[id] = 1;
    this.posX[id] = x;
    this.posZ[id] = z;
    this.radii[id] = r;
    this.minCxArr[id] = minCx;
    this.maxCxArr[id] = maxCx;
    this.minCzArr[id] = minCz;
    this.maxCzArr[id] = maxCz;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        this.addToCell(packCellKey(cx, cz), id);
      }
    }
  }

  update(id: number, x: number, z: number, radius: number): void {
    if (id < 0) return;
    this.ensureCapacity(id);
    if (this.present[id] === 0) {
      this.insert(id, x, z, radius);
      return;
    }

    const r = radius > 0 ? radius : 0;
    const minCx = this.clampCellCoord(x - r);
    const maxCx = this.clampCellCoord(x + r);
    const minCz = this.clampCellCoord(z - r);
    const maxCz = this.clampCellCoord(z + r);

    const oldMinCx = this.minCxArr[id];
    const oldMaxCx = this.maxCxArr[id];
    const oldMinCz = this.minCzArr[id];
    const oldMaxCz = this.maxCzArr[id];

    this.posX[id] = x;
    this.posZ[id] = z;
    this.radii[id] = r;

    if (
      minCx === oldMinCx &&
      maxCx === oldMaxCx &&
      minCz === oldMinCz &&
      maxCz === oldMaxCz
    ) {
      return;
    }

    for (let cx = oldMinCx; cx <= oldMaxCx; cx++) {
      for (let cz = oldMinCz; cz <= oldMaxCz; cz++) {
        this.removeFromCell(packCellKey(cx, cz), id);
      }
    }

    this.minCxArr[id] = minCx;
    this.maxCxArr[id] = maxCx;
    this.minCzArr[id] = minCz;
    this.maxCzArr[id] = maxCz;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        this.addToCell(packCellKey(cx, cz), id);
      }
    }
  }

  remove(id: number): void {
    if (id < 0 || id >= this.capacity || this.present[id] === 0) return;

    const oldMinCx = this.minCxArr[id];
    const oldMaxCx = this.maxCxArr[id];
    const oldMinCz = this.minCzArr[id];
    const oldMaxCz = this.maxCzArr[id];

    for (let cx = oldMinCx; cx <= oldMaxCx; cx++) {
      for (let cz = oldMinCz; cz <= oldMaxCz; cz++) {
        this.removeFromCell(packCellKey(cx, cz), id);
      }
    }

    this.present[id] = 0;
  }

  /**
   * Appends unique candidate IDs overlapping circle `(x, z, radius)` into `outIds`
   * (clears `outIds` first), returning the count. Zero heap allocations.
   */
  queryCircle(x: number, z: number, radius: number, outIds: number[]): number {
    outIds.length = 0;
    const r = radius > 0 ? radius : 0;

    let epoch = this.queryEpoch + 1;
    if (epoch >= 0x7fffffff) {
      this.stamp.fill(0);
      epoch = 1;
    }
    this.queryEpoch = epoch;

    const minCx = this.clampCellCoord(x - r);
    const maxCx = this.clampCellCoord(x + r);
    const minCz = this.clampCellCoord(z - r);
    const maxCz = this.clampCellCoord(z + r);

    const buckets = this.buckets;
    const stamp = this.stamp;
    const posX = this.posX;
    const posZ = this.posZ;
    const radii = this.radii;

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = buckets.get(packCellKey(cx, cz));
        if (!bucket || bucket.length === 0) continue;
        for (let i = 0; i < bucket.length; i++) {
          const id = bucket[i];
          if (stamp[id] === epoch) continue;
          stamp[id] = epoch;
          const dx = posX[id] - x;
          const dz = posZ[id] - z;
          const maxDist = r + radii[id];
          if (dx * dx + dz * dz <= maxDist * maxDist) {
            outIds.push(id);
          }
        }
      }
    }

    return outIds.length;
  }
}
