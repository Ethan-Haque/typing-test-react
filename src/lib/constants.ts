/** Characters shown either side of the caret; the rest is padded out of view. */
export const VISIBLE_CHARS = 20;

/** Word the user types on the start screen to begin a run. */
export const BEGIN_WORD = 'begin';

/** Word the user types after a run to confirm submitting the score. */
export const SUBMIT_WORD = 'submit';

export const MIN_CREDENTIAL_LENGTH = 3;
export const MAX_CREDENTIAL_LENGTH = 11;

/** How many sentences to pull down, regardless of how many the run will use. */
export const SENTENCES_FETCHED = 3;

/** Countdown resolution, in milliseconds. */
export const TICK_MS = 100;

/** Duration of the scroll between the test and the leaderboard. */
export const SCROLL_DURATION_MS = 550;

export const RESTART_TEXT = 'RESTART';
export const RESTART_KEY = 'CTRL+R';
export const MENU_TEXT = 'Menu';
export const MENU_KEY = 'm';

export const STORAGE_KEYS = {
  theme: 'theme',
  timer: 'milliseconds',
  sentenceCount: 'sentenceCount',
} as const;
