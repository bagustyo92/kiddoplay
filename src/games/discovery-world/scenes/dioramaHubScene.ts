import * as THREE from 'three';
import type {
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
  DiscoveryZoneId,
} from '../../../core/types';
import {
  DISCOVERY_ZONES,
  getVehiclePaintPalette,
  getZoneById,
  getZoneStars,
} from '../catalog';
import { Sculpture, ToyPaints, wantsCalm } from '../three/craft';
import { createToyExcavator, type ToyExcavatorRig } from '../three/excavator';
import {
  bodyProps,
  buildBellJar,
  buildBroccoli,
  buildBubbles,
  buildCompassPad,
  buildCraneJib,
  buildHeart,
  buildOrreryPlanets,
  buildStand,
  buildStation,
  buildSunRays,
  paintHubAtlas,
  siteProps,
  solarProps,
  stationProps,
  type OrreryPlanets,
  type Stand,
} from '../three/hubArt';
import { addCloud } from '../three/props';
import { createChildAvatarMesh, createMiniBotHelperMesh, type ChildAvatarRig, type MiniBotRig } from '../three/explorer';
import {
  BurstParticleSystem,
  DisposalRegistry,
  SmartCameraRig,
  createStandardStudioLights,
  setRaycasterFromEvent,
} from '../three/shared';
import { buildToySky } from '../three/sky';
import type {
  DiscoveryHudButton,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
} from '../types';

const BROCCOLI_Y = 0.4;
const WAVE_OUTWARD = 4.9;

interface IslandNode extends Stand {
  zoneId: DiscoveryZoneId;
  phaseOffset: number;
  targetPos: THREE.Vector3;
  targetScale: number;
  pressBounce: number;
  burstColors: readonly number[];
}

const ZONE_IDS: readonly DiscoveryZoneId[] = [
  'human-body',
  'solar-system',
  'space-station',
  'construction',
];

const ZONE_BURST_COLORS: Record<DiscoveryZoneId, readonly number[]> = {
  'human-body': [0xff6b8b, 0x34d399, 0xfde047, 0xffffff],
  'solar-system': [0x818cf8, 0xfacc15, 0x38bdf8, 0xf472b6],
  'space-station': [0x38bdf8, 0x67e8f9, 0xfef08a, 0xffffff],
  construction: [0xfbbf24, 0xf97316, 0x22c55e, 0x38bdf8],
};

function tagZoneId(obj: THREE.Object3D, zoneId: DiscoveryZoneId): void {
  obj.userData.zoneId = zoneId;
  obj.traverse((child) => {
    child.userData.zoneId = zoneId;
  });
}

function tagInteractiveKind(obj: THREE.Object3D, kind: 'avatar' | 'minibot'): void {
  obj.userData.interactiveKind = kind;
  obj.traverse((child) => {
    child.userData.interactiveKind = kind;
  });
}

function resolveZoneFromObject(obj: THREE.Object3D | null): DiscoveryZoneId | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const z = curr.userData?.zoneId as DiscoveryZoneId | undefined;
    if (z) return z;
    curr = curr.parent;
  }
  return null;
}

function resolveKindFromObject(obj: THREE.Object3D | null): 'avatar' | 'minibot' | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const k = curr.userData?.interactiveKind as 'avatar' | 'minibot' | undefined;
    if (k) return k;
    curr = curr.parent;
  }
  return null;
}

/** Cartoon lub-dub: a strong beat, a softer one, then rest. */
function heartbeat(phase: number): number {
  if (phase < 0.14) return Math.sin((phase / 0.14) * Math.PI) * 0.17;
  if (phase > 0.22 && phase < 0.34) return Math.sin(((phase - 0.22) / 0.12) * Math.PI) * 0.1;
  return 0;
}

export function createDioramaHubScene(): DiscoverySceneController {
  const disposal = new DisposalRegistry();
  const dynamicDisposal = new DisposalRegistry();
  const cameraRig = new SmartCameraRig();
  const raycaster = new THREE.Raycaster();

  let sceneRef: THREE.Scene | null = null;
  let cameraRef: THREE.PerspectiveCamera | null = null;
  let ctxRef: DiscoverySceneContext | null = null;
  let particles: BurstParticleSystem | null = null;

  const islands = new Map<DiscoveryZoneId, IslandNode>();
  const raycastTargets: THREE.Object3D[] = [];

  const paints = new ToyPaints(disposal);
  let atlas: THREE.MeshLambertMaterial | null = null;
  let heart: THREE.Group | null = null;
  let broccoli: THREE.Group | null = null;
  let sunRays: THREE.Group | null = null;
  let planets: OrreryPlanets | null = null;
  let station: THREE.Group | null = null;
  let bubbles: THREE.Group | null = null;
  let craneJib: THREE.Group | null = null;
  let excavatorSlot: THREE.Group | null = null;
  let excavatorRig: ToyExcavatorRig | null = null;
  let clouds: THREE.Group | null = null;
  let calm = false;

  // Center Explorer Pad + Dynamic Character & Mini-Bot
  let centerPadGroup: THREE.Group | null = null;
  let avatarSlot: THREE.Group | null = null;
  let avatarRig: ChildAvatarRig | null = null;
  let miniBotRig: MiniBotRig | null = null;
  let avatarExcitedTimer = 0;

  // Tracking equipped state to avoid redundant rebuilds
  let lastAvatarSignature = '';
  let lastPaintId = '';

  // Layout / Viewport state
  let currentWidth = 1024;
  let currentHeight = 768;
  let currentIsPortrait = false;
  const centerPadTargetPos = new THREE.Vector3(0, -0.58, 0.52);
  const centerPadBasePos = new THREE.Vector3(0, -0.58, 0.52);

  // Pointer & Peek state
  let activePointerId: number | null = null;
  let isPeeking = false;
  let prevNdcX = 0;
  let prevNdcY = 0;
  let pressedZoneId: DiscoveryZoneId | null = null;

  // Smooth Zoom-to-Zone transition state
  let pendingZoneId: DiscoveryZoneId | null = null;
  let transitionElapsed = 0;
  const TRANSITION_DURATION = 0.28;

  const tempWorldPos = new THREE.Vector3();
  const tempZoomCamPos = new THREE.Vector3();
  const tempBotTarget = new THREE.Vector3();

  function addStand(zoneId: DiscoveryZoneId, phaseOffset: number, props: Sculpture): THREE.Group {
    const stand = buildStand(disposal, paints, atlas!, zoneId, props);
    tagZoneId(stand.root, zoneId);
    islands.set(zoneId, {
      ...stand,
      zoneId,
      phaseOffset,
      targetPos: new THREE.Vector3(),
      targetScale: 1,
      pressBounce: 0,
      burstColors: ZONE_BURST_COLORS[zoneId],
    });
    sceneRef!.add(stand.root);
    return stand.bobGroup;
  }

  function buildStands(): void {
    const body = addStand('human-body', 0, bodyProps());
    heart = buildHeart(disposal, paints);
    heart.position.set(-0.08, 0.78, -0.04);
    broccoli = buildBroccoli(disposal, paints);
    broccoli.position.set(0.72, BROCCOLI_Y, 0.26);
    body.add(heart, broccoli, buildBellJar(disposal, paints));

    const solar = addStand('solar-system', 1.55, solarProps());
    sunRays = buildSunRays(disposal, paints);
    sunRays.position.y = 0.78;
    planets = buildOrreryPlanets(disposal, paints, atlas!);
    solar.add(sunRays, planets.earthPivot, planets.saturnPivot, planets.marsPivot);

    const space = addStand('space-station', 3.1, stationProps());
    station = buildStation(disposal, paints, atlas!);
    station.rotation.z = 0.16;
    bubbles = buildBubbles(disposal, paints);
    space.add(station, bubbles);

    const site = addStand('construction', 4.65, siteProps());
    craneJib = buildCraneJib(disposal, paints);
    craneJib.position.set(0.36, 1.22, -0.52);
    excavatorSlot = new THREE.Group();
    excavatorSlot.position.set(-0.34, 0.14, 0.24);
    excavatorSlot.rotation.y = -0.32;
    site.add(craneJib, excavatorSlot);

    centerPadGroup = new THREE.Group();
    centerPadGroup.name = 'hub-center-pad';
    avatarSlot = new THREE.Group();
    avatarSlot.position.set(-0.1, 0.1, 0);
    centerPadGroup.add(buildCompassPad(disposal, paints, atlas!), avatarSlot);
    sceneRef!.add(centerPadGroup);
  }

  function rebuildDynamicCharacterAndPaint(progress: DiscoveryWorldProgress, force = false): void {
    const avatarSig = `${progress.avatarGender}|${progress.equipped.head}|${progress.equipped.outfit}|${progress.equipped.buddy}`;
    const paintId = progress.equipped.vehiclePaint;

    if (!force && avatarSig === lastAvatarSignature && paintId === lastPaintId) {
      return;
    }

    // Remove previous dynamic meshes before disposing dynamicDisposal
    if (avatarRig && avatarSlot) {
      avatarSlot.remove(avatarRig.group);
    }
    if (miniBotRig && centerPadGroup) {
      centerPadGroup.remove(miniBotRig.group);
    }
    if (excavatorRig && excavatorSlot) {
      excavatorSlot.remove(excavatorRig.group);
    }

    dynamicDisposal.disposeAll();
    avatarRig = null;
    miniBotRig = null;
    excavatorRig = null;

    if (avatarSlot) {
      avatarRig = createChildAvatarMesh(dynamicDisposal, {
        gender: progress.avatarGender,
        zoneMode: 'casual',
        equipped: progress.equipped,
      });
      avatarRig.group.scale.setScalar(0.9);
      // Waves beside the head instead of behind it. Only the drawn arm turns, not its finger target.
      avatarRig.rightArm.children[0].rotation.z = WAVE_OUTWARD;
      tagInteractiveKind(avatarRig.group, 'avatar');
      avatarSlot.add(avatarRig.group);
    }

    if (centerPadGroup) {
      miniBotRig = createMiniBotHelperMesh(dynamicDisposal, progress.equipped.buddy);
      miniBotRig.group.scale.setScalar(0.95);
      miniBotRig.group.position.set(0.84, 1.18, 0.18);
      tagInteractiveKind(miniBotRig.group, 'minibot');
      centerPadGroup.add(miniBotRig.group);
    }

    if (excavatorSlot) {
      excavatorRig = createToyExcavator(dynamicDisposal, getVehiclePaintPalette(paintId));
      tagZoneId(excavatorRig.group, 'construction');
      excavatorSlot.add(excavatorRig.group);
    }

    lastAvatarSignature = avatarSig;
    lastPaintId = paintId;

    rebuildRaycastTargets();
  }

  function rebuildRaycastTargets(): void {
    raycastTargets.length = 0;
    for (const node of islands.values()) {
      raycastTargets.push(node.root);
    }
    if (avatarRig) {
      raycastTargets.push(avatarRig.group);
    }
    if (miniBotRig) {
      raycastTargets.push(miniBotRig.group);
    }
  }

  function syncIslandStarPips(progress: DiscoveryWorldProgress): void {
    const earnedSet = new Set(progress.earnedStarIds);
    for (const zoneId of ZONE_IDS) {
      const node = islands.get(zoneId);
      if (!node) continue;
      const zoneStars = getZoneStars(zoneId);
      node.setStars(zoneStars.filter((s) => earnedSet.has(s.id)).length);
    }
  }

  function buildSky(scene: THREE.Scene): void {
    buildToySky(scene, disposal, paints, 42, new THREE.FogExp2(0xffffff, 0.011));

    // Eight clouds in one mesh: they always drift together.
    const ring = new Sculpture();
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.25;
      const reach = 12.5 + (i % 3) * 2.2;
      addCloud(ring, [Math.cos(angle) * reach, -2.4 + (i % 4) * 1.6, Math.sin(angle) * reach - 2], 0.95 + (i % 3) * 0.16, i);
    }
    clouds = ring.build(disposal, paints, { cast: false });
    scene.add(clouds);
  }

  /* -----------------------------------------------------------------------
   * Responsive Layout (iPad Landscape & iPhone Portrait)
   * -------------------------------------------------------------------- */

  function applyResponsiveLayout(immediateCamera = false): void {
    const aspect = currentWidth / Math.max(1, currentHeight);

    const setIslandTarget = (id: DiscoveryZoneId, x: number, y: number, z: number, scale: number) => {
      const node = islands.get(id);
      if (!node) return;
      node.targetPos.set(x, y, z);
      node.targetScale = scale;
      if (immediateCamera) {
        node.root.position.copy(node.targetPos);
        node.root.scale.setScalar(scale);
      }
    };

    if (currentIsPortrait) {
      // Crisp 2x2 diamond-grid tailored for narrow iPhone Portrait with central Avatar & Mini-Bot
      setIslandTarget('human-body', -1.68, 2.38, -1.25, 0.84);
      setIslandTarget('solar-system', 1.68, 2.38, -1.25, 0.84);
      setIslandTarget('space-station', -1.68, -1.52, 0.82, 0.84);
      setIslandTarget('construction', 1.68, -1.52, 0.82, 0.84);
      centerPadTargetPos.set(0, -0.05, 0.35);

      const narrowBoost = aspect < 0.5 ? (0.5 - aspect) * 14 : 0;
      if (!pendingZoneId) {
        cameraRig.setTarget(
          new THREE.Vector3(0, 5.4, 14.1 + narrowBoost),
          new THREE.Vector3(0, 0.38, 0),
          48,
          immediateCamera
        );
      }
    } else {
      // Generous wide 2x2 floating diorama diamond for iPad Landscape & Desktop
      setIslandTarget('human-body', -3.22, 1.38, -1.55, 1.0);
      setIslandTarget('solar-system', 3.22, 1.38, -1.55, 1.0);
      setIslandTarget('space-station', -3.38, -0.42, 1.65, 1.0);
      setIslandTarget('construction', 3.38, -0.42, 1.65, 1.0);
      centerPadTargetPos.set(0, -0.62, 0.52);

      const tightLandscapeBoost = aspect < 1.38 ? (1.38 - aspect) * 4.2 : 0;
      if (!pendingZoneId) {
        cameraRig.setTarget(
          new THREE.Vector3(0, 5.0, 10.6 + tightLandscapeBoost),
          new THREE.Vector3(0, 0.28, 0.12),
          44,
          immediateCamera
        );
      }
    }

    if (immediateCamera && centerPadGroup) {
      centerPadBasePos.copy(centerPadTargetPos);
      centerPadGroup.position.copy(centerPadBasePos);
    }
  }

  /* -----------------------------------------------------------------------
   * HUD Sync & Zone Navigation Flow
   * -------------------------------------------------------------------- */

  function pushHubHud(progress: DiscoveryWorldProgress): void {
    if (!ctxRef) return;
    const earnedSet = new Set(progress.earnedStarIds);

    const trayItems: DiscoveryHudButton[] = DISCOVERY_ZONES.map((zone) => {
      const zoneStars = getZoneStars(zone.id);
      const earned = zoneStars.filter((s) => earnedSet.has(s.id)).length;
      return {
        id: zone.id,
        icon: zone.icon,
        labelId: zone.labelId,
        labelEn: zone.labelEn,
        accent: zone.accent,
        badge: `${earned}/6 star`,
        active: pendingZoneId === zone.id,
      };
    });

    ctxRef.updateHud({
      zoneId: 'hub',
      trayItems,
      showJoystick: false,
    });
  }

  function triggerEnterZone(zoneId: DiscoveryZoneId): void {
    if (!ctxRef || pendingZoneId) return;
    const node = islands.get(zoneId);
    if (!node) {
      ctxRef.navigateTo(zoneId);
      return;
    }

    pendingZoneId = zoneId;
    transitionElapsed = 0;
    node.pressBounce = 1.0;

    ctxRef.audio.playUiTap();

    const zoneDef = getZoneById(zoneId);
    ctxRef.showCallout(zoneDef.icon, zoneDef.labelId, zoneDef.labelEn, zoneDef.accent);

    // Burst celebratory sparkles right above the tapped island
    node.bobGroup.getWorldPosition(tempWorldPos);
    if (particles) {
      particles.spawnBurst(
        tempWorldPos.clone().add(new THREE.Vector3(0, 0.7, 0)),
        22,
        node.burstColors,
        'sparkle'
      );
    }

    if (avatarRig) {
      avatarRig.setMood('excited');
      avatarExcitedTimer = 1.0;
    }
    if (miniBotRig) {
      miniBotRig.celebrate();
    }

    // Smoothly zoom camera toward the chosen island for ~0.28s
    cameraRig.releasePeek();
    tempZoomCamPos.copy(tempWorldPos).add(new THREE.Vector3(0, 1.55, 3.6));
    cameraRig.setTarget(
      tempZoomCamPos,
      tempWorldPos.clone().add(new THREE.Vector3(0, 0.52, 0)),
      34,
      false
    );

    pushHubHud(ctxRef.getProgress());
  }

  /* -----------------------------------------------------------------------
   * DiscoverySceneController Lifecycle Implementation
   * -------------------------------------------------------------------- */

  return {
    id: 'hub',

    mount(scene, camera, ctx) {
      sceneRef = scene;
      cameraRef = camera;
      ctxRef = ctx;

      pendingZoneId = null;
      transitionElapsed = 0;
      activePointerId = null;
      isPeeking = false;
      pressedZoneId = null;
      avatarExcitedTimer = 0;
      lastAvatarSignature = '';
      lastPaintId = '';

      currentIsPortrait = ctx.isPortrait();
      if (typeof window !== 'undefined') {
        currentWidth = window.innerWidth;
        currentHeight = window.innerHeight;
      }

      calm = wantsCalm();
      createStandardStudioLights(scene, disposal, 'bright');
      buildSky(scene);
      atlas = paints.pictured(paintHubAtlas(disposal));

      const progress = ctx.getProgress();
      islands.clear();
      buildStands();
      rebuildDynamicCharacterAndPaint(progress, true);
      syncIslandStarPips(progress);

      particles = new BurstParticleSystem(scene, disposal);

      applyResponsiveLayout(true);
      cameraRig.update(camera, 0.016);
      pushHubHud(progress);
    },

    update(dt, elapsed) {
      const t = calm ? 0 : elapsed;
      const safeDt = Math.min(0.05, Math.max(0, dt));
      const lerpK = 1 - Math.exp(-8 * safeDt);

      // 1. Gently bob each of the 4 miniature islands + sparkle their earned stars
      for (const node of islands.values()) {
        node.root.position.lerp(node.targetPos, lerpK);

        node.bobGroup.position.y = Math.sin(t * 1.55 + node.phaseOffset) * 0.13;
        node.bobGroup.rotation.y = Math.sin(t * 0.55 + node.phaseOffset) * 0.08;

        if (node.pressBounce > 0) {
          node.pressBounce = Math.max(0, node.pressBounce - safeDt * 3.4);
        }
        const pressLift =
          pressedZoneId === node.zoneId
            ? 1.07
            : 1 + Math.sin(node.pressBounce * Math.PI) * 0.14;
        const desiredScale = node.targetScale * pressLift;
        const currScale = node.root.scale.x + (desiredScale - node.root.scale.x) * lerpK;
        node.root.scale.setScalar(currScale);
      }

      if (heart) heart.scale.setScalar(1 + heartbeat((t * 1.55) % 1));
      if (broccoli) {
        broccoli.position.y = BROCCOLI_Y + Math.abs(Math.sin(t * 2.6)) * 0.06;
        broccoli.rotation.y = Math.sin(t * 1.2) * 0.25;
      }
      if (sunRays) {
        sunRays.rotation.z = t * 0.25;
        sunRays.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
      }
      if (planets) {
        planets.earthPivot.rotation.y = t * 0.72;
        planets.earth.rotation.y = t * 1.8;
        planets.saturnPivot.rotation.y = 2.4 + t * 0.42;
        planets.marsPivot.rotation.y = 4.2 + t * 0.56;
      }
      if (station) {
        station.rotation.y = t * 0.62;
        station.position.y = 0.86 + Math.sin(t * 2.1) * 0.07;
      }
      if (bubbles) {
        bubbles.rotation.y = -t * 0.55;
        bubbles.position.y = 0.86 + Math.cos(t * 2.4) * 0.06;
      }
      if (excavatorRig) {
        excavatorRig.cab.rotation.y = Math.sin(t * 1.1) * 0.38;
        excavatorRig.boom.rotation.z = Math.sin(t * 1.8) * 0.14;
        excavatorRig.stick.rotation.z = Math.cos(t * 1.8) * 0.16;
        excavatorRig.bucket.rotation.z = Math.sin(t * 1.8 + 0.5) * 0.24;
      }
      if (craneJib) craneJib.rotation.y = Math.sin(t * 0.75) * 0.55;
      if (clouds) clouds.rotation.y = t * 0.035;

      // 4. Center Explorer Pad + Waving Child Avatar + Floating Mini-Bot
      if (centerPadGroup) {
        centerPadBasePos.lerp(centerPadTargetPos, lerpK);
        centerPadGroup.position.set(
          centerPadBasePos.x,
          centerPadBasePos.y + Math.sin(t * 1.9) * 0.075,
          centerPadBasePos.z
        );
      }

      if (avatarRig) {
        avatarRig.animateIdle(elapsed);
        // Cheerful friendly right-arm wave!
        const waveFreq = avatarExcitedTimer > 0 ? 11.5 : 5.2;
        avatarRig.rightArm.rotation.z = -2.45 + Math.sin(t * waveFreq) * 0.34;
        avatarRig.rightArm.rotation.x = -0.25;

        if (avatarExcitedTimer > 0) {
          avatarExcitedTimer = Math.max(0, avatarExcitedTimer - safeDt);
          avatarRig.group.position.y = Math.abs(Math.sin(elapsed * 10)) * 0.14;
          if (avatarExcitedTimer === 0 && !pendingZoneId) {
            avatarRig.setMood('happy');
          }
        } else {
          avatarRig.group.position.y = 0;
        }
      }

      if (miniBotRig) {
        tempBotTarget.set(
          0.86 + Math.sin(t * 1.5) * 0.08,
          1.16 + Math.cos(t * 2.2) * 0.07,
          0.22 + Math.cos(t * 1.5) * 0.06
        );
        miniBotRig.update(elapsed, tempBotTarget);
      }

      // 5. Particles & SmartCameraRig
      if (particles) {
        particles.update(safeDt);
      }
      if (cameraRef) {
        cameraRig.update(cameraRef, safeDt);
      }

      // 6. Complete smooth zoom transition to selected zone
      if (pendingZoneId && ctxRef) {
        transitionElapsed += safeDt;
        if (transitionElapsed >= TRANSITION_DURATION) {
          const targetZone = pendingZoneId;
          pendingZoneId = null;
          ctxRef.navigateTo(targetZone);
        }
      }
    },

    onResize(width, height, isPortrait) {
      currentWidth = Math.max(1, width);
      currentHeight = Math.max(1, height);
      currentIsPortrait = isPortrait;
      applyResponsiveLayout(false);
    },

    onPointerDown(ev: DiscoveryPointerEvent) {
      if (pendingZoneId || !cameraRef) return;
      activePointerId = ev.pointerId;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;
      isPeeking = false;
      pressedZoneId = null;

      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(raycastTargets, true);
      if (hits.length > 0) {
        const hitZone = resolveZoneFromObject(hits[0].object);
        if (hitZone) {
          pressedZoneId = hitZone;
          return;
        }
        const hitKind = resolveKindFromObject(hits[0].object);
        if (hitKind) {
          return;
        }
      }

      // Empty background touched -> enable gentle peek tilt
      isPeeking = true;
    },

    onPointerMove(ev: DiscoveryPointerEvent) {
      if (activePointerId !== ev.pointerId || pendingZoneId) return;
      const dxNdc = ev.ndcX - prevNdcX;
      const dyNdc = ev.ndcY - prevNdcY;
      prevNdcX = ev.ndcX;
      prevNdcY = ev.ndcY;

      if (isPeeking) {
        cameraRig.applyPeekDelta(dxNdc, dyNdc);
      }
    },

    onPointerUp(ev: DiscoveryPointerEvent) {
      if (activePointerId !== null && activePointerId !== ev.pointerId) return;
      const wasPeeking = isPeeking;
      activePointerId = null;
      isPeeking = false;
      pressedZoneId = null;

      if (wasPeeking) {
        cameraRig.releasePeek();
      }

      if (pendingZoneId || !cameraRef || !ctxRef) return;

      // Tap check (support both ev.isTap === true and fallback small motion)
      const isTapGesture = ev.isTap ?? Math.hypot(ev.dx, ev.dy) < 18;
      if (!isTapGesture) return;

      setRaycasterFromEvent(raycaster, ev, cameraRef);
      const hits = raycaster.intersectObjects(raycastTargets, true);
      if (hits.length === 0) return;

      const hitZone = resolveZoneFromObject(hits[0].object);
      if (hitZone) {
        triggerEnterZone(hitZone);
        return;
      }

      const hitKind = resolveKindFromObject(hits[0].object);
      if (hitKind) {
        ctxRef.audio.playPop();
        if (avatarRig) {
          avatarRig.setMood('excited');
          avatarExcitedTimer = 1.1;
        }
        if (miniBotRig) {
          miniBotRig.celebrate();
        }
        if (particles && centerPadGroup) {
          centerPadGroup.getWorldPosition(tempWorldPos);
          particles.spawnBurst(
            tempWorldPos.clone().add(new THREE.Vector3(0, 1.1, 0.2)),
            14,
            [0xfacc15, 0x38bdf8, 0xff6b8b, 0x4ade80],
            'sparkle'
          );
        }
      }
    },

    onHudAction(actionId) {
      if (pendingZoneId) return;
      const normalized = actionId.replace(/^zone:/, '') as DiscoveryZoneId;
      if (ZONE_IDS.includes(normalized)) {
        triggerEnterZone(normalized);
      }
    },

    onSettingsChange(_settings: DiscoveryWorldSettings, progress: DiscoveryWorldProgress) {
      rebuildDynamicCharacterAndPaint(progress, false);
      syncIslandStarPips(progress);
      pushHubHud(progress);
    },

    dispose() {
      pendingZoneId = null;
      activePointerId = null;
      pressedZoneId = null;

      if (particles) {
        particles.dispose();
        particles = null;
      }

      if (sceneRef) {
        sceneRef.fog = null;
      }
      dynamicDisposal.disposeAll();
      disposal.disposeAll(sceneRef ?? undefined);

      islands.clear();
      raycastTargets.length = 0;

      atlas = null;
      heart = null;
      broccoli = null;
      sunRays = null;
      planets = null;
      station = null;
      bubbles = null;
      craneJib = null;
      excavatorSlot = null;
      excavatorRig = null;
      clouds = null;
      centerPadGroup = null;
      avatarSlot = null;
      avatarRig = null;
      miniBotRig = null;

      sceneRef = null;
      cameraRef = null;
      ctxRef = null;
    },
  };
}
