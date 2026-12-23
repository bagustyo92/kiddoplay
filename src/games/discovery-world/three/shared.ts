import * as THREE from 'three';
import type { DiscoveryPointerEvent } from '../types';
import { followTheme } from './craft';

/* -------------------------------------------------------------------------
 * Resource Disposal Registry (Single WebGL Context Safety for iOS Safari)
 * ---------------------------------------------------------------------- */

export class DisposalRegistry {
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly materials = new Set<THREE.Material>();
  private readonly textures = new Set<THREE.Texture>();
  private readonly lights = new Set<THREE.Light>();
  private readonly endings: Array<() => void> = [];

  onDispose(fn: () => void): void {
    this.endings.push(fn);
  }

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
    const anyMat = mat as unknown as Record<string, unknown>;
    const texKeys = [
      'map',
      'emissiveMap',
      'alphaMap',
      'roughnessMap',
      'metalnessMap',
      'normalMap',
      'bumpMap',
      'aoMap',
    ];
    for (const key of texKeys) {
      const val = anyMat[key];
      if (val instanceof THREE.Texture) {
        this.textures.add(val);
      }
    }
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
        this.textures.add(scene.background);
        scene.background = null;
      }
      if (scene.environment instanceof THREE.Texture) {
        this.textures.add(scene.environment);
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
      // iOS keeps canvas memory until the canvas is empty.
      if (tex instanceof THREE.CanvasTexture) tex.image.width = tex.image.height = 0;
    }
    for (const light of this.lights) {
      light.dispose();
    }

    for (const end of this.endings.splice(0)) end();
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
    this.lights.clear();
  }
}

/* -------------------------------------------------------------------------
 * Procedural CanvasTextures (100% Offline, Zero External Assets)
 * ---------------------------------------------------------------------- */

export function createSkyDomeTexture(topHex: string, midHex: string, bottomHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  // The picture only changes from top to bottom.
  canvas.width = 4;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.52, midHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* -------------------------------------------------------------------------
 * Studio Lighting Presets
 * ---------------------------------------------------------------------- */

export interface StudioLightsRig {
  group: THREE.Group;
  hemi: THREE.HemisphereLight;
  key: THREE.DirectionalLight;
  rim: THREE.DirectionalLight;
}

type LightMix = readonly [
  sky: string,
  ground: string,
  ambient: number,
  sun: string,
  sunPower: number,
  edge: string,
  edgePower: number,
];

type StudioPreset = 'bright' | 'space' | 'cabin' | 'clinic' | 'sunny' | 'portrait';

const DAY_LIGHT: LightMix = ['#FFFFFF', '#EBD5BC', 1.75, '#FFF4E2', 1.75, '#D5DEFF', 0.4];
const SPACE_LIGHT: LightMix = ['#D6E2FF', '#3A3E66', 1.5, '#FFF4E0', 2.1, '#8CC8F0', 0.7];

/** Warm playroom light by day, a cool moon with a lamp's glow from below at bedtime. */
const LIGHTS: Record<
  StudioPreset,
  { key: [number, number, number]; rim: [number, number, number]; day: LightMix; night: LightMix }
> = {
  space: { key: [8, 9, 10], rim: [-8, 4, -8], day: SPACE_LIGHT, night: SPACE_LIGHT },
  cabin: {
    key: [5, 7, 11],
    rim: [-8, 4, -8],
    day: ['#FFFFFF', '#CDD3E0', 1.95, '#FFF6E6', 1.7, '#BFE0FF', 0.3],
    night: ['#8F9CD8', '#5C4C74', 1.5, '#FFDDB0', 1.1, '#8CC8F0', 0.3],
  },
  sunny: {
    key: [10, 16, 10],
    rim: [-10, 7, -8],
    day: ['#FFFFFF', '#E2CFA4', 1.7, '#FFF0CF', 1.95, '#CFE2FF', 0.4],
    night: ['#9AACE4', '#54466A', 1.6, '#CFDAFF', 1.2, '#FFC98A', 0.5],
  },
  bright: {
    key: [6, 11, 8],
    rim: [-7, 5, -6],
    day: DAY_LIGHT,
    night: ['#A4B0E2', '#6A5070', 1.55, '#D6DAFF', 1.15, '#FFC98A', 0.55],
  },
  clinic: {
    key: [4, 9, 9],
    rim: [-7, 5, -6],
    day: ['#FFFFFF', '#F4E4D0', 2.05, '#FFF6E8', 1.75, '#D5DEFF', 0.3],
    night: ['#A4B0E2', '#6A5070', 1.6, '#FFE3BE', 1.05, '#A9B8F0', 0.4],
  },
  portrait: { key: [6, 11, 8], rim: [-7, 5, -6], day: DAY_LIGHT, night: DAY_LIGHT },
};

export function createStandardStudioLights(
  scene: THREE.Scene,
  disposal: DisposalRegistry,
  preset: StudioPreset
): StudioLightsRig {
  const group = new THREE.Group();
  group.name = `studio-lights-${preset}`;

  const look = LIGHTS[preset];
  const hemi = new THREE.HemisphereLight();
  const key = new THREE.DirectionalLight();
  key.position.set(...look.key);
  const rim = new THREE.DirectionalLight();
  rim.position.set(...look.rim);
  followTheme(disposal, (night) => {
    const [sky, ground, ambient, sun, sunPower, edge, edgePower] = night ? look.night : look.day;
    hemi.color.set(sky);
    hemi.groundColor.set(ground);
    hemi.intensity = ambient;
    key.color.set(sun);
    key.intensity = sunPower;
    rim.color.set(edge);
    rim.intensity = edgePower;
  });

  key.castShadow = true;
  key.shadow.mapSize.width = 1024;
  key.shadow.mapSize.height = 1024;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 48;
  const bound = preset === 'sunny' ? 16 : 11;
  key.shadow.camera.left = -bound;
  key.shadow.camera.right = bound;
  key.shadow.camera.top = bound;
  key.shadow.camera.bottom = -bound;
  key.shadow.bias = -0.0008;

  group.add(hemi, key, key.target, rim, rim.target);
  scene.add(group);
  disposal.trackObject(group);

  return { group, hemi, key, rim };
}

/* -------------------------------------------------------------------------
 * Smart Guided Camera + Gentle Peek Tilt
 * ---------------------------------------------------------------------- */

const MAX_PEEK_YAW_RAD = (25 * Math.PI) / 180;
const MAX_PEEK_PITCH_RAD = (15 * Math.PI) / 180;

export class SmartCameraRig {
  private readonly targetPos = new THREE.Vector3(0, 4, 8);
  private readonly targetLook = new THREE.Vector3(0, 1, 0);
  private readonly currentPos = new THREE.Vector3(0, 4, 8);
  private readonly currentLook = new THREE.Vector3(0, 1, 0);
  private targetFov = 48;
  private currentFov = 48;

  private peekYaw = 0;
  private peekPitch = 0;
  private currentPeekYaw = 0;
  private currentPeekPitch = 0;

  private initialized = false;
  private readonly tempOffset = new THREE.Vector3();
  private readonly tempSpherical = new THREE.Spherical();

  setTarget(
    pos: THREE.Vector3,
    lookAt: THREE.Vector3,
    fov = 48,
    immediate = false
  ): void {
    this.targetPos.copy(pos);
    this.targetLook.copy(lookAt);
    this.targetFov = fov;

    if (immediate || !this.initialized) {
      this.currentPos.copy(pos);
      this.currentLook.copy(lookAt);
      this.currentFov = fov;
      this.initialized = true;
    }
  }

  applyPeekDelta(dxNdc: number, dyNdc: number): void {
    this.peekYaw = THREE.MathUtils.clamp(
      this.peekYaw - dxNdc * 0.9,
      -MAX_PEEK_YAW_RAD,
      MAX_PEEK_YAW_RAD
    );
    this.peekPitch = THREE.MathUtils.clamp(
      this.peekPitch + dyNdc * 0.65,
      -MAX_PEEK_PITCH_RAD,
      MAX_PEEK_PITCH_RAD
    );
  }

  releasePeek(): void {
    this.peekYaw = 0;
    this.peekPitch = 0;
  }

  update(camera: THREE.PerspectiveCamera, dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    const k = 1 - Math.exp(-7.5 * safeDt);
    const peekK = 1 - Math.exp(-10 * safeDt);

    this.currentPos.lerp(this.targetPos, k);
    this.currentLook.lerp(this.targetLook, k);
    this.currentFov += (this.targetFov - this.currentFov) * k;

    this.currentPeekYaw += (this.peekYaw - this.currentPeekYaw) * peekK;
    this.currentPeekPitch += (this.peekPitch - this.currentPeekPitch) * peekK;

    this.tempOffset.copy(this.currentPos).sub(this.currentLook);
    if (
      this.tempOffset.lengthSq() > 0.0001 &&
      (Math.abs(this.currentPeekYaw) > 0.0005 || Math.abs(this.currentPeekPitch) > 0.0005)
    ) {
      this.tempSpherical.setFromVector3(this.tempOffset);
      this.tempSpherical.theta += this.currentPeekYaw;
      this.tempSpherical.phi = THREE.MathUtils.clamp(
        this.tempSpherical.phi + this.currentPeekPitch,
        0.12,
        Math.PI - 0.12
      );
      this.tempOffset.setFromSpherical(this.tempSpherical);
    }

    camera.position.copy(this.currentLook).add(this.tempOffset);
    camera.lookAt(this.currentLook);

    if (Math.abs(camera.fov - this.currentFov) > 0.02) {
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}

/* -------------------------------------------------------------------------
 * Reusable 3D Toy Particle Burst System
 * ---------------------------------------------------------------------- */

export type BurstParticleStyle = 'confetti' | 'sparkle' | 'dust' | 'water';

interface ActiveBurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  gravity: number;
  life: number;
  maxLife: number;
  baseScale: number;
  style: BurstParticleStyle;
}

export class BurstParticleSystem {
  private readonly scene: THREE.Scene;
  private readonly particles: ActiveBurstParticle[] = [];
  private readonly geometries: Record<BurstParticleStyle, THREE.BufferGeometry>;
  private readonly materialCache = new Map<string, THREE.MeshBasicMaterial>();
  private readonly maxParticles = 140;

  constructor(scene: THREE.Scene, disposal?: DisposalRegistry) {
    this.scene = scene;
    this.geometries = {
      confetti: new THREE.BoxGeometry(0.14, 0.03, 0.2),
      sparkle: new THREE.OctahedronGeometry(0.11, 0),
      dust: new THREE.SphereGeometry(0.16, 10, 8),
      water: new THREE.SphereGeometry(0.1, 10, 8),
    };
    if (disposal) {
      disposal.trackGeo(this.geometries.confetti);
      disposal.trackGeo(this.geometries.sparkle);
      disposal.trackGeo(this.geometries.dust);
      disposal.trackGeo(this.geometries.water);
    }
  }

  private getMaterial(color: string | number, style: BurstParticleStyle): THREE.MeshBasicMaterial {
    const key = `${style}:${String(color)}`;
    let mat = this.materialCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({
        color,
        transparent: style === 'dust' || style === 'water',
        opacity: style === 'dust' ? 0.65 : style === 'water' ? 0.78 : 1,
      });
      this.materialCache.set(key, mat);
    }
    return mat;
  }

  spawnBurst(
    pos: THREE.Vector3,
    count: number,
    colors: readonly (string | number)[],
    style: BurstParticleStyle
  ): void {
    const safeColors = colors.length > 0 ? colors : [0xffd93d, 0x38bdf8, 0xff6b8b];
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) break;
      const col = safeColors[i % safeColors.length];
      const mat = this.getMaterial(col, style);
      const mesh = new THREE.Mesh(this.geometries[style], mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed =
        style === 'dust'
          ? 0.9 + Math.random() * 1.4
          : style === 'sparkle'
            ? 1.8 + Math.random() * 2.2
            : 2.0 + Math.random() * 2.8;
      const up =
        style === 'dust'
          ? 1.1 + Math.random() * 1.4
          : style === 'confetti'
            ? 2.8 + Math.random() * 2.5
            : 1.6 + Math.random() * 2.2;

      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: up,
        vz: Math.sin(angle) * speed,
        vrx: (Math.random() - 0.5) * 10,
        vry: (Math.random() - 0.5) * 10,
        gravity: style === 'dust' ? -0.4 : style === 'sparkle' ? 2.6 : 7.8,
        life: 0,
        maxLife: style === 'dust' ? 0.65 + Math.random() * 0.3 : 0.55 + Math.random() * 0.45,
        baseScale: style === 'dust' ? 0.8 + Math.random() * 0.6 : 0.75 + Math.random() * 0.5,
        style,
      });
    }
  }

  update(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      const progress = p.life / p.maxLife;
      p.vy -= p.gravity * safeDt;
      p.mesh.position.x += p.vx * safeDt;
      p.mesh.position.y += p.vy * safeDt;
      p.mesh.position.z += p.vz * safeDt;
      p.mesh.rotation.x += p.vrx * safeDt;
      p.mesh.rotation.y += p.vry * safeDt;

      const scale =
        p.style === 'dust'
          ? p.baseScale * (0.6 + progress * 0.85) * (1 - progress * 0.7)
          : Math.max(0.04, p.baseScale * (1 - progress));
      p.mesh.scale.setScalar(scale);
    }
  }

  dispose(): void {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles.length = 0;

    for (const geo of Object.values(this.geometries)) {
      geo.dispose();
    }
    for (const mat of this.materialCache.values()) {
      mat.dispose();
    }
    this.materialCache.clear();
  }
}

/* -------------------------------------------------------------------------
 * Raycaster Pointer Helper
 * ---------------------------------------------------------------------- */

const _raycasterNdc = new THREE.Vector2();

export function setRaycasterFromEvent(
  raycaster: THREE.Raycaster,
  ev: Pick<DiscoveryPointerEvent, 'ndcX' | 'ndcY'>,
  camera: THREE.Camera
): void {
  _raycasterNdc.set(ev.ndcX, ev.ndcY);
  raycaster.setFromCamera(_raycasterNdc, camera);
}
