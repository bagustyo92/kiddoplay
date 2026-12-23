import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { MathPlaySkillId, ProfileId } from '../../core/types';
import { tableProps } from './corners';
import { MathPlaySession } from './engine';
import { BEAD, CONTROL_ICONS, dieSvg, HAND, OBJECT_ICONS, RAYS, surpriseEgg } from './icons';
import { getNextStageInWorld } from './levels';
import { renderBuddy, renderDeck, renderQuestionScene } from './scenes';
import { ALL_MATH_STICKER_IDS, getMathSticker } from './stickers';
import { toySheet } from './toys';
import { mountTracingBoard } from './TracingBoard';
import type { MascotMood, MathWorldId } from './types';

export interface MathPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  stageId: number | null; // null = Surprise Mix
  onBackToMap: () => void;
  onPlayStage: (stageId: number | null) => void;
  onOpenStickerWorld: (highlightStickerId?: string | null) => void;
}

/** A surprise mix changes corner with every question. */
const CORNER_OF_SKILL: Record<MathPlaySkillId, MathWorldId> = {
  counting: 1,
  compare: 2,
  addition: 3,
  subtraction: 4,
  sequence: 5,
  tracing: 6,
};

const CONFETTI_COLORS = ['#E8463C', '#FFC83D', '#5AAE61', '#4FB0E0', '#8E7BE0', '#EE7FB0'];

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mountMathPlayView({
  container,
  profileId,
  stageId,
  onBackToMap,
  onPlayStage,
  onOpenStickerWorld,
}: MathPlayViewOptions): () => void {
  const initialState = appStore.getState();
  const initialMp = initialState.profiles[profileId].mathPlay;
  const settings = initialState.mathPlaySettings;

  const session = new MathPlaySession({
    stageId,
    maxNumber: settings.maxNumber,
    unlockedStageByWorld: initialMp.unlockedStageByWorld,
    pickAndTraceEnabled: initialMp.pickAndTraceEnabled,
    allowWritingToggle: settings.allowWritingToggle,
  });

  let hatchedStickerId: string | null = null;
  let heartJustLost = false;
  let cleanupTracing: (() => void) | null = null;
  let unmounted = false;
  const timers: number[] = [];

  const clearTimers = () => {
    while (timers.length > 0) {
      const t = timers.pop();
      if (t !== undefined) window.clearTimeout(t);
    }
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (!unmounted) fn();
    }, ms);
    timers.push(id);
  };

  container.innerHTML = `
    <div class="mp-root mp-play">
      ${toySheet()}
      <header class="mp-hud">
        <button class="mp-btn" type="button" data-act="map" aria-label="Back to the classroom">${CONTROL_ICONS.back}</button>
        <div class="mp-rail">
          <span class="mp-hearts" role="img"></span>
          <span class="mp-beads" role="img"></span>
        </div>
        <button class="mp-btn mp-pencil" type="button" data-act="pencil" aria-label="Write the answer too">${CONTROL_ICONS.pencil}</button>
        <button class="mp-btn" type="button" data-act="sound" aria-label="Sound"></button>
      </header>
      <main class="mp-stage"></main>
    </div>
  `;
  const rootEl = container.querySelector<HTMLElement>('.mp-play')!;
  const railEl = container.querySelector<HTMLElement>('.mp-rail')!;
  const heartsEl = container.querySelector<HTMLElement>('.mp-hearts')!;
  const beadsEl = container.querySelector<HTMLElement>('.mp-beads')!;
  const pencilBtn = container.querySelector<HTMLButtonElement>('[data-act="pencil"]')!;
  const soundBtn = container.querySelector<HTMLButtonElement>('[data-act="sound"]')!;
  const stageEl = container.querySelector<HTMLElement>('.mp-stage')!;

  const replayClass = (el: HTMLElement, className: string) => {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  };

  const spawnConfettiBurst = () => {
    if (calmMotion()) return;
    const burst = document.createElement('div');
    burst.className = 'mp-confetti';
    burst.innerHTML = Array.from({ length: 24 }, (_, i) => {
      const left = 10 + Math.random() * 80;
      const drift = (Math.random() - 0.5) * 160;
      const turn = Math.floor(Math.random() * 540 - 270);
      const delay = Math.random() * 0.16;
      return `<i style="left:${left}%;--dx:${drift}px;--rot:${turn}deg;animation-delay:${delay}s;background:${CONFETTI_COLORS[i % CONFETTI_COLORS.length]}"></i>`;
    }).join('');
    rootEl.appendChild(burst);
    schedule(() => burst.remove(), 1200);
  };

  const playQuestionWinSfx = () => {
    const q = session.currentQuestion;
    if (q.skill === 'subtraction' && q.scene === 'fishing') {
      audioManager.playFishSplash();
      schedule(() => audioManager.playCheerFanfare(), 140);
    } else if (q.skill === 'sequence' || (q.skill === 'addition' && q.scene === 'train')) {
      audioManager.playTrainToot();
      schedule(() => audioManager.playCheerFanfare(), 160);
    } else {
      audioManager.playCheerFanfare();
    }
  };

  const showCount = (toy: HTMLElement, n: number) => {
    toy.classList.add('is-counted');
    const badge = toy.querySelector<HTMLElement>('.mp-toy-badge');
    if (badge) badge.textContent = String(n);
    audioManager.playCountNote(n);
  };

  const runAutoCountAlong = () => {
    const q = session.currentQuestion;
    const items = Array.from(stageEl.querySelectorAll<HTMLElement>('[data-countable-idx]'));
    if (items.length > 0) {
      items.forEach((el, idx) => schedule(() => showCount(el, idx + 1), idx * 300));
      return;
    }

    // Compare has nothing to tap, so the toys on the right pan hop one by one instead.
    if (q.skill === 'compare' && q.mode !== 'make-equal') {
      const toys = stageEl.querySelectorAll<HTMLElement>(`[data-compare-side="${q.correctSide}"] .mp-tray-toy`);
      toys.forEach((el, idx) => {
        schedule(() => {
          el.classList.add('is-hopping');
          audioManager.playCountNote(idx + 1);
        }, idx * 280);
      });
    }
  };

  const triggerQuestionCelebration = () => {
    playQuestionWinSfx();
    render();
    spawnConfettiBurst();
    schedule(() => {
      const next = session.advanceAfterCelebration();
      if (next === 'egg-hatch') {
        audioManager.playRescueMagic();
      }
      render();
    }, 1050);
  };

  const handleMissFeedback = (kind: 'retry-gentle' | 'retry-scaffold' | 'stage-failed', missed: HTMLElement) => {
    audioManager.playWrongTetot();
    heartJustLost = true;
    replayClass(missed, 'is-wobbling');

    if (kind === 'stage-failed') {
      schedule(() => {
        heartJustLost = false;
        audioManager.playTryAgainJingle();
        render();
      }, 360);
      return;
    }

    schedule(() => {
      render();
      heartJustLost = false;
      if (kind === 'retry-scaffold') {
        schedule(() => runAutoCountAlong(), 140);
      }
    }, 280);
  };

  const isEndPhase = () =>
    session.phase === 'egg-hatch' || session.phase === 'stage-complete' || session.phase === 'stage-failed';

  const renderSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const renderHud = () => {
    heartsEl.setAttribute('aria-label', `${session.hearts} of ${session.maxHearts} hearts`);
    heartsEl.innerHTML = Array.from({ length: session.maxHearts }, (_, idx) => {
      const full = idx < session.hearts;
      const lost = heartJustLost && idx === session.hearts;
      return `<span class="mp-heart ${lost ? 'is-lost' : ''}">${full ? OBJECT_ICONS.heart : OBJECT_ICONS.heartHollow}${lost ? OBJECT_ICONS.heart : ''}</span>`;
    }).join('');
    if (heartJustLost) replayClass(railEl, 'is-wobbling');

    beadsEl.setAttribute('aria-label', `${session.completedQuestions} of ${session.totalQuestions} done`);
    beadsEl.innerHTML = Array.from({ length: session.totalQuestions }, (_, idx) => {
      if (idx < session.completedQuestions) return `<span class="mp-bead is-done">${BEAD}</span>`;
      const current = idx === session.questionIndex && !isEndPhase();
      return `<span class="mp-bead ${current ? 'is-current' : ''}"></span>`;
    }).join('');

    const canWrite =
      appStore.getState().mathPlaySettings.allowWritingToggle &&
      session.currentQuestion.skill !== 'tracing' &&
      !isEndPhase();
    pencilBtn.hidden = !canWrite;
    pencilBtn.setAttribute('aria-pressed', String(session.pickAndTraceEnabled));
  };

  /** Keyboard focus survives a redraw: same button if it is still playable, else the first one that is. */
  const drawStage = (html: string) => {
    const active = document.activeElement as HTMLElement | null;
    const hadFocus = active !== null && stageEl.contains(active) && active.matches(':focus-visible');
    const key = hadFocus ? Object.entries(active.dataset)[0] : undefined;
    stageEl.innerHTML = html;
    if (!hadFocus) return;
    const buttons = Array.from(stageEl.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const same = key && buttons.find((b) => b.dataset[key[0]] === key[1]);
    const next = same || stageEl.querySelector<HTMLButtonElement>('.mp-deck button:not(:disabled)') || buttons[0];
    next?.focus({ preventScroll: true });
  };

  const render = () => {
    if (unmounted) return;
    cleanupTracing?.();
    cleanupTracing = null;

    const q = session.currentQuestion;
    const corner = CORNER_OF_SKILL[q.skill];
    rootEl.dataset.corner = String(session.stageDef?.worldId ?? corner);
    renderHud();

    if (session.phase === 'egg-hatch') {
      drawStage(renderEgg());
      bindEgg();
      return;
    }
    if (session.phase === 'stage-complete') {
      drawStage(renderComplete());
      bindComplete();
      return;
    }
    if (session.phase === 'stage-failed') {
      drawStage(renderFailed());
      bindFailed();
      return;
    }

    const tracing = q.skill === 'tracing' || session.phase === 'pick-trace';
    const feeding = q.skill === 'counting' && q.variant === 'feed-mascot';
    drawStage(`
      <div class="mp-room ${tracing ? 'is-tracing' : ''} ${session.phase === 'pick-trace' ? 'is-writing' : ''} ${feeding ? 'is-feeding' : ''} ${q.skill === 'compare' && q.mode !== 'make-equal' ? 'has-bare-table' : ''}">
        <div class="mp-table" aria-hidden="true">${tableProps(corner)}</div>
        ${feeding ? '' : renderBuddy(profileId, session.mascotMood)}
        <div class="mp-board"><div class="mp-felt">${renderQuestionScene(q, session, profileId)}</div></div>
        ${tracing ? '<div class="mp-writing"></div>' : renderDeck(q, session)}
      </div>
    `);
    bindCounting();

    const traceMount = stageEl.querySelector<HTMLElement>('.mp-writing');
    if (traceMount) {
      mountWriting(traceMount);
      return;
    }
    bindAnswers();
  };

  const bindCounting = () => {
    let counted = 0;
    stageEl.querySelectorAll<HTMLButtonElement>('[data-countable-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        if (!btn.classList.contains('is-counted')) {
          counted += 1;
          showCount(btn, counted);
          return;
        }
        const shown = Number(btn.querySelector<HTMLElement>('.mp-toy-badge')?.textContent);
        replayClass(btn, 'is-hopping');
        audioManager.playCountNote(Number.isFinite(shown) && shown > 0 ? shown : 1);
      });
    });
  };

  const mountWriting = (mount: HTMLElement) => {
    const q = session.currentQuestion;
    if (session.phase === 'pick-trace' && session.pickTraceTargetNumber !== null) {
      cleanupTracing = mountTracingBoard({
        container: mount,
        targetNumber: session.pickTraceTargetNumber,
        guidance: 'full-guide',
        isBonusPickTrace: true,
        onComplete: () => {
          session.completePickAndTrace();
          triggerQuestionCelebration();
        },
      });
      return;
    }
    if (q.skill !== 'tracing' || session.phase !== 'answering') return;
    cleanupTracing = mountTracingBoard({
      container: mount,
      targetNumber: q.targetNumber,
      guidance: q.guidance,
      onFreehandMiss: () => {
        const outcome = session.recordTracingMiss();
        if (outcome.kind === 'ignored') return;
        // Only the hearts change here: a full redraw would wipe the board in the middle of a hint.
        heartJustLost = true;
        renderHud();
        heartJustLost = false;
        if (outcome.kind === 'stage-failed') {
          schedule(() => {
            audioManager.playTryAgainJingle();
            render();
          }, 360);
        }
      },
      onComplete: () => {
        session.completeTracingQuestion();
        triggerQuestionCelebration();
      },
    });
  };

  const bindAnswers = () => {
    stageEl.querySelectorAll<HTMLButtonElement>('[data-feed-treat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const res = session.feedMascotOne();
        audioManager.playCountNote(res.fedCount);
        if (!res.completed) {
          render();
        } else if (res.outcome.kind === 'enter-pick-trace') {
          audioManager.playCorrectPop();
          render();
        } else if (res.outcome.kind === 'correct') {
          triggerQuestionCelebration();
        }
      });
    });

    stageEl.querySelector<HTMLButtonElement>('[data-add-equal]')?.addEventListener('click', () => {
      audioManager.unlock();
      const res = session.addEqualItem();
      audioManager.playCountNote(res.currentCount);
      if (!res.balanced) {
        render();
      } else if (res.outcome.kind === 'enter-pick-trace') {
        audioManager.playCorrectPop();
        render();
      } else if (res.outcome.kind === 'correct') {
        triggerQuestionCelebration();
      }
    });

    const settle = (outcome: ReturnType<MathPlaySession['submitChoice']>, btn: HTMLElement) => {
      if (outcome.kind === 'correct') {
        triggerQuestionCelebration();
      } else if (outcome.kind === 'enter-pick-trace') {
        audioManager.playCorrectPop();
        render();
      } else if (outcome.kind !== 'ignored') {
        handleMissFeedback(outcome.kind, btn);
      }
    };

    stageEl.querySelectorAll<HTMLButtonElement>('[data-compare-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        settle(session.submitCompareSide(btn.dataset.compareSide as 'left' | 'right'), btn);
      });
    });

    stageEl.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        settle(session.submitChoice(Number(btn.dataset.choice)), btn);
      });
    });
  };

  /** The end screens keep the room: same wall and table, with the result where the board stood. */
  const room = (kind: string, middle: string, deck: string, mood?: MascotMood) => `
    <div class="mp-room ${kind}">
      <div class="mp-table" aria-hidden="true">${tableProps(session.stageDef?.worldId ?? null)}</div>
      ${mood ? renderBuddy(profileId, mood) : ''}
      ${middle}
      <div class="mp-deck">${deck}</div>
    </div>`;

  const action = (act: string, label: string, icon: string, main = false, data = '') =>
    `<button type="button" class="mp-btn mp-btn-big ${main ? 'is-main' : ''}" data-act="${act}" ${data} aria-label="${label}">${icon}</button>`;

  const renderEgg = (): string => {
    const taps = [1, 2, 3].map((n) => `<i class="${session.eggTaps >= n ? 'is-lit' : ''}"></i>`).join('');
    return room(
      'is-egg',
      `<button type="button" class="mp-egg is-tap-${session.eggTaps}" data-act="egg" aria-label="Tap the surprise egg">
        ${surpriseEgg(session.eggTaps)}
        <span class="mp-hand" aria-hidden="true">${HAND}</span>
      </button>`,
      `<span class="mp-taps" role="img" aria-label="${session.eggTaps} of 3 taps">${taps}</span>`,
      'excited'
    );
  };

  const bindEgg = () => {
    stageEl.querySelector('[data-act="egg"]')?.addEventListener('click', () => {
      audioManager.unlock();
      const res = session.tapSurpriseEgg();
      if (!res.hatched) {
        audioManager.playEggCrack(res.taps);
        render();
        return;
      }

      audioManager.playPinataBurst();
      const saved = appStore.recordMathPlayStage({
        profileId,
        worldId: session.stageDef?.worldId ?? null,
        stageInWorld: session.stageDef?.stageInWorld ?? null,
        stageId: session.stageDef?.stageId ?? null,
        starsEarned: res.starsEarned,
        skillDeltas: session.skillDeltas,
        allStickerIds: ALL_MATH_STICKER_IDS,
      });
      hatchedStickerId = saved.hatchedStickerId;
      render();
      spawnConfettiBurst();
    });
  };

  const renderComplete = (): string => {
    const stars = [1, 2, 3]
      .map((k) => `<span class="mp-win-star ${k <= session.starsEarned ? 'is-lit' : ''}">${k <= session.starsEarned ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`)
      .join('');
    const sticker = hatchedStickerId ? getMathSticker(hatchedStickerId) : null;
    const nextStage = session.stageDef !== null ? getNextStageInWorld(session.stageDef.stageId) : null;
    const next = session.isSurpriseMix
      ? action('next', 'Next Surprise Mix', dieSvg(), true)
      : nextStage
        ? action('next', 'Next Stage', CONTROL_ICONS.next, true, `data-next-stage="${nextStage.stageId}"`)
        : action('next', 'Back to the classroom', CONTROL_ICONS.home, true);
    return room(
      'is-end',
      `<div class="mp-board"><div class="mp-felt">
        <div class="mp-win-stars" role="img" aria-label="${session.starsEarned} of 3 stars">${stars}</div>
        <div class="mp-prize ${sticker ? 'is-sticker' : ''}" role="img" aria-label="${sticker ? sticker.label : 'Well done'}">${RAYS}<span>${sticker ? sticker.renderSvg() : OBJECT_ICONS.star}</span></div>
      </div></div>`,
      action('stickers', 'Stickers', CONTROL_ICONS.board) + action('replay', 'Play again', CONTROL_ICONS.replay) + next,
      'cheering'
    );
  };

  const bindComplete = () => {
    stageEl.querySelector('[data-act="stickers"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenStickerWorld(hatchedStickerId);
    });
    stageEl.querySelector('[data-act="replay"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onPlayStage(stageId);
    });
    const nextBtn = stageEl.querySelector<HTMLButtonElement>('[data-act="next"]');
    nextBtn?.addEventListener('click', () => {
      audioManager.playTap();
      if (session.isSurpriseMix) {
        onPlayStage(null);
        return;
      }
      const nextId = Number(nextBtn.dataset.nextStage);
      if (Number.isFinite(nextId) && nextId >= 1) {
        onPlayStage(nextId);
      } else {
        onBackToMap();
      }
    });
  };

  const renderFailed = (): string =>
    room(
      'is-end is-failed',
      `<div class="mp-board"><div class="mp-felt">
        <div class="mp-win-stars" role="img" aria-label="No hearts left">${Array.from({ length: session.maxHearts }, () => `<span class="mp-win-star">${OBJECT_ICONS.heartHollow}</span>`).join('')}</div>
        <div class="mp-eater">${renderBuddy(profileId, 'oops')}</div>
      </div></div>`,
      action('home', 'Back to the classroom', CONTROL_ICONS.home) + action('retry', 'Try again', CONTROL_ICONS.replay, true)
    );

  const bindFailed = () => {
    stageEl.querySelector('[data-act="home"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    stageEl.querySelector('[data-act="retry"]')?.addEventListener('click', () => {
      audioManager.playCorrectPop();
      onPlayStage(stageId);
    });
  };

  container.querySelector('[data-act="map"]')?.addEventListener('click', () => {
    audioManager.playTap();
    onBackToMap();
  });
  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
    renderSound();
  });
  pencilBtn.addEventListener('click', () => {
    const next = !session.pickAndTraceEnabled;
    session.setPickAndTraceEnabled(next);
    appStore.setMathPickAndTrace(profileId, next);
    audioManager.playTap();
    renderHud();
  });

  renderSound();
  render();

  return () => {
    unmounted = true;
    clearTimers();
    cleanupTracing?.();
  };
}
