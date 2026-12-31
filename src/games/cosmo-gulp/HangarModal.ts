import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import {
  COSMO_GULP_PILOTS,
  COSMO_GULP_RINGS,
  COSMO_GULP_TRAILS,
  getCosmeticById,
} from './catalog';
import {
  CG_ICONS,
  renderPilotPortraitSvg,
  renderRingPreviewSvg,
  renderTrailPreviewSvg,
} from './icons';
import type {
  CosmeticItemDef,
  CosmeticSlot,
  CosmoGulpPilotId,
  CosmoGulpRingId,
  CosmoGulpTrailId,
} from './types';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]';

/** Traps Tab inside the topmost open dialog and routes Escape to onEscape. */
export function holdDialogFocus(dialog: HTMLElement, onEscape: () => void): () => void {
  const isTopmost = (): boolean => {
    const backdrops = document.querySelectorAll('.modal-backdrop');
    if (backdrops.length === 0) return true;
    const mine = dialog.closest('.modal-backdrop');
    return !mine || backdrops[backdrops.length - 1] === mine;
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!isTopmost()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => !el.hidden && el.offsetParent !== null
    );
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const outside = !active || active === dialog || !dialog.contains(active);
    if (e.shiftKey && (outside || active === first)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (outside || active === last)) {
      e.preventDefault();
      first.focus();
    }
  };

  document.addEventListener('keydown', onKeyDown);
  dialog.focus({ preventScroll: true });
  return () => document.removeEventListener('keydown', onKeyDown);
}

export interface HangarModalOptions {
  profileId: ProfileId;
  initialTab?: CosmeticSlot;
  onClose: () => void;
  onChanged?: () => void;
  onTap?: () => void;
  onPurchase?: () => void;
}

const TABS: readonly { slot: CosmeticSlot; label: string }[] = [
  { slot: 'pilot', label: 'Pilots' },
  { slot: 'ring', label: 'Rings' },
  { slot: 'trail', label: 'Trails' },
];

export function openHangarModal(opts: HangarModalOptions): () => void {
  const { profileId, onClose, onChanged, onTap, onPurchase } = opts;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

  let activeTab: CosmeticSlot = opts.initialTab ?? 'pilot';
  let closed = false;

  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop cg-root cg-modal-backdrop';

  backdrop.innerHTML = `
    <div class="cg-dialog cg-hangar-dialog" role="dialog" aria-modal="true" aria-labelledby="cg-hangar-title" tabindex="-1">
      <div class="cg-dialog-head">
        <span class="cg-head-emblem" aria-hidden="true">${CG_ICONS.hangar}</span>
        <h2 id="cg-hangar-title" class="cg-dialog-title">Alien Hangar</h2>
        <div class="cg-stat-pill cg-coin-pill" data-el="coins" role="img" aria-label="0 coins">
          <span class="cg-ico-sm">${CG_ICONS.coin}</span>
          <strong data-el="coins-num">0</strong>
        </div>
        <button type="button" class="cg-btn cg-icon-btn" data-action="close" aria-label="Close hangar">
          ${CG_ICONS.close}
        </button>
      </div>

      <div class="cg-hangar-loadout" aria-label="Equipped loadout">
        <div class="cg-loadout-chip">
          <span class="cg-loadout-art" data-el="eq-pilot-art"></span>
          <span class="cg-loadout-name" data-el="eq-pilot-name"></span>
        </div>
        <div class="cg-loadout-chip">
          <span class="cg-loadout-art" data-el="eq-ring-art"></span>
          <span class="cg-loadout-name" data-el="eq-ring-name"></span>
        </div>
        <div class="cg-loadout-chip">
          <span class="cg-loadout-art" data-el="eq-trail-art"></span>
          <span class="cg-loadout-name" data-el="eq-trail-name"></span>
        </div>
      </div>

      <div class="cg-hangar-tabs" role="tablist" aria-label="Hangar categories">
        ${TABS.map(
          (tab) => `
            <button
              type="button"
              role="tab"
              class="cg-btn cg-tab-btn"
              id="cg-tab-${tab.slot}"
              data-tab="${tab.slot}"
              aria-selected="${tab.slot === activeTab}"
              aria-controls="cg-panel-${tab.slot}"
            >${tab.label}</button>
          `
        ).join('')}
      </div>

      <div
        class="cg-hangar-grid"
        role="tabpanel"
        id="cg-panel-${activeTab}"
        aria-labelledby="cg-tab-${activeTab}"
        data-el="grid"
      ></div>

      <div class="cg-dialog-foot">
        <button type="button" class="cg-btn cg-btn-primary cg-btn-done" data-action="done">
          <span class="cg-ico-sm">${CG_ICONS.check}</span>
          <span>Done</span>
        </button>
      </div>
    </div>
  `;

  const dialog = backdrop.querySelector<HTMLElement>('.cg-dialog')!;
  const coinsPill = backdrop.querySelector<HTMLElement>('[data-el="coins"]')!;
  const coinsNum = backdrop.querySelector<HTMLElement>('[data-el="coins-num"]')!;
  const eqPilotArt = backdrop.querySelector<HTMLElement>('[data-el="eq-pilot-art"]')!;
  const eqPilotName = backdrop.querySelector<HTMLElement>('[data-el="eq-pilot-name"]')!;
  const eqRingArt = backdrop.querySelector<HTMLElement>('[data-el="eq-ring-art"]')!;
  const eqRingName = backdrop.querySelector<HTMLElement>('[data-el="eq-ring-name"]')!;
  const eqTrailArt = backdrop.querySelector<HTMLElement>('[data-el="eq-trail-art"]')!;
  const eqTrailName = backdrop.querySelector<HTMLElement>('[data-el="eq-trail-name"]')!;
  const grid = backdrop.querySelector<HTMLElement>('[data-el="grid"]')!;

  const getItemsForSlot = (slot: CosmeticSlot): readonly CosmeticItemDef[] => {
    if (slot === 'pilot') return COSMO_GULP_PILOTS;
    if (slot === 'ring') return COSMO_GULP_RINGS;
    return COSMO_GULP_TRAILS;
  };

  const renderItemArt = (slot: CosmeticSlot, id: string): string => {
    if (slot === 'pilot') return renderPilotPortraitSvg(id as CosmoGulpPilotId);
    if (slot === 'ring') return renderRingPreviewSvg(id as CosmoGulpRingId);
    return renderTrailPreviewSvg(id as CosmoGulpTrailId);
  };

  const sync = (restoreItemId?: string) => {
    const progress = appStore.getProfile(profileId).cosmoGulp;
    coinsNum.textContent = String(progress.coinBank);
    coinsPill.setAttribute('aria-label', `${progress.coinBank} Cosmic Coins`);

    const eqPilot = getCosmeticById(COSMO_GULP_PILOTS, progress.selectedPilotId);
    const eqRing = getCosmeticById(COSMO_GULP_RINGS, progress.selectedRingId);
    const eqTrail = getCosmeticById(COSMO_GULP_TRAILS, progress.selectedTrailId);
    eqPilotArt.innerHTML = renderPilotPortraitSvg(eqPilot.id);
    eqPilotName.textContent = eqPilot.name;
    eqRingArt.innerHTML = renderRingPreviewSvg(eqRing.id);
    eqRingName.textContent = eqRing.name;
    eqTrailArt.innerHTML = renderTrailPreviewSvg(eqTrail.id);
    eqTrailName.textContent = eqTrail.name;

    backdrop.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((tabBtn) => {
      const selected = tabBtn.dataset.tab === activeTab;
      tabBtn.setAttribute('aria-selected', String(selected));
      tabBtn.classList.toggle('is-active', selected);
    });

    grid.id = `cg-panel-${activeTab}`;
    grid.setAttribute('aria-labelledby', `cg-tab-${activeTab}`);

    const ownedIds =
      activeTab === 'pilot'
        ? progress.unlockedPilotIds
        : activeTab === 'ring'
          ? progress.unlockedRingIds
          : progress.unlockedTrailIds;
    const selectedId =
      activeTab === 'pilot'
        ? progress.selectedPilotId
        : activeTab === 'ring'
          ? progress.selectedRingId
          : progress.selectedTrailId;

    const items = getItemsForSlot(activeTab);
    grid.innerHTML = items
      .map((item) => {
        const owned = ownedIds.includes(item.id);
        const equipped = selectedId === item.id;
        const canAfford = !owned && progress.coinBank >= item.cost;
        const disabled = !owned && !canAfford;

        const ariaLabel = equipped
          ? `${item.name}, equipped`
          : owned
            ? `Equip ${item.name}`
            : canAfford
              ? `Unlock ${item.name} for ${item.cost} coins`
              : `${item.name}, locked, ${item.cost} coins`;

        const badge = equipped
          ? `<span class="cg-item-badge is-active"><span class="cg-ico-xs">${CG_ICONS.check}</span><span>Active</span></span>`
          : owned
            ? `<span class="cg-item-badge is-owned">Equip</span>`
            : canAfford
              ? `<span class="cg-item-badge is-buy"><span class="cg-ico-xs">${CG_ICONS.coin}</span><span>${item.cost}</span></span>`
              : `<span class="cg-item-badge is-locked"><span class="cg-ico-xs">${CG_ICONS.lock}</span><span>${item.cost}</span></span>`;

        return `
          <button
            type="button"
            class="cg-hangar-item ${equipped ? 'is-equipped' : owned ? 'is-owned' : canAfford ? 'is-affordable' : 'is-locked'}"
            data-item-id="${item.id}"
            aria-label="${ariaLabel}"
            ${owned ? `aria-pressed="${equipped}"` : ''}
            ${disabled ? 'disabled' : ''}
          >
            <span class="cg-item-art">${renderItemArt(activeTab, item.id)}</span>
            <span class="cg-item-name">${item.name}</span>
            ${badge}
          </button>
        `;
      })
      .join('');

    if (restoreItemId) {
      grid.querySelector<HTMLButtonElement>(`[data-item-id="${restoreItemId}"]`)?.focus();
    }
  };

  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    backdrop.remove();
    if (opener && opener.isConnected) {
      opener.focus();
    }
    onClose();
  };

  const releaseFocus = holdDialogFocus(dialog, close);

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      onTap?.();
      close();
    }
  });

  backdrop.querySelector('[data-action="close"]')?.addEventListener('click', () => {
    onTap?.();
    close();
  });
  backdrop.querySelector('[data-action="done"]')?.addEventListener('click', () => {
    onTap?.();
    close();
  });

  backdrop.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn, idx, list) => {
    btn.addEventListener('click', () => {
      const slot = btn.dataset.tab as CosmeticSlot;
      if (slot === activeTab) return;
      activeTab = slot;
      onTap?.();
      sync();
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const nextIdx = (idx + (e.key === 'ArrowRight' ? 1 : list.length - 1)) % list.length;
      const nextBtn = list[nextIdx];
      activeTab = nextBtn.dataset.tab as CosmeticSlot;
      onTap?.();
      sync();
      nextBtn.focus();
    });
  });

  grid.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-item-id]');
    if (!btn || btn.disabled) return;
    const itemId = btn.dataset.itemId!;
    const item = getItemsForSlot(activeTab).find((entry) => entry.id === itemId);
    if (!item) return;

    const progress = appStore.getProfile(profileId).cosmoGulp;
    const ownedIds =
      activeTab === 'pilot'
        ? progress.unlockedPilotIds
        : activeTab === 'ring'
          ? progress.unlockedRingIds
          : progress.unlockedTrailIds;

    if (ownedIds.includes(itemId)) {
      appStore.setCosmoGulpCosmetics(profileId, {
        pilotId: activeTab === 'pilot' ? itemId : undefined,
        ringId: activeTab === 'ring' ? itemId : undefined,
        trailId: activeTab === 'trail' ? itemId : undefined,
      });
      onTap?.();
      sync(itemId);
      onChanged?.();
      return;
    }

    if (appStore.unlockCosmoGulpCosmetic(profileId, activeTab, itemId, item.cost)) {
      onPurchase?.();
      sync(itemId);
      const card = grid.querySelector<HTMLElement>(`[data-item-id="${itemId}"]`);
      card?.classList.add('just-unlocked');
      onChanged?.();
    }
  });

  document.body.appendChild(backdrop);
  sync();
  return close;
}
