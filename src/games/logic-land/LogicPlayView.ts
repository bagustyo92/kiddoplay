import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { LogicLabelLang, ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import { evaluateNewLogicAchievements, getLogicAchievement } from './achievements';
import { renderTokenSvg } from './artwork';
import { getLogicStage, getLogicWorld, TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { LogicSessionEngine, type ActionOutcome } from './engine';
import { generateMixAdventurePuzzles, generateStagePuzzles } from './generators';
import { ALL_WONDER_TOY_IDS, getWonderToy, getWonderToyIdsForWorld } from './island';
import { logicLandMusic } from './music';
import {
  resolveLabel,
  type AudioCueSpec,
  type ChoicePuzzle,
  type ColorMixPuzzle,
  type LogicPuzzle,
  type MelodyPuzzle,
  type OrderPuzzle,
  type SlotBuilderPuzzle,
  type SortPuzzle,
  type SudokuPuzzle,
  type SymmetryPuzzle,
  type VisualToken,
} from './types';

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
  root.className = 'll-screen ll-play-screen';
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
  let activeSortItemId: string | null = null;
  let activePaintIdx = 1;
  let activeSudokuCell: [number, number] | null = null;
  let activeSlotId: string | null = null;
  let buddyMood: 'idle' | 'happy' | 'oops' | 'dance' = 'idle';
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
        toast.className = 'll-ach-toast';
        toast.style.setProperty('--ach-accent', ach.accentColor);
        toast.innerHTML = `
          <span class="ll-ach-toast-icon">${ach.icon}</span>
          <div class="ll-ach-toast-copy">
            <span class="ll-ach-toast-kicker">🏆 ${effectiveLang === 'en' ? 'Achievement Unlocked!' : 'Piala Baru!'}</span>
            <strong>${resolveLabel(ach.title, effectiveLang)}</strong>
          </div>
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

  const renderTokenCardInner = (token: VisualToken, lang: LogicLabelLang): string => {
    const label = resolveLabel(token.label, lang);
    return `
      ${renderTokenSvg(token)}
      ${label ? `<span class="ll-card-label">${label}</span>` : ''}
    `;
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
      activeSortItemId = remaining ? remaining.id : null;
    } else {
      activeSortItemId = null;
    }

    if (puzzle.kind === 'symmetry') {
      activePaintIdx = 1;
    }

    if (puzzle.kind === 'sudoku') {
      const snap = engine.getSnapshot().current;
      activeSudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
    } else {
      activeSudokuCell = null;
    }

    if (puzzle.kind === 'slot-build') {
      const snap = engine.getSnapshot().current;
      const nextSlot = puzzle.slots.find((s) => !snap.filledSlots[s.id]);
      activeSlotId = nextSlot ? nextSlot.id : null;
    } else {
      activeSlotId = null;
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
      if (anchorEl) {
        anchorEl.classList.remove('is-wobble');
        void anchorEl.offsetWidth;
        anchorEl.classList.add('is-wobble');
      }
      render();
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
        activeSortItemId = rem ? rem.id : null;
      } else if (snap.puzzle.kind === 'sudoku') {
        activeSudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
      } else if (snap.puzzle.kind === 'slot-build') {
        const nextSlot = snap.puzzle.slots.find((s) => !snap.filledSlots[s.id]);
        activeSlotId = nextSlot ? nextSlot.id : null;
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
    const buddyEl = stageHost.querySelector('.ll-buddy-float');
    if (buddyEl) {
      buddyEl.className = `ll-buddy-float is-${buddyMood}`;
    }
  };

  // ============================================================
  // BOARD RENDERERS FOR ALL 8 MULTI-TACTILE PUZZLE KINDS
  // ============================================================

  const renderChoiceBoard = (
    p: ChoicePuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current'],
    lang: LogicLabelLang
  ): string => {
    const showHint = snap.hintLevel >= 2;

    let promptHtml = '';
    if (p.layout === 'odd-one-out') {
      promptHtml = `<div class="ll-prompt-pill-only">🔍 ≠</div>`;
    } else if (p.layout === 'pattern') {
      promptHtml = `
        <div class="ll-pattern-strip">
          ${p.promptTokens
            .map((t, i) => `<div class="ll-pattern-cell ${i === p.promptTokens.length - 1 && t.glyph === '?' ? 'is-question' : ''}">${renderTokenSvg(t)}</div>`)
            .join('')}
        </div>
      `;
    } else if (p.layout === 'matrix-2x2') {
      promptHtml = `
        <div class="ll-matrix-2x2">
          ${p.promptTokens
            .map((t) => `<div class="ll-matrix-cell ${t.glyph === '?' ? 'is-question' : ''}">${renderTokenSvg(t)}</div>`)
            .join('')}
        </div>
      `;
    } else if (p.layout === 'pair-arrow') {
      const op = p.promptMeta?.operator ?? '→';
      promptHtml = `
        <div class="ll-pair-stage">
          <div class="ll-hero-card">${renderTokenCardInner(p.promptTokens[0], lang)}</div>
          <span class="ll-pair-op">${op}</span>
          <div class="ll-question-box">?</div>
        </div>
      `;
    } else if (p.layout === 'balance') {
      const tilt = p.promptMeta?.tilt ?? 'level';
      const left = p.promptMeta?.leftTokens ?? [];
      const right = p.promptMeta?.rightTokens ?? [];
      const hintCap = resolveLabel(p.promptMeta?.highlightHintText, lang);
      promptHtml = `
        <div class="ll-balance-stage">
          ${hintCap ? `<div class="ll-sub-caption">${hintCap}</div>` : ''}
          <div class="ll-seesaw is-${tilt}">
            <div class="ll-pan ll-pan-left">
              ${left.map((t) => `<div class="ll-pan-token">${renderTokenCardInner(t, lang)}</div>`).join('')}
            </div>
            <div class="ll-beam"></div>
            <div class="ll-pan ll-pan-right">
              ${right.map((t) => `<div class="ll-pan-token">${renderTokenCardInner(t, lang)}</div>`).join('')}
            </div>
          </div>
          <div class="ll-fulcrum">▲</div>
        </div>
      `;
    } else if (p.layout === 'magic-sum') {
      const vals = p.promptMeta?.gridValues ?? [1, 1, 1, null];
      const rSums = p.promptMeta?.rowSums ?? [2, 2];
      const cSums = p.promptMeta?.colSums ?? [2, 2];
      promptHtml = `
        <div class="ll-magic-sum-grid">
          <div class="ll-ms-cell">${vals[0]}</div>
          <div class="ll-ms-cell">${vals[1]}</div>
          <div class="ll-ms-sum">= ${rSums[0]}</div>
          <div class="ll-ms-cell">${vals[2]}</div>
          <div class="ll-ms-cell is-question">?</div>
          <div class="ll-ms-sum">= ${rSums[1]}</div>
          <div class="ll-ms-sum">=${cSums[0]}</div>
          <div class="ll-ms-sum">=${cSums[1]}</div>
          <div class="ll-ms-corner">✨</div>
        </div>
      `;
    } else if (p.layout === 'sound') {
      const icon = p.promptMeta?.audioCue?.icon ?? '🎵';
      promptHtml = `
        <button type="button" class="ll-sound-hero-btn" aria-label="Play Sound">
          <span class="ll-sound-wave"></span>
          <span class="ll-sound-icon">🔊</span>
          <span class="ll-sound-motif">${icon}</span>
        </button>
      `;
    } else {
      // hero / twin / hidden-shape
      const hintCap = resolveLabel(p.promptMeta?.highlightHintText, lang);
      promptHtml = `
        <div class="ll-hero-wrap">
          ${hintCap ? `<div class="ll-sub-caption">${hintCap}</div>` : ''}
          <div class="ll-hero-card is-large">${renderTokenCardInner(p.promptTokens[0], lang)}</div>
        </div>
      `;
    }

    const colClass = p.options.length === 2 ? 'cols-2' : p.options.length === 3 ? 'cols-3' : 'cols-4';
    return `
      <div class="ll-board ll-board-choice">
        <div class="ll-prompt-zone">${promptHtml}</div>
        <div class="ll-choices-grid ${colClass}">
          ${p.options
            .map((opt) => {
              const dimmed = snap.dimmedOptionIds.includes(opt.id);
              const isHintTarget = showHint && opt.id === p.correctOptionId;
              const isSolvedTarget = snap.solved && opt.id === p.correctOptionId;
              return `
                <button
                  type="button"
                  class="ll-choice-card ${dimmed ? 'is-dimmed' : ''} ${isHintTarget ? 'is-hint-glow' : ''} ${isSolvedTarget ? 'is-correct-pop' : ''}"
                  data-choice-id="${opt.id}"
                  ${dimmed || snap.solved ? 'disabled' : ''}
                >
                  ${renderTokenCardInner(opt.token, lang)}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  const renderSortBoard = (
    p: SortPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current'],
    lang: LogicLabelLang
  ): string => {
    const remaining = p.items.filter((it) => !snap.sortedItemIds.includes(it.id));
    if (!activeSortItemId && remaining.length > 0) {
      activeSortItemId = remaining[0].id;
    }
    const activeItem = remaining.find((it) => it.id === activeSortItemId) ?? remaining[0] ?? null;
    const showHint = snap.hintLevel >= 2;

    return `
      <div class="ll-board ll-board-sort">
        <div class="ll-buckets-row buckets-${p.buckets.length}">
          ${p.buckets
            .map((b) => {
              const countInBucket = p.items.filter(
                (it) => it.bucketId === b.id && snap.sortedItemIds.includes(it.id)
              ).length;
              const isHintBucket = showHint && activeItem && activeItem.bucketId === b.id;
              return `
                <button
                  type="button"
                  class="ll-bucket-zone ${isHintBucket ? 'is-hint-glow' : ''}"
                  data-bucket-id="${b.id}"
                  style="--bucket-color: ${b.color}"
                >
                  <div class="ll-bucket-badge">${renderTokenCardInner(b.token, lang)}</div>
                  <div class="ll-bucket-count">${'★'.repeat(countInBucket)}</div>
                </button>
              `;
            })
            .join('')}
        </div>

        <div class="ll-sort-tray">
          ${p.items
            .map((it) => {
              const done = snap.sortedItemIds.includes(it.id);
              const isSelected = !done && activeItem?.id === it.id;
              return `
                <button
                  type="button"
                  class="ll-sort-item ${done ? 'is-sorted-gone' : ''} ${isSelected ? 'is-selected' : ''}"
                  data-sort-item="${it.id}"
                  ${done ? 'disabled' : ''}
                >
                  ${renderTokenCardInner(it.token, lang)}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  const renderOrderBoard = (
    p: OrderPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current'],
    lang: LogicLabelLang
  ): string => {
    const showHint = snap.hintLevel >= 2;
    const nextExpectedId = p.correctOrderIds[snap.orderedIds.length];

    return `
      <div class="ll-board ll-board-order">
        <div class="ll-order-slots">
          ${p.correctOrderIds
            .map((_, idx) => {
              const placedId = snap.orderedIds[idx];
              const placedToken = placedId ? p.items.find((it) => it.id === placedId) : null;
              const isNext = idx === snap.orderedIds.length;
              return `
                <div class="ll-order-slot ${placedToken ? 'is-filled' : ''} ${isNext ? 'is-active-slot' : ''}">
                  <span class="ll-slot-index">${idx + 1}</span>
                  ${placedToken ? renderTokenCardInner(placedToken, lang) : `<span class="ll-slot-q">?</span>`}
                </div>
                ${idx < p.correctOrderIds.length - 1 ? `<span class="ll-order-arrow">${p.directionIcon}</span>` : ''}
              `;
            })
            .join('')}
        </div>

        <div class="ll-order-tray">
          ${p.items
            .map((it) => {
              const used = snap.orderedIds.includes(it.id);
              const isHint = showHint && !used && it.id === nextExpectedId;
              return `
                <button
                  type="button"
                  class="ll-order-item ${used ? 'is-used' : ''} ${isHint ? 'is-hint-glow' : ''}"
                  data-order-item="${it.id}"
                  ${used || snap.solved ? 'disabled' : ''}
                >
                  ${renderTokenCardInner(it, lang)}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  const renderMixBoard = (
    p: ColorMixPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current'],
    lang: LogicLabelLang
  ): string => {
    const showHint = snap.hintLevel >= 2;
    const validSources = [p.sourceColors[0].id, p.sourceColors[1].id];

    const cauldronColor =
      snap.solved
        ? p.targetColor.color
        : p.mode === 'reverse' && snap.selectedMixIds.length === 1
          ? p.palette.find((c) => c.id === snap.selectedMixIds[0])?.color ?? '#E2E8F0'
          : '#E2E8F0';

    const equationHtml =
      p.mode === 'forward'
        ? `
          <div class="ll-mix-eq">
            <div class="ll-paint-drop" style="background: ${p.sourceColors[0].color}"></div>
            <span class="ll-mix-op">+</span>
            <div class="ll-paint-drop" style="background: ${p.sourceColors[1].color}"></div>
            <span class="ll-mix-op">=</span>
            <div class="ll-cauldron ${snap.solved ? 'is-mixed' : ''}" style="--cauldron-color: ${cauldronColor}">
              <span>${snap.solved ? '✨' : '?'}</span>
            </div>
          </div>
        `
        : `
          <div class="ll-mix-eq">
            <div class="ll-paint-slot ${snap.selectedMixIds[0] ? 'is-filled' : ''}" style="background: ${
              snap.selectedMixIds[0]
                ? p.palette.find((c) => c.id === snap.selectedMixIds[0])?.color ?? '#F1F5F9'
                : '#F1F5F9'
            }">${snap.selectedMixIds[0] ? '' : '?'}</div>
            <span class="ll-mix-op">+</span>
            <div class="ll-paint-slot ${snap.selectedMixIds[1] ? 'is-filled' : ''}" style="background: ${
              snap.selectedMixIds[1]
                ? p.palette.find((c) => c.id === snap.selectedMixIds[1])?.color ?? '#F1F5F9'
                : '#F1F5F9'
            }">${snap.selectedMixIds[1] ? '' : '?'}</div>
            <span class="ll-mix-op">=</span>
            <div class="ll-cauldron is-target" style="--cauldron-color: ${p.targetColor.color}">
              <span>🎨</span>
            </div>
          </div>
        `;

    return `
      <div class="ll-board ll-board-mix">
        ${equationHtml}
        <div class="ll-mix-palette">
          ${p.palette
            .map((opt) => {
              const dimmed = snap.dimmedOptionIds.includes(opt.id);
              const picked = snap.selectedMixIds.includes(opt.id);
              const isHint =
                showHint &&
                ((p.mode === 'forward' && opt.id === p.targetColor.id) ||
                  (p.mode === 'reverse' && validSources.includes(opt.id) && !picked));
              const caption = resolveLabel(opt.label, lang);
              return `
                <button
                  type="button"
                  class="ll-paint-bucket-btn ${dimmed ? 'is-dimmed' : ''} ${picked ? 'is-picked' : ''} ${isHint ? 'is-hint-glow' : ''}"
                  data-mix-id="${opt.id}"
                  ${dimmed || picked || snap.solved ? 'disabled' : ''}
                >
                  <span class="ll-swatch-circle" style="background: ${opt.color}"></span>
                  ${caption ? `<span class="ll-card-label">${caption}</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  const renderMelodyBoard = (
    p: MelodyPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current']
  ): string => {
    const showHint = snap.hintLevel >= 2;
    const nextExpectedKey = p.sequence[snap.melodyInputIds.length];

    return `
      <div class="ll-board ll-board-melody">
        <div class="ll-melody-top">
          <button type="button" class="ll-replay-melody-btn" aria-label="Play Melody Again">
            <span>🔊</span>
            <span>🎵</span>
          </button>
          <div class="ll-melody-dots">
            ${p.sequence
              .map((_, i) => {
                const done = i < snap.melodyInputIds.length;
                const active = i === snap.melodyInputIds.length;
                return `<span class="ll-melody-dot ${done ? 'is-done' : ''} ${active ? 'is-active' : ''}"></span>`;
              })
              .join('')}
          </div>
        </div>

        <div class="ll-keys-stage is-${p.instrumentMode}">
          ${p.keys
            .map((k, idx) => {
              const isHint = showHint && k.id === nextExpectedKey;
              const heightPct = p.instrumentMode === 'xylophone' ? 100 - idx * 8 : 100;
              return `
                <button
                  type="button"
                  class="ll-music-key ${isHint ? 'is-hint-glow' : ''}"
                  data-melody-key="${k.id}"
                  style="--key-color: ${k.color}; --key-h: ${heightPct}%;"
                  ${snap.solved ? 'disabled' : ''}
                >
                  <span class="ll-key-dot"></span>
                  <span class="ll-key-label">${k.noteLabel}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  const renderSymmetryBoard = (
    p: SymmetryPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current']
  ): string => {
    const showHint = snap.hintLevel >= 2;
    // Find one unpainted target cell for hint shimmer
    let hintCell: [number, number] | null = null;
    if (showHint) {
      outer: for (let r = 0; r < p.rows; r++) {
        for (let c = 0; c < p.cols; c++) {
          if (p.mode === 'mirror' && c < p.cols / 2) continue;
          if (p.targetGrid[r][c] > 0 && snap.symmetryGrid[r][c] !== p.targetGrid[r][c]) {
            hintCell = [r, c];
            break outer;
          }
        }
      }
    }

    const paletteBar =
      p.palette.length > 1
        ? `
          <div class="ll-sym-palette">
            ${p.palette
              .map(
                (hex, i) => `
                  <button
                    type="button"
                    class="ll-sym-swatch ${activePaintIdx === i + 1 ? 'is-active' : ''}"
                    data-sym-color="${i + 1}"
                    style="background: ${hex}"
                    aria-label="Color ${i + 1}"
                  ></button>
                `
              )
              .join('')}
          </div>
        `
        : '';

    if (p.mode === 'mirror') {
      return `
        <div class="ll-board ll-board-symmetry">
          <div class="ll-mirror-wrap" style="--grid-cols: ${p.cols}">
            <div class="ll-mirror-axis" aria-hidden="true"></div>
            <div class="ll-sym-grid" style="grid-template-columns: repeat(${p.cols}, 1fr)">
              ${snap.symmetryGrid
                .map((row, r) =>
                  row
                    .map((val, c) => {
                      const locked = c < p.cols / 2;
                      const hex = val > 0 ? p.palette[val - 1] : '';
                      const isHint = hintCell && hintCell[0] === r && hintCell[1] === c;
                      const hintHex = isHint ? p.palette[p.targetGrid[r][c] - 1] : '';
                      return `
                        <button
                          type="button"
                          class="ll-sym-cell ${locked ? 'is-locked' : 'is-editable'} ${isHint ? 'is-hint-glow' : ''}"
                          data-sym-r="${r}"
                          data-sym-c="${c}"
                          style="${hex ? `background: ${hex};` : ''}"
                          ${locked || snap.solved ? 'disabled' : ''}
                        >
                          ${isHint ? `<span class="ll-sym-hint-dot" style="background: ${hintHex}"></span>` : ''}
                        </button>
                      `;
                    })
                    .join('')
                )
                .join('')}
            </div>
          </div>
          ${paletteBar}
        </div>
      `;
    }

    // Mosaic Copy mode: reference on left, canvas on right
    return `
      <div class="ll-board ll-board-symmetry is-mosaic">
        <div class="ll-mosaic-pair">
          <div class="ll-mosaic-box is-ref">
            <div class="ll-sym-grid" style="grid-template-columns: repeat(${p.cols}, 1fr)">
              ${p.referenceGrid
                .map((row) =>
                  row
                    .map((val) => {
                      const hex = val > 0 ? p.palette[val - 1] : '';
                      return `<div class="ll-sym-cell is-locked" style="${hex ? `background: ${hex};` : ''}"></div>`;
                    })
                    .join('')
                )
                .join('')}
            </div>
          </div>
          <span class="ll-mosaic-arrow">→</span>
          <div class="ll-mosaic-box is-canvas">
            <div class="ll-sym-grid" style="grid-template-columns: repeat(${p.cols}, 1fr)">
              ${snap.symmetryGrid
                .map((row, r) =>
                  row
                    .map((val, c) => {
                      const hex = val > 0 ? p.palette[val - 1] : '';
                      const isHint = hintCell && hintCell[0] === r && hintCell[1] === c;
                      const hintHex = isHint ? p.palette[p.targetGrid[r][c] - 1] : '';
                      return `
                        <button
                          type="button"
                          class="ll-sym-cell is-editable ${isHint ? 'is-hint-glow' : ''}"
                          data-sym-r="${r}"
                          data-sym-c="${c}"
                          style="${hex ? `background: ${hex};` : ''}"
                          ${snap.solved ? 'disabled' : ''}
                        >
                          ${isHint ? `<span class="ll-sym-hint-dot" style="background: ${hintHex}"></span>` : ''}
                        </button>
                      `;
                    })
                    .join('')
                )
                .join('')}
            </div>
          </div>
        </div>
        ${paletteBar}
      </div>
    `;
  };

  const renderSudokuBoard = (
    p: SudokuPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current']
  ): string => {
    if (!activeSudokuCell) {
      activeSudokuCell = findFirstEmptySudokuCell(snap.sudokuGrid);
    }
    const showHint = snap.hintLevel >= 2;
    const hintSymIdx =
      showHint && activeSudokuCell ? p.solutionGrid[activeSudokuCell[0]][activeSudokuCell[1]] : -1;

    return `
      <div class="ll-board ll-board-sudoku">
        <div class="ll-sudoku-grid size-${p.size}" style="grid-template-columns: repeat(${p.size}, 1fr)">
          ${snap.sudokuGrid
            .map((row, r) =>
              row
                .map((symIdx, c) => {
                  const locked = p.initialGrid[r][c] !== -1;
                  const isActive =
                    activeSudokuCell !== null && activeSudokuCell[0] === r && activeSudokuCell[1] === c;
                  const filled = symIdx !== -1;
                  return `
                    <button
                      type="button"
                      class="ll-sudoku-cell ${locked ? 'is-locked' : 'is-editable'} ${isActive ? 'is-selected' : ''} ${filled && !locked ? 'is-placed' : ''}"
                      data-sud-r="${r}"
                      data-sud-c="${c}"
                      ${locked || snap.solved ? 'disabled' : ''}
                    >
                      ${filled ? renderTokenSvg(p.symbols[symIdx]) : `<span class="ll-slot-q">?</span>`}
                    </button>
                  `;
                })
                .join('')
            )
            .join('')}
        </div>

        <div class="ll-sudoku-tray">
          ${p.symbols
            .map(
              (sym, idx) => `
                <button
                  type="button"
                  class="ll-sudoku-tile ${hintSymIdx === idx ? 'is-hint-glow' : ''}"
                  data-sud-sym="${idx}"
                  ${snap.solved ? 'disabled' : ''}
                >
                  ${renderTokenSvg(sym)}
                </button>
              `
            )
            .join('')}
        </div>
      </div>
    `;
  };

  const renderSlotBuilderBoard = (
    p: SlotBuilderPuzzle,
    snap: ReturnType<LogicSessionEngine['getSnapshot']>['current'],
    lang: LogicLabelLang
  ): string => {
    if (!activeSlotId || snap.filledSlots[activeSlotId]) {
      const next = p.slots.find((s) => !snap.filledSlots[s.id]);
      activeSlotId = next ? next.id : null;
    }
    const activeSlot = p.slots.find((s) => s.id === activeSlotId) ?? null;
    const usedTileIds = new Set(Object.values(snap.filledSlots));
    const showHint = snap.hintLevel >= 2;

    let stageBody = '';
    if (p.variant === 'word') {
      stageBody = `
        <div class="ll-word-stage">
          <div class="ll-hero-card">${renderTokenCardInner(p.heroToken, lang)}</div>
          <div class="ll-word-slots">
            ${p.slots
              .map((slot) => {
                const placedTileId = snap.filledSlots[slot.id];
                const placedTile = placedTileId ? p.tiles.find((t) => t.id === placedTileId) : null;
                const isActive = activeSlot?.id === slot.id;
                return `
                  <button
                    type="button"
                    class="ll-word-slot ${placedTile ? 'is-filled' : ''} ${isActive ? 'is-active-slot' : ''}"
                    data-slot-id="${slot.id}"
                  >
                    ${placedTile ? renderTokenSvg(placedTile.token) : `<span class="ll-slot-q">?</span>`}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    } else if (p.variant === 'tangram') {
      stageBody = `
        <div class="ll-tangram-stage">
          <div class="ll-tangram-ref">${renderTokenCardInner(p.heroToken, lang)}</div>
          <div class="ll-tangram-canvas">
            ${p.slots
              .map((slot) => {
                const placedTileId = snap.filledSlots[slot.id];
                const placedTile = placedTileId ? p.tiles.find((t) => t.id === placedTileId) : null;
                const isActive = activeSlot?.id === slot.id;
                return `
                  <button
                    type="button"
                    class="ll-tangram-slot ${placedTile ? 'is-filled' : ''} ${isActive ? 'is-active-slot' : ''}"
                    data-slot-id="${slot.id}"
                    style="left: ${slot.xPct ?? 50}%; top: ${slot.yPct ?? 50}%; width: ${slot.sizePct ?? 36}%; height: ${slot.sizePct ?? 36}%;"
                  >
                    ${placedTile ? renderTokenSvg(placedTile.token) : slot.hintToken ? renderTokenSvg(slot.hintToken) : '?'}
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    } else {
      // Flag painter!
      const orient = p.flagOrientation ?? 'horizontal';
      const flagName = resolveLabel(p.heroToken.label, lang === 'off' ? 'id' : lang);
      if (orient === 'japan-circle') {
        const bgSlot = p.slots[0];
        const circleSlot = p.slots[1];
        const bgTile = snap.filledSlots[bgSlot.id]
          ? p.tiles.find((t) => t.id === snap.filledSlots[bgSlot.id])
          : null;
        const cTile = snap.filledSlots[circleSlot.id]
          ? p.tiles.find((t) => t.id === snap.filledSlots[circleSlot.id])
          : null;
        stageBody = `
          <div class="ll-flag-build-stage">
            <div class="ll-flag-ref-mini">
              ${renderTokenSvg(p.heroToken)}
              ${flagName ? `<span>${flagName}</span>` : ''}
            </div>
            <div class="ll-flag-canvas is-japan">
              <button
                type="button"
                class="ll-flag-bg-slot ${activeSlot?.id === bgSlot.id ? 'is-active-slot' : ''}"
                data-slot-id="${bgSlot.id}"
                style="background: ${bgTile?.token.color ?? '#E2E8F0'}"
              >${bgTile ? '' : '1'}</button>
              <button
                type="button"
                class="ll-flag-circle-slot ${activeSlot?.id === circleSlot.id ? 'is-active-slot' : ''}"
                data-slot-id="${circleSlot.id}"
                style="background: ${cTile?.token.color ?? '#CBD5E1'}"
              >${cTile ? '' : '2'}</button>
            </div>
          </div>
        `;
      } else {
        stageBody = `
          <div class="ll-flag-build-stage">
            <div class="ll-flag-ref-mini">
              ${renderTokenSvg(p.heroToken)}
              ${flagName ? `<span>${flagName}</span>` : ''}
            </div>
            <div class="ll-flag-canvas is-${orient}">
              ${p.slots
                .map((slot, idx) => {
                  const placedTileId = snap.filledSlots[slot.id];
                  const placedTile = placedTileId ? p.tiles.find((t) => t.id === placedTileId) : null;
                  const isActive = activeSlot?.id === slot.id;
                  return `
                    <button
                      type="button"
                      class="ll-flag-stripe-slot ${placedTile ? 'is-filled' : ''} ${isActive ? 'is-active-slot' : ''}"
                      data-slot-id="${slot.id}"
                      style="background: ${placedTile?.token.color ?? '#E2E8F0'}"
                    >
                      ${placedTile ? '' : `<span>${idx + 1}</span>`}
                    </button>
                  `;
                })
                .join('')}
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="ll-board ll-board-slot-build">
        ${stageBody}
        <div class="ll-slot-tiles">
          ${p.tiles
            .map((tile) => {
              const used = usedTileIds.has(tile.id);
              const isHint = showHint && !used && activeSlot && tile.matchKey === activeSlot.expectedTileId;
              return `
                <button
                  type="button"
                  class="ll-slot-tile ${used ? 'is-used' : ''} ${isHint ? 'is-hint-glow' : ''}"
                  data-tile-id="${tile.id}"
                  ${used || snap.solved ? 'disabled' : ''}
                >
                  ${renderTokenSvg(tile.token)}
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  };

  // ============================================================
  // VICTORY & 3-TAP SURPRISE CHEST OVERLAY
  // ============================================================
  const renderVictoryOverlay = (lang: LogicLabelLang): string => {
    if (!victoryState) return '';
    const effLang = lang === 'off' ? 'id' : lang;
    const balloons = ['🎈', '⭐', '🎈', '🌟', '🎈'];

    // If Surprise Chest is active and not yet opened (< 3 taps), show the 3-Tap Chest first!
    if (victoryState.chestTriggered && victoryState.chestTaps < 3 && victoryState.unlockedToyId) {
      const taps = victoryState.chestTaps;
      return `
        <div class="ll-victory-overlay">
          <div class="ll-chest-card">
            <div class="ll-chest-kicker">🎁 ${effLang === 'en' ? 'Surprise Chest!' : 'Peti Kejutan!'}</div>
            <button type="button" class="ll-chest-btn tap-${taps}" aria-label="Tap chest to open">
              <span class="ll-chest-emoji">${taps === 0 ? '🎁' : taps === 1 ? '📦' : '✨🎁✨'}</span>
            </button>
            <div class="ll-chest-dots">
              ${[0, 1, 2].map((i) => `<span class="ll-chest-dot ${taps > i ? 'is-lit' : ''}"></span>`).join('')}
            </div>
            <div class="ll-chest-tap-hint">👆 ${3 - taps}×</div>
          </div>
        </div>
      `;
    }

    const revealedToy =
      victoryState.chestTriggered && victoryState.unlockedToyId
        ? getWonderToy(victoryState.unlockedToyId)
        : null;

    const hasNextStage = !isMix && stageDef !== null && stageDef.stageId < TOTAL_LOGIC_LAND_STAGES;

    return `
      <div class="ll-victory-overlay">
        <div class="ll-balloon-bar">
          ${balloons
            .map((b, i) => {
              const popped = victoryState!.poppedBalloons.has(i);
              return `
                <button
                  type="button"
                  class="ll-pop-balloon ${popped ? 'is-popped' : ''}"
                  data-balloon-idx="${i}"
                  style="--b-idx: ${i}"
                  ${popped ? 'disabled' : ''}
                  aria-label="Pop balloon"
                >${popped ? '✨' : b}</button>
              `;
            })
            .join('')}
        </div>

        <div class="ll-victory-card">
          <div class="ll-victory-buddy">${renderAvatarSvg(opts.profileId)}</div>
          <div class="ll-victory-stars">
            ${[1, 2, 3]
              .map(
                (i) =>
                  `<span class="ll-big-star ${victoryState!.stars >= i ? 'is-lit' : ''}" style="--s-delay: ${
                    i * 0.16
                  }s">★</span>`
              )
              .join('')}
          </div>

          ${
            revealedToy
              ? `
                <div class="ll-toy-unlock-banner">
                  <div class="ll-toy-unlock-art">${revealedToy.renderSvg()}</div>
                  <div class="ll-toy-unlock-copy">
                    <span class="ll-toy-kicker">🏝️ ${effLang === 'en' ? 'New Island Toy!' : 'Mainan Pulau Baru!'}</span>
                    <strong>${resolveLabel(revealedToy.title, effLang)}</strong>
                  </div>
                </div>
              `
              : ''
          }

          ${
            victoryState.earnedAchievementIds.length > 0
              ? `
                <div class="ll-victory-achs">
                  ${victoryState.earnedAchievementIds
                    .map((id) => {
                      const a = getLogicAchievement(id);
                      if (!a) return '';
                      return `<span class="ll-victory-ach-chip" style="--ach-accent: ${a.accentColor}">${a.icon} ${resolveLabel(a.title, effLang)}</span>`;
                    })
                    .join('')}
                </div>
              `
              : ''
          }

          <div class="ll-victory-actions">
            <button type="button" class="ll-v-btn ll-v-replay" aria-label="Replay">${ICONS.replay}</button>
            ${
              revealedToy
                ? `<button type="button" class="ll-v-btn ll-v-island">🏝️ ${effLang === 'en' ? 'Island' : 'Pulau'}</button>`
                : ''
            }
            ${
              isMix
                ? `<button type="button" class="ll-v-btn ll-v-next">🎲 ${effLang === 'en' ? 'Play Mix' : 'Mix Lagi'} ▶</button>`
                : hasNextStage
                  ? `<button type="button" class="ll-v-btn ll-v-next">${ICONS.next}</button>`
                  : `<button type="button" class="ll-v-btn ll-v-next">🗺️</button>`
            }
          </div>
        </div>
      </div>
    `;
  };

  // ============================================================
  // MASTER RENDER & EVENT BINDING
  // ============================================================
  const render = () => {
    if (unmounted) return;
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const snap = engine.getSnapshot();
    const puzzle = snap.current.puzzle;
    const activeWorld = getLogicWorld(puzzle.worldId);
    const isMuted = state.audio.muted;

    const stageLabel = isMix
      ? `🎲 ${lang === 'en' ? 'Mix Adventure' : 'Mix'}`
      : `${activeWorld.icon} ${stageDef?.stageNumber ?? 1}`;

    let boardHtml = '';
    if (puzzle.kind === 'choice') boardHtml = renderChoiceBoard(puzzle, snap.current, lang);
    else if (puzzle.kind === 'sort') boardHtml = renderSortBoard(puzzle, snap.current, lang);
    else if (puzzle.kind === 'order') boardHtml = renderOrderBoard(puzzle, snap.current, lang);
    else if (puzzle.kind === 'mix') boardHtml = renderMixBoard(puzzle, snap.current, lang);
    else if (puzzle.kind === 'melody') boardHtml = renderMelodyBoard(puzzle, snap.current);
    else if (puzzle.kind === 'symmetry') boardHtml = renderSymmetryBoard(puzzle, snap.current);
    else if (puzzle.kind === 'sudoku') boardHtml = renderSudokuBoard(puzzle, snap.current);
    else if (puzzle.kind === 'slot-build') boardHtml = renderSlotBuilderBoard(puzzle, snap.current, lang);

    stageHost.innerHTML = `
      <div class="ll-play-shell" style="--world-accent: ${activeWorld.accentColor}; --world-soft: ${activeWorld.softBg};">
        <header class="ll-play-hud">
          <button type="button" class="icon-btn ll-back-map-btn" aria-label="Back">${ICONS.back}</button>
          <div class="ll-stage-pill">${stageLabel}</div>
          <div class="ll-progress-stars" aria-label="Progress">
            ${snap.puzzles
              .map((_, i) => {
                const done = i < snap.currentIndex || (i === snap.currentIndex && snap.current.solved);
                const current = i === snap.currentIndex && !snap.current.solved;
                return `<span class="ll-prog-star ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}">★</span>`;
              })
              .join('')}
          </div>
          <div class="ll-hud-right">
            <button type="button" class="icon-btn ll-hint-btn" aria-label="Hint">💡</button>
            <button type="button" class="icon-btn ll-mute-btn" aria-label="Sound">
              ${isMuted ? ICONS.soundOff : ICONS.soundOn}
            </button>
          </div>
        </header>

        <main class="ll-play-main">
          <div class="ll-buddy-float is-${buddyMood}">
            ${renderAvatarSvg(opts.profileId)}
            <span class="ll-prompt-badge-bubble">${puzzle.promptBadge}</span>
          </div>
          ${boardHtml}
        </main>

        ${renderVictoryOverlay(lang)}
      </div>
    `;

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
      stageHost.querySelector('.ll-chest-btn')?.addEventListener('click', (e) => {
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
      stageHost.querySelector('.ll-sound-hero-btn')?.addEventListener('click', (e) => {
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
            activeSortItemId = itemId;
            ghost = btn.cloneNode(true) as HTMLElement;
            ghost.className = 'll-drag-ghost';
            document.body.appendChild(ghost);
            btn.classList.add('is-dragging-origin');
          }
          if (moved && ghost) {
            ghost.style.left = `${e.clientX}px`;
            ghost.style.top = `${e.clientY}px`;
            const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-bucket-id]');
            stageHost.querySelectorAll('.ll-bucket-zone').forEach((b) => b.classList.remove('is-drop-hover'));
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
          stageHost.querySelectorAll('.ll-bucket-zone').forEach((b) => b.classList.remove('is-drop-hover'));

          if (moved) {
            const targetBucket = document
              .elementFromPoint(e.clientX, e.clientY)
              ?.closest<HTMLElement>('[data-bucket-id]');
            if (targetBucket?.dataset.bucketId) {
              handleOutcome(engine.submitSortDrop(itemId, targetBucket.dataset.bucketId), targetBucket);
            }
          } else {
            audioManager.playTap();
            activeSortItemId = itemId;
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
          if (!activeSortItemId) return;
          handleOutcome(engine.submitSortDrop(activeSortItemId, bucketId), bucketBtn);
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
      stageHost.querySelector('.ll-replay-melody-btn')?.addEventListener('click', () => {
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
          activePaintIdx = Number(btn.dataset.symColor);
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sym-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = Number(btn.dataset.symR);
          const c = Number(btn.dataset.symC);
          const res = engine.submitSymmetryPaint(r, c, activePaintIdx);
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
          activeSudokuCell = [Number(btn.dataset.sudR), Number(btn.dataset.sudC)];
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-sud-sym]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!activeSudokuCell) return;
          const symIdx = Number(btn.dataset.sudSym);
          handleOutcome(engine.submitSudokuPlace(activeSudokuCell[0], activeSudokuCell[1], symIdx), btn);
        });
      });
    } else if (puzzle.kind === 'slot-build') {
      stageHost.querySelectorAll<HTMLButtonElement>('[data-slot-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sid = btn.dataset.slotId!;
          if (engine.getSnapshot().current.filledSlots[sid]) return;
          audioManager.playTap();
          activeSlotId = sid;
          render();
        });
      });
      stageHost.querySelectorAll<HTMLButtonElement>('[data-tile-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!activeSlotId) return;
          handleOutcome(engine.submitSlotPlace(activeSlotId, btn.dataset.tileId!), btn);
        });
      });
    }
  };

  syncContextForCurrentPuzzle(engine.getSnapshot().current.puzzle);
  render();

  return () => {
    unmounted = true;
    clearAllTimers();
    root.remove();
  };
}
