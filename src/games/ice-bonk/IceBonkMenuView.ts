import { audioManager } from '../../core/audio';
import { appStore, getIceBonkTotalStars } from '../../core/storage';
import type { ProfileId } from '../../core/types';
import {
  ICE_BONK_AMBIENCES,
  ICE_BONK_ARENAS,
  ICE_BONK_CUP_ROUNDS,
  ICE_BONK_GOALIES,
  ICE_BONK_SKATERS,
  getArenaDef,
  getCupRoundDef,
  getGoalieDef,
  getSkaterDef,
} from './catalog';
import {
  iconAmbience,
  iconArena,
  iconBack,
  iconBonkShield,
  iconBrandPuck,
  iconClassicGoal,
  iconCpu,
  iconCrown,
  iconCup,
  iconGear,
  iconGoalieAvatar,
  iconLock,
  iconOnePlayer,
  iconPlay,
  iconPowerUp,
  iconSkaterAvatar,
  iconStar,
  iconTwoPlayers,
} from './icons';
import {
  MAX_ICE_BONK_STARS,
  type IceBonkAmbienceId,
  type IceBonkArenaId,
  type IceBonkDifficulty,
  type IceBonkDuration,
  type IceBonkGoalieId,
  type IceBonkMatchConfig,
  type IceBonkMode,
  type IceBonkRule,
  type IceBonkSkaterId,
} from './types';

export interface IceBonkMenuOptions {
  container: HTMLElement;
  profileId: ProfileId;
  onStartMatch: (config: IceBonkMatchConfig) => void;
  onExitToHub: () => void;
  onOpenParentGate: () => void;
}

export interface IceBonkMenuHandle {
  unmount: () => void;
  refresh: () => void;
}

type TopTab = 'match' | 'cup';
type BlueController = '1p' | 'cpu';
type RedController = 'cpu' | '2p';

function formatDuration(sec: IceBonkDuration): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function renderStatBars(value: number, label: string): string {
  let pips = '';
  for (let i = 1; i <= 5; i++) {
    pips += `<span class="ib-pip${i <= value ? ' is-filled' : ''}"></span>`;
  }
  return `<div class="ib-stat-row" aria-label="${label} ${value} of 5">
    <span class="ib-stat-lbl">${label}</span>
    <span class="ib-pip-track" aria-hidden="true">${pips}</span>
  </div>`;
}

function renderUnlockHintText(cupRound: number, stars: number): string {
  if (cupRound > 0 && stars > 0) return `Round ${cupRound} or ${stars} stars`;
  if (cupRound > 0) return `Round ${cupRound}`;
  return `${stars} stars`;
}

function renderUnlockHintHtml(cupRound: number, stars: number): string {
  if (cupRound > 0 && stars > 0) {
    return `<span>R${cupRound} / ${stars}</span><span class="ib-hint-star">${iconStar(true)}</span>`;
  }
  if (cupRound > 0) {
    return `<span>R${cupRound}</span>`;
  }
  return `<span>${stars}</span><span class="ib-hint-star">${iconStar(true)}</span>`;
}

export function mountIceBonkMenuView(opts: IceBonkMenuOptions): IceBonkMenuHandle {
  const { container, profileId, onStartMatch, onExitToHub, onOpenParentGate } = opts;

  let unmounted = false;
  let topTab: TopTab = 'match';
  let blueCtrl: BlueController = '1p';
  let redCtrl: RedController = 'cpu';
  let activeEditTeam: 0 | 1 = 0;

  let activeRule: IceBonkRule = 'classic';
  let activeDuration: IceBonkDuration = 90;
  let powerUpsEnabled = true;
  let difficulty: IceBonkDifficulty = 'easy';

  const initialIb = appStore.getState().profiles[profileId].iceBonk;
  let redSkater: IceBonkSkaterId =
    initialIb.selectedSkaterId === 'foxy' ? 'bibi' : 'foxy';
  let redGoalie: IceBonkGoalieId =
    initialIb.selectedGoalieId === 'frosty' ? 'wally' : 'frosty';

  // Pick the highest unlocked Cup round that has not yet earned stars, else round 1.
  let selectedCupRound = (() => {
    const prog = appStore.getState().profiles[profileId].iceBonk;
    for (let r = 1; r <= prog.highestCupRound; r++) {
      if ((prog.cupStarsByRound[r] ?? 0) === 0) return r;
    }
    return Math.max(1, Math.min(ICE_BONK_CUP_ROUNDS.length, prog.highestCupRound));
  })();

  const getMatchMode = (): IceBonkMode => {
    if (topTab === 'cup') return 'cup-1p';
    if (blueCtrl === 'cpu' && redCtrl === 'cpu') return 'cpu-demo';
    if (blueCtrl === '1p' && redCtrl === '2p') return 'versus-2p';
    return 'quick-1p';
  };

  const render = () => {
    if (unmounted) return;
    const state = appStore.getState();
    const ib = state.profiles[profileId].iceBonk;
    const settings = state.iceBonkSettings;
    const totalStars = getIceBonkTotalStars(ib);
    const matchMode = getMatchMode();
    const hasCpu = blueCtrl === 'cpu' || redCtrl === 'cpu';

    const blueSkater = (ib.selectedSkaterId as IceBonkSkaterId) || 'pip';
    const blueGoalie = (ib.selectedGoalieId as IceBonkGoalieId) || 'wally';
    const selectedArenaId = (ib.selectedArenaId as IceBonkArenaId) || 'toybox-stadium';
    const selectedAmbienceId = (ib.selectedAmbienceId as IceBonkAmbienceId) || 'sunny';

    // Keep Red picks valid if unlocks changed
    if (!ib.unlockedSkaterIds.includes(redSkater)) {
      redSkater = blueSkater === 'bibi' ? 'pip' : 'bibi';
    }
    if (!ib.unlockedGoalieIds.includes(redGoalie)) {
      redGoalie = blueGoalie === 'frosty' ? 'wally' : 'frosty';
    }
    selectedCupRound = Math.max(1, Math.min(ib.highestCupRound, selectedCupRound));

    const editingRed = topTab === 'match' && activeEditTeam === 1;
    const activeSkaterId = editingRed ? redSkater : blueSkater;
    const activeGoalieId = editingRed ? redGoalie : blueGoalie;

    const blueSkaterDef = getSkaterDef(blueSkater);
    const blueGoalieDef = getGoalieDef(blueGoalie);
    const redSkaterDef = getSkaterDef(redSkater);
    const redGoalieDef = getGoalieDef(redGoalie);

    const prevScroll = container.querySelector<HTMLElement>('.ib-menu-scroll')?.scrollTop ?? 0;

    const modeTabsHtml = `
      <div class="ib-mode-tabs" role="tablist" aria-label="Game mode">
        <button type="button" role="tab" class="ib-mode-tab${topTab === 'match' ? ' is-selected' : ''}"
          data-top-tab="match" aria-selected="${topTab === 'match'}" tabindex="${topTab === 'match' ? '0' : '-1'}">
          <span class="ib-tab-ico">${iconTwoPlayers()}</span>
          <span>Match</span>
        </button>
        <button type="button" role="tab" class="ib-mode-tab${topTab === 'cup' ? ' is-selected' : ''}"
          data-top-tab="cup" aria-selected="${topTab === 'cup'}" tabindex="${topTab === 'cup' ? '0' : '-1'}">
          <span class="ib-tab-ico">${iconCup()}</span>
          <span>5-Round Cup</span>
        </button>
      </div>
    `;

    const matchupSlotsHtml =
      topTab === 'match'
        ? `<div class="ib-matchup-slots" role="group" aria-label="Matchup teams">
            <div class="ib-team-slot ib-team-slot--blue${activeEditTeam === 0 ? ' is-editing' : ''}" data-slot-team="0">
              <div class="ib-ctrl-toggle" role="group" aria-label="Blue team controller">
                <button type="button" class="ib-ctrl-pill ib-ctrl-pill--blue${blueCtrl === '1p' ? ' is-selected' : ''}"
                  data-blue-ctrl="1p" aria-pressed="${blueCtrl === '1p'}">
                  <span class="ib-ctrl-ico">${iconOnePlayer()}</span>
                  <span>1P</span>
                </button>
                <button type="button" class="ib-ctrl-pill ib-ctrl-pill--blue${blueCtrl === 'cpu' ? ' is-selected' : ''}"
                  data-blue-ctrl="cpu" aria-pressed="${blueCtrl === 'cpu'}">
                  <span class="ib-ctrl-ico">${iconCpu()}</span>
                  <span>CPU</span>
                </button>
              </div>
              <button type="button" class="ib-slot-pick" data-edit-team="0" aria-pressed="${activeEditTeam === 0}"
                aria-label="Edit Blue team: ${blueSkaterDef.name} and ${blueGoalieDef.name}">
                <span class="ib-slot-portraits" aria-hidden="true">
                  <span class="ib-slot-av ib-slot-av--skater">${iconSkaterAvatar(blueSkater)}</span>
                  <span class="ib-slot-av ib-slot-av--goalie">${iconGoalieAvatar(blueGoalie)}</span>
                </span>
                <span class="ib-slot-meta">
                  <span class="ib-slot-team">Blue</span>
                  <span class="ib-slot-names">${blueSkaterDef.name}</span>
                  <span class="ib-slot-goalie">${blueGoalieDef.name}</span>
                </span>
              </button>
            </div>

            <div class="ib-team-slot ib-team-slot--red${activeEditTeam === 1 ? ' is-editing' : ''}" data-slot-team="1">
              <div class="ib-ctrl-toggle" role="group" aria-label="Red team controller">
                <button type="button" class="ib-ctrl-pill ib-ctrl-pill--red${redCtrl === 'cpu' ? ' is-selected' : ''}"
                  data-red-ctrl="cpu" aria-pressed="${redCtrl === 'cpu'}">
                  <span class="ib-ctrl-ico">${iconCpu()}</span>
                  <span>CPU</span>
                </button>
                <button type="button" class="ib-ctrl-pill ib-ctrl-pill--red${redCtrl === '2p' ? ' is-selected' : ''}"
                  data-red-ctrl="2p" aria-pressed="${redCtrl === '2p'}">
                  <span class="ib-ctrl-ico">${iconTwoPlayers()}</span>
                  <span>2P</span>
                </button>
              </div>
              <button type="button" class="ib-slot-pick" data-edit-team="1" aria-pressed="${activeEditTeam === 1}"
                aria-label="Edit Red team: ${redSkaterDef.name} and ${redGoalieDef.name}">
                <span class="ib-slot-portraits" aria-hidden="true">
                  <span class="ib-slot-av ib-slot-av--skater">${iconSkaterAvatar(redSkater)}</span>
                  <span class="ib-slot-av ib-slot-av--goalie">${iconGoalieAvatar(redGoalie)}</span>
                </span>
                <span class="ib-slot-meta">
                  <span class="ib-slot-team">Red</span>
                  <span class="ib-slot-names">${redSkaterDef.name}</span>
                  <span class="ib-slot-goalie">${redGoalieDef.name}</span>
                </span>
              </button>
            </div>
          </div>`
        : '';

    const rosterPanelHtml = `
      <section class="ib-panel ib-panel--roster" aria-label="Team roster">
        ${
          topTab === 'match'
            ? matchupSlotsHtml
            : `<div class="ib-panel-head">
                <h2 class="ib-panel-title">Your Team</h2>
              </div>`
        }
        <div class="ib-roster-head">
          <h2 class="ib-subhead">${
            topTab === 'match'
              ? editingRed
                ? 'Pick Red Skater'
                : 'Pick Blue Skater'
              : 'Skater'
          }</h2>
          <span class="ib-roster-count">${ib.unlockedSkaterIds.length} / ${ICE_BONK_SKATERS.length}</span>
        </div>
        <div class="ib-skater-grid" role="group" aria-label="Skaters">
          ${ICE_BONK_SKATERS.map((skater) => {
            const unlocked = ib.unlockedSkaterIds.includes(skater.id);
            const selected = activeSkaterId === skater.id;
            const otherEquipped =
              topTab === 'match' &&
              ((editingRed && blueSkater === skater.id) ||
                (!editingRed && redSkater === skater.id));
            const teamCls = editingRed ? ' is-red' : '';
            const hintText = renderUnlockHintText(skater.unlockCupRound, skater.unlockStars);
            return `<button type="button" class="ib-roster-tile${selected ? ' is-selected' : ''}${teamCls}${!unlocked ? ' is-locked' : ''}"
              data-skater="${skater.id}" ${unlocked ? '' : 'disabled'} aria-pressed="${selected}"
              aria-label="${skater.name}${unlocked ? '' : ', locked, ' + hintText}">
              ${
                otherEquipped
                  ? `<span class="ib-other-badge${editingRed ? ' is-blue' : ' is-red'}" aria-hidden="true">${editingRed ? 'B' : 'R'}</span>`
                  : ''
              }
              <span class="ib-avatar">${iconSkaterAvatar(skater.id)}</span>
              <span class="ib-tile-name">${skater.name}</span>
              ${
                unlocked
                  ? `<div class="ib-stat-group">
                      ${renderStatBars(skater.speedBar, 'SPD')}
                      ${renderStatBars(skater.shotBar, 'SHT')}
                      ${renderStatBars(skater.bonkBar, 'BNK')}
                    </div>`
                  : `<span class="ib-lock-tag"><span class="ib-lock-ico">${iconLock()}</span>${renderUnlockHintHtml(skater.unlockCupRound, skater.unlockStars)}</span>`
              }
            </button>`;
          }).join('')}
        </div>

        <div class="ib-divider" role="presentation"></div>
        <div class="ib-roster-head">
          <h3 class="ib-subhead">${
            topTab === 'match'
              ? editingRed
                ? 'Pick Red Goalie'
                : 'Pick Blue Goalie'
              : 'Goalie'
          }</h3>
          <span class="ib-roster-count">${ib.unlockedGoalieIds.length} / ${ICE_BONK_GOALIES.length}</span>
        </div>
        <div class="ib-goalie-grid" role="group" aria-label="Goalies">
          ${ICE_BONK_GOALIES.map((goalie) => {
            const unlocked = ib.unlockedGoalieIds.includes(goalie.id);
            const selected = activeGoalieId === goalie.id;
            const otherEquipped =
              topTab === 'match' &&
              ((editingRed && blueGoalie === goalie.id) ||
                (!editingRed && redGoalie === goalie.id));
            const teamCls = editingRed ? ' is-red' : '';
            const hintText = renderUnlockHintText(goalie.unlockCupRound, goalie.unlockStars);
            return `<button type="button" class="ib-goalie-tile${selected ? ' is-selected' : ''}${teamCls}${!unlocked ? ' is-locked' : ''}"
              data-goalie="${goalie.id}" ${unlocked ? '' : 'disabled'} aria-pressed="${selected}"
              aria-label="${goalie.name}${unlocked ? ', ' + goalie.tagline : ', locked, ' + hintText}">
              ${
                otherEquipped
                  ? `<span class="ib-other-badge${editingRed ? ' is-blue' : ' is-red'}" aria-hidden="true">${editingRed ? 'B' : 'R'}</span>`
                  : ''
              }
              <span class="ib-avatar ib-avatar--sm">${iconGoalieAvatar(goalie.id)}</span>
              <span class="ib-goalie-meta">
                <span class="ib-tile-name">${goalie.name}</span>
                <span class="ib-tile-sub">${
                  unlocked
                    ? goalie.tagline
                    : `<span class="ib-lock-inline">${iconLock()}</span>${renderUnlockHintHtml(goalie.unlockCupRound, goalie.unlockStars)}`
                }</span>
              </span>
            </button>`;
          }).join('')}
        </div>
      </section>
    `;

    let leftColumnHtml = '';
    let rightColumnHtml = '';
    let ctaLabel = 'PLAY!';
    let matchupText = '';

    if (topTab === 'cup') {
      const roundDef = getCupRoundDef(selectedCupRound);
      const rivalSkater = getSkaterDef(roundDef.rivalSkater);
      ctaLabel = `PLAY ROUND ${roundDef.round}`;
      matchupText = `${blueSkaterDef.name} vs ${rivalSkater.name}`;

      leftColumnHtml = `
        <section class="ib-panel ib-panel--cup" aria-label="Cup rounds">
          <div class="ib-panel-head">
            <h2 class="ib-panel-title">5-Round Cup</h2>
            <span class="ib-round-count">${ib.highestCupRound} / ${ICE_BONK_CUP_ROUNDS.length} open</span>
          </div>
          <div class="ib-cup-ladder">
            ${ICE_BONK_CUP_ROUNDS.map((round) => {
              const unlocked = round.round <= ib.highestCupRound;
              const earned = ib.cupStarsByRound[round.round] ?? 0;
              const selected = selectedCupRound === round.round;
              const rSkater = getSkaterDef(round.rivalSkater);
              const rGoalie = getGoalieDef(round.rivalGoalie);
              const arena = getArenaDef(round.arenaId);
              const starsHtml = [1, 2, 3]
                .map((idx) => `<span class="ib-cup-star">${iconStar(idx <= earned)}</span>`)
                .join('');
              return `<button type="button" class="ib-cup-row${selected ? ' is-selected' : ''}${!unlocked ? ' is-locked' : ''}${round.isBoss ? ' is-boss' : ''}"
                data-cup-round="${round.round}" ${unlocked ? '' : 'disabled'} aria-pressed="${selected}"
                aria-label="Round ${round.round}: ${round.title}${unlocked ? `, ${earned} of 3 stars` : ', locked'}">
                <span class="ib-cup-num">${round.isBoss ? iconCrown() : round.round}</span>
                <span class="ib-cup-arena">${iconArena(round.arenaId)}</span>
                <span class="ib-cup-info">
                  <span class="ib-cup-title">${round.title}</span>
                  <span class="ib-cup-meta">${arena.name} · ${rSkater.name}</span>
                </span>
                <span class="ib-cup-rivals" aria-hidden="true">
                  <span class="ib-mini-av">${iconSkaterAvatar(rSkater.id)}</span>
                  <span class="ib-mini-av">${iconGoalieAvatar(rGoalie.id)}</span>
                </span>
                <span class="ib-cup-stars">${unlocked ? starsHtml : `<span class="ib-lock-ico">${iconLock()}</span>`}</span>
              </button>`;
            }).join('')}
          </div>
        </section>
      `;
      rightColumnHtml = rosterPanelHtml;
    } else {
      const selectedArena = getArenaDef(selectedArenaId);
      const blueTag = blueCtrl === 'cpu' ? 'CPU' : '1P';
      const redTag = redCtrl === '2p' ? '2P' : 'CPU';
      ctaLabel = matchMode === 'cpu-demo' ? 'WATCH!' : 'PLAY!';
      matchupText = `${blueTag} ${blueSkaterDef.name} vs ${redTag} ${redSkaterDef.name} · ${selectedArena.name}`;

      leftColumnHtml = rosterPanelHtml;
      rightColumnHtml = `
        <section class="ib-panel ib-panel--rink" aria-label="Arena and mood">
          <h2 class="ib-panel-title">Arena</h2>
          <div class="ib-arena-grid" role="group" aria-label="Arenas">
            ${ICE_BONK_ARENAS.map((arena) => {
              const selected = selectedArenaId === arena.id;
              const won = ib.wonArenaIds.includes(arena.id);
              return `<button type="button" class="ib-arena-tile${selected ? ' is-selected' : ''}"
                data-arena="${arena.id}" aria-pressed="${selected}">
                ${won ? `<span class="ib-won-star" title="Won">${iconStar(true)}</span>` : ''}
                <span class="ib-arena-art">${iconArena(arena.id)}</span>
                <span class="ib-arena-name">${arena.name}</span>
              </button>`;
            }).join('')}
          </div>

          <div class="ib-divider" role="presentation"></div>
          <h3 class="ib-subhead">Mood</h3>
          <div class="ib-mood-row" role="group" aria-label="Ambience">
            ${ICE_BONK_AMBIENCES.map((amb) => {
              const selected = selectedAmbienceId === amb.id;
              return `<button type="button" class="ib-chip${selected ? ' is-selected' : ''}"
                data-ambience="${amb.id}" aria-pressed="${selected}">
                <span class="ib-chip-ico">${iconAmbience(amb.id)}</span>
                <span>${amb.name}</span>
              </button>`;
            }).join('')}
          </div>
        </section>

        <section class="ib-panel ib-panel--rules" aria-label="Match rules">
          <h2 class="ib-panel-title">Rules</h2>
          <div class="ib-rule-grid">
            <div class="ib-option-group">
              <span class="ib-opt-lbl">Mode</span>
              <div class="ib-seg-row" role="group" aria-label="Match rule">
                <button type="button" class="ib-seg-btn${activeRule === 'classic' ? ' is-selected' : ''}" data-rule="classic" aria-pressed="${activeRule === 'classic'}">
                  <span class="ib-chip-ico">${iconClassicGoal()}</span>
                  <span>Classic</span>
                </button>
                <button type="button" class="ib-seg-btn${activeRule === 'bonk-battle' ? ' is-selected' : ''}" data-rule="bonk-battle" aria-pressed="${activeRule === 'bonk-battle'}">
                  <span class="ib-chip-ico">${iconBonkShield()}</span>
                  <span>Bonk Battle</span>
                </button>
              </div>
            </div>

            <div class="ib-option-group">
              <span class="ib-opt-lbl">Clock</span>
              <div class="ib-seg-row" role="group" aria-label="Match duration">
                ${([60, 90, 120] as IceBonkDuration[])
                  .map(
                    (sec) => `<button type="button" class="ib-seg-btn${activeDuration === sec ? ' is-selected' : ''}"
                      data-duration="${sec}" aria-pressed="${activeDuration === sec}">${formatDuration(sec)}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="ib-option-group">
              <span class="ib-opt-lbl">Power-Ups</span>
              <div class="ib-seg-row" role="group" aria-label="Power-Ups">
                <button type="button" class="ib-seg-btn${powerUpsEnabled ? ' is-selected' : ''}" data-powerups="on" aria-pressed="${powerUpsEnabled}">
                  <span class="ib-chip-ico">${iconPowerUp()}</span>
                  <span>ON</span>
                </button>
                <button type="button" class="ib-seg-btn${!powerUpsEnabled ? ' is-selected' : ''}" data-powerups="off" aria-pressed="${!powerUpsEnabled}">
                  <span>OFF</span>
                </button>
              </div>
            </div>

            ${
              hasCpu
                ? `<div class="ib-option-group">
                    <span class="ib-opt-lbl">CPU Level</span>
                    <div class="ib-seg-row" role="group" aria-label="CPU difficulty">
                      ${(['easy', 'normal', 'pro'] as IceBonkDifficulty[])
                        .map(
                          (d) => `<button type="button" class="ib-seg-btn${difficulty === d ? ' is-selected' : ''}"
                            data-diff="${d}" aria-pressed="${difficulty === d}">${d === 'easy' ? 'Easy' : d === 'normal' ? 'Normal' : 'Pro'}</button>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        </section>
      `;
    }

    container.innerHTML = `
      <div class="ib-root ib-menu">
        <header class="ib-topbar">
          <button type="button" class="ib-icon-btn" data-action="back" aria-label="Back to games">
            ${iconBack()}
          </button>
          <div class="ib-brand">
            <span class="ib-brand-mark">${iconBrandPuck()}</span>
            <h1 class="ib-title">Ice Bonk</h1>
            <span class="ib-star-badge" aria-label="${totalStars} of ${MAX_ICE_BONK_STARS} stars">
              <span class="ib-star-ico">${iconStar(true)}</span>
              <span>${totalStars} / ${MAX_ICE_BONK_STARS}</span>
            </span>
          </div>
          <button type="button" class="ib-icon-btn" data-action="parent" aria-label="Parent settings">
            ${iconGear()}
          </button>
        </header>

        <div class="ib-rink-stripe" aria-hidden="true">
          <span class="ib-stripe-blue"></span>
          <span class="ib-stripe-red"></span>
        </div>

        <nav class="ib-tabs-wrap" aria-label="Play modes">
          ${modeTabsHtml}
        </nav>

        <main class="ib-menu-scroll">
          <div class="ib-menu-grid">
            <div class="ib-col-main">
              ${leftColumnHtml}
            </div>
            <div class="ib-col-side">
              ${rightColumnHtml}
            </div>
          </div>
        </main>

        <footer class="ib-play-dock">
          <div class="ib-dock-info">
            <span class="ib-dock-matchup">${matchupText}</span>
            ${
              matchMode === 'cpu-demo'
                ? '<span class="ib-dock-assist">CPU Watch</span>'
                : settings.kidsAssist && matchMode === 'quick-1p'
                  ? '<span class="ib-dock-assist">1-Finger Assist</span>'
                  : matchMode === 'versus-2p'
                    ? '<span class="ib-dock-assist">Top-Down 2P</span>'
                    : ''
            }
          </div>
          <button type="button" class="ib-play-cta" data-action="play">
            <span class="ib-cta-ico">${iconPlay()}</span>
            <span>${ctaLabel}</span>
          </button>
        </footer>
      </div>
    `;

    const scrollEl = container.querySelector<HTMLElement>('.ib-menu-scroll');
    if (scrollEl && prevScroll > 0) {
      scrollEl.scrollTop = prevScroll;
    }

    wireEvents();
  };

  const launchMatch = () => {
    const state = appStore.getState();
    const ib = state.profiles[profileId].iceBonk;
    const settings = state.iceBonkSettings;
    const p1Skater = (ib.selectedSkaterId as IceBonkSkaterId) || 'pip';
    const p1Goalie = (ib.selectedGoalieId as IceBonkGoalieId) || 'wally';

    if (topTab === 'cup') {
      const round = getCupRoundDef(selectedCupRound);
      onStartMatch({
        mode: 'cup-1p',
        rule: 'classic',
        arenaId: round.arenaId,
        ambienceId: round.ambienceId,
        difficulty: round.difficulty,
        durationSec: 90,
        powerUpsEnabled: true,
        kidsAssist: settings.kidsAssist,
        cupRound: round.round,
        p1Skater,
        p1Goalie,
        p2Skater: round.rivalSkater,
        p2Goalie: round.rivalGoalie,
      });
      return;
    }

    const arenaId = (ib.selectedArenaId as IceBonkArenaId) || 'toybox-stadium';
    const ambienceId = (ib.selectedAmbienceId as IceBonkAmbienceId) || 'sunny';
    const matchMode = getMatchMode();

    onStartMatch({
      mode: matchMode,
      rule: activeRule,
      arenaId,
      ambienceId,
      difficulty: matchMode === 'versus-2p' ? 'normal' : difficulty,
      durationSec: activeDuration,
      powerUpsEnabled,
      kidsAssist: matchMode === 'quick-1p' ? settings.kidsAssist : false,
      p1Skater,
      p1Goalie,
      p2Skater: redSkater,
      p2Goalie: redGoalie,
    });
  };

  const wireEvents = () => {
    container.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onExitToHub();
    });

    container.querySelector('[data-action="parent"]')?.addEventListener('click', () => {
      audioManager.playTap();
      onOpenParentGate();
    });

    container.querySelector('[data-action="play"]')?.addEventListener('click', () => {
      audioManager.playTap();
      launchMatch();
    });

    const tabBtns = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-top-tab]'));
    tabBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.topTab === 'cup' ? 'cup' : 'match';
        if (next !== topTab) {
          audioManager.playTap();
          topTab = next;
          if (topTab === 'cup') activeEditTeam = 0;
          render();
          container.querySelector<HTMLButtonElement>(`[data-top-tab="${next}"]`)?.focus();
        }
      });

      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx = (idx + dir + tabBtns.length) % tabBtns.length;
        const nextTab: TopTab = tabBtns[nextIdx].dataset.topTab === 'cup' ? 'cup' : 'match';
        topTab = nextTab;
        if (topTab === 'cup') activeEditTeam = 0;
        audioManager.playTap();
        render();
        container.querySelector<HTMLButtonElement>(`[data-top-tab="${nextTab}"]`)?.focus();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-blue-ctrl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next: BlueController = btn.dataset.blueCtrl === 'cpu' ? 'cpu' : '1p';
        audioManager.playTap();
        blueCtrl = next;
        if (blueCtrl === 'cpu' && redCtrl === '2p') {
          redCtrl = 'cpu';
        }
        render();
        container.querySelector<HTMLButtonElement>(`[data-blue-ctrl="${next}"]`)?.focus();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-red-ctrl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next: RedController = btn.dataset.redCtrl === '2p' ? '2p' : 'cpu';
        audioManager.playTap();
        redCtrl = next;
        if (redCtrl === '2p' && blueCtrl === 'cpu') {
          blueCtrl = '1p';
        }
        render();
        container.querySelector<HTMLButtonElement>(`[data-red-ctrl="${next}"]`)?.focus();
      });
    });

    container.querySelectorAll<HTMLElement>('[data-slot-team]').forEach((card) => {
      card.addEventListener('click', (e) => {
        const target = e.target as HTMLElement | null;
        if (target?.closest('.ib-ctrl-toggle')) return;
        const next: 0 | 1 = Number(card.dataset.slotTeam) === 1 ? 1 : 0;
        if (next !== activeEditTeam) {
          audioManager.playTap();
          activeEditTeam = next;
          render();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-edit-team]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const next: 0 | 1 = Number(btn.dataset.editTeam) === 1 ? 1 : 0;
        if (next !== activeEditTeam) {
          audioManager.playTap();
          activeEditTeam = next;
          render();
          container.querySelector<HTMLButtonElement>(`[data-edit-team="${next}"]`)?.focus();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-arena]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const arenaId = btn.dataset.arena as IceBonkArenaId;
        audioManager.playTap();
        appStore.setIceBonkSelections(profileId, { arenaId });
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-ambience]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ambienceId = btn.dataset.ambience as IceBonkAmbienceId;
        audioManager.playTap();
        appStore.setIceBonkSelections(profileId, { ambienceId });
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        activeRule = btn.dataset.rule === 'bonk-battle' ? 'bonk-battle' : 'classic';
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-duration]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        const v = Number(btn.dataset.duration);
        activeDuration = v === 60 ? 60 : v === 120 ? 120 : 90;
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-powerups]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        powerUpsEnabled = btn.dataset.powerups === 'on';
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        const d = btn.dataset.diff;
        difficulty = d === 'pro' ? 'pro' : d === 'normal' ? 'normal' : 'easy';
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-cup-round]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const round = Number(btn.dataset.cupRound);
        if (round >= 1 && round <= ICE_BONK_CUP_ROUNDS.length) {
          audioManager.playTap();
          selectedCupRound = round;
          render();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-skater]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const skaterId = btn.dataset.skater as IceBonkSkaterId;
        audioManager.playTap();
        if (topTab === 'match' && activeEditTeam === 1) {
          redSkater = skaterId;
        } else {
          appStore.setIceBonkSelections(profileId, { skaterId });
        }
        render();
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-goalie]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const goalieId = btn.dataset.goalie as IceBonkGoalieId;
        audioManager.playTap();
        if (topTab === 'match' && activeEditTeam === 1) {
          redGoalie = goalieId;
        } else {
          appStore.setIceBonkSelections(profileId, { goalieId });
        }
        render();
      });
    });
  };

  render();

  return {
    unmount() {
      unmounted = true;
    },
    refresh() {
      render();
    },
  };
}
