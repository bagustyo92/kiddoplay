import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import {
  CHAPTER_THEMES,
  TOTAL_MAZE_LEVELS,
  getChapterEpisodes,
  getChapterTheme,
} from './chapters';
import { MAZE_HATS, renderMazeHatSvg } from './hats';
import { drawPropOnCanvas, renderFriendMiniSvg } from './illustrations';
import { storyMusic } from './storyMusic';
import type { ChapterId, PropId } from './types';

export interface MazeMapViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialChapterId: ChapterId | null;
  onSelectEpisode: (levelId: number, chapterId: ChapterId) => void;
  onOpenAlbum: (chapterId: ChapterId) => void;
  onOpenCloset: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export function mountMazeMapView({
  container,
  profileId,
  initialChapterId,
  onSelectEpisode,
  onOpenAlbum,
  onOpenCloset,
  onExitToHub,
  onOpenParentGate,
}: MazeMapViewOptions): () => void {
  let selectedChapter: ChapterId | null = initialChapterId;

  const syncMusic = () => {
    const state = appStore.getState();
    storyMusic.start(selectedChapter ?? 1, 'map', state.mazeTalesStoryMusic);
  };

  const render = () => {
    const state = appStore.getState();
    const profileDef = getProfileDef(profileId);
    const prog = state.profiles[profileId].mazeTales;
    const earnedTotal = Object.values(prog.starsByLevel).reduce((s, n) => s + n, 0);
    const stickerCount = Object.keys(prog.starsByLevel).length;
    const unlockedHatSet = new Set(prog.unlockedHatIds);

    container.innerHTML = `
      <div class="screen mt-map-screen ${selectedChapter ? 'mt-spread-mode' : ''}">
        <div class="top-bar mt-top-bar">
          <div class="top-left-group">
            <button class="icon-btn mt-back-btn" type="button" aria-label="${selectedChapter ? 'Chapters' : 'Home'}">
              ${selectedChapter ? ICONS.back : ICONS.home}
            </button>
            <div
              class="avatar-pill static-pill"
              style="--pill-border: ${profileDef.borderColor}; --pill-bg: ${profileDef.softBg};"
            >
              <span class="avatar-pill-icon">${renderAvatarSvg(profileId)}</span>
            </div>
            <div class="mt-star-counter">
              <span class="inline-star">${ICONS.starFilled}</span>
              <span>${earnedTotal}/${TOTAL_MAZE_LEVELS * 3}</span>
            </div>
          </div>

          <div class="top-actions">
            <button class="mt-pill-action mt-album-btn" type="button" aria-label="Story Album">
              <span>📖</span>
              <span class="mt-pill-num">${stickerCount}/${TOTAL_MAZE_LEVELS}</span>
            </button>
            <button class="mt-pill-action mt-closet-btn" type="button" aria-label="Hat Closet">
              <span>👑</span>
              <span class="mt-pill-num">${prog.unlockedHatIds.length}/${MAZE_HATS.length}</span>
            </button>
            <button class="icon-btn mt-music-btn ${state.mazeTalesStoryMusic ? 'active' : ''}" type="button" aria-label="Toggle Story Music">
              ${state.mazeTalesStoryMusic ? '🎵' : '🔇'}
            </button>
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${state.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
            <button class="icon-btn gear-btn" type="button" aria-label="Parent Settings">
              ${ICONS.gear}
            </button>
          </div>
        </div>

        <div class="mt-map-body">
          ${selectedChapter === null ? renderChapterShelf(prog, unlockedHatSet) : renderChapterSpread(selectedChapter, prog, unlockedHatSet)}
        </div>
      </div>
    `;

    // Draw crisp Canvas prop icons onto Episode buttons in Spread mode
    container.querySelectorAll<HTMLCanvasElement>('.mt-ep-prop-canvas').forEach((canvas) => {
      const prop = canvas.dataset.prop as PropId | undefined;
      const ctx = canvas.getContext('2d');
      if (prop && ctx) {
        drawPropOnCanvas(ctx, prop, 28, 28, 38, 0);
      }
    });

    // Wire top bar buttons
    container.querySelector('.mt-back-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      if (selectedChapter !== null) {
        selectedChapter = null;
        storyMusic.setChapterAndMood(1, 'map');
        render();
      } else {
        onExitToHub();
      }
    });

    container.querySelector('.mt-album-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenAlbum(selectedChapter ?? 1);
    });

    container.querySelector('.mt-closet-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenCloset();
    });

    container.querySelector('.mt-music-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const next = !appStore.getState().mazeTalesStoryMusic;
      appStore.setMazeTalesStoryMusic(next);
      storyMusic.setEnabled(next);
      audioManager.playTap();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      storyMusic.setEnabled(appStore.getState().mazeTalesStoryMusic);
      if (!muted) audioManager.playTap();
    });

    container.querySelector('.gear-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      onOpenParentGate();
    });

    // Wire Chapter Cards
    container.querySelectorAll<HTMLButtonElement>('.mt-chapter-card').forEach((card) => {
      card.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const chId = Number(card.dataset.chapter) as ChapterId;
        selectedChapter = chId;
        storyMusic.setChapterAndMood(chId, 'map');
        render();
      });
    });

    // Wire Episode Nodes
    container.querySelectorAll<HTMLButtonElement>('.mt-ep-node.unlocked').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        audioManager.playTap();
        const lvl = Number(btn.dataset.level);
        if (selectedChapter) {
          onSelectEpisode(lvl, selectedChapter);
        }
      });
    });

    container.querySelector('.mt-spread-album-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      if (selectedChapter) onOpenAlbum(selectedChapter);
    });
  };

  syncMusic();
  render();
  const unsub = appStore.subscribe(() => {
    storyMusic.setEnabled(appStore.getState().mazeTalesStoryMusic);
    render();
  });

  return () => {
    unsub();
  };
}

function renderChapterShelf(
  prog: ReturnType<typeof appStore.getProfile>['mazeTales'],
  unlockedHatSet: Set<string>
): string {
  return `
    <div class="mt-chapter-grid">
      ${CHAPTER_THEMES.map((ch) => {
        const episodes = getChapterEpisodes(ch.id);
        const chapterStars = episodes.reduce((s, e) => s + (prog.starsByLevel[e.levelId] ?? 0), 0);
        const hatWon = unlockedHatSet.has(ch.hatId);

        return `
          <button
            class="mt-chapter-card"
            type="button"
            data-chapter="${ch.id}"
            style="--ch-grad: ${ch.palette.cardGradient}; --ch-accent: ${ch.palette.accentColor};"
            aria-label="${ch.title}"
          >
            <div class="mt-chapter-num-pill">${ch.id}</div>
            <div class="mt-chapter-hat-badge ${hatWon ? 'won' : ''}">
              ${renderMazeHatSvg(ch.hatId)}
            </div>
            <div class="mt-chapter-friend">
              ${renderFriendMiniSvg(ch.friendId)}
            </div>
            <div class="mt-chapter-dots">
              ${episodes
                .map((ep) => {
                  const done = (prog.starsByLevel[ep.levelId] ?? 0) >= 1;
                  return `<span class="mt-ch-dot ${done ? 'done' : ''}"></span>`;
                })
                .join('')}
            </div>
            <div class="mt-chapter-stars">
              <span class="inline-star">${ICONS.starFilled}</span>
              <span>${chapterStars}/15</span>
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderChapterSpread(
  chapterId: ChapterId,
  prog: ReturnType<typeof appStore.getProfile>['mazeTales'],
  unlockedHatSet: Set<string>
): string {
  const theme = getChapterTheme(chapterId);
  const episodes = getChapterEpisodes(chapterId);
  const highestUnlocked = prog.unlockedEpisodeByChapter[chapterId] ?? 1;
  const hatWon = unlockedHatSet.has(theme.hatId);

  return `
    <div class="mt-spread-card" style="--ch-grad: ${theme.palette.cardGradient}; --ch-accent: ${theme.palette.accentColor};">
      <div class="mt-spread-header">
        <div class="mt-spread-friend">
          ${renderFriendMiniSvg(theme.friendId)}
        </div>
        <div class="mt-spread-gift ${hatWon ? 'won' : ''}">
          ${renderMazeHatSvg(theme.hatId)}
        </div>
        <button class="mt-spread-album-btn" type="button" aria-label="Chapter Story Album">
          <span>📖</span>
          <span>▶️</span>
        </button>
      </div>

      <div class="mt-ep-path">
        ${episodes
          .map((ep, idx) => {
            const unlocked = ep.episodeNum <= highestUnlocked;
            const stars = prog.starsByLevel[ep.levelId] ?? 0;
            const isNext = unlocked && stars === 0;
            const isFinale = ep.episodeNum === 5;
            return `
              ${idx > 0 ? `<div class="mt-ep-connector ${ep.episodeNum <= highestUnlocked ? 'lit' : ''}"></div>` : ''}
              <button
                class="mt-ep-node ${unlocked ? 'unlocked' : 'locked'} ${isNext ? 'pulse' : ''} ${isFinale ? 'finale' : ''}"
                type="button"
                data-level="${ep.levelId}"
                ${unlocked ? '' : 'disabled'}
                aria-label="Chapter ${chapterId} Episode ${ep.episodeNum}"
              >
                <span class="mt-ep-badge">${ep.episodeNum}</span>
                <div class="mt-ep-art">
                  ${
                    unlocked
                      ? `<canvas class="mt-ep-prop-canvas" data-prop="${ep.goalProp}" width="56" height="56"></canvas>`
                      : `<span class="mt-ep-lock">${ICONS.lock}</span>`
                  }
                </div>
                <div class="mt-ep-stars">
                  ${[1, 2, 3]
                    .map((n) => `<span class="mt-tiny-star">${n <= stars ? ICONS.starFilled : ICONS.starEmpty}</span>`)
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
