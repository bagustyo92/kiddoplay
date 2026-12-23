import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { LogicLabelLang, ProfileId } from '../../core/types';
import { evaluateNewLogicAchievements, getLogicAchievement } from './achievements';
import { renderBoard, type Cursor } from './boards';
import { getLogicStage, getLogicWorld, TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { heldControl, holdFocus } from './dialog';
import { LogicSessionEngine, type ActionOutcome } from './engine';
import { generateMixAdventurePuzzles, generateStagePuzzles } from './generators';
import { picture, pictureLine, plainTitle, shared } from './glyphs';
import { chestArt, HAND } from './glyphs/signs';
import { CONTROLS, star } from './icons';
import { ALL_WONDER_TOY_IDS, getWonderToy, getWonderToyIdsForWorld } from './island';
import { logicLandMusic } from './music';
import { renderPawn, type PawnMood } from './pawn';
import { renderIsland, renderToy } from './toys';
import { resolveLabel, type AudioCueSpec, type LogicPuzzle, type MelodyPuzzle } from './types';
import { worldCrest, worldStyle } from './worlds';

export interface LogicPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  stageId: number | null; // null = Mix Adventure
  onBackToMap: () => void;
  onPlayStage: (stageId: number) => void;
  onPlayMixAdventure: () => void;
  onOpenIslandWithToy: (toyId: string | null) => void;
}

export function mountLogicPlayView(opts: LogicPlayViewOptions): () => void {
  const state0 = appStore.getState();
  const isMix = opts.stageId === null;
  const stageDef = !isMix && opts.stageId !== null ? getLogicStage(opts.stageId) : null;
  const worldDef = stageDef ? getLogicWorld(stageDef.worldId) : null;

  const seed = (Date.now() ^ ((opts.stageId ?? 99) * 2654435761)) >>> 0;
  const puzzles = isMix
    ? generateMixAdventurePuzzles(
        state0.profiles[opts.profileId].logicLand.unlockedStageByWorld,
        state0.logicLandSettings.labelLang,
        seed
      )
    : generateStagePuzzles(opts.stageId!, state0.logicLandSettings.labelLang, seed);

  const engine = new LogicSessionEngine(puzzles, state0.logicLandSettings.toddlerAssist);

  opts.container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'll-root ll-play-screen';
  opts.container.appendChild(root);

  const timers: number[] = [];
  const schedule = (fn: () => void, ms: number): number => {
    const id = window.setTimeout(fn, ms);
    timers.push(id);
    return id;
  };
  const clearAllTimers = () => {
    while (timers.length > 0) {
      const id = timers.pop()!;
      window.clearTimeout(id);
    }
  };

  let unmounted = false;
  let advancing = false;
  let melodyPlayingDemo = false;
  const cursor: Cursor = { sortItemId: null, paintIdx: 1, sudokuCell: null, slotId: null };
  let buddyMood: PawnMood = 'idle';
  let releaseDialog: (() => void) | null = null;
  let lastAutoPlayedPuzzleId: string | null = null;

  // Stage Clear + Chest state
  let victoryState: {
    stars: number;
    unlockedNextStage: boolean;
    chestTriggered: boolean;
    chestTaps: number;
    unlockedToyId: string | null;
    earnedAchievementIds: string[];
    poppedBalloons: Set<number>;
  } | null = null;

  const toastHost = document.createElement('div');
  toastHost.className = 'll-toast-host';
  root.appendChild(toastHost);

  const stageHost = document.createElement('div');
  stageHost.className = 'll-play-host';
  root.appendChild(stageHost);

  const fxLayer = document.createElement('div');
  fxLayer.className = 'll-fx-layer';
  root.appendChild(fxLayer);

  const showAchievementToasts = (ids: string[]) => {
    const lang = appStore.getState().logicLandSettings.labelLang;
    const effectiveLang = lang === 'off' ? 'id' : lang;
    ids.forEach((id, idx) => {
      const ach = getLogicAchievement(id);
      if (!ach) return;
      schedule(() => {
        if (unmounted) return;
        audioManager.playAchievementUnlock();
        const toast = document.createElement('div');
        toast.className = 'll-toast';
        toast.innerHTML = `
          <span class="ll-toast-pic">${picture(ach.icon)}</span>
          <strong>${plainTitle(resolveLabel(ach.title, effectiveLang))}</strong>
          <span class="ll-toast-cup">${picture('🏆')}</span>
        `;
        toastHost.appendChild(toast);
        spawnSparkleBurst(window.innerWidth * 0.5, 92, 16);
        schedule(() => {
          toast.classList.add('is-leaving');
          schedule(() => toast.remove(), 380);
        }, 3100);
      }, idx * 750);
    });
  };

  const spawnSparkleBurst = (x: number, y: number, count = 14) => {
    const colors = ['#FFD93D', '#FF595E', '#38BDF8', '#4ADE80', '#EC4899', '#A855F7'];
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = 'll-sparkle-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 36 + Math.random() * 68;
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      dot.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      fxLayer.appendChild(dot);
      schedule(() => dot.remove(), 700);
    }
  };

  const spawnConfettiShower = (count = 36) => {
    const colors = ['#FFD93D', '#FF595E', '#38BDF8', '#4ADE80', '#EC4899', '#A855F7', '#FB923C'];
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('span');
      piece.className = 'll-confetti-piece';
      piece.style.left = `${4 + Math.random() * 92}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.8}s`;
      piece.style.animationDuration = `${1.9 + Math.random() * 1.4}s`;
      fxLayer.appendChild(piece);
      schedule(() => piece.remove(), 3800);
    }
  };

  const playAudioCue = (cue: AudioCueSpec) => {
    for (const n of cue.notes) {
      audioManager.playInstrumentNote(n.instrument, n.freq, n.delay, n.duration);
    }
  };

  const playMelodyDemo = (puzzle: MelodyPuzzle) => {
    if (melodyPlayingDemo) return;
    melodyPlayingDemo = true;
    const keyMap = new Map(puzzle.keys.map((k) => [k.id, k]));
    puzzle.sequence.forEach((keyId, idx) => {
      const key = keyMap.get(keyId);
      if (!key) return;
      schedule(() => {
        if (unmounted) return;
        audioManager.playInstrumentNote(key.instrument, key.freq, 0, 0.36);
        const btn = stageHost.querySelector<HTMLElement>(`[data-melody-key="${keyId}"]`);
        if (btn) {
          btn.classList.add('is-demo-lit');
          schedule(() => btn.classList.remove('is-demo-lit'), Math.max(220, puzzle.stepMs - 90));
        }
      }, 220 + idx * puzzle.stepMs);
    });
    schedule(() => {
      melodyPlayingDemo = false;
    }, 260 + puzzle.sequence.length * puzzle.stepMs);
  };

  const syncContextForCurrentPuzzle = (puzzle: LogicPuzzle) => {
    const needsSilence =
      puzzle.worldId === 'music' ||
      puzzle.kind === 'melody' ||
      (puzzle.kind === 'choice' && puzzle.layout === 'sound');
    logicLandMusic.setContext(puzzle.worldId, needsSilence);

    // Reset per-puzzle helper cursors cleanly
    if (puzzle.kind === 'sort') {
      const snap = engine.getSnapshot().current;
      const remaining = puzzle.items.find((it) => !snap.sortedItemIds.includes(it.id));
      cursor.sortItemId = remaining ? remaining.id : null;
    } else {
      cursor.sortItemId = null;
    }

    if (puzzle.kind === 'symmetry') {
      cursor.paintIdx = 1;
    }

    if (puzzle.kind === 'sudoku') {
      const snap = engine.getSnapshot().current;
      cursor.sudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
    } else {
      cursor.sudokuCell = null;
    }

    if (puzzle.kind === 'slot-build') {
      const snap = engine.getSnapshot().current;
      const nextSlot = puzzle.slots.find((s) => !snap.filledSlots[s.id]);
      cursor.slotId = nextSlot ? nextSlot.id : null;
    } else {
      cursor.slotId = null;
    }
  };

  const findFirstEmptySudokuCell = (grid: number[][]): [number, number] | null => {
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] === -1) return [r, c];
      }
    }
    return null;
  };

  const handleOutcome = (outcome: ActionOutcome, anchorEl?: HTMLElement | null) => {
    if (outcome.status === 'ignored') return;

    if (outcome.status === 'wrong') {
      buddyMood = 'oops';
      audioManager.playGentleBoing();
      render();
      // The redraw replaced the pressed piece, so the shake goes on its successor.
      if (anchorEl) stageHost.querySelector(heldControl(anchorEl))?.classList.add('is-wobble');
      const curPuzzle = engine.getSnapshot().current.puzzle;
      if (outcome.hintTriggered && curPuzzle.kind === 'melody') {
        schedule(() => playMelodyDemo(curPuzzle), 360);
      } else if (
        outcome.hintTriggered &&
        curPuzzle.kind === 'choice' &&
        curPuzzle.layout === 'sound' &&
        curPuzzle.promptMeta?.audioCue
      ) {
        schedule(() => playAudioCue(curPuzzle.promptMeta!.audioCue!), 320);
      }
      schedule(() => {
        if (!unmounted && buddyMood === 'oops') {
          buddyMood = 'idle';
          renderBuddyOnly();
        }
      }, 680);
      return;
    }

    if (outcome.status === 'progress') {
      buddyMood = 'happy';
      audioManager.playSlotSnap();
      if (anchorEl) {
        const rect = anchorEl.getBoundingClientRect();
        spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8);
      }
      const snap = engine.getSnapshot().current;
      if (snap.puzzle.kind === 'sort') {
        const rem = snap.puzzle.items.find((it) => !snap.sortedItemIds.includes(it.id));
        cursor.sortItemId = rem ? rem.id : null;
      } else if (snap.puzzle.kind === 'sudoku') {
        cursor.sudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
      } else if (snap.puzzle.kind === 'slot-build') {
        const nextSlot = snap.puzzle.slots.find((s) => !snap.filledSlots[s.id]);
        cursor.slotId = nextSlot ? nextSlot.id : null;
      }
      render();
      return;
    }

    // ---- Puzzle Solved! ----
    buddyMood = 'happy';
    audioManager.playCorrectPop();
    if (anchorEl) {
      const rect = anchorEl.getBoundingClientRect();
      spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 18);
    } else {
      spawnSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 18);
    }

    // Persist puzzle stats & check mid-stage achievements (first-puzzle, streak-5, streak-15)
    appStore.recordLogicLandPuzzleResult(opts.profileId, outcome.worldId, outcome.firstTrySolved);
    const midNewAch = evaluateNewLogicAchievements(appStore.getProfile(opts.profileId).logicLand);
    const newlyMidGranted = appStore.grantLogicLandAchievements(opts.profileId, midNewAch);
    if (newlyMidGranted.length > 0) {
      showAchievementToasts(newlyMidGranted);
    }

    advancing = true;
    render();

    if (outcome.sessionFinished) {
      schedule(() => {
        if (unmounted) return;
        finishStageSession(outcome.starsEarned, newlyMidGranted);
      }, 820);
    } else {
      schedule(() => {
        if (unmounted) return;
        advancing = false;
        buddyMood = 'idle';
        engine.advanceToNextPuzzle();
        syncContextForCurrentPuzzle(engine.getSnapshot().current.puzzle);
        render();
      }, 820);
    }
  };

  const finishStageSession = (stars: number, midGrantedIds: string[]) => {
    const preferredToys = worldDef ? getWonderToyIdsForWorld(worldDef.id) : [];
    const stageRecord = appStore.recordLogicLandStageComplete(opts.profileId, {
      stageId: stageDef?.stageId ?? null,
      worldId: stageDef?.worldId ?? null,
      stageNumber: stageDef?.stageNumber ?? null,
      starsEarned: stars,
      isMix,
      preferredToyIds: preferredToys,
      allToyIds: ALL_WONDER_TOY_IDS,
    });

    const postAch = evaluateNewLogicAchievements(appStore.getProfile(opts.profileId).logicLand);
    const newlyPostGranted = appStore.grantLogicLandAchievements(opts.profileId, postAch);
    const allEarnedThisRun = Array.from(new Set([...midGrantedIds, ...newlyPostGranted]));

    if (newlyPostGranted.length > 0) {
      showAchievementToasts(newlyPostGranted);
    }

    buddyMood = 'dance';
    victoryState = {
      stars,
      unlockedNextStage: stageRecord.unlockedNextStage,
      chestTriggered: stageRecord.chestTriggered && stageRecord.unlockedToyId !== null,
      chestTaps: 0,
      unlockedToyId: stageRecord.unlockedToyId,
      earnedAchievementIds: allEarnedThisRun,
      poppedBalloons: new Set<number>(),
    };

    audioManager.playVictory();
    spawnConfettiShower(42);
    for (let i = 0; i < stars; i++) {
      schedule(() => {
        if (!unmounted) audioManager.playStarDing(i);
      }, 360 + i * 280);
    }

    render();
  };

  const renderBuddyOnly = () => {
    const buddyEl = stageHost.querySelector('.ll-buddy');
    if (buddyEl) {
      buddyEl.className = `ll-buddy is-${buddyMood}`;
      buddyEl.innerHTML = renderPawn(opts.profileId, buddyMood);
    }
  };

  /** Points the cursor at the next open piece before the board is drawn. */
  const settleCursor = () => {
    const snap = engine.getSnapshot().current;
    const puzzle = snap.puzzle;
    if (puzzle.kind === 'sort' && !cursor.sortItemId) {
      cursor.sortItemId = puzzle.items.find((it) => !snap.sortedItemIds.includes(it.id))?.id ?? null;
    } else if (puzzle.kind === 'sudoku' && !cursor.sudokuCell) {
      cursor.sudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
    } else if (puzzle.kind === 'slot-build' && (!cursor.slotId || snap.filledSlots[cursor.slotId])) {
      cursor.slotId = puzzle.slots.find((s) => !snap.filledSlots[s.id])?.id ?? null;
    }
  };

  const chestHtml = (taps: number, lang: 'id' | 'en'): string => `
    <div class="ll-win">
      <div class="ll-dialog ll-chest-dialog" role="dialog" aria-modal="true" aria-label="${lang === 'en' ? 'Surprise Chest' : 'Peti Kejutan'}" tabindex="-1">
        <button type="button" class="ll-chest is-tap-${taps}" aria-label="Open chest, ${3 - taps}">
          ${shared(`chest/${taps}`, chestArt(taps), '-4 -26 128 134')}
          <span class="ll-hand">${shared('hand', HAND)}</span>
        </button>
        <div class="ll-knocks" aria-hidden="true">${[0, 1, 2].map((i) => star(taps > i)).join('')}</div>
      </div>
    </div>`;

  const renderVictory = (lang: LogicLabelLang): string => {
    if (!victoryState) return '';
    const v = victoryState;
    const spoken = lang === 'off' ? 'id' : lang;

    if (v.chestTriggered && v.chestTaps < 3 && v.unlockedToyId) return chestHtml(v.chestTaps, spoken);

    const toy = v.chestTriggered && v.unlockedToyId ? getWonderToy(v.unlockedToyId) : null;
    const isLast = !isMix && !(stageDef !== null && stageDef.stageId < TOTAL_LOGIC_LAND_STAGES);
    const balloons = ['🎈', '⭐', '🎈', '🌟', '🎈'];
    const trophies = v.earnedAchievementIds.flatMap((id) => getLogicAchievement(id) ?? []);

    return `
      <div class="ll-win">
        <div class="ll-balloons">
          ${balloons
            .map((b, i) => {
              const popped = v.poppedBalloons.has(i);
              return `<button type="button" class="ll-balloon ${popped ? 'is-popped' : ''}" data-balloon-idx="${i}" style="--i:${i}" ${popped ? 'disabled' : ''} aria-label="Pop balloon">${picture(popped ? '✨' : b)}</button>`;
            })
            .join('')}
        </div>
        <div class="ll-dialog" role="dialog" aria-modal="true" aria-label="${v.stars} / 3" tabindex="-1">
          <div class="ll-podium">
            <span class="ll-buddy is-dance">${renderPawn(opts.profileId, 'dance')}</span>
            <span class="ll-podium-step">${isMix ? picture('🎲') : `<b>${stageDef?.stageNumber ?? ''}</b>`}</span>
          </div>
          <div class="ll-won-stars" role="img" aria-label="${v.stars} / 3">
            ${[1, 2, 3].map((i) => `<span class="${v.stars >= i ? 'is-won' : ''}" style="--i:${i}">${star(v.stars >= i)}</span>`).join('')}
          </div>
          ${toy ? `<div class="ll-prize"><span class="ll-prize-toy">${renderToy(toy.id)}</span><strong>${plainTitle(resolveLabel(toy.title, spoken))}</strong></div>` : ''}
          ${
            trophies.length
              ? `<ul class="ll-won-trophies">${trophies.map((a) => `<li><span>${picture(a.icon)}</span>${plainTitle(resolveLabel(a.title, spoken))}</li>`).join('')}</ul>`
              : ''
          }
          <div class="ll-dialog-actions">
            <button type="button" class="ll-btn ll-btn-big ll-v-replay" aria-label="Play again">${CONTROLS.replay}</button>
            ${toy ? `<button type="button" class="ll-btn ll-btn-big ll-btn-art ll-v-island" aria-label="Wonder Island">${renderIsland()}</button>` : ''}
            <button type="button" class="ll-btn ll-btn-big ll-btn-main ${isLast ? 'll-btn-art' : ''} ll-v-next" aria-label="${isMix ? 'Mix Adventure' : isLast ? 'Map' : 'Next'}">${isLast ? picture('🗺️') : CONTROLS.next}</button>
          </div>
        </div>
      </div>`;
  };

  const render = () => {
    if (unmounted) return;
    settleCursor();
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const snap = engine.getSnapshot();
    const puzzle = snap.current.puzzle;
    const activeWorld = getLogicWorld(puzzle.worldId);
    const isMuted = state.audio.muted;
    const held = stageHost.contains(document.activeElement) ? heldControl(document.activeElement as HTMLElement) : '';
    const hadDialog = releaseDialog !== null;
    releaseDialog?.();
    releaseDialog = null;

    stageHost.innerHTML = `
      <div class="ll-play" style="${worldStyle(activeWorld.id)}" ${victoryState ? 'inert' : ''}>
        <header class="ll-bar">
          <button type="button" class="ll-btn ll-back-map-btn" aria-label="Back">${CONTROLS.back}</button>
          <div class="ll-here" role="img" aria-label="${resolveLabel(activeWorld.title, lang === 'off' ? 'id' : lang)} ${stageDef?.stageNumber ?? ''}">
            <span class="ll-here-art">${isMix ? picture('🎲') : worldCrest(activeWorld.id)}</span>
            ${stageDef ? `<b>${stageDef.stageNumber}</b>` : `<span class="ll-here-art">${worldCrest(activeWorld.id)}</span>`}
          </div>
          <div class="ll-bar-end">
            <button type="button" class="ll-btn ll-btn-art ll-hint-btn" aria-label="Hint">${picture('💡')}</button>
            <button type="button" class="ll-btn ll-mute-btn" aria-label="Sound" aria-pressed="${!isMuted}">
              ${isMuted ? CONTROLS.soundOff : CONTROLS.soundOn}
            </button>
          </div>
        </header>
        <div class="ll-track" style="--at:${snap.currentIndex};--of:${snap.puzzles.length}">
          <ol aria-label="${snap.currentIndex + 1} / ${snap.puzzles.length}">
            ${snap.puzzles
              .map((_, i) => {
                const done = i < snap.currentIndex || (i === snap.currentIndex && snap.current.solved);
                return `<li class="${done ? 'is-done' : i === snap.currentIndex ? 'is-now' : ''}">${done ? star() : ''}</li>`;
              })
              .join('')}
          </ol>
          <span class="ll-buddy is-${buddyMood}">${renderPawn(opts.profileId, buddyMood)}</span>
          <span class="ll-bubble ${snap.currentIndex > 2 ? 'is-flipped' : ''}" aria-hidden="true">${pictureLine(puzzle.promptBadge)}</span>
        </div>
        <main class="ll-table">${renderBoard(puzzle, snap.current, lang, cursor)}</main>
      </div>
      ${renderVictory(lang)}
    `;

    if (victoryState) {
      const dialog = stageHost.querySelector<HTMLElement>('.ll-dialog')!;
      const back = hadDialog && held ? stageHost.querySelector<HTMLElement>(held) : null;
      releaseDialog = holdFocus(dialog, () => {
        audioManager.playTap();
        opts.onBackToMap();
      });
      back?.focus({ preventScroll: true });
    } else if (held) {
      stageHost.querySelector<HTMLElement>(held)?.focus({ preventScroll: true });
    }

    // ---- HUD bindings ----
    stageHost.querySelector('.ll-back-map-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      opts.onBackToMap();
    });
    stageHost.querySelector('.ll-mute-btn')?.addEventListener('click', () => {
      appStore.toggleMute();
      if (!appStore.getState().audio.muted) audioManager.playTap();
      render();
    });
    stageHost.querySelector('.ll-hint-btn')?.addEventListener('click', () => {
      if (advancing || victoryState) return;
      audioManager.playHintSparkle();
      engine.triggerManualHint();
      render();
      if (puzzle.kind === 'melody') {
        playMelodyDemo(puzzle);
      } else if (puzzle.kind === 'choice' && puzzle.layout === 'sound' && puzzle.promptMeta?.audioCue) {
        playAudioCue(puzzle.promptMeta.audioCue);
      }
    });

    // ---- Victory / Chest bindings ----
    if (victoryState) {
      stageHost.querySelector('.ll-chest')?.addEventListener('click', (e) => {
        if (!victoryState) return;
        const btn = e.currentTarget as HTMLElement;
        const rect = btn.getBoundingClientRect();
        audioManager.playChestKnock(victoryState.chestTaps);
        victoryState.chestTaps++;
        spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, victoryState.chestTaps >= 3 ? 28 : 12);
        if (victoryState.chestTaps >= 3) {
          spawnConfettiShower(32);
        }
        render();
      });

      stageHost.querySelectorAll<HTMLButtonElement>('[data-balloon-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!victoryState) return;
          const idx = Number(btn.dataset.balloonIdx);
          victoryState.poppedBalloons.add(idx);
          audioManager.playBalloonPop(idx);
          const rect = btn.getBoundingClientRect();
          spawnSparkleBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12);
          render();
        });
      });

      stageHost.querySelector('.ll-v-replay')?.addEventListener('click', () => {
        audioManager.playTap();
        if (isMix) opts.onPlayMixAdventure();
        else if (stageDef) opts.onPlayStage(stageDef.stageId);
      });
      stageHost.querySelector('.ll-v-island')?.addEventListener('click', () => {
        audioManager.playTap();
        opts.onOpenIslandWithToy(victoryState?.unlockedToyId ?? null);
      });
      stageHost.querySelector('.ll-v-next')?.addEventListener('click', () => {
        audioManager.playPowerUp();
        if (isMix) {
          opts.onPlayMixAdventure();
        } else if (stageDef && stageDef.stageId < TOTAL_LOGIC_LAND_STAGES) {
          opts.onPlayStage(stageDef.stageId + 1);
        } else {
          opts.onBackToMap();
        }
      });
      return;
    }

    if (advancing) return;

    // ---- Auto-play sound / melody cues once per new puzzle ----
    if (lastAutoPlayedPuzzleId !== puzzle.id) {
      lastAutoPlayedPuzzleId = puzzle.id;
      if (puzzle.kind === 'choice' && puzzle.layout === 'sound' && puzzle.promptMeta?.audioCue) {
        schedule(() => {
          if (!unmounted) playAudioCue(puzzle.promptMeta!.audioCue!);
        }, 280);
      } else if (puzzle.kind === 'melody') {
        schedule(() => {
          if (!unmounted) playMelodyDemo(puzzle);
        }, 320);
      }
    }

    // ---- Board interaction bindings ----
    if (puzzle.kind === 'choice') {
      stageHost.querySelector('[data-listen]')?.addEventListener('click', (e) => {
        if (puzzle.promptMeta?.audioCue) {
          playAudioCue(puzzle.promptMeta.audioCue);
          const btn = e.currentTarget as HTMLElement;
          btn.classList.remove('is-playing');
          void btn.offsetWidth;
          btn.classList.add('is-playing');
        }
      });

      stageHost.querySelectorAll<HTMLButtonElement>('[data-choice-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const optId = btn.dataset.choiceId!;
          const opt = puzzle.options.find((o) => o.id === optId);
          if (opt?.audioCue) {
            playAudioCue(opt.audioCue);
          }
          handleOutcome(engine.submitChoice(optId), btn);
        });
      });
    } else if (puzzle.kind === 'sort') {
      // Tap-to-select + Drag-and-drop onto Buckets
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sort-item]').forEach((btn) => {
        const itemId = btn.dataset.sortItem!;
        let dragging = false;
        let moved = false;
        let startX = 0;
        let startY = 0;
        let ghost: HTMLElement | null = null;

        btn.addEventListener('pointerdown', (e) => {
          if (btn.disabled) return;
          e.preventDefault();
          dragging = true;
          moved = false;
          startX = e.clientX;
          startY = e.clientY;
          btn.setPointerCapture(e.pointerId);
        });

        btn.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 10) {
            moved = true;
            cursor.sortItemId = itemId;
            ghost = btn.cloneNode(true) as HTMLElement;
            ghost.className = 'll-root ll-tile ll-drag-ghost';
            document.body.appendChild(ghost);
            btn.classList.add('is-dragging-origin');
          }
          if (moved && ghost) {
            ghost.style.left = `${e.clientX}px`;
            ghost.style.top = `${e.clientY}px`;
            const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-bucket-id]');
            stageHost.querySelectorAll('.ll-bin').forEach((b) => b.classList.remove('is-drop-hover'));
            over?.classList.add('is-drop-hover');
          }
        });

        const endDrag = (e: PointerEvent) => {
          if (!dragging) return;
          dragging = false;
          btn.classList.remove('is-dragging-origin');
          if (btn.hasPointerCapture(e.pointerId)) btn.releasePointerCapture(e.pointerId);
          if (ghost) {
            ghost.remove();
            ghost = null;
          }
          stageHost.querySelectorAll('.ll-bin').forEach((b) => b.classList.remove('is-drop-hover'));

          if (moved) {
            const targetBucket = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLElement>('[data-bucket-id]');
            if (targetBucket?.dataset.bucketId) {
              handleOutcome(engine.submitSortDrop(itemId, targetBucket.dataset.bucketId), targetBucket);
            }
          } else {
            audioManager.playTap();
            cursor.sortItemId = itemId;
            render();
          }
        };

        btn.addEventListener('pointerup', endDrag);
        btn.addEventListener('pointercancel', endDrag);
      });

      // Tap bucket drops the currently selected item (toddler-friendly 1-tap fallback!)
      stageHost.querySelectorAll<HTMLButtonElement>('[data-bucket-id]').forEach((bucketBtn) => {
        bucketBtn.addEventListener('click', () => {
          const bucketId = bucketBtn.dataset.bucketId!;
          if (!cursor.sortItemId) return;
          handleOutcome(engine.submitSortDrop(cursor.sortItemId, bucketId), bucketBtn);
        });
      });
    } else if (puzzle.kind === 'order') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-order-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          handleOutcome(engine.submitOrderPick(btn.dataset.orderItem!), btn);
        });
      });
    } else if (puzzle.kind === 'mix') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-mix-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = engine.submitColorMixPick(btn.dataset.mixId!);
          if (res.status === 'progress' || res.status === 'correct') {
            audioManager.playMixSplash();
          }
          handleOutcome(res, btn);
        });
      });
    } else if (puzzle.kind === 'melody') {
      stageHost.querySelector('[data-replay-melody]')?.addEventListener('click', () => {
        playMelodyDemo(puzzle);
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-melody-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (melodyPlayingDemo) return;
          const keyId = btn.dataset.melodyKey!;
          const key = puzzle.keys.find((k) => k.id === keyId);
          if (key) {
            audioManager.playInstrumentNote(key.instrument, key.freq, 0, 0.34);
          }
          handleOutcome(engine.submitMelodyKey(keyId), btn);
        });
      });
    } else if (puzzle.kind === 'symmetry') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sym-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioManager.playTap();
          cursor.paintIdx = Number(btn.dataset.symColor);
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sym-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = Number(btn.dataset.symR);
          const c = Number(btn.dataset.symC);
          const res = engine.submitSymmetryPaint(r, c, cursor.paintIdx);
          if (res.status === 'progress') {
            audioManager.playPaintNote(r * 4 + c);
          }
          handleOutcome(res, btn);
        });
      });
    } else if (puzzle.kind === 'sudoku') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sud-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audioManager.playTap();
          cursor.sudokuCell = [Number(btn.dataset.sudR), Number(btn.dataset.sudC)];
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sud-sym]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!cursor.sudokuCell) return;
          const symIdx = Number(btn.dataset.sudSym);
          handleOutcome(engine.submitSudokuPlace(cursor.sudokuCell[0], cursor.sudokuCell[1], symIdx), btn);
        });
      });
    } else if (puzzle.kind === 'slot-build') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-slot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sid = btn.dataset.slotId!;
          if (engine.getSnapshot().current.filledSlots[sid]) return;
          audioManager.playTap();
          cursor.slotId = sid;
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-tile-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!cursor.slotId) return;
          handleOutcome(engine.submitSlotPlace(cursor.slotId, btn.dataset.tileId!), btn);
        });
      });
    }
  };

  syncContextForCurrentPuzzle(engine.getSnapshot().current.puzzle);
  render();

  return () => {
    unmounted = true;
    releaseDialog?.();
    clearAllTimers();
    root.remove();
  };
}
