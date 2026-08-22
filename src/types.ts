/** The seven screens the typing test moves through, in rough order. */
export const STATUS = {
  BEGIN: 'BEGIN',
  TEST: 'TEST',
  SUBMIT: 'SUBMIT',
  NAME: 'NAME',
  PASSWORD: 'PASSWORD',
  SUCCESS: 'SUCCESS',
  FAIL: 'FAIL',
} as const;

export type Status = (typeof STATUS)[keyof typeof STATUS];

/**
 * `hidden` is distinct from `closed`: during a run the menu button is removed
 * entirely rather than just collapsed.
 */
export type MenuState = 'open' | 'closed' | 'hidden';

export type ThemeName = 'light' | 'grey' | 'dark';

export type SentenceCount = 1 | 2 | 3;

export type TimerMs = 15000 | 30000 | 60000;

export type Page = 'test' | 'leaderboard';

/**
 * A leaderboard row. `wpm` and `accuracy` are submitted as fixed-point strings
 * and echoed back by the API as stored, so both shapes have to be accepted.
 */
export interface Score {
  username: string;
  wpm: string | number;
  accuracy: string | number;
}

/** Emitted by TypingTest when a score is persisted, so the leaderboard can follow. */
export interface ScoreSavedEvent {
  sentenceCount: SentenceCount;
  nonce: number;
}

export const TIMER_OPTIONS = [15000, 30000, 60000] as const satisfies readonly TimerMs[];
export const SENTENCE_OPTIONS = [1, 2, 3] as const satisfies readonly SentenceCount[];

export const DEFAULT_TIMER_MS: TimerMs = 30000;
export const DEFAULT_SENTENCE_COUNT: SentenceCount = 1;

/** Guards for values read back out of localStorage, which is untyped. */
export function isTimerMs(value: unknown): value is TimerMs {
  return TIMER_OPTIONS.includes(value as TimerMs);
}

export function isSentenceCount(value: unknown): value is SentenceCount {
  return SENTENCE_OPTIONS.includes(value as SentenceCount);
}
