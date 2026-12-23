import * as THREE from 'three';
import { faceted, place, type Prop, type PropKit, type Swarm, twoSided } from './propKit';
import { add, type Workshop } from './props3d';
import {
  createBalloonEnvelopeTexture,
  createDonutFrostingTexture,
  createFrostPeakTexture,
  createLollipopSwirlTexture,
  createPlanetRingTexture,
  createPlanetTexture,
  createSailTexture,
  createSpeckTexture,
  createVolcanoTexture,
  createWickerTexture,
} from './textures';
import type { RollWorldTheme } from './types';

/** One spot beside the track where a world puts something. `rand` is stable per level. */
interface Site {
  x: number;
  y: number;
  z: number;
  side: -1 | 1;
  rand: number;
  seq: number;
}

type Motion = 'float' | 'bob' | 'turn' | 'whirl';

interface Drifter {
  swarms: readonly Swarm[];
  motion: Motion;
  x: number;
  y: number;
  z: number;
  scale: number;
  tilt: readonly [number, number, number];
  phase: number;
}

/** Track distance kept in the animated swarms: just behind the camera to its far plane. */
const VIEW_BEHIND = 20;
const VIEW_AHEAD = 225;

export class Scenery {
  private readonly swarms: Swarm[] = [];
  private readonly drifters: Drifter[] = [];
  private readonly scratch = new THREE.Object3D();
  cloudMat: THREE.MeshLambertMaterial | null = null;

  constructor(
    readonly shop: Workshop,
    private readonly capacity: number
  ) {}

  stamp(
    prop: Prop,
    x: number,
    y: number,
    z: number,
    tilt: readonly [number, number, number] = [0, 0, 0],
    scale: number | readonly [number, number, number] = 1,
  ): void {
    this.shop.kit.stamp(prop, place(x, y, -z, tilt, scale));
  }

  swarm(prop: Prop): Swarm {
    const swarm = this.shop.kit.swarm(this.shop.scene, prop, this.capacity);
    this.swarms.push(swarm);
    return swarm;
  }

  drift(drifter: Omit<Drifter, 'tilt' | 'scale'> & Partial<Pick<Drifter, 'tilt' | 'scale'>>): void {
    this.drifters.push({ tilt: [0, 0, 0], scale: 1, ...drifter });
  }

  /** `t` stays 0 under reduced motion, which leaves every drifter at rest. */
  update(t: number, ballZ: number): void {
    const o = this.scratch;
    for (const s of this.swarms) s.begin();
    for (const d of this.drifters) {
      if (d.z < ballZ - VIEW_BEHIND || d.z > ballZ + VIEW_AHEAD) continue;
      const swing = (rate: number, amount: number) => (t === 0 ? 0 : Math.sin(t * rate + d.phase) * amount);
      o.position.set(d.x, d.y, -d.z);
      o.rotation.set(...d.tilt);
      o.scale.setScalar(d.scale);
      if (d.motion === 'float') {
        o.position.y += swing(1.15, 0.65);
        o.rotation.z += swing(0.75, 0.06);
      } else if (d.motion === 'bob') {
        o.position.y += swing(1.45, 0.35);
        o.rotation.z += swing(1.3, 0.08);
      } else if (d.motion === 'turn') {
        o.rotation.y += t * 0.22 + d.phase;
      } else {
        o.rotation.z -= t * 2.4 + d.phase;
      }
      o.updateMatrix();
      for (const s of d.swarms) s.push(o.matrix);
    }
    for (const s of this.swarms) s.end();
  }
}

/** Writes a vertical colour blend into the geometry, for soft shading without a texture. */
function shadeByHeight(geo: THREE.BufferGeometry, low: number, lowColor: number, high: number, highColor: number): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const [a, b, c] = [new THREE.Color(lowColor), new THREE.Color(highColor), new THREE.Color()];
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    c.lerpColors(a, b, THREE.MathUtils.smoothstep(pos.getY(i), low, high));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

/** Removes the triangles whose corners are all buried inside another shape. */
function dropBuried(geo: THREE.BufferGeometry, buried: ReadonlySet<number>): void {
  const all = Array.from(geo.index!.array);
  const kept: number[] = [];
  for (let i = 0; i < all.length; i += 3) {
    const triangle = all.slice(i, i + 3);
    if (!triangle.every((v) => buried.has(v))) kept.push(...triangle);
  }
  geo.setIndex(kept);
}

// ---------------------------------------------------------------------------
// Clouds, shared by the sky, candy and ocean worlds
// ---------------------------------------------------------------------------

function cloudScatter(s: Scenery): (site: Site) => void {
  const { kit } = s.shop;
  const mat = kit.matte();
  s.cloudMat = mat;
  const cloud = kit.prop('cloud', () => {
    const g = new THREE.Group();
    const puffs = [
      [0, 0.1, 0, 2.1, 1.5, 1.6],
      [-1.9, -0.25, 0.15, 1.45, 1.0, 1.25],
      [1.85, -0.2, -0.1, 1.55, 1.08, 1.3],
      [-0.85, 0.7, 0.1, 1.35, 1.1, 1.2],
      [0.95, 0.6, -0.1, 1.25, 1.0, 1.15],
      [0.1, -0.35, 0.75, 1.5, 0.85, 0.95],
    ];
    const insideAnother = (px: number, py: number, pz: number, self: number) =>
      puffs.some(
        ([x, y, z, sx, sy, sz], i) => i !== self && ((px - x) / sx) ** 2 + ((py - y) / sy) ** 2 + ((pz - z) / sz) ** 2 < 0.8
      );
    puffs.forEach(([x, y, z, sx, sy, sz], self) => {
      const geo = new THREE.SphereGeometry(1, 11, 7);
      geo.scale(sx, sy, sz);
      geo.computeVertexNormals();
      geo.translate(x, y, z);
      // One shared flat base makes the puffs read as a single cloud
      const pos = geo.getAttribute('position');
      const buried = new Set<number>();
      for (let i = 0; i < pos.count; i++) {
        pos.setY(i, Math.max(-0.85, pos.getY(i)));
        if (insideAnother(pos.getX(i), pos.getY(i), pos.getZ(i), self)) buried.add(i);
      }
      dropBuried(geo, buried);
      add(g, shadeByHeight(geo, -0.95, 0xa9cfe8, 0.55, 0xffffff), mat);
    });
    return g;
  });
  return ({ x, y, z, rand }) => s.stamp(cloud, x, y, z, [0, (rand - 0.5) * 0.5, 0]);
}

// ---------------------------------------------------------------------------
// Worlds
// ---------------------------------------------------------------------------

function skyWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const cloud = cloudScatter(s);

  const profile = [
    [0.42, -1.65],
    [0.54, -1.35],
    [0.86, -0.9],
    [1.34, -0.3],
    [1.72, 0.35],
    [1.86, 0.95],
    [1.74, 1.52],
    [1.38, 1.98],
    [0.76, 2.28],
    [0, 2.38],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const envelopes = [0, 1, 2, 3].map((v) =>
    s.swarm(
      kit.prop(`envelope ${v}`, () => {
        const g = new THREE.Group();
        add(g, new THREE.LatheGeometry(profile, 18), kit.skin(createBalloonEnvelopeTexture(pool, v), 0.42));
        return g;
      })
    )
  );
  const rigging = s.swarm(
    kit.prop('balloon rigging', () => {
      const g = new THREE.Group();
      const rope = kit.paint(0xead0a0);
      add(g, new THREE.TorusGeometry(0.46, 0.09, 5, 14), kit.gold, 0, -1.62).rotation.x = Math.PI / 2;
      add(g, new THREE.SphereGeometry(0.24, 8, 5), kit.glow(0xffb347), 0, -1.8);
      add(g, new THREE.CylinderGeometry(0.48, 0.36, 0.64, 12), kit.matte(createWickerTexture(pool)), 0, -2.75);
      add(g, new THREE.TorusGeometry(0.48, 0.06, 4, 12), kit.paint(0x6e4724), 0, -2.44).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        const line = add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.95, 3, 1, true), rope, Math.cos(a) * 0.45, -2.05, Math.sin(a) * 0.45);
        line.rotation.set(-Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05);
      }
      return g;
    })
  );
  const stick = kit.prop('pinwheel stick', () => {
    const g = new THREE.Group();
    add(g, new THREE.CylinderGeometry(0.09, 0.11, 4.2, 8), kit.paint(0xb98046), 0, -2.0);
    return g;
  });
  const wheel = s.swarm(
    kit.prop('pinwheel', () => {
      const g = new THREE.Group();
      // Each sail is a square corner folded to the hub: one lit half, one shaded half
      const colors = [
        [0xff5d6c, 0xc93a4c],
        [0xffd43b, 0xe0a010],
        [0x52c472, 0x2f9350],
        [0x3ba7c9, 0x21789a],
      ];
      colors.forEach(([lit, shade], i) => {
        const half = (pts: Array<[number, number]>) => twoSided(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))));
        const sail = new THREE.Group();
        add(sail, half([[0, 0], [1.25, 0], [1.25, 0.72]]), kit.paint(lit), 0, 0, 0.14);
        add(sail, half([[0, 0], [1.25, 0.72], [0.62, 0.95]]), kit.paint(shade), 0, 0, 0.12);
        sail.rotation.z = (i * Math.PI) / 2;
        g.add(sail);
      });
      add(g, new THREE.SphereGeometry(0.2, 12, 8), kit.gold, 0, 0, 0.18);
      return g;
    })
  );

  return (site) => {
    const { x, y, z, rand, seq } = site;
    cloud(site);
    const phase = rand * Math.PI * 2;
    if (rand > 0.34) {
      s.drift({ swarms: [envelopes[seq % 4], rigging], motion: 'float', x: x * 0.74, y: y + 4.1, z: z + 4, scale: 1 + rand * 0.32, phase });
    } else if (rand < 0.24) {
      s.stamp(stick, x * 0.82, y + 2.5, z + 4);
      s.drift({ swarms: [wheel], motion: 'whirl', x: x * 0.82, y: y + 2.5, z: z + 4, phase });
    }
  };
}

function candyWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const cloud = cloudScatter(s);
  const cream = kit.paint(0xfff6e8);

  const lollies = [0, 1, 2].map((v) =>
    kit.prop(`lolly ${v}`, () => {
      const g = new THREE.Group();
      const swirl = kit.skin(createLollipopSwirlTexture(pool, v), 0.22);
      add(g, new THREE.CylinderGeometry(0.15, 0.17, 5.4, 8), cream);
      add(g, new THREE.CylinderGeometry(1.85, 1.85, 0.5, 28), [cream, swirl, swirl], 0, 3.25).rotation.x = Math.PI / 2;
      add(g, new THREE.TorusGeometry(1.82, 0.2, 6, 28), cream, 0, 3.25);
      const ribbon = kit.paint([0xff6b9d, 0x35b981, 0x3ba7d6][v]);
      for (const side of [-1, 1]) {
        const loop = add(g, new THREE.TorusGeometry(0.26, 0.09, 4, 10), ribbon, side * 0.3, 1.2, 0.14);
        loop.scale.y = 0.72;
        loop.rotation.z = side * 0.35;
        add(g, new THREE.ConeGeometry(0.14, 0.55, 4), ribbon, side * 0.2, 0.82, 0.14).rotation.z = side * 0.35;
      }
      add(g, new THREE.SphereGeometry(0.15, 7, 5), ribbon, 0, 1.2, 0.2);
      return g;
    })
  );
  const donuts = [0, 1, 2].map((v) =>
    s.swarm(
      kit.prop(`donut ${v}`, () => {
        const g = new THREE.Group();
        add(g, new THREE.TorusGeometry(1.65, 0.68, 9, 24), kit.paint(0xe6af67));
        // Glaze sits on the front half and drips over the edge
        const glaze = new THREE.TorusGeometry(1.65, 0.72, 11, 54);
        const tucked = new Set<number>();
        const pos = glaze.getAttribute('position');
        for (let i = 0; i < pos.count; i++) {
          const [x, y] = [pos.getX(i), pos.getY(i)];
          const wave = 0.3 + Math.sin(Math.atan2(y, x) * 9) * 0.16;
          if (pos.getZ(i) >= wave) continue;
          // Tuck everything behind the drip line inside the dough
          tucked.add(i);
          const r = Math.hypot(x, y);
          const k = (1.65 + (r - 1.65) * 0.72) / r;
          pos.setXYZ(i, x * k, y * k, Math.min(wave, 0.2));
        }
        glaze.computeVertexNormals();
        dropBuried(glaze, tucked);
        add(g, glaze, kit.skin(createDonutFrostingTexture(pool, v), 0.26), 0, 0, 0.02);
        return g;
      })
    )
  );

  return (site) => {
    const { x, y, z, side, rand, seq } = site;
    cloud(site);
    if (rand > 0.48) {
      s.stamp(lollies[seq % 3], x * 0.74, y - 1.4, z + 4, [0, 0, side * -0.14]);
    } else if (rand > 0.14) {
      s.drift({ swarms: [donuts[seq % 3]], motion: 'float', x: x * 0.76, y: y + 1.8, z: z + 4, tilt: [0.2, side * -0.4, 0], phase: rand * 6 });
    }
  };
}

/** Arched palm leaf along +x: folded at the rib, notched along both edges, solid from below. */
function palmFrond(length: number): THREE.BufferGeometry {
  const steps = 12;
  const [rib, blade, tip, under] = [0xc9ea86, 0x46bf68, 0x8edb6e, 0x237a45].map((c) => new THREE.Color(c));
  const pos: number[] = [];
  const col: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const x = (u - u * u * 0.12) * length;
    const y = Math.sin(u * Math.PI * 0.8) * length * 0.24 - u * u * length * 0.42;
    const notch = i % 2 === 0 ? 1 : 0.66;
    const half = Math.sin(Math.pow(u, 0.7) * Math.PI * 0.94 + 0.12) * length * 0.25 * notch;
    const edge = blade.clone().lerp(tip, u);
    for (const [z, dy, c] of [
      [-half, -half * 0.55, edge],
      [0, 0, rib],
      [half, -half * 0.55, edge],
      [0, -0.09, under],
    ] as const) {
      pos.push(x, y + dy, z);
      col.push(c.r, c.g, c.b);
    }
    if (i === steps) break;
    const a = i * 4;
    const b = a + 4;
    index.push(a, a + 1, b + 1, a, b + 1, b, a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
    index.push(a + 3, a, b, a + 3, b, b + 3, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  return faceted(geo);
}

function modelPalmIsland(kit: PropKit): THREE.Group {
  const isle = new THREE.Group();
  const paint = kit.paint(0xffffff);
  const dome = (r: number, squash: number, sides: number) => {
    const geo = new THREE.SphereGeometry(r, sides, 6, 0, Math.PI * 2, 0, Math.PI * 0.56);
    geo.scale(1.15, squash, 1.05);
    geo.computeVertexNormals();
    return geo;
  };
  add(isle, shadeByHeight(dome(2.4, 0.6, 20), -0.3, 0xd9a55c, 0.7, 0xffe3a3), paint);
  const grass = dome(1.35, 0.42, 16);
  add(isle, shadeByHeight(grass, 0, 0x3a9d56, 0.5, 0x7fd46c), paint, 0.2, 0.98, 0);

  // Trunk: stacked rings that lean outward as they climb
  const crown = new THREE.Vector3();
  const rings = 7;
  for (let i = 0; i < rings; i++) {
    const u = i / rings;
    const ring = add(isle, new THREE.CylinderGeometry(0.27 - u * 0.1, 0.21 - u * 0.08, 0.5, 7, 1, true), kit.paint(i % 2 ? 0x9c6234 : 0xb97b45));
    ring.position.set(0.25 + u * u * 0.75, 1.65 + u * 3.0, 0);
    ring.rotation.z = -u * 0.32;
    crown.copy(ring.position);
  }
  crown.y += 0.24;

  for (let i = 0; i < 8; i++) {
    const outer = i % 2 === 0;
    const frond = add(isle, palmFrond(outer ? 2.7 : 2.1), paint, crown.x, crown.y + (outer ? 0 : 0.12), crown.z);
    frond.rotation.set(0, (i * Math.PI) / 4 + 0.2, outer ? -0.05 : 0.45, 'YXZ');
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.9;
    add(isle, new THREE.SphereGeometry(0.19, 7, 5), kit.paint(0x7a4a24), crown.x + Math.cos(a) * 0.24, crown.y - 0.12, Math.sin(a) * 0.24);
  }
  return isle;
}

function oceanWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const cloud = cloudScatter(s);
  const isle = kit.prop('palm island', () => modelPalmIsland(kit));

  const sail = (pts: Array<[number, number]>, w: number, h: number) => {
    const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
    const pos = geo.getAttribute('position');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(pos.getX(i)) / w, pos.getY(i) / h);
    return twoSided(geo);
  };
  const boats = [0, 1, 2].map((v) => {
    const cloth = kit.matte(createSailTexture(pool, v));
    return s.swarm(
      kit.prop(`boat ${v}`, () => {
        const g = new THREE.Group();
        // Hull: a half barrel pinched to a point at bow and stern
        const hull = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
        hull.scale(2.3, 1.05, 0.95);
        hull.computeVertexNormals();
        add(g, hull, kit.wood('#C07A3C'), 0, 0.45);
        const deck = new THREE.CircleGeometry(1, 24);
        deck.rotateX(-Math.PI / 2);
        deck.scale(2.2, 1, 0.88);
        add(g, deck, kit.paint(0xe9bd7e), 0, 0.42);
        const gunwale = add(g, new THREE.TorusGeometry(1, 0.075, 6, 28), kit.paint(0xfff4d6), 0, 0.46);
        gunwale.rotation.x = Math.PI / 2;
        gunwale.scale.set(2.3, 0.95, 1);
        add(g, new THREE.CylinderGeometry(0.08, 0.11, 4.6, 8), kit.paint(0x7b4a22), 0, 2.6);
        add(g, new THREE.SphereGeometry(0.16, 10, 8), kit.gold, 0, 4.95);
        add(g, sail([[0, 0], [2.0, 0.1], [0, 3.6]], 2.0, 3.6), cloth, 0.12, 1.0, 0.02);
        add(g, sail([[0, 0], [0, 2.9], [-1.5, 0.05]], 1.5, 2.9), cloth, -0.12, 1.05, 0.02);
        return g;
      })
    );
  });

  return (site) => {
    const { x, y, z, side, rand, seq } = site;
    cloud(site);
    if (rand > 0.48) {
      s.drift({ swarms: [boats[seq % 3]], motion: 'bob', x: x * 0.78, y: y - 1.2, z: z + 4, tilt: [0, side * -0.45, 0], phase: rand * 6 });
    } else {
      s.stamp(isle, x * 0.8, y - 2.4, z + 5, [0, seq * 1.7, 0]);
    }
  };
}

function galaxyWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const planets = [0, 1, 2, 3].map((v) =>
    s.swarm(
      kit.prop(`planet ${v}`, () => {
        const g = new THREE.Group();
        const mat = kit.skin(createPlanetTexture(pool, v), 0.42);
        mat.emissive.set(0x1c123a);
        mat.emissiveIntensity = 0.22;
        add(g, new THREE.SphereGeometry(1, 24, 16), mat);
        return g;
      })
    )
  );
  const ring = kit.prop('planet ring', () => {
    const g = new THREE.Group();
    const mat = kit.film(1, createPlanetRingTexture(pool));
    add(g, twoSided(new THREE.RingGeometry(1.32, 1.92, 32)), mat);
    return g;
  });
  const rocket = s.swarm(
    kit.prop('rocket', () => {
      const g = new THREE.Group();
      const accent = kit.paint(0xff5d6c);
      const body = [
        [0.5, -1.4],
        [0.72, -0.9],
        [0.8, 0],
        [0.7, 0.9],
        [0.46, 1.6],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const nose = [
        [0.47, 1.58],
        [0.3, 2.05],
        [0.08, 2.4],
        [0, 2.44],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      add(g, new THREE.LatheGeometry(body, 18), kit.paint(0xfff8ec));
      add(g, new THREE.LatheGeometry(nose, 18), accent);
      add(g, new THREE.TorusGeometry(0.73, 0.07, 6, 20), accent, 0, -0.75).rotation.x = Math.PI / 2;
      add(g, new THREE.SphereGeometry(0.3, 14, 10), kit.paint(0x5ac8fa), 0, 0.5, 0.7).scale.z = 0.5;
      add(g, new THREE.TorusGeometry(0.31, 0.07, 6, 18), kit.gold, 0, 0.5, 0.76).rotation.x = -0.12;
      add(g, new THREE.CylinderGeometry(0.42, 0.55, 0.3, 14), kit.gold, 0, -1.5);
      add(g, new THREE.ConeGeometry(0.4, 1.0, 12), kit.glow(0xff9a2e), 0, -2.1).rotation.x = Math.PI;
      add(g, new THREE.ConeGeometry(0.22, 0.62, 10), kit.glow(0xffe680), 0, -1.94, 0.2).rotation.x = Math.PI;
      const fin = new THREE.Shape([new THREE.Vector2(0, 0.5), new THREE.Vector2(0.75, -0.35), new THREE.Vector2(0.7, -0.95), new THREE.Vector2(0, -0.45)]);
      const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.1, bevelEnabled: false });
      finGeo.translate(0.66, 0, -0.05);
      for (let i = 0; i < 3; i++) add(g, finGeo, accent, 0, -0.9).rotation.y = (i * Math.PI * 2) / 3 + Math.PI / 6;
      return g;
    })
  );

  return ({ x, y, z, side, rand, seq }) => {
    if (rand < 0.72) {
      const r = 1.7 + rand * 2.1;
      s.drift({ swarms: [planets[seq % 4]], motion: 'turn', x, y, z, scale: r, tilt: [0.18, 0, 0], phase: rand * 6 });
      if (rand > 0.32) s.stamp(ring, x, y, z, [Math.PI * 0.42, (rand - 0.5) * 0.6, 0], r);
    } else {
      s.drift({ swarms: [rocket], motion: 'float', x: x * 0.84, y: y + 2, z: z + 4, tilt: [0, 0, side * -0.28], phase: rand * 6 });
    }
  };
}

function frostWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const peak = kit.prop('peak', () => {
    const g = new THREE.Group();
    const mat = kit.skin(createFrostPeakTexture(pool), 0.38);
    mat.emissive.set(0x183858);
    mat.emissiveIntensity = 0.14;
    add(g, faceted(new THREE.ConeGeometry(3.4, 8.6, 7, 3)), mat);
    // Rock underside, so a floating peak is not cut off flat
    add(g, faceted(new THREE.ConeGeometry(3.4, 2.4, 7)), kit.paint(0x3b7fa8), 0, -5.5).rotation.z = Math.PI;
    return g;
  });
  const pine = kit.prop('pine', () => {
    const g = new THREE.Group();
    const [green, snow] = [kit.paint(0x2f8a5c), kit.paint(0xf4fbff)];
    add(g, new THREE.CylinderGeometry(0.22, 0.3, 1.4, 8), kit.paint(0x7a4a26), 0, 0.7);
    add(g, new THREE.SphereGeometry(0.85, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), snow, 0, 0.05).scale.y = 0.42;
    for (let tier = 0; tier < 3; tier++) {
      const [r, h, y] = [1.35 - tier * 0.32, 1.6 - tier * 0.15, 1.7 + tier * 0.95];
      add(g, faceted(new THREE.ConeGeometry(r, h, 9)), green, 0, y);
      add(g, faceted(new THREE.ConeGeometry(r * 0.62, h * 0.6, 9)), snow, 0, y + h * 0.23);
    }
    add(g, new THREE.SphereGeometry(0.16, 7, 5), kit.gold, 0, 4.3);
    return g;
  });
  const crystals = kit.prop('crystals', () => {
    const g = new THREE.Group();
    const shard = (r: number, h: number, x: number, lean: number, color: number) => {
      const pts = [
        [0, -h / 2],
        [r * 0.8, -h / 2],
        [r, h * 0.2],
        [0, h / 2],
      ].map(([px, py]) => new THREE.Vector2(px, py));
      add(g, faceted(new THREE.LatheGeometry(pts, 6)), kit.paint(color), x).rotation.z = lean;
    };
    shard(0.55, 3.2, 0, 0.1, 0x58d4ff);
    shard(0.4, 2.1, 0.75, -0.35, 0x9beaff);
    shard(0.34, 1.7, -0.7, 0.45, 0x35b5ea);
    return g;
  });

  return ({ x, y, z, side, rand }) => {
    const width = 0.8 + rand * 0.45;
    const base = y - 1.8;
    s.stamp(peak, x, base, z, [0, rand * 3, 0], [width, 0.78 + rand * 0.52, width]);
    if (rand > 0.44) s.stamp(pine, x - side * 1.95 * width, base - 1.7, z - 0.95 * width);
    else s.stamp(crystals, x - side * 2.3, base - 0.9, z - 1.4, [0, rand * 5, 0]);
  };
}

function lavaWorld(s: Scenery): (site: Site) => void {
  const { pool, kit } = s.shop;
  const volcano = kit.prop('volcano', () => {
    const g = new THREE.Group();
    const rock = kit.matte(createVolcanoTexture(pool));
    rock.emissive.set(0x451208);
    rock.emissiveIntensity = 0.22;
    add(g, faceted(new THREE.CylinderGeometry(1.45, 4.4, 8.2, 9, 1, true)), rock);
    add(g, faceted(new THREE.ConeGeometry(4.4, 2.6, 9)), kit.paint(0x3a222c), 0, -5.4).rotation.z = Math.PI;
    add(g, faceted(new THREE.TorusGeometry(1.4, 0.26, 5, 10)), kit.paint(0x6e3b3e), 0, 4.1).rotation.x = Math.PI / 2;
    add(g, new THREE.SphereGeometry(1.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.glow(0xff922b), 0, 3.85).scale.y = 0.6;
    add(g, new THREE.SphereGeometry(0.75, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.glow(0xffe066), 0, 4.3).scale.y = 0.7;
    return g;
  });
  const embers = s.swarm(
    kit.prop('embers', () => {
      const g = new THREE.Group();
      add(g, new THREE.OctahedronGeometry(0.42), kit.glow(0xffe066));
      add(g, new THREE.OctahedronGeometry(0.26), kit.glow(0xff922b), 0.7, 0.8, 0.1);
      add(g, new THREE.OctahedronGeometry(0.2), kit.glow(0xffc24a), -0.6, 1.3, -0.1);
      return g;
    })
  );
  return ({ x, y, z, rand }) => {
    const scale = 0.82 + rand * 0.38;
    s.stamp(volcano, x, y - 2.6, z, [0, rand * 4, 0], scale);
    s.drift({ swarms: [embers], motion: 'float', x, y: y - 2.6 + 5.7 * scale, z, scale, phase: rand * 6 });
  };
}

// ---------------------------------------------------------------------------

const WORLDS: Record<RollWorldTheme['decorKind'], (s: Scenery) => (site: Site) => void> = {
  clouds: skyWorld,
  candy: candyWorld,
  islands: oceanWorld,
  stars: galaxyWorld,
  frost: frostWorld,
  lava: lavaWorld,
};

const SPECKS: Partial<Record<RollWorldTheme['decorKind'], number>> = {
  stars: 0xfff7cc,
  frost: 0xffffff,
  lava: 0xffd166,
};

/** Stars, snowfall or embers hanging in the air along the whole track. */
function addSpecks({ pool, scene }: Workshop, color: number, maxZ: number): void {
  const frac = (n: number) => n - Math.floor(n);
  const pts: number[] = [];
  const count = Math.min(720, Math.max(260, Math.round(maxZ * 1.1)));
  for (let i = 0; i < count; i++) {
    pts.push(
      (frac(Math.sin(i * 19.1) * 43758.5) - 0.5) * 90,
      -10 + frac(Math.sin(i * 37.7) * 28411.3) * 42,
      -frac(Math.sin(i * 71.3) * 19191.7) * (maxZ + 40)
    );
  }
  const geo = pool.trackGeo(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(geo, pool.trackMat(new THREE.PointsMaterial({ color, size: 0.48, map: createSpeckTexture(pool), alphaTest: 0.5 }))));
}

export function buildScenery(shop: Workshop, theme: RollWorldTheme): Scenery {
  const maxZ = shop.state.level.finishZ + 38;
  const spacing = 18;
  const scenery = new Scenery(shop, 2 * Math.ceil(maxZ / spacing));
  const decorate = WORLDS[theme.decorKind](scenery);

  let seq = 0;
  for (let z = 10; z < maxZ; z += spacing) {
    for (const side of [-1, 1] as const) {
      const seed = Math.sin(z * 12.9898 + side * 78.233) * 43758.5453;
      const rand = seed - Math.floor(seed);
      seq += 1;
      decorate({ x: side * (16 + rand * 15), y: -3.5 + (rand - 0.35) * 13, z, side, rand, seq });
    }
  }

  const specks = SPECKS[theme.decorKind];
  if (specks !== undefined) addSpecks(shop, specks, maxZ);
  return scenery;
}
