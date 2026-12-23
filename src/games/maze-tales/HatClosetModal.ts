import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { holdFocus } from './dialog';
import { getChapterTheme } from './chapters';
import { hatSvg, MAZE_HATS } from './hats';
import { CONTROL_ICONS, friendFaceSvg, heroSvg, OBJECT_ICONS } from './icons';

const NO_HAT = 'none';

export function openMazeHatClosetModal(profileId: ProfileId, onClose: () => void): () => void {
  const { unlockedHatIds } = appStore.getProfile(profileId).mazeTales;
  let closed = false;

  const tile = (id: string, label: string, art: string, open: boolean) =>
    `<button class="mz-hat" type="button" data-act="hat" data-hat="${id}" aria-label="${label}" ${open ? '' : 'disabled'}>${art}<span class="mz-hat-check">${CONTROL_ICONS.check}</span></button>`;

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mz-root mz-scrim';
  overlay.innerHTML = `
    <div class="mz-dialog mz-closet" role="dialog" aria-modal="true" aria-label="Hat Closet" tabindex="-1">
      <div class="mz-dialog-head">
        <span class="mz-dialog-art">${OBJECT_ICONS.hat}</span>
        <span class="mz-dialog-count">${unlockedHatIds.length}/${MAZE_HATS.length}</span>
        <button class="mz-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="mz-closet-body">
        <div class="mz-plate mz-mirror"><span class="mz-mirror-hero"></span></div>
        <div class="mz-hats">
          ${tile(NO_HAT, 'No Hat', `<span class="mz-hat-art mz-hat-art--none">${CONTROL_ICONS.close}</span>`, true)}
          ${MAZE_HATS.map((hat) => {
            const open = unlockedHatIds.includes(hat.id);
            const { friendId } = getChapterTheme(hat.chapterId);
            return tile(
              hat.id,
              `Chapter ${hat.chapterId} Hat`,
              `<span class="mz-hat-art">${hatSvg(hat.id, !open)}</span><span class="mz-hat-from">${friendFaceSvg(friendId)}</span>${open ? '' : `<span class="mz-hat-lock">${CONTROL_ICONS.lock}</span>`}`,
              open
            );
          }).join('')}
        </div>
      </div>
    </div>
  `;
  const hero = overlay.querySelector<HTMLElement>('.mz-mirror-hero')!;

  const sync = () => {
    const { selectedHatId } = appStore.getProfile(profileId).mazeTales;
    hero.innerHTML = heroSvg(profileId, { hatId: selectedHatId, mood: 'celebrate' });
    overlay.querySelectorAll<HTMLElement>('.mz-hat').forEach((el) => {
      el.setAttribute('aria-pressed', String(el.dataset.hat === selectedHatId));
    });
  };

  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    letGo();
    onClose();
  };
  const shut = () => {
    audioManager.playTap();
    close();
  };

  overlay.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (e.target === overlay || button?.dataset.act === 'close') {
      shut();
    } else if (button?.dataset.hat) {
      appStore.setMazeTalesHat(profileId, button.dataset.hat);
      audioManager.playStickerPop();
      sync();
    }
  });

  document.body.appendChild(overlay);
  sync();
  const letGo = holdFocus(overlay.querySelector<HTMLElement>('.mz-dialog')!, shut);
  return close;
}
