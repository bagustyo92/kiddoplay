import { audioManager } from '../../core/audio';
import { appStore } from '../../core/storage';
import type { LogicLandProgress, LogicWorldId, ProfileId } from '../../core/types';
import { LOGIC_ACHIEVEMENTS } from './achievements';
import { getLogicWorld, getStagesForWorld, LOGIC_WORLDS, TOTAL_LOGIC_LAND_STAGES } from './catalog';
import { heldControl } from './dialog';
import { picture } from './glyphs';
import { CONTROLS, star, starRow } from './icons';
import { WONDER_TOYS } from './island';
import { renderPawn } from './pawn';
import { renderIsland } from './toys';
import { resolveLabel, type LogicStageDef } from './types';
import { worldCrest, worldStyle } from './worlds';

export interface LogicMapViewOptions {
  container: HTMLElement;
  profileId: ProfileId;
  initialWorldId: LogicWorldId | null;
  /** World square the pawn was last seen on. */
  pawnWorldId: LogicWorldId | null;
  onSelectWorldChange: (worldId: LogicWorldId | null) => void;
  onPlayStage: (stageId: number) => void;
  onPlayMixAdventure: () => void;
  onOpenIsland: () => void;
  onOpenTrophies: () => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

type Cell = readonly [column: number, row: number];
type Heading = 'right' | 'left' | 'down' | 'none';

/** Clockwise ring of 12 squares: 5 x 3 on a wide screen, 3 x 5 on a tall one. */
const RING_WIDE: readonly Cell[] = [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3], [1, 2]];
const RING_TALL: readonly Cell[] = [[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [3, 4], [3, 5], [2, 5], [1, 5], [1, 4], [1, 3], [1, 2]];
const ISLAND_SQUARE = 6;
const TROPHY_SQUARE = 11;

/** Snake path of 12 squares, so the way forward is always the neighbouring square. */
const snake = (columns: number): readonly Cell[] =>
  Array.from({ length: 12 }, (_, i) => {
    const row = Math.floor(i / columns);
    const along = i % columns;
    return [row % 2 ? columns - along : along + 1, row + 1] as const;
  });
const SNAKE_WIDE = snake(4);
const SNAKE_TALL = snake(3);

/** World, position and tilt of the loose squares around the die. */
const MIX_SQUARES: ReadonlyArray<readonly [LogicWorldId, number, number, number]> = [
  ['countries', 8, 27, -12],
  ['music', 12, 74, 9],
  ['nature', 88, 26, 11],
  ['colors', 92, 74, -8],
];

const heading = (path: readonly Cell[], i: number): Heading => {
  const next = path[i + 1];
  if (!next) return 'none';
  if (next[1] !== path[i][1]) return 'down';
  return next[0] > path[i][0] ? 'right' : 'left';
};

const place = (wide: Cell, tall: Cell): string => `--wide:${wide[1]}/${wide[0]};--tall:${tall[1]}/${tall[0]}`;

const isCleared = (progress: LogicLandProgress, stage: LogicStageDef): boolean => (progress.starsByStage[stage.stageId] ?? 0) >= 1;

export function mountLogicMapView(opts: LogicMapViewOptions): () => void {
  let selectedWorldId: LogicWorldId | null = opts.initialWorldId;
  let pawnWorldId = opts.pawnWorldId;

  opts.container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'll-root ll-map-screen';
  opts.container.appendChild(root);

  const isMuted = () => appStore.getState().audio.muted;

  const soundButton = () => `
    <button type="button" class="ll-btn ll-mute-btn" aria-label="Sound" aria-pressed="${!isMuted()}">
      ${isMuted() ? CONTROLS.soundOff : CONTROLS.soundOn}
    </button>`;

  const newMark = (count: number) => (count > 0 ? `<span class="ll-new">${count}</span>` : '');

  const pawn = () => `<span class="ll-pawn">${renderPawn(opts.profileId)}</span>`;

  const boardHtml = (): string => {
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const spoken = lang === 'off' ? 'id' : lang;
    const progress = state.profiles[opts.profileId].logicLand;
    const totalStars = Object.values(progress.starsByStage).reduce((sum, n) => sum + n, 0);
    const maxStars = TOTAL_LOGIC_LAND_STAGES * 3;

    const worldSquare = (index: number): string => {
      const world = LOGIC_WORLDS[index];
      const square = index + (index + 1 >= ISLAND_SQUARE ? 2 : 1);
      const stages = getStagesForWorld(world.id);
      const stars = stages.reduce((sum, s) => sum + (progress.starsByStage[s.stageId] ?? 0), 0);
      const unlocked = progress.unlockedStageByWorld[world.id] ?? 1;
      const crowned = stages.every((s) => isCleared(progress, s));
      const name = resolveLabel(world.title, lang);
      const pips = stages
        .map((s) => {
          const earned = progress.starsByStage[s.stageId] ?? 0;
          return `<i class="${earned >= 3 ? 'is-gold' : earned >= 1 ? 'is-done' : s.stageNumber <= unlocked ? 'is-open' : ''}"></i>`;
        })
        .join('');
      return `
        <button type="button" class="ll-square ll-square-world" data-world-id="${world.id}"
          style="${place(RING_WIDE[square], RING_TALL[square])};${worldStyle(world.id)}"
          aria-label="${resolveLabel(world.title, spoken)}, ${stars} / 30">
          <span class="ll-pips">${pips}</span>
          <span class="ll-square-art">${worldCrest(world.id)}</span>
          ${name ? `<span class="ll-square-name">${name}</span>` : ''}
          <span class="ll-count">${star()}<b>${stars}</b><small>/30</small></span>
          ${crowned ? `<span class="ll-crown">${picture('👑')}</span>` : ''}
          ${pawnWorldId === world.id ? pawn() : ''}
        </button>`;
    };

    const start = `
      <div class="ll-square ll-square-start" style="${place(RING_WIDE[0], RING_TALL[0])}" role="img" aria-label="${totalStars} / ${maxStars}">
        <span class="ll-square-art">${star()}</span>
        <span class="ll-count"><b>${totalStars}</b><small>/${maxStars}</small></span>
        ${pawnWorldId ? '' : pawn()}
      </div>`;
    const island = `
      <button type="button" class="ll-square ll-square-island ll-island-pill" style="${place(RING_WIDE[ISLAND_SQUARE], RING_TALL[ISLAND_SQUARE])}" aria-label="Wonder Island">
        <span class="ll-square-art">${renderIsland()}</span>
        <span class="ll-count"><b>${progress.unlockedToyIds.length}</b><small>/${WONDER_TOYS.length}</small></span>
        ${newMark(progress.unseenToyIds.length)}
      </button>`;
    const trophies = `
      <button type="button" class="ll-square ll-square-trophy ll-trophy-pill" style="${place(RING_WIDE[TROPHY_SQUARE], RING_TALL[TROPHY_SQUARE])}" aria-label="Trophies">
        <span class="ll-square-art">${picture('🏆')}</span>
        <span class="ll-count"><b>${progress.unlockedAchievementIds.length}</b><small>/${LOGIC_ACHIEVEMENTS.length}</small></span>
        ${newMark(progress.unseenAchievementIds.length)}
      </button>`;

    const worlds = LOGIC_WORLDS.map((_, i) => worldSquare(i));
    const beforeIsland = ISLAND_SQUARE - 1;

    return `
      <header class="ll-bar">
        <button type="button" class="ll-btn ll-hub-btn" aria-label="Home">${CONTROLS.home}</button>
        <h1 class="ll-title">Logic Land</h1>
        <div class="ll-bar-end">
          ${soundButton()}
          <button type="button" class="ll-btn ll-gear-btn" aria-label="Parent Settings">${CONTROLS.gear}</button>
        </div>
      </header>
      <main class="ll-gameboard">
        ${start}
        ${worlds.slice(0, beforeIsland).join('')}
        ${island}
        ${worlds.slice(beforeIsland).join('')}
        ${trophies}
        <div class="ll-centre">
          <button type="button" class="ll-mix">
            ${MIX_SQUARES.map(([id, x, y, turn]) => `<span class="ll-mix-square" style="--x:${x}%;--y:${y}%;--turn:${turn}deg;${worldStyle(id)}">${worldCrest(id)}</span>`).join('')}
            <span class="ll-mix-die">${picture('🎲')}</span>
            <span class="ll-mix-name">${lang === 'en' ? 'Mix Adventure' : 'Petualangan Mix'}</span>
          </button>
        </div>
      </main>`;
  };

  const trailHtml = (worldId: LogicWorldId): string => {
    const state = appStore.getState();
    const lang = state.logicLandSettings.labelLang;
    const spoken = lang === 'off' ? 'id' : lang;
    const progress = state.profiles[opts.profileId].logicLand;
    const world = getLogicWorld(worldId);
    const stages = getStagesForWorld(worldId);
    const unlockedMax = progress.unlockedStageByWorld[worldId] ?? 1;
    const worldStars = stages.reduce((sum, s) => sum + (progress.starsByStage[s.stageId] ?? 0), 0);
    const crowned = stages.every((s) => isCleared(progress, s));
    const frontier = stages.find((s) => s.stageNumber === unlockedMax && !isCleared(progress, s));

    const step = (i: number, cls: string, inner: string): string => `
      <div class="ll-step ${cls} wide-${heading(SNAKE_WIDE, i)} tall-${heading(SNAKE_TALL, i)}" style="${place(SNAKE_WIDE[i], SNAKE_TALL[i])}">${inner}</div>`;

    const home = step(0, 'is-home', `
      <div class="ll-step-face">
        <span class="ll-step-art">${worldCrest(worldId)}</span>
        <span class="ll-count">${star()}<b>${worldStars}</b><small>/30</small></span>
      </div>`);

    const goal = step(11, `is-goal ${crowned ? 'is-won' : ''}`, `
      <div class="ll-step-face" role="img" aria-label="${crowned ? 'Crown' : 'Crown, locked'}">
        <span class="ll-step-art">${picture('👑', { silhouette: !crowned })}</span>
      </div>
      ${crowned && !frontier ? pawn() : ''}`);

    const squares = stages.map((stage, i) => {
      const stars = progress.starsByStage[stage.stageId] ?? 0;
      const unlocked = stage.stageNumber <= unlockedMax;
      const isNext = stage === frontier;
      const name = resolveLabel(stage.title, spoken);
      return step(i + 1, `${unlocked ? 'is-open' : 'is-locked'} is-tier-${stage.tier}`, `
        <button type="button" class="ll-step-face" data-stage-id="${stage.stageId}" ${unlocked ? '' : 'disabled'}
          aria-label="${stage.stageNumber}. ${name}${unlocked ? `, ${stars} / 3` : ''}">
          <span class="ll-step-num">${stage.stageNumber}</span>
          <span class="ll-step-art">${unlocked ? picture(stage.icon) : picture('🔒')}</span>
          <span class="ll-step-stars">${unlocked ? starRow(stars) : ''}</span>
        </button>
        ${isNext ? pawn() : ''}`);
    });

    return `
      <header class="ll-bar" style="${worldStyle(worldId)}">
        <button type="button" class="ll-btn ll-back-worlds-btn" aria-label="All Worlds">${CONTROLS.back}</button>
        <h1 class="ll-title">${resolveLabel(world.title, spoken)}</h1>
        <div class="ll-bar-end">
          <button type="button" class="ll-btn ll-btn-art ll-island-pill" aria-label="Wonder Island">
            ${renderIsland()}${newMark(progress.unseenToyIds.length)}
          </button>
          ${soundButton()}
        </div>
      </header>
      <main class="ll-trail" style="${worldStyle(worldId)}">
        ${home}${squares.join('')}${goal}
      </main>`;
  };

  const on = (selector: string, action: () => void) =>
    root.querySelector(selector)?.addEventListener('click', () => {
      audioManager.playTap();
      action();
    });

  const showWorld = (worldId: LogicWorldId | null) => {
    selectedWorldId = worldId;
    pawnWorldId = worldId ?? pawnWorldId;
    opts.onSelectWorldChange(worldId);
    render();
  };

  const render = () => {
    const held = root.contains(document.activeElement) ? heldControl(document.activeElement as HTMLElement) : '';
    root.innerHTML = selectedWorldId ? trailHtml(selectedWorldId) : boardHtml();

    on('.ll-hub-btn', opts.onExitToHub);
    on('.ll-gear-btn', opts.onOpenParentGate);
    on('.ll-island-pill', opts.onOpenIsland);
    on('.ll-trophy-pill', opts.onOpenTrophies);
    root.querySelector('.ll-mix')?.addEventListener('click', () => {
      audioManager.playPowerUp();
      opts.onPlayMixAdventure();
    });
    root.querySelector('.ll-mute-btn')?.addEventListener('click', () => {
      appStore.toggleMute();
      if (!isMuted()) audioManager.playTap();
    });
    on('.ll-back-worlds-btn', () => {
      const from = selectedWorldId;
      showWorld(null);
      root.querySelector<HTMLElement>(`[data-world-id="${from}"]`)?.focus({ preventScroll: true });
    });
    root.querySelectorAll<HTMLButtonElement>('[data-world-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        showWorld(btn.dataset.worldId as LogicWorldId);
        root.querySelector<HTMLElement>('.ll-back-worlds-btn')?.focus({ preventScroll: true });
      });
    });
    root.querySelectorAll<HTMLButtonElement>('[data-stage-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        opts.onPlayStage(Number(btn.dataset.stageId));
      });
    });

    if (held) root.querySelector<HTMLElement>(held)?.focus({ preventScroll: true });
  };

  const unsubscribe = appStore.subscribe(() => render());
  render();

  return () => {
    unsubscribe();
    root.remove();
  };
}
