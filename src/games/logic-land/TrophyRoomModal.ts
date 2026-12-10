import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { LOGIC_ACHIEVEMENTS } from './achievements';
import { resolveLabel } from './types';

export interface TrophyRoomModalOptions {
  profileId: ProfileId;
  onClose: () => void;
}

export function openTrophyRoomModal({
  profileId,
  onClose,
}: TrophyRoomModalOptions): () => void {
  const newlyUnseen = new Set(appStore.getProfile(profileId).logicLand.unseenAchievementIds);
  appStore.markLogicAchievementsSeen(profileId);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop ll-modal-backdrop';

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    overlay.remove();
    onClose();
  };

  const render = () => {
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang === 'off' ? 'id' : state.logicLandSettings.labelLang;
    const progress = state.profiles[profileId].logicLand;
    const owned = new Set(progress.unlockedAchievementIds);

    const crowns = LOGIC_ACHIEVEMENTS.filter((a) => a.category === 'crown');
    const medals = LOGIC_ACHIEVEMENTS.filter((a) => a.category !== 'crown');

    const renderCard = (a: (typeof LOGIC_ACHIEVEMENTS)[number]) => {
      const unlocked = owned.has(a.id);
      const isFresh = newlyUnseen.has(a.id);
      return `
        <button
          type="button"
          class="ll-trophy-card ${unlocked ? 'is-unlocked' : 'is-locked'} ${isFresh ? 'is-fresh' : ''}"
          data-ach-id="${a.id}"
          style="--ach-accent: ${a.accentColor}"
          aria-label="${resolveLabel(a.title, lang)}"
        >
          <div class="ll-trophy-medal">${a.icon}</div>
          <div class="ll-trophy-title">${resolveLabel(a.title, lang)}</div>
          <div class="ll-trophy-desc">${resolveLabel(a.description, lang)}</div>
          ${unlocked ? `<span class="ll-trophy-check">★</span>` : `<span class="ll-trophy-lock">🔒</span>`}
        </button>
      `;
    };

    overlay.innerHTML = `
      <div class="ll-trophy-modal" role="dialog" aria-modal="true" aria-label="Achievements">
        <div class="ll-modal-top">
          <div class="ll-modal-title-group">
            <span class="ll-modal-badge">🏆</span>
            <h2>${lang === 'en' ? 'Trophy Room' : 'Ruang Piala'}</h2>
            <span class="ll-count-pill">${progress.unlockedAchievementIds.length} / ${LOGIC_ACHIEVEMENTS.length}</span>
          </div>
          <button type="button" class="modal-close-btn ll-close-btn" aria-label="Close">✕</button>
        </div>

        <div class="ll-trophy-scroll">
          <div class="ll-trophy-section-head">👑 ${lang === 'en' ? '9 World Crowns' : 'Mahkota 9 Dunia'}</div>
          <div class="ll-trophy-grid ll-trophy-grid-crowns">
            ${crowns.map(renderCard).join('')}
          </div>

          <div class="ll-trophy-section-head">🏅 ${lang === 'en' ? 'Adventure Medals' : 'Medali Petualangan'}</div>
          <div class="ll-trophy-grid">
            ${medals.map(renderCard).join('')}
          </div>
        </div>
      </div>
    `;

    overlay.querySelector('.ll-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.ll-trophy-card.is-unlocked').forEach((card) => {
      card.addEventListener('click', () => {
        audioManager.playAchievementUnlock();
        card.classList.remove('is-popping');
        void card.offsetWidth;
        card.classList.add('is-popping');
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('.ll-trophy-card.is-locked').forEach((card) => {
      card.addEventListener('click', () => {
        audioManager.playGentleBoing();
        card.classList.remove('is-wobble');
        void card.offsetWidth;
        card.classList.add('is-wobble');
      });
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  render();

  return close;
}
