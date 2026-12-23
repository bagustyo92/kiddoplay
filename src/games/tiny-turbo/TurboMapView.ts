import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, TinyTurboDifficulty, TinyTurboProgress } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { getAffordableTurboCar } from './garage';
import {
  CONTROL_ICONS,
  OBJECT_ICONS,
  renderCarIllustrationSvg,
  worldEmblemSvg,
} from './icons';
import {
  getTurboLevel,
  getTurboWorldStageIds,
  TOTAL_TURBO_LEVELS,
  TURBO_WORLDS,
} from './levels';
import { paintCircuitMap } from './mapScene';
import type { TurboLevelConfig, TurboWorldTheme } from './types';

export interface TurboMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenGarage: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STARS = [1, 2, 3] as const;

const DIFFICULTIES: ReadonlyArray<{
  id: TinyTurboDifficulty;
  icon: string;
  label: string;
}> = [
  { id: 'toddler', icon: OBJECT_ICONS.diffToddler, label: 'Toddler' },
  { id: 'arcade', icon: OBJECT_ICONS.diffArcade, label: 'Arcade' },
  { id: 'pro', icon: OBJECT_ICONS.diffPro, label: 'Pro' },
];

/** Stage roundel positions inside each world band (percent x, y). Generous top offset keeps signs clear. */
const ODD_WORLD_SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [66, 27],
  [30, 48],
  [69, 69],
  [48, 88],
];

const EVEN_WORLD_SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [34, 27],
  [70, 48],
  [31, 69],
  [52, 88],
];

function circuitKey(prog: TinyTurboProgress): string {
  const {
    highestUnlockedLevel,
    starsByLevel,
    highScoresByLevel,
    selectedCarId,
    selectedPaintId,
  } = prog;
  return JSON.stringify([
    highestUnlockedLevel,
    starsByLevel,
    highScoresByLevel,
    selectedCarId,
    selectedPaintId,
  ]);
}

function stageAriaLabel(stage: TurboLevelConfig, unlocked: boolean, stars: number, best: number): string {
  const boss = stage.isBoss ? ', Boss' : '';
  if (!unlocked) return `Stage ${stage.id}${boss}, locked`;
  return `Stage ${stage.id}${boss}, ${stars} of 3 stars${best > 0 ? `, best ${best} coins` : ''}`;
}

function roundelHtml(
  stage: TurboLevelConfig,
  spot: readonly [number, number],
  prog: TinyTurboProgress,
  current: number
): string {
  const unlocked = stage.id <= current;
  const isCurrent = stage.id === current;
  const stars = prog.starsByLevel[stage.id] ?? 0;
  const best = prog.highScoresByLevel[stage.id] ?? 0;
  const [x, y] = spot;
  const stateClass = !unlocked ? 'is-locked' : isCurrent ? 'is-current' : 'is-open';

  return `
    <button
      class="tt-node ${stateClass}${stage.isBoss ? ' is-boss' : ''}"
      type="button"
      data-level-id="${stage.id}"
      style="left:${x}%;top:${y}%"
      ${unlocked ? '' : 'disabled'}
      aria-label="${stageAriaLabel(stage, unlocked, stars, best)}"
      ${isCurrent ? 'aria-current="step"' : ''}
    >
      <span class="tt-roundel">
        ${stage.isBoss ? `<span class="tt-boss-crown">${OBJECT_ICONS.crown}</span>` : ''}
        <span class="tt-roundel-disc">
          ${
            unlocked
              ? `<b class="tt-roundel-num">${stage.id}</b>`
              : `<span class="tt-roundel-lock">${CONTROL_ICONS.lock}</span>`
          }
        </span>
        ${
          isCurrent
            ? `<span class="tt-node-car">${renderCarIllustrationSvg(prog.selectedCarId, prog.selectedPaintId)}</span>
               <span class="tt-node-play">${CONTROL_ICONS.play}</span>`
            : ''
        }
      </span>
      ${
        unlocked
          ? `<span class="tt-node-tag">
              <span class="tt-node-stars">${STARS.map(
                (n) =>
                  `<span class="tt-star">${stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`
              ).join('')}</span>
              ${
                best > 0
                  ? `<span class="tt-node-best"><span class="tt-node-coin">${OBJECT_ICONS.coin}</span>${best}</span>`
                  : ''
              }
            </span>`
          : `<span class="tt-node-tag tt-node-tag-locked">${stage.id}</span>`
      }
    </button>
  `;
}

function bandHtml(world: TurboWorldTheme, prog: TinyTurboProgress, current: number): string {
  const stageIds = getTurboWorldStageIds(world.worldNumber);
  const worldStars = stageIds.reduce((sum, id) => sum + (prog.starsByLevel[id] ?? 0), 0);
  const spots = world.worldNumber % 2 === 1 ? ODD_WORLD_SPOTS : EVEN_WORLD_SPOTS;

  return `
    <section class="tt-band" data-world="${world.id}" aria-labelledby="tt-world-${world.id}">
      <div class="tt-sign">
        <span class="tt-sign-emblem">${worldEmblemSvg(world.id)}</span>
        <h2 class="tt-sign-name" id="tt-world-${world.id}">${world.name}</h2>
        <span class="tt-sign-stars" role="img" aria-label="${worldStars} of ${stageIds.length * 3} stars">
          <span class="tt-star">${OBJECT_ICONS.star}</span>${worldStars}/${stageIds.length * 3}
        </span>
      </div>
      ${stageIds
        .map((id, idx) => roundelHtml(getTurboLevel(id), spots[idx], prog, current))
        .join('')}
    </section>
  `;
}

export function mountTurboMap({
  container,
  profileId,
  onSelectLevel,
  onOpenGarage,
  onExitToHub,
  onOpenParentGate,
}: TurboMapOptions): () => void {
  const progress = () => appStore.getState().profiles[profileId].turbo;

  container.innerHTML = `
    <div class="tt-root tt-map">
      <header class="tt-topbar">
        <div class="tt-topbar-head">
          <button class="tt-btn" type="button" data-act="home" aria-label="All games">
            ${CONTROL_ICONS.home}
          </button>
          <h1 class="tt-title">Tiny Turbo</h1>
          <div class="tt-banks">
            <span class="tt-bank tt-bank-stars" role="img">
              <span class="tt-bank-ico">${OBJECT_ICONS.star}</span>
              <span class="tt-stars-num">0</span>
            </span>
            <button class="tt-bank tt-bank-coins" type="button" data-act="coins" aria-label="Coins, open Garage">
              <span class="tt-bank-ico">${OBJECT_ICONS.coin}</span>
              <span class="tt-coins-num">0</span>
            </button>
          </div>
        </div>

        <div class="tt-topbar-pit">
          <div class="tt-diff-bar" role="group" aria-label="Race difficulty">
            ${DIFFICULTIES.map(
              (d) => `
                <button
                  class="tt-diff-btn"
                  type="button"
                  data-diff="${d.id}"
                  aria-label="${d.label}"
                  aria-pressed="false"
                >
                  <span class="tt-diff-ico">${d.icon}</span>
                  <span class="tt-diff-lbl">${d.label}</span>
                </button>
              `
            ).join('')}
          </div>

          <div class="tt-topbar-tools">
            <button class="tt-btn tt-garage-btn" type="button" data-act="garage" aria-label="Garage">
              <span class="tt-garage-ico">${OBJECT_ICONS.garageCar}</span>
              <span class="tt-afford-mark" hidden></span>
            </button>
            <button class="tt-btn" type="button" data-act="sound" aria-label="Sound"></button>
            <button class="tt-btn" type="button" data-act="parent" aria-label="Parent settings">
              ${CONTROL_ICONS.gear}
            </button>
          </div>
        </div>
      </header>

      <main class="tt-scroll">
        <div class="tt-circuit">
          <canvas class="tt-circuit-scene" aria-hidden="true"></canvas>
          <div class="tt-bands"></div>
        </div>
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const circuitEl = find<HTMLElement>('.tt-circuit');
  const bandsEl = find<HTMLElement>('.tt-bands');
  const sceneEl = find<HTMLCanvasElement>('.tt-circuit-scene');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const garageBtn = find<HTMLButtonElement>('[data-act="garage"]');
  const affordMark = find<HTMLElement>('.tt-afford-mark');
  const starsBankEl = find<HTMLElement>('.tt-bank-stars');
  const starsNumEl = find<HTMLElement>('.tt-stars-num');
  const coinsBtn = find<HTMLButtonElement>('[data-act="coins"]');
  const coinsNumEl = find<HTMLElement>('.tt-coins-num');
  const diffBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('.tt-diff-btn'));

  let shownKey = '';
  let current = 1;

  const paintScene = () => {
    const bounds = circuitEl.getBoundingClientRect();
    const bands = Array.from(bandsEl.children, (el) => {
      const r = el.getBoundingClientRect();
      return {
        world: (el as HTMLElement).dataset.world as TurboWorldTheme['id'],
        top: r.top - bounds.top,
        height: r.height,
      };
    });
    const nodes = Array.from(bandsEl.querySelectorAll('.tt-node'), (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - bounds.left + r.width / 2, y: r.top - bounds.top + r.height / 2 };
    });
    paintCircuitMap(sceneEl, { bands, nodes, reached: current, dark: getTheme() === 'dark' });
  };

  const syncHeader = () => {
    const state = appStore.getState();
    const prog = state.profiles[profileId].turbo;
    const totalStars = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    const maxStars = TOTAL_TURBO_LEVELS * 3;
    const hasAffordable = getAffordableTurboCar(prog.unlockedCarIds, prog.coinBank) !== null;

    soundBtn.innerHTML = state.audio.muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!state.audio.muted));

    starsNumEl.textContent = String(totalStars);
    starsBankEl.setAttribute('aria-label', `${totalStars} of ${maxStars} stars`);

    coinsNumEl.textContent = String(prog.coinBank);
    coinsBtn.setAttribute('aria-label', `${prog.coinBank} coins, open Garage`);
    coinsBtn.classList.toggle('is-affordable', hasAffordable);

    garageBtn.classList.toggle('is-affordable', hasAffordable);
    affordMark.hidden = !hasAffordable;

    for (const btn of diffBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.diff === state.tinyTurboDifficulty));
    }
  };

  const syncCircuit = () => {
    const prog = progress();
    const key = circuitKey(prog);
    if (key === shownKey) return;
    shownKey = key;
    current = Math.min(TOTAL_TURBO_LEVELS, Math.max(1, prog.highestUnlockedLevel));
    bandsEl.innerHTML = TURBO_WORLDS.map((world) => bandHtml(world, prog, current)).join('');
    paintScene();
  };

  syncHeader();
  syncCircuit();
  find('.tt-node.is-current').scrollIntoView({ behavior: 'auto', block: 'center' });

  const onTap = (selector: string, action: () => void) =>
    find(selector).addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      action();
    });

  onTap('[data-act="home"]', onExitToHub);
  onTap('[data-act="garage"]', onOpenGarage);
  onTap('[data-act="coins"]', onOpenGarage);
  onTap('[data-act="parent"]', onOpenParentGate);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  for (const btn of diffBtns) {
    btn.addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      const diff = btn.dataset.diff as TinyTurboDifficulty | undefined;
      if (diff === 'toddler' || diff === 'arcade' || diff === 'pro') {
        appStore.setTinyTurboDifficulty(diff);
      }
    });
  }

  bandsEl.addEventListener('click', (e) => {
    const node = (e.target as Element).closest<HTMLButtonElement>('.tt-node:not(:disabled)');
    if (!node) return;
    audioManager.unlock();
    audioManager.playTap();
    onSelectLevel(Number(node.dataset.levelId));
  });

  const unsubscribeStore = appStore.subscribe(() => {
    syncHeader();
    syncCircuit();
  });
  const unsubscribeTheme = subscribeTheme(paintScene);

  let shownSize = `${circuitEl.clientWidth}x${circuitEl.clientHeight}`;
  const observer = new ResizeObserver(() => {
    const size = `${circuitEl.clientWidth}x${circuitEl.clientHeight}`;
    if (size === shownSize) return;
    shownSize = size;
    paintScene();
  });
  observer.observe(circuitEl);

  return () => {
    observer.disconnect();
    unsubscribeTheme();
    unsubscribeStore();
  };
}
