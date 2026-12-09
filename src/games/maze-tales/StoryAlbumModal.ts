import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { CHAPTER_THEMES, TOTAL_MAZE_LEVELS, getChapterEpisodes, getChapterTheme } from './chapters';
import { drawPropOnCanvas, drawStoryVignette, renderFriendMiniSvg } from './illustrations';
import { storyMusic } from './storyMusic';
import type { ChapterId, EpisodeConfig } from './types';

export function openStoryAlbumModal(
  profileId: ProfileId,
  initialChapterId: ChapterId,
  onClose: () => void
): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mt-modal-backdrop';

  let activeChapter: ChapterId = initialChapterId;
  let selectedEpisode: EpisodeConfig | null = null;
  let fullMovieMode = false;
  let movieStartTime = 0;
  let stickerStartTime = 0;
  let rafId = 0;
  let closed = false;

  const MOVIE_BEAT_SECONDS = 2.4; // 5 episodes * 2.4s = 12s wordless mini-film!

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    overlay.remove();
    onClose();
  };

  const render = () => {
    const progress = appStore.getProfile(profileId).mazeTales;
    const theme = getChapterTheme(activeChapter);
    const episodes = getChapterEpisodes(activeChapter);
    const totalUnlockedStickers = Object.keys(progress.starsByLevel).length;
    const chapterCompletedCount = episodes.filter((e) => (progress.starsByLevel[e.levelId] ?? 0) >= 1).length;
    const chapterComplete = chapterCompletedCount >= 5;

    // Pick first unlocked sticker in this chapter if none selected
    if (
      !selectedEpisode ||
      selectedEpisode.chapterId !== activeChapter ||
      (progress.starsByLevel[selectedEpisode.levelId] ?? 0) < 1
    ) {
      selectedEpisode = episodes.find((e) => (progress.starsByLevel[e.levelId] ?? 0) >= 1) ?? null;
    }

    overlay.innerHTML = `
      <div class="modal-card mt-album-card" role="dialog" aria-modal="true" aria-label="Story Album">
        <div class="modal-header">
          <div class="mt-modal-title-row">
            <span class="mt-modal-badge">📖</span>
            <span class="mt-modal-count">${totalUnlockedStickers} / ${TOTAL_MAZE_LEVELS}</span>
          </div>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="mt-album-tabs">
          ${CHAPTER_THEMES.map((ch) => {
            const chEps = getChapterEpisodes(ch.id);
            const chDone = chEps.filter((e) => (progress.starsByLevel[e.levelId] ?? 0) >= 1).length;
            return `
              <button
                class="mt-album-tab ${ch.id === activeChapter ? 'active' : ''}"
                type="button"
                data-chapter="${ch.id}"
                style="--tab-accent: ${ch.palette.accentColor};"
                aria-label="${ch.title}"
              >
                <span class="mt-album-tab-friend">${renderFriendMiniSvg(ch.friendId)}</span>
                <span class="mt-album-tab-count">${chDone}/5</span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="mt-theater-box" style="--ch-grad: ${theme.palette.cardGradient};">
          <canvas class="mt-theater-canvas" width="440" height="230"></canvas>
          ${
            !selectedEpisode
              ? `<div class="mt-theater-empty">
                  <div class="mt-theater-empty-friend">${renderFriendMiniSvg(theme.friendId)}</div>
                  <div class="mt-theater-empty-lock">${ICONS.lock}</div>
                </div>`
              : ''
          }
          ${
            chapterComplete
              ? `<button class="mt-movie-btn ${fullMovieMode ? 'playing' : ''}" type="button" aria-label="Watch Full Story">
                  ${fullMovieMode ? '⏹' : '▶️'}
                  <span class="mt-movie-dots">
                    ${[1, 2, 3, 4, 5].map((n) => `<span class="mt-movie-dot" data-dot="${n}"></span>`).join('')}
                  </span>
                </button>`
              : ''
          }
        </div>

        <div class="mt-sticker-row">
          ${episodes
            .map((ep) => {
              const stars = progress.starsByLevel[ep.levelId] ?? 0;
              const unlocked = stars >= 1;
              const isSelected = !fullMovieMode && selectedEpisode?.levelId === ep.levelId;
              return `
                <button
                  class="mt-sticker-slot ${unlocked ? 'unlocked' : 'locked'} ${isSelected ? 'selected' : ''}"
                  type="button"
                  data-level="${ep.levelId}"
                  ${unlocked ? '' : 'disabled'}
                  aria-label="Episode ${ep.episodeNum}"
                >
                  <span class="mt-sticker-num">${ep.episodeNum}</span>
                  ${
                    unlocked
                      ? `<canvas class="mt-sticker-mini" data-prop="${ep.goalProp}" width="54" height="54"></canvas>`
                      : `<span class="mt-sticker-lock">${ICONS.lock}</span>`
                  }
                  <div class="mt-sticker-stars">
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

    // Paint crisp prop icons onto unlocked sticker slots
    overlay.querySelectorAll<HTMLCanvasElement>('.mt-sticker-mini').forEach((mini) => {
      const prop = mini.dataset.prop as EpisodeConfig['goalProp'] | undefined;
      const mctx = mini.getContext('2d');
      if (prop && mctx) {
        drawPropOnCanvas(mctx, prop, 27, 27, 36, 0);
      }
    });

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      close();
    });

    overlay.querySelectorAll<HTMLButtonElement>('.mt-album-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ch = Number(btn.dataset.chapter) as ChapterId;
        if (!ch || ch === activeChapter) return;
        activeChapter = ch;
        fullMovieMode = false;
        selectedEpisode = null;
        audioManager.playTap();
        storyMusic.setChapterAndMood(activeChapter, 'map');
        render();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('.mt-sticker-slot.unlocked').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.dataset.level);
        const found = episodes.find((e) => e.levelId === lvl);
        if (!found) return;
        fullMovieMode = false;
        selectedEpisode = found;
        stickerStartTime = performance.now() * 0.001;
        audioManager.playStickerPop();
        storyMusic.playEpisodeJingle(activeChapter, found.episodeNum);
        render();
      });
    });

    overlay.querySelector<HTMLButtonElement>('.mt-movie-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      fullMovieMode = !fullMovieMode;
      movieStartTime = performance.now() * 0.001;
      if (fullMovieMode) {
        storyMusic.setChapterAndMood(activeChapter, 'outro_happy');
      } else {
        storyMusic.setChapterAndMood(activeChapter, 'map');
      }
      render();
    });

    startTheaterLoop(episodes);
  };

  const startTheaterLoop = (episodes: EpisodeConfig[]) => {
    cancelAnimationFrame(rafId);
    const canvas = overlay.querySelector<HTMLCanvasElement>('.mt-theater-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = (nowMs: number) => {
      if (closed) return;
      const now = nowMs * 0.001;
      const hatId = appStore.getProfile(profileId).mazeTales.selectedHatId;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (fullMovieMode && episodes.length === 5) {
        const totalDur = MOVIE_BEAT_SECONDS * 5;
        const elapsed = (now - movieStartTime) % totalDur;
        const epIdx = Math.min(4, Math.floor(elapsed / MOVIE_BEAT_SECONDS));
        const localP = (elapsed % MOVIE_BEAT_SECONDS) / MOVIE_BEAT_SECONDS;
        const ep = episodes[epIdx];
        const mode = localP < 0.45 && epIdx < 4 ? 'intro' : 'outro';
        const modeP = mode === 'intro' ? localP / 0.45 : (localP - (epIdx < 4 ? 0.45 : 0)) / (epIdx < 4 ? 0.55 : 1);

        drawStoryVignette(ctx, canvas.width, canvas.height, {
          profileId,
          hatId,
          episode: ep,
          mode,
          progress: Math.min(1, Math.max(0, modeP)),
          time: now,
        });

        // Highlight active episode dot
        overlay.querySelectorAll<HTMLElement>('.mt-movie-dot').forEach((dot) => {
          dot.classList.toggle('active', Number(dot.dataset.dot) === epIdx + 1);
        });
      } else if (selectedEpisode) {
        const localT = (now - stickerStartTime) % 4.4;
        const mode = localT < 2.2 ? 'intro' : 'outro';
        const modeP = (localT % 2.2) / 2.2;
        drawStoryVignette(ctx, canvas.width, canvas.height, {
          profileId,
          hatId,
          episode: selectedEpisode,
          mode,
          progress: modeP,
          time: now,
        });
      }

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
  stickerStartTime = performance.now() * 0.001;
  render();
  return close;
}
