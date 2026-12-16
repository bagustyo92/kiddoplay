import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { getWeaponDef } from './catalog';
import { CAMPAIGN_STAGES } from './chapters';
import { TankRoyaleEngine, formatElevationDeg } from './engine';
import { tankRoyaleMusic } from './music';
import { TankRoyaleRenderer } from './renderer';
import type { BattleStartConfig, ExpeditionCardKind, WeaponId } from './types';

export interface TankBattleViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  config: BattleStartConfig;
  onBackToMenu: () => void;
  onStartNextBattle: (nextConfig: BattleStartConfig) => void;
  onOpenGarage: () => void;
  onOpenParentGate: () => void;
}

const FIRE_ICON_SVG = `<svg viewBox="0 0 44 44" aria-hidden="true">
  <polygon points="22,3 27,13 38,9 32,20 42,27 30,29 31,41 21,33 11,40 13,28 3,25 13,18 9,8 19,13" fill="#FFF2A6" stroke="#8C1D04" stroke-width="2.4" stroke-linejoin="round"/>
  <circle cx="22" cy="22" r="7" fill="#FF3B30" stroke="#FFF2A6" stroke-width="2"/>
</svg>`;

const SKIP_SHIELD_SVG = `<svg viewBox="0 0 36 36" aria-hidden="true">
  <path d="M18 4 L30 9 V18 C30 25.5 24.8 30.5 18 33 C11.2 30.5 6 25.5 6 18 V9 Z" fill="#38BDF8" stroke="#0C4A6E" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M13 13 L20 18 L13 23 Z M21 13 L21 23" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const FLIP_ICON_SVG = `<svg viewBox="0 0 36 36" aria-hidden="true">
  <path d="M8 15 H26 M21 10 L27 15 L21 20" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M28 23 H10 M15 18 L9 23 L15 28" fill="none" stroke="#93C5FD" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const JOYSTICK_KNOB_SVG = `<svg viewBox="0 0 36 36" aria-hidden="true">
  <circle cx="18" cy="18" r="14" fill="url(#trKnobG)" stroke="#0F172A" stroke-width="2.4"/>
  <path d="M11 18 L15 14 V22 Z M25 18 L21 14 V22 Z" fill="#0F172A" opacity="0.72"/>
  <defs>
    <radialGradient id="trKnobG" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#FFF4A8"/>
      <stop offset="55%" stop-color="#FFC83D"/>
      <stop offset="100%" stop-color="#E5890A"/>
    </radialGradient>
  </defs>
</svg>`;

type TutorialStepId = 0 | 1 | 2 | 3; // 0: Joystick, 1: Pan, 2: Pinch Zoom, 3: Aim Track + Fire

function wrapAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function mountTankBattleView(opts: TankBattleViewOptions): () => void {
  const {
    container,
    profileId,
    config,
    onBackToMenu,
    onStartNextBattle,
    onOpenGarage,
    onOpenParentGate,
  } = opts;

  const engine = new TankRoyaleEngine(config);
  const renderer = new TankRoyaleRenderer();
  const isTutorial = config.mode === 'tutorial';

  tankRoyaleMusic.start(config.biomeId);

  const root = document.createElement('div');
  root.className = `tr-battle-screen ${isTutorial ? 'is-tutorial-mode' : ''}`;
  container.innerHTML = '';
  container.appendChild(root);

  root.innerHTML = `
    <!-- ZONE 1: TOP PROGRESSION & ENVIRONMENT HUD -->
    <div class="tr-hud-top">
      <div class="tr-hud-left">
        <button class="tr-hud-btn" type="button" data-action="exit" aria-label="Back to Map">${ICONS.back}</button>
        <div class="tr-prog-pill" data-el="alive-pill">🚜 ${engine.state.tanks.length}/${engine.state.tanks.length}</div>
        <div class="tr-live-pts" data-el="pts-pill">🪙 +0</div>
      </div>

      <div class="tr-hud-center">
        <div class="tr-wind-pill" data-el="wind-pill">☀️ 0</div>
        <div class="tr-turn-pill" data-el="turn-pill">🎯</div>
      </div>

      <div class="tr-hud-right">
        <button class="tr-hud-btn" type="button" data-action="overview" aria-label="Map Overview">🗺️</button>
        <button class="tr-hud-btn" type="button" data-action="ff" aria-label="Fast Forward">⏩</button>
        <button class="tr-hud-btn tr-hud-gear" type="button" data-action="settings" aria-label="Settings">${ICONS.gear}</button>
      </div>
    </div>

    <!-- BATTLEFIELD CANVAS + SEPARATED WEAPON TRAY -->
    <div class="tr-canvas-wrap">
      <canvas class="tr-canvas"></canvas>
      <div class="tr-streak-toast" data-el="streak-toast" hidden>🔥 ×1.5</div>
      <button class="tr-cam-pill tr-center-btn tr-float-center" type="button" data-action="center-me" aria-label="Center on Tank" hidden>📍</button>

      <!-- ZONE 2: SEPARATED WEAPON SELECTOR STRIP -->
      <div class="tr-weapon-tray" data-el="weapon-tray">
        <div class="tr-weapon-dock" data-el="weapon-dock"></div>
      </div>
    </div>

    <!-- ZONE 3: BOTTOM TACTILE CONTROLS (LEFT JOYSTICK + RIGHT ICON ACTIONS) -->
    <div class="tr-controls-dock">
      <div class="tr-controls-row" data-el="controls-row">
        <div class="tr-joystick-zone" data-el="joystick-zone">
          <div class="tr-joystick-track" data-el="joystick-track" role="slider" aria-label="Move Tank">
            <span class="tr-joy-chev left" aria-hidden="true">◀</span>
            <span class="tr-joy-chev right" aria-hidden="true">▶</span>
            <div class="tr-joystick-knob" data-el="joystick-knob">${JOYSTICK_KNOB_SVG}</div>
          </div>
          <div class="tr-fuel-strip">
            <span class="tr-fuel-ico" aria-hidden="true">⛽</span>
            <div class="tr-fuel-bar"><div class="tr-fuel-fill" data-el="fuel-fill"></div></div>
          </div>
        </div>

        <div class="tr-action-zone" data-el="action-zone">
          <button class="tr-circle-btn tr-flip-btn" type="button" data-action="flip" aria-label="Flip Direction">
            ${FLIP_ICON_SVG}
          </button>
          <button class="tr-circle-btn tr-skip-icon-btn" type="button" data-action="skip" aria-label="Guard & Skip Turn">
            ${SKIP_SHIELD_SVG}
          </button>
          <button class="tr-fire-circle-btn" type="button" data-action="fire" aria-label="Fire">
            ${FIRE_ICON_SVG}
          </button>
        </div>
      </div>

      <div class="tr-ai-banner" data-el="ai-banner" hidden>
        <span data-el="ai-banner-text">🤖</span>
        <button class="tr-ff-inline" type="button" data-action="ff-inline">⏩ 2×</button>
      </div>
    </div>

    <!-- ZERO-TEXT SPOTLIGHT MINI-JOURNEY TUTORIAL LAYER (Mounted ONLY in tutorial mode!) -->
    ${
      isTutorial
        ? `<div class="tr-spot-layer" data-el="spot-layer">
            <svg class="tr-spot-svg" data-el="spot-svg" aria-hidden="true"></svg>
            <div class="tr-ghost-stage" data-el="ghost-stage" aria-hidden="true"></div>
            <div class="tr-spot-bar">
              <div class="tr-spot-dots" data-el="spot-dots">
                <span class="is-active"></span><span></span><span></span><span></span>
              </div>
              <button type="button" class="tr-spot-btn tr-spot-next" data-action="tut-next" aria-label="Next">▶</button>
              <button type="button" class="tr-spot-btn tr-spot-skip" data-action="tut-skip" aria-label="Skip Tutorial">⏭️</button>
            </div>
          </div>`
        : ''
    }

    <div class="tr-overlay-slot" data-el="overlay-slot"></div>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>('.tr-canvas')!;
  const ctx = canvas.getContext('2d')!;
  const canvasWrap = root.querySelector<HTMLElement>('.tr-canvas-wrap')!;

  const alivePill = root.querySelector<HTMLElement>('[data-el="alive-pill"]')!;
  const windPill = root.querySelector<HTMLElement>('[data-el="wind-pill"]')!;
  const turnPill = root.querySelector<HTMLElement>('[data-el="turn-pill"]')!;
  const ptsPill = root.querySelector<HTMLElement>('[data-el="pts-pill"]')!;
  const streakToast = root.querySelector<HTMLElement>('[data-el="streak-toast"]')!;
  const weaponTray = root.querySelector<HTMLElement>('[data-el="weapon-tray"]')!;
  const weaponDock = root.querySelector<HTMLElement>('[data-el="weapon-dock"]')!;
  const fuelFill = root.querySelector<HTMLElement>('[data-el="fuel-fill"]')!;
  const controlsRow = root.querySelector<HTMLElement>('[data-el="controls-row"]')!;
  const joystickZone = root.querySelector<HTMLElement>('[data-el="joystick-zone"]')!;
  const joystickTrack = root.querySelector<HTMLElement>('[data-el="joystick-track"]')!;
  const joystickKnob = root.querySelector<HTMLElement>('[data-el="joystick-knob"]')!;
  const actionZone = root.querySelector<HTMLElement>('[data-el="action-zone"]')!;
  const aiBanner = root.querySelector<HTMLElement>('[data-el="ai-banner"]')!;
  const aiBannerText = root.querySelector<HTMLElement>('[data-el="ai-banner-text"]')!;
  const overlaySlot = root.querySelector<HTMLElement>('[data-el="overlay-slot"]')!;
  const overviewBtn = root.querySelector<HTMLButtonElement>('[data-action="overview"]')!;
  const ffBtn = root.querySelector<HTMLButtonElement>('[data-action="ff"]')!;
  const ffInlineBtn = root.querySelector<HTMLButtonElement>('[data-action="ff-inline"]')!;
  const fireBtn = root.querySelector<HTMLButtonElement>('[data-action="fire"]')!;
  const skipBtn = root.querySelector<HTMLButtonElement>('[data-action="skip"]')!;
  const centerBtn = root.querySelector<HTMLButtonElement>('[data-action="center-me"]')!;

  const spotLayer = root.querySelector<HTMLElement>('[data-el="spot-layer"]');
  const spotSvg = root.querySelector<SVGSVGElement>('[data-el="spot-svg"]');
  const ghostStage = root.querySelector<HTMLElement>('[data-el="ghost-stage"]');
  const spotDots = root.querySelector<HTMLElement>('[data-el="spot-dots"]');

  let joyThrottle = 0;
  let joyPointerId: number | null = null;
  let keyMoveDir: -1 | 0 | 1 = 0;
  let resultRecorded = false;
  let overlayShown: 'none' | 'draft' | 'end' = 'none';
  let lastHudKey = '';
  let lastWeaponKey = '';
  let rafId = 0;
  let lastTime = performance.now();
  let disposed = false;

  // Zero-Text 4-Step Spotlight Mini-Journey state
  let tutStep: TutorialStepId = 0;
  let tutMovedDist = 0;
  let tutPannedDist = 0;
  let tutZoomed = false;
  let tutAimed = false;

  const syncTutorialDots = () => {
    if (!spotDots) return;
    const spans = spotDots.querySelectorAll('span');
    spans.forEach((el, idx) => {
      el.classList.toggle('is-active', idx === tutStep);
      el.classList.toggle('is-done', idx < tutStep);
    });
  };

  const advanceTutorialStep = (next: TutorialStepId) => {
    if (!isTutorial || next <= tutStep) return;
    audioManager.playComboChime(next + 1);
    tutStep = next;
    if (tutStep === 3) {
      engine.focusActiveTank();
    }
    syncTutorialDots();
  };

  const skipTutorialToStage1 = () => {
    audioManager.playTap();
    appStore.markTankRoyaleTutorialSeen(profileId);
    const st1 = CAMPAIGN_STAGES[0];
    const latestProgress = appStore.getProfile(profileId).tankRoyale;
    onStartNextBattle({
      mode: 'campaign',
      biomeId: st1.biomeId,
      alliance: st1.alliance,
      stageId: st1.id,
      stageName: `${st1.id} · ${st1.name}`,
      enemyCount: st1.enemyCount,
      enemyTier: st1.enemyTier,
      aiAccuracy: st1.aiAccuracy,
      seed: st1.seed + Math.floor(Math.random() * 17),
      progress: latestProgress,
      easyAim: appStore.getState().tankRoyaleSettings.easyAim,
    });
  };

  if (isTutorial) {
    syncTutorialDots();
    root.querySelector('[data-action="tut-next"]')?.addEventListener('click', () => {
      audioManager.playTap();
      if (tutStep < 3) {
        advanceTutorialStep((tutStep + 1) as TutorialStepId);
      } else {
        engine.focusActiveTank();
      }
    });
    root.querySelector('[data-action="tut-skip"]')?.addEventListener('click', skipTutorialToStage1);
  }

  /** Renders live SVG dark-mask spotlight cutouts + animated cartoon hand demo (ZERO text!) */
  const renderTutorialSpotlight = () => {
    if (!isTutorial || !spotLayer || !spotSvg || !ghostStage) return;
    // Hide dimmer while projectile is flying so kids enjoy the shot & explosion in full brightness!
    const hideSpot =
      overlayShown !== 'none' || engine.state.turnPhase !== 'player_aim';
    spotLayer.hidden = hideSpot;
    if (hideSpot) return;

    const rootRect = root.getBoundingClientRect();
    const cwRect = canvasWrap.getBoundingClientRect();
    const W = Math.max(1, Math.round(rootRect.width));
    const H = Math.max(1, Math.round(rootRect.height));
    const t = engine.state.time;

    const holes: Array<{ x: number; y: number; w: number; h: number; rx: number }> = [];
    let handHtml = '';

    const toRootRect = (domRect: DOMRect, pad = 10, rx = 24) => ({
      x: domRect.left - rootRect.left - pad,
      y: domRect.top - rootRect.top - pad,
      w: domRect.width + pad * 2,
      h: domRect.height + pad * 2,
      rx,
    });

    if (tutStep === 0) {
      // Step 0: Illuminate ONLY the Joystick + Fuel zone + show hand sliding yellow knob left/right!
      const jr = toRootRect(joystickZone.getBoundingClientRect(), 10, 26);
      holes.push(jr);
      const slide = Math.sin(t * 3.4) * 34;
      const hx = jr.x + jr.w * 0.5 + slide;
      const hy = jr.y + 34;
      handHtml = `
        <div class="tr-ghost-trail" style="left:${jr.x + jr.w * 0.5 - 38}px; top:${hy - 2}px; width:76px;"></div>
        <div class="tr-ghost-hand" style="left:${hx}px; top:${hy}px;">👆</div>
      `;
    } else if (tutStep === 1) {
      // Step 1: Illuminate upper battlefield + Mini-Radar + animate 1-finger swipe left-right!
      const radar = renderer.getMiniRadarRect();
      if (radar) {
        holes.push({
          x: cwRect.left - rootRect.left + radar.x - 10,
          y: cwRect.top - rootRect.top + radar.y - 6,
          w: radar.w + 20,
          h: radar.h + 12,
          rx: 16,
        });
      }
      const panBoxW = Math.min(W * 0.82, 340);
      const panBoxH = Math.min(cwRect.height * 0.42, 160);
      const panX = (W - panBoxW) * 0.5;
      const panY = cwRect.top - rootRect.top + 52;
      holes.push({ x: panX, y: panY, w: panBoxW, h: panBoxH, rx: 28 });

      const slide = Math.sin(t * 2.8) * (panBoxW * 0.28);
      const cx = panX + panBoxW * 0.5;
      const cy = panY + panBoxH * 0.54;
      handHtml = `
        <div class="tr-ghost-arrows" style="left:${cx}px; top:${cy - 28}px;">◀ ━━━ ▶</div>
        <div class="tr-ghost-hand" style="left:${cx + slide}px; top:${cy}px;">👆</div>
      `;
    } else if (tutStep === 2) {
      // Step 2: Illuminate center battlefield + 🗺️ Overview button + animate TWO fingers pinching!
      const ov = toRootRect(overviewBtn.getBoundingClientRect(), 6, 14);
      holes.push(ov);
      const boxW = Math.min(W * 0.78, 320);
      const boxH = Math.min(cwRect.height * 0.48, 200);
      const bx = (W - boxW) * 0.5;
      const by = cwRect.top - rootRect.top + (cwRect.height - boxH) * 0.46;
      holes.push({ x: bx, y: by, w: boxW, h: boxH, rx: 30 });

      const spread = 24 + (0.5 + 0.5 * Math.sin(t * 3.0)) * 38;
      const cx = bx + boxW * 0.5;
      const cy = by + boxH * 0.5;
      handHtml = `
        <div class="tr-pinch-ring" style="left:${cx}px; top:${cy}px; width:${spread * 2}px; height:${spread * 2}px;"></div>
        <div class="tr-ghost-hand tr-pinch-f1" style="left:${cx - spread * 0.72}px; top:${cy + spread * 0.52}px;">👆</div>
        <div class="tr-ghost-hand tr-pinch-f2" style="left:${cx + spread * 0.72}px; top:${cy - spread * 0.52}px;">👆</div>
      `;
    } else {
      // Step 3: Illuminate Tank + Aim Trajectory Arc + Target + Big Fire Button!
      const p1 = engine.getPlayerTank();
      const zone = renderer.getAimZoneScreen(p1);
      const arcPts = renderer.getAimArcScreenPoints();
      const canvasOffX = cwRect.left - rootRect.left;
      const canvasOffY = cwRect.top - rootRect.top;

      let minX = zone.tankX - 58;
      let maxX = zone.tankX + 120;
      let minY = zone.tankY - 95;
      let maxY = zone.tankY + 44;
      for (const pt of arcPts) {
        minX = Math.min(minX, pt.x - 28);
        maxX = Math.max(maxX, pt.x + 28);
        minY = Math.min(minY, pt.y - 28);
        maxY = Math.max(maxY, pt.y + 28);
      }
      // Include practice target if visible on screen
      const target = engine.state.tanks[1];
      if (target && target.alive) {
        const tsp = renderer.worldToScreen(target.x, target.y - 16);
        if (tsp.x > -20 && tsp.x < cwRect.width + 20) {
          minX = Math.min(minX, tsp.x - 42);
          maxX = Math.max(maxX, tsp.x + 42);
          minY = Math.min(minY, tsp.y - 46);
          maxY = Math.max(maxY, tsp.y + 34);
        }
      }
      const clampedMinX = Math.max(8, canvasOffX + minX);
      const clampedMaxX = Math.min(W - 8, canvasOffX + maxX);
      const clampedMinY = Math.max(canvasOffY + 38, canvasOffY + minY);
      const clampedMaxY = Math.min(canvasOffY + cwRect.height - 62, canvasOffY + maxY);
      holes.push({
        x: clampedMinX,
        y: clampedMinY,
        w: Math.max(96, clampedMaxX - clampedMinX),
        h: Math.max(96, clampedMaxY - clampedMinY),
        rx: 28,
      });

      const fr = toRootRect(fireBtn.getBoundingClientRect(), 10, 44);
      holes.push(fr);

      if (!tutAimed) {
        // Animate hand pulling up & down on the trajectory track!
        const midPt = arcPts[Math.min(arcPts.length - 1, 5)] ?? {
          x: zone.handleX,
          y: zone.handleY,
        };
        const swayY = Math.sin(t * 3.2) * 26;
        const swayX = Math.cos(t * 3.2) * 16;
        handHtml = `
          <div class="tr-ghost-hand" style="left:${canvasOffX + midPt.x + swayX}px; top:${canvasOffY + midPt.y + swayY}px;">👆</div>
        `;
      } else {
        // Once aimed -> bounce hand directly over the big red Fire 💥 button!
        const tapBounce = Math.abs(Math.sin(t * 6.0)) * -12;
        handHtml = `
          <div class="tr-ghost-hand" style="left:${fr.x + fr.w * 0.5}px; top:${fr.y + fr.h * 0.55 + tapBounce}px;">👆</div>
        `;
      }
    }

    spotSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    spotSvg.innerHTML = `
      <defs>
        <mask id="tr-spot-mask">
          <rect x="0" y="0" width="${W}" height="${H}" fill="white"/>
          ${holes
            .map(
              (h) =>
                `<rect x="${h.x.toFixed(1)}" y="${h.y.toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.h.toFixed(1)}" rx="${h.rx}" fill="black"/>`
            )
            .join('')}
        </mask>
      </defs>
      <rect x="0" y="0" width="${W}" height="${H}" fill="rgba(6, 12, 26, 0.72)" mask="url(#tr-spot-mask)"/>
      ${holes
        .map(
          (h) =>
            `<rect x="${h.x.toFixed(1)}" y="${h.y.toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.h.toFixed(1)}" rx="${h.rx}" fill="none" stroke="#FFE066" stroke-width="3.5" stroke-dasharray="10 7"/>`
        )
        .join('')}
    `;
    ghostStage.innerHTML = handHtml;
  };

  // ---- Tactile Horizontal Thumb Joystick ----
  const updateJoystickFromClientX = (clientX: number) => {
    const rect = joystickTrack.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const maxOffset = Math.max(18, rect.width * 0.5 - 22);
    const raw = (clientX - centerX) / maxOffset;
    const clamped = Math.max(-1, Math.min(1, raw));
    joyThrottle = Math.abs(clamped) < 0.12 ? 0 : clamped;
    joystickKnob.style.transform = `translate(${clamped * maxOffset}px, 0)`;
    joystickTrack.classList.add('is-active');
  };

  const resetJoystick = () => {
    joyPointerId = null;
    joyThrottle = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    joystickTrack.classList.remove('is-active');
  };

  joystickTrack.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audioManager.unlock();
    joyPointerId = e.pointerId;
    joystickTrack.setPointerCapture(e.pointerId);
    updateJoystickFromClientX(e.clientX);
  });
  joystickTrack.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    updateJoystickFromClientX(e.clientX);
  });
  joystickTrack.addEventListener('pointerup', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });
  joystickTrack.addEventListener('pointercancel', (e) => {
    if (e.pointerId === joyPointerId) resetJoystick();
  });

  // ---- Multi-Touch Canvas Gestures (Tank Aim + Aim-Track Relative Drag + Pan + Pinch Zoom) ----
  const activePointers = new Map<number, { x: number; y: number }>();
  let gestureMode: 'none' | 'aim' | 'aim_track' | 'pan' | 'radar' | 'pinch' = 'none';
  let primaryPointerId: number | null = null;
  let lastPanX = 0;
  let lastPanY = 0;
  let panVelXWorld = 0;
  let panVelYWorld = 0;
  let lastPanMoveMs = 0;
  let aimStartMs = 0;
  let preAimAngle = 0;
  let preAimPower = 0.56;
  // Relative aim-track anchor (so grabbing anywhere along the dotted line never jumps!)
  let trackAnchorAngle = 0;
  let trackAnchorPower = 0.56;
  let trackStartVecAngle = 0;
  let trackStartVecDist = 1;
  let pinchStartDist = 1;
  let pinchStartZoom = 1;
  let pinchPrevMidX = 0;
  let pinchPrevMidY = 0;

  let cssW = 800;
  let cssH = 480;
  const resizeCanvas = () => {
    const rect = canvasWrap.getBoundingClientRect();
    cssW = Math.max(240, Math.floor(rect.width));
    cssH = Math.max(180, Math.floor(rect.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const ro = new ResizeObserver(resizeCanvas);
  ro.observe(canvasWrap);
  resizeCanvas();

  const getCanvasLocal = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const applyDirectAimFromScreenPoint = (sx: number, sy: number) => {
    const active = engine.getActiveTank();
    const tankScreen = renderer.worldToScreen(active.x, active.y - 16);
    const dx = sx - tankScreen.x;
    const dy = sy - tankScreen.y;
    const distPx = Math.hypot(dx, dy);
    if (distPx < 8) return;

    const angleRad = Math.atan2(dy, dx);
    const maxDragPx = Math.max(108, Math.min(180, Math.min(cssW, cssH) * 0.42));
    const power = Math.max(0.14, Math.min(1.0, (distPx - 14) / (maxDragPx - 14)));
    engine.setAim(angleRad, power);
    if (isTutorial && tutStep === 3) tutAimed = true;
  };

  const applyRelativeTrackAim = (sx: number, sy: number) => {
    const active = engine.getActiveTank();
    const tankScreen = renderer.worldToScreen(active.x, active.y - 16);
    const dx = sx - tankScreen.x;
    const dy = sy - tankScreen.y;
    const curDist = Math.max(14, Math.hypot(dx, dy));
    const curVecAngle = Math.atan2(dy, dx);

    const dAngle = wrapAngleDelta(curVecAngle - trackStartVecAngle);
    const powerSpanPx = Math.max(130, Math.min(220, Math.min(cssW, cssH) * 0.48));
    const dPower = (curDist - trackStartVecDist) / powerSpanPx;

    engine.setAim(trackAnchorAngle + dAngle, trackAnchorPower + dPower);
    if (isTutorial && tutStep === 3) tutAimed = true;
  };

  const enterPinchMode = () => {
    const pts = Array.from(activePointers.values());
    if (pts.length < 2) return;

    if ((gestureMode === 'aim' || gestureMode === 'aim_track') && performance.now() - aimStartMs < 180) {
      engine.setAim(preAimAngle, preAimPower);
    }

    const [a, b] = pts;
    gestureMode = 'pinch';
    pinchStartDist = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
    const t = renderer.getTransform();
    pinchStartZoom = engine.state.camera.overview ? t.minZoom : engine.state.camera.zoom;
    pinchPrevMidX = (a.x + b.x) * 0.5;
    pinchPrevMidY = (a.y + b.y) * 0.5;
  };

  const onPointerDown = (e: PointerEvent) => {
    audioManager.unlock();
    const pt = getCanvasLocal(e);
    activePointers.set(e.pointerId, pt);
    canvas.setPointerCapture(e.pointerId);

    if (activePointers.size >= 2) {
      enterPinchMode();
      return;
    }

    primaryPointerId = e.pointerId;

    const radarHit = renderer.hitTestMiniRadar(pt.x, pt.y);
    if (radarHit) {
      gestureMode = 'radar';
      engine.panCameraTo(radarHit.worldX);
      if (isTutorial && tutStep === 1) advanceTutorialStep(2);
      return;
    }

    const edgeHit = renderer.hitTestEdgeIndicator(pt.x, pt.y);
    if (edgeHit) {
      audioManager.playTap();
      gestureMode = 'none';
      engine.panCameraTo(edgeHit.worldX, edgeHit.worldY);
      if (isTutorial && tutStep === 1) advanceTutorialStep(2);
      return;
    }

    if (engine.state.turnPhase === 'projectiles_active') {
      if (engine.triggerMidAirAction()) {
        gestureMode = 'none';
        return;
      }
    }

    // Check Aim zones: (1) near tank / aim knob -> direct aim; (2) anywhere along dotted aim trajectory -> smooth relative drag!
    const active = engine.getActiveTank();
    if (engine.state.turnPhase === 'player_aim' && active.controller !== 'ai' && active.alive) {
      const zone = renderer.getAimZoneScreen(active);
      const distTank = Math.hypot(pt.x - zone.tankX, pt.y - zone.tankY);
      const distHandle = Math.hypot(pt.x - zone.handleX, pt.y - zone.handleY);

      if (distTank <= 76 || distHandle <= 50) {
        gestureMode = 'aim';
        aimStartMs = performance.now();
        preAimAngle = active.aimAngleRad;
        preAimPower = active.aimPower;
        applyDirectAimFromScreenPoint(pt.x, pt.y);
        return;
      }

      if (renderer.hitTestAimTrajectory(pt.x, pt.y, 48)) {
        gestureMode = 'aim_track';
        aimStartMs = performance.now();
        preAimAngle = active.aimAngleRad;
        preAimPower = active.aimPower;
        trackAnchorAngle = active.aimAngleRad;
        trackAnchorPower = active.aimPower;
        trackStartVecAngle = Math.atan2(pt.y - zone.tankY, pt.x - zone.tankX);
        trackStartVecDist = Math.max(14, Math.hypot(pt.x - zone.tankX, pt.y - zone.tankY));
        return;
      }
    }

    gestureMode = 'pan';
    lastPanX = pt.x;
    lastPanY = pt.y;
    panVelXWorld = 0;
    panVelYWorld = 0;
    lastPanMoveMs = performance.now();
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    const pt = getCanvasLocal(e);
    activePointers.set(e.pointerId, pt);

    if (gestureMode === 'pinch' && activePointers.size >= 2) {
      const pts = Array.from(activePointers.values());
      const [a, b] = pts;
      const dist = Math.max(12, Math.hypot(b.x - a.x, b.y - a.y));
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      const t = renderer.getTransform();

      const ratio = dist / pinchStartDist;
      engine.setCameraZoom(pinchStartZoom * ratio, t.minZoom, true);

      if (isTutorial && tutStep === 2 && Math.abs(ratio - 1) > 0.14 && !tutZoomed) {
        tutZoomed = true;
        advanceTutorialStep(3);
      }

      const dxMid = midX - pinchPrevMidX;
      const dyMid = midY - pinchPrevMidY;
      pinchPrevMidX = midX;
      pinchPrevMidY = midY;
      if (Math.abs(dxMid) > 0.5 || Math.abs(dyMid) > 0.5) {
        engine.panCameraBy(-dxMid / (t.scale || 1), -dyMid / (t.scale || 1));
      }
      return;
    }

    if (e.pointerId !== primaryPointerId) return;

    if (gestureMode === 'radar') {
      const radarHit = renderer.hitTestMiniRadar(pt.x, Math.min(24, pt.y));
      if (radarHit) engine.panCameraTo(radarHit.worldX);
    } else if (gestureMode === 'aim') {
      applyDirectAimFromScreenPoint(pt.x, pt.y);
    } else if (gestureMode === 'aim_track') {
      applyRelativeTrackAim(pt.x, pt.y);
    } else if (gestureMode === 'pan') {
      const now = performance.now();
      const dtSec = Math.max(0.008, (now - lastPanMoveMs) / 1000);
      const dxScreen = pt.x - lastPanX;
      const dyScreen = pt.y - lastPanY;
      lastPanX = pt.x;
      lastPanY = pt.y;
      lastPanMoveMs = now;

      const scale = renderer.getTransform().scale || 1;
      const dxWorld = -dxScreen / scale;
      const dyWorld = -dyScreen / scale;
      engine.panCameraBy(dxWorld, dyWorld * 0.65);

      if (isTutorial && tutStep === 1) {
        tutPannedDist += Math.abs(dxScreen);
        if (tutPannedDist > 48) {
          advanceTutorialStep(2);
        }
      }

      panVelXWorld = panVelXWorld * 0.4 + (dxWorld / dtSec) * 0.6;
      panVelYWorld = panVelYWorld * 0.4 + ((dyWorld * 0.65) / dtSec) * 0.6;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);

    if (gestureMode === 'pinch') {
      if (activePointers.size === 1) {
        const [remId, remPt] = Array.from(activePointers.entries())[0];
        primaryPointerId = remId;
        gestureMode = 'pan';
        lastPanX = remPt.x;
        lastPanY = remPt.y;
        panVelXWorld = 0;
        panVelYWorld = 0;
        lastPanMoveMs = performance.now();
        return;
      }
      gestureMode = 'none';
      primaryPointerId = null;
      return;
    }

    if (e.pointerId === primaryPointerId) {
      if (gestureMode === 'pan' && performance.now() - lastPanMoveMs < 90) {
        engine.setPanInertia(panVelXWorld, panVelYWorld);
      }
      gestureMode = 'none';
      primaryPointerId = null;
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const t = renderer.getTransform();
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    engine.zoomCameraBy(factor, t.minZoom);
    if (isTutorial && tutStep === 2 && !tutZoomed) {
      tutZoomed = true;
      advanceTutorialStep(3);
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  // ---- HUD & Action Buttons ----
  root.querySelector('[data-action="exit"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToMenu();
  });

  root.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onOpenParentGate();
  });

  const toggleOverview = () => {
    audioManager.playTap();
    engine.setCameraOverview(!engine.state.camera.overview);
    overviewBtn.classList.toggle('is-active', engine.state.camera.overview);
    if (isTutorial && tutStep === 2 && !tutZoomed) {
      tutZoomed = true;
      advanceTutorialStep(3);
    }
  };
  overviewBtn.addEventListener('click', toggleOverview);

  centerBtn.addEventListener('click', () => {
    audioManager.playTap();
    engine.focusActiveTank();
  });

  const toggleFastForward = () => {
    audioManager.playTap();
    engine.setFastForward(!engine.state.fastForward);
    ffBtn.classList.toggle('is-active', engine.state.fastForward);
    ffInlineBtn.classList.toggle('is-active', engine.state.fastForward);
    ffInlineBtn.textContent = engine.state.fastForward ? '⏩ 2×' : '⏩ 1×';
  };
  ffBtn.addEventListener('click', toggleFastForward);
  ffInlineBtn.addEventListener('click', toggleFastForward);

  root.querySelector('[data-action="flip"]')?.addEventListener('click', () => {
    audioManager.playTap();
    engine.flipFacing();
  });

  skipBtn.addEventListener('click', () => {
    audioManager.playTap();
    engine.skipActiveTankTurn();
  });

  fireBtn.addEventListener('click', () => {
    engine.fireActiveTank();
  });

  // Desktop Keyboard Controls
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keyMoveDir = -1;
    else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keyMoveDir = 1;
    else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') engine.nudgeAim(2, 0);
    else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') engine.nudgeAim(-2, 0);
    else if (e.key === 'e' || e.key === 'E') engine.nudgeAim(0, 0.04);
    else if (e.key === 'q' || e.key === 'Q') engine.nudgeAim(0, -0.04);
    else if (e.key === 'c' || e.key === 'C') engine.focusActiveTank();
    else if (e.key === 'f' || e.key === 'F') engine.flipFacing();
    else if (e.key === 'm' || e.key === 'M') toggleOverview();
    else if (e.key === ' ') {
      e.preventDefault();
      if (engine.state.turnPhase === 'projectiles_active') {
        engine.triggerMidAirAction();
      } else {
        engine.fireActiveTank();
      }
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && keyMoveDir === -1) keyMoveDir = 0;
    if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && keyMoveDir === 1) keyMoveDir = 0;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const unsubStore = appStore.subscribe((st) => {
    engine.setEasyAim(st.tankRoyaleSettings.easyAim || isTutorial);
    tankRoyaleMusic.sync();
  });

  // ---- Separated Icon-First Weapon Tray Sync ----
  const syncWeaponDock = () => {
    const active = engine.getActiveTank();
    const isHumanTurn = engine.state.turnPhase === 'player_aim' && active.controller !== 'ai';
    const key = `${active.id}|${active.selectedWeaponId}|${isHumanTurn}|${JSON.stringify(active.cooldowns)}`;
    if (key === lastWeaponKey) return;
    lastWeaponKey = key;

    weaponTray.hidden = !isHumanTurn || isTutorial;
    weaponDock.innerHTML = active.weapons
      .map((wId) => {
        const w = getWeaponDef(wId);
        const cd = active.cooldowns[wId] ?? 0;
        const selected = active.selectedWeaponId === wId;
        const disabled = !isHumanTurn || cd > 0;
        return `
          <button
            type="button"
            class="tr-weapon-chip ${selected ? 'is-selected' : ''} ${w.isSpecial ? 'is-special' : ''} ${cd > 0 ? 'is-cd' : ''}"
            data-weapon="${wId}"
            ${disabled ? 'disabled' : ''}
            aria-label="${w.name}"
            title="${w.name}: ${w.description}"
          >
            <span class="tr-w-emoji">${w.icon}</span>
            ${cd > 0 ? `<span class="tr-w-cd">${cd}</span>` : w.windImmune ? '<span class="tr-w-windproof">⚡</span>' : ''}
          </button>
        `;
      })
      .join('');

    weaponDock.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wId = btn.dataset.weapon as WeaponId;
        if (engine.selectWeapon(wId)) {
          audioManager.playTap();
          syncWeaponDock();
        }
      });
    });
  };

  // ---- HUD Progression Sync ----
  const syncHud = () => {
    const st = engine.state;
    const active = engine.getActiveTank();
    const aliveCount = st.tanks.filter((t) => t.alive).length;
    const livePts = st.hitPoints + st.multiHitBonus + st.koPoints + st.cratePoints;
    const isHumanTurn = st.turnPhase === 'player_aim' && active.controller !== 'ai';
    const { deg } = formatElevationDeg(active.aimAngleRad);

    const camAway =
      !isTutorial &&
      (st.camera.manualPanActive ||
        st.camera.overview ||
        Math.abs(st.camera.x - active.x) > 180);
    centerBtn.hidden = !camAway;

    const hudKey = `${aliveCount}|${st.wind}|${st.turnPhase}|${active.id}|${livePts}|${Math.round(active.fuel)}|${st.playerStreak}|${deg}|${st.camera.overview}`;
    if (hudKey === lastHudKey) return;
    lastHudKey = hudKey;

    alivePill.textContent = isTutorial ? '🎓' : `🚜 ${aliveCount}/${st.tanks.length}`;

    if (st.wind === 0) {
      windPill.textContent = '☀️ 0';
      windPill.className = 'tr-wind-pill is-calm';
    } else {
      const dirArrow = st.wind > 0 ? '▶' : '◀';
      windPill.textContent = `💨 ${dirArrow} ${Math.abs(st.wind)}`;
      windPill.className = `tr-wind-pill ${Math.abs(st.wind) >= 16 ? 'is-strong' : ''}`;
    }

    if (isHumanTurn) {
      turnPill.textContent = st.mode === 'passplay' ? (active.controller === 'player1' ? 'P1' : 'P2') : '🎯';
      turnPill.className = 'tr-turn-pill is-player';
    } else if (active.controller === 'ai') {
      turnPill.textContent = `🤖 ${active.name}`;
      turnPill.className = 'tr-turn-pill is-ai';
    } else {
      turnPill.textContent = '💥';
      turnPill.className = 'tr-turn-pill is-action';
    }

    ptsPill.textContent = isTutorial ? '🪙 +100' : `🪙 +${livePts}`;

    if (st.playerStreak >= 2 && st.mode !== 'passplay' && !isTutorial) {
      const mult = Math.min(3.0, 1 + (st.playerStreak - 1) * 0.5);
      streakToast.hidden = false;
      streakToast.textContent = `🔥 ×${mult.toFixed(1)}`;
    } else {
      streakToast.hidden = true;
    }

    const fuelPct = Math.round((active.fuel / Math.max(1, active.maxFuel)) * 100);
    fuelFill.style.width = `${fuelPct}%`;

    overviewBtn.classList.toggle('is-active', st.camera.overview);

    controlsRow.hidden = !isHumanTurn;
    aiBanner.hidden =
      isHumanTurn ||
      st.turnPhase === 'victory' ||
      st.turnPhase === 'defeat' ||
      st.turnPhase === 'expedition_draft';
    if (!aiBanner.hidden) {
      aiBannerText.textContent =
        active.controller === 'ai'
          ? `🤖 ${active.name}`
          : st.projectiles.some((p) => p.canTapMidAir && !p.hasSplit)
            ? '💥 TAP!'
            : '💥';
    }

    actionZone.classList.toggle('is-tut-mode', isTutorial);
    syncWeaponDock();
  };

  const processEvents = () => {
    const events = engine.consumeEvents();
    for (const ev of events) {
      if (ev.type === 'fire') audioManager.playCannonFire(ev.style);
      else if (ev.type === 'explosion') audioManager.playExplosion(ev.scale);
      else if (ev.type === 'hit') {
        audioManager.playTankHit(ev.isDirect);
        if (ev.streak >= 2) audioManager.playComboChime(ev.streak);
      } else if (ev.type === 'bounce') audioManager.playBounceBoing();
      else if (ev.type === 'frost') audioManager.playFrostShatter();
      else if (ev.type === 'shield') audioManager.playShieldUp();
      else if (ev.type === 'crate_pickup') audioManager.playCrateLand();
      else if (ev.type === 'ko') audioManager.playExplosion(1.5);
      else if (ev.type === 'victory') audioManager.playVictory();
      else if (ev.type === 'defeat') audioManager.playExplosion(1.2);
    }
  };

  // ---- Expedition 3-Card Draft & Match Result Overlays ----
  const showExpeditionDraftOverlay = () => {
    overlayShown = 'draft';
    const sb = engine.state.scoreBreakdown!;
    const wave = engine.state.expeditionBuffs?.wave ?? 1;
    const totalRunPts = (engine.state.expeditionBuffs?.accumulatedPoints ?? 0) + sb.totalPoints;

    overlaySlot.innerHTML = `
      <div class="tr-result-backdrop">
        <div class="tr-result-card tr-draft-card">
          <div class="tr-result-badge">🔥 WAVE ${wave} ✓</div>
          <div class="tr-draft-sub">🪙 +${sb.totalPoints} · Total <strong>${totalRunPts}</strong></div>
          <div class="tr-draft-grid">
            ${engine.state.draftCards
              .map(
                (card) => `
              <button type="button" class="tr-draft-btn" data-card="${card.id}" style="--card-accent: ${card.accent}">
                <span class="tr-draft-icon">${card.icon}</span>
                <span class="tr-draft-name">${card.name}</span>
                <span class="tr-draft-desc">${card.description}</span>
              </button>
            `
              )
              .join('')}
          </div>
          <button type="button" class="tr-secondary-btn" data-action="bank-quit">🪙 Save & Map</button>
        </div>
      </div>
    `;

    overlaySlot.querySelectorAll<HTMLButtonElement>('[data-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playStar(1);
        const cardId = btn.dataset.card as ExpeditionCardKind;
        onStartNextBattle(engine.buildNextExpeditionWaveConfig(cardId));
      });
    });

    overlaySlot.querySelector('[data-action="bank-quit"]')?.addEventListener('click', () => {
      audioManager.playTap();
      if (!resultRecorded) {
        resultRecorded = true;
        const exp = engine.state.expeditionBuffs;
        appStore.recordTankRoyaleExpedition(
          profileId,
          exp?.wave ?? 1,
          (exp?.accumulatedPoints ?? 0) + sb.totalPoints,
          (exp?.accumulatedKos ?? 0) + sb.enemiesEliminated
        );
      }
      onBackToMenu();
    });
  };

  const showMatchResultOverlay = () => {
    overlayShown = 'end';
    if (spotLayer) spotLayer.hidden = true;
    const st = engine.state;
    const sb = st.scoreBreakdown!;
    const won = st.turnPhase === 'victory';

    if (isTutorial) {
      let rewarded = false;
      if (!resultRecorded) {
        resultRecorded = true;
        rewarded = appStore.completeTankRoyaleTutorial(profileId, 100).rewarded;
      }
      overlaySlot.innerHTML = `
        <div class="tr-result-backdrop">
          <div class="tr-result-card is-win">
            <div class="tr-result-badge">🎓 🎉</div>
            <div class="tr-result-stars">★★★</div>
            <div class="tr-tut-reward-pill">🪙 ${rewarded ? '+100' : '✓'}</div>
            <div class="tr-result-actions">
              <button type="button" class="tr-primary-btn" data-action="go-stage1">▶ 1</button>
              <button type="button" class="tr-secondary-btn" data-action="garage">🚜</button>
              <button type="button" class="tr-secondary-btn" data-action="menu">🗺️</button>
            </div>
          </div>
        </div>
      `;
      overlaySlot.querySelector('[data-action="go-stage1"]')?.addEventListener('click', skipTutorialToStage1);
      overlaySlot.querySelector('[data-action="garage"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onOpenGarage();
      });
      overlaySlot.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onBackToMenu();
      });
      return;
    }

    if (!resultRecorded && st.mode !== 'passplay') {
      resultRecorded = true;
      if (st.mode === 'expedition') {
        const exp = st.expeditionBuffs;
        appStore.recordTankRoyaleExpedition(
          profileId,
          Math.max(1, (exp?.wave ?? 1) - (won ? 0 : 1)),
          (exp?.accumulatedPoints ?? 0) + sb.totalPoints,
          (exp?.accumulatedKos ?? 0) + sb.enemiesEliminated
        );
      } else {
        appStore.recordTankRoyaleMatch(profileId, {
          stageId: st.stageId,
          won,
          pointsEarned: sb.totalPoints,
          starsEarned: sb.starsEarned,
          kos: sb.enemiesEliminated,
          totalStages: CAMPAIGN_STAGES.length,
        });
      }
    }

    const nextStage =
      won && st.mode === 'campaign' && st.stageId && st.stageId < CAMPAIGN_STAGES.length
        ? CAMPAIGN_STAGES.find((s) => s.id === st.stageId! + 1) ?? null
        : null;

    if (st.mode === 'passplay') {
      const winnerLabel = st.winnerController === 'player1' ? '🏆 P1' : '🏆 P2';
      overlaySlot.innerHTML = `
        <div class="tr-result-backdrop">
          <div class="tr-result-card is-win">
            <div class="tr-result-badge">${winnerLabel}</div>
            <div class="tr-result-actions">
              <button type="button" class="tr-primary-btn" data-action="rematch">🔄</button>
              <button type="button" class="tr-secondary-btn" data-action="menu">🗺️</button>
            </div>
          </div>
        </div>
      `;
      overlaySlot.querySelector('[data-action="rematch"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onStartNextBattle({ ...config, seed: config.seed + 13 });
      });
      overlaySlot.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onBackToMenu();
      });
      return;
    }

    const displayTotal =
      st.mode === 'expedition'
        ? (st.expeditionBuffs?.accumulatedPoints ?? 0) + sb.totalPoints
        : sb.totalPoints;

    const winBonusSum =
      sb.chapterWinBonus + sb.crowdWinBonus + sb.starWinBonus + sb.sharpshooterBonus;

    overlaySlot.innerHTML = `
      <div class="tr-result-backdrop">
        <div class="tr-result-card ${won ? 'is-win' : 'is-loss'}">
          <div class="tr-result-badge">
            ${won ? '🏆 VICTORY!' : st.mode === 'expedition' ? `🔥 WAVE ${st.expeditionBuffs?.wave ?? 1}` : '💥 TRY AGAIN!'}
          </div>
          ${
            won && st.mode === 'campaign'
              ? `<div class="tr-result-stars">${'★'.repeat(sb.starsEarned)}${'☆'.repeat(3 - sb.starsEarned)}</div>`
              : ''
          }

          <div class="tr-score-table">
            <div class="tr-score-row"><span>🎯 Hits (${sb.directHits} Direct · ×${Math.min(3, 1 + Math.max(0, sb.maxStreak - 1) * 0.5).toFixed(1)})</span><strong>+${sb.hitPoints}</strong></div>
            ${sb.multiHitBonus > 0 ? `<div class="tr-score-row"><span>🔥 Multi-Hit</span><strong>+${sb.multiHitBonus}</strong></div>` : ''}
            ${sb.koPoints > 0 ? `<div class="tr-score-row"><span>💥 KO ×${sb.enemiesEliminated}</span><strong>+${sb.koPoints}</strong></div>` : ''}
            ${sb.cratePoints > 0 ? `<div class="tr-score-row"><span>📦 Crates</span><strong>+${sb.cratePoints}</strong></div>` : ''}
            ${winBonusSum > 0 ? `<div class="tr-score-row is-highlight"><span>🏆 Win Bonus</span><strong>+${winBonusSum}</strong></div>` : ''}
            <div class="tr-score-total"><span>🪙 TOTAL</span><strong>+${displayTotal}</strong></div>
          </div>

          <div class="tr-result-actions">
            ${nextStage ? `<button type="button" class="tr-primary-btn" data-action="next">▶ ${nextStage.id}</button>` : ''}
            <button type="button" class="${nextStage ? 'tr-secondary-btn' : 'tr-primary-btn'}" data-action="replay">🔄</button>
            <button type="button" class="tr-secondary-btn" data-action="garage">🚜</button>
            <button type="button" class="tr-secondary-btn" data-action="menu">🗺️</button>
          </div>
        </div>
      </div>
    `;

    overlaySlot.querySelector('[data-action="next"]')?.addEventListener('click', () => {
      if (!nextStage) return;
      audioManager.playTap();
      const latestProgress = appStore.getProfile(profileId).tankRoyale;
      onStartNextBattle({
        mode: 'campaign',
        biomeId: nextStage.biomeId,
        alliance: nextStage.alliance,
        stageId: nextStage.id,
        stageName: `${nextStage.id} · ${nextStage.name}`,
        enemyCount: nextStage.enemyCount,
        enemyTier: nextStage.enemyTier,
        aiAccuracy: nextStage.aiAccuracy,
        bossTankId: nextStage.bossTankId,
        seed: nextStage.seed + Math.floor(Math.random() * 17),
        progress: latestProgress,
        easyAim: appStore.getState().tankRoyaleSettings.easyAim,
      });
    });

    overlaySlot.querySelector('[data-action="replay"]')?.addEventListener('click', () => {
      audioManager.playTap();
      const latestProgress = appStore.getProfile(profileId).tankRoyale;
      onStartNextBattle({
        ...config,
        seed: config.seed + Math.floor(Math.random() * 100) + 1,
        progress: latestProgress,
        easyAim: appStore.getState().tankRoyaleSettings.easyAim,
        expeditionBuffs:
          config.mode === 'expedition'
            ? {
                wave: 1,
                carriedHpRatio: 1,
                bonusDamageMult: 1,
                bonusMaxHp: 0,
                bonusPointsMult: 1,
                bonusFuel: 0,
                accumulatedPoints: 0,
                accumulatedKos: 0,
              }
            : undefined,
      });
    });

    overlaySlot.querySelector('[data-action="garage"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenGarage();
    });

    overlaySlot.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMenu();
    });
  };

  // ---- Main RAF Loop ----
  const tick = (now: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const throttle = Math.abs(joyThrottle) > 0.05 ? joyThrottle : keyMoveDir;
    if (Math.abs(throttle) > 0.05 && engine.state.turnPhase === 'player_aim') {
      const p1 = engine.getPlayerTank();
      const prevX = p1.x;
      engine.moveActiveTank(throttle, dt);
      if (isTutorial && tutStep === 0) {
        tutMovedDist += Math.abs(p1.x - prevX);
        if (tutMovedDist > 34) {
          advanceTutorialStep(1);
        }
      }
    }

    engine.step(dt);
    processEvents();
    syncHud();

    if (engine.state.turnPhase === 'expedition_draft' && overlayShown !== 'draft') {
      showExpeditionDraftOverlay();
    } else if (
      (engine.state.turnPhase === 'victory' || engine.state.turnPhase === 'defeat') &&
      overlayShown !== 'end'
    ) {
      showMatchResultOverlay();
    }

    renderer.render(ctx, engine, cssW, cssH, gestureMode === 'aim' || gestureMode === 'aim_track');
    renderTutorialSpotlight();
    rafId = window.requestAnimationFrame(tick);
  };

  syncHud();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    ro.disconnect();
    unsubStore();
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    canvas.removeEventListener('wheel', onWheel);
    tankRoyaleMusic.stop();
  };
}
