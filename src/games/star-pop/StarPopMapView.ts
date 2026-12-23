import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, StarPopProgress } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { getShipById } from './hangar';
import {
  cockpitDialSvg,
  CONTROL_ICONS,
  OBJECT_ICONS,
  shipPictureSvg,
  worldEmblemSvg,
} from './icons';
import { STAR_POP_LEVELS, STAR_POP_WORLDS } from './levels';
import { paintStarChart } from './mapScene';
import type { StarPopStageConfig, StarPopWorldTheme } from './types';

export interface StarPopMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenHangar: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STARS = [1, 2, 3] as const;

/** Dial centers inside each 4-stage world sector band (in %). Wanders cleanly left-right. */
const SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [30, 22],
  [70, 43],
  [29, 64],
  [69, 85],
];

function chartKey(prog: StarPopProgress): string {
  const { highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedShipId } = prog;
  return JSON.stringify([highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedShipId]);
}

function stageLabel(
  stage: StarPopStageConfig,
  unlocked: boolean,
  stars: number,
  best: number
): string {
  const bossTag = stage.boss.isGiant ? ', boss' : '';
  if (!unlocked) return `Stage ${stage.id}${bossTag}, locked`;
  return `Stage ${stage.id}${bossTag}, ${stars} of 3 stars${best > 0 ? `, best ${best}` : ''}`;
}

function dialNodeHtml(
  stage: StarPopStageConfig,
  idxInWorld: number,
  prog: StarPopProgress,
  current: number
): string {
  const unlocked = stage.id <= current;
  const isCurrent = stage.id === current;
  const isBoss = stage.boss.isGiant;
  const stars = prog.starsByLevel[stage.id] ?? 0;
  const best = prog.highScoresByLevel[stage.id] ?? 0;
  const [x, y] = SPOTS[idxInWorld % SPOTS.length];
  const dialState = !unlocked ? 'locked' : isCurrent ? 'current' : 'open';
  const ship = getShipById(prog.selectedShipId);

  return `
    <button
      class="sp-node is-${dialState}${isBoss ? ' is-boss' : ''}"
      type="button"
      data-level-id="${stage.id}"
      style="left:${x}%;top:${y}%"
      ${unlocked ? '' : 'disabled'}
      aria-label="${stageLabel(stage, unlocked, stars, best)}"
      ${isCurrent ? 'aria-current="step"' : ''}
    >
      <span class="sp-node-dial">
        ${cockpitDialSvg(dialState, isBoss)}
        ${isBoss ? `<span class="sp-node-crown">${OBJECT_ICONS.crown}</span>` : ''}
        ${
          unlocked
            ? `<b class="sp-node-num">${stage.id}</b>`
            : `<span class="sp-node-lock">${CONTROL_ICONS.lock}</span>`
        }
        ${
          isCurrent
            ? `<span class="sp-node-ship">${shipPictureSvg(ship, 0.35)}</span><span class="sp-node-play">${CONTROL_ICONS.play}</span>`
            : ''
        }
      </span>
      ${
        unlocked
          ? `<span class="sp-node-tag">
              <span class="sp-node-stars">${STARS.map(
                (n) =>
                  `<span class="sp-star">${stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
              ).join('')}</span>
              ${
                best > 0
                  ? `<span class="sp-node-best"><span class="sp-node-cup">${OBJECT_ICONS.trophy}</span>${best}</span>`
                  : ''
              }
            </span>`
          : `<span class="sp-node-tag sp-node-tag-locked">${stage.id}</span>`
      }
    </button>`;
}

function bandHtml(world: StarPopWorldTheme, prog: StarPopProgress, current: number): string {
  const stages = STAR_POP_LEVELS.filter((l) => l.worldId === world.id);
  const earned = stages.reduce((sum, l) => sum + (prog.starsByLevel[l.id] ?? 0), 0);
  const totalPossible = stages.length * 3;

  return `
    <section class="sp-band" data-world="${world.id}" aria-labelledby="sp-world-${world.id}">
      <div class="sp-sign">
        <span class="sp-sign-emblem">${worldEmblemSvg(world.id)}</span>
        <h2 class="sp-sign-name" id="sp-world-${world.id}">${world.name}</h2>
        <span class="sp-sign-stars" role="img" aria-label="${earned} of ${totalPossible} stars">
          <span class="sp-star">${OBJECT_ICONS.star}</span>${earned}/${totalPossible}
        </span>
      </div>
      ${stages.map((stage, idx) => dialNodeHtml(stage, idx, prog, current)).join('')}
    </section>`;
}

export function mountStarPopMap({
  container,
  profileId,
  onSelectLevel,
  onOpenHangar,
  onExitToHub,
  onOpenParentGate,
}: StarPopMapOptions): () => void {
  const progress = () => appStore.getState().profiles[profileId].starPop;

  container.innerHTML = `
    <div class="sp-root sp-map">
      <header class="sp-topbar">
        <button class="sp-btn" type="button" data-act="home" aria-label="All games">${CONTROL_ICONS.home}</button>
        <h1 class="sp-title">Star Pop</h1>
        <span class="sp-total" role="img">
          <span class="sp-star">${OBJECT_ICONS.star}</span>
          <span class="sp-total-num"></span>
        </span>
        <button class="sp-btn" type="button" data-act="hangar" aria-label="Ship hangar">${OBJECT_ICONS.hangar}</button>
        <button class="sp-btn" type="button" data-act="sound" aria-label="Sound"></button>
        <button class="sp-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="sp-scroll">
        <div class="sp-chart">
          <canvas class="sp-chart-scene" aria-hidden="true"></canvas>
          <div class="sp-bands"></div>
        </div>
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const scrollEl = find<HTMLElement>('.sp-scroll');
  const chartEl = find<HTMLElement>('.sp-chart');
  const bandsEl = find<HTMLElement>('.sp-bands');
  const sceneEl = find<HTMLCanvasElement>('.sp-chart-scene');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const totalEl = find<HTMLElement>('.sp-total');
  const totalNumEl = find<HTMLElement>('.sp-total-num');

  let shownKey = '';
  let current = 1;

  const paintScene = () => {
    const bounds = chartEl.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const bands = Array.from(bandsEl.children, (el) => {
      const r = el.getBoundingClientRect();
      return {
        world: (el as HTMLElement).dataset.world as StarPopWorldTheme['id'],
        top: r.top - bounds.top,
        height: r.height,
      };
    });
    const dials = Array.from(bandsEl.querySelectorAll('.sp-node-dial'), (el) => {
      const r = el.getBoundingClientRect();
      return {
        x: r.left - bounds.left + r.width / 2,
        y: r.top - bounds.top + r.height / 2,
      };
    });
    paintStarChart(sceneEl, { bands, dials, reached: current, dark: getTheme() === 'dark' });
  };

  const showSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const showChart = (initial = false) => {
    const prog = progress();
    const key = chartKey(prog);
    if (key === shownKey) return;
    shownKey = key;

    const prevScroll = scrollEl.scrollTop;
    const focusedLevel =
      document.activeElement instanceof HTMLElement && bandsEl.contains(document.activeElement)
        ? document.activeElement.dataset.levelId
        : null;

    current = Math.min(STAR_POP_LEVELS.length, prog.highestUnlockedLevel);
    const total = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    totalNumEl.textContent = String(total);
    totalEl.setAttribute('aria-label', `${total} of ${STAR_POP_LEVELS.length * 3} stars`);

    bandsEl.innerHTML = STAR_POP_WORLDS.map((world) => bandHtml(world, prog, current)).join('');
    paintScene();

    if (initial) {
      find<HTMLElement>('.sp-node.is-current')?.scrollIntoView({
        behavior: 'auto',
        block: 'center',
      });
    } else {
      scrollEl.scrollTop = prevScroll;
      if (focusedLevel) {
        bandsEl
          .querySelector<HTMLElement>(`[data-level-id="${focusedLevel}"]`)
          ?.focus({ preventScroll: true });
      }
    }
  };

  showSound();
  showChart(true);

  const onTap = (selector: string, action: () => void) =>
    find(selector).addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      action();
    });

  onTap('[data-act="home"]', onExitToHub);
  onTap('[data-act="hangar"]', onOpenHangar);
  onTap('[data-act="parent"]', onOpenParentGate);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  bandsEl.addEventListener('click', (e) => {
    const node = (e.target as Element).closest<HTMLButtonElement>('.sp-node:not(:disabled)');
    if (!node) return;
    audioManager.unlock();
    audioManager.playTap();
    onSelectLevel(Number(node.dataset.levelId));
  });

  const unsubscribeStore = appStore.subscribe(() => {
    showSound();
    showChart(false);
  });
  const unsubscribeTheme = subscribeTheme(paintScene);

  let shownSize = `${chartEl.clientWidth}x${chartEl.clientHeight}`;
  const observer = new ResizeObserver(() => {
    const size = `${chartEl.clientWidth}x${chartEl.clientHeight}`;
    if (size === shownSize) return;
    shownSize = size;
    paintScene();
  });
  observer.observe(chartEl);

  return () => {
    observer.disconnect();
    unsubscribeTheme();
    unsubscribeStore();
  };
}
