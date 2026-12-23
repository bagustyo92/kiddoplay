import { appStore } from '../../core/storage';
import type {
  DiscoveryAvatarGender,
  DiscoveryCosmeticSlot,
  ProfileId,
} from '../../core/types';
import { DISCOVERY_COSMETICS, TOTAL_DISCOVERY_STARS, getLocalizedLabel } from './catalog';
import { escapeHtml, holdFocus, paint } from './dialog';
import { CONTROLS, drawing, explorerBadge, type DrawingId } from './icons';
import type { PortraitStudio } from './three/studio';
import type { DiscoveryAudioBridge } from './types';

export interface DiscoveryWardrobeModalOptions {
  profileId: ProfileId;
  audio: DiscoveryAudioBridge;
  studio: PortraitStudio;
  onClose: () => void;
}

const SLOTS: ReadonlyArray<{
  slot: DiscoveryCosmeticSlot;
  icon: DrawingId;
  labelId: string;
  labelEn: string;
}> = [
  { slot: 'head', icon: 'hat', labelId: 'Kepala', labelEn: 'Head' },
  { slot: 'outfit', icon: 'shirt', labelId: 'Kostum', labelEn: 'Outfit' },
  { slot: 'buddy', icon: 'bot', labelId: 'Mini-Bot', labelEn: 'Mini-Bot' },
  { slot: 'vehiclePaint', icon: 'roller', labelId: 'Cat', labelEn: 'Paint' },
];
const GENDERS: readonly DiscoveryAvatarGender[] = ['boy', 'girl'];

export function openDiscoveryWardrobeModal({
  profileId,
  audio,
  studio,
  onClose,
}: DiscoveryWardrobeModalOptions): () => void {
  appStore.markDiscoveryCosmeticsSeen(profileId);

  const lang = appStore.getState().discoveryWorldSettings.labelLang;
  const getProgress = () => appStore.getState().profiles[profileId].discoveryWorld;
  const title = getLocalizedLabel(lang, 'Lemari Penjelajah', 'Explorer Wardrobe');
  let activeSlot: DiscoveryCosmeticSlot = 'head';

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop dw-overlay';
  overlay.innerHTML = `
    <div class="dw-cabinet dw-wardrobe" role="dialog" aria-modal="true" aria-label="Explorer Wardrobe" tabindex="-1">
      <header class="dw-cabinet-head">
        <span class="dw-cabinet-icon">${drawing('wardrobe')}</span>
        ${title ? `<h2>${escapeHtml(title)}</h2>` : ''}
        <span class="dw-tally">${drawing('star')}${getProgress().earnedStarIds.length}/${TOTAL_DISCOVERY_STARS}</span>
        <button type="button" class="dw-key dw-close" aria-label="Close">${CONTROLS.close}</button>
      </header>
      <div class="dw-cabinet-body dw-wardrobe-body">
        <div class="dw-mirror">
          <canvas class="dw-photo dw-mirror-photo"></canvas>
          <div class="dw-who" role="group" aria-label="Explorer"></div>
        </div>
        <div class="dw-closet">
          <div class="dw-tabs dw-slot-tabs" role="group" aria-label="Clothes"></div>
          <ul class="dw-hangers"></ul>
        </div>
      </div>
    </div>
  `;
  const mirror = overlay.querySelector<HTMLCanvasElement>('.dw-mirror-photo')!;
  const who = overlay.querySelector<HTMLElement>('.dw-who')!;
  const tabs = overlay.querySelector<HTMLElement>('.dw-slot-tabs')!;
  const hangers = overlay.querySelector<HTMLElement>('.dw-hangers')!;

  const render = () => {
    const progress = getProgress();
    const unlocked = new Set(progress.unlockedCosmeticIds);
    const stars = progress.earnedStarIds.length;

    paint(
      who,
      GENDERS.map(
        (gender) => `
          <button type="button" class="dw-key dw-who-btn" data-avatar-gender="${gender}"
            aria-pressed="${progress.avatarGender === gender}" aria-label="${gender === 'boy' ? 'Boy' : 'Girl'} explorer">
            ${explorerBadge(gender)}
          </button>
        `
      ).join('')
    );
    paint(
      tabs,
      SLOTS.map((tab) => {
        const label = getLocalizedLabel(lang, tab.labelId, tab.labelEn);
        return `
          <button type="button" class="dw-tab" data-wardrobe-slot="${tab.slot}"
            aria-pressed="${tab.slot === activeSlot}" aria-label="${escapeHtml(tab.labelEn)}">
            <span class="dw-icon">${drawing(tab.icon)}</span>${label ? `<span>${escapeHtml(label)}</span>` : ''}
          </button>
        `;
      }).join('')
    );
    paint(
      hangers,
      DISCOVERY_COSMETICS.filter((c) => c.slot === activeSlot)
        .map((item) => {
          const owned = item.unlockStars === 0 || unlocked.has(item.id);
          const worn = progress.equipped[item.slot] === item.id;
          const label = getLocalizedLabel(lang, item.labelId, item.labelEn);
          const missing = `${Math.min(stars, item.unlockStars)}/${item.unlockStars}`;
          return `
            <li>
              <button type="button" class="dw-hanger${owned ? '' : ' is-locked'}" data-cosmetic-id="${item.id}"
                aria-pressed="${worn}" ${owned ? '' : 'aria-disabled="true"'}
                aria-label="${escapeHtml(item.labelEn)}${owned ? '' : `, ${missing} stars`}">
                <canvas class="dw-photo" data-photo="${item.id}|${progress.avatarGender}"></canvas>
                ${label ? `<span class="dw-hanger-name">${escapeHtml(label)}</span>` : ''}
                ${worn ? `<span class="dw-worn">${CONTROLS.check}</span>` : ''}
                ${owned ? '' : `<span class="dw-price">${CONTROLS.lock}${missing}${drawing('star')}</span>`}
              </button>
            </li>
          `;
        })
        .join('')
    );

    const { avatarGender: gender, equipped } = progress;
    studio.request(mirror, { subject: 'all', gender, equipped });
    hangers.querySelectorAll<HTMLCanvasElement>('[data-photo]').forEach((canvas) => {
      const id = canvas.dataset.photo!.split('|')[0];
      studio.request(canvas, {
        subject: activeSlot,
        gender,
        equipped: { ...equipped, [activeSlot]: id },
      });
    });
  };

  let closed = false;
  let releaseFocus = (): void => undefined;
  const close = () => {
    if (closed) return;
    closed = true;
    releaseFocus();
    studio.cancel();
    overlay.remove();
    onClose();
  };
  const tapClose = () => {
    audio.playUiTap();
    close();
  };

  const wear = (btn: HTMLElement) => {
    const item = DISCOVERY_COSMETICS.find((c) => c.id === btn.dataset.cosmeticId);
    if (!item) return;
    if (item.unlockStars > 0 && !getProgress().unlockedCosmeticIds.includes(item.id)) {
      audio.playUiTap();
      btn.classList.remove('dw-shake');
      void btn.offsetWidth;
      btn.classList.add('dw-shake');
      return;
    }
    appStore.equipDiscoveryCosmetic(profileId, item.slot, item.id);
    audio.playPop();
    render();
  };

  overlay.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === overlay || target.closest('.dw-close')) {
      tapClose();
      return;
    }
    const btn = target.closest<HTMLElement>('button');
    if (!btn) return;
    if (btn.dataset.avatarGender) {
      appStore.setDiscoveryAvatar(profileId, btn.dataset.avatarGender as DiscoveryAvatarGender);
      audio.playPop();
      render();
    } else if (btn.dataset.wardrobeSlot && btn.dataset.wardrobeSlot !== activeSlot) {
      activeSlot = btn.dataset.wardrobeSlot as DiscoveryCosmeticSlot;
      audio.playUiTap();
      render();
    } else if (btn.dataset.cosmeticId) {
      wear(btn);
    }
  });

  document.body.appendChild(overlay);
  render();
  releaseFocus = holdFocus(overlay.querySelector<HTMLElement>('.dw-cabinet')!, tapClose);
  return close;
}
