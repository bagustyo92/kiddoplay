import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import {
  getTurboCarById,
  renderTurboCarPreviewSvg,
  renderTurboPaintSwatchSvg,
  renderTurboTrailPreviewSvg,
  TURBO_CARS,
  TURBO_PAINTS,
  TURBO_TRAILS,
} from './garage';

export function openTurboGarageModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop tt-garage-backdrop';

  let justUnlockedId: string | null = null;
  let sparkleTimer: number | null = null;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    if (sparkleTimer !== null) {
      window.clearTimeout(sparkleTimer);
      sparkleTimer = null;
    }
    overlay.remove();
    onClose();
  };

  const render = () => {
    const prog = appStore.getProfile(profileId).turbo;
    const selectedCar = getTurboCarById(prog.selectedCarId);
    const unlockedCount = prog.unlockedCarIds.length;

    overlay.innerHTML = `
      <div class="modal-card tt-garage-card" role="dialog" aria-modal="true" aria-label="Garage">
        <div class="modal-header tt-garage-header">
          <div class="tt-garage-badges">
            <span class="tt-garage-count-pill" aria-label="${unlockedCount} of ${TURBO_CARS.length} cars">
              <span>🚗</span>
              <span>${unlockedCount}/${TURBO_CARS.length}</span>
            </span>
            <span class="tt-garage-coin-pill" aria-label="${prog.coinBank} coins">
              <span>🪙</span>
              <span class="tt-garage-coin-val">${prog.coinBank}</span>
            </span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div
          class="tt-garage-preview ${justUnlockedId ? 'celebrating' : ''}"
          style="background: ${selectedCar.previewBg}; border-color: ${selectedCar.borderColor};"
        >
          <div class="tt-preview-stage">
            <div class="tt-preview-trail" aria-hidden="true">
              ${renderTurboTrailPreviewSvg(prog.selectedTrailId)}
            </div>
            <div class="tt-preview-car-wrap">
              <div class="tt-preview-driver" aria-hidden="true">
                ${renderAvatarSvg(profileId)}
              </div>
              <div class="tt-preview-car">
                ${renderTurboCarPreviewSvg(prog.selectedCarId, prog.selectedPaintId)}
              </div>
            </div>
          </div>
          ${
            justUnlockedId
              ? `<div class="tt-unlock-burst" aria-hidden="true">
                   <span class="tt-spark s1">✨</span>
                   <span class="tt-spark s2">⭐</span>
                   <span class="tt-spark s3">🎉</span>
                   <span class="tt-spark s4">✨</span>
                 </div>`
              : ''
          }
        </div>

        <div class="tt-garage-section">
          <div class="tt-garage-section-icon" aria-hidden="true">🏎️</div>
          <div class="tt-car-grid">
            ${TURBO_CARS.map((car) => {
              const unlocked = prog.unlockedCarIds.includes(car.id);
              const selected = prog.selectedCarId === car.id;
              const affordable = !unlocked && prog.coinBank >= car.price;
              const isFresh = justUnlockedId === car.id;

              return `
                <button
                  class="tt-car-tile ${selected ? 'selected' : ''} ${
                    unlocked ? 'unlocked' : affordable ? 'affordable' : 'locked'
                  } ${isFresh ? 'fresh-pop' : ''}"
                  type="button"
                  data-car-id="${car.id}"
                  style="--tile-bg: ${car.previewBg}; --tile-border: ${car.borderColor};"
                  aria-label="${car.name}${unlocked ? '' : ` (${car.price} coins)`}"
                >
                  <span class="tt-car-tile-svg">
                    ${renderTurboCarPreviewSvg(car.id, prog.selectedPaintId)}
                  </span>
                  ${
                    unlocked
                      ? selected
                        ? `<span class="tt-tile-check" aria-hidden="true">✓</span>`
                        : ''
                      : `<span class="tt-car-price-pill ${affordable ? 'can-buy' : ''}">
                           ${affordable ? '✨ ' : ''}🪙 ${car.price}
                         </span>
                         ${affordable ? '' : `<span class="tt-tile-lock" aria-hidden="true">${ICONS.lock}</span>`}`
                  }
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="tt-garage-section">
          <div class="tt-garage-section-icon" aria-hidden="true">🎨</div>
          <div class="tt-paint-row">
            ${TURBO_PAINTS.map((paint) => {
              const selected = prog.selectedPaintId === paint.id;
              return `
                <button
                  class="tt-paint-btn ${selected ? 'selected' : ''}"
                  type="button"
                  data-paint-id="${paint.id}"
                  aria-label="${paint.name}"
                >
                  <span class="tt-paint-svg">${renderTurboPaintSwatchSvg(paint.id)}</span>
                  ${selected ? `<span class="tt-swatch-check" aria-hidden="true">✓</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="tt-garage-section">
          <div class="tt-garage-section-icon" aria-hidden="true">💨</div>
          <div class="tt-trail-row">
            ${TURBO_TRAILS.map((trail) => {
              const selected = prog.selectedTrailId === trail.id;
              return `
                <button
                  class="tt-trail-chip ${selected ? 'selected' : ''}"
                  type="button"
                  data-trail-id="${trail.id}"
                  aria-label="${trail.name}"
                >
                  <span class="tt-trail-emoji" aria-hidden="true">${trail.emoji}</span>
                  <span class="tt-trail-svg">${renderTurboTrailPreviewSvg(trail.id)}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="tt-garage-footer">
          <button class="pill-btn tt-garage-done-btn" type="button" aria-label="Done">✓</button>
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelector('.tt-garage-done-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-car-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const carId = btn.dataset.carId!;
        const car = getTurboCarById(carId);
        const latest = appStore.getProfile(profileId).turbo;

        if (latest.unlockedCarIds.includes(car.id)) {
          justUnlockedId = null;
          appStore.setTurboCosmetics(profileId, { carId: car.id });
          audioManager.playCoin(3);
          render();
          return;
        }

        if (latest.coinBank >= car.price) {
          const ok = appStore.unlockTurboCar(profileId, car.id, car.price);
          if (ok) {
            justUnlockedId = car.id;
            audioManager.playCapsulePop();
            if (sparkleTimer !== null) window.clearTimeout(sparkleTimer);
            sparkleTimer = window.setTimeout(() => {
              sparkleTimer = null;
              justUnlockedId = null;
              if (!closed) {
                overlay.querySelector('.tt-garage-preview')?.classList.remove('celebrating');
                overlay.querySelector('.tt-unlock-burst')?.remove();
              }
            }, 1600);
            render();
          }
          return;
        }

        // Unaffordable locked car: gentle shake + playful bump SFX
        audioManager.playBump();
        btn.classList.remove('tt-shake');
        void btn.offsetWidth;
        btn.classList.add('tt-shake');
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-paint-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const paintId = btn.dataset.paintId!;
        justUnlockedId = null;
        appStore.setTurboCosmetics(profileId, { paintId });
        audioManager.playTap();
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-trail-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const trailId = btn.dataset.trailId!;
        justUnlockedId = null;
        appStore.setTurboCosmetics(profileId, { trailId });
        audioManager.playTap();
        render();
      });
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      audioManager.playTap();
      close();
    }
  });

  document.body.appendChild(overlay);
  render();

  return close;
}
