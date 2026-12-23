import { audioManager } from '../../core/audio';
import { appStore, ROLL_CAPSULE_COST } from '../../core/storage';
import type { ProfileId, RollProgress } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CONTROL_ICONS, marblePictureHtml, marbleSlotSvg, OBJECT_ICONS, worldEmblemSvg } from './icons';
import { ROLL_LEVELS, ROLL_WORLDS } from './levels';
import { paintRollMap } from './mapScene';
import type { RollLevelConfig, RollWorldTheme } from './types';

export interface RollMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenCapsuleModal: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STARS = [1, 2, 3] as const;

/** Stage pocket centers (x%, y%) inside a 4-stage world band; even worlds mirror for serpentine flow. */
const ODD_SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [28, 22],
  [72, 43],
  [28, 65],
  [68, 86],
];

const EVEN_SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [72, 22],
  [28, 43],
  [72, 65],
  [32, 86],
];

function mapStateKey(prog: RollProgress): string {
  const { highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedSkinId, coinBank } = prog;
  return JSON.stringify([highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedSkinId, coinBank]);
}

function stageAriaLabel(stage: RollLevelConfig, unlocked: boolean, stars: number, best: number): string {
  if (!unlocked) return `Stage ${stage.id}, locked`;
  return `Stage ${stage.id}, ${stars} of 3 stars${best > 0 ? `, best ${best} coins` : ''}`;
}

function nodeHtml(
  stage: RollLevelConfig,
  indexInWorld: number,
  worldNumber: number,
  prog: RollProgress,
  current: number
): string {
  const unlocked = stage.id <= current;
  const isCurrent = stage.id === current;
  const stars = prog.starsByLevel[stage.id] ?? 0;
  const best = prog.highScoresByLevel[stage.id] ?? 0;
  const spots = worldNumber % 2 === 1 ? ODD_SPOTS : EVEN_SPOTS;
  const [x, y] = spots[indexInWorld % spots.length];
  const stateClass = !unlocked ? 'is-locked' : isCurrent ? 'is-current' : 'is-open';

  return `
    <button
      class="br-node ${stateClass}"
      type="button"
      data-level-id="${stage.id}"
      style="left:${x}%;top:${y}%"
      ${unlocked ? '' : 'disabled'}
      aria-label="${stageAriaLabel(stage, unlocked, stars, best)}"
      ${isCurrent ? 'aria-current="step"' : ''}
    >
      <span class="br-node-cup">
        ${marbleSlotSvg(!unlocked)}
        ${
          !unlocked
            ? `<span class="br-node-lock">${CONTROL_ICONS.lock}</span>`
            : isCurrent
              ? `<span class="br-node-marble">${marblePictureHtml(prog.selectedSkinId, 68)}</span>
                 <b class="br-node-badge">${stage.id}</b>
                 <span class="br-node-play">${CONTROL_ICONS.play}</span>`
              : `<b class="br-node-num">${stage.id}</b>`
        }
      </span>
      ${
        unlocked
          ? `<span class="br-node-tag">
              <span class="br-node-stars">${STARS.map(
                (n) => `<span class="br-star">${stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
              ).join('')}</span>
              ${
                best > 0
                  ? `<span class="br-node-best"><span class="br-mini-coin">${OBJECT_ICONS.coin}</span>${best}</span>`
                  : ''
              }
            </span>`
          : `<span class="br-node-tag br-node-tag-locked">${stage.id}</span>`
      }
    </button>`;
}

function bandHtml(world: RollWorldTheme, prog: RollProgress, current: number): string {
  const stages = ROLL_LEVELS.filter((l) => l.worldId === world.id);
  const earned = stages.reduce((sum, l) => sum + (prog.starsByLevel[l.id] ?? 0), 0);
  const alignClass = world.worldNumber % 2 === 1 ? 'is-right' : 'is-left';

  return `
    <section class="br-band" data-world="${world.id}" aria-labelledby="br-world-${world.id}">
      <div class="br-sign ${alignClass}">
        <span class="br-sign-emblem">${worldEmblemSvg(world.id)}</span>
        <h2 class="br-sign-name" id="br-world-${world.id}">${world.name}</h2>
        <span class="br-sign-stars" role="img" aria-label="${earned} of ${stages.length * 3} stars">
          <span class="br-star">${OBJECT_ICONS.star}</span>${earned}/${stages.length * 3}
        </span>
      </div>
      ${stages.map((stage, idx) => nodeHtml(stage, idx, world.worldNumber, prog, current)).join('')}
    </section>`;
}

export function mountRollMap({
  container,
  profileId,
  onSelectLevel,
  onOpenCapsuleModal,
  onExitToHub,
  onOpenParentGate,
}: RollMapOptions): () => void {
  const progress = () => appStore.getState().profiles[profileId].roll;

  container.innerHTML = `
    <div class="br-root br-map">
      <header class="br-topbar">
        <button class="br-btn" type="button" data-act="home" aria-label="All games">${CONTROL_ICONS.home}</button>
        <h1 class="br-title">Bouncy Roll</h1>
        <div class="br-counters">
          <span class="br-counter br-star-total" role="img">
            <span class="br-counter-icon">${OBJECT_ICONS.star}</span>
            <span class="br-star-num">0</span>
          </span>
          <span class="br-counter br-coin-total" role="img">
            <span class="br-counter-icon">${OBJECT_ICONS.coin}</span>
            <span class="br-coin-num">0</span>
          </span>
        </div>
        <button class="br-btn br-capsule-btn" type="button" data-act="capsule" aria-label="Marble capsule">
          ${OBJECT_ICONS.capsule}
          <span class="br-ready-dot" hidden aria-hidden="true"></span>
        </button>
        <button class="br-btn" type="button" data-act="sound" aria-label="Sound"></button>
        <button class="br-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="br-scroll">
        <div class="br-journey">
          <canvas class="br-journey-scene" aria-hidden="true"></canvas>
          <div class="br-bands"></div>
        </div>
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const journeyEl = find<HTMLElement>('.br-journey');
  const bandsEl = find<HTMLElement>('.br-bands');
  const sceneEl = find<HTMLCanvasElement>('.br-journey-scene');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const capsuleBtn = find<HTMLButtonElement>('[data-act="capsule"]');
  const readyDot = find<HTMLElement>('.br-ready-dot');
  const starTotalEl = find<HTMLElement>('.br-star-total');
  const starNumEl = find<HTMLElement>('.br-star-num');
  const coinTotalEl = find<HTMLElement>('.br-coin-total');
  const coinNumEl = find<HTMLElement>('.br-coin-num');

  let shownKey = '';
  let current = 1;

  const paintScene = () => {
    const bounds = journeyEl.getBoundingClientRect();
    const bands = Array.from(bandsEl.children, (el) => {
      const r = el.getBoundingClientRect();
      return {
        world: (el as HTMLElement).dataset.world as RollWorldTheme['id'],
        top: r.top - bounds.top,
        height: r.height,
      };
    });
    const nodes = Array.from(bandsEl.querySelectorAll('.br-node-cup'), (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - bounds.left + r.width / 2,
        y: r.top - bounds.top + r.height / 2,
      };
    });
    paintRollMap(sceneEl, { bands, nodes, reached: current, dark: getTheme() === 'dark' });
  };

  const showSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const showJourney = () => {
    const prog = progress();
    const key = mapStateKey(prog);
    if (key === shownKey) return;
    shownKey = key;

    current = Math.min(ROLL_LEVELS.length, prog.highestUnlockedLevel);
    const totalStars = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    starNumEl.textContent = String(totalStars);
    starTotalEl.setAttribute('aria-label', `${totalStars} of ${ROLL_LEVELS.length * 3} stars`);

    coinNumEl.textContent = String(prog.coinBank);
    coinTotalEl.setAttribute('aria-label', `${prog.coinBank} coins`);

    const canSpin = prog.coinBank >= ROLL_CAPSULE_COST;
    readyDot.hidden = !canSpin;
    capsuleBtn.setAttribute('aria-label', canSpin ? 'Marble capsule, ready to spin' : 'Marble capsule');

    bandsEl.innerHTML = ROLL_WORLDS.map((world) => bandHtml(world, prog, current)).join('');
    paintScene();
  };

  showSound();
  showJourney();
  find('.br-node.is-current')?.scrollIntoView({ behavior: 'auto', block: 'center' });

  const onTap = (selector: string, action: () => void) =>
    find(selector).addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      action();
    });

  onTap('[data-act="home"]', onExitToHub);
  onTap('[data-act="capsule"]', onOpenCapsuleModal);
  onTap('[data-act="parent"]', onOpenParentGate);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  bandsEl.addEventListener('click', (e) => {
    const node = (e.target as Element).closest<HTMLButtonElement>('.br-node:not(:disabled)');
    if (!node) return;
    audioManager.unlock();
    audioManager.playTap();
    const levelId = Number(node.dataset.levelId);
    if (levelId >= 1) onSelectLevel(levelId);
  });

  const unsubscribeStore = appStore.subscribe(() => {
    showSound();
    showJourney();
  });
  const unsubscribeTheme = subscribeTheme(paintScene);

  let shownSize = `${journeyEl.clientWidth}x${journeyEl.clientHeight}`;
  const observer = new ResizeObserver(() => {
    const size = `${journeyEl.clientWidth}x${journeyEl.clientHeight}`;
    if (size === shownSize) return;
    shownSize = size;
    paintScene();
  });
  observer.observe(journeyEl);

  return () => {
    observer.disconnect();
    unsubscribeTheme();
    unsubscribeStore();
  };
}
