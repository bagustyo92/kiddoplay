import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { LEVELS, WORLD_THEMES, getWorldLevels, getWorldTheme } from './levels';
import { getPicture } from './pictures';
import { drawPictureThumbnail } from './renderer';
import type { LevelDef, WorldId } from './types';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

export function openMuseumModal(
  profileId: ProfileId,
  initialWorldId: WorldId,
  onClose: () => void
): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop pp-modal-backdrop';

  let activeWorld: WorldId = initialWorldId;
  let spotlightLevel: LevelDef | null = null;
  let closed = false;
  let rafId = 0;

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    cancelAnimationFrame(rafId);
    const prog = appStore.getProfile(profileId).pixelPals;
    const completedCount = Object.keys(prog.starsByLevel).length;
    const worldLevels = getWorldLevels(activeWorld);
    const theme = getWorldTheme(activeWorld);

    // Default spotlight to first completed picture in active world (if any)
    if (
      spotlightLevel &&
      (spotlightLevel.worldId !== activeWorld || !(prog.starsByLevel[spotlightLevel.levelId] >= 1))
    ) {
      spotlightLevel = null;
    }
    if (!spotlightLevel) {
      spotlightLevel =
        worldLevels.find((l) => (prog.starsByLevel[l.levelId] ?? 0) >= 1) ?? null;
    }

    overlay.innerHTML = `
      <div class="modal-card pp-museum-card" role="dialog" aria-modal="true" aria-label="Pixel Museum">
        <div class="modal-header">
          <div class="pp-modal-title-row">
            <span class="pp-modal-badge">🖼️</span>
            <span class="pp-modal-count">${completedCount} / ${LEVELS.length}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="pp-museum-tabs">
          ${WORLD_THEMES.map((w) => {
            const done = getWorldLevels(w.id).filter((l) => (prog.starsByLevel[l.levelId] ?? 0) >= 1).length;
            return `
              <button
                class="pp-museum-tab ${w.id === activeWorld ? 'active' : ''}"
                type="button"
                data-world="${w.id}"
                style="--w-accent: ${w.accent};"
                aria-label="${w.title}"
              >
                <span>${w.emoji}</span>
                <span class="pp-tab-count">${done}/6</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="pp-museum-spotlight" style="--w-grad: ${theme.gradient}; --w-accent: ${theme.accent};">
          ${
            spotlightLevel
              ? `
                <canvas class="pp-spotlight-canvas" width="200" height="200"></canvas>
                <div class="pp-spotlight-meta">
                  <div class="pp-spotlight-stars">
                    ${[1, 2, 3]
                      .map(
                        (n) =>
                          `<span class="pp-tiny-star">${
                            n <= (prog.starsByLevel[spotlightLevel!.levelId] ?? 0)
                              ? ICONS.starFilled
                              : ICONS.starEmpty
                          }</span>`
                      )
                      .join('')}
                  </div>
                  <div class="pp-spotlight-pills">
                    <span class="pp-meta-pill">🏆 ${prog.bestScoreByLevel[spotlightLevel.levelId] ?? 0}</span>
                    ${
                      prog.bestTimeByLevel[spotlightLevel.levelId] !== undefined
                        ? `<span class="pp-meta-pill">⏱ ${formatTime(
                            prog.bestTimeByLevel[spotlightLevel.levelId]
                          )}</span>`
                        : ''
                    }
                  </div>
                </div>
              `
              : `<div class="pp-spotlight-empty">🎨 ✨</div>`
          }
        </div>

        <div class="pp-museum-grid">
          ${worldLevels
            .map((lvl) => {
              const stars = prog.starsByLevel[lvl.levelId] ?? 0;
              const done = stars >= 1;
              const isGold = stars === 3;
              const isSpot = spotlightLevel?.levelId === lvl.levelId;
              return `
                <button
                  class="pp-museum-frame ${done ? 'done' : 'undone'} ${isGold ? 'gold' : ''} ${
                    isSpot ? 'selected' : ''
                  }"
                  type="button"
                  data-level="${lvl.levelId}"
                  ${done ? '' : 'disabled'}
                  aria-label="Picture ${lvl.levelId}"
                >
                  <canvas class="pp-museum-thumb" data-level="${lvl.levelId}" width="96" height="96"></canvas>
                  ${
                    done
                      ? `<div class="pp-frame-stars">
                          ${[1, 2, 3]
                            .map(
                              (n) =>
                                `<span class="pp-mini-star">${
                                  n <= stars ? ICONS.starFilled : ICONS.starEmpty
                                }</span>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    // Draw thumbnails
    overlay.querySelectorAll<HTMLCanvasElement>('.pp-museum-thumb').forEach((c) => {
      const lvlId = Number(c.dataset.level);
      const lvl = worldLevels.find((l) => l.levelId === lvlId);
      const ctx = c.getContext('2d');
      if (!lvl || !ctx) return;
      const done = (prog.starsByLevel[lvlId] ?? 0) >= 1;
      const pic = getPicture(lvl.pictureId);
      drawPictureThumbnail(ctx, pic, c.width, c.height, {
        silhouette: !done && !lvl.twists.includes('mystery'),
        mystery: !done && lvl.twists.includes('mystery'),
      });
    });

    // Animate spotlight canvas!
    const spotCanvas = overlay.querySelector<HTMLCanvasElement>('.pp-spotlight-canvas');
    const spotCtx = spotCanvas?.getContext('2d');
    if (spotCanvas && spotCtx && spotlightLevel) {
      const pic = getPicture(spotlightLevel.pictureId);
      const startMs = performance.now();
      const tick = (now: number) => {
        if (closed) return;
        const t = (now - startMs) * 0.001;
        drawPictureThumbnail(spotCtx, pic, spotCanvas.width, spotCanvas.height, {
          aliveTime: t,
        });
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      spotCanvas.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playPictureJingle(activeWorld);
      });
    }

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.pp-museum-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        activeWorld = Number(btn.dataset.world) as WorldId;
        spotlightLevel = null;
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('.pp-museum-frame.done').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const lvlId = Number(btn.dataset.level);
        const found = worldLevels.find((l) => l.levelId === lvlId);
        if (!found) return;
        spotlightLevel = found;
        audioManager.playPictureJingle(activeWorld);
        render();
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
