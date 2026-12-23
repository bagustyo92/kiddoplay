import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { PixelEffectSystem, getBossUnlockEffect, getPaintEffectDef, type PaintEffectId } from './effects';
import {
  createPixelGame,
  exportSnapshot,
  getGameResult,
  interactCell,
  isHintActive,
  mirrorCellIndex,
  nextAvailableColor,
  selectColor,
  stepGame,
  tapPowerUpSlot,
  triggerMagnifier,
} from './engine';
import { paintFramed, playFramed } from './framed';
import { CONTROL_ICONS } from './icons';
import { TOTAL_PIXEL_LEVELS, getLevel } from './levels';
import { parsePicture } from './parser';
import { getPicture } from './pictures';
import { POT_DEPTH, potDefsSvg, potSvg } from './pots';
import { CROWN, MAGNIFIER, POWERS, SPLAT_D, STAR, STOPWATCH, TOOLS, TROPHY, TWISTS, wallVars } from './props';
import { PixelBoardRenderer } from './renderer';
import { COMBO_METER_TARGET, comboMultiplier, liveScore } from './scoring';
import { objectSvg } from './shapes';
import type { PixelEvent, PixelGameState, PowerUpKind, TwistId, WorldId } from './types';
import { formatTime, holdFocus, prefersCalm, starsHtml } from './ui';
import { pixelWorldMusic } from './worldMusic';

export interface PixelPlayViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  levelId: number;
  freshStart?: boolean;
  onBackToMap: (worldId: WorldId) => void;
  onNextLevel: (nextLevelId: number) => void;
  onReplay: () => void;
  onOpenBrushes: () => void;
}

const POWER_LABELS: Record<PowerUpKind, string> = {
  bucket: 'Paint bucket',
  row: 'Paint a row',
  bomb: 'Paint bomb',
  rainbow: 'Rainbow',
};

const TWIST_LABELS: Record<TwistId, string> = {
  classic: 'Painted',
  sparkle: 'Hidden stars',
  mystery: 'Mystery picture',
  mirror: 'Mirror',
  layer: 'Layers',
  gradient: 'Shades',
};

export function mountPixelPlayView({
  container,
  profileId,
  levelId,
  freshStart = false,
  onBackToMap,
  onNextLevel,
  onReplay,
  onOpenBrushes,
}: PixelPlayViewOptions): () => void {
  const level = getLevel(levelId);
  const picture = getPicture(level.pictureId);
  const parsedPic = parsePicture(picture);

  const initialProg = appStore.getProfile(profileId).pixelPals;
  const savedSnap = freshStart ? null : initialProg.snapshotsByLevel[levelId] ?? null;
  const state: PixelGameState = createPixelGame(level, picture, savedSnap);

  // Per-stage total cells per color (for circular swatch progress rings)
  const computeStageTotals = (): number[] => {
    const totals = new Array<number>(state.palette.length).fill(0);
    const grid = state.stage === 2 ? parsedPic.overlay : parsedPic.base;
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] >= 0) totals[grid[i]]++;
    }
    return totals;
  };
  let stageTotals = computeStageTotals();

  const calm = prefersCalm();
  const effects = new PixelEffectSystem(Math.min(2, window.devicePixelRatio || 1));
  let unmounted = false;
  let paused = false;
  let rafId = 0;
  let victoryRafId = 0;
  let lastFrameMs = performance.now();
  let elapsedAnimTime = 0;
  let celebrateTime = -1;
  let victoryOverlayShown = false;
  let resultsDelayTimer: number | null = null;
  let snapshotTimer: number | null = null;
  let finishedRun: ReturnType<typeof appStore.recordPixelPalsRun> | null = null;
  /** Undoes the open pause or result card: its focus trap and its moving picture. */
  let closeCard: (() => void) | null = null;

  // Displayed score smoothly eases toward liveScore(state)
  let displayedScore = liveScore(state);
  let lastNoteMs = 0;
  let noteStep = 0;
  /** The pot that wiggles when a colour runs out. */
  let nextPot: number | null = null;

  // Pointer drag state
  let activePointerId: number | null = null;
  let lastDragCell: { x: number; y: number } | null = null;
  let tool: { id: PaintEffectId; x: number; y: number } | null = null;

  const activeTool = () => appStore.getProfile(profileId).pixelPals.selectedEffectId as PaintEffectId;
  const twists = level.twists.filter((t) => t !== 'classic');

  const badge = (id: TwistId): string =>
    `<span class="pp-twist" data-twist="${id}" role="group" aria-label="${TWIST_LABELS[id]}"><span class="pp-ico">${objectSvg(TWISTS[id])}</span><b></b></span>`;

  container.innerHTML = `
    <div class="pp-root pp-play pp-wall" style="${wallVars(level.worldId)}">
      ${potDefsSvg}
      <header class="pp-hud">
        <button class="pp-btn" type="button" data-act="pause" aria-label="Pause">${CONTROL_ICONS.back}</button>
        <div class="pp-plate">
          <span class="pp-score" role="group" aria-label="Score"><span class="pp-ico">${objectSvg(STAR)}</span><b>${displayedScore}</b></span>
          <span class="pp-combo" role="group" aria-label="Combo">
            <span class="pp-splat"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="${SPLAT_D}"/></svg><b></b></span>
            <span class="pp-meter"><span class="pp-meter-fill"></span></span>
          </span>
          <span class="pp-twists">${(twists.length ? twists : (['classic'] as const)).map(badge).join('')}</span>
        </div>
        <div class="pp-tools">
          <button class="pp-power" data-slot="0" type="button"></button>
          <button class="pp-power" data-slot="1" type="button"></button>
          <button class="pp-btn pp-hint" type="button" data-act="hint" aria-label="Hint">${objectSvg(MAGNIFIER)}</button>
          <button class="pp-btn pp-brush-btn" type="button" data-act="brush" aria-label="Brushes"></button>
          <button class="pp-btn" type="button" data-act="music" aria-label="Music"></button>
        </div>
      </header>
      <div class="pp-table">
        <div class="pp-stage">
          <canvas class="pp-play-canvas" role="img" aria-label="Picture ${level.index}"></canvas>
          <div class="pp-dancer" aria-hidden="true" hidden>${renderAvatarSvg(profileId)}</div>
        </div>
        <div class="pp-rack" role="group" aria-label="Paints"></div>
      </div>
      <div class="pp-layer"></div>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const stageEl = find<HTMLElement>('.pp-stage');
  const canvas = find<HTMLCanvasElement>('.pp-play-canvas');
  const scoreEl = find<HTMLElement>('.pp-score');
  const scoreValEl = find<HTMLElement>('.pp-score b');
  const comboEl = find<HTMLElement>('.pp-combo');
  const comboMultEl = find<HTMLElement>('.pp-combo b');
  const comboFillEl = find<HTMLElement>('.pp-meter-fill');
  const rackEl = find<HTMLElement>('.pp-rack');
  const pauseBtn = find<HTMLButtonElement>('[data-act="pause"]');
  const hintBtn = find<HTMLButtonElement>('[data-act="hint"]');
  const brushBtn = find<HTMLButtonElement>('[data-act="brush"]');
  const musicBtn = find<HTMLButtonElement>('[data-act="music"]');
  const layerEl = find<HTMLElement>('.pp-layer');
  const dancerEl = find<HTMLElement>('.pp-dancer');
  const powerBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('.pp-power'));
  const twistEls = new Map(
    Array.from(container.querySelectorAll<HTMLElement>('.pp-twist'), (el) => [el.dataset.twist, el.querySelector('b')!] as const)
  );
  const scorePop = scoreEl.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.13)', offset: 0.45 }, { transform: 'scale(1)' }],
    { duration: calm ? 0 : 220 }
  );
  scorePop.cancel();

  const renderer = new PixelBoardRenderer(canvas, getTheme() === 'dark', calm);
  const handleResize = () => {
    const rect = stageEl.getBoundingClientRect();
    renderer.resize(rect.width || window.innerWidth, rect.height || window.innerHeight * 0.7);
  };
  handleResize();
  window.addEventListener('resize', handleResize);
  const unsubTheme = subscribeTheme((mode) => renderer.setDark(mode === 'dark'));

  // Start world music
  pixelWorldMusic.start(level.worldId, appStore.getState().pixelPalsWorldMusic);

  // ---- Snapshot Auto-Save ----
  const saveSnapshotNow = () => {
    if (snapshotTimer !== null) {
      window.clearTimeout(snapshotTimer);
      snapshotTimer = null;
    }
    if (state.phase === 'playing' && state.paintedCount > 0) {
      appStore.savePixelPalsSnapshot(profileId, exportSnapshot(state));
    }
  };

  const scheduleSnapshotSave = () => {
    if (snapshotTimer !== null) return;
    snapshotTimer = window.setTimeout(() => {
      snapshotTimer = null;
      if (!unmounted && state.phase === 'playing' && state.paintedCount > 0) {
        appStore.savePixelPalsSnapshot(profileId, exportSnapshot(state));
      }
    }, 900);
  };

  const onVisibilityChange = () => {
    if (document.hidden) saveSnapshotNow();
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // ---- HUD and paint pots ----
  let pots: Array<{ btn: HTMLButtonElement; paint: SVGElement; color: number }> = [];

  const buildPots = () => {
    const { stageColors } = state;
    rackEl.classList.toggle('is-wide', stageColors.length > 6);
    rackEl.style.setProperty('--pots', String(stageColors.length));
    rackEl.innerHTML = stageColors
      .map((c) => {
        const { hex, number } = state.palette[c];
        return `<button class="pp-pot" type="button" data-color="${c}" aria-label="Paint ${number}">${potSvg(hex, number)}</button>`;
      })
      .join('');
    pots = Array.from(rackEl.querySelectorAll<HTMLButtonElement>('.pp-pot'), (btn) => ({
      btn,
      paint: btn.querySelector<SVGElement>('.pp-paint')!,
      color: Number(btn.dataset.color),
    }));
    pots.forEach(({ btn, color }) =>
      btn.addEventListener('click', () => {
        audioManager.unlock();
        if (selectColor(state, color)) {
          nextPot = null;
          audioManager.playTap();
          updateHud();
        }
      })
    );

    // The rack can change height with the number of pots (stage 1 to stage 2).
    requestAnimationFrame(handleResize);
  };

  const updateHud = () => {
    const mult = comboMultiplier(state.streak);
    comboMultEl.textContent = `x${mult}`;
    comboEl.dataset.tier = String(mult);
    comboFillEl.style.transform = `scaleX(${Math.min(1, state.comboMeter / COMBO_METER_TARGET)})`;

    const share = state.paintedCount / Math.max(1, state.totalCells);
    const note = (id: TwistId, text: string) => {
      const el = twistEls.get(id);
      if (el) el.textContent = text;
    };
    note('classic', `${Math.round(share * 100)}%`);
    note('sparkle', `${state.sparkleFound.size}/${state.sparkleCells.size}`);
    note('mystery', state.mysteryRevealed ? '' : `${Math.min(99, Math.round(share * 100))}%`);
    note('layer', `${state.stage}/2`);

    powerBtns.forEach((btn, idx) => {
      const kind = state.powerUps[idx] ?? null;
      if (btn.dataset.kind !== (kind ?? '')) {
        btn.dataset.kind = kind ?? '';
        btn.innerHTML = kind ? objectSvg(POWERS[kind]) : '';
        btn.setAttribute('aria-label', kind ? POWER_LABELS[kind] : 'Empty hook');
      }
      btn.setAttribute('aria-pressed', String(state.armedPowerUp === idx));
      btn.disabled = !kind || state.phase !== 'playing';
    });

    for (const { btn, paint, color } of pots) {
      const rem = state.remaining[color] ?? 0;
      const total = Math.max(1, stageTotals[color] ?? 1);
      btn.setAttribute('aria-pressed', String(state.selectedColor === color));
      btn.classList.toggle('is-done', rem === 0);
      btn.classList.toggle('is-next', nextPot === color && rem > 0);
      paint.style.transform = `translateY(${(1 - rem / total) * POT_DEPTH}px)`;
    }
  };

  const syncStore = () => {
    const on = appStore.getState().pixelPalsWorldMusic;
    pixelWorldMusic.setEnabled(on);
    musicBtn.innerHTML = on ? CONTROL_ICONS.musicOn : CONTROL_ICONS.musicOff;
    musicBtn.setAttribute('aria-pressed', String(on));
    const id = activeTool();
    if (brushBtn.dataset.tool !== id) {
      brushBtn.dataset.tool = id;
      brushBtn.innerHTML = objectSvg(TOOLS[id]);
    }
  };

  buildPots();
  updateHud();
  syncStore();

  // ---- Event Handling (Audio + Visual FX) ----
  const processEvents = (events: PixelEvent[]) => {
    const effectId = activeTool();

    for (const ev of events) {
      switch (ev.type) {
        case 'paint': {
          renderer.triggerPop(ev.cells);
          const hex = state.palette[ev.colorIndex]?.hex ?? '#FFD93D';
          const burstCap = Math.min(ev.cells.length, 10);
          const step = Math.max(1, Math.floor(ev.cells.length / burstCap));
          for (let i = 0; i < ev.cells.length; i += step) {
            const cellIdx = ev.cells[i];
            const pt = renderer.cellCenter(cellIdx, state.cols);
            effects.spawnPaintBurst(pt.x, pt.y, hex, effectId, ev.source === 'power' ? 1.15 : 0.85);
            if (ev.source === 'mirror') {
              const srcCell = mirrorCellIndex(cellIdx, state.cols);
              const srcPt = renderer.cellCenter(srcCell, state.cols);
              effects.spawnMirrorTrail(srcPt.x, srcPt.y, pt.x, pt.y, hex);
            }
          }
          // Melodic xylophone notes on tap/drag (throttled cleanly)
          if (ev.source === 'tap' || ev.source === 'drag') {
            const now = performance.now();
            if (now - lastNoteMs >= 42) {
              lastNoteMs = now;
              audioManager.playPaintNote(noteStep++);
            }
          }
          scorePop.cancel();
          scorePop.play();
          scheduleSnapshotSave();
          break;
        }
        case 'wrong': {
          noteStep = 0;
          renderer.triggerWrong(ev.cell);
          audioManager.playWrongBoop();
          break;
        }
        case 'color_clear': {
          audioManager.playColorClear();
          const cx = renderer.boardX + renderer.boardW * 0.5;
          const cy = renderer.boardY + renderer.boardH * 0.35;
          effects.spawnCallout(cx, cy, 'color');
          // Wiggle next available swatch so kids never wonder what to tap next!
          if (state.selectedColor === ev.colorIndex) {
            const next = nextAvailableColor(state);
            nextPot = next;
          }
          break;
        }
        case 'sparkle': {
          audioManager.playSparkle();
          const pt = renderer.cellCenter(ev.cell, state.cols);
          effects.spawnSparkleBurst(pt.x, pt.y);
          break;
        }
        case 'combo_tier': {
          const cx = renderer.boardX + renderer.boardW * 0.5;
          const cy = renderer.boardY + 26;
          effects.spawnCallout(cx, cy, ev.multiplier >= 3 ? 'x3' : 'x2');
          break;
        }
        case 'powerup_gain': {
          audioManager.playPowerUpGet();
          const cx = renderer.boardX + renderer.boardW * 0.5;
          const cy = renderer.boardY + renderer.boardH * 0.25;
          effects.spawnCallout(cx, cy, ev.kind);
          break;
        }
        case 'powerup_armed': {
          audioManager.playTap();
          break;
        }
        case 'powerup_use': {
          audioManager.playPowerUpUse(ev.kind);
          if (ev.kind === 'rainbow') {
            effects.triggerShimmer();
          }
          break;
        }
        case 'mystery_reveal': {
          audioManager.playRevealWhoosh();
          effects.triggerShimmer();
          effects.spawnCallout(
            renderer.boardX + renderer.boardW * 0.5,
            renderer.boardY + renderer.boardH * 0.45,
            'reveal'
          );
          break;
        }
        case 'stage_complete': {
          audioManager.playRevealWhoosh();
          renderer.triggerStageFlash();
          effects.triggerShimmer();
          stageTotals = computeStageTotals();
          nextPot = null;
          buildPots();
          effects.spawnCallout(
            renderer.boardX + renderer.boardW * 0.5,
            renderer.boardY + renderer.boardH * 0.45,
            'layer'
          );
          break;
        }
        case 'complete': {
          startCelebrationSequence();
          break;
        }
      }
    }

    updateHud();
  };

  // ---- Victory Celebration Sequence ----
  const startCelebrationSequence = () => {
    if (celebrateTime >= 0) return;
    celebrateTime = 0;
    tool = null;
    if (snapshotTimer !== null) {
      window.clearTimeout(snapshotTimer);
      snapshotTimer = null;
    }

    const result = getGameResult(state);
    const bossEffect = level.isBoss ? getBossUnlockEffect(level.worldId) : null;
    finishedRun = appStore.recordPixelPalsRun(
      profileId,
      level.levelId,
      result.total,
      result.elapsed,
      result.stars,
      bossEffect,
      TOTAL_PIXEL_LEVELS
    );

    // 1. Shimmer sweep, confetti, pixel fireworks, dancing profile hero, victory jingle!
    effects.triggerShimmer();
    effects.spawnConfettiShower(canvas.clientWidth || 500);
    audioManager.playRevealWhoosh();
    window.setTimeout(() => {
      if (!unmounted) audioManager.playPictureJingle(level.worldId);
    }, 260);

    dancerEl.hidden = false;

    const fireTimes = [280, 760, 1280];
    fireTimes.forEach((ms) => {
      window.setTimeout(() => {
        if (unmounted) return;
        const fx = renderer.boardX + Math.random() * renderer.boardW;
        const fy = renderer.boardY + Math.random() * renderer.boardH * 0.7;
        effects.spawnFirework(fx, fy);
      }, ms);
    });

    // 2. Show Results Card after ~2.05s of alive showcase
    resultsDelayTimer = window.setTimeout(() => {
      showResultsOverlay(result);
    }, 2050);
  };

  /** Opens a card over the studio. `onEscape` is also what a parent would expect the back key to do. */
  const openCard = (label: string, html: string, onEscape: () => void): HTMLElement => {
    layerEl.innerHTML = `
      <div class="modal-backdrop pp-veil">
        <div class="pp-card" role="dialog" aria-modal="true" aria-label="${label}" tabindex="-1">${html}</div>
      </div>`;
    const card = layerEl.querySelector<HTMLElement>('.pp-card')!;
    closeCard = holdFocus(card, onEscape);
    return card;
  };

  const leave = (action: () => void) => () => {
    audioManager.playTap();
    action();
  };

  const showResultsOverlay = (result: ReturnType<typeof getGameResult>) => {
    const record = finishedRun;
    if (victoryOverlayShown || unmounted || !record) return;
    victoryOverlayShown = true;
    if (resultsDelayTimer !== null) {
      window.clearTimeout(resultsDelayTimer);
      resultsDelayTimer = null;
    }

    const gift = record.unlockedEffectId ? getPaintEffectDef(record.unlockedEffectId) : null;
    const hasNext = levelId < TOTAL_PIXEL_LEVELS;

    // Star drops "ding-ding-DING!"
    for (let i = 0; i < result.stars; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStarDing(i);
      }, 260 + i * 290);
    }
    if (gift) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playCapsulePop();
      }, 1150);
    }

    const newBest = '<span class="pp-new-best" role="img" aria-label="New best">' + objectSvg(CROWN) + '</span>';
    const toMap = leave(() => onBackToMap(level.worldId));
    const card = openCard(
      'Picture finished',
      `
        <div class="pp-end-picture">
          <canvas width="440" height="440" aria-hidden="true"></canvas>
          <span class="pp-end-hero" aria-hidden="true">${renderAvatarSvg(profileId)}</span>
        </div>
        ${starsHtml(result.stars)}
        <div class="pp-end-tally">
          <span class="pp-fact" role="group" aria-label="Score"><span class="pp-ico">${objectSvg(TROPHY)}</span><b class="pp-end-score">0</b>${record.isNewBestScore ? newBest : ''}</span>
          <span class="pp-fact" role="group" aria-label="Time"><span class="pp-ico">${objectSvg(STOPWATCH)}</span><b>${formatTime(result.elapsed)}</b>${record.isNewBestTime ? newBest : ''}</span>
        </div>
        ${
          gift
            ? `<div class="pp-gift">
                <span class="pp-gift-tool" role="img" aria-label="New brush: ${gift.label}">${objectSvg(TOOLS[gift.id])}</span>
                <button class="pp-btn" type="button" data-act="equip" aria-label="Use ${gift.label}" aria-pressed="false">${CONTROL_ICONS.check}</button>
              </div>`
            : ''
        }
        <div class="pp-actions">
          <button class="pp-btn pp-btn-big" type="button" data-act="map" aria-label="Back to pictures">${CONTROL_ICONS.home}</button>
          <button class="pp-btn pp-btn-big" type="button" data-act="replay" aria-label="Paint again">${CONTROL_ICONS.replay}</button>
          ${hasNext ? `<button class="pp-btn pp-btn-big pp-btn-main" type="button" data-act="next" aria-label="Next picture">${CONTROL_ICONS.next}</button>` : ''}
        </div>`,
      toMap
    );
    card.classList.add('pp-end');

    const stopPicture = playFramed(card.querySelector('canvas')!, picture, result.stars === 3 ? 'gold' : 'wood', getTheme() === 'dark', calm);
    const releaseFocus = closeCard;
    closeCard = () => {
      releaseFocus?.();
      stopPicture();
    };

    const scoreNumEl = card.querySelector<HTMLElement>('.pp-end-score')!;
    const startMs = performance.now();
    const countUp = (now: number) => {
      const frac = calm ? 1 : Math.min(1, (now - startMs) / 900);
      scoreNumEl.textContent = String(Math.round(result.total * (1 - Math.pow(1 - frac, 3))));
      if (frac < 1 && !unmounted) victoryRafId = requestAnimationFrame(countUp);
    };
    victoryRafId = requestAnimationFrame(countUp);

    card.querySelector<HTMLButtonElement>('[data-act="equip"]')?.addEventListener('click', (e) => {
      if (!gift) return;
      appStore.setPixelPalsEffect(profileId, gift.id);
      audioManager.playColorClear();
      (e.currentTarget as HTMLElement).setAttribute('aria-pressed', 'true');
    });
    card.querySelector('[data-act="map"]')!.addEventListener('click', toMap);
    card.querySelector('[data-act="replay"]')!.addEventListener('click', leave(onReplay));
    card.querySelector('[data-act="next"]')?.addEventListener('click', leave(() => onNextLevel(levelId + 1)));
  };

  // ---- Pause ----
  const resume = () => {
    if (!paused) return;
    paused = false;
    lastFrameMs = performance.now();
    closeCard?.();
    closeCard = null;
    layerEl.innerHTML = '';
    pauseBtn.focus({ preventScroll: true });
  };

  const pause = () => {
    paused = true;
    tool = null;
    saveSnapshotNow();
    const card = openCard(
      'Paused',
      `
        <canvas class="pp-pause-picture" width="360" height="360" aria-hidden="true"></canvas>
        <div class="pp-actions">
          <button class="pp-btn pp-btn-big" type="button" data-act="map" aria-label="Back to pictures">${CONTROL_ICONS.home}</button>
          <button class="pp-btn pp-btn-big" type="button" data-act="restart" aria-label="Start again">${CONTROL_ICONS.replay}</button>
          <button class="pp-btn pp-btn-big pp-btn-main" type="button" data-act="resume" aria-label="Go on">${CONTROL_ICONS.play}</button>
        </div>`,
      leave(resume)
    );
    paintFramed(card.querySelector('canvas')!, picture, {
      showing: state.mysteryRevealed ? 'sketch' : 'mystery',
      frame: level.isBoss ? 'gold' : 'wood',
      dark: getTheme() === 'dark',
      progress: exportSnapshot(state),
    });
    card.querySelector('[data-act="resume"]')!.addEventListener('click', leave(resume));
    card.querySelector('[data-act="restart"]')!.addEventListener(
      'click',
      leave(() => {
        appStore.clearPixelPalsSnapshot(profileId, levelId);
        onReplay();
      })
    );
    card.querySelector('[data-act="map"]')!.addEventListener(
      'click',
      leave(() => {
        saveSnapshotNow();
        onBackToMap(level.worldId);
      })
    );
  };

  // ---- HUD buttons ----
  pauseBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    if (state.phase === 'complete' || state.paintedCount === 0) {
      onBackToMap(level.worldId);
      return;
    }
    pause();
  });

  powerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.unlock();
      if (paused || state.phase !== 'playing') return;
      const slot = Number(btn.dataset.slot);
      const evs = tapPowerUpSlot(state, slot);
      if (evs.length > 0) processEvents(evs);
    });
  });

  const useMagnifier = () => {
    if (!triggerMagnifier(state)) return;
    audioManager.playHintSparkle();
    updateHud();
  };

  hintBtn.addEventListener('click', () => {
    audioManager.unlock();
    if (paused || state.phase !== 'playing') return;
    useMagnifier();
  });

  brushBtn.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenBrushes();
  });

  musicBtn.addEventListener('click', () => {
    audioManager.unlock();
    appStore.setPixelPalsWorldMusic(!appStore.getState().pixelPalsWorldMusic);
    audioManager.playTap();
  });

  // ---- Canvas Pointer Controls (Tap + Drag Sweep with Bresenham Interpolation) ----
  const paintLine = (x0: number, y0: number, x1: number, y1: number) => {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = x0;
    let cy = y0;
    while (true) {
      if (state.phase !== 'playing') break;
      const evs = interactCell(state, cx, cy, 'drag');
      if (evs.length > 0) processEvents(evs);
      if (cx === x1 && cy === y1) break;
      const e2 = err * 2;
      if (e2 > -dy) {
        err -= dy;
        cx += sx;
      }
      if (e2 < dx) {
        err += dx;
        cy += sy;
      }
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    audioManager.unlock();
    if (paused) return;

    // Tapping during celebration showcase skips straight to Results Card after 0.6s
    if (state.phase === 'complete' && celebrateTime >= 0.6 && !victoryOverlayShown) {
      showResultsOverlay(getGameResult(state));
      return;
    }

    if (state.phase !== 'playing') return;
    const cell = renderer.clientToCell(e.clientX, e.clientY);
    if (!cell) return;

    const hadArmed = state.armedPowerUp !== null;
    const evs = interactCell(state, cell.x, cell.y, 'tap');
    if (evs.length > 0) processEvents(evs);

    if (!hadArmed && state.phase === 'playing') {
      activePointerId = e.pointerId;
      lastDragCell = cell;
      tool = { id: activeTool(), ...renderer.toLocal(e.clientX, e.clientY) };
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId || paused || state.phase !== 'playing') return;
    e.preventDefault();
    if (tool) Object.assign(tool, renderer.toLocal(e.clientX, e.clientY));
    const cell = renderer.clientToCell(e.clientX, e.clientY);
    if (!cell) return;
    if (lastDragCell && (cell.x !== lastDragCell.x || cell.y !== lastDragCell.y)) {
      paintLine(lastDragCell.x, lastDragCell.y, cell.x, cell.y);
      lastDragCell = cell;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (activePointerId !== e.pointerId) return;
    activePointerId = null;
    lastDragCell = null;
    tool = null;
    noteStep = 0;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // Desktop keyboard convenience (1-9, 0 for color 10, H for hint, Esc for pause)
  const onKeyDown = (e: KeyboardEvent) => {
    if (paused || state.phase !== 'playing') return;
    if (e.key === 'Escape') {
      pause();
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      useMagnifier();
      return;
    }
    if (e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      if (selectColor(state, idx)) {
        nextPot = null;
        audioManager.playTap();
        updateHud();
      }
    } else if (e.key === '0' && selectColor(state, 9)) {
      nextPot = null;
      audioManager.playTap();
      updateHud();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const unsubStore = appStore.subscribe(syncStore);

  // ---- Main 60fps Loop ----
  let hintShown = false;
  const loop = (nowMs: number) => {
    if (unmounted) return;
    const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;

    if (!paused) {
      elapsedAnimTime += dt;
      if (state.phase === 'playing') {
        stepGame(state, dt);
      } else if (celebrateTime >= 0) {
        celebrateTime += dt;
      }
      renderer.stepAnimations(dt);
      effects.update(dt);
    }

    // Smoothly count live score up
    const targetScore = liveScore(state);
    if (displayedScore < targetScore) {
      const step = Math.max(1, Math.ceil((targetScore - displayedScore) * 0.25));
      displayedScore = Math.min(targetScore, displayedScore + step);
      scoreValEl.textContent = String(displayedScore);
    }

    const appState = appStore.getState();
    const hintOn = isHintActive(state, appState.pixelPalsAutoHint);
    if (hintOn !== hintShown) {
      hintShown = hintOn;
      hintBtn.classList.toggle('is-calling', hintOn);
    }

    renderer.render(state, effects, {
      hintTint: appState.pixelPalsHintTint,
      hintActive: hintOn,
      time: elapsedAnimTime,
      celebrateTime,
      tool,
    });

    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return () => {
    unmounted = true;
    saveSnapshotNow();
    cancelAnimationFrame(rafId);
    cancelAnimationFrame(victoryRafId);
    if (resultsDelayTimer !== null) window.clearTimeout(resultsDelayTimer);
    if (snapshotTimer !== null) window.clearTimeout(snapshotTimer);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    unsubStore();
    unsubTheme();
    closeCard?.();
    effects.release();
    renderer.release();
  };
}
