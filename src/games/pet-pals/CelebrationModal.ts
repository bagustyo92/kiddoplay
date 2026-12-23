import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { PetId, ProfileId } from '../../core/types';
import { accessorySvg } from './accessoryArt';
import { getAccessorySpec, getPetSpec } from './catalog';
import { openDialog, type PetOverlay } from './dialog';
import { CONTROL_ICONS } from './icons';
import { balloonSvg, itemSvg } from './itemArt';
import { paintFace, Portrait } from './portrait';
import type { PetAccessorySpec } from './types';

export interface CareReward {
  petStars: number;
  totalStarsEarned: number;
  newlyUnlockedPetIds: PetId[];
  unlockedAccessoryId: string | null;
}

const BALLOONS = ['#ef6f8e', '#ffc83d', '#74c7b0', '#6fb1dc', '#b48ade'];

export function openCelebration(
  host: HTMLElement,
  profileId: ProfileId,
  petId: PetId,
  reward: CareReward,
  { onWear, onContinue }: { onWear: (accessory: PetAccessorySpec) => void; onContinue: () => void }
): PetOverlay {
  const gift = reward.unlockedAccessoryId ? getAccessorySpec(reward.unlockedAccessoryId) : null;
  let taps = 0;
  let closed = false;

  audioManager.playVictory();
  const timers = Array.from({ length: reward.petStars }, (_, i) =>
    window.setTimeout(() => audioManager.playStar(i), 220 + i * 180)
  );

  const close = () => {
    if (closed) return;
    closed = true;
    timers.forEach((id) => window.clearTimeout(id));
    dialog.close();
    portrait.dispose();
  };
  const goOn = () => {
    audioManager.playTap();
    close();
    onContinue();
  };

  const dialog = openDialog(host, {
    name: 'Celebration',
    className: 'pet-party',
    // A tap beside the card must not skip the gift; only Escape and the button go on.
    onDismiss: () => {},
    onEscape: goOn,
    body: `
      <div class="pet-party-pet">
        <canvas class="pet-portrait" width="480" height="528"></canvas>
      </div>
      <h2 class="pet-dialog-title">${getPetSpec(petId).name}</h2>
      <div class="pet-party-stars" role="img" aria-label="${reward.petStars} of 3 stars">
        ${[1, 2, 3].map((n) => `<span class="${reward.petStars >= n ? 'is-won' : ''}">${CONTROL_ICONS.star}</span>`).join('')}
      </div>
      ${
        reward.newlyUnlockedPetIds.length
          ? `<div class="pet-party-friends">${reward.newlyUnlockedPetIds
              .map((id) => `<span><canvas data-face="${id}" width="112" height="112"></canvas>${getPetSpec(id).name}</span>`)
              .join('')}</div>`
          : ''
      }
      ${
        gift
          ? `<div class="pet-gift">
              <button type="button" class="pet-gift-box" aria-label="Open the gift">
                <span class="pet-gift-art">${itemSvg('gift')}</span>
                <span class="pet-gift-taps">${`<span>${CONTROL_ICONS.star}</span>`.repeat(3)}</span>
              </button>
            </div>`
          : ''
      }
      <button type="button" class="pet-btn pet-btn--main pet-btn--big pet-go-on" aria-label="Keep Playing">${CONTROL_ICONS.play}</button>`,
  });
  const balloons = document.createElement('div');
  balloons.className = 'pet-balloons';
  balloons.innerHTML = BALLOONS.map(
    (color, i) => `<button type="button" class="pet-balloon" style="--delay: ${i * -0.7}s" aria-label="Balloon">${balloonSvg(color)}</button>`
  ).join('');
  dialog.root.prepend(balloons);

  const portrait = new Portrait(dialog.root.querySelector<HTMLCanvasElement>('.pet-portrait')!);

  dialog.root.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!button) return;
    if (button.classList.contains('pet-balloon')) {
      audioManager.playBubblePop();
      button.classList.add('is-popped');
      button.disabled = true;
    } else if (button.classList.contains('pet-gift-box')) {
      taps++;
      audioManager.playChestKnock(Math.min(taps, 3) - 1);
      button.dataset.taps = String(taps);
      if (taps < 3) return;
      audioManager.playAchievementUnlock();
      const { id } = gift!;
      dialog.root.querySelector('.pet-gift')!.innerHTML = `
        <span class="pet-gift-open">${accessorySvg(id)}</span>
        <button type="button" class="pet-btn pet-btn--accent pet-wear-now" aria-label="Wear it" aria-pressed="false">${itemSvg('bow')}</button>`;
      dialog.root.querySelector<HTMLElement>('.pet-wear-now')!.focus({ preventScroll: true });
    } else if (button.classList.contains('pet-wear-now')) {
      onWear(gift!);
      button.setAttribute('aria-pressed', 'true');
    } else if (button.classList.contains('pet-go-on')) {
      goOn();
    }
  });

  let facesFor: boolean | null = null;
  return {
    draw: (time, dark) => {
      portrait.draw(petId, 'joy', appStore.getProfile(profileId).petPals.equippedByPet[petId], dark, time);
      if (facesFor === dark) return;
      facesFor = dark;
      dialog.root.querySelectorAll<HTMLCanvasElement>('[data-face]').forEach((canvas) => {
        paintFace(canvas, canvas.dataset.face as PetId, dark, 'joy');
      });
    },
    close,
  };
}
