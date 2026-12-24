import * as THREE from 'three';

/**
 * Shared DisposalRegistry for guaranteed zero WebGL leaks on unmount.
 * Session-cached textures are NOT registered here so rematches reuse them instantly.
 */
export class DisposalRegistry {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly lights = new Set<THREE.Light>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.add(geo);
    return geo;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    this.textures.add(tex);
    return tex;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.add(mat);
    return mat;
  }

  trackObject<T extends THREE.Object3D>(obj: T): T {
    obj.traverse((child) => {
      const meshLike = child as unknown as {
        geometry?: unknown;
        material?: unknown;
      };
      if (meshLike.geometry instanceof THREE.BufferGeometry) {
        this.geometries.add(meshLike.geometry);
      }
      if (Array.isArray(meshLike.material)) {
        for (const m of meshLike.material) {
          if (m instanceof THREE.Material) this.materials.add(m);
        }
      } else if (meshLike.material instanceof THREE.Material) {
        this.materials.add(meshLike.material);
      }
      if (child instanceof THREE.Light) {
        this.lights.add(child);
      }
    });
    return obj;
  }

  disposeAll(scene?: THREE.Scene): void {
    if (scene) {
      if (scene.background instanceof THREE.Texture) {
        scene.background = null;
      }
      if (scene.environment instanceof THREE.Texture) {
        scene.environment = null;
      }
      this.trackObject(scene);
      while (scene.children.length > 0) {
        scene.remove(scene.children[0]);
      }
    }

    for (const geo of this.geometries) {
      geo.dispose();
    }
    for (const mat of this.materials) {
      mat.dispose();
    }
    for (const tex of this.textures) {
      tex.dispose();
    }
    for (const light of this.lights) {
      light.dispose();
    }

    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
    this.lights.clear();
  }
}

/**
 * Tile coordinates for characters-atlas.png (4 cols x 2 rows, 512x256).
 * Row 0 is the top row in the PNG (faces).
 * Row 1 is the bottom row in the PNG (body patterns).
 */
export const CHAR_ATLAS_COLS = 4;
export const CHAR_ATLAS_ROWS = 2;
export const CHAR_TILE = {
  FACE_HAPPY: { col: 0, row: 0 },
  FACE_FOCUSED: { col: 1, row: 0 },
  FACE_DIZZY: { col: 2, row: 0 },
  FACE_GOALIE: { col: 3, row: 0 },
  PATTERN_JERSEY: { col: 0, row: 1 },
  PATTERN_BEAR: { col: 1, row: 1 },
  PATTERN_CAT: { col: 2, row: 1 },
  PATTERN_DINO: { col: 3, row: 1 },
} as const;

/**
 * Tile coordinates for particles-atlas.png (4 cols x 2 rows, 256x128).
 */
export const PARTICLE_ATLAS_COLS = 4;
export const PARTICLE_ATLAS_ROWS = 2;
export const PARTICLE_TILE = {
  SHADOW: { col: 0, row: 0 },
  SNOW_PUFF: { col: 1, row: 0 },
  DIZZY_STAR: { col: 2, row: 0 },
  BOING_RING: { col: 3, row: 0 },
  FIRE_SPARK: { col: 0, row: 1 },
  SNOWFLAKE: { col: 1, row: 1 },
  CONFETTI: { col: 2, row: 1 },
  ICE_SCRATCH: { col: 3, row: 1 },
} as const;

type IceBonkTexSource = THREE.Texture['source'];
const baseTextureCache = new Map<string, THREE.Texture>();
const baseLoadedSources = new Map<string, IceBonkTexSource>();
const baseLoadCallbacks = new Map<string, Array<(src: IceBonkTexSource) => void>>();
const subTextureCache = new Map<string, THREE.Texture>();
let sharedGoalNetTexture: THREE.Texture | null = null;
let sharedLoader: THREE.TextureLoader | null = null;

function getLoader(): THREE.TextureLoader {
  if (!sharedLoader) {
    sharedLoader = new THREE.TextureLoader();
  }
  return sharedLoader;
}

export function resolveIceBonkAssetUrl(filename: string): string {
  const base = import.meta.env.BASE_URL ?? './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/ice-bonk/${filename}`;
}

export function getCachedTexture(
  filename: string,
  options?: { repeatS?: boolean; anisotropy?: number }
): THREE.Texture {
  const cacheKey = `${filename}|rep:${options?.repeatS ? 1 : 0}`;
  const existing = baseTextureCache.get(cacheKey);
  if (existing) {
    return existing;
  }

  const url = resolveIceBonkAssetUrl(filename);
  const tex = getLoader().load(url, (loaded) => {
    loaded.needsUpdate = true;
    baseLoadedSources.set(filename, loaded.source);
    const listeners = baseLoadCallbacks.get(filename);
    if (listeners) {
      baseLoadCallbacks.delete(filename);
      for (const cb of listeners) {
        cb(loaded.source);
      }
    }
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = options?.repeatS ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = options?.anisotropy ?? 2;
  tex.generateMipmaps = true;

  baseTextureCache.set(cacheKey, tex);
  return tex;
}

/**
 * Returns a session-cached UV-cropped sub-texture clone sharing the base atlas image.
 * Rows are 0-indexed from the TOP of the PNG (row 0 = top row).
 * A tiny inset prevents bleeding between adjacent tiles during mipmapping.
 */
export function createAtlasSubTexture(
  atlasKey: string,
  col: number,
  row: number,
  cols: number,
  rows: number
): THREE.Texture {
  const key = `${atlasKey}:${col},${row}:${cols}x${rows}`;
  const existing = subTextureCache.get(key);
  if (existing) {
    return existing;
  }

  const base = getCachedTexture(atlasKey);
  const clone = base.clone();
  clone.colorSpace = THREE.SRGBColorSpace;
  clone.flipY = true;
  clone.wrapS = THREE.ClampToEdgeWrapping;
  clone.wrapT = THREE.ClampToEdgeWrapping;
  clone.minFilter = THREE.LinearMipmapLinearFilter;
  clone.magFilter = THREE.LinearFilter;

  const padU = 0.008 / cols;
  const padV = 0.008 / rows;
  const cellW = 1 / cols;
  const cellH = 1 / rows;
  const offsetX = col * cellW + padU;
  // flipY = true puts PNG row 0 at the top of UV space (v in [1 - cellH, 1]).
  const offsetY = 1 - (row + 1) * cellH + padV;

  clone.repeat.set(cellW - padU * 2, cellH - padV * 2);
  clone.offset.set(offsetX, offsetY);

  const readySource = baseLoadedSources.get(atlasKey);
  if (readySource) {
    clone.source = readySource;
    clone.needsUpdate = true;
  } else {
    clone.needsUpdate = false;
    const queue = baseLoadCallbacks.get(atlasKey) ?? [];
    queue.push((src) => {
      clone.source = src;
      clone.needsUpdate = true;
    });
    baseLoadCallbacks.set(atlasKey, queue);
  }

  subTextureCache.set(key, clone);
  return clone;
}

/**
 * Pre-builds a crisp checkered goal-net mesh texture once per session (tiny 64x64).
 */
export function getGoalNetTexture(): THREE.Texture {
  if (sharedGoalNetTexture) {
    return sharedGoalNetTexture;
  }
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size, size);
    ctx.moveTo(size, 0);
    ctx.lineTo(0, size);
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.needsUpdate = true;
  sharedGoalNetTexture = tex;
  return tex;
}

/**
 * Optional preload helper called on renderer creation to ensure zero decode stalls.
 */
export function preloadIceBonkAssets(arenaIceFile: string, skyFile: string): void {
  getCachedTexture(arenaIceFile, { anisotropy: 4 });
  getCachedTexture(skyFile);
  getCachedTexture('boards-atlas.png', { repeatS: true });
  getCachedTexture('characters-atlas.png');
  getCachedTexture('particles-atlas.png');
  getGoalNetTexture();
}
