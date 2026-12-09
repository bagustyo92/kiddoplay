import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { PIXEL_EFFECTS } from './effects';
import {
  LEVELS_PER_WORLD,
  TOTAL_PIXEL_LEVELS,
  TWIST_BADGES,
  WORLD_THEMES,
  getWorldLevels,
  getWorldTheme,
} from './levels';
import { getPicture } from './pictures';
import { drawPictureThumbnail } from './renderer';
import type { WorldId } from './types';
import { pixelWorldMusic } from './worldMusic';

export interface PixelWorldShelfOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialWorldId: WorldId | null;
  onSelectLevel: (levelId: number, worldId: WorldId) => void;
  onOpenMuseum: (worldId: WorldId) => void;
  onOpenBrushes: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export function mountPixelWorldShelfView({
  container,
  profileId,
  initialWorldId,
  onSelectLevel,
  onOpenMuseum,
  onOpenBrushes,
  onExitToHub,
  onOpenParentGate,
}: PixelWorldShelfOptions): () => void {
  let selectedWorld: WorldId | null = initialWorldId;

  const syncMusic = () => {
    const state = appStore.getState();
    pixelWorldMusic.start(selectedWorld ?? 1, state.pixelPalsWorldMusic);
  };

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const prog = state.profiles[profileId].pixelPals;
    const earnedTotal = Object.values(prog.starsByLevel).reduce((s, n) => s + n, 0);
    const completedCount = Object.keys(prog.starsByLevel).length;

    container.innerHTML = `
      <div class="screen pp-map-screen ${selectedWorld ? 'pp-gallery-mode' : ''}">
        <div class="top-bar pp-top-bar">
          <div class="top-left-group">
            <button class="icon-btn pp-back-btn" type="button" aria-label="${selectedWorld ? 'Worlds' : 'Home'}">
              ${selectedWorld ? ICONS.back : ICONS.home}
            </button>
            <div
              class="avatar-pill static-pill"
              style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};"
            >
              <span class="avatar-pill-icon">${renderAvatarSvg(profileId)}</span>
            </div>
            <div class="pp-star-counter">
              <span class="inline-star">${ICONS.starFilled}</span>
              <span>${earnedTotal}/${TOTAL_PIXEL_LEVELS * 3}</span>
            </div>
          </div>

          <div class="top-actions">
            <button class="pp-pill-action pp-museum-btn" type="button" aria-label="Pixel Museum">
              <span>🖼️</span>
              <span class="pp-pill-num">${completedCount}/${TOTAL_PIXEL_LEVELS}</span>
            </button>
            <button class="pp-pill-action pp-brush-btn" type="button" aria-label="Paint Brushes">
              <span>🖌️</span>
              <span class="pp-pill-num">${prog.unlockedEffectIds.length}/${PIXEL_EFFECTS.length}</span>
            </button>
            <button class="icon-btn pp-music-btn ${state.pixelPalsWorldMusic ? 'active' : ''}" type="button" aria-label="Toggle World Music">
              ${state.pixelPalsWorldMusic ? '🎵' : '🔇'}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="pp-map-body">
          ${selectedWorld === null ? renderWorldShelf(prog) : renderWorldGallery(selectedWorld, prog)}
        </div>
      </div>
    `;

    // Paint crisp mini pixel-art previews onto shelf & gallery canvases
    container.querySelectorAll<HTMLCanvasElement>('.pp-shelf-preview').forEach((canvas) => {
      const picId = canvas.dataset.pic;
      const locked = canvas.dataset.locked === '1';
      const ctx = canvas.getContext('2d');
      if (!picId || !ctx) return;
      drawPictureThumbnail(ctx, getPicture(picId), canvas.width, canvas.height, {
        silhouette: locked,
      });
    });

    container.querySelectorAll<HTMLCanvasElement>('.pp-frame-canvas').forEach((canvas) => {
      const picId = canvas.dataset.pic;
      const mode = canvas.dataset.mode; // 'done' | 'silhouette' | 'mystery'
      const ctx = canvas.getContext('2d');
      if (!picId || !ctx) return;
      drawPictureThumbnail(ctx, getPicture(picId), canvas.width, canvas.height, {
        silhouette: mode === 'silhouette',
        mystery: mode === 'mystery',
      });
    });

    // Wire top bar
    container.querySelector('.pp-back-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      if (selectedWorld !== null) {
        selectedWorld = null;
        pixelWorldMusic.setWorld(1);
        render();
      } else {
        onExitToHub();
      }
    });

    container.querySelector('.pp-museum-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenMuseum(selectedWorld ?? 1);
    });

    container.querySelector('.pp-brush-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenBrushes();
    });

    container.querySelector('.pp-music-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const next = !appStore.getState().pixelPalsWorldMusic;
      appStore.setPixelPalsWorldMusic(next);
      pixelWorldMusic.setEnabled(next);
      audioManager.playTap();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      pixelWorldMusic.setEnabled(appStore.getState().pixelPalsWorldMusic);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    // Wire world cards
    container.querySelectorAll<HTMLButtonElement>('.pp-world-card').forEach((card) => {
      card.addEventListener('click', () => {
        audioManager.unlock();
        if (card.classList.contains('locked')) {
          audioManager.playWrongBoop();
          return;
        }
        audioManager.playTap();
        const wId = Number(card.dataset.world) as WorldId;
        selectedWorld = wId;
        pixelWorldMusic.setWorld(wId);
        render();
      });
    });

    // Wire picture frames
    container.querySelectorAll<HTMLButtonElement>('.pp-gallery-frame.unlocked').forEach((frame) => {
      frame.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const lvlId = Number(frame.dataset.level);
        if (selectedWorld) onSelectLevel(lvlId, selectedWorld);
      });
    });

    container.querySelector('.pp-gallery-museum-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      if (selectedWorld) onOpenMuseum(selectedWorld);
    });
  };

  syncMusic();
  render();
  const unsub = appStore.subscribe(() => {
    pixelWorldMusic.setEnabled(appStore.getState().pixelPalsWorldMusic);
    render();
  });

  return () => {
    unsub();
  };
}

function renderWorldShelf(prog: ReturnType<typeof appStore.getProfile>['pixelPals']): string {
  return `
    <div class="pp-world-grid">
      ${WORLD_THEMES.map((w) => {
        const levels = getWorldLevels(w.id);
        const firstLevelId = levels[0].levelId;
        const unlocked = prog.highestUnlockedLevel >= firstLevelId;
        const worldStars = levels.reduce((s, l) => s + (prog.starsByLevel[l.levelId] ?? 0), 0);
        const bossDone = (prog.starsByLevel[levels[LEVELS_PER_WORLD - 1].levelId] ?? 0) >= 1;
        // Pick boss preview if cleared, otherwise first level of world
        const previewPicId = bossDone ? levels[LEVELS_PER_WORLD - 1].pictureId : levels[0].pictureId;
        const isDark = w.id === 6;

        return `
          <button
            class="pp-world-card ${unlocked ? 'unlocked' : 'locked'} ${isDark ? 'dark' : ''}"
            type="button"
            data-world="${w.id}"
            style="--w-grad: ${w.gradient}; --w-accent: ${w.accent};"
            aria-label="World ${w.id}: ${w.title}"
          >
            <div class="pp-world-num-pill">${w.emoji}</div>
            ${
              unlocked
                ? bossDone
                  ? '<div class="pp-world-crown-badge">👑</div>'
                  : ''
                : `<div class="pp-world-lock-badge">${ICONS.lock}</div>`
            }
            <div class="pp-world-preview-wrap">
              <canvas
                class="pp-shelf-preview"
                data-pic="${previewPicId}"
                data-locked="${unlocked ? '0' : '1'}"
                width="104"
                height="104"
              ></canvas>
            </div>
            <div class="pp-world-dots">
              ${levels
                .map((l) => {
                  const st = prog.starsByLevel[l.levelId] ?? 0;
                  return `<span class="pp-w-dot ${st >= 1 ? 'done' : ''} ${st === 3 ? 'gold' : ''}"></span>`;
                })
                .join('')}
            </div>
            <div class="pp-world-stars">
              <span class="inline-star">${ICONS.starFilled}</span>
              <span>${worldStars}/${LEVELS_PER_WORLD * 3}</span>
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderWorldGallery(
  worldId: WorldId,
  prog: ReturnType<typeof appStore.getProfile>['pixelPals']
): string {
  const theme = getWorldTheme(worldId);
  const levels = getWorldLevels(worldId);
  const worldStars = levels.reduce((s, l) => s + (prog.starsByLevel[l.levelId] ?? 0), 0);
  const isDark = worldId === 6;

  return `
    <div
      class="pp-gallery-card ${isDark ? 'dark' : ''}"
      style="--w-grad: ${theme.gradient}; --w-accent: ${theme.accent};"
    >
      <div class="pp-gallery-header">
        <div class="pp-gallery-world-pill">
          <span class="pp-gallery-emoji">${theme.emoji}</span>
          <span class="pp-gallery-world-num">${worldId}</span>
        </div>
        <div class="pp-gallery-stars-pill">
          <span class="inline-star">${ICONS.starFilled}</span>
          <span>${worldStars}/${LEVELS_PER_WORLD * 3}</span>
        </div>
        <button class="pp-gallery-museum-btn" type="button" aria-label="Open Museum">
          <span>🖼️</span>
        </button>
      </div>

      <div class="pp-frame-grid">
        ${levels
          .map((lvl) => {
            const unlocked = lvl.levelId <= prog.highestUnlockedLevel;
            const stars = prog.starsByLevel[lvl.levelId] ?? 0;
            const done = stars >= 1;
            const isGold = stars === 3;
            const isNext = unlocked && !done;
            const hasResume = Boolean(prog.snapshotsByLevel[lvl.levelId]);
            const isMystery = lvl.twists.includes('mystery') && !done;
            const mode = done ? 'done' : isMystery ? 'mystery' : 'silhouette';
            const twistIcons = lvl.twists
              .filter((t) => t !== 'classic')
              .map((t) => TWIST_BADGES[t])
              .join('');

            return `
              <button
                class="pp-gallery-frame ${unlocked ? 'unlocked' : 'locked'} ${done ? 'done' : ''} ${
                  isGold ? 'gold' : ''
                } ${isNext ? 'pulse' : ''} ${lvl.isBoss ? 'boss' : ''}"
                type="button"
                data-level="${lvl.levelId}"
                ${unlocked ? '' : 'disabled'}
                aria-label="Level ${lvl.levelId}"
              >
                <span class="pp-frame-num">${lvl.isBoss ? '👾' : lvl.index}</span>
                ${twistIcons ? `<span class="pp-frame-twist">${twistIcons}</span>` : ''}
                ${hasResume && unlocked ? '<span class="pp-frame-resume" title="In Progress">⏸️</span>' : ''}

                <div class="pp-frame-art">
                  ${
                    unlocked
                      ? `<canvas class="pp-frame-canvas" data-pic="${lvl.pictureId}" data-mode="${mode}" width="112" height="112"></canvas>`
                      : `<span class="pp-frame-lock">${ICONS.lock}</span>`
                  }
                </div>

                <div class="pp-frame-stars">
                  ${[1, 2, 3]
                    .map(
                      (n) =>
                        `<span class="pp-tiny-star">${
                          n <= stars ? ICONS.starFilled : ICONS.starEmpty
                        }</span>`
                    )
                    .join('')}
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
