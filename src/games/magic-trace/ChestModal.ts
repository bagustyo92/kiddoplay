import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MagicTraceUnlockReward, ProfileId } from '../../core/types';
import { getBrushDef, getGuideDef } from './cosmetics';

export interface ChestModalOptions {
  profileId: ProfileId;
  unlockedReward: MagicTraceUnlockReward | null;
  onClose: () => void;
}

/**
 * Interactive 3-tap Surprise Chest modal!
 * Taps 1 & 2 wobble with wooden knock SFX; Tap 3 pops open with confetti
 * and lets kids equip their newly unlocked Magic Brush or Character Guide in 1 tap!
 */
export function openChestModal({
  profileId,
  unlockedReward,
  onClose,
}: ChestModalOptions): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mt-chest-backdrop';

  let taps = 0;
  let opened = false;

  const rewardInfo = unlockedReward
    ? unlockedReward.kind === 'brush'
      ? {
          emoji: getBrushDef(unlockedReward.id).emoji,
          label: getBrushDef(unlockedReward.id).label,
          badge: 'Magic Brush',
          gradient: getBrushDef(unlockedReward.id).swatchGradient,
        }
      : {
          emoji: getGuideDef(unlockedReward.id).emoji,
          label: getGuideDef(unlockedReward.id).label,
          badge: 'Guide Buddy',
          gradient: `linear-gradient(135deg, ${getGuideDef(unlockedReward.id).softBg}, ${getGuideDef(unlockedReward.id).accent})`,
        }
    : {
        emoji: '🎉',
        label: 'Super Artist Party!',
        badge: 'Bonus Celebration',
        gradient: 'linear-gradient(135deg, #FF595E, #FFCA3A, #38BDF8, #A855F7)',
      };

  const close = () => {
    overlay.remove();
    onClose();
  };

  const render = () => {
    if (!opened) {
      const dotsHtml = [0, 1, 2]
        .map(
          (i) =>
            `<span class="mt-chest-dot ${i < taps ? 'is-lit' : ''}" aria-hidden="true"></span>`
        )
        .join('');
      overlay.innerHTML = `
        <div class="modal-card mt-chest-card" role="dialog" aria-modal="true" aria-label="Surprise Chest">
          <div class="mt-chest-sparkle-bg" aria-hidden="true">✨ 🌟 ✨</div>
          <button class="mt-chest-box-btn ${taps > 0 ? `is-hit-${taps}` : ''}" type="button" aria-label="Tap to open Surprise Chest">
            <span class="mt-chest-icon">🎁</span>
          </button>
          <div class="mt-chest-dots">${dotsHtml}</div>
        </div>
      `;

      const chestBtn = overlay.querySelector<HTMLButtonElement>('.mt-chest-box-btn');
      chestBtn?.addEventListener('click', () => {
        audioManager.playChestKnock(taps);
        taps += 1;
        if (taps >= 3) {
          opened = true;
          render();
        } else {
          render();
        }
      });
    } else {
      overlay.innerHTML = `
        <div class="modal-card mt-chest-card is-opened" role="dialog" aria-modal="true" aria-label="Reward Unlocked">
          <div class="mt-chest-burst" aria-hidden="true">🎉 ✨ 🎊 ⭐ 🎉</div>
          <div class="mt-chest-reward-pill" style="background: ${rewardInfo.gradient}">
            <span class="mt-chest-reward-emoji">${rewardInfo.emoji}</span>
          </div>
          <div class="mt-chest-reward-badge">${rewardInfo.badge}</div>
          <h2 class="mt-chest-reward-title">${rewardInfo.label}</h2>
          <div class="mt-chest-actions">
            <button class="pill-btn mt-chest-equip-btn" type="button">
              ${unlockedReward ? '✨ Use Now!' : '🎉 Yay!'}
            </button>
          </div>
        </div>
      `;

      overlay.querySelector('.mt-chest-equip-btn')?.addEventListener('click', () => {
        audioManager.playTap();
        if (unlockedReward) {
          if (unlockedReward.kind === 'brush') {
            appStore.setMagicTraceBrush(profileId, unlockedReward.id);
          } else {
            appStore.setMagicTraceGuide(profileId, unlockedReward.id);
          }
        }
        close();
      });
    }
  };

  render();
  document.body.appendChild(overlay);
  return close;
}
