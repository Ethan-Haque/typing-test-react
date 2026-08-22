import { MENU_TEXT } from '../lib/constants';
import { RadioGroup } from './RadioGroup';
import type { RadioOption } from './RadioGroup';
import { PageToggle } from './PageToggle';
import type { MenuState, Page, SentenceCount, TimerMs } from '../types';

const TIMER_OPTIONS: readonly RadioOption<TimerMs>[] = [
  { value: 15000, label: '15s', shortcut: 'a' },
  { value: 30000, label: '30s', shortcut: 's' },
  { value: 60000, label: '60s', shortcut: 'd' },
];

const SENTENCE_OPTIONS: readonly RadioOption<SentenceCount>[] = [
  { value: 1, label: ' 1 ', shortcut: 'j' },
  { value: 2, label: ' 2 ', shortcut: 'k' },
  { value: 3, label: ' 3 ', shortcut: 'l' },
];

interface MenuProps {
  menu: MenuState;
  topText: string;
  topKey: string;
  durationMs: TimerMs;
  onDurationChange: (value: TimerMs) => void;
  sentenceCount: SentenceCount;
  onSentenceCountChange: (value: SentenceCount) => void;
  onToggleMenu: () => void;
  onRestart: () => void;
  page: Page;
  onSwitchPage: () => void;
}

/**
 * The top bar: settings either side of the menu/restart button. The settings
 * fade rather than unmount so the bar keeps its height and the layout below
 * does not jump.
 */
export function Menu({
  menu,
  topText,
  topKey,
  durationMs,
  onDurationChange,
  sentenceCount,
  onSentenceCountChange,
  onToggleMenu,
  onRestart,
  page,
  onSwitchPage,
}: MenuProps) {
  const isOpen = menu === 'open';
  const isHidden = menu === 'hidden';
  const panelClass = isOpen ? 'opacity-100' : 'opacity-0';

  return (
    <div className="section text-[calc(5px_+_2vmin)]">
      <div className={panelClass} aria-hidden={!isOpen}>
        <RadioGroup
          name="time"
          label="Timer"
          options={TIMER_OPTIONS}
          value={durationMs}
          onChange={onDurationChange}
        />
      </div>

      <div className="w-1/6 text">
        <button
          type="button"
          className={isHidden ? 'h-[7rem] opacity-0' : 'h-[7rem] opacity-100'}
          disabled={isHidden}
          onClick={topText === MENU_TEXT ? onToggleMenu : onRestart}
        >
          <div>{topText}</div>
          <div className="key">{topKey}</div>
        </button>
        <PageToggle page={page} onToggle={onSwitchPage} hidden={isHidden} />
      </div>

      <div className={panelClass} aria-hidden={!isOpen}>
        <RadioGroup
          name="sentenceCount"
          label="Sentences"
          options={SENTENCE_OPTIONS}
          value={sentenceCount}
          onChange={onSentenceCountChange}
        />
      </div>
    </div>
  );
}

export default Menu;
