import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS } from '../../ui/icons';
import { MathPlaySession } from './engine';
import { getMathWorld, getNextStageInWorld } from './levels';
import {
  renderChoiceDeck,
  renderMascotBuddy,
  renderQuestionScene,
  renderSurpriseEggSvg,
} from './scenes';
import { ALL_MATH_STICKER_IDS, getMathSticker } from './stickers';
import { mountTracingBoard } from './TracingBoard';

export interface MathPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  stageId: number | null; // null = Surprise Mix
  onBackToMap: () => void;
  onPlayStage: (stageId: number | null) => void;
  onOpenStickerWorld: (highlightStickerId?: string | null) => void;
}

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

  const worldTheme = session.stageDef ? getMathWorld(session.stageDef.worldId) : null;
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

  const spawnConfettiBurst = () => {
    const burst = document.createElement('div');
    burst.className = 'mp-confetti-layer';
    const colors = ['#FF595E', '#FFD93D', '#4ADE80', '#38BDF8', '#A855F7', '#FF7EB6'];
    for (let i = 0; i < 24; i++) {
      const piece = document.createElement('span');
      piece.className = 'mp-confetti-piece';
      piece.style.setProperty('--cx', `${10 + Math.random() * 80}%`);
      piece.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
      piece.style.setProperty('--rot', `${Math.floor(Math.random() * 540 - 270)}deg`);
      piece.style.setProperty('--delay', `${Math.random() * 0.16}s`);
      piece.style.background = colors[i % colors.length];
      burst.appendChild(piece);
    }
    container.querySelector('.mp-play-screen')?.appendChild(burst);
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

  const runAutoCountAlong = () => {
    const q = session.currentQuestion;
    const items = Array.from(container.querySelectorAll<HTMLElement>('[data-countable-idx]'));
    if (items.length > 0) {
      items.forEach((el, idx) => {
        schedule(() => {
          const num = idx + 1;
          el.classList.add('is-counted');
          const badge = el.querySelector<HTMLElement>('.mp-toy-badge');
          if (badge) badge.textContent = String(num);
          audioManager.playCountNote(num);
        }, idx * 300);
      });
      return;
    }

    // Compare pick scaffold: gently bounce items on the winning tray
    if (q.skill === 'compare' && q.mode !== 'make-equal') {
      const winTray = container.querySelector<HTMLElement>(
        `[data-compare-side="${q.correctSide}"]`
      );
      const toys = winTray ? Array.from(winTray.querySelectorAll<HTMLElement>('.mp-tray-toy')) : [];
      toys.forEach((el, idx) => {
        schedule(() => {
          el.classList.add('is-scaffold-hop');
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

  const handleMissFeedback = (
    kind: 'retry-gentle' | 'retry-scaffold' | 'stage-failed',
    wobbleEl?: HTMLElement | null
  ) => {
    audioManager.playWrongTetot();
    heartJustLost = true;
    if (wobbleEl) {
      wobbleEl.classList.remove('mp-wobble');
      void wobbleEl.offsetWidth;
      wobbleEl.classList.add('mp-wobble');
    }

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

  const render = () => {
    if (unmounted) return;
    cleanupTracing?.();
    cleanupTracing = null;

    const appState = appStore.getState();
    const q = session.currentQuestion;
    const isFeedScene = q.skill === 'counting' && q.variant === 'feed-mascot';
    const isEndPhase =
      session.phase === 'egg-hatch' ||
      session.phase === 'stage-complete' ||
      session.phase === 'stage-failed';
    const showPencilToggle =
      appState.mathPlaySettings.allowWritingToggle && q.skill !== 'tracing' && !isEndPhase;

    const progressStarsHtml = Array.from({ length: session.totalQuestions }, (_, idx) => {
      const filled = idx < session.completedQuestions;
      const isCurrent = idx === session.questionIndex && !isEndPhase;
      return `<span class="mp-prog-star ${filled ? 'is-filled' : ''} ${isCurrent ? 'is-current' : ''}">${
        filled ? ICONS.starFilled : ICONS.starEmpty
      }</span>`;
    }).join('');

    const heartsHtml = Array.from({ length: session.maxHearts }, (_, idx) => {
      const full = idx < session.hearts;
      const lostNow = heartJustLost && idx === session.hearts;
      return `<span class="mp-heart-icon ${full ? 'is-full' : 'is-empty'} ${lostNow ? 'is-lost-pop' : ''}">${
        full ? ICONS.heartFull : ICONS.heartEmpty
      }</span>`;
    }).join('');

    const bgGrad =
      worldTheme?.gradient ?? 'linear-gradient(150deg, #FFF5DB 0%, #FFD6EC 50%, #D4EEFF 100%)';

    container.innerHTML = `
      <div class="screen mp-play-screen" style="--mp-play-bg: ${bgGrad};">
        <div class="top-bar mp-play-topbar">
          <button class="icon-btn mp-back-map-btn" type="button" aria-label="Back to Worlds">
            ${ICONS.back}
          </button>

          <div class="mp-hud-center">
            <div class="mp-hearts-pill ${heartJustLost ? 'mp-wobble' : ''}" aria-label="Hearts ${session.hearts} of ${session.maxHearts}">
              ${heartsHtml}
            </div>
            <div class="mp-progress-bar" aria-label="Stage Progress">
              ${progressStarsHtml}
            </div>
          </div>

          <div class="top-actions">
            ${
              showPencilToggle
                ? `<button
                     type="button"
                     class="mp-pencil-toggle ${session.pickAndTraceEnabled ? 'is-on' : ''}"
                     aria-label="Toggle Pick and Trace Writing Mode"
                     aria-pressed="${session.pickAndTraceEnabled}"
                   >✏️</button>`
                : ''
            }
            <button class="icon-btn mute-btn" type="button" aria-label="Toggle Sound">
              ${appState.audio.muted ? ICONS.soundOff : ICONS.soundOn}
            </button>
          </div>
        </div>

        <div class="mp-play-stage">
          ${
            session.phase === 'egg-hatch'
              ? renderEggHatchOverlay()
              : session.phase === 'stage-complete'
                ? renderStageCompleteOverlay()
                : session.phase === 'stage-failed'
                  ? renderStageFailedOverlay()
                  : `
                    <div class="mp-arena-shell ${q.skill === 'tracing' ? 'is-tracing-layout' : ''}">
                      ${!isFeedScene ? `<div class="mp-corner-mascot">${renderMascotBuddy(profileId, session.mascotMood)}</div>` : ''}
                      <div class="mp-scene-card">
                        ${renderQuestionScene(q, session, profileId)}
                      </div>
                      ${
                        session.phase === 'pick-trace' && session.pickTraceTargetNumber !== null
                          ? `<div class="mp-pick-trace-overlay">
                               <div class="mp-tracing-mount"></div>
                             </div>`
                          : q.skill === 'tracing'
                            ? `<div class="mp-tracing-mount"></div>`
                            : renderChoiceDeck(q, session)
                      }
                    </div>
                  `
          }
        </div>
      </div>
    `;

    // Bind top bar controls
    container.querySelector('.mp-back-map-btn')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });

    container.querySelector('.mute-btn')?.addEventListener('click', () => {
      audioManager.unlock();
      const muted = appStore.toggleMute();
      audioManager.applySettings(appStore.getState().audio);
      if (!muted) audioManager.playTap();
      render();
    });

    container.querySelector('.mp-pencil-toggle')?.addEventListener('click', () => {
      const next = !session.pickAndTraceEnabled;
      session.setPickAndTraceEnabled(next);
      appStore.setMathPickAndTrace(profileId, next);
      audioManager.playTap();
      render();
    });

    if (session.phase === 'egg-hatch') {
      bindEggHatchEvents();
      return;
    }
    if (session.phase === 'stage-complete') {
      bindStageCompleteEvents();
      return;
    }
    if (session.phase === 'stage-failed') {
      bindStageFailedEvents();
      return;
    }

    // Bind interactive tap-to-count on all countable toys in the scene
    let tappedCountOrder = 0;
    const countableBtns = Array.from(
      container.querySelectorAll<HTMLButtonElement>('[data-countable-idx]')
    );
    countableBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        if (!btn.classList.contains('is-counted')) {
          tappedCountOrder += 1;
          btn.classList.add('is-counted');
          const badge = btn.querySelector<HTMLElement>('.mp-toy-badge');
          if (badge) badge.textContent = String(tappedCountOrder);
          audioManager.playCountNote(tappedCountOrder);
        } else {
          const badgeText = Number(btn.querySelector<HTMLElement>('.mp-toy-badge')?.textContent);
          const n = Number.isFinite(badgeText) && badgeText > 0 ? badgeText : 1;
          btn.classList.remove('mp-toy-rehop');
          void btn.offsetWidth;
          btn.classList.add('mp-toy-rehop');
          audioManager.playCountNote(n);
        }
      });
    });

    // Mount TracingBoard if World 6 tracing or Pick & Trace bonus phase
    const traceMount = container.querySelector<HTMLElement>('.mp-tracing-mount');
    if (traceMount) {
      if (session.phase === 'pick-trace' && session.pickTraceTargetNumber !== null) {
        cleanupTracing = mountTracingBoard({
          container: traceMount,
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
      if (q.skill === 'tracing' && session.phase === 'answering') {
        cleanupTracing = mountTracingBoard({
          container: traceMount,
          targetNumber: q.targetNumber,
          guidance: q.guidance,
          onFreehandMiss: () => {
            const outcome = session.recordTracingMiss();
            if (outcome.kind === 'stage-failed') {
              heartJustLost = true;
              schedule(() => {
                heartJustLost = false;
                audioManager.playTryAgainJingle();
                render();
              }, 360);
            } else if (outcome.kind === 'retry-gentle' || outcome.kind === 'retry-scaffold') {
              heartJustLost = true;
              // Update hearts pill smoothly without tearing down the canvas mid-hint
              const pill = container.querySelector<HTMLElement>('.mp-hearts-pill');
              if (pill) {
                pill.innerHTML = Array.from({ length: session.maxHearts }, (_, idx) => {
                  const full = idx < session.hearts;
                  return `<span class="mp-heart-icon ${full ? 'is-full' : 'is-empty'}">${
                    full ? ICONS.heartFull : ICONS.heartEmpty
                  }</span>`;
                }).join('');
                pill.classList.remove('mp-wobble');
                void pill.offsetWidth;
                pill.classList.add('mp-wobble');
              }
              heartJustLost = false;
            }
          },
          onComplete: () => {
            session.completeTracingQuestion();
            triggerQuestionCelebration();
          },
        });
        return;
      }
    }

    // Bind feed-mascot treats
    container.querySelectorAll<HTMLButtonElement>('[data-feed-treat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const res = session.feedMascotOne();
        audioManager.playCountNote(res.fedCount);
        if (res.completed) {
          if (res.outcome.kind === 'enter-pick-trace') {
            audioManager.playCorrectPop();
            render();
          } else if (res.outcome.kind === 'correct') {
            triggerQuestionCelebration();
          }
        } else {
          render();
        }
      });
    });

    // Bind Compare Make-Equal "+1" button
    container.querySelector<HTMLButtonElement>('[data-add-equal]')?.addEventListener('click', () => {
      audioManager.unlock();
      const res = session.addEqualItem();
      audioManager.playCountNote(res.currentCount);
      if (res.balanced) {
        if (res.outcome.kind === 'enter-pick-trace') {
          audioManager.playCorrectPop();
          render();
        } else if (res.outcome.kind === 'correct') {
          triggerQuestionCelebration();
        }
      } else {
        render();
      }
    });

    // Bind Compare Pick (Left / Right Seesaw Trays)
    container.querySelectorAll<HTMLButtonElement>('[data-compare-side]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const side = btn.dataset.compareSide as 'left' | 'right';
        const outcome = session.submitCompareSide(side);
        if (outcome.kind === 'correct') {
          triggerQuestionCelebration();
        } else if (outcome.kind === 'enter-pick-trace') {
          audioManager.playCorrectPop();
          render();
        } else if (
          outcome.kind === 'retry-gentle' ||
          outcome.kind === 'retry-scaffold' ||
          outcome.kind === 'stage-failed'
        ) {
          handleMissFeedback(outcome.kind, btn);
        }
      });
    });

    // Bind Numeric Choice Buttons (Balloons / Fish / Blocks / Candy Tiles)
    container.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const val = Number(btn.dataset.choice);
        const outcome = session.submitChoice(val);
        if (outcome.kind === 'correct') {
          triggerQuestionCelebration();
        } else if (outcome.kind === 'enter-pick-trace') {
          audioManager.playCorrectPop();
          render();
        } else if (
          outcome.kind === 'retry-gentle' ||
          outcome.kind === 'retry-scaffold' ||
          outcome.kind === 'stage-failed'
        ) {
          handleMissFeedback(outcome.kind, btn);
        }
      });
    });
  };

  const renderEggHatchOverlay = (): string => {
    const dots = [1, 2, 3]
      .map((n) => `<span class="mp-egg-dot ${session.eggTaps >= n ? 'is-lit' : ''}"></span>`)
      .join('');
    return `
      <div class="mp-egg-stage">
        <div class="mp-egg-mascot">${renderMascotBuddy(profileId, 'excited')}</div>
        <button type="button" class="mp-egg-btn" aria-label="Tap surprise egg">
          ${renderSurpriseEggSvg(session.eggTaps)}
          <span class="mp-egg-tap-hand">👆</span>
        </button>
        <div class="mp-egg-dots">${dots}</div>
      </div>
    `;
  };

  const bindEggHatchEvents = () => {
    const eggBtn = container.querySelector<HTMLButtonElement>('.mp-egg-btn');
    eggBtn?.addEventListener('click', () => {
      audioManager.unlock();
      const res = session.tapSurpriseEgg();
      if (!res.hatched) {
        audioManager.playEggCrack(res.taps);
        render();
        return;
      }

      // Hatched! Persist stage completion & unlock new sticker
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

  const renderStageCompleteOverlay = (): string => {
    const starsHtml = [1, 2, 3]
      .map(
        (k) =>
          `<span class="mp-win-star ${k <= session.starsEarned ? 'is-lit' : ''}">${
            k <= session.starsEarned ? ICONS.starFilled : ICONS.starEmpty
          }</span>`
      )
      .join('');

    const stickerDef = hatchedStickerId ? getMathSticker(hatchedStickerId) : null;
    const nextStage =
      session.stageDef !== null ? getNextStageInWorld(session.stageDef.stageId) : null;

    return `
      <div class="mp-complete-card">
        <div class="mp-win-stars-row">${starsHtml}</div>
        <div class="mp-reward-showcase">
          ${
            stickerDef
              ? `<div class="mp-hatched-sticker-pop">${stickerDef.renderSvg()}</div>`
              : `<div class="mp-hatched-trophy">${ICONS.trophy}</div>`
          }
        </div>
        <div class="mp-complete-actions">
          <button type="button" class="mp-action-circle mp-action-stickers" aria-label="Open Sticker World">
            🎨
          </button>
          <button type="button" class="mp-action-circle mp-action-replay" aria-label="Replay">
            ${ICONS.replay}
          </button>
          ${
            session.isSurpriseMix
              ? `<button type="button" class="mp-action-circle mp-action-next" aria-label="Next Surprise Mix">🎲</button>`
              : nextStage
                ? `<button type="button" class="mp-action-circle mp-action-next" data-next-stage="${nextStage.stageId}" aria-label="Next Stage">${ICONS.next}</button>`
                : `<button type="button" class="mp-action-circle mp-action-next" data-back-worlds="1" aria-label="Worlds">${ICONS.home}</button>`
          }
        </div>
      </div>
    `;
  };

  const bindStageCompleteEvents = () => {
    container.querySelector('.mp-action-stickers')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenStickerWorld(hatchedStickerId);
    });
    container.querySelector('.mp-action-replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onPlayStage(stageId);
    });
    const nextBtn = container.querySelector<HTMLButtonElement>('.mp-action-next');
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

  const renderStageFailedOverlay = (): string => {
    const emptyHearts = Array.from(
      { length: session.maxHearts },
      () => `<span class="mp-fail-heart">${ICONS.heartEmpty}</span>`
    ).join('');

    return `
      <div class="mp-complete-card mp-failed-card">
        <div class="mp-fail-hearts-row">${emptyHearts}</div>
        <div class="mp-fail-mascot-wrap">
          ${renderMascotBuddy(profileId, 'oops')}
        </div>
        <div class="mp-complete-actions">
          <button type="button" class="mp-action-circle mp-action-home" aria-label="Back to Worlds">
            ${ICONS.home}
          </button>
          <button type="button" class="mp-action-circle mp-action-retry-big" aria-label="Try Again from Start">
            ${ICONS.replay}
          </button>
        </div>
      </div>
    `;
  };

  const bindStageFailedEvents = () => {
    container.querySelector('.mp-action-home')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap();
    });
    container.querySelector('.mp-action-retry-big')?.addEventListener('click', () => {
      audioManager.playCorrectPop();
      onPlayStage(stageId);
    });
  };

  render();

  return () => {
    unmounted = true;
    clearTimers();
    cleanupTracing?.();
  };
}
