import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import {
  EPISODES,
  getChapterTheme,
  getEpisodeConfig,
  getNextEpisodeInChapter,
} from './chapters';
import {
  createMazeRuntime,
  replayIntroCutscene,
  setTapTarget,
  skipIntroCutscene,
  stepMazeEngine,
  triggerGuideButterfly,
} from './engine';
import { renderMazeHatSvg } from './hats';
import {
  drawPropOnCanvas,
  drawStoryVignette,
  renderFriendMiniSvg,
} from './illustrations';
import { MazeCanvasRenderer } from './renderer';
import { storyMusic } from './storyMusic';
import type { ChapterId, Direction, MazeEvent, MazeRuntimeState, PropId, StoryMusicMood } from './types';

export interface MazePlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  onBackToMap: (chapterId: ChapterId) => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
  onOpenCloset: () => void;
}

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

  let shuffleNonce = 0;
  let unmounted = false;
  let rafId = 0;
  let victoryRafId = 0;
  let lastFrameMs = performance.now();
  let lastPlayMood: StoryMusicMood = 'explore';
  let victoryShown = false;

  // Input state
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
    const prog = appState.profiles[profileId].mazeTales;
    return createMazeRuntime({
      profileId,
      hatId: prog.selectedHatId,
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

  // Build Play DOM
  const appState0 = appStore.getState();
  const prog0 = appState0.profiles[profileId].mazeTales;

  container.innerHTML = `
    <div class="screen mt-play-screen">
      <canvas class="mt-play-canvas"></canvas>

      <div class="mt-hud-bar">
        <div class="mt-hud-left">
          <button class="icon-btn mt-hud-back" type="button" aria-label="Back to Chapter">
            ${ICONS.back}
          </button>

          <div class="mt-objective-pill" style="--obj-accent: ${theme.palette.accentColor};">
            <span class="mt-ep-tag">${episode.chapterId}-${episode.episodeNum}</span>
            ${
              episode.mechanics.requiredItem
                ? `<div class="mt-obj-step mt-req-step">
                    <canvas class="mt-hud-prop" data-prop="${episode.mechanics.requiredItem}" width="32" height="32"></canvas>
                    <span class="mt-obj-check">✓</span>
                  </div>
                  <span class="mt-obj-arrow">➜</span>`
                : ''
            }
            <div class="mt-obj-step mt-goal-step">
              <canvas class="mt-hud-prop" data-prop="${episode.goalProp}" width="32" height="32"></canvas>
            </div>
          </div>

          <div class="mt-hud-stars" aria-label="Bonus Stars">
            ${[0, 1, 2]
              .map((i) => `<span class="mt-hud-star" data-star-idx="${i}">${ICONS.starEmpty}</span>`)
              .join('')}
          </div>

          <div class="mt-rainbow-pill hidden" aria-label="Rainbow Power">
            <span>🌈</span>
            <div class="mt-rainbow-track"><div class="mt-rainbow-fill"></div></div>
          </div>
        </div>

        <div class="mt-hud-right">
          <button class="icon-btn mt-btn-hint" type="button" aria-label="Guide Butterfly Hint">✨</button>
          <button class="icon-btn mt-btn-shuffle" type="button" aria-label="Shuffle Maze">🎲</button>
          <button class="icon-btn mt-btn-story" type="button" aria-label="Replay Story">🎬</button>
          <button class="icon-btn mt-btn-dpad ${prog0.dpadEnabled ? 'active' : ''}" type="button" aria-label="Toggle D-Pad">🕹️</button>
          <button class="icon-btn mt-btn-music ${appState0.mazeTalesStoryMusic ? 'active' : ''}" type="button" aria-label="Toggle Story Music">
            ${appState0.mazeTalesStoryMusic ? '🎵' : '🔇'}
          </button>
        </div>
      </div>

      <button class="mt-skip-pill" type="button" aria-label="Skip Story">
        <span>${ICONS.play}</span>
      </button>

      <div class="mt-dpad-pad ${prog0.dpadEnabled ? '' : 'hidden'}" aria-label="Directional Pad">
        <button class="mt-dpad-btn up" data-dir="up" type="button" aria-label="Up">▲</button>
        <div class="mt-dpad-mid">
          <button class="mt-dpad-btn left" data-dir="left" type="button" aria-label="Left">◀</button>
          <div class="mt-dpad-center"></div>
          <button class="mt-dpad-btn right" data-dir="right" type="button" aria-label="Right">▶</button>
        </div>
        <button class="mt-dpad-btn down" data-dir="down" type="button" aria-label="Down">▼</button>
      </div>

      <div class="mt-victory-layer hidden"></div>
    </div>
  `;

  // Paint crisp HUD prop icons
  container.querySelectorAll<HTMLCanvasElement>('.mt-hud-prop').forEach((c) => {
    const prop = c.dataset.prop as PropId | undefined;
    const ctx = c.getContext('2d');
    if (prop && ctx) drawPropOnCanvas(ctx, prop, 16, 16, 24, 0);
  });

  const canvas = container.querySelector<HTMLCanvasElement>('.mt-play-canvas')!;
  const skipPill = container.querySelector<HTMLButtonElement>('.mt-skip-pill')!;
  const dpadEl = container.querySelector<HTMLDivElement>('.mt-dpad-pad')!;
  const victoryLayer = container.querySelector<HTMLDivElement>('.mt-victory-layer')!;
  const hintBtn = container.querySelector<HTMLButtonElement>('.mt-btn-hint')!;
  const dpadToggleBtn = container.querySelector<HTMLButtonElement>('.mt-btn-dpad')!;
  const musicToggleBtn = container.querySelector<HTMLButtonElement>('.mt-btn-music')!;
  const rainbowPill = container.querySelector<HTMLDivElement>('.mt-rainbow-pill')!;
  const rainbowFill = container.querySelector<HTMLDivElement>('.mt-rainbow-fill')!;

  const renderer = new MazeCanvasRenderer(canvas);
  const handleResize = () => {
    renderer.resize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  };
  handleResize();
  window.addEventListener('resize', handleResize);

  // Start adaptive chapter story music immediately!
  storyMusic.start(episode.chapterId, episode.story.introMood, appState0.mazeTalesStoryMusic);

  const updateHudProgress = () => {
    const reqStep = container.querySelector<HTMLElement>('.mt-req-step');
    if (reqStep && state.maze.requiredItem) {
      reqStep.classList.toggle('done', state.maze.requiredItem.collected);
    }

    const totalB = state.maze.bonuses.length;
    const gotB = state.maze.bonuses.filter((b) => b.collected).length;
    // Live preview of how many stars player will earn upon reaching goal
    let litStars = 1; // Finishing always gives 1 star, show live bonus slots filling!
    if (totalB > 0) {
      litStars = gotB >= totalB ? 3 : gotB >= Math.ceil(totalB / 2) ? 2 : 0;
    }
    container.querySelectorAll<HTMLElement>('.mt-hud-star').forEach((el) => {
      const idx = Number(el.dataset.starIdx);
      const filled = idx < litStars;
      if (el.dataset.filled !== String(filled)) {
        el.dataset.filled = String(filled);
        el.innerHTML = filled ? ICONS.starFilled : ICONS.starEmpty;
      }
    });

    skipPill.classList.toggle('hidden', state.phase !== 'intro');
    const dpadWanted = appStore.getProfile(profileId).mazeTales.dpadEnabled;
    dpadEl.classList.toggle('hidden', state.phase !== 'playing' || !dpadWanted);
    hintBtn.classList.toggle('glow', state.phase === 'playing' && state.idleTimer > 7.5);

    const rainbowActive = state.phase === 'playing' && state.rainbowTimer > 0;
    rainbowPill.classList.toggle('hidden', !rainbowActive);
    if (rainbowActive) {
      const pct = Math.max(0, Math.min(100, (state.rainbowTimer / Math.max(1, state.rainbowMaxDuration)) * 100));
      rainbowFill.style.width = `${pct.toFixed(1)}%`;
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
          if (ev.mood === 'cliffhanger') {
            storyMusic.setChapterAndMood(episode.chapterId, 'cliffhanger');
          }
          break;
        case 'phase_change':
          if (ev.phase === 'intro') {
            storyMusic.setChapterAndMood(episode.chapterId, episode.story.introMood);
          } else if (ev.phase === 'playing') {
            storyMusic.setChapterAndMood(episode.chapterId, 'explore');
          } else if (ev.phase === 'outro') {
            storyMusic.setChapterAndMood(episode.chapterId, 'outro_happy');
          } else if (ev.phase === 'victory') {
            showVictoryOverlay();
          }
          break;
        case 'episode_complete':
          audioManager.playVictory();
          break;
      }
    }
  };

  const showVictoryOverlay = () => {
    if (victoryShown || unmounted) return;
    victoryShown = true;

    const result = appStore.recordMazeTalesRun(
      profileId,
      episode.levelId,
      episode.chapterId,
      episode.episodeNum,
      state.starsEarned,
      theme.hatId
    );

    const nextInChapter = getNextEpisodeInChapter(episode.levelId);
    const nextChapterEp =
      !nextInChapter && episode.chapterId < 8
        ? EPISODES.find((e) => e.chapterId === episode.chapterId + 1 && e.episodeNum === 1) ?? null
        : null;
    const nextTarget = nextInChapter ?? nextChapterEp;

    // Play star pop sequence + capsule celebration if a Chapter Hat was gifted!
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

    victoryLayer.classList.remove('hidden');
    victoryLayer.innerHTML = `
      <div class="mt-victory-card" style="--ch-grad: ${theme.palette.cardGradient}; --ch-accent: ${theme.palette.accentColor};">
        <div class="mt-victory-sticker-wrap">
          <canvas class="mt-victory-sticker-canvas" width="320" height="175"></canvas>
          ${result.isNewSticker ? '<span class="mt-new-sticker-badge">📖 ✨</span>' : ''}
        </div>

        <div class="mt-victory-stars">
          ${[1, 2, 3]
            .map(
              (n) =>
                `<span class="victory-star ${n <= state.starsEarned ? 'earned' : ''}">${
                  n <= state.starsEarned ? ICONS.starFilled : ICONS.starEmpty
                }</span>`
            )
            .join('')}
        </div>

        ${
          result.unlockedHatId
            ? `<div class="mt-hat-gift-box">
                <div class="mt-hat-gift-friend">${renderFriendMiniSvg(theme.friendId)}</div>
                <div class="mt-hat-gift-icon">${renderMazeHatSvg(result.unlockedHatId)}</div>
                <button class="mt-wear-hat-btn" type="button" data-hat="${result.unlockedHatId}">
                  <span>👑</span>
                  <span>✓</span>
                </button>
              </div>`
            : ''
        }

        <div class="mt-victory-actions">
          <button class="mt-vic-btn mt-vic-map" type="button" aria-label="Chapter Map">
            ${ICONS.home}
          </button>
          <button class="mt-vic-btn mt-vic-replay" type="button" aria-label="Replay">
            ${ICONS.replay}
          </button>
          <button class="mt-vic-btn mt-vic-shuffle" type="button" aria-label="Play Fresh Shuffled Maze">
            🎲
          </button>
          ${
            nextTarget
              ? `<button class="mt-vic-btn primary mt-vic-next" type="button" aria-label="Next Episode">
                  ${ICONS.next}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    // Animate sticker preview canvas inside victory modal
    const sCanvas = victoryLayer.querySelector<HTMLCanvasElement>('.mt-victory-sticker-canvas');
    const sCtx = sCanvas?.getContext('2d');
    if (sCanvas && sCtx) {
      const startMs = performance.now();
      const tickSticker = (now: number) => {
        if (unmounted || !victoryShown) return;
        const elapsed = (now - startMs) * 0.001;
        const hat = appStore.getProfile(profileId).mazeTales.selectedHatId;
        drawStoryVignette(sCtx, sCanvas.width, sCanvas.height, {
          profileId,
          hatId: hat,
          episode,
          mode: 'outro',
          progress: Math.min(1, (elapsed % 3.2) / 2.2),
          time: elapsed,
        });
        victoryRafId = requestAnimationFrame(tickSticker);
      };
      victoryRafId = requestAnimationFrame(tickSticker);
    }

    victoryLayer.querySelector<HTMLButtonElement>('.mt-wear-hat-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const hatId = btn.dataset.hat;
      if (!hatId) return;
      appStore.setMazeTalesHat(profileId, hatId);
      state.hatId = hatId;
      audioManager.playStickerPop();
      btn.classList.add('worn');
    });

    victoryLayer.querySelector('.mt-vic-map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap(episode.chapterId);
    });

    victoryLayer.querySelector('.mt-vic-replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });

    victoryLayer.querySelector('.mt-vic-shuffle')?.addEventListener('click', () => {
      audioManager.playTap();
      cancelAnimationFrame(victoryRafId);
      victoryShown = false;
      victoryLayer.classList.add('hidden');
      shuffleNonce++;
      state = createFreshState(true);
      storyMusic.setChapterAndMood(episode.chapterId, 'explore');
      updateHudProgress();
    });

    victoryLayer.querySelector('.mt-vic-next')?.addEventListener('click', () => {
      audioManager.playTap();
      if (nextTarget) onNextLevel(nextTarget.levelId);
    });
  };

  // ---- HUD Button Listeners ----
  container.querySelector('.mt-hud-back')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToMap(episode.chapterId);
  });

  skipPill.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    const evs: MazeEvent[] = [];
    skipIntroCutscene(state, evs);
    processEvents(evs);
    updateHudProgress();
  });

  hintBtn.addEventListener('click', () => {
    audioManager.unlock();
    const evs: MazeEvent[] = [];
    triggerGuideButterfly(state, evs, false);
    processEvents(evs);
  });

  container.querySelector('.mt-btn-shuffle')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playPowerUp();
    cancelAnimationFrame(victoryRafId);
    victoryShown = false;
    victoryLayer.classList.add('hidden');
    shuffleNonce++;
    dragTarget = null;
    state = createFreshState(true); // Instant fresh corridors, no intro replay!
    storyMusic.setChapterAndMood(episode.chapterId, 'explore');
    updateHudProgress();
  });

  container.querySelector('.mt-btn-story')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    if (state.phase === 'playing') {
      const evs: MazeEvent[] = [];
      replayIntroCutscene(state, evs);
      processEvents(evs);
      updateHudProgress();
    }
  });

  dpadToggleBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    const next = !appStore.getProfile(profileId).mazeTales.dpadEnabled;
    appStore.setMazeTalesDpad(profileId, next);
    dpadToggleBtn.classList.toggle('active', next);
    dpadEl.classList.toggle('hidden', !next);
  });

  musicToggleBtn.addEventListener('click', () => {
    audioManager.unlock();
    const next = !appStore.getState().mazeTalesStoryMusic;
    appStore.setMazeTalesStoryMusic(next);
    storyMusic.setEnabled(next);
    musicToggleBtn.classList.toggle('active', next);
    musicToggleBtn.textContent = next ? '🎵' : '🔇';
    audioManager.playTap();
  });

  // ---- Canvas Pointer Controls (Smart Finger-Follow + Tap-to-Go + Intro Skip) ----
  const onCanvasPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    audioManager.unlock();
    if (state.phase === 'intro') {
      const evs: MazeEvent[] = [];
      skipIntroCutscene(state, evs);
      processEvents(evs);
      audioManager.playTap();
      updateHudProgress();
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
      // Ignore synthetic events without pointer capture
    }
    dragTarget = renderer.clientToCell(e.clientX, e.clientY);
  };

  const onCanvasPointerMove = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    e.preventDefault();
    pointerMovedDist = Math.max(
      pointerMovedDist,
      Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY)
    );
    if (state.phase === 'playing') {
      dragTarget = renderer.clientToCell(e.clientX, e.clientY);
    }
  };

  const onCanvasPointerUp = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    const elapsedMs = performance.now() - pointerDownTime;
    const cellPt = renderer.clientToCell(e.clientX, e.clientY);
    activePointerId = null;
    dragTarget = null;

    // Quick crisp tap -> Tap-to-Go shortest path walk!
    if (state.phase === 'playing' && pointerMovedDist < 18 && elapsedMs < 360) {
      const tapped = { c: Math.floor(cellPt.x), r: Math.floor(cellPt.y) };
      if (setTapTarget(state, tapped)) {
        audioManager.playTap();
      }
    }
  };

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerUp);

  // ---- On-Screen D-Pad Controls ----
  dpadEl.querySelectorAll<HTMLButtonElement>('.mt-dpad-btn').forEach((btn) => {
    const dir = btn.dataset.dir as Direction;
    const startHold = (e: PointerEvent) => {
      e.preventDefault();
      audioManager.unlock();
      if (state.phase === 'intro') {
        const evs: MazeEvent[] = [];
        skipIntroCutscene(state, evs);
        processEvents(evs);
      }
      dpadDir = dir;
      btn.classList.add('pressed');
    };
    const endHold = () => {
      if (dpadDir === dir) dpadDir = null;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointerleave', endHold);
    btn.addEventListener('pointercancel', endHold);
  });

  // ---- Keyboard Controls (Desktop playtesting) ----
  const keyToDir = (key: string): Direction | null => {
    switch (key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        return 'up';
      case 'ArrowDown':
      case 's':
      case 'S':
        return 'down';
      case 'ArrowLeft':
      case 'a':
      case 'A':
        return 'left';
      case 'ArrowRight':
      case 'd':
      case 'D':
        return 'right';
      default:
        return null;
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (state.phase === 'intro') {
        e.preventDefault();
        const evs: MazeEvent[] = [];
        skipIntroCutscene(state, evs);
        processEvents(evs);
        return;
      }
    }
    if (e.key === 'h' || e.key === 'H') {
      const evs: MazeEvent[] = [];
      triggerGuideButterfly(state, evs, false);
      processEvents(evs);
      return;
    }
    const dir = keyToDir(e.key);
    if (dir) {
      e.preventDefault();
      audioManager.unlock();
      if (state.phase === 'intro') {
        const evs: MazeEvent[] = [];
        skipIntroCutscene(state, evs);
        processEvents(evs);
      }
      heldKeys.add(dir);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    const dir = keyToDir(e.key);
    if (dir) heldKeys.delete(dir);
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Sync live settings changes (e.g. if toggled in Parent Gate or store)
  const unsubStore = appStore.subscribe((nextState) => {
    state.toddlerAssist = nextState.mazeTalesToddlerAssist;
    state.hatId = nextState.profiles[profileId].mazeTales.selectedHatId;
    storyMusic.setEnabled(nextState.mazeTalesStoryMusic);
  });

  // ---- Main 60fps Game & Storybook Animation Loop ----
  updateHudProgress();
  const loop = (nowMs: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;

    const keyboardDir = heldKeys.size > 0 ? Array.from(heldKeys)[heldKeys.size - 1] : null;
    const dirInput = dpadDir ?? keyboardDir;

    const events = stepMazeEngine(state, dt, { dragTarget, dirInput });
    if (events.length > 0) {
      processEvents(events);
    }

    // Adaptive live story music mood: Rainbow Power > Chase Tension > Near Goal > Explore!
    if (state.phase === 'playing') {
      const desiredMood: StoryMusicMood =
        state.rainbowTimer > 0
          ? 'rainbow_power'
          : state.chaserThreat
            ? 'chase'
            : state.nearGoal
              ? 'near_goal'
              : 'explore';
      if (desiredMood !== lastPlayMood) {
        lastPlayMood = desiredMood;
        storyMusic.setChapterAndMood(episode.chapterId, desiredMood);
      }
    }

    updateHudProgress();
    const dpadOn = appStore.getProfile(profileId).mazeTales.dpadEnabled;
    renderer.render(state, { hasDpad: dpadOn, dragTarget });

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(victoryRafId);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('pointerdown', onCanvasPointerDown);
    canvas.removeEventListener('pointermove', onCanvasPointerMove);
    canvas.removeEventListener('pointerup', onCanvasPointerUp);
    canvas.removeEventListener('pointercancel', onCanvasPointerUp);
    unsubStore();
  };
}
