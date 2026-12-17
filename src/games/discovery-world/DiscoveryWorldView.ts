import * as THREE from 'three';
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
import { openDiscoveryJournalModal } from './JournalModal';
import { createConstructionScene } from './scenes/constructionScene';
import { createDioramaHubScene } from './scenes/dioramaHubScene';
import { createHumanBodyScene } from './scenes/humanBodyScene';
import { createSolarSystemScene } from './scenes/solarSystemScene';
import { createSpaceStationScene } from './scenes/spaceStationScene';
import type {
  DiscoveryHudButton,
  DiscoveryHudState,
  DiscoveryMoonPhaseHud,
  DiscoveryPointerEvent,
  DiscoverySceneContext,
  DiscoverySceneController,
  DiscoveryScreenId,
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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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

function renderMoonPhaseSvg(moon: DiscoveryMoonPhaseHud): string {
  const cx = 24;
  const cy = 24;
  const r = 15.5;

  if (moon.isEclipse) {
    return `
      <svg viewBox="0 0 48 48" class="dw-moon-svg is-eclipse" aria-hidden="true">
        <defs>
          <radialGradient id="dwEclipseGlow" cx="50%" cy="50%" r="50%">
            <stop offset="56%" stop-color="#FEF08A" stop-opacity="0.95"/>
            <stop offset="76%" stop-color="#F59E0B" stop-opacity="0.65"/>
            <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="${cx}" cy="${cy}" r="23.5" fill="url(#dwEclipseGlow)"/>
        <circle cx="${cx}" cy="${cy}" r="16.8" fill="none" stroke="#FEF08A" stroke-width="2.6"/>
        <circle cx="${cx}" cy="${cy}" r="14.2" fill="#0F172A" stroke="#F59E0B" stroke-width="1.2"/>
        <circle cx="34.5" cy="14" r="2.6" fill="#FFFFFF"/>
      </svg>
    `;
  }

  const illum = Math.max(0, Math.min(1, moon.illumination));
  const waxing = moon.phaseIndex >= 1 && moon.phaseIndex <= 4;

  let litPath = '';
  if (illum >= 0.97) {
    litPath = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FEF08A"/>`;
  } else if (illum > 0.03) {
    const rx = Math.max(0.15, Math.abs(1 - 2 * illum) * r);
    const outerSweep = waxing ? 1 : 0;
    const innerSweep = waxing ? (illum < 0.5 ? 0 : 1) : illum < 0.5 ? 1 : 0;
    const d = [
      `M ${cx} ${cy - r}`,
      `A ${r} ${r} 0 0 ${outerSweep} ${cx} ${cy + r}`,
      `A ${rx.toFixed(2)} ${r} 0 0 ${innerSweep} ${cx} ${cy - r}`,
      'Z',
    ].join(' ');
    litPath = `<path d="${d}" fill="#FEF08A"/>`;
  }

  return `
    <svg viewBox="0 0 48 48" class="dw-moon-svg" aria-hidden="true">
      <circle cx="${cx}" cy="${cy}" r="${r + 1.5}" fill="rgba(255,255,255,0.16)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#1E293B" stroke="#94A3B8" stroke-width="1.4"/>
      ${litPath}
      <circle cx="19" cy="19" r="2.1" fill="rgba(148,163,184,0.28)"/>
      <circle cx="29" cy="27" r="2.6" fill="rgba(148,163,184,0.24)"/>
      <circle cx="26" cy="17" r="1.5" fill="rgba(148,163,184,0.22)"/>
    </svg>
  `;
}

function renderHudButton(
  btn: DiscoveryHudButton,
  lang: DiscoveryWorldSettings['labelLang'],
  extraClass: string
): string {
  const label = getLocalizedLabel(lang, btn.labelId, btn.labelEn);
  const accentStyle = btn.accent ? `--dw-btn-accent: ${btn.accent};` : '';
  const classes = [
    extraClass,
    btn.active ? 'is-active' : '',
    btn.pulse ? 'is-pulse' : '',
    btn.disabled ? 'is-disabled' : '',
    !label ? 'is-icon-only' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <button
      type="button"
      class="${classes}"
      data-hud-action="${escapeHtml(btn.id)}"
      ${btn.disabled ? 'disabled' : ''}
      style="${accentStyle}"
      aria-label="${escapeHtml(btn.labelEn || btn.labelId)}"
      aria-pressed="${btn.active ? 'true' : 'false'}"
    >
      ${btn.badge ? `<span class="dw-btn-badge">${escapeHtml(btn.badge)}</span>` : ''}
      <span class="dw-btn-icon" aria-hidden="true">${btn.icon}</span>
      ${label ? `<span class="dw-btn-label">${escapeHtml(label)}</span>` : ''}
    </button>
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
      <div class="dw-toast-layer" aria-live="polite">
        <div class="dw-callout-slot"></div>
        <div class="dw-reward-slot"></div>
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
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const initW = Math.max(1, rootEl.clientWidth || window.innerWidth || 1024);
  const initH = Math.max(1, rootEl.clientHeight || window.innerHeight || 768);
  const camera = new THREE.PerspectiveCamera(48, initW / initH, 0.1, 220);

  let viewportW = initW;
  let viewportH = initH;
  let viewportIsPortrait = initH > initW;

  renderer.setSize(viewportW, viewportH, false);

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

    const lang = getSettings().labelLang;
    const text = getLocalizedLabel(lang, labelId, labelEn);
    const accentStyle = accent ? `--dw-callout-accent: ${accent};` : '';

    calloutSlotEl.innerHTML = `
      <div class="dw-callout ${text ? '' : 'is-icon-only'}" style="${accentStyle}">
        <span class="dw-callout-icon" aria-hidden="true">${icon}</span>
        ${text ? `<span class="dw-callout-text">${escapeHtml(text)}</span>` : ''}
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

  const pushRewardToast = (html: string, durationMs = 3400) => {
    if (disposed) return;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    const toastEl = wrapper.firstElementChild as HTMLElement | null;
    if (!toastEl) return;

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
    const starIcon = star?.icon ?? '⭐';
    const starTitle = star ? getLocalizedLabel(lang, star.labelId, star.labelEn) : '';
    const kicker = star?.isExperiment
      ? getLocalizedLabel(lang, 'Eksperimen Baru!', 'New Experiment!')
      : getLocalizedLabel(lang, 'Bintang Baru!', 'New Star!');
    const stampColor = star?.stampColor ?? '#F59E0B';

    pushRewardToast(
      `
        <div class="dw-reward-toast ${star?.isExperiment ? 'is-experiment' : ''}" style="--dw-toast-accent: ${stampColor};">
          <span class="dw-reward-badge" aria-hidden="true">${star?.isExperiment ? '🔬' : '⭐'}</span>
          <span class="dw-reward-icon" aria-hidden="true">${starIcon}</span>
          ${
            lang !== 'off'
              ? `
                <div class="dw-reward-copy">
                  <span class="dw-reward-kicker">${escapeHtml(kicker)}</span>
                  <strong class="dw-reward-title">${escapeHtml(starTitle)}</strong>
                </div>
              `
              : `<span class="dw-reward-plus">+1 ★</span>`
          }
        </div>
      `,
      3400
    );

    if (res.newlyUnlockedCosmetics.length > 0) {
      for (const cosmeticId of res.newlyUnlockedCosmetics) {
        const cosmetic = getCosmeticById(cosmeticId);
        const giftLabel = cosmetic
          ? getLocalizedLabel(lang, cosmetic.labelId, cosmetic.labelEn)
          : '';
        const giftKicker = getLocalizedLabel(lang, 'Kostum Terbuka!', 'Costume Unlocked!');
        pushRewardToast(
          `
            <div class="dw-gift-toast">
              <span class="dw-gift-icon" aria-hidden="true">🎁</span>
              <span class="dw-gift-item-icon" aria-hidden="true">${cosmetic?.icon ?? '✨'}</span>
              ${
                lang !== 'off'
                  ? `
                    <div class="dw-reward-copy">
                      <span class="dw-reward-kicker">${escapeHtml(giftKicker)}</span>
                      <strong class="dw-reward-title">${escapeHtml(giftLabel)}</strong>
                    </div>
                  `
                  : `<span class="dw-reward-plus">🎒</span>`
              }
            </div>
          `,
          3800
        );
      }
    }

    return true;
  };

  const renderTopBar = () => {
    if (disposed) return;
    const progress = getProgress();
    const settings = getSettings();
    const lang = settings.labelLang;
    const earnedSet = new Set(progress.earnedStarIds);

    const isHub = currentScreen === 'hub';
    const backIcon = isHub ? '🏠' : '⬅️';
    const backAria = isHub ? 'Back to KiddoPlay Hub' : 'Back to Discovery Islands';

    let starPillHtml = '';
    if (currentScreen === 'hub') {
      starPillHtml = `
        <button type="button" class="dw-star-pill" data-open-journal="1" aria-label="Explorer Stars">
          <span class="dw-star-pill-icon" aria-hidden="true">⭐</span>
          <span class="dw-star-pill-val">${progress.earnedStarIds.length}/${TOTAL_DISCOVERY_STARS}</span>
        </button>
      `;
    } else {
      const zoneDef = getZoneById(currentScreen);
      const zoneStars = getZoneStars(currentScreen);
      const zoneEarned = zoneStars.filter((s) => earnedSet.has(s.id)).length;
      starPillHtml = `
        <button
          type="button"
          class="dw-star-pill is-zone"
          data-open-journal="1"
          style="--dw-zone-accent: ${zoneDef.accent};"
          aria-label="${escapeHtml(zoneDef.labelEn)} Stars"
        >
          <span class="dw-star-pill-icon" aria-hidden="true">${zoneDef.icon}</span>
          <span class="dw-star-pill-val">${zoneEarned}/6 ⭐</span>
        </button>
      `;
    }

    topLeftEl.innerHTML = `
      <button type="button" class="dw-round-btn dw-back-btn" data-dw-back="1" aria-label="${backAria}">
        <span aria-hidden="true">${backIcon}</span>
      </button>
      ${starPillHtml}
    `;

    // Center mode/module tabs
    if (currentHud.modeTabs && currentHud.modeTabs.length > 0) {
      topCenterEl.innerHTML = `
        <div class="dw-mode-tabs" role="tablist">
          ${currentHud.modeTabs.map((tab) => renderHudButton(tab, lang, 'dw-mode-tab')).join('')}
        </div>
      `;
    } else {
      topCenterEl.innerHTML = '';
    }

    const avatarEmoji = progress.avatarGender === 'girl' ? '👧' : '👦';
    const unseenExpCount = progress.unseenExperimentIds.length;
    const hasUnseenCosmetic = progress.unseenCosmeticIds.length > 0;

    topRightEl.innerHTML = `
      <button
        type="button"
        class="dw-round-btn dw-avatar-btn"
        data-toggle-avatar="1"
        aria-label="Switch Explorer Avatar"
      >
        <span aria-hidden="true">${avatarEmoji}</span>
      </button>
      <button
        type="button"
        class="dw-round-btn dw-journal-btn"
        data-open-journal="1"
        aria-label="Discovery Journal"
      >
        <span aria-hidden="true">📓</span>
        ${
          unseenExpCount > 0
            ? `<span class="dw-unseen-count">${unseenExpCount}</span>`
            : ''
        }
      </button>
      <button
        type="button"
        class="dw-round-btn dw-wardrobe-btn"
        data-open-wardrobe="1"
        aria-label="Explorer Wardrobe"
      >
        <span aria-hidden="true">🎒</span>
        ${hasUnseenCosmetic ? `<span class="dw-unseen-dot" aria-hidden="true"></span>` : ''}
      </button>
      <button
        type="button"
        class="dw-round-btn dw-gear-btn"
        data-open-parent="1"
        aria-label="Parent Settings"
      >
        <span aria-hidden="true">⚙️</span>
      </button>
    `;
  };

  const renderSecondaryAndBottomHud = () => {
    if (disposed) return;
    const settings = getSettings();
    const lang = settings.labelLang;

    // Secondary row: statusPill, toggleButtons, moonPhase, hintText
    const secondaryChips: string[] = [];

    if (currentHud.statusPill) {
      const sp = currentHud.statusPill;
      const spLabel = getLocalizedLabel(lang, sp.labelId, sp.labelEn);
      const hasProgress = typeof sp.progress === 'number' && typeof sp.max === 'number' && sp.max > 0;
      const pct = hasProgress
        ? Math.max(0, Math.min(100, Math.round((sp.progress! / sp.max!) * 100)))
        : 0;
      const progressText = hasProgress
        ? sp.max === 100
          ? `${Math.round(sp.progress!)}%`
          : `${sp.progress}/${sp.max}`
        : '';

      secondaryChips.push(`
        <div class="dw-status-pill" style="${sp.accent ? `--dw-status-accent: ${sp.accent};` : ''}">
          <span class="dw-status-icon" aria-hidden="true">${sp.icon}</span>
          <div class="dw-status-body">
            ${spLabel ? `<span class="dw-status-label">${escapeHtml(spLabel)}</span>` : ''}
            ${
              hasProgress
                ? `
                  <div class="dw-status-meter">
                    <div class="dw-status-track"><span class="dw-status-fill" style="width: ${pct}%;"></span></div>
                    <span class="dw-status-num">${escapeHtml(progressText)}</span>
                  </div>
                `
                : ''
            }
          </div>
        </div>
      `);
    }

    if (currentHud.toggleButtons && currentHud.toggleButtons.length > 0) {
      secondaryChips.push(`
        <div class="dw-toggle-group">
          ${currentHud.toggleButtons
            .map((btn) => renderHudButton(btn, lang, 'dw-toggle-btn'))
            .join('')}
        </div>
      `);
    }

    if (currentHud.moonPhase) {
      const mp = currentHud.moonPhase;
      const mpLabel = getLocalizedLabel(lang, mp.labelId, mp.labelEn);
      secondaryChips.push(`
        <div class="dw-moon-widget ${mp.isEclipse ? 'is-eclipse' : ''}">
          ${renderMoonPhaseSvg(mp)}
          ${mpLabel ? `<span class="dw-moon-label">${escapeHtml(mpLabel)}</span>` : ''}
        </div>
      `);
    }

    const hintStr =
      lang !== 'off' && currentHud.hintText
        ? getLocalizedLabel(lang, currentHud.hintText.id, currentHud.hintText.en)
        : '';

    secondaryEl.innerHTML = `
      ${secondaryChips.length > 0 ? `<div class="dw-secondary-row">${secondaryChips.join('')}</div>` : ''}
      ${hintStr ? `<div class="dw-hint-pill">${escapeHtml(hintStr)}</div>` : ''}
    `;

    // Bottom joystick visibility (keep DOM mounted so dragging is never interrupted)
    const showJoy = Boolean(currentHud.showJoystick);
    if (showJoy) {
      joystickSlotEl.classList.remove('dw-hidden');
    } else {
      joystickSlotEl.classList.add('dw-hidden');
      resetJoystick();
    }

    // Bottom tray items
    if (currentHud.trayItems && currentHud.trayItems.length > 0) {
      traySlotEl.innerHTML = `
        <div class="dw-tray-dock">
          ${currentHud.trayItems.map((item) => renderHudButton(item, lang, 'dw-tray-btn')).join('')}
        </div>
      `;
    } else {
      traySlotEl.innerHTML = '';
    }

    // Bottom-right primary action button
    if (currentHud.primaryAction) {
      primarySlotEl.innerHTML = renderHudButton(currentHud.primaryAction, lang, 'dw-primary-btn');
    } else {
      primarySlotEl.innerHTML = '';
    }
  };

  const renderHudAll = () => {
    renderTopBar();
    renderSecondaryAndBottomHud();
  };

  const openJournal = () => {
    closeActiveModal?.();
    closeActiveModal = openDiscoveryJournalModal({
      profileId,
      audio,
      onJumpToZone: (zoneId: DiscoveryZoneId) => {
        closeActiveModal = null;
        if (currentScreen !== zoneId) {
          switchScene(zoneId);
        }
      },
      onClose: () => {
        closeActiveModal = null;
      },
    });
  };

  const openWardrobe = () => {
    closeActiveModal?.();
    closeActiveModal = openDiscoveryWardrobeModal({
      profileId,
      audio,
      onClose: () => {
        closeActiveModal = null;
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
    renderHudAll();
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
      openJournal();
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
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(nextW, nextH, false);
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

    audio.dispose();
    renderer.dispose();
    container.innerHTML = '';
  };
}
