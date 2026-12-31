import { audioManager } from '../../core/audio';
import { PARENT_ICONS } from '../icons/parent';
import { el, iconEl } from './dom';

/** The addition question. A wrong answer counts as leaving, so guessing gets a child nowhere. */
export function createGate(
  onPass: () => void,
  onLeave: () => void,
  onFail: () => void = onLeave
): HTMLElement {
  const a = 3 + Math.floor(Math.random() * 5);
  const b = 2 + Math.floor(Math.random() * 5);
  const answer = a + b;
  const wrong1 = answer + (Math.random() > 0.5 ? 2 : -1);
  const wrong2 = answer + (wrong1 < answer ? 2 : -2);
  const choices = [answer, wrong1, wrong2].sort(() => Math.random() - 0.5);

  const close = el(
    'button',
    { type: 'button', class: 'pc-icon-btn', 'aria-label': 'Close' },
    iconEl(PARENT_ICONS.close)
  );
  close.addEventListener('click', onLeave);

  const answers = choices.map((value) => {
    const button = el('button', { type: 'button', class: 'pc-btn pc-answer' }, String(value));
    button.addEventListener('click', () => {
      audioManager.playTap();
      if (value === answer) onPass();
      else onFail();
    });
    return button;
  });

  return el(
    'div',
    {
      class: 'pc-gate',
      role: 'dialog',
      'aria-modal': 'true',
      'aria-labelledby': 'pc-gate-title',
      'aria-describedby': 'pc-gate-hint pc-gate-question',
      tabindex: '-1',
    },
    el(
      'div',
      { class: 'pc-gate-head' },
      el('h2', { id: 'pc-gate-title', class: 'pc-title' }, 'Parents only'),
      close
    ),
    el('p', { id: 'pc-gate-hint', class: 'pc-hint' }, 'Answer to open the settings.'),
    el('p', { id: 'pc-gate-question', class: 'pc-question' }, `${a} + ${b} = ?`),
    el('div', { class: 'pc-answers' }, ...answers)
  );
}
