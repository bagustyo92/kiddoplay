import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { MAZE_HATS, renderMazeHatSvg } from './hats';
import { drawHeroOnCanvas, renderFriendMiniSvg } from './illustrations';

export function openMazeHatClosetModal(profileId: ProfileId, onClose: () => void): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mt-modal-backdrop';

  let rafId = 0;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    const progress = appStore.getProfile(profileId).mazeTales;
    const unlockedSet = new Set(progress.unlockedHatIds);

    overlay.innerHTML = `
      <div class="modal-card mt-closet-card" role="dialog" aria-modal="true" aria-label="Hat Closet">
        <div class="modal-header">
          <div class="mt-modal-title-row">
            <span class="mt-modal-badge">👑</span>
            <span class="mt-modal-count">${progress.unlockedHatIds.length} / ${MAZE_HATS.length}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="mt-closet-stage">
          <canvas class="mt-closet-canvas" width="240" height="170"></canvas>
        </div>

        <div class="mt-hat-grid">
          <button
            class="mt-hat-tile ${progress.selectedHatId === 'none' ? 'selected' : ''}"
            type="button"
            data-hat-id="none"
            aria-label="No Hat"
          >
            <div class="mt-hat-svg">${renderMazeHatSvg('none')}</div>
            ${progress.selectedHatId === 'none' ? '<span class="mt-hat-check">✓</span>' : ''}
          </button>

          ${MAZE_HATS.map((hat) => {
            const isUnlocked = unlockedSet.has(hat.id);
            const isSelected = progress.selectedHatId === hat.id;
            return `
              <button
                class="mt-hat-tile ${isUnlocked ? 'unlocked' : 'locked'} ${isSelected ? 'selected' : ''}"
                type="button"
                data-hat-id="${hat.id}"
                style="--hat-bg: ${hat.softBg}; --hat-accent: ${hat.accentColor};"
                aria-label="Chapter ${hat.chapterId} Hat"
                ${isUnlocked ? '' : 'disabled'}
              >
                <div class="mt-hat-svg">${renderMazeHatSvg(hat.id)}</div>
                <span class="mt-hat-giver">${renderFriendMiniSvg(hat.friendId)}</span>
                ${
                  isSelected
                    ? '<span class="mt-hat-check">✓</span>'
                    : !isUnlocked
                      ? '<span class="mt-hat-lock">🔒</span>'
                      : ''
                }
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.mt-hat-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hatId = btn.dataset.hatId;
        if (!hatId) return;
        appStore.setMazeTalesHat(profileId, hatId);
        audioManager.playStickerPop();
        render();
      });
    });

    startPreviewLoop();
  };

  const startPreviewLoop = () => {
    cancelAnimationFrame(rafId);
    const canvas = overlay.querySelector<HTMLCanvasElement>('.mt-closet-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = (now: number) => {
      if (closed) return;
      const t = now * 0.001;
      const selectedHat = appStore.getProfile(profileId).mazeTales.selectedHatId;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Soft storybook spotlight circle
      ctx.fillStyle = 'rgba(255, 245, 210, 0.85)';
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height * 0.56, 68, 0, Math.PI * 2);
      ctx.fill();

      drawHeroOnCanvas(ctx, profileId, canvas.width / 2, canvas.height * 0.62, 42, {
        hatId: selectedHat,
        facing: 'right',
        emotion: 'celebrate',
        walkCycle: t * 4,
        time: t,
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      audioManager.playTap();
      close();
    }
  });

  document.body.appendChild(overlay);
  render();
  return close;
}
