import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { getWeaponDef } from './catalog';
import { CAMPAIGN_STAGES } from './chapters';
import { holdFocus } from './dialog';
import { TankRoyaleEngine, formatElevationDeg } from './engine';
import {
  CONTROL_ICONS,
  EXPEDITION_CARD_ICONS,
  OBJECT_ICONS,
  WEAPON_ICONS,
} from './icons';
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

const STARS = [1, 2, 3] as const;

const JOYSTICK_KNOB_SVG = `<svg viewBox="0 0 36 36" aria-hidden="true">
  <circle cx="18" cy="18" r="15" fill="#E07B1F" stroke="#242818" stroke-width="2.6"/>
  <circle cx="18" cy="18" r="11" fill="#F2B33D" stroke="#9E4E0A" stroke-width="1.6"/>
  <path d="M11 18 L15.5 14 V22 Z M25 18 L20.5 14 V22 Z" fill="#241503"/>
</svg>`;

const PAN_ARROWS_SVG = `<svg viewBox="0 0 112 24" aria-hidden="true">
  <path d="M22 12 H90" stroke="#FFA24D" stroke-width="4" stroke-dasharray="8 6" stroke-linecap="round"/>
  <polygon points="6,12 20,4 20,20" fill="#FFA24D" stroke="#242818" stroke-width="2" stroke-linejoin="round"/>
  <polygon points="106,12 92,4 92,20" fill="#FFA24D" stroke="#242818" stroke-width="2" stroke-linejoin="round"/>
</svg>`;

type TutorialStepId = 0 | 1 | 2 | 3; // 0: Joystick, 1: Pan, 2: Pinch Zoom, 3: Aim Track + Fire

function wrapAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function starRowHtml(earned: number): string {
  return STARS.map(
    (n) =>
      `<span class="tr-result-star">${earned >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
  ).join('');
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
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  tankRoyaleMusic.start(config.biomeId);

  const root = document.createElement('div');
  root.className = `tr-root tr-battle ${isTutorial ? 'is-tutorial-mode' : ''}`;
  container.innerHTML = '';
  container.appendChild(root);

  root.innerHTML = `
    <header class="tr-hud-top">
      <div class="tr-hud-nav-left">
        <button class="tr-btn tr-hud-btn" type="button" data-action="exit" aria-label="Back to menu">
          ${CONTROL_ICONS.back}
        </button>
      </div>

      <div class="tr-hud-gauges" aria-label="Battle status">
        <div class="tr-gauge" data-el="alive-pill"></div>
        <div class="tr-gauge tr-gauge-coins" data-el="pts-pill"></div>
        <div class="tr-gauge tr-wind-gauge" data-el="wind-pill"></div>
        <div class="tr-gauge tr-turn-gauge" data-el="turn-pill"></div>
      </div>

      <div class="tr-hud-nav-right">
        <button class="tr-btn tr-hud-btn" type="button" data-action="overview" aria-label="Map overview" aria-pressed="false">
          ${CONTROL_ICONS.radar}
        </button>
        <button class="tr-btn tr-hud-btn" type="button" data-action="ff" aria-label="Fast forward" aria-pressed="false">
          ${CONTROL_ICONS.fastForward}
        </button>
        <button class="tr-btn tr-hud-btn" type="button" data-action="sound" aria-label="Sound"></button>
        <button class="tr-btn tr-hud-btn" type="button" data-action="settings" aria-label="Parent settings">
          ${CONTROL_ICONS.gear}
        </button>
      </div>
    </header>

    <div class="tr-canvas-wrap">
      <canvas class="tr-canvas" aria-label="Tank battlefield"></canvas>
      <div class="tr-streak-toast" data-el="streak-toast" hidden></div>
      <button class="tr-btn tr-center-btn" type="button" data-action="center-me" aria-label="Center on tank" hidden>
        ${CONTROL_ICONS.center}
      </button>

      <div class="tr-weapon-tray" data-el="weapon-tray">
        <div class="tr-weapon-dock" data-el="weapon-dock" role="group" aria-label="Weapons"></div>
      </div>
    </div>

    <div class="tr-controls-dock">
      <div class="tr-controls-row" data-el="controls-row">
        <div class="tr-joystick-zone" data-el="joystick-zone">
          <div
            class="tr-joystick-track"
            data-el="joystick-track"
            role="slider"
            tabindex="0"
            aria-label="Move tank"
            aria-valuemin="-1"
            aria-valuemax="1"
            aria-valuenow="0"
          >
            <span class="tr-joy-chev left" aria-hidden="true">${CONTROL_ICONS.chevronLeft}</span>
            <span class="tr-joy-chev right" aria-hidden="true">${CONTROL_ICONS.chevronRight}</span>
            <div class="tr-joystick-knob" data-el="joystick-knob">${JOYSTICK_KNOB_SVG}</div>
          </div>
          <div class="tr-fuel-strip">
            <span class="tr-ico-xs" aria-hidden="true">${OBJECT_ICONS.fuel}</span>
            <div class="tr-fuel-bar" aria-hidden="true"><div class="tr-fuel-fill" data-el="fuel-fill"></div></div>
          </div>
        </div>

        <div class="tr-action-zone" data-el="action-zone">
          <button class="tr-btn tr-ctl-btn tr-flip-btn" type="button" data-action="flip" aria-label="Flip direction">
            ${CONTROL_ICONS.flip}
          </button>
          <button class="tr-btn tr-ctl-btn tr-skip-btn" type="button" data-action="skip" aria-label="Guard and skip turn">
            ${OBJECT_ICONS.shield}
          </button>
          <button class="tr-fire-btn" type="button" data-action="fire" aria-label="Fire">
            ${OBJECT_ICONS.fireBlast}
          </button>
        </div>
      </div>

      <div class="tr-ai-banner" data-el="ai-banner" hidden>
        <span class="tr-ai-banner-text" data-el="ai-banner-text"></span>
        <button class="tr-btn tr-btn-label tr-ff-inline" type="button" data-action="ff-inline" aria-label="Toggle fast forward">
          <span class="tr-ico-xs">${CONTROL_ICONS.fastForward}</span>
          <span data-el="ff-inline-label">2x</span>
        </button>
      </div>
    </div>

    ${
      isTutorial
        ? `<div class="tr-spot-layer" data-el="spot-layer">
            <svg class="tr-spot-svg" data-el="spot-svg" aria-hidden="true"></svg>
            <div class="tr-ghost-stage" data-el="ghost-stage" aria-hidden="true"></div>
            <div class="tr-spot-bar">
              <div class="tr-spot-dots" data-el="spot-dots" aria-hidden="true">
                <span class="is-active"></span><span></span><span></span><span></span>
              </div>
              <button type="button" class="tr-btn tr-spot-btn tr-btn-main" data-action="tut-next" aria-label="Next step">
                ${CONTROL_ICONS.next}
              </button>
              <button type="button" class="tr-btn tr-spot-btn" data-action="tut-skip" aria-label="Skip tutorial">
                ${CONTROL_ICONS.skip}
              </button>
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
  const ffInlineLabel = root.querySelector<HTMLElement>('[data-el="ff-inline-label"]')!;
  const soundBtn = root.querySelector<HTMLButtonElement>('[data-action="sound"]')!;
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
  let releaseDialog: (() => void) | null = null;
  let lastHudKey = '';
  let lastWeaponKey = '';
  let rafId = 0;
  let lastTime = performance.now();
  let disposed = false;

  // Zero-Text 4-Step Spotlight Tutorial state
  let tutStep: TutorialStepId = 0;
  let tutMovedDist = 0;
  let tutPannedDist = 0;
  let tutZoomed = false;
  let tutAimed = false;

  renderer.setDark(getTheme() === 'dark');
  const unsubTheme = subscribeTheme((mode) => {
    renderer.setDark(mode === 'dark');
  });

  const syncSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  syncSound();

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

  /** Renders live SVG mask spotlight cutouts + custom SVG ghost hand (zero text, zero emojis). */
  const renderTutorialSpotlight = () => {
    if (!isTutorial || !spotLayer || !spotSvg || !ghostStage) return;
    const hideSpot = overlayShown !== 'none' || engine.state.turnPhase !== 'player_aim';
    spotLayer.hidden = hideSpot;
    if (hideSpot) return;

    const rootRect = root.getBoundingClientRect();
    const cwRect = canvasWrap.getBoundingClientRect();
    const W = Math.max(1, Math.round(rootRect.width));
    const H = Math.max(1, Math.round(rootRect.height));
    const calm = motionQuery.matches;
    const t = calm ? 0 : engine.state.time;

    const holes: Array<{ x: number; y: number; w: number; h: number; rx: number }> = [];
    let handHtml = '';

    const toRootRect = (domRect: DOMRect, pad = 10, rx = 18) => ({
      x: domRect.left - rootRect.left - pad,
      y: domRect.top - rootRect.top - pad,
      w: domRect.width + pad * 2,
      h: domRect.height + pad * 2,
      rx,
    });

    if (tutStep === 0) {
      const jr = toRootRect(joystickZone.getBoundingClientRect(), 10, 20);
      holes.push(jr);
      const slide = calm ? 22 : Math.sin(t * 3.4) * 34;
      const hx = jr.x + jr.w * 0.5 + slide;
      const hy = jr.y + 34;
      handHtml = `
        <div class="tr-ghost-trail" style="left:${jr.x + jr.w * 0.5 - 38}px; top:${hy - 2}px; width:76px;"></div>
        <div class="tr-ghost-hand" style="left:${hx}px; top:${hy}px;">${OBJECT_ICONS.hand}</div>
      `;
    } else if (tutStep === 1) {
      const radar = renderer.getMiniRadarRect();
      if (radar) {
        holes.push({
          x: cwRect.left - rootRect.left + radar.x - 10,
          y: cwRect.top - rootRect.top + radar.y - 6,
          w: radar.w + 20,
          h: radar.h + 12,
          rx: 14,
        });
      }
      const panBoxW = Math.min(W * 0.82, 340);
      const panBoxH = Math.min(cwRect.height * 0.42, 160);
      const panX = (W - panBoxW) * 0.5;
      const panY = cwRect.top - rootRect.top + 52;
      holes.push({ x: panX, y: panY, w: panBoxW, h: panBoxH, rx: 22 });

      const slide = calm ? 0 : Math.sin(t * 2.8) * (panBoxW * 0.28);
      const cx = panX + panBoxW * 0.5;
      const cy = panY + panBoxH * 0.54;
      handHtml = `
        <div class="tr-ghost-arrows" style="left:${cx}px; top:${cy - 28}px;">${PAN_ARROWS_SVG}</div>
        <div class="tr-ghost-hand" style="left:${cx + slide}px; top:${cy}px;">${OBJECT_ICONS.hand}</div>
      `;
    } else if (tutStep === 2) {
      const ov = toRootRect(overviewBtn.getBoundingClientRect(), 6, 14);
      holes.push(ov);
      const boxW = Math.min(W * 0.78, 320);
      const boxH = Math.min(cwRect.height * 0.48, 200);
      const bx = (W - boxW) * 0.5;
      const by = cwRect.top - rootRect.top + (cwRect.height - boxH) * 0.46;
      holes.push({ x: bx, y: by, w: boxW, h: boxH, rx: 22 });

      const spread = calm ? 42 : 24 + (0.5 + 0.5 * Math.sin(t * 3.0)) * 38;
      const cx = bx + boxW * 0.5;
      const cy = by + boxH * 0.5;
      handHtml = `
        <div class="tr-pinch-ring" style="left:${cx}px; top:${cy}px; width:${spread * 2}px; height:${spread * 2}px;"></div>
        <div class="tr-ghost-hand tr-pinch-f1" style="left:${cx - spread * 0.72}px; top:${cy + spread * 0.52}px;">${OBJECT_ICONS.hand}</div>
        <div class="tr-ghost-hand tr-pinch-f2" style="left:${cx + spread * 0.72}px; top:${cy - spread * 0.52}px;">${OBJECT_ICONS.hand}</div>
      `;
    } else {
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
        rx: 22,
      });

      const fr = toRootRect(fireBtn.getBoundingClientRect(), 10, 44);
      holes.push(fr);

      if (!tutAimed) {
        const midPt = arcPts[Math.min(arcPts.length - 1, 5)] ?? {
          x: zone.handleX,
          y: zone.handleY,
        };
        const swayY = calm ? 0 : Math.sin(t * 3.2) * 26;
        const swayX = calm ? 0 : Math.cos(t * 3.2) * 16;
        handHtml = `
          <div class="tr-ghost-hand" style="left:${canvasOffX + midPt.x + swayX}px; top:${canvasOffY + midPt.y + swayY}px;">${OBJECT_ICONS.hand}</div>
        `;
      } else {
        const tapBounce = calm ? 0 : Math.abs(Math.sin(t * 6.0)) * -12;
        handHtml = `
          <div class="tr-ghost-hand" style="left:${fr.x + fr.w * 0.5}px; top:${fr.y + fr.h * 0.55 + tapBounce}px;">${OBJECT_ICONS.hand}</div>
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
      <rect x="0" y="0" width="${W}" height="${H}" fill="rgba(22, 25, 16, 0.72)" mask="url(#tr-spot-mask)"/>
      ${holes
        .map(
          (h) =>
            `<rect x="${h.x.toFixed(1)}" y="${h.y.toFixed(1)}" width="${h.w.toFixed(1)}" height="${h.h.toFixed(1)}" rx="${h.rx}" fill="none" stroke="#FFA24D" stroke-width="3.5" stroke-dasharray="10 7"/>`
        )
        .join('')}
    `;
    ghostStage.innerHTML = handHtml;
  };

  // ---- Tactile Horizontal Thumb Joystick ----
  const updateJoystickFromClientX = (clientX: number) => {
    const rect = joystickTrack.getBoundingClientRect();
    const centerX = rect.left + rect.width * 0.5;
    const maxOffset = Math.max(18, rect.width * 0.5 - 24);
    const raw = (clientX - centerX) / maxOffset;
    const clamped = Math.max(-1, Math.min(1, raw));
    joyThrottle = Math.abs(clamped) < 0.12 ? 0 : clamped;
    joystickKnob.style.transform = `translate(${clamped * maxOffset}px, 0)`;
    joystickTrack.setAttribute('aria-valuenow', joyThrottle.toFixed(2));
    joystickTrack.classList.add('is-active');
  };

  const resetJoystick = () => {
    joyPointerId = null;
    joyThrottle = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
    joystickTrack.setAttribute('aria-valuenow', '0');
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

  // ---- Multi-Touch Canvas Gestures ----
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

    if (
      (gestureMode === 'aim' || gestureMode === 'aim_track') &&
      performance.now() - aimStartMs < 180
    ) {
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

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    tankRoyaleMusic.sync();
    syncSound();
    if (!muted) audioManager.playTap();
  });

  root.querySelector('[data-action="settings"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onOpenParentGate();
  });

  const toggleOverview = () => {
    audioManager.playTap();
    engine.setCameraOverview(!engine.state.camera.overview);
    overviewBtn.classList.toggle('is-active', engine.state.camera.overview);
    overviewBtn.setAttribute('aria-pressed', String(engine.state.camera.overview));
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
    ffBtn.setAttribute('aria-pressed', String(engine.state.fastForward));
    ffInlineBtn.classList.toggle('is-active', engine.state.fastForward);
    ffInlineLabel.textContent = engine.state.fastForward ? '2x' : '1x';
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

  // Desktop Keyboard Controls (disabled while modal dialog is open)
  const onKeyDown = (e: KeyboardEvent) => {
    if (document.querySelector('.modal-backdrop')) return;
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
      if (e.target instanceof HTMLButtonElement && e.target !== fireBtn) return;
      e.preventDefault();
      if (engine.state.turnPhase === 'projectiles_active') {
        engine.triggerMidAirAction();
      } else {
        engine.fireActiveTank();
      }
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if ((e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') && keyMoveDir === -1)
      keyMoveDir = 0;
    if ((e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') && keyMoveDir === 1)
      keyMoveDir = 0;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const unsubStore = appStore.subscribe((st) => {
    engine.setEasyAim(st.tankRoyaleSettings.easyAim || isTutorial);
    tankRoyaleMusic.sync();
    syncSound();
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
            aria-label="${w.name}${cd > 0 ? `, ready in ${cd} turns` : ''}"
            aria-pressed="${selected}"
            title="${w.name}: ${w.description}"
          >
            <span class="tr-w-art">${WEAPON_ICONS[wId]}</span>
            ${
              cd > 0
                ? `<span class="tr-w-cd">${cd}</span>`
                : w.windImmune
                  ? `<span class="tr-w-windproof">${OBJECT_ICONS.windProof}</span>`
                  : ''
            }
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

    if (isTutorial) {
      alivePill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.tutorial}</span><span>Drill</span>`;
    } else {
      alivePill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.tank}</span><span>${aliveCount}/${st.tanks.length}</span>`;
    }

    if (st.wind === 0) {
      windPill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.windCalm}</span><span>0</span>`;
      windPill.className = 'tr-gauge tr-wind-gauge is-calm';
      windPill.setAttribute('aria-label', 'Calm wind');
    } else {
      const dirIcon = st.wind > 0 ? CONTROL_ICONS.chevronRight : CONTROL_ICONS.chevronLeft;
      const dirWord = st.wind > 0 ? 'right' : 'left';
      windPill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.windVane}</span><span class="tr-ico-tiny">${dirIcon}</span><span>${Math.abs(st.wind)}</span>`;
      windPill.className = `tr-gauge tr-wind-gauge ${Math.abs(st.wind) >= 16 ? 'is-strong' : ''}`;
      windPill.setAttribute('aria-label', `Wind ${Math.abs(st.wind)} ${dirWord}`);
    }

    if (isHumanTurn) {
      turnPill.innerHTML =
        st.mode === 'passplay'
          ? `<span>${active.controller === 'player1' ? 'P1' : 'P2'}</span>`
          : `<span class="tr-ico-xs">${OBJECT_ICONS.target}</span>`;
      turnPill.className = 'tr-gauge tr-turn-gauge is-player';
    } else if (active.controller === 'ai') {
      turnPill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.bot}</span><span>${active.name}</span>`;
      turnPill.className = 'tr-gauge tr-turn-gauge is-ai';
    } else {
      turnPill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.skirmish}</span>`;
      turnPill.className = 'tr-gauge tr-turn-gauge is-action';
    }

    ptsPill.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.coin}</span><span>${isTutorial ? '+100' : `+${livePts}`}</span>`;

    if (st.playerStreak >= 2 && st.mode !== 'passplay' && !isTutorial) {
      const mult = Math.min(3.0, 1 + (st.playerStreak - 1) * 0.5);
      streakToast.hidden = false;
      streakToast.innerHTML = `<span class="tr-ico-xs">${OBJECT_ICONS.expedition}</span><span>x${mult.toFixed(1)}</span>`;
    } else {
      streakToast.hidden = true;
    }

    const fuelPct = Math.round((active.fuel / Math.max(1, active.maxFuel)) * 100);
    fuelFill.style.width = `${fuelPct}%`;

    overviewBtn.classList.toggle('is-active', st.camera.overview);
    overviewBtn.setAttribute('aria-pressed', String(st.camera.overview));

    controlsRow.hidden = !isHumanTurn;
    aiBanner.hidden =
      isHumanTurn ||
      st.turnPhase === 'victory' ||
      st.turnPhase === 'defeat' ||
      st.turnPhase === 'expedition_draft';
    if (!aiBanner.hidden) {
      if (active.controller === 'ai') {
        aiBannerText.innerHTML = `<span class="tr-ico-sm">${OBJECT_ICONS.bot}</span><span>${active.name}</span>`;
      } else if (st.projectiles.some((p) => p.canTapMidAir && !p.hasSplit)) {
        aiBannerText.innerHTML = `<span class="tr-ico-sm">${OBJECT_ICONS.skirmish}</span><span>Tap to split</span>`;
      } else {
        aiBannerText.innerHTML = `<span class="tr-ico-sm">${OBJECT_ICONS.skirmish}</span>`;
      }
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

  const mountDialogFocus = (onEscape: () => void) => {
    releaseDialog?.();
    const dlg = overlaySlot.querySelector<HTMLElement>('.tr-dialog');
    if (dlg) {
      releaseDialog = holdFocus(dlg, onEscape);
    }
  };

  // ---- Expedition 3-Card Draft Overlay ----
  const showExpeditionDraftOverlay = () => {
    overlayShown = 'draft';
    const sb = engine.state.scoreBreakdown!;
    const wave = engine.state.expeditionBuffs?.wave ?? 1;
    const totalRunPts = (engine.state.expeditionBuffs?.accumulatedPoints ?? 0) + sb.totalPoints;

    const bankAndQuit = () => {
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
    };

    overlaySlot.innerHTML = `
      <div class="modal-backdrop tr-root tr-scrim">
        <div class="tr-dialog tr-result-card tr-draft-card" role="dialog" aria-modal="true" aria-labelledby="tr-draft-title" tabindex="-1">
          <div class="tr-result-head">
            <span class="tr-ico-lg">${OBJECT_ICONS.expedition}</span>
            <h2 id="tr-draft-title">Wave ${wave} Clear</h2>
          </div>
          <div class="tr-draft-sub">
            <span class="tr-ico-xs">${OBJECT_ICONS.coin}</span>
            <span>+${sb.totalPoints}</span>
            <span class="tr-dot-sep">·</span>
            <strong>${totalRunPts}</strong>
          </div>
          <div class="tr-draft-grid">
            ${engine.state.draftCards
              .map(
                (card) => `
                  <button type="button" class="tr-draft-btn" data-card="${card.id}">
                    <span class="tr-draft-icon">${EXPEDITION_CARD_ICONS[card.id]}</span>
                    <span class="tr-draft-name">${card.name}</span>
                    <span class="tr-draft-desc">${card.description}</span>
                  </button>
                `
              )
              .join('')}
          </div>
          <button type="button" class="tr-btn tr-btn-label tr-draft-quit" data-action="bank-quit">
            <span class="tr-ico-xs">${OBJECT_ICONS.coin}</span>
            <span>Save & Map</span>
          </button>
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

    overlaySlot.querySelector('[data-action="bank-quit"]')?.addEventListener('click', bankAndQuit);
    mountDialogFocus(bankAndQuit);
  };

  // ---- Victory / Defeat Summary Overlay ----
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
        <div class="modal-backdrop tr-root tr-scrim">
          <div class="tr-dialog tr-result-card is-win" role="dialog" aria-modal="true" aria-labelledby="tr-res-title" tabindex="-1">
            <div class="tr-result-head">
              <span class="tr-ico-lg">${OBJECT_ICONS.tutorial}</span>
              <h2 id="tr-res-title">Ready</h2>
            </div>
            <div class="tr-result-stars" aria-hidden="true">${starRowHtml(3)}</div>
            <div class="tr-reward-plate">
              <span class="tr-ico-sm">${OBJECT_ICONS.coin}</span>
              <strong>${rewarded ? '+100' : 'Done'}</strong>
            </div>
            <div class="tr-result-actions">
              <button type="button" class="tr-btn tr-btn-big" data-action="menu" aria-label="Menu">
                ${CONTROL_ICONS.map}
              </button>
              <button type="button" class="tr-btn tr-btn-big" data-action="garage" aria-label="Garage">
                ${OBJECT_ICONS.tank}
              </button>
              <button type="button" class="tr-btn tr-btn-big tr-btn-main" data-action="go-stage1" aria-label="Play Stage 1">
                ${CONTROL_ICONS.play}
              </button>
            </div>
          </div>
        </div>
      `;
      overlaySlot
        .querySelector('[data-action="go-stage1"]')
        ?.addEventListener('click', skipTutorialToStage1);
      overlaySlot.querySelector('[data-action="garage"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onOpenGarage();
      });
      overlaySlot.querySelector('[data-action="menu"]')?.addEventListener('click', () => {
        audioManager.playTap();
        onBackToMenu();
      });
      mountDialogFocus(() => {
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
        ? (CAMPAIGN_STAGES.find((s) => s.id === st.stageId! + 1) ?? null)
        : null;

    if (st.mode === 'passplay') {
      const winnerLabel = st.winnerController === 'player1' ? 'P1 Wins' : 'P2 Wins';
      overlaySlot.innerHTML = `
        <div class="modal-backdrop tr-root tr-scrim">
          <div class="tr-dialog tr-result-card is-win" role="dialog" aria-modal="true" aria-labelledby="tr-res-title" tabindex="-1">
            <div class="tr-result-head">
              <span class="tr-ico-lg">${OBJECT_ICONS.trophy}</span>
              <h2 id="tr-res-title">${winnerLabel}</h2>
            </div>
            <div class="tr-result-actions">
              <button type="button" class="tr-btn tr-btn-big" data-action="menu" aria-label="Menu">
                ${CONTROL_ICONS.map}
              </button>
              <button type="button" class="tr-btn tr-btn-big tr-btn-main" data-action="rematch" aria-label="Play again">
                ${CONTROL_ICONS.replay}
              </button>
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
      mountDialogFocus(() => {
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

    const heading = won
      ? 'Victory'
      : st.mode === 'expedition'
        ? `Wave ${st.expeditionBuffs?.wave ?? 1}`
        : 'Try Again';
    const headingIcon = won
      ? OBJECT_ICONS.trophy
      : st.mode === 'expedition'
        ? OBJECT_ICONS.expedition
        : OBJECT_ICONS.skirmish;

    overlaySlot.innerHTML = `
      <div class="modal-backdrop tr-root tr-scrim">
        <div class="tr-dialog tr-result-card ${won ? 'is-win' : 'is-loss'}" role="dialog" aria-modal="true" aria-labelledby="tr-res-title" tabindex="-1">
          <div class="tr-result-head">
            <span class="tr-ico-lg">${headingIcon}</span>
            <h2 id="tr-res-title">${heading}</h2>
          </div>

          ${
            won && st.mode === 'campaign'
              ? `<div class="tr-result-stars" role="img" aria-label="${sb.starsEarned} of 3 stars">${starRowHtml(sb.starsEarned)}</div>`
              : ''
          }

          <div class="tr-score-table">
            <div class="tr-score-row">
              <span class="tr-score-label"><span class="tr-ico-xs">${OBJECT_ICONS.target}</span>Hits (${sb.directHits} · x${Math.min(3, 1 + Math.max(0, sb.maxStreak - 1) * 0.5).toFixed(1)})</span>
              <strong>+${sb.hitPoints}</strong>
            </div>
            ${
              sb.multiHitBonus > 0
                ? `<div class="tr-score-row"><span class="tr-score-label"><span class="tr-ico-xs">${OBJECT_ICONS.expedition}</span>Multi-Hit</span><strong>+${sb.multiHitBonus}</strong></div>`
                : ''
            }
            ${
              sb.koPoints > 0
                ? `<div class="tr-score-row"><span class="tr-score-label"><span class="tr-ico-xs">${OBJECT_ICONS.skirmish}</span>KO x${sb.enemiesEliminated}</span><strong>+${sb.koPoints}</strong></div>`
                : ''
            }
            ${
              sb.cratePoints > 0
                ? `<div class="tr-score-row"><span class="tr-score-label"><span class="tr-ico-xs">${OBJECT_ICONS.crate}</span>Crates</span><strong>+${sb.cratePoints}</strong></div>`
                : ''
            }
            ${
              winBonusSum > 0
                ? `<div class="tr-score-row is-highlight"><span class="tr-score-label"><span class="tr-ico-xs">${OBJECT_ICONS.trophy}</span>Win Bonus</span><strong>+${winBonusSum}</strong></div>`
                : ''
            }
            <div class="tr-score-total">
              <span class="tr-score-label"><span class="tr-ico-sm">${OBJECT_ICONS.coin}</span>Total</span>
              <strong>+${displayTotal}</strong>
            </div>
          </div>

          <div class="tr-result-actions">
            <button type="button" class="tr-btn tr-btn-big" data-action="menu" aria-label="Menu">
              ${CONTROL_ICONS.map}
            </button>
            <button type="button" class="tr-btn tr-btn-big" data-action="garage" aria-label="Garage">
              ${OBJECT_ICONS.tank}
            </button>
            <button type="button" class="tr-btn tr-btn-big ${nextStage ? '' : 'tr-btn-main'}" data-action="replay" aria-label="Play again">
              ${CONTROL_ICONS.replay}
            </button>
            ${
              nextStage
                ? `<button type="button" class="tr-btn tr-btn-big tr-btn-main" data-action="next" aria-label="Next stage ${nextStage.id}">
                    ${CONTROL_ICONS.play}
                  </button>`
                : ''
            }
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

    mountDialogFocus(() => {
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

    renderer.render(
      ctx,
      engine,
      cssW,
      cssH,
      gestureMode === 'aim' || gestureMode === 'aim_track',
      motionQuery.matches
    );
    renderTutorialSpotlight();
    rafId = window.requestAnimationFrame(tick);
  };

  syncHud();
  rafId = window.requestAnimationFrame(tick);

  return () => {
    disposed = true;
    window.cancelAnimationFrame(rafId);
    releaseDialog?.();
    ro.disconnect();
    unsubStore();
    unsubTheme();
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
