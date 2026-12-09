import type { ProfileId } from '../../core/types';
import { renderAvatarSvg } from '../../ui/icons';
import type { MathPlaySession } from './engine';
import type { MascotMood, MathQuestion, MathWorldId, ToyVisualId } from './types';

export function renderToySvg(toy: ToyVisualId): string {
  switch (toy) {
    case 'apple':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 16 Q34 8 42 7" fill="none" stroke="#7C4A1D" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="42" cy="14" rx="8" ry="4.5" fill="#4ADE80" stroke="#15803D" stroke-width="2" transform="rotate(-22 42 14)"/>
        <path d="M32 18 C20 14 10 24 12 38 C14 52 24 58 32 55 C40 58 50 52 52 38 C54 24 44 14 32 18 Z" fill="#FF595E" stroke="#B81D3D" stroke-width="3"/>
        <ellipse cx="22" cy="28" rx="4" ry="7" fill="#FF9E9E" opacity="0.65" transform="rotate(-18 22 28)"/>
        <circle cx="26" cy="36" r="2.6" fill="#2D3748"/><circle cx="38" cy="36" r="2.6" fill="#2D3748"/>
        <path d="M27 43 Q32 47 37 43" fill="none" stroke="#2D3748" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    case 'strawberry':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 58 C15 50 11 28 19 20 C25 14 39 14 45 20 C53 28 49 50 32 58 Z" fill="#FF4D6D" stroke="#A61932" stroke-width="3"/>
        <path d="M19 20 Q32 8 45 20 Q38 24 32 18 Q26 24 19 20 Z" fill="#4ADE80" stroke="#15803D" stroke-width="2.4"/>
        <circle cx="22" cy="30" r="2" fill="#FFF199"/><circle cx="42" cy="30" r="2" fill="#FFF199"/>
        <circle cx="26" cy="46" r="2" fill="#FFF199"/><circle cx="38" cy="46" r="2" fill="#FFF199"/>
        <circle cx="27" cy="35" r="2.4" fill="#2D3748"/><circle cx="37" cy="35" r="2.4" fill="#2D3748"/>
        <path d="M28 41 Q32 44 36 41" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'cupcake':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M16 36 L22 57 H42 L48 36 Z" fill="#FFB74D" stroke="#C67600" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M13 36 C13 22 24 17 32 17 C40 17 51 22 51 36 Z" fill="#FF8FAB" stroke="#D63B7A" stroke-width="2.8"/>
        <circle cx="32" cy="13" r="5.5" fill="#FF3B5C" stroke="#A61932" stroke-width="2"/>
        <circle cx="24" cy="28" r="2" fill="#FFD93D"/><circle cx="40" cy="28" r="2" fill="#67DFEE"/>
        <circle cx="27" cy="45" r="2.2" fill="#2D3748"/><circle cx="37" cy="45" r="2.2" fill="#2D3748"/>
        <path d="M29 50 Q32 53 35 50" fill="none" stroke="#2D3748" stroke-width="2" stroke-linecap="round"/>
      </svg>`;
    case 'duck':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="34" cy="43" rx="20" ry="14" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.8"/>
        <circle cx="26" cy="25" r="13" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.8"/>
        <path d="M14 26 L6 29 L14 32 Z" fill="#FF7A2F" stroke="#C65100" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="22" cy="23" r="2.6" fill="#2D3748"/><circle cx="21" cy="22" r="1" fill="#FFFFFF"/>
        <path d="M30 40 Q42 36 46 44 Q38 49 30 45 Z" fill="#FDE047" stroke="#CA8A04" stroke-width="2"/>
      </svg>`;
    case 'fish':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M46 32 L60 18 V46 Z" fill="#FF9F1C" stroke="#C66B00" stroke-width="2.6" stroke-linejoin="round"/>
        <ellipse cx="30" cy="32" rx="20" ry="14" fill="#38BDF8" stroke="#0369A1" stroke-width="2.8"/>
        <path d="M26 19 V45 M36 20 V44" stroke="#E0F2FE" stroke-width="4.5"/>
        <circle cx="19" cy="29" r="3" fill="#1E293B"/><circle cx="18" cy="28" r="1" fill="#FFFFFF"/>
        <path d="M15 36 Q20 39 24 36" fill="none" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'balloon':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 48 Q28 54 34 61" fill="none" stroke="#64748B" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="32" cy="27" rx="18" ry="21" fill="#FF7EB6" stroke="#C92A6B" stroke-width="2.8"/>
        <polygon points="28,47 36,47 32,52" fill="#FF7EB6" stroke="#C92A6B" stroke-width="2"/>
        <ellipse cx="24" cy="20" rx="4" ry="7" fill="#FFFFFF" opacity="0.55" transform="rotate(-18 24 20)"/>
        <circle cx="27" cy="28" r="2.4" fill="#2D3748"/><circle cx="37" cy="28" r="2.4" fill="#2D3748"/>
        <path d="M28 34 Q32 38 36 34" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'star':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 6 L40 23 L58 25 L44 38 L48 56 L32 47 L16 56 L20 38 L6 25 L24 23 Z" fill="#FFD93D" stroke="#D98B00" stroke-width="2.8" stroke-linejoin="round"/>
        <circle cx="27" cy="31" r="2.5" fill="#2D3748"/><circle cx="37" cy="31" r="2.5" fill="#2D3748"/>
        <path d="M28 37 Q32 41 36 37" fill="none" stroke="#2D3748" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`;
    case 'frog':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="22" cy="19" r="9" fill="#4ADE80" stroke="#15803D" stroke-width="2.6"/>
        <circle cx="42" cy="19" r="9" fill="#4ADE80" stroke="#15803D" stroke-width="2.6"/>
        <circle cx="22" cy="19" r="4.5" fill="#FFFFFF"/><circle cx="22" cy="19" r="2.4" fill="#1E293B"/>
        <circle cx="42" cy="19" r="4.5" fill="#FFFFFF"/><circle cx="42" cy="19" r="2.4" fill="#1E293B"/>
        <ellipse cx="32" cy="40" rx="22" ry="16" fill="#4ADE80" stroke="#15803D" stroke-width="2.8"/>
        <ellipse cx="32" cy="45" rx="13" ry="9" fill="#BBF7D0"/>
        <path d="M22 39 Q32 46 42 39" fill="none" stroke="#14532D" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`;
    case 'donut':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="23" fill="#FBBF24" stroke="#B45309" stroke-width="2.8"/>
        <path d="M12 28 C14 14 50 14 52 28 C48 33 43 29 38 33 C33 37 28 30 22 33 C17 35 14 31 12 28 Z" fill="#F472B6" stroke="#BE185D" stroke-width="2.4"/>
        <circle cx="32" cy="32" r="8" fill="#FFFDF7" stroke="#B45309" stroke-width="2.6"/>
        <rect x="20" y="20" width="5" height="2.4" rx="1" fill="#FFD93D" transform="rotate(-20 20 20)"/>
        <rect x="38" y="18" width="5" height="2.4" rx="1" fill="#67DFEE" transform="rotate(24 38 18)"/>
        <rect x="30" y="15" width="5" height="2.4" rx="1" fill="#FFFFFF"/>
      </svg>`;
    case 'carrot':
      return `<svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M28 16 Q22 6 30 9 M32 16 Q32 4 36 10 M36 16 Q44 6 40 14" fill="none" stroke="#22C55E" stroke-width="4" stroke-linecap="round"/>
        <path d="M20 22 C20 15 44 15 44 22 L35 56 C34 59 30 59 29 56 Z" fill="#FB923C" stroke="#C2410C" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M25 28 H33 M30 37 H38 M28 45 H34" stroke="#FDBA74" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
  }
}

export function renderWorldIconSvg(worldId: MathWorldId): string {
  switch (worldId) {
    case 1: // Counting Garden
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <circle cx="26" cy="30" r="13" fill="#FF595E" stroke="#B81D3D" stroke-width="2.8"/>
        <circle cx="52" cy="30" r="13" fill="#FF595E" stroke="#B81D3D" stroke-width="2.8"/>
        <circle cx="39" cy="48" r="13" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.8"/>
        <text x="26" y="35" text-anchor="middle" font-size="14" font-weight="900" fill="#FFF">1</text>
        <text x="52" y="35" text-anchor="middle" font-size="14" font-weight="900" fill="#FFF">2</text>
        <text x="39" y="53" text-anchor="middle" font-size="14" font-weight="900" fill="#78350F">3</text>
      </svg>`;
    case 2: // Compare Seesaw
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <polygon points="40,46 30,66 50,66" fill="#F59E0B" stroke="#B45309" stroke-width="2.8" stroke-linejoin="round"/>
        <g transform="rotate(-11 40 46)">
          <rect x="10" y="42" width="60" height="8" rx="4" fill="#FF7A2F" stroke="#B45309" stroke-width="2.5"/>
          <circle cx="20" cy="34" r="7" fill="#FF595E"/><circle cx="29" cy="24" r="7" fill="#FF595E"/><circle cx="30" cy="34" r="7" fill="#FFD93D"/>
          <circle cx="60" cy="34" r="7" fill="#38BDF8"/>
        </g>
      </svg>`;
    case 3: // Add Train
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <rect x="10" y="26" width="24" height="24" rx="7" fill="#FF595E" stroke="#B81D3D" stroke-width="2.6"/>
        <rect x="46" y="26" width="24" height="24" rx="7" fill="#3B82F6" stroke="#1D4ED8" stroke-width="2.6"/>
        <text x="22" y="44" text-anchor="middle" font-size="16" font-weight="900" fill="#FFF">2</text>
        <text x="58" y="44" text-anchor="middle" font-size="16" font-weight="900" fill="#FFF">1</text>
        <circle cx="40" cy="38" r="9" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.2"/>
        <text x="40" y="44" text-anchor="middle" font-size="16" font-weight="900" fill="#78350F">+</text>
        <circle cx="18" cy="56" r="5" fill="#1E293B"/><circle cx="28" cy="56" r="5" fill="#1E293B"/>
        <circle cx="54" cy="56" r="5" fill="#1E293B"/><circle cx="64" cy="56" r="5" fill="#1E293B"/>
      </svg>`;
    case 4: // Fish Pond Subtract
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <path d="M52 44 L66 32 V56 Z" fill="#FF9F1C" stroke="#C66B00" stroke-width="2.4" stroke-linejoin="round"/>
        <ellipse cx="36" cy="44" rx="20" ry="14" fill="#38BDF8" stroke="#0369A1" stroke-width="2.8"/>
        <text x="34" y="50" text-anchor="middle" font-size="18" font-weight="900" fill="#FFF">−</text>
        <path d="M12 64 Q26 58 40 64 Q54 70 68 64" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>
        <circle cx="24" cy="20" r="5" fill="#E0F2FE"/><circle cx="38" cy="14" r="3.5" fill="#E0F2FE"/>
      </svg>`;
    case 5: // Number Bridge
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <rect x="8" y="28" width="20" height="24" rx="6" fill="#4ADE80" stroke="#15803D" stroke-width="2.5"/>
        <rect x="30" y="24" width="20" height="28" rx="6" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.8" stroke-dasharray="4 3"/>
        <rect x="52" y="28" width="20" height="24" rx="6" fill="#38BDF8" stroke="#0369A1" stroke-width="2.5"/>
        <text x="18" y="46" text-anchor="middle" font-size="15" font-weight="900" fill="#14532D">1</text>
        <text x="40" y="45" text-anchor="middle" font-size="17" font-weight="900" fill="#B45309">?</text>
        <text x="62" y="46" text-anchor="middle" font-size="15" font-weight="900" fill="#FFF">3</text>
      </svg>`;
    case 6: // Magic Tracing Board
      return `<svg viewBox="0 0 80 80" aria-hidden="true">
        <rect x="10" y="14" width="60" height="52" rx="12" fill="#FFFDF7" stroke="#EC4899" stroke-width="3.5"/>
        <path d="M24 30 C32 18 52 20 50 32 C48 40 34 42 48 48 C56 52 44 60 26 55" fill="none" stroke="#EC4899" stroke-width="4.5" stroke-dasharray="5 5" stroke-linecap="round"/>
        <path d="M52 20 L66 8 L72 14 L58 26 L50 28 Z" fill="#FFD93D" stroke="#CA8A04" stroke-width="2.2" stroke-linejoin="round"/>
      </svg>`;
  }
}

export function renderMascotBuddy(profileId: ProfileId, mood: MascotMood): string {
  const bubbleIcon =
    mood === 'cheering'
      ? '⭐'
      : mood === 'excited'
        ? '✨'
        : mood === 'eating'
          ? '😋'
          : mood === 'oops'
            ? '💪'
            : mood === 'curious'
              ? '💫'
              : '';

  return `
    <div class="mp-mascot mp-mascot-${mood}">
      <div class="mp-mascot-avatar">${renderAvatarSvg(profileId)}</div>
      ${bubbleIcon ? `<div class="mp-mascot-spark">${bubbleIcon}</div>` : ''}
    </div>
  `;
}

function renderDotGroup(count: number, maxPerRow = 5): string {
  const dots = Array.from({ length: count }, () => `<span class="mp-mini-dot"></span>`).join('');
  return `<div class="mp-mini-dots" style="--dot-cols: ${Math.min(count, maxPerRow)};">${dots}</div>`;
}

function renderCountableToys(toy: ToyVisualId, count: number, startIdx = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const idx = startIdx + i;
    return `
      <button
        type="button"
        class="mp-toy-item"
        data-countable-idx="${idx}"
        aria-label="Count item ${idx + 1}"
      >
        <span class="mp-toy-badge" aria-hidden="true"></span>
        <span class="mp-toy-art">${renderToySvg(toy)}</span>
      </button>
    `;
  }).join('');
}

export function renderQuestionScene(
  q: MathQuestion,
  session: MathPlaySession,
  profileId: ProfileId
): string {
  const celebrating = session.phase === 'celebrate-q';

  if (q.skill === 'counting' && q.variant === 'feed-mascot') {
    const remaining = Math.max(0, q.targetCount - session.fedCount);
    const progressDots = Array.from({ length: q.targetCount }, (_, i) => {
      const filled = i < session.fedCount;
      return `<span class="mp-feed-dot ${filled ? 'filled' : ''}">${filled ? i + 1 : ''}</span>`;
    }).join('');
    // Always show enough tasty treats to tap (at least remaining, up to 6 visible at a time)
    const trayCount = celebrating ? 0 : Math.max(remaining, Math.min(6, q.targetCount + 1));
    const treats = Array.from({ length: trayCount }, (_, i) => {
      return `
        <button type="button" class="mp-feed-treat" data-feed-treat="${i}" aria-label="Feed treat">
          ${renderToySvg(q.toy)}
        </button>
      `;
    }).join('');

    return `
      <div class="mp-scene mp-scene-feed ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-feed-hero">
          <div class="mp-thought-bubble">
            <span class="mp-thought-num">${q.targetCount}</span>
            <span class="mp-thought-toy">${renderToySvg(q.toy)}</span>
          </div>
          <div class="mp-feed-mascot-wrap">
            ${renderMascotBuddy(profileId, session.mascotMood)}
          </div>
          <div class="mp-feed-meter">${progressDots}</div>
        </div>
        <div class="mp-feed-tray">
          ${
            celebrating
              ? `<div class="mp-scene-yay-badge">🎉 ${q.targetCount}!</div>`
              : treats
          }
        </div>
      </div>
    `;
  }

  if (q.skill === 'counting') {
    const denseClass = q.count >= 8 ? 'is-dense' : '';
    return `
      <div class="mp-scene mp-scene-counting mp-variant-${q.variant} ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-toy-grid ${denseClass}">
          ${renderCountableToys(q.toy, q.count)}
        </div>
      </div>
    `;
  }

  if (q.skill === 'compare' && q.mode === 'make-equal') {
    const diff = q.targetCount - session.equalCurrentCount;
    const tiltDeg = Math.max(-14, Math.min(0, -diff * 4.5));
    const isBalanced = diff <= 0;

    return `
      <div class="mp-scene mp-scene-compare ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-compare-cue mp-cue-equal">
          <span class="mp-cue-symbol">=</span>
        </div>
        <div class="mp-seesaw-wrap">
          <div class="mp-seesaw-beam ${isBalanced ? 'is-balanced' : ''}" style="--tilt: ${tiltDeg}deg;">
            <div class="mp-seesaw-tray mp-tray-left">
              <div class="mp-tray-items">${renderCountableToys(q.toy, q.targetCount, 0)}</div>
              <div class="mp-tray-count-pill">${q.targetCount}</div>
            </div>
            <div class="mp-seesaw-tray mp-tray-right">
              <div class="mp-tray-items">${renderCountableToys(q.toy, session.equalCurrentCount, q.targetCount)}</div>
              <div class="mp-tray-count-pill">${session.equalCurrentCount}</div>
            </div>
          </div>
          <div class="mp-seesaw-pivot"></div>
        </div>
        <div class="mp-equal-action-row">
          ${
            isBalanced
              ? `<div class="mp-scene-yay-badge">🌈 ${q.targetCount} = ${q.targetCount}!</div>`
              : `<button type="button" class="mp-add-equal-btn" data-add-equal="1" aria-label="Add one">
                   <span class="mp-add-plus">+1</span>
                   <span class="mp-add-toy-icon">${renderToySvg(q.toy)}</span>
                 </button>`
          }
        </div>
      </div>
    `;
  }

  if (q.skill === 'compare') {
    const tiltDeg = q.leftCount > q.rightCount ? -10 : 10;
    const leftDisabled = session.disabledSides.has('left');
    const rightDisabled = session.disabledSides.has('right');
    const hintLeft = session.hintHighlightActive && q.correctSide === 'left';
    const hintRight = session.hintHighlightActive && q.correctSide === 'right';
    const isMore = q.mode === 'more';

    return `
      <div class="mp-scene mp-scene-compare ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-compare-cue ${isMore ? 'mp-cue-more' : 'mp-cue-less'}">
          ${
            isMore
              ? `<span class="mp-cue-crown">👑</span><span class="mp-cue-dots-big">● ● ●</span>`
              : `<span class="mp-cue-crown">🪶</span><span class="mp-cue-dots-small">●</span>`
          }
        </div>
        <div class="mp-seesaw-wrap">
          <div class="mp-seesaw-beam" style="--tilt: ${tiltDeg}deg;">
            <button
              type="button"
              class="mp-seesaw-tray mp-tray-pick mp-tray-left ${leftDisabled ? 'is-dimmed' : ''} ${hintLeft ? 'is-hint-glow' : ''} ${celebrating && q.correctSide === 'left' ? 'is-win-tray' : ''}"
              data-compare-side="left"
              ${leftDisabled ? 'disabled' : ''}
              aria-label="Choose left group (${q.leftCount})"
            >
              <div class="mp-tray-items">${Array.from({ length: q.leftCount }, (_, i) => `<span class="mp-tray-toy" data-scaffold-idx="${i}">${renderToySvg(q.toy)}</span>`).join('')}</div>
              ${session.autoCountAlongTriggered || celebrating ? `<div class="mp-tray-count-pill">${q.leftCount}</div>` : ''}
            </button>
            <button
              type="button"
              class="mp-seesaw-tray mp-tray-pick mp-tray-right ${rightDisabled ? 'is-dimmed' : ''} ${hintRight ? 'is-hint-glow' : ''} ${celebrating && q.correctSide === 'right' ? 'is-win-tray' : ''}"
              data-compare-side="right"
              ${rightDisabled ? 'disabled' : ''}
              aria-label="Choose right group (${q.rightCount})"
            >
              <div class="mp-tray-items">${Array.from({ length: q.rightCount }, (_, i) => `<span class="mp-tray-toy" data-scaffold-idx="${q.leftCount + i}">${renderToySvg(q.toy)}</span>`).join('')}</div>
              ${session.autoCountAlongTriggered || celebrating ? `<div class="mp-tray-count-pill">${q.rightCount}</div>` : ''}
            </button>
          </div>
          <div class="mp-seesaw-pivot"></div>
        </div>
      </div>
    `;
  }

  if (q.skill === 'addition') {
    return `
      <div class="mp-scene mp-scene-addition mp-add-${q.scene} ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-add-groups">
          <div class="mp-add-pod mp-pod-left">
            <div class="mp-pod-items">${renderCountableToys(q.toyA, q.left, 0)}</div>
          </div>
          <div class="mp-operator-badge">+</div>
          <div class="mp-add-pod mp-pod-right">
            <div class="mp-pod-items">${renderCountableToys(q.toyB, q.right, q.left)}</div>
          </div>
        </div>
        <div class="mp-equation-strip">
          <span class="mp-eq-num">${q.left}</span>
          <span class="mp-eq-op">+</span>
          <span class="mp-eq-num">${q.right}</span>
          <span class="mp-eq-op">=</span>
          <span class="mp-eq-ans ${celebrating ? 'is-solved' : ''}">${celebrating ? q.answer : '?'}</span>
        </div>
      </div>
    `;
  }

  if (q.skill === 'subtraction') {
    const remainingCount = q.start - q.removed;
    const activeItems = renderCountableToys(q.toy, remainingCount, 0);
    const removedItems = Array.from({ length: q.removed }, () => {
      return `
        <span class="mp-toy-item mp-toy-removed" aria-hidden="true">
          <span class="mp-toy-art">${renderToySvg(q.toy)}</span>
          <span class="mp-removed-mark">${q.scene === 'chomp' ? '😋' : '💨'}</span>
        </span>
      `;
    }).join('');

    return `
      <div class="mp-scene mp-scene-subtraction mp-sub-${q.scene} ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-sub-stage">
          ${activeItems}
          ${removedItems}
        </div>
        <div class="mp-equation-strip">
          <span class="mp-eq-num">${q.start}</span>
          <span class="mp-eq-op">−</span>
          <span class="mp-eq-num is-removed-num">${q.removed}</span>
          <span class="mp-eq-op">=</span>
          <span class="mp-eq-ans ${celebrating ? 'is-solved' : ''}">${celebrating ? q.answer : '?'}</span>
        </div>
      </div>
    `;
  }

  if (q.skill === 'sequence') {
    const cars = q.items
      .map((val, idx) => {
        const isGap = val === null;
        const displayVal = isGap ? (celebrating ? String(q.answer) : '?') : String(val);
        return `
          <div class="mp-seq-slot ${isGap ? 'is-gap' : ''} ${isGap && celebrating ? 'is-filled' : ''}" data-seq-idx="${idx}">
            <span class="mp-seq-num">${displayVal}</span>
            ${q.scene === 'train' ? '<span class="mp-car-wheels"><i></i><i></i></span>' : ''}
          </div>
        `;
      })
      .join('<span class="mp-seq-link"></span>');

    return `
      <div class="mp-scene mp-scene-sequence mp-seq-${q.scene} ${celebrating ? 'is-celebrating' : ''}">
        <div class="mp-seq-track">
          ${q.scene === 'train' ? '<div class="mp-train-engine">🚂</div>' : ''}
          <div class="mp-seq-row">${cars}</div>
        </div>
      </div>
    `;
  }

  // World 6 Tracing prompt header (actual interactive tracing board mounts below)
  const dotsHtml =
    q.targetNumber >= 1
      ? `<div class="mp-trace-prompt-toys">${renderCountableToys(q.toy, q.targetNumber, 0)}</div>`
      : `<div class="mp-trace-zero-pill">0</div>`;

  return `
    <div class="mp-scene mp-scene-tracing-prompt ${celebrating ? 'is-celebrating' : ''}">
      ${
        q.promptType === 'digit'
          ? `<div class="mp-trace-prompt-row">
               <div class="mp-trace-big-badge">${q.targetNumber}</div>
               ${dotsHtml}
             </div>`
          : `<div class="mp-trace-prompt-row is-count-write">
               ${dotsHtml}
               <div class="mp-trace-arrow-eq">=</div>
               <div class="mp-trace-big-badge ${celebrating ? 'is-solved' : 'is-mystery'}">${celebrating ? q.targetNumber : '?'}</div>
             </div>`
      }
    </div>
  `;
}

const BALLOON_COLORS = ['#FF595E', '#38BDF8', '#FFD93D', '#A855F7', '#4ADE80'];
const FISH_COLORS = ['#FF7A2F', '#38BDF8', '#A855F7', '#EC4899', '#10B981'];

export function renderChoiceDeck(q: MathQuestion, session: MathPlaySession): string {
  if (
    q.skill === 'tracing' ||
    q.skill === 'compare' ||
    (q.skill === 'counting' && q.variant === 'feed-mascot')
  ) {
    return '';
  }

  const isBalloon = q.skill === 'counting' && q.variant === 'balloon-pop';
  const isFish = q.skill === 'subtraction';
  const isBlock = q.skill === 'sequence';
  const showDotHints =
    (q.skill === 'counting' && q.count <= 5) || session.hintHighlightActive;

  const buttons = q.choices
    .map((val, idx) => {
      const disabled = session.disabledChoices.has(val);
      const isHint = session.hintHighlightActive && val === q.answer;
      const isSolved = session.phase === 'celebrate-q' && val === q.answer;

      if (isBalloon) {
        const bg = BALLOON_COLORS[idx % BALLOON_COLORS.length];
        return `
          <button
            type="button"
            class="mp-choice-btn mp-choice-balloon ${disabled ? 'is-dimmed' : ''} ${isHint ? 'is-hint-glow' : ''} ${isSolved ? 'is-popped' : ''}"
            data-choice="${val}"
            style="--balloon-bg: ${bg};"
            ${disabled ? 'disabled' : ''}
            aria-label="Answer ${val}"
          >
            <span class="mp-choice-num">${val}</span>
            ${showDotHints && val <= 5 ? renderDotGroup(val) : ''}
          </button>
        `;
      }

      if (isFish) {
        const bg = FISH_COLORS[idx % FISH_COLORS.length];
        return `
          <button
            type="button"
            class="mp-choice-btn mp-choice-fish ${disabled ? 'is-dimmed' : ''} ${isHint ? 'is-hint-glow' : ''} ${isSolved ? 'is-caught' : ''}"
            data-choice="${val}"
            style="--fish-bg: ${bg};"
            ${disabled ? 'disabled' : ''}
            aria-label="Catch fish ${val}"
          >
            <span class="mp-fish-tail" aria-hidden="true"></span>
            <span class="mp-fish-body">
              <span class="mp-fish-eye" aria-hidden="true"></span>
              <span class="mp-choice-num">${val}</span>
            </span>
          </button>
        `;
      }

      return `
        <button
          type="button"
          class="mp-choice-btn ${isBlock ? 'mp-choice-block' : 'mp-choice-tile'} ${disabled ? 'is-dimmed' : ''} ${isHint ? 'is-hint-glow' : ''} ${isSolved ? 'is-won' : ''}"
          data-choice="${val}"
          ${disabled ? 'disabled' : ''}
          aria-label="Answer ${val}"
        >
          <span class="mp-choice-num">${val}</span>
          ${showDotHints && val <= 5 ? renderDotGroup(val) : ''}
        </button>
      `;
    })
    .join('');

  return `<div class="mp-choice-deck ${isFish ? 'is-pond' : ''}">${buttons}</div>`;
}

export function renderSurpriseEggSvg(taps: number): string {
  const crack1 =
    taps >= 1
      ? `<path d="M52 72 L66 84 L58 98 L74 110" fill="none" stroke="#78350F" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
      : '';
  const crack2 =
    taps >= 2
      ? `<path d="M108 66 L94 82 L106 94 L86 108" fill="none" stroke="#78350F" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
         <path d="M74 110 L86 108" stroke="#FFFBEB" stroke-width="4" stroke-linecap="round"/>`
      : '';
  const glow =
    taps >= 2
      ? `<circle cx="80" cy="92" r="32" fill="#FFFBEB" opacity="0.45"/>`
      : '';

  return `<svg viewBox="0 0 160 180" class="mp-egg-svg mp-egg-tap-${taps}" aria-hidden="true">
    <ellipse cx="80" cy="166" rx="46" ry="10" fill="rgba(0,0,0,0.14)"/>
    <path d="M80 14 C122 14 142 78 138 118 C134 150 110 164 80 164 C50 164 26 150 22 118 C18 78 38 14 80 14 Z" fill="#FFD93D" stroke="#D97706" stroke-width="5"/>
    <circle cx="52" cy="56" r="11" fill="#FF7EB6"/>
    <circle cx="108" cy="52" r="9" fill="#38BDF8"/>
    <circle cx="46" cy="116" r="12" fill="#4ADE80"/>
    <circle cx="110" cy="118" r="13" fill="#A855F7"/>
    <circle cx="82" cy="88" r="10" fill="#FF595E"/>
    <ellipse cx="58" cy="40" rx="8" ry="16" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 58 40)"/>
    ${glow}
    ${crack1}
    ${crack2}
  </svg>`;
}
