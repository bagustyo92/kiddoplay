import type { ChapterBiomeId } from './types';

export const TERRAIN_STEP = 4;

/** Mulberry32 deterministic PRNG for reproducible stage layouts & tests */
export function createSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class DestructibleTerrain {
  readonly width: number;
  readonly height: number;
  readonly step: number;
  readonly heights: Float32Array;
  readonly biomeId: ChapterBiomeId;
  readonly pitKillY: number;

  constructor(width: number, height: number, biomeId: ChapterBiomeId, seed: number) {
    this.width = width;
    this.height = height;
    this.step = TERRAIN_STEP;
    this.biomeId = biomeId;
    this.pitKillY = height - 10;

    const count = Math.ceil(width / this.step) + 1;
    this.heights = new Float32Array(count);
    this.generate(seed);
  }

  private generate(seed: number): void {
    const rng = createSeededRng(seed);
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const p4 = rng() * Math.PI * 2;

    // Base elevation and hill amplitude tuned per biome
    let baseH = this.height * 0.62;
    let amp1 = 68;
    let amp2 = 34;
    let amp3 = 16;
    let freq1 = 2.6;
    let freq2 = 5.4;

    if (this.biomeId === 'desert') {
      baseH = this.height * 0.61;
      amp1 = 88;
      amp2 = 42;
      amp3 = 14;
      freq1 = 3.1;
      freq2 = 6.2;
    } else if (this.biomeId === 'frost') {
      baseH = this.height * 0.6;
      amp1 = 96;
      amp2 = 48;
      amp3 = 22;
      freq1 = 3.4;
      freq2 = 7.0;
    } else if (this.biomeId === 'volcano') {
      baseH = this.height * 0.62;
      amp1 = 104;
      amp2 = 54;
      amp3 = 24;
      freq1 = 3.8;
      freq2 = 7.5;
    } else if (this.biomeId === 'moon') {
      baseH = this.height * 0.63;
      amp1 = 76;
      amp2 = 44;
      amp3 = 20;
      freq1 = 3.0;
      freq2 = 6.5;
    }

    const scaleWidth = this.width / 1280;
    for (let i = 0; i < this.heights.length; i++) {
      const x = i * this.step;
      const u = x / this.width;
      const w1 = Math.sin(u * Math.PI * freq1 * scaleWidth + p1) * amp1;
      const w2 = Math.sin(u * Math.PI * freq2 * scaleWidth + p2) * amp2;
      const w3 = Math.cos(u * Math.PI * 11 * scaleWidth + p3) * amp3;

      let y = baseH + w1 + w2 + w3;

      // Biome-specific shaping
      if (this.biomeId === 'frost') {
        // Sharper crystalline ridges
        y += Math.abs(Math.sin(u * Math.PI * 5 * scaleWidth + p4)) * -28;
      } else if (this.biomeId === 'volcano') {
        // Occasional deep lava canyon dips between ridges (not at far spawn edges)
        if (u > 0.14 && u < 0.86) {
          const dipWave = Math.sin(u * Math.PI * 4.5 * scaleWidth + p4);
          if (dipWave > 0.72) {
            y += (dipWave - 0.72) * 390;
          }
        }
      } else if (this.biomeId === 'moon') {
        // Gentle dish craters
        const dish = Math.cos(u * Math.PI * 6 * scaleWidth + p4);
        if (dish > 0.68) {
          y += (dish - 0.68) * 145;
        }
      }

      // Gently raise far edges so tanks don't start falling off edges
      const edgeDist = Math.min(u, 1 - u);
      if (edgeDist < 0.06) {
        const t = (0.06 - edgeDist) / 0.06;
        y -= t * 28;
      }

      const minY = this.height * 0.34;
      const maxY = this.biomeId === 'volcano' ? this.height - 24 : this.height - 78;
      this.heights[i] = Math.max(minY, Math.min(maxY, y));
    }

    // Light smoothing pass so tanks drive smoothly across valleys
    this.smooth(1);
  }

  /** Flatten small spawn pads so tanks begin stable & upright */
  flattenPad(centerX: number, halfWidth = 36): void {
    const targetY = Math.min(this.height - 96, this.sampleHeight(centerX));
    const startIdx = Math.max(0, Math.floor((centerX - halfWidth) / this.step));
    const endIdx = Math.min(this.heights.length - 1, Math.ceil((centerX + halfWidth) / this.step));
    for (let i = startIdx; i <= endIdx; i++) {
      const x = i * this.step;
      const dist = Math.abs(x - centerX);
      const blend = Math.max(0, 1 - dist / halfWidth);
      this.heights[i] = this.heights[i] * (1 - blend * 0.85) + targetY * (blend * 0.85);
    }
  }

  private smooth(passes: number): void {
    const tmp = new Float32Array(this.heights.length);
    for (let p = 0; p < passes; p++) {
      tmp[0] = this.heights[0];
      tmp[this.heights.length - 1] = this.heights[this.heights.length - 1];
      for (let i = 1; i < this.heights.length - 1; i++) {
        tmp[i] = (this.heights[i - 1] + this.heights[i] * 2 + this.heights[i + 1]) * 0.25;
      }
      this.heights.set(tmp);
    }
  }

  sampleHeight(x: number): number {
    const clampedX = Math.max(0, Math.min(this.width, x));
    const exact = clampedX / this.step;
    const i0 = Math.floor(exact);
    const i1 = Math.min(this.heights.length - 1, i0 + 1);
    const frac = exact - i0;
    return this.heights[i0] * (1 - frac) + this.heights[i1] * frac;
  }

  sampleSlopeAngle(x: number, span = 14): number {
    const yL = this.sampleHeight(x - span);
    const yR = this.sampleHeight(x + span);
    return Math.atan2(yR - yL, span * 2);
  }

  /** Returns true if point (x, y) is inside solid terrain */
  isSolid(x: number, y: number): boolean {
    if (x < 0 || x > this.width) return false;
    return y >= this.sampleHeight(x);
  }

  /**
   * Carves a circular crater at (cx, cy) with radius `r`.
   * Higher `craterScale` (e.g. Desert Canyon soft sand) produces deeper/wider craters.
   */
  carveCrater(cx: number, cy: number, radius: number, craterScale = 1): void {
    const r = Math.max(8, radius * craterScale);
    const startIdx = Math.max(0, Math.floor((cx - r) / this.step));
    const endIdx = Math.min(this.heights.length - 1, Math.ceil((cx + r) / this.step));
    const maxFloor = this.height + 24;

    for (let i = startIdx; i <= endIdx; i++) {
      const x = i * this.step;
      const dx = x - cx;
      const sq = r * r - dx * dx;
      if (sq <= 0) continue;
      const chordHalf = Math.sqrt(sq);
      const circleBottom = cy + chordHalf;
      const curY = this.heights[i];

      if (curY < circleBottom) {
        // Carve downward cleanly (remember y increases downward)
        const circleTop = cy - chordHalf;
        if (curY >= circleTop) {
          // Explosion overlaps surface: drop surface to bottom of crater
          this.heights[i] = Math.min(maxFloor, circleBottom);
        } else {
          // Explosion deep underground or directly underneath: collapse chord thickness
          this.heights[i] = Math.min(maxFloor, curY + chordHalf * 1.45);
        }
      }
    }

    // Gentle rim smoothing around carved crater so explosions never leave razor-sharp 1px spikes that trap tanks
    const s0 = Math.max(1, startIdx - 2);
    const s1 = Math.min(this.heights.length - 2, endIdx + 2);
    if (s1 > s0) {
      const copy = new Float32Array(s1 - s0 + 3);
      for (let i = s0 - 1; i <= s1 + 1; i++) {
        copy[i - (s0 - 1)] = this.heights[i];
      }
      for (let i = s0; i <= s1; i++) {
        const k = i - (s0 - 1);
        this.heights[i] = copy[k - 1] * 0.22 + copy[k] * 0.56 + copy[k + 1] * 0.22;
      }
    }
  }
}
