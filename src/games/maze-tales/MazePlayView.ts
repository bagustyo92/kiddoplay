import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { EPISODES, getChapterTheme, getEpisodeConfig, getNextEpisodeInChapter } from './chapters';
import { holdFocus } from './dialog';
import {
  createMazeRuntime,
  replayIntroCutscene,
  setTapTarget,
  skipIntroCutscene,
  stepMazeEngine,
  triggerGuideButterfly,
} from './engine';
import { hatSvg } from './hats';
import { CONTROL_ICONS, friendSvg, OBJECT_ICONS, propSvg, starRow } from './icons';
import { MazeCanvasRenderer } from './renderer';
import { storyMusic } from './storyMusic';
import { StoryStage } from './storyScene';
import type { ChapterId, Direction, MazeEvent, MazeRuntimeState, StoryMusicMood } from './types';

export interface MazePlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: (chapterId: ChapterId) => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
}

const KEY_DIRECTION: Record<string, Direction> = {
  arrowup: 'up',
  w: 'up',
  arrowdown: 'down',
  s: 'down',
  arrowleft: 'left',
  a: 'left',
  arrowright: 'right',
  d: 'right',
};

const PETALS: ReadonlyArray<readonly [Direction, string]> = [
  ['up', 'Up'],
  ['left', 'Left'],
  ['right', 'Right'],
  ['down', 'Down'],
];

export function mountMazePlayView({
  container,
  profileId,
  levelId,
  onBackToMap,
  onNextLevel,
  onReplay,
}: MazePlayViewOptions): () => void {
  const episode = getEpisodeConfig(levelId);
  const theme = getChapterTheme(episode.chapterId);
  const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let shuffleNonce = 0;
  let unmounted = false;
  let rafId = 0;
  let lastFrameMs = performance.now();
  let lastPlayMood: StoryMusicMood = 'explore';
  let closeVictory: (() => void) | null = null;

  let activePointerId: number | null = null;
  let pointerDownX = 0;
  let pointerDownY = 0;
  let pointerDownTime = 0;
  let pointerMovedDist = 0;
  let dragTarget: { x: number; y: number } | null = null;
  let dpadDir: Direction | null = null;
  const heldKeys = new Set<Direction>();

  const isLandscapeViewport = () => window.innerWidth > window.innerHeight * 1.15;

  const createFreshState = (skipIntro: boolean): MazeRuntimeState => {
    const appState = appStore.getState();
    return createMazeRuntime({
      profileId,
      hatId: appState.profiles[profileId].mazeTales.selectedHatId,
      episode,
      toddlerAssist: appState.mazeTalesToddlerAssist,
      compactMazes: appState.mazeTalesCompactMazes,
      peacefulMode: appState.mazeTalesPeacefulMode,
      landscape: isLandscapeViewport(),
      shuffleNonce,
      skipIntro,
    });
  };

  let state: MazeRuntimeState = createFreshState(false);

  const appState0 = appStore.getState();
  const dpadOn0 = appState0.profiles[profileId].mazeTales.dpadEnabled;
  const wanted = episode.mechanics.requiredItem;

  container.innerHTML = `
    <div class="screen mz-root mz-play">
      <canvas class="mz-board" role="img" aria-label="${theme.title} ${episode.episodeNum}"></canvas>

      <div class="mz-hud">
        <button class="mz-btn" type="button" data-act="back" aria-label="Back to Chapter">${CONTROL_ICONS.back}</button>
        <div class="mz-ribbon" role="group" aria-label="${episode.chapterId}-${episode.episodeNum}">
          ${
            wanted
              ? `<span class="mz-aim" data-hud="wanted">${propSvg(wanted)}<span class="mz-aim-done">${CONTROL_ICONS.check}</span></span><span class="mz-aim-next">${CONTROL_ICONS.arrow}</span>`
              : ''
          }
          <span class="mz-aim">${propSvg(episode.goalProp)}</span>
          <span class="mz-ribbon-stars" data-hud="stars" role="img" aria-label="Bonus Stars">${starRow(0)}</span>
        </div>
        <div class="mz-tools">
          <button class="mz-btn mz-btn--hint" type="button" data-act="hint" aria-label="Guide Butterfly Hint">${OBJECT_ICONS.butterfly}</button>
          <button class="mz-btn" type="button" data-act="shuffle" aria-label="Shuffle Maze">${CONTROL_ICONS.dice}</button>
          <button class="mz-btn" type="button" data-act="story" aria-label="Replay Story">${CONTROL_ICONS.story}</button>
          <button class="mz-btn mz-btn--toggle" type="button" data-act="dpad" aria-pressed="${dpadOn0}" aria-label="Toggle D-Pad">${CONTROL_ICONS.rose}</button>
          <button class="mz-btn mz-btn--toggle" type="button" data-act="music" aria-pressed="${appState0.mazeTalesStoryMusic}" aria-label="Toggle Story Music">${appState0.mazeTalesStoryMusic ? CONTROL_ICONS.musicOn : CONTROL_ICONS.musicOff}</button>
        </div>
      </div>

      <div class="mz-rainbow" data-hud="rainbow" role="img" aria-label="Rainbow Power" hidden><span class="mz-rainbow-fill"></span></div>

      <button class="mz-btn mz-btn--main mz-skip" type="button" data-act="skip" aria-label="Skip Story">${CONTROL_ICONS.next}</button>

      <div class="mz-rose" role="group" aria-label="Directional Pad" ${dpadOn0 ? '' : 'hidden'}>
        ${PETALS.map(([dir, label]) => `<button class="mz-petal mz-petal--${dir}" type="button" data-dir="${dir}" aria-label="${label}">${CONTROL_ICONS.arrow}</button>`).join('')}
        <span class="mz-rose-heart">${CONTROL_ICONS.rose}</span>
      </div>
    </div>
  `;

  const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
  const root = find('.mz-play');
  const canvas = find<HTMLCanvasElement>('.mz-board');
  const hud = find('.mz-hud');
  const skipBtn = find<HTMLButtonElement>('[data-act="skip"]');
  const rose = find('.mz-rose');
  const hintBtn = find('[data-act="hint"]');
  const dpadBtn = find('[data-act="dpad"]');
  const musicBtn = find('[data-act="music"]');
  const rainbow = find('[data-hud="rainbow"]');
  const rainbowFill = find('.mz-rainbow-fill');
  const starsEl = find('[data-hud="stars"]');
  const wantedEl = container.querySelector<HTMLElement>('[data-hud="wanted"]');

  const renderer = new MazeCanvasRenderer(canvas, getTheme() === 'dark', calmQuery.matches);
  const handleResize = () => {
    renderer.resize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  };
  handleResize();
  window.addEventListener('resize', handleResize);
  const refreshLook = () => renderer.setLook(getTheme() === 'dark', calmQuery.matches);
  const unsubTheme = subscribeTheme(refreshLook);
  calmQuery.addEventListener('change', refreshLook);

  storyMusic.start(episode.chapterId, episode.story.introMood, appState0.mazeTalesStoryMusic);

  let shownStars = 0;
  let shownRainbow = -1;
  const updateHud = (dpadWanted: boolean) => {
    if (wantedEl && state.maze.requiredItem) wantedEl.classList.toggle('is-done', state.maze.requiredItem.collected);

    const total = state.maze.bonuses.length;
    let got = 0;
    for (const bonus of state.maze.bonuses) if (bonus.collected) got++;
    // A maze without extras is worth one star; otherwise the row shows what the goal would pay now.
    const lit = total === 0 ? 1 : got >= total ? 3 : got >= Math.ceil(total / 2) ? 2 : 0;
    if (lit !== shownStars) {
      shownStars = lit;
      starsEl.innerHTML = starRow(lit);
    }

    const playing = state.phase === 'playing';
    root.classList.toggle('is-telling', !playing);
    skipBtn.hidden = state.phase !== 'intro';
    rose.hidden = !playing || !dpadWanted;
    hintBtn.classList.toggle('is-calling', playing && state.idleTimer > 7.5);

    const power = playing && state.rainbowTimer > 0;
    rainbow.hidden = !power;
    if (power) {
      const left = Math.round(Math.max(0, Math.min(1, state.rainbowTimer / Math.max(1, state.rainbowMaxDuration))) * 200) / 200;
      if (left !== shownRainbow) {
        shownRainbow = left;
        rainbowFill.style.transform = `scaleX(${left})`;
      }
    }
  };

  const processEvents = (events: MazeEvent[]) => {
    for (const ev of events) {
      switch (ev.type) {
        case 'footstep':
          audioManager.playFootstep(ev.surface);
          break;
        case 'bonus_collect':
          audioManager.playStarCollect(ev.count);
          break;
        case 'required_collect':
          audioManager.playPowerUp();
          break;
        case 'key_gate_open':
          audioManager.playKeyPickup();
          window.setTimeout(() => {
            if (!unmounted) audioManager.playGateUnlock();
          }, 160);
          break;
        case 'switch_bridge_open':
          audioManager.playSwitchPress();
          break;
        case 'portal_warp':
          audioManager.playPortalWhoosh();
          break;
        case 'boost_pad':
          audioManager.playBoostPad();
          break;
        case 'syrup_splash':
          audioManager.playGooSplash();
          break;
        case 'firefly_catch':
          audioManager.playFireflyChime();
          break;
        case 'chaser_alert':
          audioManager.playChaserAlert();
          break;
        case 'rainbow_power_start':
          audioManager.playRainbowPower();
          break;
        case 'chaser_pop':
          audioManager.playChaserPop();
          break;
        case 'caught_reset':
          audioManager.playCaughtPoof();
          break;
        case 'boss_dash':
          audioManager.playDash();
          break;
        case 'hint_appear':
          audioManager.playHintSparkle();
          break;
        case 'goal_locked_nudge':
          audioManager.playGentleBoing();
          break;
        case 'story_beat':
          audioManager.playStoryBeat(ev.mood);
          if (ev.mood === 'cliffhanger') storyMusic.setChapterAndMood(episode.chapterId, 'cliffhanger');
          break;
        case 'phase_change':
          if (ev.phase === 'intro') storyMusic.setChapterAndMood(episode.chapterId, episode.story.introMood);
          else if (ev.phase === 'playing') storyMusic.setChapterAndMood(episode.chapterId, 'explore');
          else if (ev.phase === 'outro') storyMusic.setChapterAndMood(episode.chapterId, 'outro_happy');
          else if (ev.phase === 'victory') showVictory();
          break;
        case 'episode_complete':
          audioManager.playVictory();
          break;
      }
    }
  };

  const skipStory = () => {
    const events: MazeEvent[] = [];
    skipIntroCutscene(state, events);
    processEvents(events);
  };

  const freshMaze = () => {
    closeVictory?.();
    shuffleNonce++;
    dragTarget = null;
    state = createFreshState(true);
    storyMusic.setChapterAndMood(episode.chapterId, 'explore');
  };

  const showVictory = () => {
    if (closeVictory || unmounted) return;

    const result = appStore.recordMazeTalesRun(
      profileId,
      episode.levelId,
      episode.chapterId,
      episode.episodeNum,
      state.starsEarned,
      theme.hatId
    );
    const next =
      getNextEpisodeInChapter(episode.levelId) ??
      EPISODES.find((e) => e.chapterId === episode.chapterId + 1 && e.episodeNum === 1) ??
      null;

    for (let i = 0; i < state.starsEarned; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStar(i);
      }, 220 + i * 240);
    }
    if (result.unlockedHatId) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playCapsulePop();
      }, 900);
    }

    const layer = document.createElement('div');
    layer.className = 'mz-veil';
    layer.innerHTML = `
      <div class="mz-win" role="dialog" aria-modal="true" aria-label="${theme.title}" tabindex="-1">
        <div class="mz-plate mz-win-plate">
          <canvas class="mz-win-stage" role="img" aria-label="${theme.title}"></canvas>
          ${result.isNewSticker ? `<span class="mz-win-new">${OBJECT_ICONS.book}</span>` : ''}
        </div>
        <div class="mz-win-stars" role="img" aria-label="${state.starsEarned} / 3">${starRow(state.starsEarned)}</div>
        ${
          result.unlockedHatId
            ? `<div class="mz-gift">
                <span class="mz-gift-friend">${friendSvg(theme.friendId, 'celebrate')}</span>
                <span class="mz-gift-hat">${hatSvg(result.unlockedHatId)}</span>
                <button class="mz-btn mz-btn--main" type="button" data-act="wear" aria-label="Wear Hat">${CONTROL_ICONS.check}</button>
              </div>`
            : ''
        }
        <div class="mz-win-actions">
          <button class="mz-btn mz-btn--big" type="button" data-act="map" aria-label="Chapter Map">${CONTROL_ICONS.home}</button>
          <button class="mz-btn mz-btn--big" type="button" data-act="replay" aria-label="Replay">${CONTROL_ICONS.replay}</button>
          <button class="mz-btn mz-btn--big" type="button" data-act="again" aria-label="Play Fresh Shuffled Maze">${CONTROL_ICONS.dice}</button>
          ${next ? `<button class="mz-btn mz-btn--big mz-btn--main" type="button" data-act="next" aria-label="Next Episode">${CONTROL_ICONS.next}</button>` : ''}
        </div>
      </div>
    `;
    root.append(layer);
    hud.inert = true;

    const toMap = () => {
      audioManager.playTap();
      onBackToMap(episode.chapterId);
    };
    const letGo = holdFocus(layer.querySelector<HTMLElement>('.mz-win')!, toMap);

    const picture = layer.querySelector<HTMLCanvasElement>('.mz-win-stage')!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let stage: StoryStage | null = null;
    let pictureRaf = 0;
    const startMs = performance.now();
    const drawPicture = (now: number) => {
      const ctx = picture.getContext('2d', { alpha: false });
      const w = picture.clientWidth;
      const h = picture.clientHeight;
      if (!ctx || !w || !h || !stage) return;
      if (picture.width !== Math.round(w * dpr)) {
        picture.width = Math.round(w * dpr);
        picture.height = Math.round(h * dpr);
      }
      const t = (now - startMs) * 0.001;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stage.paint(ctx, w, h, {
        profileId,
        hatId: state.hatId,
        episode,
        mode: 'outro',
        progress: calmQuery.matches ? 1 : Math.min(1, (t % 3.2) / 2.2),
        time: t,
      });
      if (!calmQuery.matches) pictureRaf = requestAnimationFrame(drawPicture);
    };
    const startPicture = () => {
      cancelAnimationFrame(pictureRaf);
      stage?.release();
      stage = new StoryStage(dpr, getTheme() === 'dark', calmQuery.matches);
      drawPicture(performance.now());
    };
    startPicture();
    const unsubPicture = subscribeTheme(startPicture);

    layer.addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
      switch (button?.dataset.act) {
        case 'wear':
          if (!result.unlockedHatId) return;
          appStore.setMazeTalesHat(profileId, result.unlockedHatId);
          state.hatId = result.unlockedHatId;
          audioManager.playStickerPop();
          button.classList.add('is-worn');
          if (calmQuery.matches) startPicture();
          break;
        case 'map':
          toMap();
          break;
        case 'replay':
          audioManager.playTap();
          onReplay();
          break;
        case 'again':
          audioManager.playTap();
          freshMaze();
          break;
        case 'next':
          audioManager.playTap();
          if (next) onNextLevel(next.levelId);
          break;
      }
    });

    closeVictory = () => {
      closeVictory = null;
      cancelAnimationFrame(pictureRaf);
      unsubPicture();
      stage?.release();
      stage = null;
      picture.width = 0;
      letGo();
      layer.remove();
      hud.inert = false;
    };
  };

  root.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!button || button.closest('.mz-veil')) return;
    audioManager.unlock();
    switch (button.dataset.act) {
      case 'back':
        audioManager.playTap();
        onBackToMap(episode.chapterId);
        break;
      case 'skip':
        audioManager.playTap();
        skipStory();
        break;
      case 'hint': {
        const events: MazeEvent[] = [];
        triggerGuideButterfly(state, events, false);
        processEvents(events);
        break;
      }
      case 'shuffle':
        audioManager.playPowerUp();
        freshMaze();
        break;
      case 'story':
        audioManager.playTap();
        if (state.phase === 'playing') {
          const events: MazeEvent[] = [];
          replayIntroCutscene(state, events);
          processEvents(events);
        }
        break;
      case 'dpad': {
        audioManager.playTap();
        const next = !appStore.getProfile(profileId).mazeTales.dpadEnabled;
        appStore.setMazeTalesDpad(profileId, next);
        dpadBtn.setAttribute('aria-pressed', String(next));
        break;
      }
      case 'music': {
        const next = !appStore.getState().mazeTalesStoryMusic;
        appStore.setMazeTalesStoryMusic(next);
        audioManager.playTap();
        break;
      }
    }
  });

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    audioManager.unlock();
    if (state.phase === 'intro') {
      skipStory();
      audioManager.playTap();
      return;
    }
    if (state.phase !== 'playing') return;
    activePointerId = e.pointerId;
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    pointerDownTime = performance.now();
    pointerMovedDist = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic events carry no capturable pointer.
    }
    dragTarget = renderer.clientToCell(e.clientX, e.clientY);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    e.preventDefault();
    pointerMovedDist = Math.max(pointerMovedDist, Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY));
    if (state.phase === 'playing') dragTarget = renderer.clientToCell(e.clientX, e.clientY);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    const heldMs = performance.now() - pointerDownTime;
    const point = renderer.clientToCell(e.clientX, e.clientY);
    activePointerId = null;
    dragTarget = null;
    if (state.phase === 'playing' && pointerMovedDist < 18 && heldMs < 360) {
      if (setTapTarget(state, { c: Math.floor(point.x), r: Math.floor(point.y) })) audioManager.playTap();
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  rose.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((petal) => {
    const dir = petal.dataset.dir as Direction;
    const release = () => {
      if (dpadDir === dir) dpadDir = null;
      petal.classList.remove('is-down');
    };
    petal.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audioManager.unlock();
      if (state.phase === 'intro') skipStory();
      dpadDir = dir;
      petal.classList.add('is-down');
    });
    petal.addEventListener('pointerup', release);
    petal.addEventListener('pointerleave', release);
    petal.addEventListener('pointercancel', release);
  });

  const onKeyDown = (e: KeyboardEvent) => {
    if (closeVictory) return;
    if ((e.key === ' ' || e.key === 'Enter') && state.phase === 'intro' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      skipStory();
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      const events: MazeEvent[] = [];
      triggerGuideButterfly(state, events, false);
      processEvents(events);
      return;
    }
    const dir = KEY_DIRECTION[e.key.toLowerCase()];
    if (!dir) return;
    e.preventDefault();
    audioManager.unlock();
    if (state.phase === 'intro') skipStory();
    heldKeys.add(dir);
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const dir = KEY_DIRECTION[e.key.toLowerCase()];
    if (dir) heldKeys.delete(dir);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  let musicShown = appState0.mazeTalesStoryMusic;
  const unsubStore = appStore.subscribe((next) => {
    state.toddlerAssist = next.mazeTalesToddlerAssist;
    state.hatId = next.profiles[profileId].mazeTales.selectedHatId;
    storyMusic.setEnabled(next.mazeTalesStoryMusic);
    if (next.mazeTalesStoryMusic !== musicShown) {
      musicShown = next.mazeTalesStoryMusic;
      musicBtn.innerHTML = musicShown ? CONTROL_ICONS.musicOn : CONTROL_ICONS.musicOff;
      musicBtn.setAttribute('aria-pressed', String(musicShown));
    }
  });

  const loop = (nowMs: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;

    let dirInput = dpadDir;
    if (!dirInput) for (const dir of heldKeys) dirInput = dir;

    const events = stepMazeEngine(state, dt, { dragTarget, dirInput });
    if (events.length > 0) processEvents(events);

    if (state.phase === 'playing') {
      const mood: StoryMusicMood =
        state.rainbowTimer > 0 ? 'rainbow_power' : state.chaserThreat ? 'chase' : state.nearGoal ? 'near_goal' : 'explore';
      if (mood !== lastPlayMood) {
        lastPlayMood = mood;
        storyMusic.setChapterAndMood(episode.chapterId, mood);
      }
    }

    const hasDpad = appStore.getProfile(profileId).mazeTales.dpadEnabled;
    updateHud(hasDpad);
    renderer.render(state, { hasDpad, dragTarget });
    rafId = requestAnimationFrame(loop);
  };

  updateHud(dpadOn0);
  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    closeVictory?.();
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    calmQuery.removeEventListener('change', refreshLook);
    unsubTheme();
    unsubStore();
    renderer.release();
  };
}
