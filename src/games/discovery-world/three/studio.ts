import * as THREE from 'three';
import type {
  DiscoveryAvatarGender,
  DiscoveryCosmeticSlot,
  DiscoveryEquippedCosmetics,
} from '../../../core/types';
import { getTheme } from '../../../ui/theme';
import { getVehiclePaintPalette } from '../catalog';
import { createToyExcavator } from './excavator';
import { createChildAvatarMesh, createMiniBotHelperMesh } from './explorer';
import {
  DisposalRegistry,
  createStandardStudioLights,
} from './shared';

export interface PortraitOrder {
  subject: DiscoveryCosmeticSlot | 'all';
  gender: DiscoveryAvatarGender;
  equipped: DiscoveryEquippedCosmetics;
}

/** [camera height, distance, look height, sideways angle] for each kind of picture. */
const FRAMING: Record<PortraitOrder['subject'], readonly [number, number, number, number]> = {
  all: [1.25, 4.0, 0.92, 0.12],
  head: [1.55, 2.35, 1.38, 0.36],
  outfit: [0.9, 2.5, 0.6, 0.3],
  buddy: [0.2, 1.75, 0.06, 0.3],
  vehiclePaint: [1.15, 3.1, 0.42, 0.5],
};

const keyOf = ({ subject, gender, equipped: q }: PortraitOrder): string => {
  if (subject === 'buddy') return `buddy|${q.buddy}`;
  if (subject === 'vehiclePaint') return `paint|${q.vehiclePaint}`;
  return `${subject}|${gender}|${q.head}|${q.outfit}|${subject === 'all' ? q.buddy : ''}`;
};

/**
 * Wardrobe pictures of the very models that walk through the worlds. They are taken with the
 * game's own renderer, because a second WebGL context is not safe on older iPads, one per frame
 * so that opening the wardrobe never stalls, and kept so each is taken once.
 */
export class PortraitStudio {
  private readonly scene = new THREE.Scene();
  private readonly lamps = new DisposalRegistry();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  private readonly prints = new Map<string, HTMLCanvasElement>();
  private readonly wanted = new Map<HTMLCanvasElement, PortraitOrder>();
  private readonly size = new THREE.Vector2();
  private framesToWait = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    createStandardStudioLights(this.scene, this.lamps, 'portrait');
  }

  request(target: HTMLCanvasElement, order: PortraitOrder): void {
    const print = this.prints.get(this.printKey(target, order));
    if (print) {
      this.wanted.delete(target);
      this.hang(target, print);
    } else {
      if (this.wanted.size === 0) this.framesToWait = 2;
      this.wanted.set(target, order);
    }
  }

  cancel(): void {
    this.wanted.clear();
  }

  /** Call right before the game draws its own frame, which then paints over the picture area. */
  develop(gameScene: THREE.Scene): void {
    const next = this.wanted.entries().next();
    if (next.done) return;
    // The wardrobe itself appears first; its pictures follow.
    if (this.framesToWait-- > 0) return;
    const [target, order] = next.value;
    this.wanted.delete(target);
    if (!target.isConnected) return;
    const key = this.printKey(target, order);
    let print = this.prints.get(key);
    if (!print) {
      print = this.shoot(target, order, gameScene);
      this.prints.set(key, print);
    }
    this.hang(target, print);
  }

  dispose(): void {
    this.wanted.clear();
    for (const print of this.prints.values()) print.width = print.height = 0;
    this.prints.clear();
    this.lamps.disposeAll(this.scene);
  }

  private printKey(target: HTMLCanvasElement, order: PortraitOrder): string {
    return `${getTheme()}|${target.clientWidth}x${target.clientHeight}|${keyOf(order)}`;
  }

  private hang(target: HTMLCanvasElement, print: HTMLCanvasElement): void {
    target.width = print.width;
    target.height = print.height;
    target.getContext('2d')?.drawImage(print, 0, 0);
  }

  private shoot(target: HTMLCanvasElement, order: PortraitOrder, gameScene: THREE.Scene): HTMLCanvasElement {
    const { renderer, scene, camera } = this;
    const canvas = renderer.domElement;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(target.clientWidth * sharp));
    const height = Math.max(1, Math.round(target.clientHeight * sharp));
    const fit = Math.min(1, canvas.width / width, canvas.height / height);
    const w = Math.floor(width * fit);
    const h = Math.floor(height * fit);

    const props = new DisposalRegistry();
    const model = this.pose(props, order);
    scene.add(model);
    // The same kind of fog as the game scene lets both share their compiled shaders.
    scene.fog = gameScene.fog instanceof THREE.FogExp2 ? new THREE.FogExp2(0xffffff, 0) : null;
    scene.background = new THREE.Color(getTheme() === 'dark' ? 0x2c4249 : 0xdfeae8);

    const [y, distance, lookY, angle] = FRAMING[order.subject];
    camera.aspect = w / h;
    const reach = distance * Math.max(1, 0.86 / camera.aspect);
    camera.position.set(Math.sin(angle) * reach, y, Math.cos(angle) * reach);
    camera.lookAt(0, lookY, 0);
    camera.updateProjectionMatrix();

    const ratio = renderer.getPixelRatio();
    renderer.getSize(this.size);
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.setScissor(0, 0, w / ratio, h / ratio);
    renderer.setScissorTest(true);
    renderer.render(scene, camera);

    const print = document.createElement('canvas');
    print.width = width;
    print.height = height;
    print.getContext('2d')?.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, width, height);

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, this.size.x, this.size.y);
    scene.remove(model);
    scene.fog = null;
    props.disposeAll();
    return print;
  }

  private pose(props: DisposalRegistry, { subject, gender, equipped }: PortraitOrder): THREE.Object3D {
    const group = new THREE.Group();
    if (subject === 'vehiclePaint') {
      const rig = createToyExcavator(props, getVehiclePaintPalette(equipped.vehiclePaint));
      rig.group.scale.setScalar(1.5);
      rig.group.position.x = -0.25;
      group.add(rig.group);
      return group;
    }
    if (subject === 'buddy' || subject === 'all') {
      const bot = createMiniBotHelperMesh(props, equipped.buddy);
      bot.update(0.4);
      if (subject === 'all') bot.group.position.set(0.5, 1.68, -0.15);
      group.add(bot.group);
    }
    if (subject !== 'buddy') {
      const avatar = createChildAvatarMesh(props, { gender, zoneMode: 'casual', equipped });
      avatar.animateIdle(0.4);
      if (subject === 'all') avatar.group.position.x = -0.14;
      group.add(avatar.group);
    }
    return group;
  }
}
