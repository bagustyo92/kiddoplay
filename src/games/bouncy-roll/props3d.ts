import * as THREE from 'three';
import { faceted, grainAlong, place, type Prop, type PropKit, starShape, type Swarm } from './propKit';
import {
  type AssetPool,
  COIN_FACE_V,
  createBonusGateBannerTexture,
  createBoostPadTexture,
  createBowlingPinTexture,
  createCoinTexture,
  createFinishBannerTexture,
  createGemTexture,
  createHammerMalletTexture,
  createHazardStripeTexture,
  createKingPinTexture,
  createPusherPadTexture,
  createQuiltedPillowTexture,
  createRibbonCurtainTexture,
  createSweeperBarTexture,
  createToyBlockTexture,
  createTrampolineDrumTexture,
} from './textures';
import type { CoinRuntime, RollWorldState } from './types';

const MAPLE = '#DDA45E';
const WALNUT = '#8F5B32';
const IRON = 0x4c5a70;
const CREAM = 0xfff4d6;
const RED = 0xe0483e;

/** Everything a builder needs: where to register assets, the shared materials, and the level. */
export interface Workshop {
  pool: AssetPool;
  kit: PropKit;
  scene: THREE.Scene;
  state: RollWorldState;
}

export function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Turned wooden post with the grain running along it. */
const post = (top: number, bottom: number, height: number, sides = 10) =>
  grainAlong(new THREE.CylinderGeometry(top, bottom, height, sides));

// ---------------------------------------------------------------------------
// Guardrails
// ---------------------------------------------------------------------------

export const RAIL_RADIUS = 0.24;
export const RAIL_SIDES = 8;

/** Turned post, base plate and outer dowel. The rail sits at the origin. */
export function railPostProp(kit: PropKit): Prop {
  return kit.prop('rail post', () => {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.1, 0.13, 0.5, 6, 1, true), kit.paint(0xe6ba7a), 0, -0.24, 0);
    add(g, new THREE.CylinderGeometry(0.17, 0.21, 0.09, 7), kit.gold, 0, -0.45, 0);
    return g;
  });
}

/** Clamp around the rail, axis along z. The `closed` one also caps the open tube at its ends. */
export function railClampProp(kit: PropKit, closed: boolean): Prop {
  return kit.prop(`rail clamp ${closed}`, () => {
    const r = RAIL_RADIUS;
    const band = [
      [r - 0.03, -0.13],
      [r + 0.045, -0.08],
      [r + 0.045, 0.08],
      [r - 0.03, 0.13],
    ];
    const profile = (closed ? [[0, -0.13], ...band, [0, 0.13]] : band).map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.Group();
    add(g, new THREE.LatheGeometry(profile, RAIL_SIDES), kit.gold).rotation.x = Math.PI / 2;
    return g;
  });
}

// ---------------------------------------------------------------------------
// Coins, jewels and giant stars
// ---------------------------------------------------------------------------

export interface CoinSwarms {
  swarmFor(coin: CoinRuntime): Swarm;
  all: readonly Swarm[];
}

export function buildCoins({ pool, kit, scene, state }: Workshop): CoinSwarms {
  const coinProp = kit.prop('coin', () => {
    const geo = new THREE.CylinderGeometry(0.47, 0.47, 0.15, 18);
    const uv = geo.getAttribute('uv');
    const normal = geo.getAttribute('normal');
    for (let i = 0; i < uv.count; i++) {
      if (normal.getY(i) === 0) uv.setY(i, uv.getY(i) * (1 - COIN_FACE_V));
      // The two caps mirror each other, so one is flipped to keep both stars upright
      else uv.setY(i, 1 - COIN_FACE_V + (normal.getY(i) > 0 ? 1 - uv.getY(i) : uv.getY(i)) * COIN_FACE_V);
    }
    geo.rotateX(Math.PI / 2);
    const g = new THREE.Group();
    add(g, geo, kit.goldSkin(createCoinTexture(pool))).castShadow = true;
    return g;
  });

  const gemProp = kit.prop('gem', () => {
    const cut = [
      [0, -0.66],
      [0.32, -0.22],
      [0.5, 0.06],
      [0.46, 0.2],
      [0.28, 0.46],
      [0, 0.46],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const mat = kit.skin(createGemTexture(pool), 0.14);
    mat.emissive.set(0xc2186b);
    mat.emissiveIntensity = 0.45;
    const g = new THREE.Group();
    add(g, faceted(new THREE.LatheGeometry(cut, 8)), mat).castShadow = true;
    const ring = add(g, new THREE.TorusGeometry(0.62, 0.022, 3, 20), kit.glow(0xffe4f5));
    ring.rotation.set(Math.PI * 0.42, 0.3, 0);
    return g;
  });

  const starProp = kit.prop('giant star', () => {
    const extrude = (outer: number, inner: number, depth: number, bevel: number) => {
      const geo = new THREE.ExtrudeGeometry(starShape(outer, inner), {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel * 0.85,
        bevelSegments: 2,
      });
      geo.translate(0, 0, -depth / 2);
      return geo;
    };
    const g = new THREE.Group();
    add(g, extrude(0.92, 0.46, 0.2, 0.13), kit.gold).castShadow = true;
    add(g, extrude(0.44, 0.22, 0.47, 0.03), kit.glow(0xfff3b8));
    add(g, new THREE.TorusGeometry(1.18, 0.05, 4, 28), kit.glow(0xfff8d8));
    return g;
  });

  const count = (test: (c: CoinRuntime) => boolean) => Math.max(1, state.coins.filter(test).length);
  const stars = kit.swarm(scene, starProp, count((c) => c.isGiantStar));
  const gems = kit.swarm(scene, gemProp, count((c) => c.kind === 'gem' && !c.isGiantStar));
  const coins = kit.swarm(scene, coinProp, count((c) => c.kind !== 'gem' && !c.isGiantStar));
  return {
    swarmFor: (c) => (c.isGiantStar ? stars : c.kind === 'gem' ? gems : coins),
    all: [stars, gems, coins],
  };
}

// ---------------------------------------------------------------------------
// Tumbling bodies: toy blocks and bowling pins
// ---------------------------------------------------------------------------

interface Body {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface BodySwarm {
  swarm: Swarm;
  bodies: readonly Body[];
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return groups;
}

export function buildToyBlocks({ pool, kit, scene, state }: Workshop): BodySwarm[] {
  let motif = 0;
  return Array.from(groupBy(state.foamBlocks, (b) => `${b.color} ${b.size}`).values(), (blocks) => {
    const { color, size } = blocks[0];
    const prop = kit.prop(`block ${color} ${size}`, () => {
      const g = new THREE.Group();
      const mat = kit.skin(createToyBlockTexture(pool, color, motif++));
      add(g, new THREE.BoxGeometry(size, size, size), mat).castShadow = true;
      return g;
    });
    return { swarm: kit.swarm(scene, prop, blocks.length), bodies: blocks };
  });
}

/** Evenly spaced in v so the painted neck stripes land on the neck. Widest radius 0.42. */
const PIN_PROFILE = [
  [0.0, -0.85],
  [0.29, -0.85],
  [0.34, -0.75],
  [0.39, -0.6],
  [0.42, -0.42],
  [0.42, -0.24],
  [0.39, -0.06],
  [0.33, 0.1],
  [0.25, 0.23],
  [0.19, 0.33],
  [0.17, 0.42],
  [0.18, 0.5],
  [0.22, 0.58],
  [0.25, 0.67],
  [0.24, 0.76],
  [0.19, 0.83],
  [0.11, 0.88],
  [0.0, 0.9],
].map(([r, y]) => new THREE.Vector2(r, y));

function modelCrown(kit: PropKit): THREE.Group {
  const crown = new THREE.Group();
  add(crown, new THREE.CylinderGeometry(0.29, 0.22, 0.17, 20, 1, true), kit.gold, 0, 0.09, 0);
  add(crown, new THREE.TorusGeometry(0.225, 0.035, 8, 20), kit.gold, 0, 0.01, 0).rotation.x = Math.PI / 2;
  add(crown, new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), kit.paint(0xc92a38), 0, 0.12, 0);

  const jewels = [0xe03131, 0x2f9fd0, 0x3fb868];
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const [cx, cz] = [Math.cos(a), Math.sin(a)];
    add(crown, new THREE.ConeGeometry(0.1, 0.27, 6), kit.gold, cx * 0.25, 0.29, cz * 0.25);
    add(crown, new THREE.SphereGeometry(0.052, 8, 6), kit.gold, cx * 0.25, 0.43, cz * 0.25);
    const stud = add(crown, new THREE.OctahedronGeometry(0.06), kit.paint(jewels[i % 3]), cx * 0.265, 0.1, cz * 0.265);
    stud.rotation.y = -a;
  }
  return crown;
}

export function buildPins({ pool, kit, scene, state }: Workshop): BodySwarm[] {
  const groups = groupBy(state.bowlingPins, (p) => (p.isKingPin ? 'king' : p.stripeColor));
  return Array.from(groups, ([key, pins]) => {
    const prop = kit.prop(`pin ${key}`, () => {
      const g = new THREE.Group();
      const isKing = key === 'king';
      const mat = isKing
        ? kit.goldSkin(createKingPinTexture(pool))
        : kit.skin(createBowlingPinTexture(pool, key), 0.18);
      add(g, new THREE.LatheGeometry(PIN_PROFILE, 20), mat).castShadow = true;
      if (isKing) {
        const crown = modelCrown(kit);
        crown.position.y = 0.85;
        g.add(crown);
        g.scale.setScalar(1.36);
      }
      return g;
    });
    return { swarm: kit.swarm(scene, prop, pins.length), bodies: pins };
  });
}

// ---------------------------------------------------------------------------
// Finish gate
// ---------------------------------------------------------------------------

export function buildFinishGate({ pool, kit, state }: Workshop): void {
  const finish = state.level.segments.find((s) => s.kind === 'finish');
  const gate = kit.prop('finish gate', () => {
    const g = new THREE.Group();
    const wood = kit.wood(MAPLE);
    const span = 5.75;
    const springY = 2;

    const column = [
      [0, 0],
      [0.6, 0],
      [0.6, 0.45],
      [0.46, 0.65],
      [0.38, 1.0],
      [0.34, 4.6],
      [0.46, 4.9],
      [0.38, 5.25],
      [0, 5.25],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    for (const s of [-1, 1]) {
      add(g, grainAlong(new THREE.LatheGeometry(column, 16)), wood, s * span).castShadow = true;
      add(g, new THREE.SphereGeometry(0.44, 16, 12), kit.gold, s * span, 5.6);
      for (const y of [0.98, 4.85]) {
        add(g, new THREE.TorusGeometry(0.41, 0.075, 8, 18), kit.gold, s * span, y).rotation.x = Math.PI / 2;
      }
    }
    add(g, new THREE.TorusGeometry(span, 0.34, 10, 36, Math.PI), wood, 0, springY).castShadow = true;

    // Painted rainbow lining that runs down to the deck
    [RED, 0xffc928, 0x52c472, 0x3ba7c9].forEach((color, i) => {
      const r = span - 0.42 - i * 0.23;
      add(g, new THREE.TorusGeometry(r, 0.12, 8, 36, Math.PI), kit.paint(color), 0, springY);
      for (const s of [-1, 1]) {
        add(g, new THREE.CylinderGeometry(0.12, 0.12, springY, 8, 1, true), kit.paint(color), s * r, springY / 2);
      }
    });

    const dark = kit.paint(0x7b471e);
    const board = kit.skin(createFinishBannerTexture(pool));
    add(g, new THREE.BoxGeometry(6.8, 1.75, 0.32), [dark, dark, dark, dark, board, dark], 0, 7.65, 0.3).castShadow = true;

    // Bunting hangs high enough to frame the pins
    const flag = new THREE.Shape([new THREE.Vector2(-0.34, 0), new THREE.Vector2(0.34, 0), new THREE.Vector2(0, -0.78)]);
    const flagGeo = new THREE.ExtrudeGeometry(flag, { depth: 0.06, bevelEnabled: false });
    const colors = [0xff5d5d, 0xffc928, 0x52c472, 0x3ba7c9, 0xff86b8];
    const rope: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = -4.4 + u * 8.8;
      const y = 5.5 - Math.sin(u * Math.PI) * 1.05;
      rope.push(new THREE.Vector3(x, y, 0.14));
      if (i > 0 && i < 10) add(g, flagGeo, kit.paint(colors[i % 5]), x, y - 0.02, 0.11).rotation.z = (u - 0.5) * 0.3;
    }
    add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rope), 20, 0.04, 5), dark);
    return g;
  });
  kit.stamp(gate, place(finish?.xStart ?? 0, finish?.yStart ?? 0, -state.level.finishZ));
}

// ---------------------------------------------------------------------------
// Boost and bounce pads
// ---------------------------------------------------------------------------

/** Returns the light strip texture so the renderer can scroll it. */
export function buildBoostPads({ pool, kit, state }: Workshop): THREE.CanvasTexture {
  const lights = createBoostPadTexture(pool);
  // Pads are wider than long: two chevrons at a time stay pointed, all four look flat.
  lights.repeat.y = 0.5;
  const strip = kit.flat(lights);

  for (const pad of state.boostPads) {
    const { width: w, length: l } = pad;
    const prop = kit.prop(`boost ${w} ${l}`, () => {
      const g = new THREE.Group();
      const wood = kit.wood(MAPLE);
      add(g, new THREE.PlaneGeometry(w - 0.26, l - 0.24), strip, 0, 0.025).rotation.x = -Math.PI / 2;
      for (const s of [-1, 1]) {
        add(g, new THREE.BoxGeometry(0.2, 0.14, l), wood, s * (w / 2 - 0.1), 0.04);
        add(g, new THREE.BoxGeometry(w - 0.4, 0.1, 0.18), wood, 0, 0.03, s * (l / 2 - 0.09));
        for (const sz of [-1, 1]) {
          add(g, new THREE.CylinderGeometry(0.09, 0.11, 0.07, 10), kit.gold, s * (w / 2 - 0.1), 0.13, sz * (l / 2 - 0.16));
        }
      }
      return g;
    });
    kit.stamp(prop, place(pad.x, pad.y + 0.06, -pad.z, [Math.atan(pad.slopeY), 0, 0]));
  }
  return lights;
}

/** Three turns of spring between the base plate and the drum. */
const springCurve = () =>
  new THREE.CatmullRomCurve3(
    Array.from({ length: 37 }, (_, i) => {
      const u = i / 36;
      const a = u * Math.PI * 6;
      return new THREE.Vector3(Math.cos(a) * 0.74, 0.16 + u * 0.44, Math.sin(a) * 0.74);
    })
  );

export function buildBouncePads({ pool, kit, scene, state }: Workshop): Map<string, THREE.Group> {
  const groups = new Map<string, THREE.Group>();
  if (state.bouncePads.length === 0) return groups;
  const drum = kit.skin(createTrampolineDrumTexture(pool), 0.42);

  for (const pad of state.bouncePads) {
    const prop = kit.prop(`bounce ${pad.radius}`, () => {
      const g = new THREE.Group();
      const wood = kit.wood(MAPLE);
      const rim = kit.paint(0xe04868);
      add(g, new THREE.CylinderGeometry(0.82, 0.88, 0.14, 20), wood, 0, 0.07);
      add(g, new THREE.TubeGeometry(springCurve(), 60, 0.055, 6), kit.gold);
      add(g, new THREE.CylinderGeometry(0.93, 0.88, 0.26, 28), [rim, drum, rim], 0, 0.74).castShadow = true;
      add(g, new THREE.TorusGeometry(0.93, 0.07, 8, 28), wood, 0, 0.8).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        add(g, new THREE.SphereGeometry(0.05, 8, 6), kit.gold, Math.cos(a) * 0.93, 0.87, Math.sin(a) * 0.93);
      }
      g.scale.set(pad.radius, 1, pad.radius);
      return g;
    });
    const group = new THREE.Group();
    group.position.set(pad.x, pad.y, -pad.z);
    kit.mount(group, prop);
    scene.add(group);
    groups.set(pad.id, group);
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Swinging pillows, hammers, spikes, sweepers, pushers
// ---------------------------------------------------------------------------

export function buildSwingPillows({ pool, kit, scene, state }: Workshop): Map<string, THREE.Group> {
  const pivots = new Map<string, THREE.Group>();
  if (state.swingPillows.length === 0) return pivots;
  const wood = kit.wood(MAPLE);
  const rope = kit.skin(createSweeperBarTexture(pool, '#D8A86C'), 0.75);
  const cream = kit.paint(CREAM);

  for (const p of state.swingPillows) {
    const colH = p.armLength + 2.4;
    const frame = kit.prop(`pillow frame ${colH}`, () => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        add(g, post(0.22, 0.28, colH), wood, s * 4.4, -colH / 2);
        add(g, new THREE.CylinderGeometry(0.34, 0.4, 0.26, 12), kit.gold, s * 4.4, 0.13 - colH);
        add(g, new THREE.SphereGeometry(0.33, 14, 10), kit.gold, s * 4.7);
      }
      add(g, post(0.24, 0.24, 9.2), wood).rotation.z = Math.PI / 2;
      add(g, new THREE.CylinderGeometry(0.36, 0.36, 0.5, 14), kit.gold).rotation.z = Math.PI / 2;
      return g;
    });
    kit.stamp(frame, place(p.pivotX, p.pivotY, -p.z));

    const cushion = kit.prop(`pillow ${p.color} ${p.pillowRadius} ${p.armLength}`, () => {
      const r = p.pillowRadius;
      const g = new THREE.Group();
      const ropeH = p.armLength - r * 0.9;
      add(g, new THREE.CylinderGeometry(0.1, 0.1, ropeH, 8, 1, true), rope, 0, -ropeH / 2);
      add(g, new THREE.CylinderGeometry(0.16, 0.26, 0.26, 12), kit.gold, 0, -p.armLength + r * 0.98);
      const quilt = kit.skin(createQuiltedPillowTexture(pool, p.color), 0.62);
      const pillow = add(g, new THREE.SphereGeometry(r, 24, 16), quilt, 0, -p.armLength);
      pillow.scale.set(1.1, 0.96, 0.78);
      pillow.castShadow = true;
      const piping = add(g, new THREE.TorusGeometry(r, 0.055, 6, 32), cream, 0, -p.armLength);
      piping.scale.set(1.1, 0.96, 1);
      for (const s of [-1, 1]) {
        const button = add(g, new THREE.SphereGeometry(0.24, 12, 8), cream, 0, -p.armLength, s * r * 0.77);
        button.scale.z = 0.4;
      }
      return g;
    });
    const pivot = new THREE.Group();
    pivot.position.set(p.pivotX, p.pivotY, -p.z);
    kit.mount(pivot, cushion);
    scene.add(pivot);
    pivots.set(p.id, pivot);
  }
  return pivots;
}

export interface HammerVisual {
  headGroup: THREE.Group;
  warningMat: THREE.MeshBasicMaterial;
}

export function buildHammers({ pool, kit, scene, state }: Workshop): Map<string, HammerVisual> {
  const visuals = new Map<string, HammerVisual>();
  if (state.hammers.length === 0) return visuals;
  const hazard = createHazardStripeTexture(pool);
  const iron = kit.paint(IRON);

  for (const h of state.hammers) {
    const w = h.width;
    const gantryH = 7.4;
    const gantry = kit.prop(`gantry ${w}`, () => {
      const g = new THREE.Group();
      const timber = kit.wood(WALNUT);
      for (const s of [-1, 1]) {
        const x = s * (w / 2 + 1.1);
        add(g, post(0.25, 0.28, gantryH), timber, x, gantryH / 2);
        add(g, new THREE.CylinderGeometry(0.31, 0.33, 0.22, 12), kit.gold, x, gantryH - 0.45);
        add(g, new THREE.CylinderGeometry(0.34, 0.38, 0.3, 12), kit.gold, x, 0.15);
        for (const bx of [0.3, 0.7]) {
          add(g, new THREE.SphereGeometry(0.09, 8, 6), kit.gold, s * (w / 2 + 1.1 - bx), gantryH, 0.33);
        }
      }
      add(g, new THREE.BoxGeometry(w + 2.8, 0.5, 0.65), iron, 0, gantryH);
      add(g, new THREE.CylinderGeometry(0.55, 0.55, 0.85, 18), kit.gold, 0, gantryH).rotation.x = Math.PI / 2;
      add(g, new THREE.CylinderGeometry(0.34, 0.34, 0.9, 18), iron, 0, gantryH).rotation.x = Math.PI / 2;
      return g;
    });
    kit.stamp(gantry, place(h.x, h.groundY, -h.z));

    const warningMat = kit.film(0.22, hazard, 0xff6b5b);
    const warning = kit.solo(new THREE.PlaneGeometry(w + 0.4, h.length + 0.4), warningMat);
    warning.position.set(h.x, h.groundY + 0.06, -h.z);
    warning.rotation.x = -Math.PI / 2;
    scene.add(warning);

    // The barrel and its domed ends together span exactly h.width, the crushing width
    const head = kit.prop(`mallet ${h.color} ${w}`, () => {
      const g = new THREE.Group();
      const dome = 0.3;
      const barrel = add(
        g,
        new THREE.CylinderGeometry(0.95, 0.95, w - dome * 2, 24, 1, true),
        kit.skin(createHammerMalletTexture(pool, h.color), 0.34)
      );
      barrel.rotation.z = Math.PI / 2;
      barrel.castShadow = true;
      for (const s of [-1, 1]) {
        const ring = add(g, new THREE.CylinderGeometry(1.02, 1.02, 0.24, 24), kit.gold, s * (w / 2 - dome - 0.1));
        ring.rotation.z = Math.PI / 2;
        const cap = add(
          g,
          new THREE.SphereGeometry(0.95, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          iron,
          s * (w / 2 - dome)
        );
        cap.rotation.z = (-s * Math.PI) / 2;
        cap.scale.y = dome / 0.95;
      }
      add(g, new THREE.CylinderGeometry(0.42, 0.5, 0.4, 16), kit.gold, 0, 1.05);
      add(g, post(0.28, 0.28, 5.0), kit.wood(MAPLE), 0, 3.5);
      return g;
    });
    const headGroup = new THREE.Group();
    headGroup.position.set(h.x, h.groundY + h.headHeight + 0.95, -h.z);
    kit.mount(headGroup, head);
    scene.add(headGroup);
    visuals.set(h.id, { headGroup, warningMat });
  }
  return visuals;
}

export interface SpikeVisual {
  conesGroup: THREE.Group;
  warnMat: THREE.MeshBasicMaterial;
}

export function buildSpikes({ pool, kit, scene, state }: Workshop): Map<string, SpikeVisual> {
  const visuals = new Map<string, SpikeVisual>();
  if (state.spikes.length === 0) return visuals;
  const hazard = kit.skin(createHazardStripeTexture(pool), 0.42);
  const iron = kit.paint(IRON);

  for (const sp of state.spikes) {
    const { width: w, length: l } = sp;
    const plate = kit.prop(`spike plate ${w} ${l}`, () => {
      const g = new THREE.Group();
      add(g, new THREE.BoxGeometry(w, 0.16, l), [iron, iron, hazard, iron, iron, iron], 0, 0.04);
      return g;
    });
    kit.stamp(plate, place(sp.x, sp.groundY, -sp.z));

    const warnMat = kit.film(0, undefined, 0xffd93d);
    const warn = kit.solo(new THREE.PlaneGeometry(w + 0.35, l + 0.35), warnMat);
    warn.position.set(sp.x, sp.groundY + 0.13, -sp.z);
    warn.rotation.x = -Math.PI / 2;
    scene.add(warn);

    const studs = kit.prop(`spikes ${w} ${l}`, () => {
      const g = new THREE.Group();
      const cols = Math.max(2, Math.round(w / 0.95));
      const rows = Math.max(1, Math.round(l / 0.95));
      const body = faceted(new THREE.ConeGeometry(0.34, 0.98, 6));
      const tip = faceted(new THREE.ConeGeometry(0.15, 0.4, 6));
      const offset = (i: number, n: number, size: number) => (n === 1 ? 0 : (i / (n - 1) - 0.5) * (size - 0.7));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const [x, z] = [offset(c, cols, w), offset(r, rows, l)];
          add(g, body, kit.paint(0xf0383f), x, 0.52, z).castShadow = true;
          add(g, tip, kit.steel, x, 0.83, z);
          add(g, new THREE.TorusGeometry(0.31, 0.05, 5, 12), kit.gold, x, 0.14, z).rotation.x = Math.PI / 2;
        }
      }
      return g;
    });
    const conesGroup = new THREE.Group();
    conesGroup.position.set(sp.x, sp.groundY, -sp.z);
    kit.mount(conesGroup, studs);
    scene.add(conesGroup);
    visuals.set(sp.id, { conesGroup, warnMat });
  }
  return visuals;
}

export function buildSweepers({ pool, kit, scene, state }: Workshop): Map<string, THREE.Group> {
  const groups = new Map<string, THREE.Group>();
  for (const sw of state.sweepers) {
    const prop = kit.prop(`sweeper ${sw.color} ${sw.radius}`, () => {
      const g = new THREE.Group();
      const red = kit.paint(RED);
      const cream = kit.paint(CREAM);
      add(g, new THREE.CylinderGeometry(0.66, 0.7, 0.24, 18), kit.gold, 0, -0.56);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        add(g, new THREE.BoxGeometry(0.14, 0.2, 0.2), kit.gold, Math.cos(a) * 0.71, -0.56, Math.sin(a) * 0.71).rotation.y = -a;
      }
      add(g, new THREE.CylinderGeometry(0.58, 0.66, 0.96, 18), red, 0, 0.02).castShadow = true;
      add(g, new THREE.CylinderGeometry(0.61, 0.62, 0.12, 18), cream, 0, 0.36);
      add(g, new THREE.SphereGeometry(0.57, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 0.48).scale.y = 0.55;
      add(g, new THREE.SphereGeometry(0.16, 12, 8), kit.gold, 0, 0.82);

      const stripes = createSweeperBarTexture(pool, sw.color);
      const barGeo = grainAlong(new THREE.CylinderGeometry(0.28, 0.28, sw.radius * 2, 14, 1, true));
      const uv = barGeo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
      const bar = add(g, barGeo, kit.skin(stripes, 0.34));
      bar.rotation.z = Math.PI / 2;
      bar.castShadow = true;
      for (const s of [-1, 1]) {
        add(g, new THREE.SphereGeometry(0.42, 16, 12), cream, s * sw.radius);
        const collar = add(g, new THREE.CylinderGeometry(0.33, 0.33, 0.16, 16), kit.gold, s * (sw.radius - 0.38));
        collar.rotation.z = Math.PI / 2;
      }
      return g;
    });
    const group = new THREE.Group();
    group.position.set(sw.x, sw.groundY + 0.72, -sw.z);
    kit.mount(group, prop);
    scene.add(group);
    groups.set(sw.id, group);
  }
  return groups;
}

export interface PusherVisual {
  blockGroup: THREE.Group;
  rod: THREE.Group;
}

export function buildPushers({ pool, kit, scene, state }: Workshop): Map<string, PusherVisual> {
  const visuals = new Map<string, PusherVisual>();
  if (state.pushers.length === 0) return visuals;
  const cushion = kit.skin(createQuiltedPillowTexture(pool, '#FFF1CF'), 0.55);
  const rodProp = kit.prop('pusher rod', () => {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.2, 0.2, 1, 12, 1, true), kit.steel).rotation.z = Math.PI / 2;
    return g;
  });
  const housing = kit.prop('pusher housing', () => {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(0.9, 1.35, 1.15), kit.paint(IRON), 0, -0.1);
    add(g, new THREE.BoxGeometry(1.0, 0.16, 1.25), kit.wood(WALNUT), 0, 0.6);
    for (const s of [-1, 1]) {
      const ring = add(g, new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14), kit.gold, s * 0.46);
      ring.rotation.z = Math.PI / 2;
    }
    return g;
  });

  for (const ps of state.pushers) {
    kit.stamp(housing, place(ps.anchorX, ps.groundY + 0.75, -ps.z));

    const rod = new THREE.Group();
    rod.position.set(ps.anchorX, ps.groundY + 0.75, -ps.z);
    kit.mount(rod, rodProp);

    const toTrack = ps.side === 'left' ? 1 : -1;
    const block = kit.prop(`pusher ${ps.color} ${ps.side} ${ps.width} ${ps.depth}`, () => {
      const g = new THREE.Group();
      const box = new THREE.BoxGeometry(ps.width, 1.5, ps.depth);
      // The chevrons point right; mirror them on blocks that push left
      if (toTrack < 0) {
        const uv = box.getAttribute('uv');
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      }
      add(g, box, kit.skin(createPusherPadTexture(pool, ps.color), 0.38)).castShadow = true;
      const faceX = toTrack * (ps.width / 2 + 0.08);
      add(g, new THREE.BoxGeometry(0.22, 1.15, ps.depth * 0.82), cushion, faceX);
      for (const sy of [-0.66, 0.66]) {
        for (const sz of [-0.46, 0.46]) {
          add(g, new THREE.SphereGeometry(0.09, 8, 6), kit.gold, toTrack * (ps.width / 2), sy, sz * ps.depth);
        }
      }
      return g;
    });
    const blockGroup = new THREE.Group();
    blockGroup.position.set(ps.anchorX, ps.groundY + 0.85, -ps.z);
    kit.mount(blockGroup, block);

    scene.add(rod, blockGroup);
    visuals.set(ps.id, { blockGroup, rod });
  }
  return visuals;
}

// ---------------------------------------------------------------------------
// Bonus gates
// ---------------------------------------------------------------------------

export interface BonusGateVisual {
  flagPivot: THREE.Group;
  curtain: THREE.Mesh;
  curtainMat: THREE.MeshBasicMaterial;
}

export function buildBonusGates({ pool, kit, scene, state }: Workshop): Map<string, BonusGateVisual> {
  const gates = new Map<string, BonusGateVisual>();
  if (state.bonusGates.length === 0) return gates;

  const arch = kit.prop('bonus gate', () => {
    const g = new THREE.Group();
    const wood = kit.wood(MAPLE);
    for (const x of [-4.1, 4.1]) {
      add(g, post(0.18, 0.22, 4.2, 12), wood, x, 2.1).castShadow = true;
      add(g, new THREE.SphereGeometry(0.3, 14, 10), kit.gold, x, 4.4);
      add(g, new THREE.CylinderGeometry(0.28, 0.32, 0.24, 14), kit.gold, x, 0.12);
    }
    add(g, new THREE.TorusGeometry(4.1, 0.2, 8, 32, Math.PI), wood, 0, 2.6);
    const crest = new THREE.ExtrudeGeometry(starShape(0.66, 0.32), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    add(g, crest, kit.gold, 0, 6.95, -0.07);
    return g;
  });
  const flag = kit.prop('bonus flag', () => {
    const g = new THREE.Group();
    add(g, new THREE.BoxGeometry(2.6, 0.85, 0.14), kit.skin(createBonusGateBannerTexture(pool), 0.34), 1.3);
    return g;
  });
  const curtainTex = createRibbonCurtainTexture(pool);

  for (const gate of state.bonusGates) {
    kit.stamp(arch, place(gate.x, gate.y, -gate.z));

    const flagPivot = new THREE.Group();
    flagPivot.position.set(gate.x - 4.0, gate.y + 3.7, -gate.z + 0.14);
    flagPivot.rotation.z = -0.75;
    kit.mount(flagPivot, flag);
    scene.add(flagPivot);

    const curtainMat = kit.film(0.32, curtainTex);
    const curtain = kit.solo(new THREE.PlaneGeometry(8, 4), curtainMat);
    curtain.position.set(gate.x, gate.y + 4.6, -gate.z - 0.1);
    scene.add(curtain);
    gates.set(gate.id, { flagPivot, curtain, curtainMat });
  }
  return gates;
}

