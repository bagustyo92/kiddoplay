import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CHAPTER_THEMES, getChapterEpisodes, getChapterTheme, TOTAL_MAZE_LEVELS } from './chapters';
import { holdFocus } from './dialog';
import { CONTROL_ICONS, friendFaceSvg, friendSvg, OBJECT_ICONS, propSvg, starRow } from './icons';
import { storyMusic } from './storyMusic';
import { StoryStage } from './storyScene';
import type { ChapterId, EpisodeConfig } from './types';

/** Five episodes make a twelve second film. */
const FILM_BEAT_SECONDS = 2.4;
const STICKER_SECONDS = 4.4;

export function openStoryAlbumModal(profileId: ProfileId, initialChapterId: ChapterId, onClose: () => void): () => void {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const stars = appStore.getProfile(profileId).mazeTales.starsByLevel;
  const starsOf = (ep: EpisodeConfig) => stars[ep.levelId] ?? 0;

  let chapter = initialChapterId;
  let picked: EpisodeConfig | null = null;
  let film = false;
  let startedAt = performance.now();
  let rafId = 0;
  let closed = false;
  let shownStill = '';
  let stage = new StoryStage(dpr, getTheme() === 'dark', calm);

  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop mz-root mz-scrim';
  overlay.innerHTML = `
    <div class="mz-dialog mz-album" role="dialog" aria-modal="true" aria-label="Story Album" tabindex="-1">
      <div class="mz-dialog-head">
        <span class="mz-dialog-art">${OBJECT_ICONS.book}</span>
        <span class="mz-dialog-count">${Object.keys(stars).length}/${TOTAL_MAZE_LEVELS}</span>
        <button class="mz-btn" type="button" data-act="close" aria-label="Close">${CONTROL_ICONS.close}</button>
      </div>
      <div class="mz-tabs">
        ${CHAPTER_THEMES.map((ch) => {
          const done = getChapterEpisodes(ch.id).filter((ep) => starsOf(ep) > 0).length;
          return `<button class="mz-tab" type="button" data-act="tab" data-chapter="${ch.id}" aria-label="${ch.title}"><span class="mz-tab-face">${friendFaceSvg(ch.friendId)}</span><span class="mz-tab-count">${done}/5</span></button>`;
        }).join('')}
      </div>
      <div class="mz-plate mz-theater"><canvas class="mz-theater-stage" role="img"></canvas><div class="mz-theater-over"></div></div>
      <div class="mz-stickers"></div>
    </div>
  `;
  const find = <T extends HTMLElement>(selector: string) => overlay.querySelector<T>(selector)!;
  const canvas = find<HTMLCanvasElement>('.mz-theater-stage');

  const render = () => {
    const theme = getChapterTheme(chapter);
    const episodes = getChapterEpisodes(chapter);
    const complete = episodes.every((ep) => starsOf(ep) > 0);
    if (!picked || picked.chapterId !== chapter) picked = episodes.find((ep) => starsOf(ep) > 0) ?? null;

    overlay.querySelectorAll<HTMLElement>('.mz-tab').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(Number(tab.dataset.chapter) === chapter));
    });
    canvas.setAttribute('aria-label', theme.title);
    canvas.hidden = !picked;
    find('.mz-theater-over').innerHTML = !picked
      ? `<span class="mz-theater-shut">${friendSvg(theme.friendId)}<span class="mz-theater-lock">${CONTROL_ICONS.lock}</span></span>`
      : complete
        ? `<button class="mz-btn mz-btn--main mz-film" type="button" data-act="film" aria-pressed="${film}" aria-label="Watch Full Story">${film ? CONTROL_ICONS.stop : CONTROL_ICONS.play}</button><span class="mz-film-dots" ${film ? '' : 'hidden'}>${episodes.map(() => '<i></i>').join('')}</span>`
        : '';
    find('.mz-stickers').innerHTML = episodes
      .map((ep) => {
        const earned = starsOf(ep);
        return `<button class="mz-sticker" type="button" data-act="sticker" data-level="${ep.levelId}" ${earned ? '' : 'disabled'} aria-pressed="${!film && picked === ep}" aria-label="Episode ${ep.episodeNum}"><span class="mz-episode-num">${ep.episodeNum}</span><span class="mz-episode-art">${earned ? propSvg(ep.goalProp) : CONTROL_ICONS.lock}</span><span class="mz-episode-stars">${earned ? starRow(earned) : ''}</span></button>`;
      })
      .join('');
    shownStill = '';
    cancelAnimationFrame(rafId);
    if (picked) rafId = requestAnimationFrame(tick);
  };

  /** Keeps the pressed button focused when its row is drawn again. */
  const renderFrom = (selector: string) => {
    render();
    overlay.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  };

  const tick = (now: number) => {
    if (closed || !picked) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!ctx || !w || !h) return;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      shownStill = '';
    }
    const t = Math.max(0, now - startedAt) * 0.001;
    let episode = picked;
    let mode: 'intro' | 'outro';
    let progress: number;
    if (film) {
      const at = t % (FILM_BEAT_SECONDS * 5);
      const index = Math.min(4, Math.floor(at / FILM_BEAT_SECONDS));
      const beat = (at % FILM_BEAT_SECONDS) / FILM_BEAT_SECONDS;
      episode = getChapterEpisodes(chapter)[index];
      mode = beat < 0.45 && index < 4 ? 'intro' : 'outro';
      progress = mode === 'intro' ? beat / 0.45 : index < 4 ? (beat - 0.45) / 0.55 : beat;
      const dots = overlay.querySelectorAll<HTMLElement>('.mz-film-dots i');
      if (!dots[index]?.classList.contains('is-on')) dots.forEach((dot, i) => dot.classList.toggle('is-on', i === index));
    } else {
      const at = t % STICKER_SECONDS;
      mode = !calm && at < STICKER_SECONDS / 2 ? 'intro' : 'outro';
      progress = (at % (STICKER_SECONDS / 2)) / (STICKER_SECONDS / 2);
    }
    const still = calm ? `${episode.levelId} ${mode}` : '';
    if (!calm || still !== shownStill) {
      shownStill = still;
      const { selectedHatId } = appStore.getProfile(profileId).mazeTales;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stage.paint(ctx, w, h, { profileId, hatId: selectedHatId, episode, mode, progress: calm ? 1 : progress, time: t });
    }
    if (!calm || film) rafId = requestAnimationFrame(tick);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    unsubTheme();
    stage.release();
    canvas.width = 0;
    overlay.remove();
    letGo();
    onClose();
  };
  const shut = () => {
    audioManager.playTap();
    close();
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      shut();
      return;
    }
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    switch (button?.dataset.act) {
      case 'close':
        shut();
        break;
      case 'tab': {
        const next = Number(button.dataset.chapter) as ChapterId;
        if (next === chapter) return;
        chapter = next;
        film = false;
        startedAt = performance.now();
        audioManager.playTap();
        storyMusic.setChapterAndMood(chapter, 'map');
        render();
        break;
      }
      case 'sticker': {
        const found = getChapterEpisodes(chapter).find((ep) => ep.levelId === Number(button.dataset.level));
        if (!found) return;
        film = false;
        picked = found;
        startedAt = performance.now();
        audioManager.playStickerPop();
        storyMusic.playEpisodeJingle(chapter, found.episodeNum);
        renderFrom(`[data-level="${found.levelId}"]`);
        break;
      }
      case 'film':
        audioManager.playTap();
        film = !film;
        startedAt = performance.now();
        storyMusic.setChapterAndMood(chapter, film ? 'outro_happy' : 'map');
        renderFrom('[data-act="film"]');
        break;
    }
  });

  const onResize = () => {
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  };
  window.addEventListener('resize', onResize);
  const unsubTheme = subscribeTheme((mode) => {
    stage.release();
    stage = new StoryStage(dpr, mode === 'dark', calm);
    shownStill = '';
    onResize();
  });

  document.body.appendChild(overlay);
  render();
  const letGo = holdFocus(find('.mz-dialog'), shut);
  return close;
}
