import { audioManager } from '../../core/audio';
import type { ProfileData, ProfileId } from '../../core/types';
import { PARENT_ICONS } from '../icons/parent';
import { el, iconEl, setText } from './dom';
import type {
  ChoiceSetting,
  Fact,
  PanelContext,
  Setting,
  SkillReport,
  SwitchSetting,
  Unlock,
} from './types';

/** A piece of a panel. sync() updates it in place, so focus and scroll position survive. */
export interface Part {
  node: HTMLElement;
  sync: (ctx: PanelContext) => void;
}

/** A titled group of parts. The title can name the child whose data it shows. */
export function section(title: string | ((childName: string) => string), ...parts: Part[]): Part {
  const heading = el('h4', { class: 'pc-section-title' });
  return {
    node: el('section', { class: 'pc-section' }, heading, ...parts.map((part) => part.node)),
    sync: (ctx) => {
      setText(heading, typeof title === 'string' ? title : title(ctx.child.label));
      parts.forEach((part) => part.sync(ctx));
    },
  };
}

export function settingRow(setting: Setting): Part {
  return setting.kind === 'switch' ? switchRow(setting) : choiceRow(setting);
}

function switchRow(setting: SwitchSetting): Part {
  const id = `pc-${setting.id}`;
  const input = el('input', { type: 'checkbox', role: 'switch', id, class: 'pc-switch' });
  const text = el('div', { class: 'pc-row-text' }, el('label', { for: id }, setting.label));
  if (setting.hint) {
    const hintId = `${id}-hint`;
    text.append(el('p', { id: hintId, class: 'pc-hint' }, setting.hint));
    input.setAttribute('aria-describedby', hintId);
  }
  input.addEventListener('change', () => {
    setting.write(input.checked);
    audioManager.playTap();
  });
  return {
    node: el('div', { class: 'pc-row pc-row-switch' }, text, input),
    sync: ({ state }) => {
      input.checked = setting.read(state);
    },
  };
}

function choiceRow(setting: ChoiceSetting): Part {
  const id = `pc-${setting.id}`;
  const hint = el('p', { id: `${id}-hint`, class: 'pc-hint' });
  const inputs = setting.options.map((option) =>
    el('input', { type: 'radio', name: id, value: option.value })
  );
  const segments = setting.options.map((option, i) => {
    const label = el('span', { class: 'pc-segment-label' }, option.label);
    if (option.spoken) label.append(el('span', { class: 'pc-sr' }, ` ${option.spoken}`));
    return el('label', { class: 'pc-segment' }, inputs[i], label);
  });

  inputs.forEach((input) => {
    input.addEventListener('change', () => {
      setting.write(input.value);
      audioManager.playTap();
    });
  });

  return {
    node: el(
      'div',
      { class: 'pc-row pc-row-choice' },
      el(
        'div',
        { class: 'pc-row-text' },
        el('span', { id, class: 'pc-row-label' }, setting.label),
        hint
      ),
      el(
        'div',
        {
          class: 'pc-segments',
          role: 'radiogroup',
          'aria-labelledby': id,
          'aria-describedby': hint.id,
        },
        ...segments
      )
    ),
    sync: ({ state }) => {
      const current = setting.read(state);
      inputs.forEach((input) => {
        input.checked = input.value === current;
      });
      const selected = setting.options.find((option) => option.value === current);
      setText(hint, selected?.hint ?? setting.hint ?? '');
    },
  };
}

export function factList(facts: readonly Fact[]): Part {
  const values = facts.map(() => el('dd'));
  return {
    node: el(
      'dl',
      { class: 'pc-facts' },
      ...facts.map((fact, i) => el('div', {}, el('dt', {}, fact.label), values[i]))
    ),
    sync: ({ progress }) => facts.forEach((fact, i) => setText(values[i], fact.read(progress))),
  };
}

export function skillReport({ skills }: SkillReport): Part {
  const empty = el('p', { class: 'pc-hint' });
  const list = el('ul', { class: 'pc-report' });
  const rows = skills.map((skill) => {
    const fill = el('span', { class: 'pc-bar-fill' });
    const bar = el('span', { class: 'pc-bar', 'aria-hidden': 'true' }, fill);
    const value = el('span', { class: 'pc-report-value' });
    const row = el('li', {}, el('span', {}, skill.label), bar, value);
    list.append(row);
    return { read: skill.read, fill, value, row };
  });

  return {
    node: el('div', {}, empty, list),
    sync: ({ progress, child }) => {
      const stats = rows.map((row) => row.read(progress));
      const hasAnswers = stats.some((stat) => (stat?.answered ?? 0) > 0);
      setText(
        empty,
        hasAnswers
          ? `Questions ${child.label} answered without a mistake.`
          : `No answers yet. Results show here once ${child.label} has played.`
      );
      list.hidden = !hasAnswers;
      rows.forEach(({ fill, value, row }, i) => {
        const { answered, firstTryCorrect } = stats[i] ?? { answered: 0, firstTryCorrect: 0 };
        row.classList.toggle('is-empty', answered === 0);
        fill.style.width = answered > 0 ? `${(firstTryCorrect / answered) * 100}%` : '0';
        setText(value, answered > 0 ? `${firstTryCorrect} of ${answered}` : 'Not played yet');
      });
    },
  };
}

export function unlockGroup(unlocks: readonly Unlock[]): Part {
  const note = el('p', { class: 'pc-hint' });
  let childId: ProfileId | null = null;

  const items = unlocks.map((unlock) => {
    const button = el(
      'button',
      { type: 'button', class: 'pc-unlock' },
      el('span', {}, unlock.label)
    );
    if (unlock.detail) button.append(' ', el('span', { class: 'pc-unlock-detail' }, unlock.detail));
    button.addEventListener('click', () => {
      if (childId) unlock.run(childId);
    });
    const done = el(
      'p',
      { class: 'pc-unlock-done', tabindex: '-1' },
      iconEl(PARENT_ICONS.check),
      el('span', {}, unlock.label, ' ', el('span', { class: 'pc-unlock-detail' }, 'Unlocked'))
    );
    return { node: el('li', {}, button, done), button, done, isDone: unlock.isDone };
  });

  const syncItem = ({ button, done, isDone }: (typeof items)[number], progress: ProfileData) => {
    const complete = isDone(progress);
    if (button.hidden === complete) return;
    const hadFocus = document.activeElement === button;
    button.hidden = complete;
    done.hidden = !complete;
    if (complete && hadFocus) done.focus({ preventScroll: true });
  };
  items.forEach(({ done }) => {
    done.hidden = true;
  });

  return {
    node: el(
      'div',
      {},
      note,
      el('ul', { class: 'pc-unlocks' }, ...items.map((item) => item.node))
    ),
    sync: ({ child, progress }) => {
      childId = child.id;
      setText(note, `Stays unlocked until you reset ${child.label}'s progress.`);
      items.forEach((item) => syncItem(item, progress));
    },
  };
}
