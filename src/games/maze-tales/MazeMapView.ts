import { audioManager } from '../../core/audio';
import { getProfileDef } from '../../core/profiles';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CHAPTER_THEMES, getChapterEpisodes, getChapterTheme, TOTAL_MAZE_LEVELS } from './chapters';
import { hatSvg, MAZE_HATS } from './hats';
import { CONTROL_ICONS, friendSvg, heroFaceSvg, heroSvg, OBJECT_ICONS, propSvg, starRow } from './icons';
import { paintScenery } from './scenery';
import { storyMusic } from './storyMusic';
import type { ChapterId } from './types';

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

type Progress = ReturnType<typeof appStore.getProfile>['mazeTales'];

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
  let openChapter: ChapterId | null = initialChapterId;
  const profile = getProfileDef(profileId);
  const progress = () => appStore.getProfile(profileId).mazeTales;

  container.innerHTML = `
    <div class="screen mz-root mz-map">
      <header class="mz-bar">
        <button class="mz-btn" type="button" data-act="back"></button>
        <span class="mz-me" style="--mz-me: ${profile.softBg}; --mz-me-edge: ${profile.borderColor}"></span>
        <span class="mz-tally"><span class="mz-star">${OBJECT_ICONS.star}</span><span data-count="stars"></span></span>
        <span class="mz-bar-gap"></span>
        <button class="mz-btn mz-btn--count" type="button" data-act="album" aria-label="Story Album"><span class="mz-btn-art">${OBJECT_ICONS.book}</span><span data-count="album"></span></button>
        <button class="mz-btn mz-btn--count" type="button" data-act="closet" aria-label="Hat Closet"><span class="mz-btn-art">${OBJECT_ICONS.hat}</span><span data-count="hats"></span></button>
        <button class="mz-btn mz-btn--toggle" type="button" data-act="music" aria-label="Toggle Story Music"></button>
        <button class="mz-btn" type="button" data-act="mute" aria-label="Toggle Sound"></button>
        <button class="mz-btn" type="button" data-act="gear" aria-label="Parent Settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="mz-body"></main>
    </div>
  `;

  const find = (selector: string) => container.querySelector<HTMLElement>(selector)!;
  const body = find('.mz-body');

  const paintScenes = () => {
    const night = getTheme() === 'dark';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    body.querySelectorAll<HTMLCanvasElement>('.mz-scene').forEach((canvas) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      paintScenery(ctx, w, h, Number(canvas.dataset.scene) as ChapterId, night);
    });
  };

  const emptyScenes = () => {
    body.querySelectorAll<HTMLCanvasElement>('.mz-scene').forEach((canvas) => {
      canvas.width = 0;
    });
  };

  /** What the pages show. Hats and switches change without turning the page. */
  const signature = (p: Progress) => JSON.stringify([openChapter, p.starsByLevel, p.unlockedEpisodeByChapter, p.unlockedHatIds]);
  let shown = '';

  const renderBody = () => {
    const p = progress();
    shown = signature(p);
    const focused = document.activeElement instanceof HTMLElement && body.contains(document.activeElement) ? document.activeElement.dataset : null;
    const back = focused?.level ? `[data-level="${focused.level}"]` : focused?.chapter ? `[data-chapter="${focused.chapter}"]` : null;
    emptyScenes();
    body.innerHTML = openChapter === null ? shelf(p) : spread(openChapter, p);
    body.scrollTop = 0;
    paintScenes();
    if (back) body.querySelector<HTMLElement>(back)?.focus({ preventScroll: true });
  };

  const syncBar = () => {
    const app = appStore.getState();
    const p = progress();
    const backBtn = find('[data-act="back"]');
    backBtn.innerHTML = openChapter === null ? CONTROL_ICONS.home : CONTROL_ICONS.back;
    backBtn.setAttribute('aria-label', openChapter === null ? 'Home' : 'Chapters');
    find('[data-count="stars"]').textContent = `${Object.values(p.starsByLevel).reduce((sum, n) => sum + n, 0)}/${TOTAL_MAZE_LEVELS * 3}`;
    find('[data-count="album"]').textContent = `${Object.keys(p.starsByLevel).length}/${TOTAL_MAZE_LEVELS}`;
    find('[data-count="hats"]').textContent = `${p.unlockedHatIds.length}/${MAZE_HATS.length}`;
    const music = find('[data-act="music"]');
    music.innerHTML = app.mazeTalesStoryMusic ? CONTROL_ICONS.musicOn : CONTROL_ICONS.musicOff;
    music.setAttribute('aria-pressed', String(app.mazeTalesStoryMusic));
    find('[data-act="mute"]').innerHTML = app.audio.muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    find('.mz-me').innerHTML = heroFaceSvg(profileId, { hatId: p.selectedHatId });
    container.querySelectorAll<HTMLElement>('[data-hero]').forEach((el) => {
      el.innerHTML = heroSvg(profileId, { hatId: p.selectedHatId });
    });
  };

  const turnTo = (chapter: ChapterId | null) => {
    const from = openChapter;
    openChapter = chapter;
    storyMusic.setChapterAndMood(chapter ?? 1, 'map');
    renderBody();
    syncBar();
    const next = chapter === null ? body.querySelector<HTMLElement>(`[data-chapter="${from}"]`) : find('[data-act="back"]');
    next?.focus({ preventScroll: chapter !== null });
  };

  const onClick = (e: MouseEvent) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    const act = button?.dataset.act;
    if (!button || !act) return;
    audioManager.unlock();
    if (act === 'music') {
      appStore.setMazeTalesStoryMusic(!appStore.getState().mazeTalesStoryMusic);
      audioManager.playTap();
      return;
    }
    if (act === 'mute') {
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      storyMusic.setEnabled(appStore.getState().mazeTalesStoryMusic);
      if (!muted) audioManager.playTap();
      return;
    }
    audioManager.playTap();
    switch (act) {
      case 'back':
        if (openChapter === null) onExitToHub();
        else turnTo(null);
        break;
      case 'album':
        onOpenAlbum(openChapter ?? 1);
        break;
      case 'closet':
        onOpenCloset();
        break;
      case 'gear':
        onOpenParentGate();
        break;
      case 'chapter':
        turnTo(Number(button.dataset.chapter) as ChapterId);
        break;
      case 'episode':
        if (openChapter) onSelectEpisode(Number(button.dataset.level), openChapter);
        break;
    }
  };

  // On the screen itself: the click that leaves a level still bubbles through the shared container.
  find('.mz-map').addEventListener('click', onClick);
  storyMusic.start(openChapter ?? 1, 'map', appStore.getState().mazeTalesStoryMusic);
  renderBody();
  syncBar();

  const resizer = new ResizeObserver(() => {
    const scene = body.querySelector<HTMLCanvasElement>('.mz-scene');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (scene && Math.abs(scene.width - scene.clientWidth * dpr) > 1) paintScenes();
  });
  resizer.observe(body);
  const unsubTheme = subscribeTheme(paintScenes);
  const unsubStore = appStore.subscribe(() => {
    storyMusic.setEnabled(appStore.getState().mazeTalesStoryMusic);
    if (signature(progress()) !== shown) renderBody();
    syncBar();
  });

  return () => {
    resizer.disconnect();
    unsubTheme();
    unsubStore();
    emptyScenes();
  };
}

/** The chapter the child is in the middle of, or the first one still open. */
function currentChapter(p: Progress): ChapterId {
  const done = (id: ChapterId) => getChapterEpisodes(id).filter((ep) => (p.starsByLevel[ep.levelId] ?? 0) > 0).length;
  const open = CHAPTER_THEMES.filter((ch) => done(ch.id) < 5);
  return (open.find((ch) => done(ch.id) > 0) ?? open[0] ?? CHAPTER_THEMES[CHAPTER_THEMES.length - 1]).id;
}

const BOOKMARK = '<svg class="mz-bookmark" viewBox="0 0 24 52" aria-hidden="true"><path d="M1.5-4H22.5V49L12 39.5 1.5 49Z"/></svg>';

function shelf(p: Progress): string {
  const here = currentChapter(p);
  const plates = CHAPTER_THEMES.map((ch) => {
    const episodes = getChapterEpisodes(ch.id);
    const stars = episodes.reduce((sum, ep) => sum + (p.starsByLevel[ep.levelId] ?? 0), 0);
    const won = p.unlockedHatIds.includes(ch.hatId);
    return `
      <button class="mz-chapter ${ch.id === here ? 'is-here' : ''}" type="button" data-act="chapter" data-chapter="${ch.id}" aria-label="${ch.title}">
        <span class="mz-plate"><canvas class="mz-scene" data-scene="${ch.id}"></canvas></span>
        ${ch.id === here ? `${BOOKMARK}<span class="mz-chapter-hero" data-hero></span>` : ''}
        <span class="mz-chapter-friend">${friendSvg(ch.friendId)}</span>
        <span class="mz-chapter-num">${ch.id}</span>
        <span class="mz-chapter-hat ${won ? 'is-won' : ''}">${hatSvg(ch.hatId, !won)}</span>
        <span class="mz-chapter-foot">
          <span class="mz-dots">${episodes.map((ep) => `<i class="${(p.starsByLevel[ep.levelId] ?? 0) > 0 ? 'is-done' : ''}"></i>`).join('')}</span>
          <span class="mz-chapter-stars"><span class="mz-star">${OBJECT_ICONS.star}</span>${stars}/15</span>
        </span>
      </button>`;
  });
  return `<div class="mz-book mz-atlas">${plates.join('')}</div>`;
}

function spread(chapterId: ChapterId, p: Progress): string {
  const theme = getChapterTheme(chapterId);
  const open = p.unlockedEpisodeByChapter[chapterId] ?? 1;
  const won = p.unlockedHatIds.includes(theme.hatId);
  const episodes = getChapterEpisodes(chapterId);
  const nextUp = episodes.find((ep) => ep.episodeNum <= open && !(p.starsByLevel[ep.levelId] ?? 0));
  const nodes = episodes.map((ep) => {
    const unlocked = ep.episodeNum <= open;
    const stars = p.starsByLevel[ep.levelId] ?? 0;
    const isNext = ep === nextUp;
    return `
      <button class="mz-episode mz-episode--${ep.episodeNum} ${isNext ? 'is-next' : ''}" type="button" data-act="episode" data-level="${ep.levelId}" ${unlocked ? '' : 'disabled'} aria-label="Chapter ${chapterId} Episode ${ep.episodeNum}">
        ${unlocked ? `<canvas class="mz-scene" data-scene="${chapterId}"></canvas>` : ''}
        <span class="mz-episode-num">${ep.episodeNum}</span>
        <span class="mz-episode-art">${unlocked ? propSvg(ep.goalProp) : CONTROL_ICONS.lock}</span>
        <span class="mz-episode-stars">${unlocked ? starRow(stars) : ''}</span>
        ${isNext ? '<span class="mz-episode-hero" data-hero></span>' : ''}
      </button>`;
  });
  return `
    <div class="mz-book mz-spread">
      <section class="mz-page mz-page--scene" aria-label="${theme.title}">
        <span class="mz-plate"><canvas class="mz-scene" data-scene="${chapterId}"></canvas></span>
        <span class="mz-spread-friend">${friendSvg(theme.friendId, won ? 'celebrate' : 'happy')}</span>
        <span class="mz-spread-gift ${won ? 'is-won' : ''}">${hatSvg(theme.hatId, !won)}</span>
        <button class="mz-btn mz-btn--big mz-btn--main mz-spread-album" type="button" data-act="album" aria-label="Chapter Story Album">${CONTROL_ICONS.story}</button>
      </section>
      <section class="mz-page mz-page--trail">
        <svg class="mz-trail" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true"><path d="M50 50H250C296 50 296 101 240 101H60C6 101 6 150 60 150H220"/></svg>
        ${nodes.join('')}
      </section>
    </div>`;
}
