import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getWonderToy, renderWonderIslandBackdropSvg, WONDER_TOYS } from './island';
import { resolveLabel } from './types';

export interface WonderIslandModalOptions {
  profileId: ProfileId;
  highlightToyId?: string | null;
  onClose: () => void;
}

export function openWonderIslandModal({
  profileId,
  highlightToyId = null,
  onClose,
}: WonderIslandModalOptions): () => void {
  appStore.markLogicToysSeen(profileId);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop ll-modal-backdrop';

  let closed = false;
  let selectedInstanceId: string | null = null;

  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    onClose();
  };

  const render = () => {
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const progress = state.profiles[profileId].logicLand;
    const ownedSet = new Set(progress.unlockedToyIds);
    const placements = progress.islandPlacements;

    const sortedToys = [...WONDER_TOYS].sort((a, b) => {
      if (a.id === highlightToyId) return -1;
      if (b.id === highlightToyId) return 1;
      const ao = ownedSet.has(a.id) ? 0 : 1;
      const bo = ownedSet.has(b.id) ? 0 : 1;
      return ao - bo;
    });

    overlay.innerHTML = `
      <div class="ll-island-modal" role="dialog" aria-modal="true" aria-label="Wonder Island">
        <div class="ll-modal-top">
          <div class="ll-modal-title-group">
            <span class="ll-modal-badge">🏝️</span>
            <h2>${lang === 'en' ? 'Wonder Island' : 'Pulau Ajaib'}</h2>
            <span class="ll-count-pill">🎁 ${progress.unlockedToyIds.length} / ${WONDER_TOYS.length}</span>
          </div>
          <div class="ll-modal-top-actions">
            ${
              placements.length > 0
                ? `<button type="button" class="ll-circle-btn ll-clear-island-btn" aria-label="Clear island" title="Clear">🧹</button>`
                : ''
            }
            <button type="button" class="modal-close-btn ll-close-btn" aria-label="Close">✕</button>
          </div>
        </div>

        <div class="ll-island-stage">
          <div class="ll-island-bg">${renderWonderIslandBackdropSvg()}</div>
          <div class="ll-island-layer">
            ${placements
              .map((p) => {
                const toy = getWonderToy(p.toyId);
                const isSelected = selectedInstanceId === p.instanceId;
                return `
                  <div
                    class="ll-placed-toy ${isSelected ? 'is-selected' : ''}"
                    data-instance-id="${p.instanceId}"
                    data-toy-id="${p.toyId}"
                    style="left: ${p.xPct}%; top: ${p.yPct}%;"
                    role="button"
                    tabindex="0"
                    aria-label="${resolveLabel(toy.title, lang === 'off' ? 'id' : lang)}"
                  >
                    ${toy.renderSvg()}
                    ${
                      isSelected
                        ? `<button type="button" class="ll-remove-toy-btn" data-remove-id="${p.instanceId}" aria-label="Remove">✕</button>`
                        : ''
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="ll-toy-tray">
          ${sortedToys
            .map((toy) => {
              const unlocked = ownedSet.has(toy.id);
              const isNew = highlightToyId === toy.id;
              const caption = resolveLabel(toy.title, lang);
              return `
                <button
                  type="button"
                  class="ll-tray-toy ${unlocked ? 'is-unlocked' : 'is-locked'} ${isNew ? 'is-new-glow' : ''}"
                  data-tray-toy="${toy.id}"
                  ${unlocked ? '' : 'disabled'}
                  aria-label="${unlocked ? resolveLabel(toy.title, 'id') : 'Locked toy'}"
                >
                  <div class="ll-tray-toy-art">${toy.renderSvg()}</div>
                  ${caption ? `<span class="ll-tray-toy-name">${caption}</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.ll-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelector('.ll-clear-island-btn')?.addEventListener('click', () => {
      audioManager.playGentleBoing();
      selectedInstanceId = null;
      appStore.clearLogicIsland(profileId);
      render();
    });

    const stage = overlay.querySelector<HTMLElement>('.ll-island-stage')!;

    // Tap background to deselect remove handle
    stage.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.ll-placed-toy')) return;
      if (selectedInstanceId) {
        selectedInstanceId = null;
        render();
      }
    });

    // Tap toy in tray -> spawn onto scenic meadow with sparkle + sound!
    overlay.querySelectorAll<HTMLButtonElement>('[data-tray-toy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const toyId = btn.dataset.trayToy;
        if (!toyId) return;
        const toy = getWonderToy(toyId);
        const xPct = 20 + Math.random() * 60;
        const yPct = 44 + Math.random() * 34;
        const placed = appStore.placeLogicIslandToy(profileId, toyId, xPct, yPct);
        if (placed) {
          selectedInstanceId = placed.instanceId;
          audioManager.playToyBoop(toy.soundVariant);
          render();
        }
      });
    });

    // Drag or tap placed toys
    overlay.querySelectorAll<HTMLElement>('.ll-placed-toy').forEach((el) => {
      const instanceId = el.dataset.instanceId!;
      const toyId = el.dataset.toyId!;
      const toy = getWonderToy(toyId);

      const removeBtn = el.querySelector<HTMLButtonElement>('[data-remove-id]');
      removeBtn?.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      removeBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        audioManager.playTap();
        selectedInstanceId = null;
        appStore.removeLogicIslandToy(profileId, instanceId);
        render();
      });

      let startX = 0;
      let startY = 0;
      let moved = false;
      let dragging = false;

      el.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('.ll-remove-toy-btn')) return;
        e.preventDefault();
        dragging = true;
        moved = false;
        startX = e.clientX;
        startY = e.clientY;
        el.setPointerCapture(e.pointerId);
        el.classList.add('is-dragging');
      });

      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (!moved && Math.hypot(dx, dy) > 8) {
          moved = true;
        }
        if (moved) {
          const rect = stage.getBoundingClientRect();
          const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
          const yPct = Math.max(14, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
          el.style.left = `${xPct}%`;
          el.style.top = `${yPct}%`;
        }
      });

      const finish = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        el.classList.remove('is-dragging');
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
        if (moved) {
          const rect = stage.getBoundingClientRect();
          const xPct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
          const yPct = Math.max(14, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
          appStore.moveLogicIslandToy(profileId, instanceId, xPct, yPct);
          audioManager.playSlotSnap();
        } else {
          // Joyful tap dance & sound!
          audioManager.playToyBoop(toy.soundVariant);
          selectedInstanceId = instanceId;
          el.classList.remove(`ll-anim-${toy.animStyle}`);
          void el.offsetWidth;
          el.classList.add(`ll-anim-${toy.animStyle}`);
          setTimeout(() => {
            if (!closed) render();
          }, 320);
        }
      };

      el.addEventListener('pointerup', finish);
      el.addEventListener('pointercancel', finish);
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();

  return close;
}
