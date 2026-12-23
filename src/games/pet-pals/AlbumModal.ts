import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetId, ProfileId } from '../../core/types';
import { getPetSpec } from './catalog';
import { openDialog, type PetOverlay } from './dialog';
import { CONTROL_ICONS } from './icons';
import { itemSvg } from './itemArt';

export function openAlbum(
  host: HTMLElement,
  profileId: ProfileId,
  { onTakePhoto, onChange, onClose }: { onTakePhoto: () => void; onChange: () => void; onClose: () => void }
): PetOverlay {
  const close = () => {
    dialog.close();
    onClose();
  };
  const dialog = openDialog(host, {
    name: 'Photo Album',
    className: 'pet-album',
    onDismiss: close,
    body: `
      <div class="pet-dialog-head">
        <span class="pet-dialog-art">${itemSvg('photo')}</span>
        <h2 class="pet-dialog-title">Album</h2>
        <button type="button" class="pet-btn pet-close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="pet-photos"></div>`,
  });
  const list = dialog.root.querySelector<HTMLElement>('.pet-photos')!;

  const fill = () => {
    const { photos } = appStore.getProfile(profileId).petPals;
    list.classList.toggle('is-empty', photos.length === 0);
    list.innerHTML = photos.length
      ? photos
          .map(
            (photo, i) => `
            <div class="pet-photo" style="--tilt: ${(i % 2 === 0 ? -1 : 1) * (1.2 + (i % 3) * 0.7)}deg">
              <button type="button" class="pet-photo-pic" data-boop-pet="${photo.petId}" aria-label="${getPetSpec(photo.petId).name}">
                <img src="${photo.dataUrl}" alt="" width="340" height="400" />
              </button>
              <button type="button" class="pet-photo-del" data-del-photo="${photo.id}" aria-label="Delete Photo">${CONTROL_ICONS.close}</button>
            </div>`
          )
          .join('')
      : `<div class="pet-photo-frame"></div>
         <button type="button" class="pet-btn pet-btn--main pet-snap" aria-label="Take Photo">${itemSvg('camera')}</button>`;
  };

  dialog.root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.classList.contains('pet-close')) {
      audioManager.playTap();
      close();
    } else if (button.classList.contains('pet-snap')) {
      close();
      onTakePhoto();
    } else if (button.dataset.boopPet) {
      audioManager.playPetVoice(button.dataset.boopPet as PetId, 'giggle');
      button.classList.remove('is-booped');
      void button.offsetWidth;
      button.classList.add('is-booped');
    } else if (button.dataset.delPhoto) {
      audioManager.playTap();
      const at = [...list.querySelectorAll('.pet-photo-del')].indexOf(button);
      appStore.deletePetPhoto(profileId, button.dataset.delPhoto);
      onChange();
      fill();
      const left = list.querySelectorAll<HTMLElement>('.pet-photo-del');
      (left[Math.min(at, left.length - 1)] ?? list.querySelector<HTMLElement>('button'))?.focus();
    }
  });
  fill();

  return { draw: () => {}, close };
}
