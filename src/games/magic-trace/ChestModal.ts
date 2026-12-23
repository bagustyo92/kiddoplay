import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MagicTraceUnlockReward, ProfileId } from '../../core/types';
import { getBrushDef, getGuideDef } from './cosmetics';
import { holdFocus } from './dialog';
import { MGC_ICONS, boxParts } from './icons';
import { stickerImage } from './stage';
import { crayonImage, guideImage, swatchImage } from './tools';
import type { CharacterGuideId, MagicBrushId } from './types';

export interface ChestModalOptions {
  profileId: ProfileId;
  unlockedReward: MagicTraceUnlockReward | null;
  onClose: () => void;
}

const KNOCKS = 3;

/** The surprise box: two knocks shake it, the third opens it. */
export function openChestModal({ profileId, unlockedReward, onClose }: ChestModalOptions): () => void {
  const box = boxParts();
  const veil = document.createElement('div');
  veil.className = 'modal-backdrop mgc-root mgc-veil';
  veil.innerHTML = `
    <div class="mgc-surprise" role="dialog" aria-modal="true" aria-label="Surprise" tabindex="-1">
      <button class="mgc-crate" type="button" aria-label="Open the box">
        <span class="mgc-crate-back">${box.back}</span>
        <span class="mgc-prize" aria-hidden="true"></span>
        <span class="mgc-crate-front">${box.front}</span>
        <span class="mgc-crate-lid">${box.lid}</span>
      </button>
      <div class="mgc-knocks" aria-hidden="true">${'<i class="mgc-pip"></i>'.repeat(KNOCKS)}</div>
    </div>
  `;
  const dialog = veil.querySelector<HTMLElement>('.mgc-surprise')!;
  const crate = veil.querySelector<HTMLButtonElement>('.mgc-crate')!;
  const pips = veil.querySelectorAll('.mgc-pip');
  let taps = 0;

  let release = () => {};
  const close = () => {
    if (!veil.isConnected) return;
    veil.remove();
    release();
    onClose();
  };

  const open = () => {
    const prize = veil.querySelector('.mgc-prize')!;
    let label = 'Super artist';
    if (unlockedReward?.kind === 'brush') {
      const id = unlockedReward.id as MagicBrushId;
      label = getBrushDef(id).label;
      prize.append(swatchImage(id, 210, 74), crayonImage(id, 132));
    } else if (unlockedReward) {
      label = getGuideDef(unlockedReward.id).label;
      prize.append(guideImage(unlockedReward.id as CharacterGuideId, 150));
    } else {
      prize.append(stickerImage('art-star', 300));
    }
    crate.disabled = true;
    dialog.classList.add('is-open');
    dialog.setAttribute('aria-label', label);
    veil.querySelector('.mgc-knocks')!.outerHTML = `
      <h2>${label}</h2>
      <button class="mgc-btn mgc-btn--word mgc-btn--main" type="button" data-do="use">${unlockedReward ? 'Use it' : 'Yay!'}</button>`;
    dialog.insertAdjacentHTML(
      'afterbegin',
      `<span class="mgc-stars" aria-hidden="true">${MGC_ICONS.star.repeat(7)}</span>`
    );
    dialog.focus({ preventScroll: true });
  };

  crate.addEventListener('click', () => {
    audioManager.playChestKnock(taps);
    taps += 1;
    pips.forEach((pip, i) => pip.classList.toggle('is-on', i < taps));
    crate.classList.remove('is-knocked');
    void crate.offsetWidth;
    if (taps >= KNOCKS) open();
    else crate.classList.add('is-knocked');
  });

  dialog.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-do="use"]')) return;
    audioManager.playTap();
    if (unlockedReward?.kind === 'brush') appStore.setMagicTraceBrush(profileId, unlockedReward.id);
    else if (unlockedReward) appStore.setMagicTraceGuide(profileId, unlockedReward.id);
    close();
  });

  document.body.append(veil);
  release = holdFocus(dialog, close);
  return close;
}
