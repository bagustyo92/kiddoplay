import * as THREE from 'three';
import { paintPlanetMap, PLANET_LOOKS } from '../art/planetArt';
import type { PlanetDef } from '../scenes/solarSystemLogic';
import { painted, Sculpture, skipTaps, tapTarget, whitened, type PartOptions, type Surface, type ToyPaints } from './craft';
import { addSpaceDome, addSun, addSunRays } from './props';
import type { DisposalRegistry } from './shared';

type ClearMesh = THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

const TAU = Math.PI * 2;
const FLAT: PartOptions = { surface: 'lit', turn: [-Math.PI / 2, 0, 0] };

/** See-through surface that needs no light; each owner fades its own. */
function glass(disposal: DisposalRegistry, opacity: number, map: THREE.Texture | null = null): THREE.MeshBasicMaterial {
  return disposal.trackMat(
    new THREE.MeshBasicMaterial({ vertexColors: true, map, transparent: true, opacity, depthWrite: false })
  );
}

function single(disposal: DisposalRegistry, paints: ToyPaints, s: Sculpture, material: THREE.Material): THREE.Mesh {
  const mesh = s.build(disposal, paints, { cast: false }).children[0] as THREE.Mesh;
  mesh.removeFromParent();
  mesh.material = material;
  return mesh;
}

export function buildSpaceSky(disposal: DisposalRegistry, paints: ToyPaints, radius: number, stars: number): THREE.Group {
  const s = new Sculpture();
  addSpaceDome(s, radius, stars);
  return s.build(disposal, paints, { cast: false });
}

export interface ToySun {
  group: THREE.Group;
  rays: THREE.Group;
}

export function buildSun(disposal: DisposalRegistry, paints: ToyPaints, radius: number): ToySun {
  const face = new Sculpture();
  addSun(face, [0, 0, 0], radius, 26);
  const group = face.build(disposal, paints);
  const rays = addSunRays(new Sculpture(), radius).build(disposal, paints);
  group.add(rays);
  return { group, rays };
}

export interface PlanetToy {
  orbitMat: THREE.MeshBasicMaterial;
  orbitTap: THREE.Mesh;
  ghost: THREE.Group;
  ghostMat: THREE.MeshBasicMaterial;
  pivot: THREE.Group;
  globe: THREE.Mesh;
  aura: THREE.Mesh;
  auraMat: THREE.MeshBasicMaterial;
}

const RING_BANDS = {
  saturn: [[1.28, 1.42, '#B48F52'], [1.42, 1.66, '#E9CD93'], [1.74, 1.93, '#D9B676'], [1.93, 2.02, '#A9854A']],
  uranus: [[1.32, 1.42, '#8FC4CC'], [1.5, 1.7, '#DDF4F5']],
} as const;

/** Flat hoop seen from both sides. */
function addBand(s: Sculpture, inner: number, outer: number, paint: THREE.ColorRepresentation, tilt: number, surface: Surface): void {
  for (const side of [0, Math.PI]) {
    s.add(new THREE.RingGeometry(inner, outer, 36), paint, { surface, turn: [tilt + side, 0, 0], shade: 0 });
  }
}

export function buildPlanet(
  disposal: DisposalRegistry,
  paints: ToyPaints,
  def: PlanetDef,
  parent: THREE.Group,
  earthMap: () => THREE.Texture
): PlanetToy {
  const r = def.visualRadius;
  const tone = new THREE.Color(PLANET_LOOKS[def.id].base).lerp(new THREE.Color(def.colorHex), 0.4);
  const tilt = Math.PI / 2 - def.ringTiltRad;
  const bands = def.id === 'saturn' || def.id === 'uranus' ? RING_BANDS[def.id] : [];

  const orbitMat = glass(disposal, 0.46);
  const orbitWidth = 0.045;
  parent.add(
    single(
      disposal, paints,
      new Sculpture().add(new THREE.RingGeometry(def.orbitRadius - orbitWidth, def.orbitRadius + orbitWidth, 96), tone, FLAT),
      orbitMat
    )
  );
  const orbitTap = tapTarget(disposal, [new THREE.TorusGeometry(def.orbitRadius, 0.4, 8, 52), { turn: [Math.PI / 2, 0, 0] }]);
  orbitTap.userData = { kind: 'orbit-ring', planetId: def.id, slotIndex: def.order };
  parent.add(orbitTap);

  const ghost = new THREE.Group();
  ghost.position.set(Math.cos(def.initialAngle) * def.orbitRadius, 0, Math.sin(def.initialAngle) * def.orbitRadius);
  const ghostMat = glass(disposal, 0.34);
  const pale = tone.clone().lerp(new THREE.Color('#FFFFFF'), 0.12);
  const shape = new Sculpture().ball(r, pale, { surface: 'lit', segments: 18 });
  for (let i = 0; i < 10; i++) shape.add(new THREE.RingGeometry(r * 1.27, r * 1.46, 3, 1, (i / 10) * TAU, TAU / 16), '#FFFFFF', FLAT);
  for (const [inner, outer] of bands) addBand(shape, r * inner, r * outer, pale, tilt, 'lit');
  const ghostTaps: Array<[THREE.BufferGeometry, PartOptions?]> = [
    [new THREE.SphereGeometry(r, 18, 14)],
    [new THREE.RingGeometry(r * 1.25, r * 1.48, 28), { turn: [-Math.PI / 2, 0, 0] }],
  ];
  if (def.hasRing) ghostTaps.push([new THREE.RingGeometry(r * 1.28, r * (def.id === 'saturn' ? 1.9 : 1.65), 32), { turn: [tilt, 0, 0] }]);
  const ghostTap = tapTarget(disposal, ...ghostTaps);
  ghostTap.userData = { kind: 'ghost-planet', planetId: def.id, slotIndex: def.order };
  ghost.add(single(disposal, paints, shape, ghostMat), ghostTap);
  parent.add(ghost);

  const pivot = new THREE.Group();
  pivot.visible = false;
  const map = def.id === 'earth' ? earthMap() : painted(disposal, 256, 128, (ctx, w, h) => paintPlanetMap(ctx, def.id, w, h));
  const globe = new THREE.Mesh(disposal.trackGeo(whitened(new THREE.SphereGeometry(r, 24, 18))), paints.pictured(map));
  // Lean the poles back, so a child looking down still sees stripes and storms. Ringed planets lean with their ring.
  globe.rotation.x = def.hasRing ? -def.ringTiltRad : -0.6;
  pivot.add(skipTaps(globe));
  if (bands.length > 0) {
    const hoops = new Sculpture();
    for (const [inner, outer, paint] of bands) addBand(hoops, r * inner, r * outer, paint, tilt, 'dull');
    pivot.add(hoops.build(disposal, paints, { cast: false }));
  }
  const auraMat = glass(disposal, 0);
  const cheer = new Sculpture();
  const cheerAt = r * (def.id === 'saturn' ? 2.16 : 1.25);
  for (let i = 0; i < 12; i++) {
    const inset = i % 2 ? r * 0.09 : 0;
    cheer.add(new THREE.RingGeometry(cheerAt + inset, cheerAt + r * 0.4 - inset, 1, 1, (i / 12) * TAU, TAU / 30), '#FFE27A', FLAT);
  }
  const aura = single(disposal, paints, cheer, auraMat);
  aura.visible = false;
  pivot.add(aura);

  const planetTaps: Array<[THREE.BufferGeometry, PartOptions?]> = [[new THREE.SphereGeometry(Math.max(0.55, r * 1.5), 12, 10)]];
  if (def.hasRing) planetTaps.push([new THREE.RingGeometry(r * (def.id === 'saturn' ? 1.28 : 1.32), r * (def.id === 'saturn' ? 2.02 : 1.7), 48), { turn: [tilt, 0, 0] }]);
  const planetTap = tapTarget(disposal, ...planetTaps);
  planetTap.userData = { kind: 'placed-planet', planetId: def.id };
  // The cheer ring has always swallowed taps at its rim without answering them.
  const rimTap = tapTarget(disposal, [new THREE.RingGeometry(r * 1.25, r * 1.65, 32), { turn: [-Math.PI / 2, 0, 0] }]);
  pivot.add(planetTap, rimTap);
  parent.add(pivot);

  return { orbitMat, orbitTap, ghost, ghostMat, pivot, globe, aura, auraMat };
}

/** Three broken beams of sunlight on their way to Earth. */
export function buildSunbeams(disposal: DisposalRegistry, paints: ToyPaints): THREE.Group {
  const s = new Sculpture();
  for (const row of [-1, 0, 1]) {
    for (let i = 0; i < 3; i++) {
      s.box([0.34, 0.075, 0.03], row ? '#F9C04A' : '#FFDF7E', { surface: 'lit', at: [i * 0.62 + (row ? 0 : 0.2), row * 0.5, 0], bevel: 0.02 });
    }
  }
  return s.build(disposal, paints, { cast: false });
}

export function buildMoonTrack(disposal: DisposalRegistry, paints: ToyPaints, radius: number): THREE.Group {
  const s = new Sculpture();
  const dashes = 36;
  for (let i = 0; i < dashes; i++) {
    s.add(new THREE.TorusGeometry(radius, 0.034, 4, 2, TAU / dashes / 1.8), '#8E93C9', {
      surface: 'lit', turn: [Math.PI / 2, 0, (i / dashes) * TAU],
    });
  }
  return s.build(disposal, paints, { cast: false });
}

export function buildMoon(disposal: DisposalRegistry, paints: ToyPaints, radius: number): THREE.Mesh {
  const map = painted(disposal, 256, 128, (ctx, w, h) => paintPlanetMap(ctx, 'moon', w, h));
  return skipTaps(new THREE.Mesh(disposal.trackGeo(whitened(new THREE.SphereGeometry(radius, 22, 16))), paints.pictured(map)));
}

/** Round shadow that hugs the globe. `towards` is where the Moon stands. */
export function buildEclipseShadow(disposal: DisposalRegistry, globeRadius: number, reach: number, towards: THREE.Vector3): ClearMesh {
  const map = painted(disposal, 64, 64, (ctx, w) => {
    for (const [size, colour] of [[0.5, 'rgba(10, 16, 40, 0.4)'], [0.36, 'rgba(10, 16, 40, 0.55)'], [0.2, 'rgba(10, 16, 40, 0.9)']] as const) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, size * w, 0, TAU);
      ctx.fill();
    }
  });
  const cap = new THREE.RingGeometry(0.001, reach, 22, 5);
  const pos = cap.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sqrt(globeRadius ** 2 - pos.getX(i) ** 2 - pos.getY(i) ** 2));
  const mesh = new THREE.Mesh(disposal.trackGeo(whitened(cap)), glass(disposal, 0, map));
  mesh.lookAt(towards);
  mesh.visible = false;
  return skipTaps(mesh);
}

/** Paper sunburst that peeks out behind the Moon during an eclipse. */
export function buildEclipseCrown(disposal: DisposalRegistry, size: number): ClearMesh {
  const map = painted(disposal, 256, 256, (ctx, w) => {
    ctx.translate(w / 2, w / 2);
    for (const [points, long, short, colour, twist] of [
      [16, 0.49, 0.32, '#F79A2A', 0], [16, 0.42, 0.29, '#FFD04A', TAU / 32], [32, 0.27, 0.25, '#FFF6D8', 0],
    ] as const) {
      ctx.fillStyle = colour;
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / points) * Math.PI + twist;
        const r = (i % 2 ? short : long) * w;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.fill();
    }
  });
  const mesh = new THREE.Mesh(disposal.trackGeo(whitened(new THREE.PlaneGeometry(size, size))), glass(disposal, 0, map));
  mesh.visible = false;
  return skipTaps(mesh);
}

/** Glass bubble the robot rides in: only its rim and two glints are painted, so it stays clear. */
export function buildBubble(disposal: DisposalRegistry, radius: number): THREE.Mesh {
  const map = painted(disposal, 128, 128, (ctx, w) => {
    const middle = w / 2;
    const shell = ctx.createRadialGradient(middle, middle, w * 0.3, middle, middle, w * 0.5);
    shell.addColorStop(0, 'rgba(190, 228, 250, 0.1)');
    shell.addColorStop(0.72, 'rgba(190, 228, 250, 0.26)');
    shell.addColorStop(0.9, 'rgba(226, 244, 255, 0.85)');
    shell.addColorStop(1, 'rgba(226, 244, 255, 0)');
    ctx.fillStyle = shell;
    ctx.fillRect(0, 0, w, w);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineCap = 'round';
    ctx.lineWidth = w * 0.05;
    ctx.beginPath();
    ctx.arc(middle, middle, w * 0.36, Math.PI * 1.08, Math.PI * 1.36);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(middle, middle, w * 0.36, Math.PI * 1.46, Math.PI * 1.5);
    ctx.stroke();
  });
  return skipTaps(new THREE.Mesh(disposal.trackGeo(whitened(new THREE.PlaneGeometry(radius * 2.2, radius * 2.2))), glass(disposal, 1, map)));
}
