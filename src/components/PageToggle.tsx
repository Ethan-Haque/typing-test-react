import { MdKeyboard, MdLeaderboard } from 'react-icons/md';
import type { Page } from '../types';

interface PageToggleProps {
  /** The page currently in view; the button offers the other one. */
  page: Page;
  onToggle: () => void;
  hidden: boolean;
}

/** Floating button that scrolls between the test and the leaderboard. */
export function PageToggle({ page, onToggle, hidden }: PageToggleProps) {
  const target: Page = page === 'test' ? 'leaderboard' : 'test';
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={hidden}
      aria-label={`Go to ${target}`}
      className={`fixed z-90 bottom-10 right-8 w-[calc(20px_+_4vmin)] h-[calc(20px_+_4vmin)] rounded-full drop-shadow-lg flex justify-center items-center text-[calc(4px_+_3vmin)] hover:drop-shadow-2xl duration-500 ${
        hidden ? 'hidden' : ''
      }`}
    >
      {target === 'leaderboard' ? <MdLeaderboard /> : <MdKeyboard />}
      <div className="ml-1 key text-[20px]">r</div>
    </button>
  );
}

export default PageToggle;
