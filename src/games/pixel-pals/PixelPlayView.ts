import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import { ICONS, renderAvatarSvg } from '../../ui/icons';
import {
  PixelEffectSystem,
  getBossUnlockEffect,
  getPaintEffectDef,
  type PaintEffectId,
} from './effects';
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
import { TOTAL_PIXEL_LEVELS, TWIST_BADGES, getLevel, getWorldTheme } from './levels';
import { luminance, parsePicture } from './parser';
import { getPicture } from './pictures';
import { PixelBoardRenderer, drawPictureThumbnail } from './renderer';
import { COMBO_METER_TARGET, comboMultiplier, liveScore } from './scoring';
import type { PixelEvent, PixelGameState, PowerUpKind, WorldId } from './types';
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

const POWERUP_ICONS: Record<PowerUpKind, string> = {
  bucket: '🪣',
  row: '➖',
  bomb: '💥',
  rainbow: '🌈',
};

function formatTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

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
  const theme = getWorldTheme(level.worldId);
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

  const effects = new PixelEffectSystem();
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

  // Displayed score smoothly eases toward liveScore(state)
  let displayedScore = liveScore(state);
  let lastNoteMs = 0;
  let noteStep = 0;
  let wigglingSwatch: number | null = null;

  // Pointer drag state
  let activePointerId: number | null = null;
  let lastDragCell: { x: number; y: number } | null = null;

  const isGradient = level.twists.includes('gradient');

  container.innerHTML = `
    <div
      class="screen pp-play-screen ${level.worldId === 6 ? 'dark' : ''}"
      style="--w-accent: ${theme.accent}; --w-grad: ${theme.gradient};"
    >
      <div class="pp-hud-bar">
        <div class="pp-hud-left">
          <button class="icon-btn pp-hud-back" type="button" aria-label="Pause or Back">
            ${ICONS.back}
          </button>

          <div class="pp-score-pill">
            <span class="pp-score-star">⭐</span>
            <span class="pp-score-val">${displayedScore}</span>
          </div>

          <div class="pp-combo-pill">
            <span class="pp-combo-mult">x1</span>
            <div class="pp-combo-track">
              <div class="pp-combo-fill" style="width: 0%"></div>
            </div>
          </div>

          <div class="pp-twist-pill"></div>
        </div>

        <div class="pp-hud-right">
          <div class="pp-power-slots">
            <button class="pp-power-slot empty" data-slot="0" type="button" aria-label="Power-Up 1"></button>
            <button class="pp-power-slot empty" data-slot="1" type="button" aria-label="Power-Up 2"></button>
          </div>
          <button class="icon-btn pp-btn-hint" type="button" aria-label="Hint">🔍</button>
          <button class="icon-btn pp-btn-brush" type="button" aria-label="Paint Brush">🖌️</button>
          <button class="icon-btn pp-btn-music ${appStore.getState().pixelPalsWorldMusic ? 'active' : ''}" type="button" aria-label="Toggle Music">
            ${appStore.getState().pixelPalsWorldMusic ? '🎵' : '🔇'}
          </button>
        </div>
      </div>

      <div class="pp-play-main">
        <div class="pp-canvas-wrap">
          <canvas class="pp-play-canvas"></canvas>
          <div class="pp-hero-dancer hidden" aria-hidden="true">
            ${renderAvatarSvg(profileId)}
          </div>
        </div>

        <div class="pp-palette-panel ${state.palette.length > 6 ? 'many-colors' : ''}">
          ${isGradient ? '<div class="pp-gradient-tag">🌈</div>' : ''}
          <div class="pp-swatch-list"></div>
        </div>
      </div>

      <div class="pp-pause-layer hidden">
        <div class="pp-pause-card">
          <div class="pp-pause-icon">🎨</div>
          <div class="pp-pause-actions">
            <button class="pp-pause-btn primary pp-resume-btn" type="button" aria-label="Resume">
              ${ICONS.play}
            </button>
            <button class="pp-pause-btn pp-restart-btn" type="button" aria-label="Restart">
              ${ICONS.replay}
            </button>
            <button class="pp-pause-btn map pp-leave-btn" type="button" aria-label="Back to Gallery">
              ${ICONS.home}
            </button>
          </div>
        </div>
      </div>

      <div class="pp-victory-layer hidden"></div>
    </div>
  `;

  const canvasWrap = container.querySelector<HTMLDivElement>('.pp-canvas-wrap')!;
  const canvas = container.querySelector<HTMLCanvasElement>('.pp-play-canvas')!;
  const scoreValEl = container.querySelector<HTMLSpanElement>('.pp-score-val')!;
  const scorePillEl = container.querySelector<HTMLDivElement>('.pp-score-pill')!;
  const comboMultEl = container.querySelector<HTMLSpanElement>('.pp-combo-mult')!;
  const comboFillEl = container.querySelector<HTMLDivElement>('.pp-combo-fill')!;
  const comboPillEl = container.querySelector<HTMLDivElement>('.pp-combo-pill')!;
  const twistPillEl = container.querySelector<HTMLDivElement>('.pp-twist-pill')!;
  const swatchListEl = container.querySelector<HTMLDivElement>('.pp-swatch-list')!;
  const palettePanelEl = container.querySelector<HTMLDivElement>('.pp-palette-panel')!;
  const hintBtn = container.querySelector<HTMLButtonElement>('.pp-btn-hint')!;
  const musicBtn = container.querySelector<HTMLButtonElement>('.pp-btn-music')!;
  const pauseLayer = container.querySelector<HTMLDivElement>('.pp-pause-layer')!;
  const victoryLayer = container.querySelector<HTMLDivElement>('.pp-victory-layer')!;
  const heroDancerEl = container.querySelector<HTMLDivElement>('.pp-hero-dancer')!;
  const powerSlotBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('.pp-power-slot'));

  const renderer = new PixelBoardRenderer(canvas);
  const handleResize = () => {
    const rect = canvasWrap.getBoundingClientRect();
    renderer.resize(rect.width || window.innerWidth, rect.height || window.innerHeight * 0.7);
  };
  handleResize();
  window.addEventListener('resize', handleResize);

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

  // ---- HUD & Swatch Rendering ----
  const buildSwatches = () => {
    palettePanelEl.classList.toggle('many-colors', state.stageColors.length > 6);
    swatchListEl.innerHTML = state.stageColors
      .map((colorIdx) => {
        const entry = state.palette[colorIdx];
        const darkText = luminance(entry.hex) > 0.56;
        return `
          <button
            class="pp-swatch"
            type="button"
            data-color="${colorIdx}"
            style="--sw-hex: ${entry.hex}; --sw-ink: ${darkText ? '#1E293B' : '#FFFFFF'};"
            aria-label="Color ${entry.number}"
          >
            <svg class="pp-swatch-ring" viewBox="0 0 56 56" aria-hidden="true">
              <circle class="pp-ring-bg" cx="28" cy="28" r="24" />
              <circle class="pp-ring-fg" cx="28" cy="28" r="24" />
            </svg>
            <span class="pp-swatch-disk">${entry.number}</span>
            <span class="pp-swatch-check">✓</span>
          </button>
        `;
      })
      .join('');

    swatchListEl.querySelectorAll<HTMLButtonElement>('.pp-swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.unlock();
        const cIdx = Number(btn.dataset.color);
        if (selectColor(state, cIdx)) {
          wigglingSwatch = null;
          audioManager.playTap();
          updateHud();
        }
      });
    });

    // Resize canvas after palette layout updates (e.g. stage 1 -> stage 2)
    requestAnimationFrame(handleResize);
  };

  const RING_CIRC = 2 * Math.PI * 24;

  const updateHud = () => {
    // Combo badge & fill bar
    const mult = comboMultiplier(state.streak);
    comboMultEl.textContent = `x${mult}`;
    comboPillEl.dataset.tier = String(mult);
    const meterPct = Math.min(100, Math.round((state.comboMeter / COMBO_METER_TARGET) * 100));
    comboFillEl.style.width = `${meterPct}%`;

    // Twist status pill
    const parts: string[] = [];
    if (level.isBoss) parts.push('👾');
    if (state.sparkleCells.size > 0) {
      parts.push(`🌟 ${state.sparkleFound.size}/${state.sparkleCells.size}`);
    }
    if (state.mystery && !state.mysteryRevealed) {
      const pct = Math.min(99, Math.round((state.paintedCount / Math.max(1, state.totalCells)) * 100));
      parts.push(`🔮 ${pct}%`);
    } else if (state.mystery) {
      parts.push('🔮 ✨');
    }
    if (state.mirror) parts.push('🪞');
    if (state.hasLayer) parts.push(`🧩 ${state.stage}/2`);
    if (isGradient) parts.push('🌈');
    if (parts.length === 0) {
      const pct = Math.round((state.paintedCount / Math.max(1, state.totalCells)) * 100);
      parts.push(`${TWIST_BADGES.classic} ${pct}%`);
    }
    twistPillEl.textContent = parts.join(' · ');

    // Power-up slots
    powerSlotBtns.forEach((btn, idx) => {
      const kind = state.powerUps[idx] ?? null;
      btn.classList.toggle('empty', !kind);
      btn.classList.toggle('armed', state.armedPowerUp === idx);
      btn.textContent = kind ? POWERUP_ICONS[kind] : '';
      btn.disabled = !kind || state.phase !== 'playing';
    });

    // Swatch states & progress rings
    swatchListEl.querySelectorAll<HTMLButtonElement>('.pp-swatch').forEach((btn) => {
      const cIdx = Number(btn.dataset.color);
      const rem = state.remaining[cIdx] ?? 0;
      const tot = Math.max(1, stageTotals[cIdx] ?? 1);
      const done = rem === 0;
      const selected = state.selectedColor === cIdx;

      btn.classList.toggle('selected', selected);
      btn.classList.toggle('done', done);
      btn.classList.toggle('wiggle-next', wigglingSwatch === cIdx && !done);

      const fg = btn.querySelector<SVGCircleElement>('.pp-ring-fg');
      if (fg) {
        const paintedFrac = (tot - rem) / tot;
        fg.style.strokeDasharray = `${RING_CIRC}`;
        fg.style.strokeDashoffset = `${RING_CIRC * (1 - paintedFrac)}`;
      }
    });

    // Hint glow when idle
    const autoHint = appStore.getState().pixelPalsAutoHint;
    hintBtn.classList.toggle('glow', isHintActive(state, autoHint));
  };

  buildSwatches();
  updateHud();

  // ---- Event Handling (Audio + Visual FX) ----
  const processEvents = (events: PixelEvent[]) => {
    const effectId = appStore.getProfile(profileId).pixelPals.selectedEffectId as PaintEffectId;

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
          scorePillEl.classList.remove('pop');
          void scorePillEl.offsetWidth;
          scorePillEl.classList.add('pop');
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
          effects.spawnCallout(cx, cy, '+50 🎨', '#2563EB');
          // Wiggle next available swatch so kids never wonder what to tap next!
          if (state.selectedColor === ev.colorIndex) {
            const next = nextAvailableColor(state);
            wigglingSwatch = next;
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
          effects.spawnCallout(cx, cy, `COMBO x${ev.multiplier}! 🔥`, '#E85D04');
          break;
        }
        case 'powerup_gain': {
          audioManager.playPowerUpGet();
          const cx = renderer.boardX + renderer.boardW * 0.5;
          const cy = renderer.boardY + renderer.boardH * 0.25;
          effects.spawnCallout(cx, cy, `${POWERUP_ICONS[ev.kind]} +1!`, '#9333EA');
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
            '✨ REVEAL! ✨',
            '#7C3AED'
          );
          break;
        }
        case 'stage_complete': {
          audioManager.playRevealWhoosh();
          renderer.triggerStageFlash();
          effects.triggerShimmer();
          stageTotals = computeStageTotals();
          wigglingSwatch = null;
          buildSwatches();
          effects.spawnCallout(
            renderer.boardX + renderer.boardW * 0.5,
            renderer.boardY + renderer.boardH * 0.45,
            '🧩 STAGE 2!',
            '#D97706'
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
    if (snapshotTimer !== null) {
      window.clearTimeout(snapshotTimer);
      snapshotTimer = null;
    }

    const result = getGameResult(state);
    const bossEffect = level.isBoss ? getBossUnlockEffect(level.worldId) : null;
    const record = appStore.recordPixelPalsRun(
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

    heroDancerEl.classList.remove('hidden');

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
      showResultsOverlay(result, record);
    }, 2050);
  };

  const showResultsOverlay = (
    result: ReturnType<typeof getGameResult>,
    record: ReturnType<typeof appStore.recordPixelPalsRun>
  ) => {
    if (victoryOverlayShown || unmounted) return;
    victoryOverlayShown = true;
    if (resultsDelayTimer !== null) {
      window.clearTimeout(resultsDelayTimer);
      resultsDelayTimer = null;
    }

    const unlockedEffect = record.unlockedEffectId
      ? getPaintEffectDef(record.unlockedEffectId)
      : null;
    const hasNext = levelId < TOTAL_PIXEL_LEVELS;

    // Star drops "ding-ding-DING!"
    for (let i = 0; i < result.stars; i++) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playStarDing(i);
      }, 260 + i * 290);
    }
    if (unlockedEffect) {
      window.setTimeout(() => {
        if (!unmounted) audioManager.playCapsulePop();
      }, 1150);
    }

    victoryLayer.classList.remove('hidden');
    victoryLayer.innerHTML = `
      <div class="pp-victory-card ${result.stars === 3 ? 'gold-card' : ''}">
        <div class="pp-victory-stage">
          <canvas class="pp-victory-canvas" width="210" height="210"></canvas>
          <div class="pp-victory-hero-badge">${renderAvatarSvg(profileId)}</div>
        </div>

        <div class="pp-victory-stars">
          ${[1, 2, 3]
            .map(
              (n) =>
                `<span class="pp-v-star ${n <= result.stars ? 'earned' : ''}" style="--star-delay: ${
                  0.22 + (n - 1) * 0.28
                }s;">${n <= result.stars ? ICONS.starFilled : ICONS.starEmpty}</span>`
            )
            .join('')}
        </div>

        <div class="pp-victory-score-row">
          <div class="pp-v-stat main">
            <span class="pp-v-stat-icon">🏆</span>
            <span class="pp-v-score-num">0</span>
            ${record.isNewBestScore ? '<span class="pp-new-badge">NEW!</span>' : ''}
          </div>
          <div class="pp-v-stat">
            <span class="pp-v-stat-icon">⏱</span>
            <span>${formatTime(result.elapsed)}</span>
            ${record.isNewBestTime ? '<span class="pp-new-badge fast">⚡</span>' : ''}
          </div>
        </div>

        ${
          unlockedEffect
            ? `
              <div class="pp-brush-gift-box">
                <span class="pp-gift-emoji">${unlockedEffect.emoji}</span>
                <span class="pp-gift-sparkles">🖌️ ✨</span>
                <button class="pp-equip-gift-btn" type="button" data-effect="${unlockedEffect.id}">
                  <span>✓</span>
                </button>
              </div>
            `
            : ''
        }

        <div class="pp-victory-actions">
          <button class="pp-vic-btn map" type="button" aria-label="Back to World">
            ${ICONS.home}
          </button>
          <button class="pp-vic-btn replay" type="button" aria-label="Replay">
            ${ICONS.replay}
          </button>
          ${
            hasNext
              ? `<button class="pp-vic-btn primary next" type="button" aria-label="Next Picture">
                  ${ICONS.next}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    // Animate score counting up + live pixel picture inside the results card!
    const scoreNumEl = victoryLayer.querySelector<HTMLSpanElement>('.pp-v-score-num');
    const vCanvas = victoryLayer.querySelector<HTMLCanvasElement>('.pp-victory-canvas');
    const vCtx = vCanvas?.getContext('2d');
    const startMs = performance.now();

    const tickVictory = (now: number) => {
      if (unmounted) return;
      const elapsed = (now - startMs) * 0.001;
      if (scoreNumEl) {
        const frac = Math.min(1, elapsed / 0.9);
        const eased = 1 - Math.pow(1 - frac, 3);
        scoreNumEl.textContent = String(Math.round(result.total * eased));
      }
      if (vCanvas && vCtx) {
        drawPictureThumbnail(vCtx, picture, vCanvas.width, vCanvas.height, {
          aliveTime: elapsed,
        });
      }
      victoryRafId = requestAnimationFrame(tickVictory);
    };
    victoryRafId = requestAnimationFrame(tickVictory);

    victoryLayer.querySelector<HTMLButtonElement>('.pp-equip-gift-btn')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      const eff = btn.dataset.effect;
      if (!eff) return;
      appStore.setPixelPalsEffect(profileId, eff);
      audioManager.playColorClear();
      btn.classList.add('equipped');
    });

    victoryLayer.querySelector('.pp-vic-btn.map')?.addEventListener('click', () => {
      audioManager.playTap();
      onBackToMap(level.worldId);
    });
    victoryLayer.querySelector('.pp-vic-btn.replay')?.addEventListener('click', () => {
      audioManager.playTap();
      onReplay();
    });
    victoryLayer.querySelector('.pp-vic-btn.next')?.addEventListener('click', () => {
      audioManager.playTap();
      onNextLevel(levelId + 1);
    });
  };

  // ---- HUD Button Wiring ----
  container.querySelector('.pp-hud-back')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    if (state.phase === 'complete' || state.paintedCount === 0) {
      onBackToMap(level.worldId);
      return;
    }
    paused = true;
    saveSnapshotNow();
    pauseLayer.classList.remove('hidden');
  });

  pauseLayer.querySelector('.pp-resume-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    paused = false;
    lastFrameMs = performance.now();
    pauseLayer.classList.add('hidden');
  });

  pauseLayer.querySelector('.pp-restart-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    appStore.clearPixelPalsSnapshot(profileId, levelId);
    onReplay();
  });

  pauseLayer.querySelector('.pp-leave-btn')?.addEventListener('click', () => {
    audioManager.playTap();
    saveSnapshotNow();
    onBackToMap(level.worldId);
  });

  powerSlotBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.unlock();
      if (paused || state.phase !== 'playing') return;
      const slot = Number(btn.dataset.slot);
      const evs = tapPowerUpSlot(state, slot);
      if (evs.length > 0) processEvents(evs);
    });
  });

  hintBtn.addEventListener('click', () => {
    audioManager.unlock();
    if (paused || state.phase !== 'playing') return;
    if (triggerMagnifier(state)) {
      audioManager.playHintSparkle();
      updateHud();
    }
  });

  container.querySelector('.pp-btn-brush')?.addEventListener('click', () => {
    audioManager.unlock();
    audioManager.playTap();
    onOpenBrushes();
  });

  musicBtn.addEventListener('click', () => {
    audioManager.unlock();
    const next = !appStore.getState().pixelPalsWorldMusic;
    appStore.setPixelPalsWorldMusic(next);
    pixelWorldMusic.setEnabled(next);
    musicBtn.classList.toggle('active', next);
    musicBtn.textContent = next ? '🎵' : '🔇';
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
      const result = getGameResult(state);
      const prog = appStore.getProfile(profileId).pixelPals;
      showResultsOverlay(result, {
        isNewBestScore: prog.bestScoreByLevel[levelId] === result.total,
        isNewBestTime: false,
        isFirstClear: false,
        unlockedNextLevel: false,
        unlockedEffectId: null,
      });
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
    noteStep = 0;
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  // Desktop keyboard convenience (1-9, 0 for color 10, H for hint, Esc for pause)
  const onKeyDown = (e: KeyboardEvent) => {
    if (state.phase !== 'playing') return;
    if (e.key === 'Escape') {
      paused = !paused;
      pauseLayer.classList.toggle('hidden', !paused);
      if (paused) saveSnapshotNow();
      return;
    }
    if (paused) return;
    if (e.key === 'h' || e.key === 'H') {
      if (triggerMagnifier(state)) {
        audioManager.playHintSparkle();
        updateHud();
      }
      return;
    }
    if (e.key >= '1' && e.key <= '9') {
      const idx = Number(e.key) - 1;
      if (selectColor(state, idx)) {
        wigglingSwatch = null;
        audioManager.playTap();
        updateHud();
      }
    } else if (e.key === '0' && selectColor(state, 9)) {
      wigglingSwatch = null;
      audioManager.playTap();
      updateHud();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  const unsubStore = appStore.subscribe((next) => {
    pixelWorldMusic.setEnabled(next.pixelPalsWorldMusic);
    musicBtn.classList.toggle('active', next.pixelPalsWorldMusic);
    musicBtn.textContent = next.pixelPalsWorldMusic ? '🎵' : '🔇';
  });

  // ---- Main 60fps Loop ----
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
    hintBtn.classList.toggle('glow', hintOn);

    renderer.render(state, effects, {
      hintTint: appState.pixelPalsHintTint,
      hintActive: hintOn,
      time: elapsedAnimTime,
      celebrateTime,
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
  };
}
