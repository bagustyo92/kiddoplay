import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetAccessorySlot, PetId, ProfileId } from '../../core/types';
import { accessorySvg } from './accessoryArt';
import { formatPetLabel, getPetSpec, PET_PALS_ACCESSORIES } from './catalog';
import { openDialog, type PetOverlay } from './dialog';
import { CONTROL_ICONS } from './icons';
import { itemSvg } from './itemArt';
import { Portrait } from './portrait';
import type { LocalizedLabel } from './types';

const SLOTS: ReadonlyArray<{ slot: PetAccessorySlot; name: string; sample: string }> = [
  { slot: 'hat', name: 'Hats', sample: 'hat-beret' },
  { slot: 'face', name: 'Glasses', sample: 'face-round' },
  { slot: 'neck', name: 'Neckwear', sample: 'neck-bowtie' },
];
const NOTHING: LocalizedLabel = { id: 'Lepas', en: 'None' };

export function openWardrobe(
  host: HTMLElement,
  profileId: ProfileId,
  petId: PetId,
  { onEquip, onLocked, onClose }: { onEquip: () => void; onLocked: () => void; onClose: () => void }
): PetOverlay {
  const progress = () => appStore.getProfile(profileId).petPals;
  const lang = appStore.getState().petPalsSettings.labelLang;
  let slot: PetAccessorySlot = 'hat';

  const close = () => {
    dialog.close();
    portrait.dispose();
    onClose();
  };
  const dialog = openDialog(host, {
    name: 'Wardrobe',
    className: 'pet-wardrobe',
    onDismiss: close,
    body: `
      <div class="pet-dialog-head">
        <span class="pet-dialog-art">${itemSvg('bow')}</span>
        <h2 class="pet-dialog-title">${getPetSpec(petId).name}</h2>
        <button type="button" class="pet-btn pet-close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="pet-wardrobe-body">
        <div class="pet-mirror"><canvas class="pet-portrait" width="480" height="528"></canvas></div>
        <div class="pet-closet">
          <div class="pet-slots">
            ${SLOTS.map((s) => `<button type="button" class="pet-slot" data-slot="${s.slot}" aria-label="${s.name}">${accessorySvg(s.sample)}</button>`).join('')}
          </div>
          <div class="pet-wear-grid"></div>
        </div>
      </div>`,
  });
  const grid = dialog.root.querySelector<HTMLElement>('.pet-wear-grid')!;
  const portrait = new Portrait(dialog.root.querySelector<HTMLCanvasElement>('.pet-portrait')!);

  const sync = () => {
    const worn = progress().equippedByPet[petId][slot] ?? '';
    dialog.root.querySelectorAll<HTMLElement>('[data-slot]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.slot === slot));
    });
    grid.querySelectorAll<HTMLElement>('[data-acc-id]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.accId === worn));
    });
  };
  const fill = () => {
    const { unlockedAccessoryIds } = progress();
    const card = (id: string, label: LocalizedLabel, art: string, open: boolean) => {
      const text = formatPetLabel(label, lang);
      return `
        <button type="button" class="pet-wear ${open ? '' : 'is-locked'}" data-acc-id="${id}" aria-label="${open ? label.en : `${label.en}, locked`}">
          <span class="pet-wear-art">${art}</span>
          ${text ? `<span class="pet-tile-label">${text}</span>` : ''}
          ${open ? `<span class="pet-wear-check">${CONTROL_ICONS.check}</span>` : `<span class="pet-wear-lock">${CONTROL_ICONS.lock}</span>`}
        </button>`;
    };
    grid.innerHTML =
      card('', NOTHING, itemSvg('hanger'), true) +
      PET_PALS_ACCESSORIES.filter((a) => a.slot === slot)
        .map((a) => {
          const open = unlockedAccessoryIds.includes(a.id);
          return card(a.id, a.label, open ? accessorySvg(a.id) : itemSvg('gift'), open);
        })
        .join('');
    sync();
  };

  dialog.root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.classList.contains('pet-close')) {
      audioManager.playTap();
      close();
    } else if (button.dataset.slot) {
      audioManager.playTap();
      slot = button.dataset.slot as PetAccessorySlot;
      fill();
    } else if (button.dataset.accId !== undefined) {
      const id = button.dataset.accId || null;
      if (id && !progress().unlockedAccessoryIds.includes(id)) {
        audioManager.playTap();
        onLocked();
        return;
      }
      appStore.equipPetAccessory(profileId, petId, slot, id);
      onEquip();
      audioManager.playSlotSnap();
      sync();
    }
  });
  fill();

  return {
    draw: (time, dark) => portrait.draw(petId, 'happy', progress().equippedByPet[petId], dark, time),
    close,
  };
}
