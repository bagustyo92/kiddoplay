import * as THREE from 'three';
import {
  getVortexTileTexture,
  VORTEX_TILE,
  type CosmoGulpTextures,
  type DisposalRegistry,
} from './assets';
import { mergeColoredParts } from './models';
import type { ChapterDef } from './types';

interface MoteSlot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  scale: number;
  rotZ: number;
  spinZ: number;
  colorHex: number;
}

interface SeagullSlot {
  angle: number;
  radius: number;
  height: number;
  speed: number;
  phase: number;
}

interface FoamSlot {
  angle: number;
  baseRadius: number;
  phase: number;
  speed: number;
}

const MAX_MOTES = 56;

interface AmbiencePalette {
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
  fogHex: number;
  fogDensity: number;
  apronHex: number;
  rimBorderHex: number;
  skyTintLight: number;
  skyTintDark: number;
  groundTintLight: number;
  groundTintDark: number;
  moteColors: readonly number[];
  moteTile: { col: number; row: number };
}

function getAmbiencePalette(ambienceId: ChapterDef['ambienceId']): AmbiencePalette {
  switch (ambienceId) {
    case 'morning':
      return {
        hemiSky: 0xdff5ff,
        hemiGround: 0x7cb369,
        hemiIntensity: 1.15,
        keyColor: 0xfff8e6,
        keyIntensity: 1.25,
        rimColor: 0x86d5f5,
        rimIntensity: 0.45,
        fogHex: 0xcbeafa,
        fogDensity: 0.0046,
        apronHex: 0x70b868,
        rimBorderHex: 0x4b8751,
        skyTintLight: 0xffffff,
        skyTintDark: 0x628094,
        groundTintLight: 0xffffff,
        groundTintDark: 0xc2d4d9,
        moteColors: [0xfff2a8, 0x8cd977, 0xffffff, 0xffd266],
        moteTile: VORTEX_TILE.PETAL,
      };
    case 'sunset':
      return {
        hemiSky: 0xffd2a1,
        hemiGround: 0x8c703b,
        hemiIntensity: 1.1,
        keyColor: 0xffbc75,
        keyIntensity: 1.38,
        rimColor: 0xffe6b0,
        rimIntensity: 0.5,
        fogHex: 0xf2c896,
        fogDensity: 0.0052,
        apronHex: 0x9aa34b,
        rimBorderHex: 0x786036,
        skyTintLight: 0xffffff,
        skyTintDark: 0x7d6558,
        groundTintLight: 0xffffff,
        groundTintDark: 0xc9c2b2,
        moteColors: [0xffe785, 0xffc254, 0xfff7d6, 0xf2a144],
        moteTile: VORTEX_TILE.SPARK,
      };
    case 'tropical':
      return {
        hemiSky: 0xc8f4ff,
        hemiGround: 0x48b8c9,
        hemiIntensity: 1.18,
        keyColor: 0xfffdf2,
        keyIntensity: 1.28,
        rimColor: 0x52e0e8,
        rimIntensity: 0.45,
        fogHex: 0x9be2f0,
        fogDensity: 0.0044,
        apronHex: 0x1ea3ba,
        rimBorderHex: 0xd9bf86,
        skyTintLight: 0xffffff,
        skyTintDark: 0x588296,
        groundTintLight: 0xffffff,
        groundTintDark: 0xc2d6db,
        moteColors: [0xffffff, 0xd4f8ff, 0xffe89e, 0x8ef2ff],
        moteTile: VORTEX_TILE.PUFF,
      };
    case 'twilight':
      return {
        hemiSky: 0xc88fb0,
        hemiGround: 0x3f2d4d,
        hemiIntensity: 0.96,
        keyColor: 0xffcfa1,
        keyIntensity: 1.12,
        rimColor: 0x62d9cb,
        rimIntensity: 0.56,
        fogHex: 0x4f3a5c,
        fogDensity: 0.0054,
        apronHex: 0x4b3859,
        rimBorderHex: 0xb8768e,
        skyTintLight: 0xffffff,
        skyTintDark: 0xb89cb0,
        groundTintLight: 0xf7e6ee,
        groundTintDark: 0xd6c2cf,
        moteColors: [0xff6b97, 0xffd154, 0x4fd4c0, 0xff9a66],
        moteTile: VORTEX_TILE.CONFETTI,
      };
    case 'aurora':
      return {
        hemiSky: 0x62a8bf,
        hemiGround: 0x1b3042,
        hemiIntensity: 0.95,
        keyColor: 0xbef2f5,
        keyIntensity: 1.08,
        rimColor: 0xffad5c,
        rimIntensity: 0.55,
        fogHex: 0x162d42,
        fogDensity: 0.005,
        apronHex: 0x193145,
        rimBorderHex: 0x3596a8,
        skyTintLight: 0xffffff,
        skyTintDark: 0xc4dce8,
        groundTintLight: 0xdcebf2,
        groundTintDark: 0xbfd4e0,
        moteColors: [0x5cf2d6, 0xffe075, 0x70c2ff, 0xffa65e],
        moteTile: VORTEX_TILE.STAR,
      };
  }
}

export class ChapterAmbienceRig {
  private readonly scene: THREE.Scene;
  private readonly chapter: ChapterDef;
  private readonly worldRadius: number;
  private readonly registry: DisposalRegistry;
  private readonly palette: AmbiencePalette;

  private readonly root = new THREE.Group();
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;
  private readonly bgColor: THREE.Color;

  private readonly skyMesh: THREE.Mesh;
  private readonly skyMat: THREE.MeshBasicMaterial;
  private readonly groundMat: THREE.MeshLambertMaterial;
  private readonly apronMat: THREE.MeshLambertMaterial;

  // Pooled ambient mote particles (1 InstancedMesh, <= 56 quads).
  private readonly moteInst: THREE.InstancedMesh;
  private readonly motes: MoteSlot[] = [];
  private particleDensity = 1.0;

  // Signature per-chapter perimeter accents (1-2 draw calls total!).
  private cloudInst: THREE.InstancedMesh | null = null;
  private foamInst: THREE.InstancedMesh | null = null;
  private foamSlots: FoamSlot[] = [];
  private gullInst: THREE.InstancedMesh | null = null;
  private gullSlots: SeagullSlot[] = [];
  private auroraMeshes: THREE.Mesh[] = [];
  private auroraMats: THREE.MeshBasicMaterial[] = [];

  private isDark: boolean;

  // Pre-allocated scratch math objects (zero allocations in update()).
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();

  constructor(
    scene: THREE.Scene,
    chapter: ChapterDef,
    worldRadius: number,
    textures: CosmoGulpTextures,
    isDark: boolean,
    registry: DisposalRegistry
  ) {
    this.scene = scene;
    this.chapter = chapter;
    this.worldRadius = worldRadius;
    this.registry = registry;
    this.isDark = isDark;
    this.palette = getAmbiencePalette(chapter.ambienceId);

    this.bgColor = new THREE.Color(this.palette.fogHex);
    this.fog = new THREE.FogExp2(this.palette.fogHex, this.palette.fogDensity);
    this.scene.background = this.bgColor;
    this.scene.fog = this.fog;

    // Strictly <= 3 lights (zero shadow maps!).
    this.hemiLight = new THREE.HemisphereLight(
      this.palette.hemiSky,
      this.palette.hemiGround,
      this.palette.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.palette.keyColor, this.palette.keyIntensity);
    this.keyLight.position.set(28, 48, 22);
    this.keyLight.castShadow = false;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.palette.rimColor, this.palette.rimIntensity);
    this.rimLight.position.set(-26, 22, -30);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight);

    // Sky dome (16x12 inverted low-poly sphere).
    const skyGeo = registry.trackGeo(new THREE.SphereGeometry(worldRadius + 135, 16, 12));
    this.skyMat = registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.skyByAmbience[chapter.ambienceId],
        side: THREE.BackSide,
        fog: false,
        color: 0xffffff,
      })
    );
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.root.add(this.skyMesh);

    // Main circular world ground disc textured with painted chapter plaza/lawn art.
    const groundRadius = worldRadius + 14;
    const groundGeo = registry.trackGeo(new THREE.CircleGeometry(groundRadius, 48));
    groundGeo.rotateX(-Math.PI / 2);
    this.groundMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        map: textures.groundByChapter[chapter.id],
        color: 0xffffff,
      })
    );
    const groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    groundMesh.position.y = 0;
    this.root.add(groundMesh);

    // Outer world apron (ocean / meadow / rolling plain) so camera never reveals a void edge.
    const apronGeo = registry.trackGeo(new THREE.CircleGeometry(worldRadius + 125, 36));
    apronGeo.rotateX(-Math.PI / 2);
    this.apronMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        color: this.palette.apronHex,
      })
    );
    const apronMesh = new THREE.Mesh(apronGeo, this.apronMat);
    apronMesh.position.y = -0.26;
    this.root.add(apronMesh);

    // Crisp rim border curb around playable island disc.
    const curbGeo = registry.trackGeo(new THREE.RingGeometry(groundRadius - 0.5, groundRadius + 1.1, 48));
    curbGeo.rotateX(-Math.PI / 2);
    const curbMat = registry.trackMat(
      new THREE.MeshLambertMaterial({
        color: this.palette.rimBorderHex,
      })
    );
    const curbMesh = new THREE.Mesh(curbGeo, curbMat);
    curbMesh.position.y = -0.02;
    this.root.add(curbMesh);

    // Build chapter-unique perimeter accents (1-2 draw calls each!).
    this.buildSignaturePerimeter(groundRadius);

    // Pooled ambient motes (1 InstancedMesh).
    const moteTex = getVortexTileTexture(textures.vortexAtlas, this.palette.moteTile, registry);
    const moteGeo = registry.trackGeo(new THREE.PlaneGeometry(1, 1));
    const moteMat = registry.trackMat(
      new THREE.MeshBasicMaterial({
        map: moteTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: chapter.ambienceId === 'aurora' ? THREE.AdditiveBlending : THREE.NormalBlending,
      })
    );
    this.moteInst = new THREE.InstancedMesh(moteGeo, moteMat, MAX_MOTES);
    this.moteInst.frustumCulled = false;
    this.initMotes();
    this.root.add(this.moteInst);

    scene.add(this.root);
    this.applyTheme();
  }

  private buildSignaturePerimeter(groundRadius: number): void {
    switch (this.chapter.ambienceId) {
      case 'morning': {
        // Sunny Toytown: 10 puffy white horizon clouds drifting softly.
        const cloudGeo = this.registry.trackGeo(
          mergeColoredParts([
            { geo: new THREE.IcosahedronGeometry(2.8, 1), color: 0xffffff, matrix: new THREE.Matrix4().makeScale(1.3, 0.72, 0.9) },
            { geo: new THREE.IcosahedronGeometry(2.1, 1), color: 0xf7fbff, matrix: new THREE.Matrix4().makeTranslation(2.4, -0.35, 0.2) },
            { geo: new THREE.IcosahedronGeometry(1.9, 1), color: 0xf4f9ff, matrix: new THREE.Matrix4().makeTranslation(-2.3, -0.45, -0.1) },
          ])
        );
        const cloudMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: true })
        );
        const count = 10;
        this.cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, count);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const r = groundRadius + 24 + (i % 3) * 11;
          this.dummy.position.set(Math.sin(a) * r, 11 + (i % 4) * 3.2, Math.cos(a) * r);
          this.dummy.rotation.set(0, a + 0.5, 0);
          this.dummy.scale.setScalar(0.9 + (i % 3) * 0.28);
          this.dummy.updateMatrix();
          this.cloudInst.setMatrixAt(i, this.dummy.matrix);
        }
        this.cloudInst.instanceMatrix.needsUpdate = true;
        this.root.add(this.cloudInst);
        break;
      }

      case 'sunset': {
        // Golden Farmstead: rolling amber horizon hills + warm sunset rim glow!
        const hillGeo = this.registry.trackGeo(
          mergeColoredParts([
            { geo: new THREE.IcosahedronGeometry(1, 1), color: 0xd9a14a, matrix: new THREE.Matrix4().makeScale(1.8, 0.52, 1.0) },
          ])
        );
        const hillMat = this.registry.trackMat(
          new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true })
        );
        const count = 12;
        const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, count);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + 0.14;
          const r = groundRadius + 18 + (i % 3) * 7;
          this.dummy.position.set(Math.sin(a) * r, -1.8, Math.cos(a) * r);
          this.dummy.rotation.set(0, a, 0);
          this.dummy.scale.set(9.5 + (i % 3) * 2.5, 6.2 + (i % 2) * 3.2, 8.5);
          this.dummy.updateMatrix();
          hillInst.setMatrixAt(i, this.dummy.matrix);
        }
        hillInst.instanceMatrix.needsUpdate = true;
        this.root.add(hillInst);

        // Warm glowing horizon sunset arc behind the northern farm edge.
        const sunBandGeo = this.registry.trackGeo(new THREE.RingGeometry(groundRadius + 2, groundRadius + 4.5, 48));
        sunBandGeo.rotateX(-Math.PI / 2);
        const sunBandMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xffd07d,
            transparent: true,
            opacity: 0.36,
            depthWrite: false,
          })
        );
        const sunBand = new THREE.Mesh(sunBandGeo, sunBandMat);
        sunBand.position.y = -0.18;
        this.root.add(sunBand);
        break;
      }

      case 'tropical': {
        // Coral Boardwalk: shimmering coastal foam crests + gliding paper seagulls!
        const foamGeo = this.registry.trackGeo(new THREE.RingGeometry(0.955, 1.0, 12, 1, 0, Math.PI * 0.45));
        foamGeo.rotateX(-Math.PI / 2);
        const foamMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xe6fbff,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          })
        );
        const foamCount = 14;
        this.foamInst = new THREE.InstancedMesh(foamGeo, foamMat, foamCount);
        for (let i = 0; i < foamCount; i++) {
          this.foamSlots.push({
            angle: (i / foamCount) * Math.PI * 2,
            baseRadius: groundRadius + 3.2 + (i % 3) * 5.2,
            phase: i * 1.13,
            speed: 0.55 + (i % 3) * 0.14,
          });
        }
        this.root.add(this.foamInst);

        const gullGeo = this.registry.trackGeo(
          mergeColoredParts([
            {
              geo: new THREE.BoxGeometry(1.15, 0.08, 0.42),
              color: 0xffffff,
              matrix: new THREE.Matrix4().makeRotationZ(0.28).multiply(new THREE.Matrix4().makeTranslation(0.5, 0.12, 0)),
            },
            {
              geo: new THREE.BoxGeometry(1.15, 0.08, 0.42),
              color: 0xf0f8ff,
              matrix: new THREE.Matrix4().makeRotationZ(-0.28).multiply(new THREE.Matrix4().makeTranslation(-0.5, 0.12, 0)),
            },
            {
              geo: new THREE.ConeGeometry(0.16, 0.65, 4),
              color: 0xffd166,
              matrix: new THREE.Matrix4().makeRotationX(Math.PI / 2).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.2)),
            },
          ])
        );
        const gullMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
        );
        const gullCount = 6;
        this.gullInst = new THREE.InstancedMesh(gullGeo, gullMat, gullCount);
        for (let i = 0; i < gullCount; i++) {
          this.gullSlots.push({
            angle: (i / gullCount) * Math.PI * 2,
            radius: groundRadius * (0.45 + (i % 3) * 0.26),
            height: 11.5 + (i % 3) * 2.8,
            speed: 0.16 + (i % 3) * 0.045,
            phase: i * 1.4,
          });
        }
        this.root.add(this.gullInst);
        break;
      }

      case 'twilight': {
        // Candy Carnival: 16 cozy perimeter festoon lantern posts + glowing festoon ring!
        const postGeo = this.registry.trackGeo(
          mergeColoredParts([
            {
              geo: new THREE.CylinderGeometry(0.18, 0.26, 4.6, 6),
              color: 0x5c3a50,
              matrix: new THREE.Matrix4().makeTranslation(0, 2.3, 0),
            },
            {
              geo: new THREE.CylinderGeometry(0.32, 0.2, 0.25, 6),
              color: 0xffc745,
              matrix: new THREE.Matrix4().makeTranslation(0, 4.7, 0),
            },
            {
              geo: new THREE.IcosahedronGeometry(0.55, 0),
              color: 0xffe28a,
              matrix: new THREE.Matrix4().makeTranslation(0, 5.15, 0),
            },
          ])
        );
        const postMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true })
        );
        const postCount = 16;
        const postInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
        const postR = groundRadius - 1.6;
        for (let i = 0; i < postCount; i++) {
          const a = (i / postCount) * Math.PI * 2;
          this.dummy.position.set(Math.sin(a) * postR, 0, Math.cos(a) * postR);
          this.dummy.rotation.set(0, a, 0);
          this.dummy.scale.setScalar(1);
          this.dummy.updateMatrix();
          postInst.setMatrixAt(i, this.dummy.matrix);
        }
        postInst.instanceMatrix.needsUpdate = true;
        this.root.add(postInst);

        const wireGeo = this.registry.trackGeo(new THREE.TorusGeometry(postR, 0.14, 5, 48));
        wireGeo.rotateX(Math.PI / 2);
        const wireMat = this.registry.trackMat(
          new THREE.MeshBasicMaterial({ color: 0xffc966, transparent: true, opacity: 0.72 })
        );
        const wireMesh = new THREE.Mesh(wireGeo, wireMat);
        wireMesh.position.y = 4.65;
        this.root.add(wireMesh);
        break;
      }

      case 'aurora': {
        // Starlight Metro: 2 undulating translucent emerald/cyan aurora ribbons arching high overhead!
        const colors = [0x38f2c8, 0x4fb8ff];
        for (let i = 0; i < 2; i++) {
          const segs = 20;
          const geo = new THREE.PlaneGeometry(groundRadius * 2.2, 16, segs, 1);
          const pos = geo.getAttribute('position');
          for (let v = 0; v < pos.count; v++) {
            const x = pos.getX(v);
            const y = pos.getY(v);
            const curveZ = Math.sin((x / groundRadius) * 2.2 + i * 1.4) * 14;
            const archY = Math.cos((x / (groundRadius * 1.5)) * 1.1) * 12;
            pos.setZ(v, curveZ);
            pos.setY(v, y + archY);
          }
          geo.computeVertexNormals();
          this.registry.trackGeo(geo);

          const mat = this.registry.trackMat(
            new THREE.MeshBasicMaterial({
              color: colors[i],
              transparent: true,
              opacity: i === 0 ? 0.24 : 0.18,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              fog: false,
            })
          );
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(i === 0 ? -6 : 8, 34 + i * 7, -groundRadius * 0.9 - i * 14);
          mesh.rotation.y = i === 0 ? 0.18 : -0.22;
          this.root.add(mesh);
          this.auroraMeshes.push(mesh);
          this.auroraMats.push(mat);
        }
        break;
      }
    }
  }

  private initMotes(): void {
    const spread = Math.max(36, this.worldRadius * 0.95);
    for (let i = 0; i < MAX_MOTES; i++) {
      const col = this.palette.moteColors[i % this.palette.moteColors.length];
      const seedA = ((i * 73) % 100) / 100;
      const seedB = ((i * 41) % 100) / 100;
      const seedC = ((i * 29) % 100) / 100;
      const isRising = this.chapter.ambienceId === 'aurora' || this.chapter.ambienceId === 'sunset';
      this.motes.push({
        x: (seedA * 2 - 1) * spread,
        y: 1.5 + seedC * 16,
        z: (seedB * 2 - 1) * spread,
        vx: (seedA - 0.5) * 1.4,
        vy: isRising ? 0.45 + seedC * 0.65 : -(0.55 + seedC * 0.6),
        vz: (seedB - 0.5) * 1.1,
        phase: i * 0.87,
        scale:
          this.chapter.ambienceId === 'twilight'
            ? 0.34 + (i % 4) * 0.08
            : 0.28 + (i % 4) * 0.07,
        rotZ: seedA * Math.PI * 2,
        spinZ: (i % 2 === 0 ? 1 : -1) * (0.9 + (i % 3) * 0.4),
        colorHex: col,
      });
      this.tmpColor.setHex(col);
      this.moteInst.setColorAt(i, this.tmpColor);
      this.dummy.position.set(this.motes[i].x, this.motes[i].y, this.motes[i].z);
      this.dummy.rotation.set(-0.78, 0, this.motes[i].rotZ);
      this.dummy.scale.setScalar(this.motes[i].scale);
      this.dummy.updateMatrix();
      this.moteInst.setMatrixAt(i, this.dummy.matrix);
    }
    this.moteInst.instanceMatrix.needsUpdate = true;
    if (this.moteInst.instanceColor) this.moteInst.instanceColor.needsUpdate = true;
  }

  private applyTheme(): void {
    const dark = this.isDark;
    const skyTint = dark ? this.palette.skyTintDark : this.palette.skyTintLight;
    const groundTint = dark ? this.palette.groundTintDark : this.palette.groundTintLight;

    this.skyMat.color.setHex(skyTint);
    this.groundMat.color.setHex(groundTint);

    this.bgColor.setHex(this.palette.fogHex);
    if (dark && this.chapter.ambienceId !== 'twilight' && this.chapter.ambienceId !== 'aurora') {
      this.bgColor.multiplyScalar(0.45);
    }
    this.fog.color.copy(this.bgColor);

    const lightMult = dark ? 0.84 : 1.0;
    this.hemiLight.intensity = this.palette.hemiIntensity * lightMult;
    this.keyLight.intensity = this.palette.keyIntensity * (dark ? 0.8 : 1.0);
    this.rimLight.intensity = this.palette.rimIntensity * (dark ? 1.1 : 1.0);
    this.apronMat.color.setHex(this.palette.apronHex);
    if (dark && this.chapter.ambienceId !== 'twilight' && this.chapter.ambienceId !== 'aurora') {
      this.apronMat.color.multiplyScalar(0.72);
    }
  }

  setDark(isDark: boolean): void {
    if (this.isDark === isDark) return;
    this.isDark = isDark;
    this.applyTheme();
  }

  setParticleDensity(factor: number): void {
    this.particleDensity = Math.max(0.25, Math.min(1.0, factor));
  }

  update(
    dt: number,
    timeSec: number,
    focusX: number,
    focusZ: number,
    reducedMotion: boolean
  ): void {
    // Keep sky dome loosely centered on player so horizon remains seamless.
    this.skyMesh.position.set(focusX * 0.65, 0, focusZ * 0.65);
    if (!reducedMotion) {
      this.skyMesh.rotation.y = timeSec * 0.008;
    }

    // Chapter signature animated accents.
    if (!reducedMotion) {
      if (this.cloudInst) {
        this.cloudInst.rotation.y = timeSec * 0.015;
      }

      if (this.foamInst) {
        for (let i = 0; i < this.foamSlots.length; i++) {
          const s = this.foamSlots[i];
          const wave = Math.sin(timeSec * s.speed + s.phase) * 0.5 + 0.5;
          const r = s.baseRadius + wave * 3.8;
          this.dummy.position.set(0, -0.17, 0);
          this.dummy.rotation.set(0, s.angle + timeSec * 0.03, 0);
          this.dummy.scale.set(r, 1, r);
          this.dummy.updateMatrix();
          this.foamInst.setMatrixAt(i, this.dummy.matrix);
        }
        this.foamInst.instanceMatrix.needsUpdate = true;
      }

      if (this.gullInst) {
        for (let i = 0; i < this.gullSlots.length; i++) {
          const g = this.gullSlots[i];
          const a = g.angle + timeSec * g.speed;
          const gx = Math.sin(a) * g.radius;
          const gz = Math.cos(a) * g.radius;
          const gy = g.height + Math.sin(timeSec * 1.9 + g.phase) * 0.65;
          this.dummy.position.set(gx, gy, gz);
          this.dummy.rotation.set(0, a + Math.PI / 2, Math.sin(timeSec * 3.2 + g.phase) * 0.14);
          this.dummy.scale.setScalar(1.0 + (i % 2) * 0.25);
          this.dummy.updateMatrix();
          this.gullInst.setMatrixAt(i, this.dummy.matrix);
        }
        this.gullInst.instanceMatrix.needsUpdate = true;
      }

      for (let i = 0; i < this.auroraMeshes.length; i++) {
        const mesh = this.auroraMeshes[i];
        mesh.position.x = (i === 0 ? -6 : 8) + Math.sin(timeSec * 0.25 + i * 2) * 14;
        this.auroraMats[i].opacity = (i === 0 ? 0.22 : 0.16) + Math.sin(timeSec * 0.8 + i) * 0.06;
      }
    } else if (this.foamInst && this.foamSlots.length > 0) {
      // Position foam once on first tick if reducedMotion is active.
      for (let i = 0; i < this.foamSlots.length; i++) {
        const s = this.foamSlots[i];
        this.dummy.position.set(0, -0.17, 0);
        this.dummy.rotation.set(0, s.angle, 0);
        this.dummy.scale.set(s.baseRadius, 1, s.baseRadius);
        this.dummy.updateMatrix();
        this.foamInst.setMatrixAt(i, this.dummy.matrix);
      }
      this.foamInst.instanceMatrix.needsUpdate = true;
    }

    // Update ambient motes pool (hidden completely under reducedMotion!).
    if (reducedMotion) {
      this.moteInst.visible = false;
      return;
    }
    this.moteInst.visible = true;
    const activeCount = Math.max(8, Math.round(MAX_MOTES * this.particleDensity));
    const halfSpan = 34;

    for (let i = 0; i < MAX_MOTES; i++) {
      if (i >= activeCount) {
        this.dummy.position.set(0, -60, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.moteInst.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const m = this.motes[i];
      m.x += (m.vx + Math.sin(timeSec * 0.9 + m.phase) * 0.55) * dt;
      m.y += m.vy * dt;
      m.z += (m.vz + Math.cos(timeSec * 0.75 + m.phase) * 0.4) * dt;
      m.rotZ += m.spinZ * dt;

      // Wrap motes around player camera focus so atmosphere stays lush everywhere.
      if (m.x < focusX - halfSpan) m.x += halfSpan * 2;
      if (m.x > focusX + halfSpan) m.x -= halfSpan * 2;
      if (m.z < focusZ - halfSpan) m.z += halfSpan * 2;
      if (m.z > focusZ + halfSpan) m.z -= halfSpan * 2;
      if (m.y < 0.8) m.y = 17.5;
      if (m.y > 18.0) m.y = 1.2;

      this.dummy.position.set(m.x, m.y, m.z);
      this.dummy.rotation.set(-0.78, 0, m.rotZ);
      this.dummy.scale.setScalar(m.scale);
      this.dummy.updateMatrix();
      this.moteInst.setMatrixAt(i, this.dummy.matrix);
    }
    this.moteInst.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.remove(this.root);
    this.scene.remove(this.hemiLight);
    this.scene.remove(this.keyLight);
    this.scene.remove(this.rimLight);
    // Individual geometries/materials are tracked in DisposalRegistry and freed by renderer.dispose().
  }
}
