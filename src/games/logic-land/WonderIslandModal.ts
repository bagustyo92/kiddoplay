import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { heldControl, holdFocus } from './dialog';
import { picture, plainTitle } from './glyphs';
import { CONTROLS } from './icons';
import { getWonderToy, WONDER_TOYS } from './island';
import { islandScene } from './scenes';
import { renderIsland, renderToy } from './toys';
import { resolveLabel, type WonderToyDef } from './types';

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

  const opener = document.activeElement as HTMLElement | null;
  const lang = appStore.getState().logicLandSettings.labelLang;
  const nameOf = (toy: WonderToyDef): string => plainTitle(resolveLabel(toy.title, lang === 'off' ? 'id' : lang));

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop ll-root ll-veil';
  overlay.innerHTML = `
    <div class="ll-sheet ll-island" role="dialog" aria-modal="true" aria-label="Wonder Island" tabindex="-1">
      <header class="ll-sheet-bar">
        <span class="ll-sheet-art">${renderIsland()}</span>
        <h2>${lang === 'en' ? 'Wonder Island' : 'Pulau Ajaib'}</h2>
        <span class="ll-count">${picture('🎁')}<b data-owned></b><small>/${WONDER_TOYS.length}</small></span>
        <button type="button" class="ll-btn ll-clear-island-btn" aria-label="Clear island">${CONTROLS.tidy}</button>
        <button type="button" class="ll-btn ll-close-btn" aria-label="Close">${CONTROLS.close}</button>
      </header>
      <div class="ll-island-stage">
        <div class="ll-scene">${islandScene()}</div>
        <div class="ll-island-layer"></div>
      </div>
      <div class="ll-toybox"></div>
    </div>`;

  const dialog = overlay.querySelector<HTMLElement>('.ll-island')!;
  const stage = overlay.querySelector<HTMLElement>('.ll-island-stage')!;
  const layer = overlay.querySelector<HTMLElement>('.ll-island-layer')!;
  const toybox = overlay.querySelector<HTMLElement>('.ll-toybox')!;
  const tidyBtn = overlay.querySelector<HTMLButtonElement>('.ll-clear-island-btn')!;

  let closed = false;
  let selectedInstanceId: string | null = null;
  let releaseFocus: () => void = () => {};

  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    overlay.remove();
    onClose();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else document.querySelector<HTMLElement>('.ll-island-pill')?.focus({ preventScroll: true });
  };

  const closeWithTap = () => {
    audioManager.playTap();
    close();
  };

  const progress = () => appStore.getState().profiles[profileId].logicLand;

  const drawToybox = () => {
    const owned = new Set(progress().unlockedToyIds);
    const rank = (id: string): number => (id === highlightToyId ? 0 : owned.has(id) ? 1 : 2);
    overlay.querySelector('[data-owned]')!.textContent = String(owned.size);
    toybox.innerHTML = [...WONDER_TOYS]
      .sort((a, b) => rank(a.id) - rank(b.id))
      .map((toy) => {
        const has = owned.has(toy.id);
        return `
          <button type="button" class="ll-tile ll-toy ${has ? '' : 'is-shut'} ${toy.id === highlightToyId ? 'is-fresh' : ''}" data-tray-toy="${toy.id}" ${has ? '' : 'disabled'}
            aria-label="${has ? nameOf(toy) : 'Locked toy'}">
            <span class="ll-token">${renderToy(toy.id, !has)}</span>
            ${has ? '' : `<span class="ll-toy-lock">${picture('🔒')}</span>`}
          </button>`;
      })
      .join('');

    toybox.querySelectorAll<HTMLButtonElement>('[data-tray-toy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const toyId = btn.dataset.trayToy!;
        const placed = appStore.placeLogicIslandToy(profileId, toyId, 20 + Math.random() * 60, 44 + Math.random() * 34);
        if (!placed) return;
        selectedInstanceId = placed.instanceId;
        audioManager.playToyBoop(getWonderToy(toyId).soundVariant);
        drawIsland();
      });
    });
  };

  const drawIsland = () => {
    const held = layer.contains(document.activeElement) ? heldControl(document.activeElement as HTMLElement) : '';
    const { islandPlacements: placements } = progress();
    tidyBtn.classList.toggle('is-idle', placements.length === 0);
    tidyBtn.disabled = placements.length === 0;
    layer.innerHTML = placements
      .map((spot) => {
        const selected = selectedInstanceId === spot.instanceId;
        return `
          <div class="ll-placed ${selected ? 'is-selected' : ''}" style="left:${spot.xPct}%;top:${spot.yPct}%">
            <button type="button" class="ll-placed-toy" data-instance-id="${spot.instanceId}" data-toy-id="${spot.toyId}" aria-label="${nameOf(getWonderToy(spot.toyId))}">${renderToy(spot.toyId)}</button>
            ${selected ? `<button type="button" class="ll-btn ll-put-away" data-remove-id="${spot.instanceId}" aria-label="Remove">${CONTROLS.close}</button>` : ''}
          </div>`;
      })
      .join('');
    layer.querySelectorAll<HTMLButtonElement>('.ll-placed-toy').forEach(bindToy);
    layer.querySelector<HTMLButtonElement>('[data-remove-id]')?.addEventListener('click', (e) => {
      audioManager.playTap();
      selectedInstanceId = null;
      appStore.removeLogicIslandToy(profileId, (e.currentTarget as HTMLElement).dataset.removeId!);
      drawIsland();
      if (!dialog.contains(document.activeElement)) dialog.focus({ preventScroll: true });
    });
    if (held) layer.querySelector<HTMLElement>(held)?.focus({ preventScroll: true });
  };

  const bindToy = (el: HTMLButtonElement) => {
    const instanceId = el.dataset.instanceId!;
    const toy = getWonderToy(el.dataset.toyId!);
    const spot = el.parentElement!;
    let startX = 0;
    let startY = 0;
    let moved = false;
    let dragging = false;

    const where = (e: PointerEvent): [number, number] => {
      const rect = stage.getBoundingClientRect();
      return [
        Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100)),
        Math.max(14, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100)),
      ];
    };

    const play = () => {
      audioManager.playToyBoop(toy.soundVariant);
      selectedInstanceId = instanceId;
      el.classList.remove(`is-${toy.animStyle}`);
      void el.offsetWidth;
      el.classList.add(`is-${toy.animStyle}`);
      setTimeout(() => {
        if (!closed) drawIsland();
      }, 320);
    };

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      el.setPointerCapture(e.pointerId);
      spot.classList.add('is-dragging');
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 8) moved = true;
      if (moved) {
        const [x, y] = where(e);
        spot.style.left = `${x}%`;
        spot.style.top = `${y}%`;
      }
    });

    const finish = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      spot.classList.remove('is-dragging');
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      if (moved) {
        appStore.moveLogicIslandToy(profileId, instanceId, ...where(e));
        audioManager.playSlotSnap();
      } else {
        play();
      }
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
    // A click without a pointer comes from the keyboard.
    el.addEventListener('click', (e) => {
      if (e.detail === 0) play();
    });
  };

  overlay.querySelector('.ll-close-btn')!.addEventListener('click', closeWithTap);
  tidyBtn.addEventListener('click', () => {
    audioManager.playGentleBoing();
    selectedInstanceId = null;
    appStore.clearLogicIsland(profileId);
    drawIsland();
    dialog.focus({ preventScroll: true });
  });
  stage.addEventListener('pointerdown', (e) => {
    if (!selectedInstanceId || (e.target as HTMLElement).closest('.ll-placed')) return;
    selectedInstanceId = null;
    drawIsland();
  });
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  drawToybox();
  drawIsland();
  releaseFocus = holdFocus(dialog, closeWithTap);

  return close;
}
