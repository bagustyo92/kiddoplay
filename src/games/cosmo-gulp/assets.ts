import * as THREE from 'three';
import type { ChapterDef, CosmoGulpChapterId } from './types';

/**
 * Shared DisposalRegistry for guaranteed zero WebGL leaks on unmount.
 * Boot-once shared geometries and session-cached base textures marked with
 * `userData.sharedPool = true` are skipped so rematches reuse them safely.
 */
export class DisposalRegistry {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly lights = new Set<THREE.Light>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    if (!geo.userData?.sharedPool) {
      this.geometries.add(geo);
    }
    return geo;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    if (!tex.userData?.sharedPool) {
      this.textures.add(tex);
    }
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
        this.trackGeo(meshLike.geometry);
      }
      if (Array.isArray(meshLike.material)) {
        for (const m of meshLike.material) {
          if (m instanceof THREE.Material) this.trackMat(m);
        }
      } else if (meshLike.material instanceof THREE.Material) {
        this.trackMat(meshLike.material);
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

export const PROPS_ATLAS_COLS = 4;
export const PROPS_ATLAS_ROWS = 4;
export const PROPS_TILE = {
  WOOD_PLANKS: { col: 0, row: 0 },
  WINDOW_GRID: { col: 1, row: 0 },
  CANDY_STRIPES: { col: 2, row: 0 },
  ROOF_SHINGLES: { col: 3, row: 0 },
  METAL_RIVETS: { col: 0, row: 1 },
  FOLIAGE_STIPPLE: { col: 1, row: 1 },
  STONE_COBBLE: { col: 2, row: 1 },
  GOLDEN_RELIC: { col: 3, row: 1 },
  SPEED_PAD: { col: 0, row: 2 },
  PINATA_STRIPES: { col: 1, row: 2 },
  HAY_WEAVE: { col: 2, row: 2 },
  BARN_SLATS: { col: 3, row: 2 },
  METRO_PANELS: { col: 0, row: 3 },
  TOY_POLKA: { col: 1, row: 3 },
  GIFT_RIBBON: { col: 2, row: 3 },
  CLOCK_DIAL: { col: 3, row: 3 },
} as const;

export const VORTEX_ATLAS_COLS = 4;
export const VORTEX_ATLAS_ROWS = 2;
export const VORTEX_TILE = {
  SWIRL: { col: 0, row: 0 },
  SHADOW: { col: 1, row: 0 },
  STAR: { col: 2, row: 0 },
  PUFF: { col: 3, row: 0 },
  CONFETTI: { col: 0, row: 1 },
  SPARK: { col: 1, row: 1 },
  PETAL: { col: 2, row: 1 },
  RING: { col: 3, row: 1 },
} as const;

export interface CosmoGulpTextures {
  propsAtlas: THREE.Texture;
  vortexAtlas: THREE.Texture;
  groundByChapter: Record<CosmoGulpChapterId, THREE.Texture>;
  skyByAmbience: Record<ChapterDef['ambienceId'], THREE.Texture>;
}

const baseTextureCache = new Map<string, THREE.Texture>();
const loadedBaseImages = new Map<string, HTMLImageElement>();
const baseLoadCallbacks = new Map<string, Array<() => void>>();
const unownedSubTextureCache = new Map<string, THREE.Texture>();
const registrySubTextureCache = new WeakMap<DisposalRegistry, Map<string, THREE.Texture>>();
let sharedImageLoader: THREE.ImageLoader | null = null;

function getImageLoader(): THREE.ImageLoader {
  if (!sharedImageLoader) {
    sharedImageLoader = new THREE.ImageLoader();
  }
  return sharedImageLoader;
}

export function resolveCosmoGulpAssetUrl(filename: string): string {
  const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}assets/cosmo-gulp/${filename}`;
}

function createFallbackTexture(
  topColor: string,
  bottomColor?: string,
  transparentAlpha?: number
): THREE.Texture {
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      if (transparentAlpha !== undefined) {
        ctx.clearRect(0, 0, 8, 8);
        ctx.fillStyle = `rgba(255, 255, 255, ${transparentAlpha})`;
        ctx.fillRect(0, 0, 8, 8);
      } else if (bottomColor && bottomColor !== topColor) {
        const grad = ctx.createLinearGradient(0, 0, 0, 8);
        grad.addColorStop(0, topColor);
        grad.addColorStop(1, bottomColor);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 8, 8);
      } else {
        ctx.fillStyle = topColor;
        ctx.fillRect(0, 0, 8, 8);
      }
    }
    const tex = new THREE.Texture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  // Headless Node / Vitest fallback
  const data = new Uint8Array([240, 240, 240, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function loadCachedTexture(
  filename: string,
  fallbackTop: string,
  fallbackBottom?: string,
  anisotropy = 2,
  transparentAlpha?: number
): THREE.Texture {
  const existing = baseTextureCache.get(filename);
  if (existing) {
    return existing;
  }

  const tex = createFallbackTexture(fallbackTop, fallbackBottom, transparentAlpha);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = true;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.userData.sharedPool = true;
  tex.userData.assetFilename = filename;

  baseTextureCache.set(filename, tex);

  if (typeof document !== 'undefined' && typeof Image !== 'undefined') {
    const url = resolveCosmoGulpAssetUrl(filename);
    getImageLoader().load(
      url,
      (img) => {
        tex.image = img;
        tex.needsUpdate = true;
        loadedBaseImages.set(filename, img);
        const listeners = baseLoadCallbacks.get(filename);
        if (listeners) {
          baseLoadCallbacks.delete(filename);
          for (const cb of listeners) {
            cb();
          }
        }
      },
      undefined,
      () => {
        // Keep immediate fallback texture silently if offline fetch fails
      }
    );
  }

  return tex;
}

/**
 * Returns a UV-cropped clone sharing the base atlas image source.
 * Rows are 0-indexed from the TOP of the PNG (`row: 0` = top row).
 * When `registry` is supplied, the sub-texture is cached per-session and
 * automatically disposed with that registry without harming the shared base.
 */
export function getVortexTileTexture(
  base: THREE.Texture,
  tile: { col: number; row: number },
  registry?: DisposalRegistry
): THREE.Texture {
  const key = `${base.uuid}:${tile.col},${tile.row}`;
  if (registry) {
    let map = registrySubTextureCache.get(registry);
    if (!map) {
      map = new Map<string, THREE.Texture>();
      registrySubTextureCache.set(registry, map);
    }
    const cached = map.get(key);
    if (cached) {
      return cached;
    }
  } else {
    const cached = unownedSubTextureCache.get(key);
    if (cached) {
      return cached;
    }
  }

  const clone = base.clone();
  clone.colorSpace = THREE.SRGBColorSpace;
  clone.flipY = true;
  clone.wrapS = THREE.ClampToEdgeWrapping;
  clone.wrapT = THREE.ClampToEdgeWrapping;
  clone.minFilter = THREE.LinearMipmapLinearFilter;
  clone.magFilter = THREE.LinearFilter;
  clone.userData = {};

  const padU = 0.01 / VORTEX_ATLAS_COLS;
  const padV = 0.01 / VORTEX_ATLAS_ROWS;
  const cellW = 1 / VORTEX_ATLAS_COLS;
  const cellH = 1 / VORTEX_ATLAS_ROWS;
  const offsetX = tile.col * cellW + padU;
  const offsetY = 1 - (tile.row + 1) * cellH + padV;

  clone.repeat.set(cellW - padU * 2, cellH - padV * 2);
  clone.offset.set(offsetX, offsetY);

  const assetFilename = base.userData?.assetFilename as string | undefined;
  if (assetFilename && !loadedBaseImages.has(assetFilename)) {
    const queue = baseLoadCallbacks.get(assetFilename) ?? [];
    queue.push(() => {
      clone.needsUpdate = true;
    });
    baseLoadCallbacks.set(assetFilename, queue);
  }
  clone.needsUpdate = true;

  if (registry) {
    registry.trackTex(clone);
    registrySubTextureCache.get(registry)!.set(key, clone);
  } else {
    clone.userData.sharedPool = true;
    unownedSubTextureCache.set(key, clone);
  }

  return clone;
}

export function loadCosmoGulpTextures(): CosmoGulpTextures {
  return {
    propsAtlas: loadCachedTexture('props-atlas.png', '#F2EEE6', '#EAE4D8', 2),
    vortexAtlas: loadCachedTexture('vortex-atlas.png', '#FFFFFF', undefined, 2, 0.35),
    groundByChapter: {
      'sunny-toytown': loadCachedTexture('ground-toytown.png', '#8CC97B', '#78BE63', 4),
      'golden-farmstead': loadCachedTexture('ground-farm.png', '#B8C45E', '#A4B54A', 4),
      'coral-boardwalk': loadCachedTexture('ground-boardwalk.png', '#EED89E', '#38BDD4', 4),
      'candy-carnival': loadCachedTexture('ground-carnival.png', '#634A7C', '#433259', 4),
      'starlight-metro': loadCachedTexture('ground-metro.png', '#2F4D66', '#1F3346', 4),
    },
    skyByAmbience: {
      morning: loadCachedTexture('sky-morning.png', '#58B5E8', '#E8F7FF', 1),
      sunset: loadCachedTexture('sky-sunset.png', '#DC7B5C', '#FCE6B6', 1),
      tropical: loadCachedTexture('sky-tropical.png', '#269FD4', '#D4F5FA', 1),
      twilight: loadCachedTexture('sky-twilight.png', '#252448', '#A4627E', 1),
      aurora: loadCachedTexture('sky-aurora.png', '#0D1C2E', '#26566E', 1),
    },
  };
}
