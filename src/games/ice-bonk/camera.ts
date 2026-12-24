import * as THREE from 'three';
import {
  GOAL_DEPTH,
  RINK_HALF_H,
  RINK_HALF_W,
  type IceBonkCameraMode,
  type IceBonkState,
} from './types';

const PORTRAIT_ASPECT_THRESHOLD = 1.15;
const FANS_FOV = 40;
const TOPDOWN_FOV = 36;
const DEG2RAD = Math.PI / 180;
const SHAKE_DURATION = 0.18;

export class IceBonkCameraRig {
  readonly camera: THREE.PerspectiveCamera;
  private mode: IceBonkCameraMode;
  private aspect = 16 / 9;
  private portrait2P = false;

  private readonly curPos = new THREE.Vector3(0, 11.8, 14.5);
  private readonly curLook = new THREE.Vector3(0, 0.25, -0.4);
  private readonly targetPos = new THREE.Vector3(0, 11.8, 14.5);
  private readonly targetLook = new THREE.Vector3(0, 0.25, -0.4);
  private readonly upVec = new THREE.Vector3(0, 1, 0);

  private shakeAmount = 0;
  private shakeTimer = 0;
  private shakePhase = 0;

  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly icePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly hitPoint = new THREE.Vector3();

  constructor(mode: IceBonkCameraMode, aspect = 16 / 9) {
    this.mode = mode;
    this.aspect = Math.max(0.35, aspect);
    this.camera = new THREE.PerspectiveCamera(
      mode === 'fans-1p' ? FANS_FOV : TOPDOWN_FOV,
      this.aspect,
      0.5,
      240
    );
    this.recomputeOrientation();
    this.snapToBaseline();
  }

  setMode(mode: IceBonkCameraMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.camera.fov = mode === 'fans-1p' ? FANS_FOV : TOPDOWN_FOV;
    this.recomputeOrientation();
    this.camera.updateProjectionMatrix();
    this.snapToBaseline();
  }

  resize(width: number, height: number): void {
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    this.aspect = Math.max(0.35, safeW / safeH);
    this.camera.aspect = this.aspect;
    this.camera.fov = this.mode === 'fans-1p' ? FANS_FOV : TOPDOWN_FOV;
    this.recomputeOrientation();
    this.camera.updateProjectionMatrix();
    this.snapToBaseline();
  }

  isPortrait2P(): boolean {
    return this.portrait2P;
  }

  triggerShake(amount: number): void {
    const clamped = Math.max(0, Math.min(0.8, amount));
    const activeStrength =
      this.shakeTimer > 0 ? this.shakeAmount * (this.shakeTimer / SHAKE_DURATION) : 0;
    if (clamped >= activeStrength) {
      this.shakeAmount = clamped;
      this.shakeTimer = SHAKE_DURATION;
    }
  }

  private recomputeOrientation(): void {
    this.portrait2P = this.mode === 'topdown-2p' && this.aspect < PORTRAIT_ASPECT_THRESHOLD;
  }

  private computeBaseline(outPos: THREE.Vector3, outLook: THREE.Vector3, outUp: THREE.Vector3): void {
    if (this.mode === 'fans-1p') {
      outUp.set(0, 1, 0);
      const halfVFov = (FANS_FOV * 0.5) * DEG2RAD;
      const tanHalfV = Math.tan(halfVFov);
      const tanHalfH = tanHalfV * this.aspect;

      // Broadcast Stand Fans POV (~38.5 deg pitch) with true sin(pitch) vertical foreshortening.
      const pitch = 38.5 * DEG2RAD;
      const sinP = Math.sin(pitch);
      const projectedHalfH = RINK_HALF_H * sinP + 1.05;
      const rinkSpanHalfX = RINK_HALF_W + GOAL_DEPTH + 1.05;
      const minDistForWidth = rinkSpanHalfX / Math.max(0.22, tanHalfH);
      const minDistForHeight = projectedHalfH / Math.max(0.22, tanHalfV);
      const baseDist = Math.max(13.2, Math.min(36.0, Math.max(minDistForWidth, minDistForHeight)));

      const distY = baseDist * sinP;
      const distZ = baseDist * Math.cos(pitch);

      outLook.set(0, 0.15, -0.35);
      outPos.set(0, distY + 0.15, distZ - 0.35);
      return;
    }

    const halfVFov = (TOPDOWN_FOV * 0.5) * DEG2RAD;
    const tanHalfV = Math.tan(halfVFov);
    const tanHalfH = tanHalfV * this.aspect;

    if (this.portrait2P) {
      // Rotate 90 deg around Y so P1 Blue (-X) sits at BOTTOM and P2 Red (+X) sits at TOP.
      // Full-screen symmetric top-down shifted slightly down below the compact top HUD bar;
      // floating translucent controls overlay corners cleanly without shrinking the rink.
      outUp.set(1, 0, 0);
      const halfLen = RINK_HALF_W + GOAL_DEPTH + 0.48;
      const halfWid = RINK_HALF_H + 0.38;
      const camYForLen = (halfLen / 0.88) / tanHalfV;
      const camYForWid = (halfWid / 0.96) / Math.max(0.18, tanHalfH);
      const camY = Math.max(20.0, Math.min(72.0, Math.max(camYForLen, camYForWid)));
      const hudOffsetX = 0.72;
      outLook.set(hudOffsetX, 0, 0);
      outPos.set(hudOffsetX, camY, 0);
    } else {
      // Landscape 2P: Left vs Right full-screen top-down with subtle tilt for 3D depth.
      outUp.set(0, 1, 0);
      const halfWid = RINK_HALF_W + GOAL_DEPTH + 0.5;
      const halfLen = RINK_HALF_H + 0.48;
      const camYForWid = (halfWid / 0.94) / Math.max(0.2, tanHalfH);
      const camYForLen = (halfLen / 0.9) / tanHalfV;
      const camY = Math.max(16.0, Math.min(48.0, Math.max(camYForWid, camYForLen)));
      outLook.set(0, 0, -0.32);
      outPos.set(0, camY, camY * 0.08 - 0.32);
    }
  }

  private snapToBaseline(): void {
    this.computeBaseline(this.targetPos, this.targetLook, this.upVec);
    this.curPos.copy(this.targetPos);
    this.curLook.copy(this.targetLook);
    this.camera.up.copy(this.upVec);
    this.camera.position.copy(this.curPos);
    this.camera.lookAt(this.curLook);
    this.camera.updateMatrixWorld();
  }

  update(state: IceBonkState, dt: number, reducedMotion: boolean): void {
    this.computeBaseline(this.targetPos, this.targetLook, this.upVec);
    this.camera.up.copy(this.upVec);

    if (this.mode === 'fans-1p' && !reducedMotion) {
      // Gentle broadcast horizontal tracking following the puck without inducing nausea.
      const maxPan = 1.45;
      const puckNormX = Math.max(-1, Math.min(1, state.puck.x / RINK_HALF_W));
      const panX = puckNormX * maxPan;
      this.targetPos.x += panX;
      this.targetLook.x += panX * 0.92;

      // Subtle 11% celebratory zoom toward the scoring goal net during goal celebration.
      if (state.phase === 'goal' && state.lastScoringTeam !== null) {
        const netX = state.lastScoringTeam === 0 ? RINK_HALF_W * 0.72 : -RINK_HALF_W * 0.72;
        this.targetLook.x = this.targetLook.x * 0.45 + netX * 0.55;
        this.targetPos.x = this.targetPos.x * 0.55 + netX * 0.45;
        this.targetPos.lerp(this.targetLook, 0.11);
      }
    } else if (this.mode === 'topdown-2p' && state.phase === 'goal' && !reducedMotion) {
      // Tiny celebratory zoom keeping both sides strictly fair in 2P.
      this.targetPos.y *= 0.95;
    }

    const stepDt = Math.min(0.08, Math.max(0.001, dt));
    const alpha = reducedMotion ? 1.0 : 1 - Math.exp(-5.2 * stepDt);
    this.curPos.lerp(this.targetPos, alpha);
    this.curLook.lerp(this.targetLook, alpha);

    if (reducedMotion) {
      this.shakeTimer = 0;
      this.shakeAmount = 0;
      this.camera.position.copy(this.curPos);
      this.camera.lookAt(this.curLook);
    } else if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - stepDt);
      this.shakePhase += stepDt * 68;
      const decay = this.shakeTimer / SHAKE_DURATION;
      const amp = this.shakeAmount * decay * decay;
      const sx = Math.sin(this.shakePhase * 1.13) * amp;
      const sy = Math.cos(this.shakePhase * 1.67) * amp * 0.72;
      if (this.mode === 'topdown-2p') {
        this.camera.position.set(this.curPos.x + sx, this.curPos.y, this.curPos.z + sy);
        this.camera.lookAt(this.curLook.x + sx * 0.35, this.curLook.y, this.curLook.z + sy * 0.35);
      } else {
        this.camera.position.set(this.curPos.x + sx, this.curPos.y + sy, this.curPos.z);
        this.camera.lookAt(this.curLook.x + sx * 0.35, this.curLook.y + sy * 0.25, this.curLook.z);
      }
    } else {
      this.camera.position.copy(this.curPos);
      this.camera.lookAt(this.curLook);
    }
    this.camera.updateMatrixWorld();
  }

  screenToRink(
    clientX: number,
    clientY: number,
    domElement: HTMLElement,
    rotated1P = false
  ): { x: number; z: number } | null {
    const rect = domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (rotated1P) {
      // Container is rotated 90 deg CW: local +X maps to +clientY, local +Y maps to -clientX.
      const u = (clientY - rect.top) / rect.height;
      const v = 1 - (clientX - rect.left) / rect.width;
      this.pointerNdc.set(u * 2 - 1, 1 - v * 2);
    } else {
      this.pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
    }
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.icePlane, this.hitPoint);
    if (!hit) return null;
    return { x: hit.x, z: hit.z };
  }
}
