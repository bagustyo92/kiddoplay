import * as THREE from 'three';
import { ResolutionGovernor } from '../../core/resolution';
import { appStore } from '../../core/storage';
import type {
  DiscoveryWorldProgress,
  DiscoveryWorldSettings,
  DiscoveryZoneId,
  ProfileId,
} from '../../core/types';
import { createDiscoveryAudioController } from './audio';
import {
  TOTAL_DISCOVERY_STARS,
  getCosmeticById,
  getLocalizedLabel,
  getStarById,
  getZoneById,
  getZoneStars,
} from './catalog';
import { escapeHtml, paint } from './dialog';
import { CONTROLS, drawBadge, drawIcon, drawStarIcon, drawing, explorerBadge } from './icons';
import { openDiscoveryJournalModal } from './JournalModal';
import { createConstructionScene } from './scenes/constructionScene';
import { createDioramaHubScene } from './scenes/dioramaHubScene';
import { createHumanBodyScene } from './scenes/humanBodyScene';
import { createSolarSystemScene } from './scenes/solarSystemScene';
import { createSpaceStationScene } from './scenes/spaceStationScene';
import { PortraitStudio } from './three/studio';
import type {
  DiscoveryHudButton,
  DiscoveryHudState,
  DiscoveryMoonPhaseHud,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
  DiscoveryScreenId,
  DiscoveryStatusPillHud,
} from './types';
import { openDiscoveryWardrobeModal } from './WardrobeModal';

export interface DiscoveryWorldViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

interface TrackedPointer {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startTime: number;
}

type LabelLang = DiscoveryWorldSettings['labelLang'];

function createSceneForScreen(screen: DiscoveryScreenId): DiscoverySceneController {
  switch (screen) {
    case 'hub':
      return createDioramaHubScene();
    case 'human-body':
      return createHumanBodyScene();
    case 'solar-system':
      return createSolarSystemScene();
    case 'space-station':
      return createSpaceStationScene();
    case 'construction':
      return createConstructionScene();
  }
}

/** The Moon as seen from Earth right now: the lit share of the disc follows the 3D scene. */
function renderMoonPhaseSvg(moon: DiscoveryMoonPhaseHud): string {
  if (moon.isEclipse) return drawing('eclipse');
  const r = 19;
  const lit = Math.max(0, Math.min(1, moon.illumination));
  const waxing = moon.phaseIndex >= 1 && moon.phaseIndex <= 4;
  let face = '';
  if (lit >= 0.97) {
    face = `<circle cx="24" cy="24" r="${r}" fill="#F3E6B3"/>`;
  } else if (lit > 0.03) {
    const rx = Math.max(0.15, Math.abs(1 - 2 * lit) * r).toFixed(2);
    const outer = waxing ? 1 : 0;
    const inner = waxing === lit < 0.5 ? 0 : 1;
    face = `<path d="M24 ${24 - r} A${r} ${r} 0 0 ${outer} 24 ${24 + r} A${rx} ${r} 0 0 ${inner} 24 ${24 - r} Z" fill="#F3E6B3"/>`;
  }
  return `
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="${r}" fill="#38445F"/>${face}
      <circle cx="17" cy="18" r="3" fill="#8A8A86" opacity=".45"/>
      <circle cx="30" cy="28" r="4" fill="#8A8A86" opacity=".4"/>
      <circle cx="21" cy="33" r="2" fill="#8A8A86" opacity=".4"/>
      <circle cx="24" cy="24" r="${r}" fill="none" stroke="#7C6A2E" stroke-width="2.4"/>
    </svg>
  `;
}

function renderHudButton(btn: DiscoveryHudButton, lang: LabelLang, kind: string): string {
  const label = getLocalizedLabel(lang, btn.labelId, btn.labelEn);
  return `
    <button
      type="button"
      class="${kind}${btn.pulse ? ' is-calling' : ''}${btn.badge ? ' has-badge' : ''}"
      data-hud-action="${escapeHtml(btn.id)}"
      ${btn.disabled ? 'disabled' : ''}
      ${btn.accent ? `style="--dw-pin: ${btn.accent};"` : ''}
      aria-label="${escapeHtml(btn.labelEn || btn.labelId)}"
      aria-pressed="${btn.active ? 'true' : 'false'}"
    >
      <span class="dw-icon">${drawIcon(btn.icon)}</span>
      ${label ? `<span class="dw-label">${escapeHtml(label)}</span>` : ''}
      ${btn.badge ? `<span class="dw-badge">${drawBadge(btn.badge)}</span>` : ''}
    </button>
  `;
}

/** Small counts are punched holes a child can count, larger ones are a bar. */
function renderStatus(status: DiscoveryStatusPillHud, lang: LabelLang): string {
  const { progress, max } = status;
  const label = getLocalizedLabel(lang, status.labelId, status.labelEn);
  let meter = '';
  if (typeof progress === 'number' && typeof max === 'number' && max > 0) {
    const share = Math.max(0, Math.min(1, progress / max));
    meter =
      max <= 8
        ? `<span class="dw-holes">${Array.from({ length: max }, (_, i) => `<i${i < progress ? ' class="is-in"' : ''}></i>`).join('')}</span>`
        : `<span class="dw-bar"><i style="transform: scaleX(${share.toFixed(3)});"></i></span>`;
    meter += `<span class="dw-num">${max === 100 ? `${Math.round(progress)}%` : `${progress}/${max}`}</span>`;
  }
  return `
    <div class="dw-tag dw-status">
      <span class="dw-icon">${drawIcon(status.icon)}</span>
      ${label ? `<span class="dw-label">${escapeHtml(label)}</span>` : ''}
      ${meter}
    </div>
  `;
}

export function mountDiscoveryWorldView({
  container,
  profileId,
  onExitToHub,
  onOpenParentGate,
}: DiscoveryWorldViewOptions): () => void {
  container.innerHTML = `
    <div class="dw-root">
      <canvas class="dw-canvas"></canvas>
      <div class="dw-hud">
        <div class="dw-hud-top">
          <div class="dw-top-left"></div>
          <div class="dw-top-center"></div>
          <div class="dw-top-right"></div>
        </div>
        <div class="dw-hud-secondary"></div>
        <div class="dw-notes" aria-live="polite">
          <div class="dw-callout-slot"></div>
          <div class="dw-reward-slot"></div>
        </div>
        <div class="dw-hud-bottom">
          <div class="dw-joystick-slot dw-hidden">
            <div class="dw-joystick-pad" role="application" aria-label="Steering Joystick">
              <div class="dw-joystick-ring"></div>
              <div class="dw-joystick-knob"></div>
            </div>
          </div>
          <div class="dw-tray-slot"></div>
          <div class="dw-primary-slot"></div>
        </div>
      </div>
    </div>
  `;

  const rootEl = container.querySelector<HTMLDivElement>('.dw-root')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.dw-canvas')!;
  canvas.style.touchAction = 'none';

  const topLeftEl = container.querySelector<HTMLDivElement>('.dw-top-left')!;
  const topCenterEl = container.querySelector<HTMLDivElement>('.dw-top-center')!;
  const topRightEl = container.querySelector<HTMLDivElement>('.dw-top-right')!;
  const secondaryEl = container.querySelector<HTMLDivElement>('.dw-hud-secondary')!;
  const joystickSlotEl = container.querySelector<HTMLDivElement>('.dw-joystick-slot')!;
  const joystickPadEl = container.querySelector<HTMLDivElement>('.dw-joystick-pad')!;
  const joystickKnobEl = container.querySelector<HTMLDivElement>('.dw-joystick-knob')!;
  const traySlotEl = container.querySelector<HTMLDivElement>('.dw-tray-slot')!;
  const primarySlotEl = container.querySelector<HTMLDivElement>('.dw-primary-slot')!;
  const calloutSlotEl = container.querySelector<HTMLDivElement>('.dw-callout-slot')!;
  const rewardSlotEl = container.querySelector<HTMLDivElement>('.dw-reward-slot')!;

  // Single shared WebGLRenderer, Scene & Camera across Hub + all 4 3D worlds
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const resolution = new ResolutionGovernor(renderer);
  const studio = new PortraitStudio(renderer);

  const scene = new THREE.Scene();
  const initW = Math.max(1, rootEl.clientWidth || window.innerWidth || 1024);
  const initH = Math.max(1, rootEl.clientHeight || window.innerHeight || 768);
  const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 220);

  let viewportW = initW;
  let viewportH = initH;
  let viewportIsPortrait = initH > initW;

  resolution.resize(viewportW, viewportH);

  const audio = createDiscoveryAudioController();

  let disposed = false;
  let currentScreen: DiscoveryScreenId = 'hub';
  let activeScene: DiscoverySceneController | null = null;
  let currentHud: DiscoveryHudState = { zoneId: 'hub' };
  let closeActiveModal: (() => void) | null = null;

  let trackedPointer: TrackedPointer | null = null;
  let joystickPointerId: number | null = null;

  let calloutTimer: number | null = null;
  const rewardTimers = new Set<number>();

  const getProgress = (): DiscoveryWorldProgress =>
    appStore.getState().profiles[profileId].discoveryWorld;
  const getSettings = (): DiscoveryWorldSettings => appStore.getState().discoveryWorldSettings;

  const resetJoystick = () => {
    const wasActive = joystickPointerId !== null;
    joystickPointerId = null;
    joystickPadEl.classList.remove('is-dragging');
    joystickKnobEl.style.transform = 'translate3d(0px, 0px, 0px)';
    if (wasActive) {
      activeScene?.onJoystick?.(0, 0, false);
    }
  };

  const showCallout = (icon: string, labelId: string, labelEn: string, accent?: string) => {
    if (disposed) return;
    if (calloutTimer !== null) {
      window.clearTimeout(calloutTimer);
      calloutTimer = null;
    }

    const text = getLocalizedLabel(getSettings().labelLang, labelId, labelEn);
    calloutSlotEl.innerHTML = `
      <div class="dw-note"${accent ? ` style="--dw-pin: ${accent};"` : ''}>
        <span class="dw-icon">${drawIcon(icon)}</span>
        ${text ? `<span class="dw-label">${escapeHtml(text)}</span>` : ''}
      </div>
    `;

    calloutTimer = window.setTimeout(() => {
      calloutTimer = null;
      if (disposed) return;
      const el = calloutSlotEl.firstElementChild;
      if (el) {
        el.classList.add('is-fading');
        const fadeTimer = window.setTimeout(() => {
          rewardTimers.delete(fadeTimer);
          if (!disposed && calloutSlotEl.firstElementChild === el) {
            calloutSlotEl.innerHTML = '';
          }
        }, 280);
        rewardTimers.add(fadeTimer);
      }
    }, 2400);
  };

  const pushRewardToast = (html: string, durationMs = 3400): HTMLElement | null => {
    if (disposed) return null;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    const toastEl = wrapper.firstElementChild as HTMLElement | null;
    if (!toastEl) return null;

    rewardSlotEl.appendChild(toastEl);

    // Keep at most 3 simultaneous reward toasts visible
    while (rewardSlotEl.children.length > 3) {
      rewardSlotEl.firstElementChild?.remove();
    }

    const dismissTimer = window.setTimeout(() => {
      rewardTimers.delete(dismissTimer);
      if (disposed) return;
      toastEl.classList.add('is-fading');
      const removeTimer = window.setTimeout(() => {
        rewardTimers.delete(removeTimer);
        toastEl.remove();
      }, 300);
      rewardTimers.add(removeTimer);
    }, durationMs);
    rewardTimers.add(dismissTimer);
    return toastEl;
  };

  const awardStar = (starId: string): boolean => {
    if (disposed) return false;
    const star = getStarById(starId);
    const res = appStore.recordDiscoveryStar(profileId, starId, Boolean(star?.isExperiment));
    if (!res.newlyEarnedStar) return false;

    if (star?.isExperiment) {
      audio.playExperimentDiscover();
    } else {
      audio.playStarChime();
    }

    const lang = getSettings().labelLang;
    const starTitle = star ? getLocalizedLabel(lang, star.labelId, star.labelEn) : '';
    pushRewardToast(
      `
        <div class="dw-tag dw-reward">
          <span class="dw-icon">${star ? drawStarIcon(star) : ''}</span>
          ${starTitle ? `<strong class="dw-label">${escapeHtml(starTitle)}</strong>` : '<span class="dw-num">+1</span>'}
          <span class="dw-icon">${drawing('star')}</span>
        </div>
      `,
      3400
    );

    for (const cosmeticId of res.newlyUnlockedCosmetics) {
      const cosmetic = getCosmeticById(cosmeticId);
      const giftLabel = cosmetic
        ? getLocalizedLabel(lang, cosmetic.labelId, cosmetic.labelEn)
        : '';
      const toast = pushRewardToast(
        `
          <div class="dw-tag dw-reward is-gift">
            <span class="dw-icon">${drawing('gift')}</span>
            <canvas class="dw-photo"></canvas>
            ${giftLabel ? `<strong class="dw-label">${escapeHtml(giftLabel)}</strong>` : ''}
          </div>
        `,
        3800
      );
      const photo = toast?.querySelector('canvas');
      if (photo && cosmetic) {
        const { avatarGender: gender, equipped } = getProgress();
        studio.request(photo, {
          subject: cosmetic.slot,
          gender,
          equipped: { ...equipped, [cosmetic.slot]: cosmeticId },
        });
      }
    }

    return true;
  };

  const renderTopBar = () => {
    if (disposed) return;
    const progress = getProgress();
    const lang = getSettings().labelLang;
    const isHub = currentScreen === 'hub';

    let starIcon = drawing('star');
    let starName = 'Explorer Stars';
    let starCount = `${progress.earnedStarIds.length}/${TOTAL_DISCOVERY_STARS}`;
    if (currentScreen !== 'hub') {
      const zone = getZoneById(currentScreen);
      const stars = getZoneStars(currentScreen);
      const earned = stars.filter((s) => progress.earnedStarIds.includes(s.id)).length;
      starIcon = drawIcon(zone.icon) + starIcon;
      starName = `${zone.labelEn} Stars`;
      starCount = `${earned}/${stars.length}`;
    }

    paint(
      topLeftEl,
      `
        <button type="button" class="dw-key dw-back-btn" data-dw-back="1"
          aria-label="${isHub ? 'Back to KiddoPlay Hub' : 'Back to Discovery Islands'}">
          ${isHub ? CONTROLS.home : CONTROLS.back}
        </button>
        <button type="button" class="dw-tag dw-star-tag" data-open-journal="stars" aria-label="${escapeHtml(starName)}, ${starCount}">
          <span class="dw-icon">${starIcon}</span>
          <span class="dw-num">${starCount}</span>
        </button>
      `
    );

    const tabs = currentHud.modeTabs ?? [];
    paint(
      topCenterEl,
      tabs.length
        ? `<div class="dw-tabs" role="group">${tabs.map((tab) => renderHudButton(tab, lang, 'dw-tab')).join('')}</div>`
        : ''
    );

    const news = progress.unseenExperimentIds.length;
    paint(
      topRightEl,
      `
        <button type="button" class="dw-key dw-avatar-btn" data-toggle-avatar="1" aria-label="Switch Explorer Avatar">
          ${explorerBadge(progress.avatarGender)}
        </button>
        <button type="button" class="dw-key dw-journal-btn" data-open-journal="book"
          aria-label="Discovery Journal${news ? `, ${news} new` : ''}">
          ${drawing('notebook')}
          ${news ? `<span class="dw-news">${news}</span>` : ''}
        </button>
        <button type="button" class="dw-key dw-wardrobe-btn" data-open-wardrobe="1" aria-label="Explorer Wardrobe">
          ${drawing('wardrobe')}
          ${progress.unseenCosmeticIds.length ? '<span class="dw-news is-dot"></span>' : ''}
        </button>
        <button type="button" class="dw-key dw-gear-btn" data-open-parent="1" aria-label="Parent Settings">
          ${CONTROLS.gear}
        </button>
      `
    );
  };

  const renderSecondaryAndBottomHud = () => {
    if (disposed) return;
    const lang = getSettings().labelLang;
    const { statusPill, toggleButtons, moonPhase, trayItems, primaryAction } = currentHud;

    const moonLabel = moonPhase ? getLocalizedLabel(lang, moonPhase.labelId, moonPhase.labelEn) : '';
    paint(
      secondaryEl,
      [
        statusPill ? renderStatus(statusPill, lang) : '',
        moonPhase
          ? `<div class="dw-tag dw-moon"><span class="dw-icon">${renderMoonPhaseSvg(moonPhase)}</span>${moonLabel ? `<span class="dw-label">${escapeHtml(moonLabel)}</span>` : ''}</div>`
          : '',
        toggleButtons?.length
          ? `<div class="dw-chips">${toggleButtons.map((btn) => renderHudButton(btn, lang, 'dw-chip')).join('')}</div>`
          : '',
      ].join('')
    );

    // Bottom joystick visibility (keep DOM mounted so dragging is never interrupted)
    const showJoy = Boolean(currentHud.showJoystick);
    joystickSlotEl.classList.toggle('dw-hidden', !showJoy);
    if (!showJoy) resetJoystick();

    paint(
      traySlotEl,
      trayItems?.length
        ? `<div class="dw-tray" data-count="${trayItems.length}">${trayItems.map((item) => renderHudButton(item, lang, 'dw-item')).join('')}</div>`
        : ''
    );
    paint(primarySlotEl, primaryAction ? renderHudButton(primaryAction, lang, 'dw-action') : '');
  };

  const renderHudAll = () => {
    renderTopBar();
    renderSecondaryAndBottomHud();
  };

  const focusHud = (selector: string) =>
    rootEl.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });

  const openJournal = (opener: string) => {
    closeActiveModal?.();
    closeActiveModal = openDiscoveryJournalModal({
      profileId,
      audio,
      onJumpToZone: (zoneId: DiscoveryZoneId) => {
        closeActiveModal = null;
        if (currentScreen !== zoneId) {
          switchScene(zoneId);
        }
        focusHud('.dw-back-btn');
      },
      onClose: () => {
        closeActiveModal = null;
        focusHud(`[data-open-journal="${opener}"]`);
      },
    });
  };

  const openWardrobe = () => {
    closeActiveModal?.();
    closeActiveModal = openDiscoveryWardrobeModal({
      profileId,
      audio,
      studio,
      onClose: () => {
        closeActiveModal = null;
        focusHud('.dw-wardrobe-btn');
      },
    });
  };

  const sceneCtx: DiscoverySceneContext = {
    profileId,
    getProgress,
    getSettings,
    audio,
    awardStar,
    completeProject: (projectId: string) => {
      if (disposed) return;
      appStore.recordDiscoveryProjectCompleted(profileId, projectId);
    },
    navigateTo: (screen: DiscoveryScreenId) => {
      if (disposed) return;
      switchScene(screen);
    },
    updateHud: (hud: DiscoveryHudState) => {
      if (disposed) return;
      currentHud = hud;
      renderHudAll();
    },
    showCallout,
    isPortrait: () => viewportIsPortrait,
  };

  function clearSceneSafely(): void {
    while (scene.children.length > 0) {
      scene.remove(scene.children[0]);
    }
    scene.fog = null;
    scene.background = null;
    scene.environment = null;
  }

  function switchScene(nextScreen: DiscoveryScreenId): void {
    if (disposed) return;

    resetJoystick();
    trackedPointer = null;

    if (activeScene) {
      activeScene.dispose();
      activeScene = null;
    }
    clearSceneSafely();

    // Reset shared camera baseline before mounting next scene
    camera.fov = 48;
    camera.near = 0.1;
    camera.far = 220;
    camera.aspect = Math.max(0.2, viewportW / Math.max(1, viewportH));
    camera.up.set(0, 1, 0);
    camera.position.set(0, 4, 10);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();

    currentScreen = nextScreen;
    currentHud = { zoneId: nextScreen };

    const controller = createSceneForScreen(nextScreen);
    activeScene = controller;
    controller.mount(scene, camera, sceneCtx);
    controller.onResize(viewportW, viewportH, viewportIsPortrait);

    audio.setZoneMusic(nextScreen, getSettings().bgmEnabled);
    const steering = hudEl.contains(document.activeElement);
    renderHudAll();
    // The tray button that opened this world is gone, so keyboard focus moves to the way back.
    if (steering && !rootEl.contains(document.activeElement)) focusHud('.dw-back-btn');
  }

  // Delegated HUD clicks
  const handleHudClick = (ev: MouseEvent) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;

    const backBtn = target.closest<HTMLButtonElement>('[data-dw-back]');
    if (backBtn) {
      audio.playUiTap();
      if (currentScreen === 'hub') {
        onExitToHub();
      } else {
        switchScene('hub');
      }
      return;
    }

    const avatarBtn = target.closest<HTMLButtonElement>('[data-toggle-avatar]');
    if (avatarBtn) {
      const nextGender = getProgress().avatarGender === 'boy' ? 'girl' : 'boy';
      appStore.setDiscoveryAvatar(profileId, nextGender);
      audio.playPop();
      return;
    }

    const journalBtn = target.closest<HTMLButtonElement>('[data-open-journal]');
    if (journalBtn) {
      audio.playUiTap();
      openJournal(journalBtn.dataset.openJournal!);
      return;
    }

    const wardrobeBtn = target.closest<HTMLButtonElement>('[data-open-wardrobe]');
    if (wardrobeBtn) {
      audio.playUiTap();
      openWardrobe();
      return;
    }

    const parentBtn = target.closest<HTMLButtonElement>('[data-open-parent]');
    if (parentBtn) {
      audio.playUiTap();
      onOpenParentGate();
      return;
    }

    const actionBtn = target.closest<HTMLButtonElement>('[data-hud-action]');
    if (actionBtn && !actionBtn.disabled) {
      const actionId = actionBtn.dataset.hudAction;
      if (actionId) {
        audio.playUiTap();
        activeScene?.onHudAction(actionId);
      }
    }
  };

  const hudEl = container.querySelector<HTMLDivElement>('.dw-hud')!;
  hudEl.addEventListener('click', handleHudClick);

  // Virtual 1-finger joystick pointer controls
  const updateJoystickFromEvent = (ev: PointerEvent) => {
    const rect = joystickPadEl.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxRadius = Math.max(18, rect.width * 0.36);

    const rawDx = ev.clientX - cx;
    const rawDy = ev.clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = dist > 0.001 ? Math.atan2(rawDy, rawDx) : 0;

    const knobX = Math.cos(angle) * clampedDist;
    const knobY = Math.sin(angle) * clampedDist;
    joystickKnobEl.style.transform = `translate3d(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px, 0px)`;

    const normDx = Math.max(-1, Math.min(1, knobX / maxRadius));
    const normDy = Math.max(-1, Math.min(1, knobY / maxRadius));
    activeScene?.onJoystick?.(normDx, normDy, true);
  };

  const onJoystickDown = (ev: PointerEvent) => {
    if (joystickPointerId !== null) return;
    ev.preventDefault();
    ev.stopPropagation();
    joystickPointerId = ev.pointerId;
    joystickPadEl.classList.add('is-dragging');
    try {
      joystickPadEl.setPointerCapture(ev.pointerId);
    } catch {
      // Ignore synthetic PointerEvent environments
    }
    updateJoystickFromEvent(ev);
  };

  const onJoystickMove = (ev: PointerEvent) => {
    if (ev.pointerId !== joystickPointerId) return;
    ev.preventDefault();
    ev.stopPropagation();
    updateJoystickFromEvent(ev);
  };

  const onJoystickUp = (ev: PointerEvent) => {
    if (ev.pointerId !== joystickPointerId) return;
    ev.preventDefault();
    ev.stopPropagation();
    try {
      joystickPadEl.releasePointerCapture(ev.pointerId);
    } catch {
      // Ignore synthetic PointerEvent environments
    }
    resetJoystick();
  };

  joystickPadEl.addEventListener('pointerdown', onJoystickDown);
  joystickPadEl.addEventListener('pointermove', onJoystickMove);
  joystickPadEl.addEventListener('pointerup', onJoystickUp);
  joystickPadEl.addEventListener('pointercancel', onJoystickUp);

  // Canvas pointer forwarding (ignores clicks originating inside .dw-hud)
  const buildPointerPayload = (
    ev: PointerEvent,
    dx: number,
    dy: number,
    isTap?: boolean
  ): DiscoveryPointerEvent => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const ndcX = ((ev.clientX - rect.left) / w) * 2 - 1;
    const ndcY = -((ev.clientY - rect.top) / h) * 2 + 1;
    return {
      clientX: ev.clientX,
      clientY: ev.clientY,
      ndcX,
      ndcY,
      dx,
      dy,
      pointerId: ev.pointerId,
      isTap,
    };
  };

  const onCanvasPointerDown = (ev: PointerEvent) => {
    if (ev.target !== canvas) return;
    if (trackedPointer !== null) return;
    ev.preventDefault();
    trackedPointer = {
      pointerId: ev.pointerId,
      startX: ev.clientX,
      startY: ev.clientY,
      lastX: ev.clientX,
      lastY: ev.clientY,
      startTime: performance.now(),
    };
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch {
      // Ignore synthetic environments
    }
    activeScene?.onPointerDown(buildPointerPayload(ev, 0, 0));
  };

  const onCanvasPointerMove = (ev: PointerEvent) => {
    if (!trackedPointer || ev.pointerId !== trackedPointer.pointerId) return;
    ev.preventDefault();
    const dx = ev.clientX - trackedPointer.lastX;
    const dy = ev.clientY - trackedPointer.lastY;
    trackedPointer.lastX = ev.clientX;
    trackedPointer.lastY = ev.clientY;
    activeScene?.onPointerMove(buildPointerPayload(ev, dx, dy));
  };

  const onCanvasPointerUp = (ev: PointerEvent) => {
    if (!trackedPointer || ev.pointerId !== trackedPointer.pointerId) return;
    ev.preventDefault();
    const totalDx = ev.clientX - trackedPointer.startX;
    const totalDy = ev.clientY - trackedPointer.startY;
    const dist = Math.hypot(totalDx, totalDy);
    const elapsedMs = performance.now() - trackedPointer.startTime;
    const isTap = ev.type === 'pointerup' && dist < 12 && elapsedMs < 360;
    const pid = trackedPointer.pointerId;
    trackedPointer = null;
    try {
      canvas.releasePointerCapture(pid);
    } catch {
      // Ignore synthetic environments
    }
    activeScene?.onPointerUp(buildPointerPayload(ev, totalDx, totalDy, isTap));
  };

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);

  // Responsive resizing (iPad Landscape & iPhone Portrait)
  const handleResize = () => {
    if (disposed) return;
    const nextW = Math.max(1, rootEl.clientWidth || window.innerWidth || 1);
    const nextH = Math.max(1, rootEl.clientHeight || window.innerHeight || 1);
    viewportW = nextW;
    viewportH = nextH;
    viewportIsPortrait = nextH > nextW;

    camera.aspect = nextW / nextH;
    camera.updateProjectionMatrix();
    resolution.resize(nextW, nextH);
    activeScene?.onResize(nextW, nextH, viewportIsPortrait);
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => handleResize()) : null;
  resizeObserver?.observe(rootEl);
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', handleResize);

  // Store subscription (Parent Gate settings, Wardrobe cosmetics, Avatar toggle, Star updates)
  const unsubscribeStore = appStore.subscribe(() => {
    if (disposed) return;
    const settings = getSettings();
    const progress = getProgress();
    audio.setZoneMusic(currentScreen, settings.bgmEnabled);
    activeScene?.onSettingsChange?.(settings, progress);
    renderHudAll();
  });

  // Mount initial 3D Diorama Hub
  switchScene('hub');

  // Shared RAF loop with clamped dt <= 0.05s
  let rafId = 0;
  let lastFrameTime = performance.now();
  let totalElapsed = 0;

  const animate = (now: number) => {
    if (disposed) return;
    rafId = window.requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    totalElapsed += dt;

    activeScene?.update(dt, totalElapsed);
    resolution.sample(now);
    studio.develop(scene);
    renderer.render(scene, camera);
  };

  rafId = window.requestAnimationFrame(animate);

  return () => {
    if (disposed) return;
    disposed = true;

    closeActiveModal?.();
    closeActiveModal = null;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    if (calloutTimer !== null) {
      window.clearTimeout(calloutTimer);
      calloutTimer = null;
    }
    for (const timerId of rewardTimers) {
      window.clearTimeout(timerId);
    }
    rewardTimers.clear();

    resizeObserver?.disconnect();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('orientationchange', handleResize);

    hudEl.removeEventListener('click', handleHudClick);
    joystickPadEl.removeEventListener('pointerdown', onJoystickDown);
    joystickPadEl.removeEventListener('pointermove', onJoystickMove);
    joystickPadEl.removeEventListener('pointerup', onJoystickUp);
    joystickPadEl.removeEventListener('pointercancel', onJoystickUp);

    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    canvas.removeEventListener('pointermove', onCanvasPointerMove);
    canvas.removeEventListener('pointerup', onCanvasPointerUp);
    canvas.removeEventListener('pointercancel', onCanvasPointerUp);

    unsubscribeStore();

    if (activeScene) {
      activeScene.dispose();
      activeScene = null;
    }
    clearSceneSafely();

    studio.dispose();
    audio.dispose();
    renderer.dispose();
    container.innerHTML = '';
  };
}
