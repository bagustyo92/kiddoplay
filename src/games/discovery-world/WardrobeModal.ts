import { appStore } from '../../core/storage';
import type {
  DiscoveryAvatarGender,
  DiscoveryCosmeticSlot,
  ProfileId,
} from '../../core/types';
import {
  DISCOVERY_COSMETICS,
  TOTAL_DISCOVERY_STARS,
  getLocalizedLabel,
} from './catalog';
import type { DiscoveryAudioBridge } from './types';

export interface DiscoveryWardrobeModalOptions {
  profileId: ProfileId;
  audio: DiscoveryAudioBridge;
  onClose: () => void;
}

const WARDROBE_SLOTS: ReadonlyArray<{
  slot: DiscoveryCosmeticSlot;
  icon: string;
  labelId: string;
  labelEn: string;
}> = [
  { slot: 'head', icon: '🎩', labelId: 'Kepala', labelEn: 'Head' },
  { slot: 'outfit', icon: '👕', labelId: 'Kostum', labelEn: 'Outfit' },
  { slot: 'buddy', icon: '🤖', labelId: 'Mini-Bot', labelEn: 'Mini-Bot' },
  { slot: 'vehiclePaint', icon: '🚜', labelId: 'Cat Kendaraan', labelEn: 'Vehicle Paint' },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openDiscoveryWardrobeModal({
  profileId,
  audio,
  onClose,
}: DiscoveryWardrobeModalOptions): () => void {
  // Clear unseen cosmetic dot immediately on open
  appStore.markDiscoveryCosmeticsSeen(profileId);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop dw-modal-backdrop';

  let activeSlot: DiscoveryCosmeticSlot = 'head';
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', handleKeyDown);
    overlay.remove();
    onClose();
  };

  const handleKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') {
      audio.playUiTap();
      close();
    }
  };

  const render = () => {
    const state = appStore.getState();
    const progress = state.profiles[profileId].discoveryWorld;
    const settings = state.discoveryWorldSettings;
    const lang = settings.labelLang;

    const earnedCount = progress.earnedStarIds.length;
    const unlockedSet = new Set(progress.unlockedCosmeticIds);
    const titleText = getLocalizedLabel(lang, 'Lemari Penjelajah', 'Explorer Wardrobe');
    const boyLabel = getLocalizedLabel(lang, 'Penjelajah Putra', 'Boy Explorer');
    const girlLabel = getLocalizedLabel(lang, 'Penjelajah Putri', 'Girl Explorer');
    const equippedText = getLocalizedLabel(lang, 'Dipakai', 'Equipped');

    const slotTabsHtml = WARDROBE_SLOTS.map((tab) => {
      const slotItems = DISCOVERY_COSMETICS.filter((c) => c.slot === tab.slot);
      const slotUnlocked = slotItems.filter(
        (c) => c.unlockStars === 0 || unlockedSet.has(c.id)
      ).length;
      const tabLabel = getLocalizedLabel(lang, tab.labelId, tab.labelEn);
      const isActive = tab.slot === activeSlot;

      return `
        <button
          type="button"
          class="dw-wardrobe-tab ${isActive ? 'is-active' : ''}"
          data-wardrobe-slot="${tab.slot}"
          aria-pressed="${isActive ? 'true' : 'false'}"
          aria-label="${escapeHtml(tab.labelEn)}"
        >
          <span class="dw-wardrobe-tab-icon">${tab.icon}</span>
          ${tabLabel ? `<span class="dw-wardrobe-tab-label">${escapeHtml(tabLabel)}</span>` : ''}
          <span class="dw-wardrobe-tab-count">${slotUnlocked}/${slotItems.length}</span>
        </button>
      `;
    }).join('');

    const visibleItems = DISCOVERY_COSMETICS.filter((c) => c.slot === activeSlot);
    const itemsGridHtml = visibleItems
      .map((item) => {
        const isUnlocked = item.unlockStars === 0 || unlockedSet.has(item.id);
        const isEquipped = progress.equipped[item.slot] === item.id;
        const itemLabel = getLocalizedLabel(lang, item.labelId, item.labelEn);

        return `
          <button
            type="button"
            class="dw-cosmetic-card ${isUnlocked ? 'is-unlocked' : 'is-locked'} ${
              isEquipped ? 'is-equipped' : ''
            }"
            data-cosmetic-id="${item.id}"
            data-cosmetic-slot="${item.slot}"
            ${isUnlocked ? '' : 'aria-disabled="true"'}
            style="--dw-c-primary: ${item.primaryColor}; --dw-c-secondary: ${item.secondaryColor};"
            aria-label="${escapeHtml(item.labelEn)}"
          >
            ${
              isEquipped
                ? `<span class="dw-cosmetic-check" aria-hidden="true">✓</span>`
                : !isUnlocked
                  ? `<span class="dw-cosmetic-lock">🔒 ${item.unlockStars} ★</span>`
                  : ''
            }
            <div class="dw-cosmetic-swatch">
              <span class="dw-cosmetic-icon">${item.icon}</span>
            </div>
            ${itemLabel ? `<span class="dw-cosmetic-name">${escapeHtml(itemLabel)}</span>` : ''}
            ${
              isEquipped && equippedText
                ? `<span class="dw-cosmetic-status">${escapeHtml(equippedText)}</span>`
                : !isUnlocked
                  ? `<span class="dw-cosmetic-progress">${Math.min(earnedCount, item.unlockStars)}/${item.unlockStars} ★</span>`
                  : ''
            }
          </button>
        `;
      })
      .join('');

    overlay.innerHTML = `
      <div class="modal-card dw-modal-card dw-wardrobe-card" role="dialog" aria-modal="true" aria-label="Explorer Wardrobe">
        <div class="dw-modal-header">
          <div class="dw-modal-title-group">
            <span class="dw-modal-badge-icon" aria-hidden="true">🎒</span>
            ${titleText ? `<h2>${escapeHtml(titleText)}</h2>` : ''}
          </div>
          <div class="dw-modal-header-right">
            <span class="dw-progress-chip dw-chip-star">⭐ ${earnedCount}/${TOTAL_DISCOVERY_STARS}</span>
            <button type="button" class="modal-close-btn dw-modal-close" aria-label="Close">✕</button>
          </div>
        </div>

        <div class="dw-avatar-switcher" role="group" aria-label="Explorer Avatar">
          <button
            type="button"
            class="dw-avatar-choice ${progress.avatarGender === 'boy' ? 'is-active' : ''}"
            data-avatar-gender="boy"
            aria-pressed="${progress.avatarGender === 'boy' ? 'true' : 'false'}"
          >
            <span class="dw-avatar-emoji" aria-hidden="true">👦</span>
            ${boyLabel ? `<span class="dw-avatar-label">${escapeHtml(boyLabel)}</span>` : ''}
            ${progress.avatarGender === 'boy' ? `<span class="dw-avatar-tick" aria-hidden="true">✓</span>` : ''}
          </button>
          <button
            type="button"
            class="dw-avatar-choice ${progress.avatarGender === 'girl' ? 'is-active' : ''}"
            data-avatar-gender="girl"
            aria-pressed="${progress.avatarGender === 'girl' ? 'true' : 'false'}"
          >
            <span class="dw-avatar-emoji" aria-hidden="true">👧</span>
            ${girlLabel ? `<span class="dw-avatar-label">${escapeHtml(girlLabel)}</span>` : ''}
            ${progress.avatarGender === 'girl' ? `<span class="dw-avatar-tick" aria-hidden="true">✓</span>` : ''}
          </button>
        </div>

        <div class="dw-wardrobe-tabs" role="tablist" aria-label="Cosmetic Categories">
          ${slotTabsHtml}
        </div>

        <div class="dw-cosmetic-grid">
          ${itemsGridHtml}
        </div>
      </div>
    `;

    overlay.querySelector('.dw-modal-close')?.addEventListener('click', () => {
      audio.playUiTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-avatar-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gender = btn.dataset.avatarGender as DiscoveryAvatarGender | undefined;
        if (gender !== 'boy' && gender !== 'girl') return;
        appStore.setDiscoveryAvatar(profileId, gender);
        audio.playPop();
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-wardrobe-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.wardrobeSlot as DiscoveryCosmeticSlot | undefined;
        if (!slot || slot === activeSlot) return;
        activeSlot = slot;
        audio.playUiTap();
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-cosmetic-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cosmeticId;
        const slot = btn.dataset.cosmeticSlot as DiscoveryCosmeticSlot | undefined;
        if (!id || !slot) return;
        const item = DISCOVERY_COSMETICS.find((c) => c.id === id);
        if (!item) return;
        const unlocked =
          item.unlockStars === 0 ||
          appStore.getState().profiles[profileId].discoveryWorld.unlockedCosmeticIds.includes(id);
        if (!unlocked) {
          audio.playUiTap();
          btn.classList.remove('dw-shake');
          void btn.offsetWidth;
          btn.classList.add('dw-shake');
          return;
        }
        appStore.equipDiscoveryCosmetic(profileId, slot, id);
        audio.playPop();
        render();
      });
    });
  };

  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) {
      audio.playUiTap();
      close();
    }
  });

  window.addEventListener('keydown', handleKeyDown);
  document.body.appendChild(overlay);
  render();

  return close;
}
