import * as THREE from 'three';
import type {
  DiscoveryAvatarGender,
  DiscoveryEquippedCosmetics,
} from '../../../core/types';
import type {
  DiscoveryAvatarMood,
  DiscoveryAvatarZoneMode,
  DiscoveryPointerEvent,
} from '../types';

/* -------------------------------------------------------------------------
 * Resource Disposal Registry (Single WebGL Context Safety for iOS Safari)
 * ---------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------
 * Procedural CanvasTextures (100% Offline, Zero External Assets)
 * ---------------------------------------------------------------------- */

export function createSkyDomeTexture(
  topHex: string,
  midHex: string,
  bottomHex: string,
  stars = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.52, midHex);
    grad.addColorStop(1, bottomHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    if (stars) {
      const starPalette = ['#FFFFFF', '#FEF08A', '#BAE6FD', '#FBCFE8'];
      for (let i = 0; i < 85; i++) {
        const s1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
        const s2 = Math.sin(i * 78.233 + 3.1) * 29183.1234;
        const rx = (s1 - Math.floor(s1)) * 256;
        const ry = (s2 - Math.floor(s2)) * 420;
        const r = 0.8 + ((i * 7) % 5) * 0.42;
        ctx.fillStyle = starPalette[i % starPalette.length];
        ctx.globalAlpha = 0.45 + ((i * 13) % 5) * 0.11;
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.fill();

        if (i % 9 === 0) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(rx - 4, ry);
          ctx.lineTo(rx + 4, ry);
          ctx.moveTo(rx, ry - 4);
          ctx.lineTo(rx, ry + 4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFaceTexture(mood: DiscoveryAvatarMood): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);

    // Rosy cartoon cheeks
    const cheekAlpha = mood === 'chew' || mood === 'excited' ? 0.56 : 0.42;
    for (const cx of [64, 192]) {
      const grad = ctx.createRadialGradient(cx, 152, 4, cx, 152, 28);
      grad.addColorStop(0, `rgba(255, 118, 146, ${cheekAlpha})`);
      grad.addColorStop(1, 'rgba(255, 118, 146, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, 152, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    const darkInk = '#3B2314';
    ctx.strokeStyle = darkInk;
    ctx.fillStyle = darkInk;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawOpenEye = (x: number, y: number, rx: number, ry: number, sparkleScale = 1) => {
      ctx.fillStyle = darkInk;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x - rx * 0.28, y - ry * 0.28, 5.5 * sparkleScale, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x + rx * 0.26, y + ry * 0.22, 2.7 * sparkleScale, 0, Math.PI * 2);
      ctx.fill();
    };

    // Eyes & Brows
    if (mood === 'sleepy') {
      ctx.lineWidth = 6;
      for (const ex of [88, 168]) {
        ctx.beginPath();
        ctx.arc(ex, 116, 18, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        // Relaxed brow
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ex, 96, 18, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
        ctx.lineWidth = 6;
      }
    } else if (mood === 'chew') {
      ctx.lineWidth = 6.5;
      for (const ex of [88, 168]) {
        ctx.beginPath();
        ctx.arc(ex, 122, 17, 1.12 * Math.PI, 1.88 * Math.PI);
        ctx.stroke();
      }
      // Happy tilted brows
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(70, 92);
      ctx.quadraticCurveTo(88, 84, 106, 92);
      ctx.moveTo(150, 92);
      ctx.quadraticCurveTo(168, 84, 186, 92);
      ctx.stroke();
    } else if (mood === 'oops') {
      drawOpenEye(88, 114, 17, 20, 1.15);
      drawOpenEye(168, 114, 15, 18, 1.05);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(88, 86, 18, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(168, 88, 16, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else if (mood === 'excited') {
      drawOpenEye(88, 114, 17, 21, 1.3);
      drawOpenEye(168, 114, 17, 21, 1.3);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(88, 84, 19, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(168, 84, 19, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      // 'happy'
      drawOpenEye(88, 115, 15, 18, 1);
      drawOpenEye(168, 115, 15, 18, 1);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(88, 90, 16, 1.18 * Math.PI, 1.82 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(168, 90, 16, 1.18 * Math.PI, 1.82 * Math.PI);
      ctx.stroke();
    }

    // Tiny cute nose dot
    ctx.fillStyle = '#E89D7A';
    ctx.beginPath();
    ctx.ellipse(128, 138, 6, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    ctx.strokeStyle = darkInk;
    ctx.lineWidth = 6;
    if (mood === 'excited') {
      ctx.fillStyle = '#B91C1C';
      ctx.beginPath();
      ctx.arc(128, 158, 26, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.ellipse(128, 174, 13, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'sleepy') {
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.ellipse(128, 166, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'oops') {
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(128, 168, 12, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (mood === 'chew') {
      ctx.beginPath();
      ctx.moveTo(106, 162);
      ctx.quadraticCurveTo(118, 176, 128, 165);
      ctx.quadraticCurveTo(138, 176, 150, 162);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(128, 156, 20, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createCheckerPadTexture(
  colorA: string,
  colorB: string,
  squares = 8
): THREE.CanvasTexture {
  const size = 256;
  const count = Math.max(2, Math.floor(squares));
  const step = size / count;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let y = 0; y < count; y++) {
      for (let x = 0; x < count; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * step, y * step, step + 0.5, step + 0.5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/* -------------------------------------------------------------------------
 * Reusable Earth Day / Night City-Lights / Seasons / Clouds Textures
 * ---------------------------------------------------------------------- */

export type EarthSeason = 'spring' | 'summer' | 'autumn' | 'winter';

export interface EarthSurfaceTextures {
  dayMap: THREE.CanvasTexture;
  nightLightsMap: THREE.CanvasTexture;
  cloudsMap: THREE.CanvasTexture;
  seasonMaps: Record<EarthSeason, THREE.CanvasTexture>;
  applySeasonTint: (
    material: THREE.MeshStandardMaterial,
    seasonProgress: number
  ) => { season: EarthSeason; snowFactor: number; foliageColor: THREE.Color };
  dispose: () => void;
}

interface LandBlob {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
}

const EARTH_CONTINENTS: readonly LandBlob[] = [
  // Americas
  { x: 118, y: 78, rx: 46, ry: 34, rot: -0.25 },
  { x: 146, y: 116, rx: 22, ry: 18, rot: 0.2 },
  { x: 162, y: 164, rx: 32, ry: 44, rot: 0.15 },
  // Europe & Africa
  { x: 274, y: 72, rx: 42, ry: 24, rot: -0.1 },
  { x: 282, y: 132, rx: 38, ry: 46, rot: 0.08 },
  // Asia
  { x: 374, y: 84, rx: 68, ry: 40, rot: 0.05 },
  { x: 404, y: 128, rx: 32, ry: 24, rot: -0.2 },
  // Nusantara / Australia
  { x: 416, y: 158, rx: 16, ry: 8, rot: 0.1 },
  { x: 432, y: 182, rx: 28, ry: 20, rot: -0.15 },
  // Greenland
  { x: 196, y: 42, rx: 24, ry: 14, rot: -0.2 },
];

const SEASON_STYLES: Record<
  EarthSeason,
  {
    oceanTop: string;
    oceanBottom: string;
    landFill: string;
    landRim: string;
    accentDots: string;
    iceHeight: number;
    tintHex: number;
    foliageHex: number;
  }
> = {
  spring: {
    oceanTop: '#38BDF8',
    oceanBottom: '#0284C7',
    landFill: '#5CD673',
    landRim: '#A7F3D0',
    accentDots: '#F9A8D4',
    iceHeight: 24,
    tintHex: 0xffffff,
    foliageHex: 0x5cd673,
  },
  summer: {
    oceanTop: '#22D3EE',
    oceanBottom: '#0369A1',
    landFill: '#34C759',
    landRim: '#86EFAC',
    accentDots: '#FDE047',
    iceHeight: 16,
    tintHex: 0xfffbeb,
    foliageHex: 0x34c759,
  },
  autumn: {
    oceanTop: '#38BDF8',
    oceanBottom: '#0284C7',
    landFill: '#F59E0B',
    landRim: '#FDE68A',
    accentDots: '#EA580C',
    iceHeight: 26,
    tintHex: 0xfff4e6,
    foliageHex: 0xf59e0b,
  },
  winter: {
    oceanTop: '#60A5FA',
    oceanBottom: '#1D4ED8',
    landFill: '#E2E8F0',
    landRim: '#FFFFFF',
    accentDots: '#BAE6FD',
    iceHeight: 46,
    tintHex: 0xeef6ff,
    foliageHex: 0xe2e8f0,
  },
};

function paintEarthSeasonCanvas(season: EarthSeason): THREE.CanvasTexture {
  const style = SEASON_STYLES[season];
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, 256);
    oceanGrad.addColorStop(0, style.oceanTop);
    oceanGrad.addColorStop(0.5, style.oceanBottom);
    oceanGrad.addColorStop(1, style.oceanTop);
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, 512, 256);

    // Coastal shallow rim
    ctx.fillStyle = style.landRim;
    for (const b of EARTH_CONTINENTS) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.rx + 4, b.ry + 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Main continent body
    ctx.fillStyle = style.landFill;
    for (const b of EARTH_CONTINENTS) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.rx, b.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Seasonal blossom / sun / autumn / frost speckles
    ctx.fillStyle = style.accentDots;
    EARTH_CONTINENTS.forEach((b, idx) => {
      for (let k = 0; k < 4; k++) {
        const ang = idx * 1.3 + k * 1.55;
        const dx = Math.cos(ang) * b.rx * 0.48;
        const dy = Math.sin(ang) * b.ry * 0.45;
        ctx.beginPath();
        ctx.arc(b.x + dx, b.y + dy, 3.2 + (k % 2) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Polar ice caps
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, style.iceHeight);
    for (let x = 512; x >= 0; x -= 32) {
      const wave = Math.sin(x * 0.04) * 5;
      ctx.lineTo(x, style.iceHeight + wave);
    }
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 256);
    ctx.lineTo(512, 256);
    ctx.lineTo(512, 256 - style.iceHeight);
    for (let x = 512; x >= 0; x -= 32) {
      const wave = Math.cos(x * 0.045) * 5;
      ctx.lineTo(x, 256 - style.iceHeight + wave);
    }
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function paintEarthNightLightsCanvas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 512, 256);

    const lightColors = ['#FFE066', '#FFD166', '#FFF3B0', '#FF9F1C'];
    EARTH_CONTINENTS.forEach((b, idx) => {
      // Skip icy far-north Greenland for dense cities
      const count = idx === EARTH_CONTINENTS.length - 1 ? 3 : 10;
      for (let i = 0; i < count; i++) {
        const s1 = Math.sin((idx + 1) * 31.7 + i * 17.3) * 43758.5;
        const s2 = Math.sin((idx + 1) * 71.1 + i * 43.9) * 19421.7;
        const u = (s1 - Math.floor(s1)) * 2 - 1;
        const v = (s2 - Math.floor(s2)) * 2 - 1;
        const lx = b.x + u * b.rx * 0.65;
        const ly = b.y + v * b.ry * 0.65;
        const col = lightColors[(idx + i) % lightColors.length];
        const glow = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 6.5);
        glow.addColorStop(0, col);
        glow.addColorStop(0.45, 'rgba(255, 214, 102, 0.55)');
        glow.addColorStop(1, 'rgba(255, 214, 102, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function paintEarthCloudsCanvas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 28; i++) {
      const s1 = Math.sin(i * 19.31 + 0.7) * 43758.5;
      const s2 = Math.sin(i * 47.17 + 2.3) * 28191.3;
      const cx = (s1 - Math.floor(s1)) * 512;
      const cy = 28 + (s2 - Math.floor(s2)) * 200;
      const rw = 24 + (i % 5) * 10;
      const rh = 9 + (i % 3) * 4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + rw * 0.45, cy - 3, rw * 0.6, rh * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createEarthSurfaceTextures(): EarthSurfaceTextures {
  const seasonMaps: Record<EarthSeason, THREE.CanvasTexture> = {
    spring: paintEarthSeasonCanvas('spring'),
    summer: paintEarthSeasonCanvas('summer'),
    autumn: paintEarthSeasonCanvas('autumn'),
    winter: paintEarthSeasonCanvas('winter'),
  };
  const dayMap = seasonMaps.summer;
  const nightLightsMap = paintEarthNightLightsCanvas();
  const cloudsMap = paintEarthCloudsCanvas();

  const tempColor = new THREE.Color();

  const applySeasonTint = (
    material: THREE.MeshStandardMaterial,
    seasonProgress: number
  ): { season: EarthSeason; snowFactor: number; foliageColor: THREE.Color } => {
    const p = ((seasonProgress % 1) + 1) % 1;
    let season: EarthSeason = 'spring';
    if (p >= 0.75) season = 'winter';
    else if (p >= 0.5) season = 'autumn';
    else if (p >= 0.25) season = 'summer';

    const targetMap = seasonMaps[season];
    if (material.map !== targetMap) {
      material.map = targetMap;
      material.needsUpdate = true;
    }

    const style = SEASON_STYLES[season];
    tempColor.setHex(style.tintHex);
    material.color.lerp(tempColor, 0.25);

    const snowFactor =
      season === 'winter' ? 1 : season === 'autumn' ? 0.3 : season === 'spring' ? 0.2 : 0;

    return {
      season,
      snowFactor,
      foliageColor: new THREE.Color(style.foliageHex),
    };
  };

  const dispose = () => {
    seasonMaps.spring.dispose();
    seasonMaps.summer.dispose();
    seasonMaps.autumn.dispose();
    seasonMaps.winter.dispose();
    nightLightsMap.dispose();
    cloudsMap.dispose();
  };

  return {
    dayMap,
    nightLightsMap,
    cloudsMap,
    seasonMaps,
    applySeasonTint,
    dispose,
  };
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

export function createStandardStudioLights(
  scene: THREE.Scene,
  disposal: DisposalRegistry,
  preset: 'bright' | 'space' | 'sunny'
): StudioLightsRig {
  const group = new THREE.Group();
  group.name = `studio-lights-${preset}`;

  let hemi: THREE.HemisphereLight;
  let key: THREE.DirectionalLight;
  let rim: THREE.DirectionalLight;

  if (preset === 'space') {
    hemi = new THREE.HemisphereLight(0xcce7ff, 0x22264b, 1.08);
    key = new THREE.DirectionalLight(0xfff7e6, 1.4);
    key.position.set(8, 9, 10);
    rim = new THREE.DirectionalLight(0x7dd3fc, 0.58);
    rim.position.set(-8, 4, -8);
  } else if (preset === 'sunny') {
    hemi = new THREE.HemisphereLight(0xfffef5, 0xc8e6c9, 1.32);
    key = new THREE.DirectionalLight(0xfff1c4, 1.45);
    key.position.set(10, 16, 10);
    rim = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rim.position.set(-10, 7, -8);
  } else {
    hemi = new THREE.HemisphereLight(0xffffff, 0xffe8d6, 1.36);
    key = new THREE.DirectionalLight(0xfffaf0, 1.2);
    key.position.set(6, 11, 8);
    rim = new THREE.DirectionalLight(0xc7d2fe, 0.48);
    rim.position.set(-7, 5, -6);
  }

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
 * Child Explorer Avatar Rig (Boy / Girl + Zone Mode + Cosmetics)
 * ---------------------------------------------------------------------- */

export interface ChildAvatarOptions {
  gender: DiscoveryAvatarGender;
  zoneMode: DiscoveryAvatarZoneMode;
  equipped: DiscoveryEquippedCosmetics;
}

export interface ChildAvatarRig {
  group: THREE.Group;
  head: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  faceMat: THREE.MeshStandardMaterial;
  setMood: (mood: DiscoveryAvatarMood) => void;
  animateIdle: (t: number) => void;
  animateRun: (t: number) => void;
  animateFloat: (t: number) => void;
}

function resolveOutfitPalette(
  zoneMode: DiscoveryAvatarZoneMode,
  outfitId: string
): { torso: number; sleeve: number; trim: number; pants: number; badge: number } {
  if (outfitId === 'outfit-rainbow-lab') {
    return { torso: 0xffffff, sleeve: 0xff7eb6, trim: 0x38bdf8, pants: 0x6366f1, badge: 0xfacc15 };
  }
  if (outfitId === 'outfit-galaxy-suit') {
    return { torso: 0x4338ca, sleeve: 0x6366f1, trim: 0x22d3ee, pants: 0x312e81, badge: 0xfde047 };
  }
  if (outfitId === 'outfit-neon-vest') {
    return { torso: 0x84cc16, sleeve: 0xf97316, trim: 0xfef08a, pants: 0x334155, badge: 0x38bdf8 };
  }

  if (zoneMode === 'space') {
    return { torso: 0xf8fafc, sleeve: 0xe2e8f0, trim: 0x0ea5e9, pants: 0xf1f5f9, badge: 0xf97316 };
  }
  if (zoneMode === 'construction') {
    return { torso: 0xfbbf24, sleeve: 0x3b82f6, trim: 0xf97316, pants: 0x1e40af, badge: 0xfef08a };
  }
  // 'casual'
  return { torso: 0x60a5fa, sleeve: 0x93c5fd, trim: 0xffffff, pants: 0x475569, badge: 0xffd166 };
}

export function createChildAvatarMesh(
  disposal: DisposalRegistry,
  options: ChildAvatarOptions
): ChildAvatarRig {
  const { gender, zoneMode, equipped } = options;
  const palette = resolveOutfitPalette(zoneMode, equipped.outfit);

  const group = new THREE.Group();
  group.name = 'child-avatar';

  const skinMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd6b8, roughness: 0.52 })
  );
  const hairMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: gender === 'girl' ? 0x5c3622 : 0x4a2c1d,
      roughness: 0.65,
    })
  );
  const torsoMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: palette.torso, roughness: 0.42 })
  );
  const sleeveMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: palette.sleeve, roughness: 0.45 })
  );
  const trimMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.35 })
  );
  const pantsMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.55 })
  );
  const shoeMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: zoneMode === 'space' ? 0x0ea5e9 : zoneMode === 'construction' ? 0x78350f : 0xef4444,
      roughness: 0.45,
    })
  );
  const badgeMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.badge,
      emissive: palette.badge,
      emissiveIntensity: 0.25,
      roughness: 0.3,
    })
  );

  // Body (Torso Group)
  const body = new THREE.Group();
  body.position.set(0, 0.78, 0);
  group.add(body);

  const torsoGeo = disposal.trackGeo(new THREE.CapsuleGeometry(0.24, 0.28, 10, 18));
  const torsoMesh = new THREE.Mesh(torsoGeo, torsoMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  body.add(torsoMesh);

  // Decorative outfit stripes / chest box
  if (equipped.outfit === 'outfit-rainbow-lab') {
    const stripeColors = [0xff595e, 0xffca3a, 0x8ac926];
    stripeColors.forEach((col, idx) => {
      const band = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.246, 0.248, 0.055, 18)),
        disposal.trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }))
      );
      band.position.y = 0.08 - idx * 0.075;
      body.add(band);
    });
  } else {
    const belt = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.248, 0.248, 0.07, 18)),
      trimMat
    );
    belt.position.y = -0.1;
    body.add(belt);
  }

  const badge = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.08)),
    badgeMat
  );
  badge.position.set(0, 0.09, 0.22);
  body.add(badge);

  // Spacesuit oxygen backpack
  if (zoneMode === 'space') {
    const pack = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.32, 0.36, 0.16)),
      trimMat
    );
    pack.position.set(0, 0.04, -0.24);
    pack.castShadow = true;
    body.add(pack);
  }

  // Arms
  const buildArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.31, 0.94, 0);

    const upper = new THREE.Mesh(
      disposal.trackGeo(new THREE.CapsuleGeometry(0.085, 0.2, 8, 12)),
      sleeveMat
    );
    upper.position.y = -0.14;
    upper.castShadow = true;
    pivot.add(upper);

    const hand = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.09, 12, 10)),
      zoneMode === 'space' ? trimMat : skinMat
    );
    hand.position.y = -0.31;
    hand.castShadow = true;
    pivot.add(hand);

    group.add(pivot);
    return pivot;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Legs
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.48, 0);

    const leg = new THREE.Mesh(
      disposal.trackGeo(new THREE.CapsuleGeometry(0.095, 0.18, 8, 12)),
      pantsMat
    );
    leg.position.y = -0.18;
    leg.castShadow = true;
    pivot.add(leg);

    const shoe = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.115, 12, 10)),
      shoeMat
    );
    shoe.scale.set(1, 0.72, 1.32);
    shoe.position.set(0, -0.38, 0.04);
    shoe.castShadow = true;
    pivot.add(shoe);

    group.add(pivot);
    return pivot;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Head & Face Decal
  const head = new THREE.Group();
  head.position.set(0, 1.27, 0);
  group.add(head);

  const headRadius = 0.36;
  const headMesh = new THREE.Mesh(
    disposal.trackGeo(new THREE.SphereGeometry(headRadius, 24, 18)),
    skinMat
  );
  headMesh.castShadow = true;
  head.add(headMesh);

  // Ears
  const earGeo = disposal.trackGeo(new THREE.SphereGeometry(0.075, 10, 8));
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * (headRadius - 0.02), -0.02, 0);
    head.add(ear);
  }

  // Face textures cached once so setMood() never allocates mid-frame
  const faceCache = new Map<DiscoveryAvatarMood, THREE.CanvasTexture>();
  const getMoodTex = (mood: DiscoveryAvatarMood): THREE.CanvasTexture => {
    let tex = faceCache.get(mood);
    if (!tex) {
      tex = disposal.trackTex(createFaceTexture(mood));
      faceCache.set(mood, tex);
    }
    return tex;
  };

  const initialTex = getMoodTex('happy');
  const faceMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      map: initialTex,
      transparent: true,
      alphaTest: 0.03,
      depthWrite: false,
      roughness: 0.65,
      emissive: 0xffffff,
      emissiveMap: initialTex,
      emissiveIntensity: 0.25,
    })
  );

  // Curved spherical front patch aligned along +Z
  const faceGeo = disposal.trackGeo(
    new THREE.SphereGeometry(
      headRadius + 0.008,
      18,
      14,
      Math.PI * 0.22,
      Math.PI * 0.56,
      Math.PI * 0.26,
      Math.PI * 0.5
    )
  );
  const facePatch = new THREE.Mesh(faceGeo, faceMat);
  head.add(facePatch);

  // Hair cap (boy vs girl) — lifted slightly above brow so eyes shine clearly
  const hairCap = new THREE.Mesh(
    disposal.trackGeo(
      new THREE.SphereGeometry(headRadius + 0.022, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48)
    ),
    hairMat
  );
  hairCap.rotation.x = -0.32;
  hairCap.castShadow = true;
  head.add(hairCap);

  if (gender === 'girl') {
    const bunGeo = disposal.trackGeo(new THREE.SphereGeometry(0.135, 14, 10));
    const bowMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xff6b8b, roughness: 0.35 })
    );
    const bowGeo = disposal.trackGeo(new THREE.TorusGeometry(0.085, 0.026, 8, 14));
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(bunGeo, hairMat);
      bun.position.set(side * 0.35, 0.16, -0.06);
      bun.castShadow = true;
      const bow = new THREE.Mesh(bowGeo, bowMat);
      bow.position.set(side * 0.29, 0.13, -0.04);
      bow.rotation.y = side * 0.6;
      head.add(bun, bow);
    }
  } else {
    // Boy front hair tuft
    const tuft = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
      hairMat
    );
    tuft.scale.set(1.4, 0.65, 1.1);
    tuft.position.set(0.05, 0.31, 0.17);
    head.add(tuft);
  }

  // Space glass helmet bubble
  if (zoneMode === 'space') {
    const visor = new THREE.Mesh(
      disposal.trackGeo(new THREE.SphereGeometry(headRadius + 0.11, 22, 18)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.28,
          roughness: 0.1,
          metalness: 0.1,
          depthWrite: false,
        })
      )
    );
    head.add(visor);

    const collar = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.28, 0.05, 10, 20)),
      trimMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.28;
    head.add(collar);
  }

  // Head Cosmetic / Zone Hard-Hat
  const effectiveHeadId =
    equipped.head === 'default-head' && zoneMode === 'construction'
      ? 'head-zone-hardhat'
      : equipped.head;

  const hatHeightOffset = zoneMode === 'space' ? 0.1 : 0;

  if (effectiveHeadId === 'head-zone-hardhat' || effectiveHeadId === 'head-gold-hardhat') {
    const isGold = effectiveHeadId === 'head-gold-hardhat';
    const hatMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: isGold ? 0xf59e0b : 0xfacc15,
        roughness: isGold ? 0.22 : 0.35,
        metalness: isGold ? 0.35 : 0.05,
      })
    );
    const dome = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.SphereGeometry(headRadius + 0.045, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)
      ),
      hatMat
    );
    dome.position.y = 0.08 + hatHeightOffset;
    const brim = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(headRadius + 0.1, headRadius + 0.1, 0.04, 22)),
      hatMat
    );
    brim.position.set(0, 0.09 + hatHeightOffset, 0.04);
    head.add(dome, brim);

    if (isGold) {
      const lamp = new THREE.Mesh(
        disposal.trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12)),
        disposal.trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: 0xfef08a,
            emissiveIntensity: 0.7,
          })
        )
      );
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(0, 0.23 + hatHeightOffset, headRadius + 0.04);
      head.add(lamp);
    }
  } else if (effectiveHeadId === 'head-astro-star') {
    const bandMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    const starMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.38,
        roughness: 0.2,
      })
    );
    const band = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(headRadius + 0.03, 0.03, 8, 22, Math.PI * 1.15)),
      bandMat
    );
    band.rotation.z = -0.22;
    band.position.y = 0.06 + hatHeightOffset;
    head.add(band);

    const stemGeo = disposal.trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8));
    const starGeo = disposal.trackGeo(new THREE.OctahedronGeometry(0.085, 0));
    for (const side of [-1, 1]) {
      const stem = new THREE.Mesh(stemGeo, bandMat);
      stem.position.set(side * 0.22, 0.4 + hatHeightOffset, 0);
      stem.rotation.z = -side * 0.25;
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(side * 0.25, 0.52 + hatHeightOffset, 0);
      head.add(stem, star);
    }
  } else if (effectiveHeadId === 'head-explorer-cap') {
    const capMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.45 })
    );
    const visorMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
    );
    const crown = new THREE.Mesh(
      disposal.trackGeo(
        new THREE.SphereGeometry(headRadius + 0.04, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)
      ),
      capMat
    );
    crown.position.y = 0.09 + hatHeightOffset;
    const peak = new THREE.Mesh(
      disposal.trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.28)),
      visorMat
    );
    peak.position.set(0, 0.12 + hatHeightOffset, 0.3);
    head.add(crown, peak);
  } else if (effectiveHeadId === 'head-crown-scientist') {
    const goldMat = disposal.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.22,
        roughness: 0.22,
        metalness: 0.45,
      })
    );
    const crownBase = new THREE.Mesh(
      disposal.trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.14, 16)),
      goldMat
    );
    crownBase.position.y = 0.38 + hatHeightOffset;
    head.add(crownBase);

    const tipGeo = disposal.trackGeo(new THREE.ConeGeometry(0.055, 0.14, 6));
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(tipGeo, goldMat);
      tip.position.set(Math.sin(ang) * 0.18, 0.49 + hatHeightOffset, Math.cos(ang) * 0.18);
      head.add(tip);
    }

    const gem = new THREE.Mesh(
      disposal.trackGeo(new THREE.OctahedronGeometry(0.06, 0)),
      disposal.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0xc084fc,
          emissiveIntensity: 0.5,
          roughness: 0.15,
        })
      )
    );
    gem.position.set(0, 0.4 + hatHeightOffset, 0.23);
    head.add(gem);
  }

  let currentMood: DiscoveryAvatarMood = 'happy';

  const setMood = (mood: DiscoveryAvatarMood) => {
    if (currentMood === mood) return;
    currentMood = mood;
    const tex = getMoodTex(mood);
    faceMat.map = tex;
    faceMat.emissiveMap = tex;
    faceMat.needsUpdate = true;
  };

  const animateIdle = (t: number) => {
    const breath = Math.sin(t * 2.4);
    body.position.y = 0.78 + breath * 0.015;
    head.position.y = 1.27 + breath * 0.02;
    head.rotation.set(Math.sin(t * 1.1) * 0.04, Math.sin(t * 0.7) * 0.06, 0);
    leftArm.rotation.set(Math.sin(t * 1.8) * 0.06, 0, 0.14);
    rightArm.rotation.set(-Math.sin(t * 1.8) * 0.06, 0, -0.14);
    leftLeg.rotation.set(0, 0, 0);
    rightLeg.rotation.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
  };

  const animateRun = (t: number) => {
    const swing = Math.sin(t * 10.5);
    const hop = Math.abs(Math.sin(t * 10.5)) * 0.08;
    body.position.y = 0.78 + hop;
    body.rotation.x = 0.12;
    head.position.y = 1.27 + hop * 1.1;
    head.rotation.set(-0.04, Math.sin(t * 5.25) * 0.07, 0);
    leftArm.rotation.set(swing * 0.85, 0, 0.18);
    rightArm.rotation.set(-swing * 0.85, 0, -0.18);
    leftLeg.rotation.set(-swing * 0.82, 0, 0);
    rightLeg.rotation.set(swing * 0.82, 0, 0);
  };

  const animateFloat = (t: number) => {
    const bob = Math.sin(t * 2.1) * 0.07;
    body.position.y = 0.78 + bob;
    body.rotation.x = 0;
    head.position.y = 1.27 + bob * 1.05;
    head.rotation.set(Math.sin(t * 1.4) * 0.08, Math.cos(t * 1.1) * 0.08, Math.sin(t * 1.2) * 0.06);
    leftArm.rotation.set(-0.35 + Math.sin(t * 2.2) * 0.2, 0, 0.48 + Math.cos(t * 1.9) * 0.12);
    rightArm.rotation.set(-0.35 - Math.sin(t * 2.2) * 0.2, 0, -0.48 - Math.cos(t * 1.9) * 0.12);
    leftLeg.rotation.set(0.24 + Math.sin(t * 2.3) * 0.18, 0, 0.06);
    rightLeg.rotation.set(0.24 - Math.sin(t * 2.3) * 0.18, 0, -0.06);
  };

  return {
    group,
    head,
    body,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    faceMat,
    setMood,
    animateIdle,
    animateRun,
    animateFloat,
  };
}

/* -------------------------------------------------------------------------
 * Floating Mini-Bot Helper Rig
 * ---------------------------------------------------------------------- */

export interface MiniBotRig {
  group: THREE.Group;
  update: (t: number, targetPos?: THREE.Vector3) => void;
  celebrate: () => void;
}

export function createMiniBotHelperMesh(
  disposal: DisposalRegistry,
  buddyCosmeticId: string
): MiniBotRig {
  const paletteMap: Record<string, { shell: number; accent: number; glow: number }> = {
    'default-buddy': { shell: 0x38bdf8, accent: 0xf8fafc, glow: 0x67e8f9 },
    'buddy-mint-bot': { shell: 0x34d399, accent: 0xecfdf5, glow: 0xa7f3d0 },
    'buddy-sunny-bot': { shell: 0xfbbf24, accent: 0xfffbeb, glow: 0xfde68a },
    'buddy-star-bot': { shell: 0xa855f7, accent: 0xfde047, glow: 0xfef08a },
  };
  const pal = paletteMap[buddyCosmeticId] ?? paletteMap['default-buddy'];

  const group = new THREE.Group();
  group.name = 'mini-bot';
  const visual = new THREE.Group();
  group.add(visual);

  const shellMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: pal.shell, roughness: 0.28, metalness: 0.12 })
  );
  const accentMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: pal.accent, roughness: 0.35 })
  );
  const visorMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.25 })
  );
  const glowMat = disposal.trackMat(
    new THREE.MeshStandardMaterial({
      color: pal.glow,
      emissive: pal.glow,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    })
  );

  // Spherical chassis
  const body = new THREE.Mesh(
    disposal.trackGeo(new THREE.SphereGeometry(0.24, 20, 16)),
    shellMat
  );
  body.castShadow = true;
  visual.add(body);

  // Belly stripe ring
  const belt = new THREE.Mesh(
    disposal.trackGeo(new THREE.TorusGeometry(0.235, 0.025, 8, 24)),
    accentMat
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = -0.05;
  visual.add(belt);

  // Curved front visor plate
  const visor = new THREE.Mesh(
    disposal.trackGeo(new THREE.BoxGeometry(0.3, 0.14, 0.12)),
    visorMat
  );
  visor.position.set(0, 0.03, 0.18);
  visual.add(visor);

  // Glowing LED eyes
  const eyeGeo = disposal.trackGeo(new THREE.SphereGeometry(0.038, 10, 8));
  const leftEye = new THREE.Mesh(eyeGeo, glowMat);
  leftEye.position.set(-0.075, 0.03, 0.235);
  const rightEye = new THREE.Mesh(eyeGeo, glowMat);
  rightEye.position.set(0.075, 0.03, 0.235);
  visual.add(leftEye, rightEye);

  // Top antenna
  const stem = new THREE.Mesh(
    disposal.trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8)),
    accentMat
  );
  stem.position.y = 0.29;
  const bulb = new THREE.Mesh(
    disposal.trackGeo(new THREE.SphereGeometry(0.055, 12, 10)),
    glowMat
  );
  bulb.position.y = 0.39;
  visual.add(stem, bulb);

  // Side thruster pods
  const podGeo = disposal.trackGeo(new THREE.CapsuleGeometry(0.05, 0.08, 6, 10));
  const thrusterRingGeo = disposal.trackGeo(new THREE.TorusGeometry(0.045, 0.014, 6, 14));
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(podGeo, accentMat);
    pod.position.set(side * 0.27, -0.04, 0);
    const flame = new THREE.Mesh(thrusterRingGeo, glowMat);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side * 0.27, -0.12, 0);
    visual.add(pod, flame);
  }

  // Star halo for top reward buddy
  if (buddyCosmeticId === 'buddy-star-bot') {
    const halo = new THREE.Mesh(
      disposal.trackGeo(new THREE.TorusGeometry(0.32, 0.02, 8, 28)),
      glowMat
    );
    halo.rotation.x = Math.PI * 0.38;
    visual.add(halo);
  }

  let celebrateTimer = 0;

  const celebrate = () => {
    celebrateTimer = 0.8;
  };

  let lastT = 0;

  const update = (t: number, targetPos?: THREE.Vector3) => {
    const dt = lastT === 0 ? 0.016 : Math.min(0.05, Math.max(0, t - lastT));
    lastT = t;

    if (targetPos) {
      group.position.lerp(targetPos, 1 - Math.exp(-6 * dt));
    }

    let hop = Math.sin(t * 2.8) * 0.08;
    let spinY = Math.sin(t * 1.4) * 0.16;

    if (celebrateTimer > 0) {
      celebrateTimer = Math.max(0, celebrateTimer - dt);
      const p = 1 - celebrateTimer / 0.8;
      hop += Math.sin(p * Math.PI * 2) * 0.18;
      spinY += p * Math.PI * 2;
      glowMat.emissiveIntensity = 1.25;
    } else {
      glowMat.emissiveIntensity = 0.72 + Math.sin(t * 4) * 0.12;
    }

    visual.position.y = hop;
    visual.rotation.y = spinY;
    const blink = Math.abs(Math.sin(t * 0.9)) > 0.992 ? 0.15 : 1;
    leftEye.scale.y = blink;
    rightEye.scale.y = blink;
  };

  return { group, update, celebrate };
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
