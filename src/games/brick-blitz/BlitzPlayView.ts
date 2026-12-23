import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { BrickBlitzMode, ProfileId } from '../../core/types';
import { BrickBlitzAudio } from './audio';
import type { BlitzStartConfig } from './BlitzMenuView';
import { getBallTrail, getPaddleSkin } from './cosmetics';
import { BrickBlitzEngine } from './engine';
import { BLITZ_ICONS, renderOrbGlyphSvg, renderSegmentCrestSvg } from './icons';
import { getLevelBySegment } from './levels';
import { BrickBlitzMusic } from './music';
import { BrickBlitzRenderer } from './renderer';
import { getSegmentDef } from './segments';
import { getSegmentTheme } from './themes';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  LEVELS_PER_SEGMENT,
  TOTAL_SEGMENTS,
  type BlitzGameOverSummary,
  type BlitzLevelClearSummary,
  type BlitzRuntimeSnapshot,
  type LevelBlueprint,
  type OrbKind,
  type VictoryAnimState,
} from './types';

export interface BlitzPlayOptions {
  container: HTMLElement;
  profileId: ProfileId;
  startConfig: BlitzStartConfig;
  onBackToMenu: () => void;
  onOpenParentGate: () => void;
}

export interface BlitzPlayHandle {
  unmount: () => void;
  refresh: () => void;
}

const EMPTY_AIM_POINTS: ReadonlyArray<{ x: number; y: number }> = [];
const OVERCHARGE_LABELS = ['Standard', 'Gold 2x', 'Solar 3x', 'Nova 5x'] as const;

interface ActiveBuffItem {
  kind: OrbKind;
  label: string;
  sec: number;
  isDebuff?: boolean;
}

function formatScore(n: number): string {
  return Math.max(0, Math.floor(n)).toLocaleString('en-US');
}

function formatTime(sec: number): string {
  const clean = Math.max(0, Math.floor(sec));
  const m = Math.floor(clean / 60);
  const s = clean % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function renderHeartsHtml(hearts: number, maxHearts: number): string {
  let html = '';
  for (let i = 0; i < maxHearts; i++) {
    const filled = i < hearts;
    html += `<span class="bb-heart-icon ${filled ? 'is-full' : 'is-empty'}">${
      filled ? BLITZ_ICONS.heartFull : BLITZ_ICONS.heartEmpty
    }</span>`;
  }
  return html;
}

function renderStarsHtml(starsEarned: number): string {
  let html = '';
  for (let i = 0; i < 3; i++) {
    const lit = i < starsEarned;
    html += `<span class="bb-modal-star ${lit ? 'is-lit' : 'is-dim'}">${
      lit ? BLITZ_ICONS.starFull : BLITZ_ICONS.starEmpty
    }</span>`;
  }
  return html;
}

function collectActiveBuffs(snap: BlitzRuntimeSnapshot): ActiveBuffItem[] {
  const list: ActiveBuffItem[] = [];
  if (snap.wideSec > 0.05) list.push({ kind: 'wide', label: 'Wide', sec: snap.wideSec });
  if (snap.fireSec > 0.05) list.push({ kind: 'fire', label: 'Fire', sec: snap.fireSec });
  if (snap.laserSec > 0.05) list.push({ kind: 'laser', label: 'Laser', sec: snap.laserSec });
  if (snap.megaSec > 0.05) list.push({ kind: 'mega', label: 'Mega', sec: snap.megaSec });
  if (snap.shrinkSec > 0.05) {
    list.push({ kind: 'shrink', label: 'Shrink', sec: snap.shrinkSec, isDebuff: true });
  }
  if (snap.fastSec > 0.05) {
    list.push({ kind: 'fast', label: 'Fast', sec: snap.fastSec, isDebuff: true });
  }
  return list;
}

function buildBuffSignature(buffs: readonly ActiveBuffItem[]): string {
  if (buffs.length === 0) return '';
  let sig = '';
  for (let i = 0; i < buffs.length; i++) {
    sig += `${buffs[i].kind}:${Math.ceil(buffs[i].sec)}|`;
  }
  return sig;
}

function renderBuffsHtml(buffs: readonly ActiveBuffItem[]): string {
  if (buffs.length === 0) {
    return '';
  }
  return buffs
    .map(
      (b) => `
      <span class="bb-buff-chip ${b.isDebuff ? 'is-debuff' : ''}">
        <span class="bb-buff-glyph">${renderOrbGlyphSvg(b.kind)}</span>
        <span class="bb-buff-text">${Math.ceil(b.sec)}s</span>
      </span>
    `
    )
    .join('');
}

const MINI_BALL_ICON = `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="currentColor"/></svg>`;

const SLIDE_ARROWS_LEFT = `<svg viewBox="0 0 16 16" aria-hidden="true"><polyline points="11,3 5,8 11,13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;

const SLIDE_ARROWS_RIGHT = `<svg viewBox="0 0 16 16" aria-hidden="true"><polyline points="5,3 11,8 5,13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>`;

export function mountBlitzPlayView(opts: BlitzPlayOptions): BlitzPlayHandle {
  const { container, profileId, startConfig, onBackToMenu, onOpenParentGate } = opts;

  const mode: BrickBlitzMode = startConfig.mode;
  let currentLevel: LevelBlueprint = getLevelBySegment(
    startConfig.segmentIndex,
    startConfig.levelInSegment
  );

  // Anti-cheat enforcement: entering live gameplay immediately clears any saved checkpoint
  appStore.clearBrickBlitzCheckpoint(profileId);

  const initState = appStore.getState();
  const initBb = initState.profiles[profileId].brickBlitz;
  const initSettings = initState.brickBlitzSettings;
  const cp = startConfig.fromCheckpoint;

  const engine = new BrickBlitzEngine({
    mode,
    level: currentLevel,
    settings: initSettings,
    hearts: cp?.hearts,
    score: cp?.score ?? 0,
    streak: cp?.streak ?? 0,
    launchBalls: cp?.nextLaunchBalls ?? 1,
    bricksBrokenInRun: cp?.bricksBrokenInRun ?? 0,
    peakBallsInRun: cp?.peakBallsInRun ?? 0,
    levelsClearedInRun: cp?.levelsClearedInRun ?? 0,
  });

  const audio = new BrickBlitzAudio();
  const music = new BrickBlitzMusic();

  let unmounted = false;
  let paused = false;
  let activeOverlay: 'none' | 'pause' | 'victory' | 'gameover' = 'none';
  let overlayReturnFocus: HTMLElement | null = null;
  let victoryAnim: VictoryAnimState | null = null;
  let handledClearLevelId = -1;
  let handledGameOver = false;

  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = Boolean(reducedMotionQuery?.matches);

  // Build 3-state responsive shell ONCE (zero innerHTML churn during 60fps loop)
  container.innerHTML = `
    <div class="screen bb-screen bb-play-screen">
      <!-- Compact & Mid-Tablet Top HUD (hidden >= 960px where Left/Right Rails flank canvas) -->
      <header class="bb-mobile-hud" aria-label="Game Status">
        <button type="button" class="bb-icon-btn bb-hud-btn" data-action="pause" aria-label="Pause Game">
          ${BLITZ_ICONS.pause}
        </button>

        <div class="bb-mobile-telemetry">
          <div class="bb-mobile-row-top">
            <span class="bb-mobile-crest" data-el="mobile-crest"></span>
            <strong class="bb-mobile-lvl" data-el="mobile-lvl"></strong>
            <span class="bb-mobile-twist" data-el="mobile-twist"></span>
          </div>
          <div class="bb-mobile-row-bot">
            <span class="bb-hearts-row" data-el="mobile-hearts" aria-label="Hearts"></span>
            <strong class="bb-mobile-score" data-el="mobile-score">0</strong>
            <span class="bb-mobile-streak" data-el="mobile-streak">x1.0</span>
          </div>
        </div>

        <div class="bb-mobile-actions">
          <button type="button" class="bb-icon-btn bb-hud-btn bb-ff-btn" data-action="toggle-ff" aria-label="Toggle 2x Speed" aria-pressed="false">
            <span class="bb-ff-label">2x</span>
          </button>
          <button type="button" class="bb-icon-btn bb-hud-btn" data-action="toggle-bgm" aria-label="Toggle Music" aria-pressed="true">
            ${BLITZ_ICONS.soundOn}
          </button>
        </div>
      </header>

      <!-- Main 3-Column Wide Arena Shell -->
      <div class="bb-play-grid">
        <!-- Left Telemetry Rail (Desktop / iPad Landscape >= 960px) -->
        <aside class="bb-rail bb-rail-left" aria-label="Arena Telemetry">
          <div class="bb-rail-block bb-rail-segment">
            <div class="bb-rail-crest" data-el="rail-crest"></div>
            <div class="bb-rail-seg-copy">
              <span class="bb-rail-kicker" data-el="rail-seg-num">Segment 1</span>
              <strong class="bb-rail-seg-name" data-el="rail-seg-name">Classic Vaults</strong>
            </div>
          </div>

          <div class="bb-rail-block">
            <span class="bb-rail-kicker" data-el="rail-lvl-num">Level 1 / 10</span>
            <strong class="bb-rail-lvl-title" data-el="rail-lvl-title"></strong>
            <div class="bb-rail-tags">
              <span class="bb-twist-tag" data-el="rail-twist"></span>
              <span class="bb-mood-tag" data-el="rail-mood"></span>
            </div>
          </div>

          <div class="bb-rail-block">
            <div class="bb-rail-metric-row">
              <span class="bb-rail-kicker">Balls</span>
              <strong class="bb-balls-readout" data-el="rail-balls">1</strong>
            </div>
            <div class="bb-overcharge-head">
              <span class="bb-rail-kicker">Power</span>
              <strong class="bb-oc-tier" data-el="rail-oc-tier">1x</strong>
            </div>
            <div class="bb-meter-track">
              <span class="bb-meter-fill" data-el="rail-oc-bar" style="width:0%;"></span>
            </div>
            <div class="bb-homing-flag" data-el="rail-homing" hidden>Homing</div>
          </div>

          <div class="bb-rail-block" data-el="rail-buffs-block" hidden>
            <span class="bb-rail-kicker">Boosts</span>
            <div class="bb-buff-list" data-el="rail-buffs"></div>
          </div>

          <div class="bb-assist-banner" data-el="rail-assist" hidden>
            <span class="bb-inline-icon">${BLITZ_ICONS.kidsAssist}</span>
            <span>Kids Assist</span>
          </div>

          <div class="bb-controls-hint">
            <span>Drag / A D &middot; Space &middot; F &middot; P</span>
          </div>
        </aside>

        <!-- Center Stage: Consistent 360:520 Vertical Canvas -->
        <main class="bb-stage-column">
          <div class="bb-stage-wrap" data-el="stage-wrap">
            <div class="bb-canvas-bezel">
              <canvas class="bb-play-canvas" data-el="canvas" aria-label="Brick Blitz Arena"></canvas>
            </div>
            <div class="bb-overlay-host" data-el="overlay-host" hidden></div>
          </div>
        </main>

        <!-- Right Action Rail (Desktop / iPad Landscape >= 960px) -->
        <aside class="bb-rail bb-rail-right" aria-label="Score and Controls">
          <div class="bb-rail-block">
            <div class="bb-rail-metric-row">
              <span class="bb-rail-kicker" data-el="rail-mode-label">Campaign</span>
            </div>
            <div class="bb-hearts-row bb-hearts-lg" data-el="rail-hearts" aria-label="Hearts"></div>
          </div>

          <div class="bb-rail-block">
            <span class="bb-rail-kicker">Score</span>
            <strong class="bb-score-lg" data-el="rail-score">0</strong>
            <div class="bb-rail-metric-row bb-streak-row">
              <span class="bb-rail-kicker">Streak</span>
              <strong class="bb-accent-text" data-el="rail-streak">x1.0</strong>
            </div>
          </div>

          <div class="bb-rail-block">
            <div class="bb-rail-metric-row">
              <span class="bb-rail-kicker" data-el="rail-progress-label">Bricks</span>
              <strong data-el="rail-progress-pct">0%</strong>
            </div>
            <div class="bb-meter-track">
              <span class="bb-meter-fill bb-progress-bar-fill" data-el="rail-progress-bar" style="width:0%;"></span>
            </div>
          </div>

          <div class="bb-rail-actions">
            <button type="button" class="bb-btn bb-btn-accent bb-launch-btn" data-action="launch">
              <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
              <span data-el="rail-launch-label">Launch</span>
            </button>
            <button type="button" class="bb-btn bb-btn-surface bb-ff-btn" data-action="toggle-ff" aria-pressed="false">
              <span class="bb-inline-icon">${BLITZ_ICONS.fastForward}</span>
              <span data-el="rail-ff-label">1x</span>
            </button>
            <button type="button" class="bb-btn bb-btn-surface" data-action="toggle-bgm" aria-pressed="true">
              <span class="bb-inline-icon" data-el="rail-bgm-icon">${BLITZ_ICONS.soundOn}</span>
              <span data-el="rail-bgm-label">Music</span>
            </button>
            <div class="bb-rail-split-btns">
              <button type="button" class="bb-btn bb-btn-surface" data-action="pause">
                <span class="bb-inline-icon">${BLITZ_ICONS.pause}</span>
                <span>Pause</span>
              </button>
              <button type="button" class="bb-btn bb-btn-ghost" data-action="exit-menu">
                <span class="bb-inline-icon">${BLITZ_ICONS.back}</span>
                <span>Menu</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      <!-- Mobile & Mid-Tablet Bottom Control Deck (hidden >= 960px) -->
      <footer class="bb-mobile-deck" aria-label="Touch Controls and Active Effects">
        <div class="bb-deck-telemetry">
          <span class="bb-deck-balls" aria-label="Active Balls">
            <span class="bb-ball-glyph">${MINI_BALL_ICON}</span>
            <strong data-el="deck-balls">1</strong>
          </span>
          <span class="bb-deck-oc" data-el="deck-oc" hidden></span>
          <div class="bb-deck-buffs" data-el="deck-buffs"></div>
          <button
            type="button"
            class="bb-btn bb-btn-accent bb-deck-launch"
            data-action="launch"
          >
            <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
            <span>Go</span>
          </button>
        </div>

        <div
          class="bb-thumb-pad"
          data-el="thumb-pad"
          role="application"
          aria-label="Slide to aim or steer paddle"
        >
          <span class="bb-thumb-track-line" aria-hidden="true"></span>
          <span class="bb-thumb-arrow is-left" aria-hidden="true">${SLIDE_ARROWS_LEFT}</span>
          <span class="bb-thumb-knob" data-el="thumb-knob" aria-hidden="true"></span>
          <span class="bb-thumb-hint" data-el="thumb-hint">Aim &amp; Release</span>
          <span class="bb-thumb-arrow is-right" aria-hidden="true">${SLIDE_ARROWS_RIGHT}</span>
        </div>
      </footer>
    </div>
  `;

  // Cache DOM references once
  const rootEl = container.querySelector<HTMLElement>('.bb-play-screen')!;
  const stageWrap = container.querySelector<HTMLElement>('[data-el="stage-wrap"]')!;
  const canvas = container.querySelector<HTMLCanvasElement>('[data-el="canvas"]')!;
  const overlayHost = container.querySelector<HTMLElement>('[data-el="overlay-host"]')!;
  const thumbPad = container.querySelector<HTMLElement>('[data-el="thumb-pad"]')!;

  const mobileCrestEl = container.querySelector<HTMLElement>('[data-el="mobile-crest"]')!;
  const mobileLvlEl = container.querySelector<HTMLElement>('[data-el="mobile-lvl"]')!;
  const mobileTwistEl = container.querySelector<HTMLElement>('[data-el="mobile-twist"]')!;
  const mobileHeartsEl = container.querySelector<HTMLElement>('[data-el="mobile-hearts"]')!;
  const mobileScoreEl = container.querySelector<HTMLElement>('[data-el="mobile-score"]')!;
  const mobileStreakEl = container.querySelector<HTMLElement>('[data-el="mobile-streak"]')!;

  const railCrestEl = container.querySelector<HTMLElement>('[data-el="rail-crest"]')!;
  const railSegNumEl = container.querySelector<HTMLElement>('[data-el="rail-seg-num"]')!;
  const railSegNameEl = container.querySelector<HTMLElement>('[data-el="rail-seg-name"]')!;
  const railLvlNumEl = container.querySelector<HTMLElement>('[data-el="rail-lvl-num"]')!;
  const railLvlTitleEl = container.querySelector<HTMLElement>('[data-el="rail-lvl-title"]')!;
  const railTwistEl = container.querySelector<HTMLElement>('[data-el="rail-twist"]')!;
  const railMoodEl = container.querySelector<HTMLElement>('[data-el="rail-mood"]')!;
  const railBallsEl = container.querySelector<HTMLElement>('[data-el="rail-balls"]')!;
  const railOcTierEl = container.querySelector<HTMLElement>('[data-el="rail-oc-tier"]')!;
  const railOcBarEl = container.querySelector<HTMLElement>('[data-el="rail-oc-bar"]')!;
  const railHomingEl = container.querySelector<HTMLElement>('[data-el="rail-homing"]')!;
  const railBuffsBlockEl = container.querySelector<HTMLElement>('[data-el="rail-buffs-block"]')!;
  const railBuffsEl = container.querySelector<HTMLElement>('[data-el="rail-buffs"]')!;
  const railAssistEl = container.querySelector<HTMLElement>('[data-el="rail-assist"]')!;

  const railModeLabelEl = container.querySelector<HTMLElement>('[data-el="rail-mode-label"]')!;
  const railHeartsEl = container.querySelector<HTMLElement>('[data-el="rail-hearts"]')!;
  const railScoreEl = container.querySelector<HTMLElement>('[data-el="rail-score"]')!;
  const railStreakEl = container.querySelector<HTMLElement>('[data-el="rail-streak"]')!;
  const railProgressLabelEl = container.querySelector<HTMLElement>('[data-el="rail-progress-label"]')!;
  const railProgressPctEl = container.querySelector<HTMLElement>('[data-el="rail-progress-pct"]')!;
  const railProgressBarEl = container.querySelector<HTMLElement>('[data-el="rail-progress-bar"]')!;
  const railLaunchLabelEl = container.querySelector<HTMLElement>('[data-el="rail-launch-label"]')!;
  const railFfLabelEl = container.querySelector<HTMLElement>('[data-el="rail-ff-label"]')!;
  const railBgmIconEl = container.querySelector<HTMLElement>('[data-el="rail-bgm-icon"]')!;
  const railBgmLabelEl = container.querySelector<HTMLElement>('[data-el="rail-bgm-label"]')!;

  const deckBallsEl = container.querySelector<HTMLElement>('[data-el="deck-balls"]')!;
  const deckOcEl = container.querySelector<HTMLElement>('[data-el="deck-oc"]')!;
  const deckBuffsEl = container.querySelector<HTMLElement>('[data-el="deck-buffs"]')!;
  const thumbKnobEl = container.querySelector<HTMLElement>('[data-el="thumb-knob"]')!;
  const thumbHintEl = container.querySelector<HTMLElement>('[data-el="thumb-hint"]')!;

  const ffButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-action="toggle-ff"]'));
  const bgmButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-action="toggle-bgm"]'));
  const launchButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-action="launch"]'));
  const pauseButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-action="pause"]'));

  const renderer = new BrickBlitzRenderer(canvas);
  renderer.setCosmetics(initBb.selectedPaddleId, initBb.selectedTrailId);
  renderer.setReducedMotion(reducedMotion);
  renderer.prepareLevel(currentLevel);

  // Cached scalar HUD diff state (prevents DOM writes during 60fps 300-ball swarms)
  let lastScore = -1;
  let lastHearts = -1;
  let lastMaxHearts = -1;
  let lastBalls = -1;
  let lastPhase = '';
  let lastStreakText = '';
  let lastProgressPct = -1;
  let lastProgressLabel = '';
  let lastOcTier = -1;
  let lastOcPctBucket = -1;
  let lastFastForward: boolean | null = null;
  let lastSuggestFf: boolean | null = null;
  let lastHoming: boolean | null = null;
  let lastBuffSig = '__init__';
  let lastKidsAssist: boolean | null = null;
  let lastBgmActive: boolean | null = null;
  let lastKnobPct = -1;

  const syncStaticLevelChrome = (level: LevelBlueprint) => {
    const seg = getSegmentDef(level.segmentIndex);
    const theme = getSegmentTheme(level.segmentIndex);

    rootEl.style.setProperty('--bb-arena-ground', theme.ground);
    rootEl.style.setProperty('--bb-seg-surface', theme.surface);
    rootEl.style.setProperty('--bb-seg-border', theme.border);
    rootEl.style.setProperty('--bb-seg-primary', theme.primary);
    rootEl.style.setProperty('--bb-seg-secondary', theme.secondary);
    rootEl.style.setProperty('--bb-seg-accent', theme.accent);

    const crestSvg = renderSegmentCrestSvg(level.segmentIndex);
    mobileCrestEl.innerHTML = crestSvg;
    railCrestEl.innerHTML = crestSvg;

    mobileLvlEl.textContent = `S${seg.number} · L${level.levelInSegment + 1}`;
    mobileTwistEl.textContent = level.twistTag;

    railSegNumEl.textContent = `Seg ${seg.number}`;
    railSegNameEl.textContent = seg.name;
    railLvlNumEl.textContent = level.isBoss
      ? `Boss ${level.levelInSegment + 1}/${LEVELS_PER_SEGMENT}`
      : `Lv ${level.levelInSegment + 1}/${LEVELS_PER_SEGMENT}`;
    railLvlTitleEl.textContent = level.title;
    railTwistEl.textContent = level.twistTag;
    railMoodEl.textContent = level.ambience.moodLabel;
    railModeLabelEl.textContent = mode === 'ironman' ? 'Ironman' : 'Campaign';
  };

  const syncBgmChrome = () => {
    const state = appStore.getState();
    const bgmActive = state.brickBlitzSettings.bgmEnabled && !state.audio.muted;
    if (bgmActive === lastBgmActive) return;
    lastBgmActive = bgmActive;

    const icon = bgmActive ? BLITZ_ICONS.soundOn : BLITZ_ICONS.soundOff;
    railBgmIconEl.innerHTML = icon;
    railBgmLabelEl.textContent = bgmActive ? 'Music: On' : 'Music: Off';
    for (const btn of bgmButtons) {
      btn.setAttribute('aria-pressed', bgmActive ? 'true' : 'false');
      if (btn.classList.contains('bb-icon-btn')) {
        btn.innerHTML = icon;
        btn.setAttribute('aria-label', bgmActive ? 'Turn Music Off' : 'Turn Music On');
      }
    }
  };

  const syncHud = (snap: BlitzRuntimeSnapshot) => {
    if (snap.score !== lastScore) {
      lastScore = snap.score;
      const formatted = formatScore(snap.score);
      mobileScoreEl.textContent = formatted;
      railScoreEl.textContent = formatted;
    }

    if (snap.hearts !== lastHearts || snap.maxHearts !== lastMaxHearts) {
      lastHearts = snap.hearts;
      lastMaxHearts = snap.maxHearts;
      const html = renderHeartsHtml(snap.hearts, snap.maxHearts);
      mobileHeartsEl.innerHTML = html;
      railHeartsEl.innerHTML = html;
      mobileHeartsEl.setAttribute('aria-label', `${snap.hearts} of ${snap.maxHearts} hearts`);
      railHeartsEl.setAttribute('aria-label', `${snap.hearts} of ${snap.maxHearts} hearts`);
    }

    const activeBalls =
      snap.phase === 'aiming' ? Math.max(1, snap.pendingLaunchBalls) : snap.balls.count;
    if (activeBalls !== lastBalls) {
      lastBalls = activeBalls;
      const bStr = String(activeBalls);
      railBallsEl.textContent = bStr;
      deckBallsEl.textContent = bStr;
    }

    const streakText = `x${snap.streakMultiplier.toFixed(1)}`;
    if (streakText !== lastStreakText) {
      lastStreakText = streakText;
      mobileStreakEl.textContent = streakText;
      railStreakEl.textContent = streakText;
    }

    let pct = 0;
    let progLabel = 'Bricks';
    if (snap.boss && snap.boss.maxHp > 0) {
      progLabel = 'Boss HP';
      pct = Math.round(((snap.boss.maxHp - Math.max(0, snap.boss.hp)) / snap.boss.maxHp) * 100);
    } else if (snap.bricksInitial > 0) {
      pct = Math.round(((snap.bricksInitial - snap.bricksRemaining) / snap.bricksInitial) * 100);
    }
    pct = Math.max(0, Math.min(100, pct));

    if (progLabel !== lastProgressLabel) {
      lastProgressLabel = progLabel;
      railProgressLabelEl.textContent = progLabel;
    }
    if (pct !== lastProgressPct) {
      lastProgressPct = pct;
      railProgressPctEl.textContent = `${pct}%`;
      railProgressBarEl.style.width = `${pct}%`;
    }

    if (snap.overchargeTier !== lastOcTier) {
      lastOcTier = snap.overchargeTier;
      const tierLabel = OVERCHARGE_LABELS[snap.overchargeTier] ?? '1x';
      railOcTierEl.textContent = snap.overchargeTier > 0 ? tierLabel : '1x';
      deckOcEl.textContent = tierLabel;
      deckOcEl.hidden = snap.overchargeTier === 0;
      deckOcEl.classList.toggle('is-overcharged', snap.overchargeTier > 0);
      railOcTierEl.classList.toggle('is-overcharged', snap.overchargeTier > 0);
    }

    const ocBucket = Math.round(snap.overchargeProgress * 50) * 2;
    if (ocBucket !== lastOcPctBucket) {
      lastOcPctBucket = ocBucket;
      railOcBarEl.style.width = `${snap.overchargeTier >= 3 ? 100 : ocBucket}%`;
    }

    if (snap.homingActive !== lastHoming) {
      lastHoming = snap.homingActive;
      railHomingEl.hidden = !snap.homingActive;
    }

    if (snap.fastForward !== lastFastForward || snap.suggestFastForward !== lastSuggestFf) {
      lastFastForward = snap.fastForward;
      lastSuggestFf = snap.suggestFastForward;
      railFfLabelEl.textContent = snap.fastForward ? '2x' : '1x';
      for (const btn of ffButtons) {
        btn.setAttribute('aria-pressed', snap.fastForward ? 'true' : 'false');
        btn.classList.toggle('is-active', snap.fastForward);
        btn.classList.toggle('is-suggested', !snap.fastForward && snap.suggestFastForward);
      }
    }

    if (snap.phase !== lastPhase) {
      lastPhase = snap.phase;
      const isAiming = snap.phase === 'aiming';
      for (const btn of launchButtons) {
        btn.disabled = !isAiming;
        btn.classList.toggle('is-ready', isAiming);
      }
      railLaunchLabelEl.textContent = isAiming
        ? snap.pendingLaunchBalls > 1
          ? `Launch x${snap.pendingLaunchBalls}`
          : 'Launch'
        : 'Playing';
      thumbHintEl.textContent = 'Aim & Release';
      thumbHintEl.hidden = !isAiming;
    }

    const knobPct = Math.round(Math.max(8, Math.min(92, (snap.paddleX / ARENA_WIDTH) * 100)));
    if (knobPct !== lastKnobPct) {
      lastKnobPct = knobPct;
      thumbKnobEl.style.left = `${knobPct}%`;
    }

    const buffs = collectActiveBuffs(snap);
    const buffSig = buildBuffSignature(buffs);
    if (buffSig !== lastBuffSig) {
      lastBuffSig = buffSig;
      railBuffsBlockEl.hidden = buffs.length === 0;
      railBuffsEl.innerHTML = renderBuffsHtml(buffs);
      deckBuffsEl.innerHTML =
        buffs.length > 0
          ? buffs
              .slice(0, 3)
              .map(
                (b) => `
                  <span class="bb-deck-buff ${b.isDebuff ? 'is-debuff' : ''}">
                    <span class="bb-buff-glyph">${renderOrbGlyphSvg(b.kind)}</span>
                    <span>${Math.ceil(b.sec)}s</span>
                  </span>
                `
              )
              .join('')
          : '';
    }

    if (snap.settings.kidsAssist !== lastKidsAssist) {
      lastKidsAssist = snap.settings.kidsAssist;
      railAssistEl.hidden = !snap.settings.kidsAssist;
    }

    syncBgmChrome();
  };

  const resizeCanvas = () => {
    const padX = 12;
    const padY = 12;
    const availW = Math.max(180, stageWrap.clientWidth - padX);
    const availH = Math.max(260, stageWrap.clientHeight - padY);
    const scale = Math.min(availW / ARENA_WIDTH, availH / ARENA_HEIGHT);
    const cssW = Math.max(180, Math.floor(ARENA_WIDTH * scale));
    const cssH = Math.max(260, Math.floor(ARENA_HEIGHT * scale));
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    renderer.resize(cssW, cssH);
  };

  const syncOverlayButtonLocks = () => {
    const locked = activeOverlay === 'victory' || activeOverlay === 'gameover';
    for (const btn of pauseButtons) {
      btn.disabled = locked;
    }
    for (const btn of ffButtons) {
      btn.disabled = locked;
    }
  };

  const hideOverlay = (restoreFocus = false) => {
    const focusTarget = overlayReturnFocus;
    overlayReturnFocus = null;
    activeOverlay = 'none';
    overlayHost.hidden = true;
    overlayHost.innerHTML = '';
    syncOverlayButtonLocks();
    if (restoreFocus) {
      if (focusTarget && document.contains(focusTarget) && focusTarget.offsetParent !== null) {
        focusTarget.focus();
      } else {
        pauseButtons.find((btn) => btn.offsetParent !== null)?.focus();
      }
    }
  };

  const loadIntoLevel = (
    level: LevelBlueprint,
    optsLoad: { launchBalls?: number; resetRun?: boolean }
  ) => {
    currentLevel = level;
    handledClearLevelId = -1;
    handledGameOver = false;
    victoryAnim = null;
    paused = false;
    hideOverlay();

    // Anti-cheat: clear checkpoint immediately as live play begins
    appStore.clearBrickBlitzCheckpoint(profileId);

    engine.setFastForward(false);
    engine.loadLevel(level, optsLoad);
    renderer.prepareLevel(level);
    syncStaticLevelChrome(level);

    const state = appStore.getState();
    music.setContext(level.segmentIndex, level.levelInSegment, level.isBoss, false);
    music.setEnabled(state.brickBlitzSettings.bgmEnabled && !state.audio.muted);

    // Force fresh HUD sync on new level
    lastPhase = '';
    lastProgressPct = -1;
    lastBuffSig = '__reset__';
    syncHud(engine.getSnapshot());
  };

  const openPauseOverlay = (focusSelector = '[data-overlay="resume"]') => {
    if (activeOverlay === 'victory' || activeOverlay === 'gameover') return;
    if (activeOverlay === 'none') {
      overlayReturnFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    paused = true;
    activeOverlay = 'pause';

    const state = appStore.getState();
    const bgmOn = state.brickBlitzSettings.bgmEnabled;
    const seg = getSegmentDef(currentLevel.segmentIndex);

    overlayHost.hidden = false;
    overlayHost.innerHTML = `
      <div class="bb-overlay-card" role="dialog" aria-modal="true" aria-labelledby="bb-pause-title">
        <div class="bb-overlay-head">
          <span class="bb-inline-icon bb-accent-icon">${BLITZ_ICONS.pause}</span>
          <h2 id="bb-pause-title">Paused</h2>
        </div>
        <p class="bb-overlay-sub">
          Seg ${seg.number} &middot; Lv ${currentLevel.levelInSegment + 1}
        </p>

        <div class="bb-overlay-actions">
          <button type="button" class="bb-btn bb-btn-accent" data-overlay="resume">
            <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
            <span>Resume</span>
          </button>

          <button type="button" class="bb-btn bb-btn-surface" data-overlay="toggle-bgm">
            <span class="bb-inline-icon">${bgmOn ? BLITZ_ICONS.soundOn : BLITZ_ICONS.soundOff}</span>
            <span>Music: ${bgmOn ? 'On' : 'Off'}</span>
          </button>

          <button type="button" class="bb-btn bb-btn-surface" data-overlay="parent-gate">
            <span class="bb-inline-icon">${BLITZ_ICONS.kidsAssist}</span>
            <span>Settings</span>
          </button>

          <button type="button" class="bb-btn bb-btn-surface" data-overlay="restart">
            <span class="bb-inline-icon">${BLITZ_ICONS.restart}</span>
            <span>Restart Lv 1</span>
          </button>

          <button type="button" class="bb-btn bb-btn-danger" data-overlay="exit-menu">
            <span class="bb-inline-icon">${BLITZ_ICONS.back}</span>
            <span>Menu</span>
          </button>
          <p class="bb-overlay-warn">
            <span class="bb-inline-icon">${BLITZ_ICONS.warning}</span>
            <span>Exit resets run</span>
          </p>
        </div>
      </div>
    `;

    overlayHost.querySelector('[data-overlay="resume"]')?.addEventListener('click', () => {
      audio.playUiClick();
      paused = false;
      hideOverlay(true);
    });

    overlayHost.querySelector('[data-overlay="toggle-bgm"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const next = !appStore.getState().brickBlitzSettings.bgmEnabled;
      appStore.setBrickBlitzSettings({ bgmEnabled: next });
      openPauseOverlay('[data-overlay="toggle-bgm"]');
    });

    overlayHost.querySelector('[data-overlay="parent-gate"]')?.addEventListener('click', () => {
      audio.playUiClick();
      onOpenParentGate();
    });

    overlayHost.querySelector('[data-overlay="restart"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const restartSeg = mode === 'ironman' ? 0 : currentLevel.segmentIndex;
      const firstLevel = getLevelBySegment(restartSeg, 0);
      loadIntoLevel(firstLevel, { resetRun: true, launchBalls: 1 });
    });

    overlayHost.querySelector('[data-overlay="exit-menu"]')?.addEventListener('click', () => {
      audio.playUiClick();
      appStore.clearBrickBlitzCheckpoint(profileId);
      onBackToMenu();
    });

    overlayHost.querySelector<HTMLButtonElement>(focusSelector)?.focus();
  };

  const handleLevelClear = (summary: BlitzLevelClearSummary) => {
    if (handledClearLevelId === summary.levelId) return;
    handledClearLevelId = summary.levelId;

    const isSegmentFinale = summary.segmentCompleted;
    victoryAnim = {
      segmentIndex: summary.segmentIndex,
      isSegmentFinale,
      elapsedSec: 0,
      durationSec: isSegmentFinale ? 3.8 : 2.0,
      reducedMotion,
    };

    audio.playSegmentVictoryFanfare(summary.segmentIndex, isSegmentFinale);

    const clearResult = appStore.recordBrickBlitzLevelClear(profileId, {
      mode,
      levelId: summary.levelId,
      segmentIndex: summary.segmentIndex,
      levelInSegment: summary.levelInSegment,
      starsEarned: summary.starsEarned,
      runScore: summary.runScore,
      bricksBroken: summary.bricksBroken,
      peakBalls: summary.peakBalls,
      segmentCompleted: summary.segmentCompleted,
    });

    const hasNextInRun =
      mode === 'campaign'
        ? summary.levelInSegment < LEVELS_PER_SEGMENT - 1
        : !summary.campaignCompleted;

    if (hasNextInRun) {
      appStore.saveBrickBlitzCheckpoint(profileId, engine.getCheckpointState());
    } else {
      appStore.clearBrickBlitzCheckpoint(profileId);
    }

    activeOverlay = 'victory';
    syncOverlayButtonLocks();

    const seg = getSegmentDef(summary.segmentIndex);
    const nextSegIdx = summary.segmentIndex + 1;
    const hasNextSegment = nextSegIdx < TOTAL_SEGMENTS;
    const nextSeg = hasNextSegment ? getSegmentDef(nextSegIdx) : null;

    const unlockCallouts: string[] = [];
    if (summary.swarmClearBonus) {
      unlockCallouts.push('+1 Ball Next Level');
    }
    if (clearResult.unlockedNextSegment && nextSeg) {
      unlockCallouts.push(`Seg ${nextSeg.number} Unlocked`);
    }
    for (const pid of clearResult.newlyUnlockedPaddles) {
      unlockCallouts.push(`New Paddle: ${getPaddleSkin(pid).name}`);
    }
    for (const tid of clearResult.newlyUnlockedTrails) {
      unlockCallouts.push(`New Trail: ${getBallTrail(tid).name}`);
    }

    const heading =
      mode === 'ironman' && summary.campaignCompleted
        ? 'Ironman Clear'
        : isSegmentFinale
          ? `Seg ${seg.number} Clear`
          : `Lv ${summary.levelInSegment + 1} Clear`;

    const primaryActionHtml = hasNextInRun
      ? `
        <button type="button" class="bb-btn bb-btn-accent" data-overlay="next-level">
          <span class="bb-inline-icon">${BLITZ_ICONS.chevronRight}</span>
          <span>${
            summary.levelInSegment < LEVELS_PER_SEGMENT - 1
              ? `Next Lv ${summary.levelInSegment + 2}`
              : `Next Seg ${summary.segmentIndex + 2}`
          }</span>
        </button>
        <button type="button" class="bb-btn bb-btn-surface" data-overlay="take-break">
          <span class="bb-inline-icon">${BLITZ_ICONS.resume}</span>
          <span>Save &amp; Exit</span>
        </button>
      `
      : mode === 'campaign' && hasNextSegment && nextSeg
        ? `
          <button type="button" class="bb-btn bb-btn-accent" data-overlay="next-segment">
            <span class="bb-inline-icon">${BLITZ_ICONS.play}</span>
            <span>Play Seg ${nextSeg.number}</span>
          </button>
          <button type="button" class="bb-btn bb-btn-surface" data-overlay="to-menu">
            <span>Menu</span>
          </button>
        `
        : `
          <button type="button" class="bb-btn bb-btn-accent" data-overlay="replay-segment">
            <span class="bb-inline-icon">${BLITZ_ICONS.restart}</span>
            <span>Play Again</span>
          </button>
          <button type="button" class="bb-btn bb-btn-surface" data-overlay="to-menu">
            <span>Menu</span>
          </button>
        `;

    overlayHost.hidden = false;
    overlayHost.innerHTML = `
      <div class="bb-overlay-card bb-victory-card" role="dialog" aria-modal="true" aria-labelledby="bb-victory-title">
        <div class="bb-victory-crest">${renderSegmentCrestSvg(summary.segmentIndex)}</div>
        <h2 id="bb-victory-title">${heading}</h2>
        <div class="bb-victory-stars" aria-label="${summary.starsEarned} of 3 stars">
          ${renderStarsHtml(summary.starsEarned)}
        </div>

        <dl class="bb-result-stats">
          <div>
            <dt>Score</dt>
            <dd>${formatScore(summary.runScore)}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>${formatTime(summary.elapsedSec)}</dd>
          </div>
          <div>
            <dt>Max Balls</dt>
            <dd>${summary.peakBalls}</dd>
          </div>
          <div>
            <dt>Hearts</dt>
            <dd>${summary.heartsRemaining}/${mode === 'ironman' ? 1 : 3}</dd>
          </div>
        </dl>

        ${
          unlockCallouts.length > 0
            ? `<ul class="bb-callout-list">
                ${unlockCallouts.map((msg) => `<li>${msg}</li>`).join('')}
              </ul>`
            : ''
        }

        <div class="bb-overlay-actions">
          ${primaryActionHtml}
        </div>
      </div>
    `;

    overlayHost.querySelector('[data-overlay="next-level"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const nextSegIndex =
        summary.levelInSegment < LEVELS_PER_SEGMENT - 1
          ? summary.segmentIndex
          : summary.segmentIndex + 1;
      const nextLvlIndex =
        summary.levelInSegment < LEVELS_PER_SEGMENT - 1 ? summary.levelInSegment + 1 : 0;
      const nextBp = getLevelBySegment(nextSegIndex, nextLvlIndex);
      loadIntoLevel(nextBp, {
        launchBalls: summary.swarmClearBonus ? 2 : 1,
      });
    });

    overlayHost.querySelector('[data-overlay="take-break"]')?.addEventListener('click', () => {
      audio.playUiClick();
      onBackToMenu();
    });

    overlayHost.querySelector('[data-overlay="next-segment"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const nextBp = getLevelBySegment(nextSegIdx, 0);
      loadIntoLevel(nextBp, { resetRun: true, launchBalls: 1 });
    });

    overlayHost.querySelector('[data-overlay="replay-segment"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const targetSeg = mode === 'ironman' ? 0 : summary.segmentIndex;
      loadIntoLevel(getLevelBySegment(targetSeg, 0), { resetRun: true, launchBalls: 1 });
    });

    overlayHost.querySelector('[data-overlay="to-menu"]')?.addEventListener('click', () => {
      audio.playUiClick();
      onBackToMenu();
    });

    overlayHost.querySelector<HTMLButtonElement>('.bb-btn-accent')?.focus();
  };

  const handleGameOver = (summary: BlitzGameOverSummary) => {
    if (handledGameOver) return;
    handledGameOver = true;
    activeOverlay = 'gameover';
    syncOverlayButtonLocks();

    audio.playGameOver(summary.reason);
    appStore.recordBrickBlitzRunEnd(profileId, {
      mode: summary.mode,
      segmentIndex: summary.segmentIndex,
      highestClearedLevel: Math.max(0, summary.levelId - 1),
      runScore: summary.runScore,
      bricksBroken: summary.totalBricksBroken,
      peakBalls: summary.peakBalls,
    });

    const segNum = summary.segmentIndex + 1;
    const reasonTitle =
      summary.reason === 'wall_breached' ? 'Wall Breached' : 'Out of Balls';

    const resetTarget =
      summary.mode === 'ironman' ? 'Seg 1 · Lv 1' : `Seg ${segNum} · Lv 1`;

    overlayHost.hidden = false;
    overlayHost.innerHTML = `
      <div class="bb-overlay-card bb-gameover-card" role="dialog" aria-modal="true" aria-labelledby="bb-gameover-title">
        <div class="bb-overlay-head bb-danger-head">
          <span class="bb-inline-icon">${BLITZ_ICONS.warning}</span>
          <h2 id="bb-gameover-title">${reasonTitle}</h2>
        </div>
        <p class="bb-reset-rule">Restart: ${resetTarget}</p>

        <dl class="bb-result-stats">
          <div>
            <dt>Score</dt>
            <dd>${formatScore(summary.runScore)}</dd>
          </div>
          <div>
            <dt>Max Balls</dt>
            <dd>${summary.peakBalls}</dd>
          </div>
          <div>
            <dt>Bricks</dt>
            <dd>${formatScore(summary.totalBricksBroken)}</dd>
          </div>
          <div>
            <dt>Cleared</dt>
            <dd>${summary.levelsClearedInRun}</dd>
          </div>
        </dl>

        <div class="bb-overlay-actions">
          <button type="button" class="bb-btn bb-btn-danger" data-overlay="retry-run">
            <span class="bb-inline-icon">${BLITZ_ICONS.restart}</span>
            <span>Retry Lv 1</span>
          </button>
          <button type="button" class="bb-btn bb-btn-surface" data-overlay="to-menu">
            <span>Menu</span>
          </button>
        </div>
      </div>
    `;

    overlayHost.querySelector('[data-overlay="retry-run"]')?.addEventListener('click', () => {
      audio.playUiClick();
      const targetSeg = summary.mode === 'ironman' ? 0 : summary.segmentIndex;
      loadIntoLevel(getLevelBySegment(targetSeg, 0), { resetRun: true, launchBalls: 1 });
    });

    overlayHost.querySelector('[data-overlay="to-menu"]')?.addEventListener('click', () => {
      audio.playUiClick();
      onBackToMenu();
    });

    overlayHost.querySelector<HTMLButtonElement>('[data-overlay="retry-run"]')?.focus();
  };

  const triggerLaunch = () => {
    if (paused || activeOverlay !== 'none') return;
    audioManager.unlock();
    if (engine.launch()) {
      audio.playLaunch();
    }
  };

  const toggleFastForward = () => {
    if (paused || activeOverlay !== 'none') return;
    audioManager.unlock();
    const nextFf = engine.toggleFastForward();
    audio.playUiClick();
    music.setContext(currentLevel.segmentIndex, currentLevel.levelInSegment, currentLevel.isBoss, nextFf);
    syncHud(engine.getSnapshot());
  };

  const toggleBgm = () => {
    audioManager.unlock();
    const state = appStore.getState();
    if (state.audio.muted) {
      appStore.updateAudio({ muted: false });
      appStore.setBrickBlitzSettings({ bgmEnabled: true });
    } else {
      appStore.setBrickBlitzSettings({ bgmEnabled: !state.brickBlitzSettings.bgmEnabled });
    }
    audio.playUiClick();
  };

  // Wire HUD buttons
  for (const btn of pauseButtons) {
    btn.addEventListener('click', () => {
      if (activeOverlay === 'victory' || activeOverlay === 'gameover') return;
      audioManager.unlock();
      audio.playUiClick();
      if (activeOverlay === 'pause') {
        paused = false;
        hideOverlay(true);
      } else {
        openPauseOverlay();
      }
    });
  }

  container.querySelectorAll<HTMLButtonElement>('[data-action="exit-menu"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audioManager.unlock();
      audio.playUiClick();
      if (activeOverlay === 'victory' || activeOverlay === 'gameover') {
        onBackToMenu();
        return;
      }
      openPauseOverlay();
    });
  });

  for (const btn of ffButtons) {
    btn.addEventListener('click', toggleFastForward);
  }
  for (const btn of bgmButtons) {
    btn.addEventListener('click', toggleBgm);
  }
  for (const btn of launchButtons) {
    btn.addEventListener('click', triggerLaunch);
  }

  // ---- Canvas Direct Pointer & Touch Steering / Aiming ----
  let canvasPointerId: number | null = null;
  let canvasPointerStartedAiming = false;

  const clientToCanvasWorld = (clientX: number, clientY: number): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const x = ((clientX - rect.left) / w) * ARENA_WIDTH;
    const y = ((clientY - rect.top) / h) * ARENA_HEIGHT;
    return { x, y };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (paused || activeOverlay !== 'none') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    audioManager.unlock();
    canvasPointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }

    const pt = clientToCanvasWorld(e.clientX, e.clientY);
    const snap = engine.getSnapshot();
    if (snap.phase === 'aiming') {
      canvasPointerStartedAiming = true;
      engine.setAimFromPoint(pt.x, pt.y);
    } else {
      canvasPointerStartedAiming = false;
      engine.setPaddleTargetX(pt.x);
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (canvasPointerId !== e.pointerId || paused || activeOverlay !== 'none') return;
    const pt = clientToCanvasWorld(e.clientX, e.clientY);
    const snap = engine.getSnapshot();
    if (snap.phase === 'aiming') {
      engine.setAimFromPoint(pt.x, pt.y);
    } else {
      engine.setPaddleTargetX(pt.x);
    }
  });

  const endCanvasPointer = (e: PointerEvent, launchIfAiming: boolean) => {
    if (canvasPointerId !== e.pointerId) return;
    canvasPointerId = null;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore already released capture
    }
    if (launchIfAiming && canvasPointerStartedAiming && !paused && activeOverlay === 'none') {
      triggerLaunch();
    }
    canvasPointerStartedAiming = false;
  };

  canvas.addEventListener('pointerup', (e) => endCanvasPointer(e, true));
  canvas.addEventListener('pointercancel', (e) => endCanvasPointer(e, false));

  // ---- Mobile Bottom Thumb-Drag Pad ----
  let padPointerId: number | null = null;
  let padStartedAiming = false;

  const clientXToPadNorm = (clientX: number): number => {
    const rect = thumbPad.getBoundingClientRect();
    const usable = Math.max(1, rect.width - 24);
    const norm = (clientX - (rect.left + 12)) / usable;
    return norm < 0 ? 0 : norm > 1 ? 1 : norm;
  };

  const applyThumbPadInput = (clientX: number) => {
    const norm = clientXToPadNorm(clientX);
    const snap = engine.getSnapshot();
    if (snap.phase === 'aiming') {
      // Sweep cleanly from -158 deg to -22 deg across pad width
      const angle = -Math.PI + 0.28 + norm * (Math.PI - 0.56);
      engine.setAimAngle(angle);
    } else {
      const worldX = 16 + norm * (ARENA_WIDTH - 32);
      engine.setPaddleTargetX(worldX);
    }
  };

  thumbPad.addEventListener('pointerdown', (e) => {
    if (paused || activeOverlay !== 'none') return;
    audioManager.unlock();
    padPointerId = e.pointerId;
    padStartedAiming = engine.getSnapshot().phase === 'aiming';
    thumbPad.classList.add('is-dragging');
    try {
      thumbPad.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events
    }
    applyThumbPadInput(e.clientX);
  });

  thumbPad.addEventListener('pointermove', (e) => {
    if (padPointerId !== e.pointerId || paused || activeOverlay !== 'none') return;
    applyThumbPadInput(e.clientX);
  });

  const endPadPointer = (e: PointerEvent, launchIfAiming: boolean) => {
    if (padPointerId !== e.pointerId) return;
    padPointerId = null;
    thumbPad.classList.remove('is-dragging');
    try {
      thumbPad.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    if (launchIfAiming && padStartedAiming && !paused && activeOverlay === 'none') {
      triggerLaunch();
    }
    padStartedAiming = false;
  };

  thumbPad.addEventListener('pointerup', (e) => endPadPointer(e, true));
  thumbPad.addEventListener('pointercancel', (e) => endPadPointer(e, false));

  // ---- Keyboard Steering & Shortcuts ----
  const heldKeys = new Set<string>();

  const onKeyDown = (e: KeyboardEvent) => {
    if (unmounted) return;
    // Never steal keyboard focus while Parent Gate modal is open
    if (document.querySelector('.modal-backdrop')) return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (activeOverlay === 'pause') {
        e.preventDefault();
        audio.playUiClick();
        paused = false;
        hideOverlay(true);
      } else if (activeOverlay === 'none') {
        e.preventDefault();
        audio.playUiClick();
        openPauseOverlay();
      }
      return;
    }

    if (activeOverlay !== 'none' && e.key === 'Tab') {
      const focusables = Array.from(
        overlayHost.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length > 0) {
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey) {
          if (!active || active === first || !overlayHost.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !overlayHost.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (paused || activeOverlay !== 'none') return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      heldKeys.add(e.code);
      return;
    }

    if (e.code === 'Space') {
      if (engine.getSnapshot().phase === 'aiming') {
        e.preventDefault();
        triggerLaunch();
      }
      return;
    }

    if (e.code === 'KeyF') {
      e.preventDefault();
      toggleFastForward();
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    heldKeys.delete(e.code);
  };

  const onVisibilityChange = () => {
    if (document.hidden && !paused && activeOverlay === 'none') {
      const snap = engine.getSnapshot();
      if (snap.phase === 'playing') {
        openPauseOverlay();
      }
    }
  };

  const onReducedMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    renderer.setReducedMotion(reducedMotion);
    if (victoryAnim) {
      victoryAnim.reducedMotion = reducedMotion;
    }
  };

  // Sync Parent Gate / Armory store updates live
  const syncFromStore = () => {
    const state = appStore.getState();
    const bb = state.profiles[profileId].brickBlitz;
    engine.setSettings(state.brickBlitzSettings);
    renderer.setCosmetics(bb.selectedPaddleId, bb.selectedTrailId);
    music.setEnabled(state.brickBlitzSettings.bgmEnabled && !state.audio.muted);
    syncHud(engine.getSnapshot());
  };

  const unsubscribeStore = appStore.subscribe(syncFromStore);

  // Initial sync & audio start
  syncStaticLevelChrome(currentLevel);
  resizeCanvas();
  syncHud(engine.getSnapshot());
  music.start(
    currentLevel.segmentIndex,
    currentLevel.levelInSegment,
    initSettings.bgmEnabled && !initState.audio.muted
  );

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(stageWrap);
  }
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery?.addEventListener('change', onReducedMotionChange);

  // ---- Main 60 FPS Animation Loop ----
  let rafId: number | null = null;
  let lastFrameMs = performance.now();
  let animTimeSec = 0;

  const flushDirty = () => {
    engine.clearDirtyBricks();
  };

  const frame = (nowMs: number) => {
    if (unmounted) return;
    const rawDt = (nowMs - lastFrameMs) / 1000;
    lastFrameMs = nowMs;
    const dt = rawDt > 0.033 ? 0.033 : rawDt < 0 ? 0 : rawDt;

    const parentGateOpen = Boolean(document.querySelector('.modal-backdrop'));
    const canSimulate = !paused && !parentGateOpen;

    if (canSimulate) {
      animTimeSec += dt;

      // Keyboard steering & aim control at 60fps
      if (activeOverlay === 'none') {
        const moveLeft = heldKeys.has('ArrowLeft') || heldKeys.has('KeyA');
        const moveRight = heldKeys.has('ArrowRight') || heldKeys.has('KeyD');
        const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        if (dir !== 0) {
          const snapNow = engine.getSnapshot();
          if (snapNow.phase === 'aiming') {
            engine.setAimAngle(snapNow.aimAngleRad + dir * 1.85 * dt);
          } else if (snapNow.phase === 'playing') {
            engine.movePaddleBy(dir * 320 * dt);
          }
        }
      }

      const events = engine.step(dt);
      if (events.length > 0) {
        audio.handleEvents(events);
        for (let i = 0; i < events.length; i++) {
          const ev = events[i];
          if (ev.type === 'level_clear') {
            handleLevelClear(ev.summary);
          } else if (ev.type === 'game_over') {
            handleGameOver(ev.summary);
          }
        }
      }

      if (victoryAnim) {
        victoryAnim.elapsedSec += dt;
      }
    }

    const snap = engine.getSnapshot();
    const aimPoints = snap.phase === 'aiming' ? engine.getAimPreviewPoints() : EMPTY_AIM_POINTS;
    syncHud(snap);
    renderer.render(snap, aimPoints, victoryAnim, animTimeSec, flushDirty);

    rafId = requestAnimationFrame(frame);
  };

  rafId = requestAnimationFrame(frame);

  return {
    unmount() {
      unmounted = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      reducedMotionQuery?.removeEventListener('change', onReducedMotionChange);
      unsubscribeStore();
      music.dispose();
      audio.dispose();
      renderer.dispose();
    },
    refresh() {
      syncFromStore();
    },
  };
}
