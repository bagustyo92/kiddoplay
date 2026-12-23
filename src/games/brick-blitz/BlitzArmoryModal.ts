import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { BALL_TRAILS, PADDLE_SKINS, getBallTrail, getPaddleSkin } from './cosmetics';
import { BLITZ_ICONS } from './icons';
import { renderCosmeticPreview } from './renderer';
import { MAX_BRICK_BLITZ_STARS } from './types';

type ArmoryTab = 'paddles' | 'trails';

/**
 * Armory modal for Brick Blitz cosmetics (8 Paddle Skins and 8 Ball Trails).
 * Renders a live Canvas preview via renderCosmeticPreview(), enforces strict
 * disabled state on locked items, supports Escape to close, and restores focus.
 */
export function openBlitzArmoryModal(
  profileId: ProfileId,
  onClose: () => void,
  previewSegmentIndex = 0
): () => void {
  const previousFocus =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop bb-modal-backdrop';

  let activeTab: ArmoryTab = 'paddles';
  let rafId: number | null = null;
  let closed = false;
  let startTimeMs = performance.now();

  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  const stopPreviewLoop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const onReducedMotionChange = () => {
    if (closed) return;
    const canvas = backdrop.querySelector<HTMLCanvasElement>('.bb-armory-canvas');
    if (canvas) {
      startTimeMs = performance.now();
      startPreviewLoop(canvas);
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    stopPreviewLoop();
    window.removeEventListener('keydown', onKeyDown);
    reducedMotionQuery?.removeEventListener('change', onReducedMotionChange);
    unsubscribe();
    backdrop.remove();
    onClose();
    if (previousFocus && document.contains(previousFocus)) {
      previousFocus.focus();
    } else {
      document.querySelector<HTMLElement>('[data-action="open-armory"]')?.focus();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      audioManager.playTap();
      close();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = Array.from(
        backdrop.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !backdrop.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !backdrop.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const startPreviewLoop = (canvas: HTMLCanvasElement) => {
    stopPreviewLoop();
    const renderFrame = (nowMs: number) => {
      if (closed) return;
      const bb = appStore.getProfile(profileId).brickBlitz;
      const paddle = getPaddleSkin(bb.selectedPaddleId);
      const trail = getBallTrail(bb.selectedTrailId);
      const elapsedSec = (nowMs - startTimeMs) / 1000;
      renderCosmeticPreview(canvas, paddle, trail, previewSegmentIndex, elapsedSec);

      if (!reducedMotionQuery?.matches) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };
    renderFrame(performance.now());
  };

  const render = () => {
    const bb = appStore.getProfile(profileId).brickBlitz;
    const totalStars = Object.values(bb.starsByLevel).reduce((sum, n) => sum + n, 0);
    const activePaddle = getPaddleSkin(bb.selectedPaddleId);
    const activeTrail = getBallTrail(bb.selectedTrailId);
    const unlockedPaddles = new Set(bb.unlockedPaddleIds);
    const unlockedTrails = new Set(bb.unlockedTrailIds);

    backdrop.innerHTML = `
      <div
        class="bb-modal bb-armory-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bb-armory-title"
      >
        <div class="bb-modal-header">
          <div class="bb-modal-title-group">
            <span class="bb-inline-icon bb-accent-icon">${BLITZ_ICONS.armory}</span>
            <h2 id="bb-armory-title">Vault Armory</h2>
          </div>
          <div class="bb-armory-summary">
            <span class="bb-meta-chip">
              <span class="bb-chip-icon">${BLITZ_ICONS.starFull}</span>
              ${totalStars} / ${MAX_BRICK_BLITZ_STARS}
            </span>
            <button
              type="button"
              class="bb-icon-btn bb-modal-close"
              aria-label="Close Vault Armory"
            >
              ${BLITZ_ICONS.close}
            </button>
          </div>
        </div>

        <div class="bb-armory-preview-strip">
          <div class="bb-armory-canvas-frame">
            <canvas
              class="bb-armory-canvas"
              width="320"
              height="124"
              aria-label="Live preview of ${activePaddle.name} paddle and ${activeTrail.name} ball trail"
            ></canvas>
          </div>
          <div class="bb-armory-equipped">
            <div class="bb-equipped-row">
              <span class="bb-equipped-label">Paddle</span>
              <strong class="bb-equipped-val">${activePaddle.name}</strong>
            </div>
            <div class="bb-equipped-row">
              <span class="bb-equipped-label">Trail</span>
              <strong class="bb-equipped-val">${activeTrail.name}</strong>
            </div>
          </div>
        </div>

        <div class="bb-tab-row" role="tablist" aria-label="Armory Categories">
          <button
            type="button"
            role="tab"
            id="bb-tab-paddles"
            aria-selected="${activeTab === 'paddles' ? 'true' : 'false'}"
            aria-controls="bb-panel-items"
            class="bb-tab-btn ${activeTab === 'paddles' ? 'is-active' : ''}"
            data-armory-tab="paddles"
          >
            Paddles (${unlockedPaddles.size}/${PADDLE_SKINS.length})
          </button>
          <button
            type="button"
            role="tab"
            id="bb-tab-trails"
            aria-selected="${activeTab === 'trails' ? 'true' : 'false'}"
            aria-controls="bb-panel-items"
            class="bb-tab-btn ${activeTab === 'trails' ? 'is-active' : ''}"
            data-armory-tab="trails"
          >
            Trails (${unlockedTrails.size}/${BALL_TRAILS.length})
          </button>
        </div>

        <div
          id="bb-panel-items"
          role="tabpanel"
          aria-labelledby="${activeTab === 'paddles' ? 'bb-tab-paddles' : 'bb-tab-trails'}"
          class="bb-armory-grid"
        >
          ${
            activeTab === 'paddles'
              ? PADDLE_SKINS.map((skin) => {
                  const unlocked = unlockedPaddles.has(skin.id);
                  const selected = bb.selectedPaddleId === skin.id;
                  return `
                    <button
                      type="button"
                      class="bb-cosmetic-card ${selected ? 'is-selected' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}"
                      data-select-paddle="${skin.id}"
                      ${unlocked ? '' : 'disabled'}
                      aria-pressed="${selected ? 'true' : 'false'}"
                    >
                      <div class="bb-cosmetic-head">
                        <span class="bb-swatch-trio" aria-hidden="true">
                          <span class="bb-swatch-bar" style="background:${skin.bodyFill}; border-color:${skin.edgeStroke};"></span>
                          <span class="bb-swatch-core" style="background:${skin.coreAccent};"></span>
                        </span>
                        <span class="bb-cosmetic-state">
                          ${selected ? 'On' : unlocked ? '' : `<span class="bb-lock-inline">${BLITZ_ICONS.lock}</span>`}
                        </span>
                      </div>
                      <strong class="bb-cosmetic-name">${skin.name}</strong>
                      <span class="bb-cosmetic-hint">${skin.unlockHint}</span>
                    </button>
                  `;
                }).join('')
              : BALL_TRAILS.map((trail) => {
                  const unlocked = unlockedTrails.has(trail.id);
                  const selected = bb.selectedTrailId === trail.id;
                  return `
                    <button
                      type="button"
                      class="bb-cosmetic-card ${selected ? 'is-selected' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}"
                      data-select-trail="${trail.id}"
                      ${unlocked ? '' : 'disabled'}
                      aria-pressed="${selected ? 'true' : 'false'}"
                    >
                      <div class="bb-cosmetic-head">
                        <span class="bb-swatch-trio" aria-hidden="true">
                          <span class="bb-swatch-tail" style="background:${trail.tailColor};"></span>
                          <span class="bb-swatch-dot" style="background:${trail.headColor}; border-color:${trail.sparkColor};"></span>
                        </span>
                        <span class="bb-cosmetic-state">
                          ${selected ? 'On' : unlocked ? '' : `<span class="bb-lock-inline">${BLITZ_ICONS.lock}</span>`}
                        </span>
                      </div>
                      <strong class="bb-cosmetic-name">${trail.name}</strong>
                      <span class="bb-cosmetic-hint">${trail.unlockHint}</span>
                    </button>
                  `;
                }).join('')
          }
        </div>
      </div>
    `;

    backdrop.querySelector('.bb-modal-close')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-armory-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.armoryTab as ArmoryTab | undefined;
        if (nextTab && nextTab !== activeTab) {
          audioManager.playTap();
          activeTab = nextTab;
          render();
        }
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-select-paddle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const paddleId = btn.dataset.selectPaddle;
        if (!paddleId || btn.disabled) return;
        audioManager.playTap();
        appStore.selectBrickBlitzPaddle(profileId, paddleId);
      });
    });

    backdrop.querySelectorAll<HTMLButtonElement>('[data-select-trail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trailId = btn.dataset.selectTrail;
        if (!trailId || btn.disabled) return;
        audioManager.playTap();
        appStore.selectBrickBlitzTrail(profileId, trailId);
      });
    });

    const canvas = backdrop.querySelector<HTMLCanvasElement>('.bb-armory-canvas');
    if (canvas) {
      startTimeMs = performance.now();
      startPreviewLoop(canvas);
    }
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      audioManager.playTap();
      close();
    }
  });

  const unsubscribe = appStore.subscribe(() => {
    if (!closed) {
      render();
    }
  });

  window.addEventListener('keydown', onKeyDown);
  reducedMotionQuery?.addEventListener('change', onReducedMotionChange);
  document.body.appendChild(backdrop);
  render();

  const closeBtn = backdrop.querySelector<HTMLButtonElement>('.bb-modal-close');
  closeBtn?.focus();

  return close;
}
