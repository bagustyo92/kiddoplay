import { audioManager } from '../core/audio';
import { getProfileDef } from '../core/profiles';
import { DISCOVERY_STAR_MILESTONE_COSMETICS, appStore } from '../core/storage';
import type {
  DiscoveryLabelLang,
  LogicLabelLang,
  LogicWorldId,
  MathPlaySkillId,
  PetLabelLang,
  ProfileId,
  TinyTurboDifficulty,
} from '../core/types';
import { MAX_BRICK_BLITZ_STARS, TOTAL_SEGMENTS } from '../games/brick-blitz/types';
import { renderAvatarSvg } from './icons';

const LOGIC_WORLD_LABELS: ReadonlyArray<{ id: LogicWorldId; label: string }> = [
  { id: 'numbers', label: '🔢 Numbers' },
  { id: 'letters', label: '🔤 Letters' },
  { id: 'colors', label: '🎨 Colors' },
  { id: 'shapes', label: '🔷 Shapes' },
  { id: 'logic', label: '🧠 Logic' },
  { id: 'art', label: '🖌️ Art' },
  { id: 'music', label: '🎵 Music' },
  { id: 'nature', label: '🌿 Nature' },
  { id: 'countries', label: '🌍 Countries' },
];

const MATH_SKILL_LABELS: ReadonlyArray<{ id: MathPlaySkillId; label: string }> = [
  { id: 'counting', label: 'Counting' },
  { id: 'compare', label: 'Compare' },
  { id: 'addition', label: 'Addition' },
  { id: 'subtraction', label: 'Subtraction' },
  { id: 'sequence', label: 'Sequence' },
  { id: 'tracing', label: 'Writing 0–10' },
];

const TURBO_DIFFICULTY_TIERS: ReadonlyArray<{
  id: TinyTurboDifficulty;
  label: string;
  summaryTitle: string;
  hint: string;
}> = [
  {
    id: 'toddler',
    label: '🍼 Toddler',
    summaryTitle: 'Toddler',
    hint: 'Auto-gas, gentle rivals, slow hazards, no cliffs, any finish unlocks.',
  },
  {
    id: 'arcade',
    label: '🏁 Arcade',
    summaryTitle: 'Arcade (Default)',
    hint: 'Auto-gas, fast rivals, full hazards & Cloud Rescue, Top 3 / Boss 1st unlocks.',
  },
  {
    id: 'pro',
    label: '🔥 Pro',
    summaryTitle: 'Pro',
    hint: 'Hold-to-boost (lift to slow), fiercest rivals, full hazards & Cloud Rescue.',
  },
];

export interface ParentGateOptions {
  profileId: ProfileId | null;
  activeGameId?: string | null;
  totalSnakeLevels: number;
  totalStarPopLevels?: number;
  totalRollLevels?: number;
  allRollSkinIds?: readonly string[];
  totalTurboLevels?: number;
  allTurboCarIds?: readonly string[];
  allMathStickerIds?: readonly string[];
  allMazeHatIds?: readonly string[];
  totalPixelLevels?: number;
  allPixelEffectIds?: readonly string[];
  totalMagicTraceSheets?: number;
  allMagicTraceBrushIds?: readonly string[];
  allMagicTraceGuideIds?: readonly string[];
  totalLogicLandStages?: number;
  allLogicLandToyIds?: readonly string[];
  allPetAccessoryIds?: readonly string[];
  totalTankRoyaleStages?: number;
  allDiscoveryStarIds?: readonly string[];
  allDiscoveryCosmeticIds?: readonly string[];
  onClose: () => void;
}

export function openParentGateModal({
  profileId,
  activeGameId = null,
  totalSnakeLevels,
  totalStarPopLevels = 20,
  totalRollLevels = 24,
  allRollSkinIds = [],
  totalTurboLevels = 16,
  allTurboCarIds = [],
  allMathStickerIds = [],
  allMazeHatIds = [],
  totalPixelLevels = 36,
  allPixelEffectIds = [],
  totalMagicTraceSheets = 114,
  allMagicTraceBrushIds = [],
  allMagicTraceGuideIds = [],
  totalLogicLandStages = 90,
  allLogicLandToyIds = [],
  allPetAccessoryIds = [],
  totalTankRoyaleStages = 20,
  allDiscoveryStarIds = [],
  allDiscoveryCosmeticIds = [],
  onClose,
}: ParentGateOptions): () => void {
  const overlay = document.createElement('div');
  overlay.className = 'modal-backdrop';

  const a = 3 + Math.floor(Math.random() * 5);
  const b = 2 + Math.floor(Math.random() * 5);
  const answer = a + b;
  const wrong1 = answer + (Math.random() > 0.5 ? 2 : -1);
  const wrong2 = answer + (wrong1 < answer ? 2 : -2);
  const choices = [answer, wrong1, wrong2].sort(() => Math.random() - 0.5);

  let confirmReset = false;
  let showAllGames = !activeGameId;
  const showGame = (id: string) => showAllGames || activeGameId === id;

  const close = () => {
    overlay.remove();
    onClose();
  };

  const renderChallenge = () => {
    overlay.innerHTML = `
      <div class="modal-card parent-card" role="dialog" aria-modal="true" aria-label="Parent Gate">
        <div class="modal-header">
          <h2>Parent Check</h2>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>
        <p class="parent-hint">Solve to open Parent Settings:</p>
        <div class="math-prompt">${a} + ${b} = ?</div>
        <div class="math-choices">
          ${choices
            .map(
              (val) =>
                `<button class="pill-btn math-choice-btn" type="button" data-val="${val}">${val}</button>`
            )
            .join('')}
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', close);
    overlay.querySelectorAll<HTMLButtonElement>('.math-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioManager.playTap();
        const picked = Number(btn.dataset.val);
        if (picked === answer) {
          renderSettings();
        } else {
          // Gently close so kids can't brute-force into settings
          close();
        }
      });
    });
  };

  const renderSettings = () => {
    const state = appStore.getState();
    const activeId: ProfileId = profileId ?? state.activeProfileId ?? 'dino';
    const profileDef = getProfileDef(activeId);
    const snakeProg = state.profiles[activeId].snake;
    const starPopProg = state.profiles[activeId].starPop;
    const rollProg = state.profiles[activeId].roll;
    const turboProg = state.profiles[activeId].turbo;
    const activeTurboTier =
      TURBO_DIFFICULTY_TIERS.find((t) => t.id === state.tinyTurboDifficulty) ??
      TURBO_DIFFICULTY_TIERS[1];
    const mathProg = state.profiles[activeId].mathPlay;
    const mathSettings = state.mathPlaySettings;
    const mathStarsTotal = Object.values(mathProg.starsByStage).reduce((sum, s) => sum + s, 0);
    const mazeProg = state.profiles[activeId].mazeTales;
    const mazeStarsTotal = Object.values(mazeProg.starsByLevel).reduce((sum, s) => sum + s, 0);
    const mazeStickersCount = Object.keys(mazeProg.starsByLevel).length;
    const pixelProg = state.profiles[activeId].pixelPals;
    const pixelStarsTotal = Object.values(pixelProg.starsByLevel).reduce((sum, s) => sum + s, 0);
    const pixelDoneCount = Object.keys(pixelProg.starsByLevel).length;
    const magicTraceProg = state.profiles[activeId].magicTrace;
    const logicProg = state.profiles[activeId].logicLand;
    const logicSettings = state.logicLandSettings;
    const logicStarsTotal = Object.values(logicProg.starsByStage).reduce((sum, s) => sum + s, 0);
    const logicDoneCount = Object.keys(logicProg.starsByStage).length;
    const petProg = state.profiles[activeId].petPals;
    const petSettings = state.petPalsSettings;
    const petStarsTotal = Object.values(petProg.starsByPet).reduce((sum, s) => sum + s, 0);
    const tankProg = state.profiles[activeId].tankRoyale;
    const tankSettings = state.tankRoyaleSettings;
    const tankStarsTotal = Object.values(tankProg.starsByStage).reduce((sum, s) => sum + s, 0);
    const discoveryProg = state.profiles[activeId].discoveryWorld;
    const discoverySettings = state.discoveryWorldSettings;
    const discoveryTotalStars = allDiscoveryStarIds.length || 24;
    const discoveryCostumesUnlocked = DISCOVERY_STAR_MILESTONE_COSMETICS.filter((id) =>
      discoveryProg.unlockedCosmeticIds.includes(id)
    ).length;
    const bbProg = state.profiles[activeId].brickBlitz;
    const bbSettings = state.brickBlitzSettings;
    const bbStarsTotal = Object.values(bbProg.starsByLevel).reduce((sum, s) => sum + s, 0);

    overlay.innerHTML = `
      <div class="modal-card parent-card" role="dialog" aria-modal="true" aria-label="Parent Settings">
        <div class="modal-header">
          <h2>Parent Settings</h2>
          <button class="modal-close-btn" type="button" aria-label="Close">✕</button>
        </div>

        <div class="parent-section">
          <h3>Audio</h3>
          <div class="parent-row">
            <label class="toggle-chip">
              <input type="checkbox" class="sfx-toggle" ${state.audio.sfxEnabled ? 'checked' : ''} />
              <span>Sound Effects</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="music-toggle" ${state.audio.musicEnabled ? 'checked' : ''} />
              <span>Gentle Melody</span>
            </label>
          </div>
        </div>

        ${
          showGame('snake-journey')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Snake Journey (Unlocked up to Stage ${Math.min(totalSnakeLevels, snakeProg.highestUnlockedLevel)})</h3>
          </div>
          <p class="parent-hint">Jump ahead or sync progress from another device:</p>
          <div class="unlock-grid">
            <button class="small-action-btn" data-unlock-snake="3" type="button">World 2 (Stage 3)</button>
            <button class="small-action-btn" data-unlock-snake="5" type="button">World 3 (Stage 5)</button>
            <button class="small-action-btn" data-unlock-snake="7" type="button">World 4 (Stage 7)</button>
            <button class="small-action-btn primary" data-unlock-snake="${totalSnakeLevels}" type="button">Unlock All ${totalSnakeLevels}</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('star-pop')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Star Pop (Unlocked up to Stage ${Math.min(totalStarPopLevels, starPopProg.highestUnlockedLevel)})</h3>
          </div>
          <div class="parent-row" style="margin-bottom: 10px;">
            <label class="toggle-chip">
              <input type="checkbox" class="starpop-toddler-toggle" ${state.starPopToddlerMode ? 'checked' : ''} />
              <span>Toddler Mode (Endless Hearts)</span>
            </label>
          </div>
          <div class="unlock-grid">
            <button class="small-action-btn" data-unlock-starpop="5" type="button">World 2 (Stage 5)</button>
            <button class="small-action-btn" data-unlock-starpop="9" type="button">World 3 (Stage 9)</button>
            <button class="small-action-btn" data-unlock-starpop="13" type="button">World 4 (Stage 13)</button>
            <button class="small-action-btn" data-unlock-starpop="17" type="button">World 5 (Stage 17)</button>
            <button class="small-action-btn primary" data-unlock-starpop="${totalStarPopLevels}" type="button" style="grid-column: 1 / -1;">Unlock All ${totalStarPopLevels} Stages</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('bouncy-roll') && allRollSkinIds.length > 0
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Bouncy Roll (Stage ${Math.min(totalRollLevels, rollProg.highestUnlockedLevel)} · ${rollProg.unlockedSkinIds.length}/${allRollSkinIds.length} Balls)</h3>
          </div>
          <div class="unlock-grid">
            <button class="small-action-btn" data-unlock-roll="5" type="button">World 2 (Stage 5)</button>
            <button class="small-action-btn" data-unlock-roll="9" type="button">World 3 (Stage 9)</button>
            <button class="small-action-btn" data-unlock-roll="13" type="button">World 4 (Stage 13)</button>
            <button class="small-action-btn" data-unlock-roll="17" type="button">World 5 (Stage 17)</button>
            <button class="small-action-btn" data-unlock-roll="21" type="button">World 6 (Stage 21)</button>
            <button class="small-action-btn primary" data-unlock-roll="${totalRollLevels}" type="button">Unlock All ${totalRollLevels}</button>
            <button class="small-action-btn primary" data-unlock-roll-skins="1" type="button" style="grid-column: 1 / -1;">Unlock All ${allRollSkinIds.length} Ball Skins</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('tiny-turbo')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Tiny Turbo (Stage ${Math.min(totalTurboLevels, turboProg.highestUnlockedLevel)}${
              allTurboCarIds.length > 0
                ? ` · ${turboProg.unlockedCarIds.length}/${allTurboCarIds.length} Cars`
                : ''
            })</h3>
          </div>
          <div class="parent-tier-group" role="group" aria-label="Tiny Turbo Difficulty">
            ${TURBO_DIFFICULTY_TIERS.map(
              (tier) => `
                <button
                  type="button"
                  class="parent-tier-btn ${state.tinyTurboDifficulty === tier.id ? 'active' : ''}"
                  data-turbo-tier="${tier.id}"
                  aria-pressed="${state.tinyTurboDifficulty === tier.id ? 'true' : 'false'}"
                >${tier.label}</button>
              `
            ).join('')}
          </div>
          <p class="parent-hint parent-tier-hint">
            <strong>${activeTurboTier.summaryTitle}:</strong> ${activeTurboTier.hint}
          </p>
          <div class="unlock-grid">
            <button class="small-action-btn" data-unlock-turbo="5" type="button">World 2 (Stage 5)</button>
            <button class="small-action-btn" data-unlock-turbo="9" type="button">World 3 (Stage 9)</button>
            <button class="small-action-btn" data-unlock-turbo="13" type="button">World 4 (Stage 13)</button>
            <button class="small-action-btn primary" data-unlock-turbo="${totalTurboLevels}" type="button">Unlock All ${totalTurboLevels}</button>
            ${
              allTurboCarIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-turbo-cars="1" type="button" style="grid-column: 1 / -1;">Unlock All ${allTurboCarIds.length} Cars</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('math-play')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Math Play (${mathStarsTotal}/90 ★ · ${mathProg.unlockedStickerIds.length}/${allMathStickerIds.length || 36} Stickers)</h3>
          </div>
          <div class="parent-row mp-parent-pills">
            <button
              type="button"
              class="small-action-btn ${mathSettings.maxNumber === 5 ? 'primary' : ''}"
              data-math-max="5"
            >Easy (1–5)</button>
            <button
              type="button"
              class="small-action-btn ${mathSettings.maxNumber === 10 ? 'primary' : ''}"
              data-math-max="10"
            >Normal (1–10)</button>
            <label class="toggle-chip">
              <input type="checkbox" class="math-writing-toggle" ${mathSettings.allowWritingToggle ? 'checked' : ''} />
              <span>✏️ Pick &amp; Trace Button</span>
            </label>
          </div>
          <div class="mp-report-card">
            ${MATH_SKILL_LABELS.map(({ id, label }) => {
              const stat = mathProg.statsBySkill[id] ?? { answered: 0, firstTryCorrect: 0 };
              const pct = stat.answered > 0 ? Math.round((stat.firstTryCorrect / stat.answered) * 100) : 0;
              return `
                <div class="mp-report-row">
                  <span class="mp-report-label">${label}</span>
                  <div class="mp-report-bar"><span style="width: ${pct}%"></span></div>
                  <span class="mp-report-val">${stat.answered > 0 ? `${stat.answered} (${pct}%)` : '—'}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="unlock-grid" style="margin-top: 10px;">
            <button class="small-action-btn primary" data-unlock-math-stages="1" type="button">Unlock All 30 Stages</button>
            ${
              allMathStickerIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-math-stickers="1" type="button">Unlock All ${allMathStickerIds.length} Stickers</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('maze-tales')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Maze Tales (${mazeStarsTotal}/120 ★ · ${mazeStickersCount}/40 Stories · ${mazeProg.unlockedHatIds.length}/${allMazeHatIds.length || 8} Hats)</h3>
          </div>
          <div class="parent-row" style="margin-bottom: 6px;">
            <label class="toggle-chip">
              <input type="checkbox" class="maze-toddler-toggle" ${state.mazeTalesToddlerAssist ? 'checked' : ''} />
              <span>Toddler Assist (Auto Butterfly Hint &amp; Slower Guards)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="maze-compact-toggle" ${state.mazeTalesCompactMazes ? 'checked' : ''} />
              <span>Compact Mazes (Max 7×7 Grid for Ages 2–3)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="maze-music-toggle" ${state.mazeTalesStoryMusic ? 'checked' : ''} />
              <span>Adaptive Story Music</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="maze-peaceful-toggle" ${state.mazeTalesPeacefulMode ? 'checked' : ''} />
              <span>Peaceful Mode (No Chasers)</span>
            </label>
          </div>
          <div class="unlock-grid">
            <button class="small-action-btn primary" data-unlock-maze-episodes="1" type="button">Unlock All 40 Episodes</button>
            ${
              allMazeHatIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-maze-hats="1" type="button">Unlock All ${allMazeHatIds.length} Hats</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('pixel-pals')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Pixel Pals (${pixelStarsTotal}/${totalPixelLevels * 3} ★ · ${pixelDoneCount}/${totalPixelLevels} Pictures · ${pixelProg.unlockedEffectIds.length}/${allPixelEffectIds.length || 6} Brushes)</h3>
          </div>
          <div class="parent-row" style="margin-bottom: 6px;">
            <label class="toggle-chip">
              <input type="checkbox" class="pixel-tint-toggle" ${state.pixelPalsHintTint ? 'checked' : ''} />
              <span>Hint Tint (Color-Tinted Numbers)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="pixel-music-toggle" ${state.pixelPalsWorldMusic ? 'checked' : ''} />
              <span>World Music (Chiptune Loops)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="pixel-hint-toggle" ${state.pixelPalsAutoHint ? 'checked' : ''} />
              <span>Auto Hint Idle (~8s Pulse)</span>
            </label>
          </div>
          <div class="unlock-grid">
            <button class="small-action-btn primary" data-unlock-pixel-levels="1" type="button">Unlock All ${totalPixelLevels} Levels</button>
            ${
              allPixelEffectIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-pixel-effects="1" type="button">Unlock All ${allPixelEffectIds.length} Brushes</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('magic-trace')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Magic Trace (${magicTraceProg.completedSheetIds.length}/${totalMagicTraceSheets} ★ · ${magicTraceProg.unlockedBrushIds.length}/${allMagicTraceBrushIds.length || 8} Brushes · ${magicTraceProg.unlockedGuideIds.length}/${allMagicTraceGuideIds.length || 6} Guides)</h3>
          </div>
          <p class="parent-hint">
            Track Width: <strong>${state.magicTraceTrackWidth === 'toddler' ? 'Toddler (Super-Wide)' : 'Standard (Tighter)'}</strong> — adjust finger guidance tolerance as writing control grows.
          </p>
          <div class="unlock-grid" style="margin-bottom: 8px;">
            <button class="small-action-btn ${state.magicTraceTrackWidth === 'toddler' ? 'primary' : ''}" data-mt-width="toddler" type="button">🍼 Toddler Wide</button>
            <button class="small-action-btn ${state.magicTraceTrackWidth === 'standard' ? 'primary' : ''}" data-mt-width="standard" type="button">✏️ Standard</button>
          </div>
          <div class="unlock-grid">
            ${
              allMagicTraceBrushIds.length > 0 || allMagicTraceGuideIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-mt-rewards="1" type="button">Unlock All Brushes &amp; Guides</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('logic-land')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Logic Land (${logicStarsTotal}/${totalLogicLandStages * 3} ★ · ${logicDoneCount}/${totalLogicLandStages} Stages · ${logicProg.unlockedToyIds.length}/${allLogicLandToyIds.length || 36} Toys)</h3>
          </div>
          <p class="parent-hint">Card Label Language (Zero TTS — visual first):</p>
          <div class="parent-tier-group" role="group" aria-label="Logic Land Label Language">
            <button type="button" class="parent-tier-btn ${logicSettings.labelLang === 'id' ? 'active' : ''}" data-ll-lang="id">🇮🇩 ID</button>
            <button type="button" class="parent-tier-btn ${logicSettings.labelLang === 'en' ? 'active' : ''}" data-ll-lang="en">🇬🇧 EN</button>
            <button type="button" class="parent-tier-btn ${logicSettings.labelLang === 'off' ? 'active' : ''}" data-ll-lang="off">🖼️ Icon Only</button>
          </div>
          <div class="parent-row" style="margin: 8px 0;">
            <label class="toggle-chip">
              <input type="checkbox" class="ll-toddler-toggle" ${logicSettings.toddlerAssist ? 'checked' : ''} />
              <span>Toddler Assist (Faster Visual Hints)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="ll-bgm-toggle" ${logicSettings.bgmEnabled ? 'checked' : ''} />
              <span>Gentle BGM (Auto-Pauses in Music)</span>
            </label>
          </div>
          <div class="mp-report-card">
            ${LOGIC_WORLD_LABELS.map(({ id, label }) => {
              const stat = logicProg.statsByWorld[id] ?? { answered: 0, firstTryCorrect: 0 };
              const pct = stat.answered > 0 ? Math.round((stat.firstTryCorrect / stat.answered) * 100) : 0;
              return `
                <div class="mp-report-row">
                  <span class="mp-report-label">${label}</span>
                  <div class="mp-report-bar"><span style="width: ${pct}%"></span></div>
                  <span class="mp-report-val">${stat.answered > 0 ? `${stat.answered} (${pct}%)` : '—'}</span>
                </div>
              `;
            }).join('')}
          </div>
          <div class="unlock-grid" style="margin-top: 10px;">
            <button class="small-action-btn primary" data-unlock-ll-stages="1" type="button">Unlock All ${totalLogicLandStages} Stages</button>
            ${
              allLogicLandToyIds.length > 0
                ? `<button class="small-action-btn primary" data-unlock-ll-toys="1" type="button">Unlock All ${allLogicLandToyIds.length} Island Toys</button>`
                : ''
            }
          </div>
        </div>`
            : ''
        }

        ${
          showGame('pet-pals')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Pet Pals (${petProg.unlockedPetIds.length}/6 Pets • ${petStarsTotal} ★ • ${petProg.unlockedAccessoryIds.length}/${allPetAccessoryIds.length || 16} Outfits)</h3>
          </div>
          <p class="parent-hint">Tool &amp; Food Labels (Icon-Only by default for non-readers):</p>
          <div class="parent-tier-group" role="group" aria-label="Pet Pals Label Language">
            <button type="button" class="parent-tier-btn ${petSettings.labelLang === 'off' ? 'active' : ''}" data-pp-lang="off">🖼️ Icon Only</button>
            <button type="button" class="parent-tier-btn ${petSettings.labelLang === 'id' ? 'active' : ''}" data-pp-lang="id">🇮🇩 ID</button>
            <button type="button" class="parent-tier-btn ${petSettings.labelLang === 'en' ? 'active' : ''}" data-pp-lang="en">🇬🇧 EN</button>
          </div>
          <div class="parent-row" style="margin: 8px 0;">
            <label class="toggle-chip">
              <input type="checkbox" class="pp-bgm-toggle" ${petSettings.bgmEnabled ? 'checked' : ''} />
              <span>Cozy Room Music</span>
            </label>
          </div>
          <div class="unlock-grid" style="margin-top: 8px;">
            <button class="small-action-btn primary" data-unlock-pet-pals="1" type="button" style="grid-column: 1 / -1;">Unlock All 6 Pets &amp; ${allPetAccessoryIds.length || 16} Accessories</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('tank-royale')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Tank Royale (Stage ${tankProg.highestUnlockedStage}/${totalTankRoyaleStages} • ${tankStarsTotal} ★ • ${tankProg.unlockedTankIds.length}/6 Tanks)</h3>
          </div>
          <div class="parent-row" style="margin: 8px 0;">
            <label class="toggle-chip">
              <input type="checkbox" class="tr-easy-aim-toggle" ${tankSettings.easyAim ? 'checked' : ''} />
              <span>Easy Aim (Long Guide)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="tr-bgm-toggle" ${tankSettings.bgmEnabled ? 'checked' : ''} />
              <span>Background Music (Off by Default)</span>
            </label>
          </div>
          <div class="unlock-grid" style="margin-top: 8px;">
            <button class="small-action-btn primary" data-unlock-tank-royale="1" type="button" style="grid-column: 1 / -1;">Unlock All ${totalTankRoyaleStages} Stages &amp; 6 Tanks</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('discovery-world')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Discovery World (${discoveryProg.earnedStarIds.length}/${discoveryTotalStars} ★ · ${discoveryCostumesUnlocked}/${DISCOVERY_STAR_MILESTONE_COSMETICS.length} Costumes)</h3>
          </div>
          <p class="parent-hint">Object &amp; Experiment Labels (100% Icon Navigation — Zero TTS):</p>
          <div class="parent-tier-group" role="group" aria-label="Discovery World Label Language">
            <button type="button" class="parent-tier-btn ${discoverySettings.labelLang === 'id' ? 'active' : ''}" data-dw-lang="id">🇮🇩 ID</button>
            <button type="button" class="parent-tier-btn ${discoverySettings.labelLang === 'en' ? 'active' : ''}" data-dw-lang="en">🇬🇧 EN</button>
            <button type="button" class="parent-tier-btn ${discoverySettings.labelLang === 'off' ? 'active' : ''}" data-dw-lang="off">🖼️ Icon-Only</button>
          </div>
          <div class="parent-row" style="margin: 8px 0;">
            <label class="toggle-chip">
              <input type="checkbox" class="dw-bgm-toggle" ${discoverySettings.bgmEnabled ? 'checked' : ''} />
              <span>Discovery World Music</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="dw-toddler-toggle" ${discoverySettings.toddlerAssist ? 'checked' : ''} />
              <span>Toddler Assist (Wider Snap &amp; Tap-to-Drive)</span>
            </label>
          </div>
          <div class="unlock-grid" style="margin-top: 8px;">
            <button class="small-action-btn primary" data-unlock-discovery-world="1" type="button" style="grid-column: 1 / -1;">Unlock All ${discoveryTotalStars} ★ &amp; ${DISCOVERY_STAR_MILESTONE_COSMETICS.length} Costumes</button>
          </div>
        </div>`
            : ''
        }

        ${
          showGame('brick-blitz')
            ? `<div class="parent-section">
          <div class="parent-profile-heading">
            <span class="mini-avatar">${renderAvatarSvg(activeId)}</span>
            <h3>${profileDef.label}'s Brick Blitz (Seg ${bbProg.highestUnlockedSegment}/${TOTAL_SEGMENTS} | ${bbStarsTotal}/${MAX_BRICK_BLITZ_STARS} Stars | ${bbProg.unlockedPaddleIds.length}/8 Paddles)</h3>
          </div>
          <div class="parent-row" style="margin: 8px 0;">
            <label class="toggle-chip">
              <input type="checkbox" class="bb-kids-assist-toggle" ${bbSettings.kidsAssist ? 'checked' : ''} />
              <span>Kids Assist (Wider Paddle, Gentler Speed, No Debuffs)</span>
            </label>
            <label class="toggle-chip">
              <input type="checkbox" class="bb-bgm-toggle" ${bbSettings.bgmEnabled ? 'checked' : ''} />
              <span>Brick Blitz BGM</span>
            </label>
          </div>
          <div class="unlock-grid" style="margin-top: 8px;">
            <button class="small-action-btn primary" data-unlock-brick-blitz="1" type="button" style="grid-column: 1 / -1;">Unlock All Segments &amp; Cosmetics</button>
          </div>
        </div>`
            : ''
        }

        ${
          activeGameId && !showAllGames
            ? `<div class="parent-section">
                <button class="small-action-btn" data-show-all-games="1" type="button" style="width: 100%;">⚙️ Show Settings for All Games</button>
              </div>`
            : ''
        }

        ${
          showAllGames
            ? `<div class="parent-section">
          <h3>Install on iPad / iPhone</h3>
          <p class="parent-hint">
            Open in Safari → tap <strong>Share</strong> → <strong>Add to Home Screen</strong> for full-screen offline play.
            Use iPad <strong>Guided Access</strong> (triple-click side button) to keep kids inside the app.
          </p>
        </div>`
            : ''
        }

        <div class="parent-footer">
          <button class="danger-btn reset-btn" type="button">
            ${confirmReset ? `Tap again to reset ${profileDef.label}` : `Reset ${profileDef.label}'s Progress`}
          </button>
          <button class="pill-btn done-btn" type="button">Done</button>
        </div>
      </div>
    `;

    overlay.querySelector('.modal-close-btn')?.addEventListener('click', close);
    overlay.querySelector('.done-btn')?.addEventListener('click', close);

    overlay.querySelector<HTMLInputElement>('.sfx-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.updateAudio({ sfxEnabled: checked, muted: false });
      audioManager.applySettings(appStore.getState().audio);
      if (checked) audioManager.playTap();
    });

    overlay.querySelector<HTMLInputElement>('.music-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.updateAudio({ musicEnabled: checked, muted: false });
      audioManager.applySettings(appStore.getState().audio);
      audioManager.playTap();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-unlock-snake]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.unlockSnake);
        appStore.unlockSnakeLevelsUpTo(activeId, target, totalSnakeLevels);
        audioManager.playPowerUp();
        renderSettings();
      });
    });

    overlay
      .querySelector<HTMLInputElement>('.starpop-toddler-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setStarPopToddlerMode(checked);
        audioManager.playTap();
      });

    overlay.querySelectorAll<HTMLButtonElement>('[data-unlock-starpop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.unlockStarpop);
        appStore.unlockStarPopLevelsUpTo(activeId, target, totalStarPopLevels);
        audioManager.playPowerUp();
        renderSettings();
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-unlock-roll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.unlockRoll);
        appStore.unlockRollLevelsUpTo(activeId, target, totalRollLevels);
        audioManager.playPowerUp();
        renderSettings();
      });
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-roll-skins]')?.addEventListener('click', () => {
      appStore.unlockAllRollSkins(activeId, allRollSkinIds);
      audioManager.playCapsulePop();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-turbo-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tier = btn.dataset.turboTier as TinyTurboDifficulty | undefined;
        if (tier === 'toddler' || tier === 'arcade' || tier === 'pro') {
          appStore.setTinyTurboDifficulty(tier);
          audioManager.playTap();
          renderSettings();
        }
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-unlock-turbo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.unlockTurbo);
        appStore.unlockTurboLevelsUpTo(activeId, target, totalTurboLevels);
        audioManager.playPowerUp();
        renderSettings();
      });
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-turbo-cars]')?.addEventListener('click', () => {
      appStore.unlockAllTurboCars(activeId, allTurboCarIds);
      audioManager.playCapsulePop();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-math-max]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const maxNumber = Number(btn.dataset.mathMax) === 5 ? 5 : 10;
        appStore.setMathPlaySettings({ maxNumber });
        audioManager.playTap();
        renderSettings();
      });
    });

    overlay
      .querySelector<HTMLInputElement>('.math-writing-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setMathPlaySettings({ allowWritingToggle: checked });
        audioManager.playTap();
      });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-math-stages]')?.addEventListener('click', () => {
      appStore.unlockAllMathStages(activeId);
      audioManager.playPowerUp();
      renderSettings();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-math-stickers]')?.addEventListener('click', () => {
      appStore.unlockAllMathStickers(activeId, allMathStickerIds);
      audioManager.playPinataBurst();
      renderSettings();
    });

    overlay
      .querySelector<HTMLInputElement>('.maze-toddler-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setMazeTalesToddlerAssist(checked);
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.maze-compact-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setMazeTalesCompactMazes(checked);
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.maze-music-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setMazeTalesStoryMusic(checked);
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.maze-peaceful-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setMazeTalesPeacefulMode(checked);
        audioManager.playTap();
      });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-maze-episodes]')?.addEventListener('click', () => {
      appStore.unlockAllMazeTalesEpisodes(activeId);
      audioManager.playPowerUp();
      renderSettings();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-maze-hats]')?.addEventListener('click', () => {
      appStore.unlockAllMazeTalesHats(activeId, allMazeHatIds);
      audioManager.playCapsulePop();
      renderSettings();
    });

    overlay
      .querySelector<HTMLInputElement>('.pixel-tint-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setPixelPalsHintTint(checked);
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.pixel-music-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setPixelPalsWorldMusic(checked);
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.pixel-hint-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setPixelPalsAutoHint(checked);
        audioManager.playTap();
      });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-pixel-levels]')?.addEventListener('click', () => {
      appStore.unlockAllPixelPalsLevels(activeId, totalPixelLevels);
      audioManager.playPowerUp();
      renderSettings();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-pixel-effects]')?.addEventListener('click', () => {
      appStore.unlockAllPixelPalsEffects(activeId, allPixelEffectIds);
      audioManager.playCapsulePop();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-mt-width]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const width = btn.dataset.mtWidth === 'standard' ? 'standard' : 'toddler';
        appStore.setMagicTraceTrackWidth(width);
        audioManager.playTap();
        renderSettings();
      });
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-mt-rewards]')?.addEventListener('click', () => {
      appStore.unlockAllMagicTraceRewards(activeId, allMagicTraceBrushIds, allMagicTraceGuideIds);
      audioManager.playCapsulePop();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-ll-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.llLang as LogicLabelLang | undefined;
        if (lang === 'id' || lang === 'en' || lang === 'off') {
          appStore.setLogicLandSettings({ labelLang: lang });
          audioManager.playTap();
          renderSettings();
        }
      });
    });

    overlay.querySelector<HTMLInputElement>('.ll-toddler-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setLogicLandSettings({ toddlerAssist: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLInputElement>('.ll-bgm-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setLogicLandSettings({ bgmEnabled: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-ll-stages]')?.addEventListener('click', () => {
      appStore.unlockAllLogicLandStages(activeId);
      audioManager.playPowerUp();
      renderSettings();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-ll-toys]')?.addEventListener('click', () => {
      appStore.unlockAllLogicLandToys(activeId, allLogicLandToyIds);
      audioManager.playAchievementUnlock();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-pp-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.ppLang as PetLabelLang | undefined;
        if (lang === 'off' || lang === 'id' || lang === 'en') {
          appStore.setPetPalsSettings({ labelLang: lang });
          audioManager.playTap();
          renderSettings();
        }
      });
    });

    overlay.querySelector<HTMLInputElement>('.pp-bgm-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setPetPalsSettings({ bgmEnabled: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-pet-pals]')?.addEventListener('click', () => {
      appStore.unlockAllPetPals(activeId, allPetAccessoryIds);
      audioManager.playAchievementUnlock();
      renderSettings();
    });

    overlay.querySelector<HTMLInputElement>('.tr-easy-aim-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setTankRoyaleSettings({ easyAim: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLInputElement>('.tr-bgm-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setTankRoyaleSettings({ bgmEnabled: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLButtonElement>('[data-unlock-tank-royale]')?.addEventListener('click', () => {
      appStore.unlockAllTankRoyale(activeId, totalTankRoyaleStages);
      audioManager.playAchievementUnlock();
      renderSettings();
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-dw-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.dwLang as DiscoveryLabelLang | undefined;
        if (lang === 'id' || lang === 'en' || lang === 'off') {
          appStore.setDiscoveryWorldSettings({ labelLang: lang });
          audioManager.playTap();
          renderSettings();
        }
      });
    });

    overlay.querySelector<HTMLInputElement>('.dw-bgm-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setDiscoveryWorldSettings({ bgmEnabled: checked });
      audioManager.playTap();
    });

    overlay.querySelector<HTMLInputElement>('.dw-toddler-toggle')?.addEventListener('change', (e) => {
      const checked = (e.target as HTMLInputElement).checked;
      appStore.setDiscoveryWorldSettings({ toddlerAssist: checked });
      audioManager.playTap();
    });

    overlay
      .querySelector<HTMLButtonElement>('[data-unlock-discovery-world]')
      ?.addEventListener('click', () => {
        appStore.unlockAllDiscoveryWorld(activeId, allDiscoveryStarIds, allDiscoveryCosmeticIds);
        audioManager.playAchievementUnlock();
        renderSettings();
      });

    overlay
      .querySelector<HTMLInputElement>('.bb-kids-assist-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setBrickBlitzSettings({ kidsAssist: checked });
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLInputElement>('.bb-bgm-toggle')
      ?.addEventListener('change', (e) => {
        const checked = (e.target as HTMLInputElement).checked;
        appStore.setBrickBlitzSettings({ bgmEnabled: checked });
        audioManager.playTap();
      });

    overlay
      .querySelector<HTMLButtonElement>('[data-unlock-brick-blitz]')
      ?.addEventListener('click', () => {
        appStore.unlockAllBrickBlitz(activeId);
        audioManager.playPowerUp();
        renderSettings();
      });

    overlay.querySelector<HTMLButtonElement>('[data-show-all-games]')?.addEventListener('click', () => {
      showAllGames = true;
      audioManager.playTap();
      renderSettings();
    });

    overlay.querySelector<HTMLButtonElement>('.reset-btn')?.addEventListener('click', () => {
      if (!confirmReset) {
        confirmReset = true;
        audioManager.playTap();
        renderSettings();
        return;
      }
      appStore.resetProfile(activeId);
      confirmReset = false;
      audioManager.playBump();
      renderSettings();
    });
  };

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  document.body.appendChild(overlay);
  renderChallenge();

  return close;
}
