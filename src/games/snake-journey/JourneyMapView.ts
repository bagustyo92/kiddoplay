import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { ProfileId, SnakeProgress } from '../../core/types';
import { getTheme, subscribeTheme } from '../../ui/theme';
import { CONTROL_ICONS, leafNodeSvg, OBJECT_ICONS, snakePictureSvg, worldEmblemSvg } from './icons';
import { paintJourney } from './journeyScene';
import { LEVELS, WORLDS } from './levels';
import type { StageConfig, WorldTheme } from './types';
import { getHatById, getSkinById } from './wardrobe';

export interface JourneyMapOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onSelectLevel: (levelId: number) => void;
  onOpenWardrobe: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

const STARS = [1, 2, 3] as const;

/** Leaf centres inside a world band, in percent. Uneven on purpose, so the vine wanders. */
const SPOTS: ReadonlyArray<readonly [x: number, y: number]> = [
  [29, 41], [69, 75],
  [73, 39], [32, 73],
  [27, 41], [66, 74],
  [71, 39], [40, 74],
];

/** Everything the leaves and signs show. If it did not change, a store update needs no redraw. */
function journeyKey(prog: SnakeProgress): string {
  const { highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedSkinId, selectedHatId } = prog;
  return JSON.stringify([highestUnlockedLevel, starsByLevel, highScoresByLevel, selectedSkinId, selectedHatId]);
}

function stageLabel(stage: StageConfig, unlocked: boolean, stars: number, best: number): string {
  if (!unlocked) return `Stage ${stage.id}, locked`;
  return `Stage ${stage.id}, ${stars} of 3 stars${best > 0 ? `, best ${best}` : ''}`;
}

function nodeHtml(stage: StageConfig, prog: SnakeProgress, current: number): string {
  const unlocked = stage.id <= current;
  const isCurrent = stage.id === current;
  const stars = prog.starsByLevel[stage.id] ?? 0;
  const best = prog.highScoresByLevel[stage.id] ?? 0;
  const [x, y] = SPOTS[(stage.id - 1) % SPOTS.length];
  const state = !unlocked ? 'is-locked' : isCurrent ? 'is-current' : 'is-open';
  const skin = getSkinById(prog.selectedSkinId);
  const hat = getHatById(prog.selectedHatId);

  return `
    <button class="sj-node ${state}" type="button" data-level-id="${stage.id}" style="left:${x}%;top:${y}%"
      ${unlocked ? '' : 'disabled'} aria-label="${stageLabel(stage, unlocked, stars, best)}"
      ${isCurrent ? 'aria-current="step"' : ''}>
      <span class="sj-node-leaf">
        ${leafNodeSvg(unlocked)}
        ${unlocked ? `<b class="sj-node-num">${stage.id}</b>` : `<span class="sj-node-lock">${CONTROL_ICONS.lock}</span>`}
        ${isCurrent ? `<span class="sj-node-snake">${snakePictureSvg(skin, hat, 'whole', true)}</span><span class="sj-node-play">${CONTROL_ICONS.play}</span>` : ''}
      </span>
      ${
        unlocked
          ? `<span class="sj-node-tag">
              <span class="sj-node-stars">${STARS.map((n) => `<span class="sj-star">${stars >= n ? OBJECT_ICONS.star : OBJECT_ICONS.starHollow}</span>`).join('')}</span>
              ${best > 0 ? `<span class="sj-node-best"><span class="sj-node-cup">${OBJECT_ICONS.trophy}</span>${best}</span>` : ''}
            </span>`
          : `<span class="sj-node-tag sj-node-tag-locked">${stage.id}</span>`
      }
    </button>`;
}

function bandHtml(world: WorldTheme, prog: SnakeProgress, current: number): string {
  const stages = LEVELS.filter((l) => l.worldId === world.id);
  const earned = stages.reduce((sum, l) => sum + (prog.starsByLevel[l.id] ?? 0), 0);
  return `
    <section class="sj-band" data-world="${world.id}" aria-labelledby="sj-world-${world.id}">
      <div class="sj-sign">
        <span class="sj-sign-emblem">${worldEmblemSvg(world.id)}</span>
        <h2 class="sj-sign-name" id="sj-world-${world.id}">${world.name}</h2>
        <span class="sj-sign-stars" role="img" aria-label="${earned} of ${stages.length * 3} stars">
          <span class="sj-star">${OBJECT_ICONS.star}</span>${earned}/${stages.length * 3}
        </span>
      </div>
      ${stages.map((stage) => nodeHtml(stage, prog, current)).join('')}
    </section>`;
}

export function mountJourneyMap({
  container,
  profileId,
  onSelectLevel,
  onOpenWardrobe,
  onExitToHub,
  onOpenParentGate,
}: JourneyMapOptions): () => void {
  const progress = () => appStore.getState().profiles[profileId].snake;

  container.innerHTML = `
    <div class="sj-root sj-map">
      <header class="sj-topbar">
        <button class="sj-btn" type="button" data-act="home" aria-label="All games">${CONTROL_ICONS.home}</button>
        <h1 class="sj-title">Snake Journey</h1>
        <span class="sj-total" role="img"><span class="sj-star">${OBJECT_ICONS.star}</span><span class="sj-total-num"></span></span>
        <button class="sj-btn" type="button" data-act="outfits" aria-label="Snake outfits">${OBJECT_ICONS.hat}</button>
        <button class="sj-btn" type="button" data-act="sound" aria-label="Sound"></button>
        <button class="sj-btn" type="button" data-act="parent" aria-label="Parent settings">${CONTROL_ICONS.gear}</button>
      </header>
      <main class="sj-scroll">
        <div class="sj-journey">
          <canvas class="sj-journey-scene" aria-hidden="true"></canvas>
          <div class="sj-bands"></div>
        </div>
      </main>
    </div>
  `;

  const find = <T extends Element>(selector: string): T => container.querySelector<T>(selector)!;
  const journeyEl = find<HTMLElement>('.sj-journey');
  const bandsEl = find<HTMLElement>('.sj-bands');
  const sceneEl = find<HTMLCanvasElement>('.sj-journey-scene');
  const soundBtn = find<HTMLButtonElement>('[data-act="sound"]');
  const totalEl = find<HTMLElement>('.sj-total');

  let shownKey = '';
  let current = 1;

  const paintScene = () => {
    const bounds = journeyEl.getBoundingClientRect();
    const bands = Array.from(bandsEl.children, (el) => {
      const r = el.getBoundingClientRect();
      return { world: (el as HTMLElement).dataset.world as WorldTheme['id'], top: r.top - bounds.top, height: r.height };
    });
    const leaves = Array.from(bandsEl.querySelectorAll('.sj-node'), (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - bounds.left + r.width / 2, y: r.top - bounds.top + r.height / 2 };
    });
    paintJourney(sceneEl, { bands, leaves, reached: current, dark: getTheme() === 'dark' });
  };

  const showSound = () => {
    const { muted } = appStore.getState().audio;
    soundBtn.innerHTML = muted ? CONTROL_ICONS.soundOff : CONTROL_ICONS.soundOn;
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };

  const showJourney = () => {
    const prog = progress();
    const key = journeyKey(prog);
    if (key === shownKey) return;
    shownKey = key;
    current = Math.min(LEVELS.length, prog.highestUnlockedLevel);
    const total = Object.values(prog.starsByLevel).reduce((sum, n) => sum + n, 0);
    find<HTMLElement>('.sj-total-num').textContent = String(total);
    totalEl.setAttribute('aria-label', `${total} of ${LEVELS.length * 3} stars`);
    bandsEl.innerHTML = WORLDS.map((world) => bandHtml(world, prog, current)).join('');
    paintScene();
  };

  showSound();
  showJourney();
  find('.sj-node.is-current').scrollIntoView({ behavior: 'auto', block: 'center' });

  const onTap = (selector: string, action: () => void) =>
    find(selector).addEventListener('click', () => {
      audioManager.unlock();
      audioManager.playTap();
      action();
    });
  onTap('[data-act="home"]', onExitToHub);
  onTap('[data-act="outfits"]', onOpenWardrobe);
  onTap('[data-act="parent"]', onOpenParentGate);

  soundBtn.addEventListener('click', () => {
    audioManager.unlock();
    const muted = appStore.toggleMute();
    audioManager.applySettings(appStore.getState().audio);
    if (!muted) audioManager.playTap();
  });

  bandsEl.addEventListener('click', (e) => {
    const node = (e.target as Element).closest<HTMLButtonElement>('.sj-node:not(:disabled)');
    if (!node) return;
    audioManager.unlock();
    audioManager.playTap();
    onSelectLevel(Number(node.dataset.levelId));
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
