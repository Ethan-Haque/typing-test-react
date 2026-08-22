import {
  BEGIN_WORD,
  MAX_CREDENTIAL_LENGTH,
  MENU_KEY,
  MENU_TEXT,
  MIN_CREDENTIAL_LENGTH,
  RESTART_KEY,
  RESTART_TEXT,
  SUBMIT_WORD,
  VISIBLE_CHARS,
} from '../lib/constants';
import { calculateAccuracy, calculateWpm } from '../lib/stats';
import { STATUS } from '../types';
import type { MenuState, SentenceCount, Status } from '../types';

/**
 * The text is modelled as three buckets either side of a fixed caret: what has
 * been typed, the character under the caret, and what is still to come. The
 * padding strings keep the caret centred while the text scrolls past it.
 */
export interface GameState {
  status: Status;
  menu: MenuState;
  /** Source text for the run: the fetched sentences, then the sliced paragraph. */
  words: string;
  typed: string;
  current: string;
  incoming: string;
  leftPad: string;
  rightPad: string;
  wordCount: number;
  keystrokes: number;
  wpm: number;
  accuracy: number;
  invalidInput: boolean;
  endMessage: string;
  topText: string;
  topKey: string;
  username: string;
  accountExists: boolean;
}

export type Action =
  | { type: 'SET_WORDS'; words: string }
  | { type: 'TOGGLE_MENU' }
  | { type: 'TYPE_CHAR'; key: string; elapsedMs: number; sentenceCount: SentenceCount }
  | { type: 'PROMPT_INPUT'; key: string }
  | { type: 'PROMPT'; status: Extract<Status, 'NAME' | 'PASSWORD'>; message: string }
  | { type: 'ACCOUNT_CHECKED'; username: string; exists: boolean }
  | { type: 'AUTH_FAILED'; message: string }
  | { type: 'TIMEOUT' }
  | { type: 'SCORE_SAVED' }
  | { type: 'SCORE_FAILED'; message: string };

const PROMPT_RIGHT_PAD = ' '.repeat(5);
const SUBMIT_LEFT_PAD = '  Submit score? ';
const SUBMIT_RIGHT_PAD = ' '.repeat(11);
const BEGIN_LEFT_PAD = ' '.repeat(4);

export function createInitialState(): GameState {
  return {
    status: STATUS.BEGIN,
    menu: 'closed',
    words: BEGIN_WORD,
    typed: '',
    current: BEGIN_WORD.charAt(0),
    incoming: BEGIN_WORD.slice(1),
    leftPad: BEGIN_LEFT_PAD,
    rightPad: '',
    wordCount: 0,
    keystrokes: 0,
    wpm: 0,
    accuracy: 100,
    invalidInput: false,
    endMessage: '',
    topText: MENU_TEXT,
    topKey: MENU_KEY,
    username: '',
    accountExists: false,
  };
}

/**
 * Clears the typing buckets and shows a single-line prompt. Every screen that
 * asks the user for something funnels through here.
 */
function promptState(state: GameState, status: Status, message: string): GameState {
  return {
    ...state,
    status,
    endMessage: message,
    leftPad: '',
    rightPad: PROMPT_RIGHT_PAD,
    typed: '',
    current: '',
    incoming: '',
    // An empty field is below the minimum length, so Enter is refused until
    // the user has actually typed something.
    invalidInput: true,
  };
}

/** Clears the typing buckets for a screen that no longer accepts input. */
function endState(state: GameState, status: Status, message: string, topText: string): GameState {
  return {
    ...state,
    status,
    menu: 'closed',
    topText,
    topKey: RESTART_KEY,
    endMessage: message,
    leftPad: '',
    rightPad: '',
    typed: '',
    current: '',
    incoming: '',
    invalidInput: false,
  };
}

/** Accuracy is only tracked once the run proper has started. */
function countKeystroke(state: GameState, statusBefore: Status): GameState {
  if (statusBefore !== STATUS.TEST) return state;
  const keystrokes = state.keystrokes + 1;
  return { ...state, keystrokes, accuracy: calculateAccuracy(state.typed.length, keystrokes) };
}

/**
 * The API always returns three sentences; the run uses however many the user
 * asked for. Falls back to the whole text when it has no sentence punctuation,
 * which happens if the fetch failed and `words` is still the start word.
 */
function sliceParagraph(words: string, sentenceCount: SentenceCount): string {
  const sentences = words.match(/[^.!?]+[.!?]+/g);
  if (!sentences || sentences.length === 0) return words;
  return sentences.slice(0, sentenceCount).join('');
}

function startTest(state: GameState, sentenceCount: SentenceCount): GameState {
  const paragraph = sliceParagraph(state.words, sentenceCount);
  return {
    ...state,
    status: STATUS.TEST,
    // The menu button is removed outright for the duration of a run.
    menu: 'hidden',
    words: paragraph,
    typed: '',
    current: paragraph.charAt(0),
    incoming: paragraph.slice(1),
    leftPad: ' '.repeat(VISIBLE_CHARS),
    rightPad: '',
    invalidInput: false,
  };
}

function finishTest(state: GameState, elapsedMs: number): GameState {
  // The final word has no trailing space to trigger the usual count.
  const wordCount = state.wordCount + 1;
  return {
    ...state,
    status: STATUS.SUBMIT,
    menu: 'closed',
    topText: RESTART_TEXT,
    topKey: RESTART_KEY,
    wordCount,
    wpm: calculateWpm(wordCount, elapsedMs),
    words: SUBMIT_WORD,
    typed: '',
    current: SUBMIT_WORD.charAt(0),
    incoming: SUBMIT_WORD.slice(1),
    leftPad: SUBMIT_LEFT_PAD,
    rightPad: SUBMIT_RIGHT_PAD,
    invalidInput: false,
  };
}

function typeChar(
  state: GameState,
  key: string,
  elapsedMs: number,
  sentenceCount: SentenceCount,
): GameState {
  const statusBefore = state.status;

  if (key !== state.current) {
    // A wrong key is only an error once the run has started; the start screen
    // ignores stray keys so menu shortcuts do not flash red.
    const missed = statusBefore === STATUS.BEGIN ? state : { ...state, invalidInput: true };
    return countKeystroke(missed, statusBefore);
  }

  const wasLastChar = state.incoming.length === 0;

  let next: GameState = {
    ...state,
    invalidInput: false,
    typed: state.typed + state.current,
    current: state.incoming.charAt(0),
    incoming: state.incoming.slice(1),
    // Consume the left pad first, then start growing the right one, so the
    // caret stays put while the text slides underneath it.
    leftPad: state.leftPad.length > 0 ? state.leftPad.slice(1) : state.leftPad,
    rightPad: state.incoming.length <= VISIBLE_CHARS ? `${state.rightPad} ` : state.rightPad,
  };

  if (statusBefore === STATUS.TEST && key === ' ') {
    const wordCount = state.wordCount + 1;
    next = { ...next, wordCount, wpm: calculateWpm(wordCount, elapsedMs) };
  }

  next = countKeystroke(next, statusBefore);

  if (wasLastChar) {
    if (statusBefore === STATUS.BEGIN) return startTest(next, sentenceCount);
    if (statusBefore === STATUS.TEST) return finishTest(next, elapsedMs);
  }
  return next;
}

/** Handles a keystroke in the username and passcode fields. */
function promptInput(state: GameState, key: string): GameState {
  let value = state.current;
  if (key === 'Backspace') {
    value = value.slice(0, -1);
  } else if (key.length === 1 && /[a-z0-9]/i.test(key) && value.length < MAX_CREDENTIAL_LENGTH) {
    value += key;
  } else {
    return state;
  }
  return { ...state, current: value, invalidInput: value.length < MIN_CREDENTIAL_LENGTH };
}

export function gameReducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_WORDS':
      // Only the source text changes; the user is still typing the start word.
      return { ...state, words: action.words };

    case 'TOGGLE_MENU':
      if (state.menu === 'hidden') return state;
      return { ...state, menu: state.menu === 'open' ? 'closed' : 'open' };

    case 'TYPE_CHAR':
      return typeChar(state, action.key, action.elapsedMs, action.sentenceCount);

    case 'PROMPT_INPUT':
      return promptInput(state, action.key);

    case 'PROMPT':
      return promptState(state, action.status, action.message);

    case 'ACCOUNT_CHECKED':
      return {
        ...promptState(state, STATUS.PASSWORD, 'Password:  '),
        username: action.username,
        accountExists: action.exists,
        topKey: RESTART_KEY,
        topText: action.exists
          ? `Welcome back, ${action.username}`
          : `Thank you for joining ${action.username}`,
      };

    case 'AUTH_FAILED':
      // Stay on whichever prompt failed and keep its label; the reason goes in
      // the header, and the field is cleared for another attempt.
      return { ...promptState(state, state.status, state.endMessage), topText: action.message };

    case 'TIMEOUT':
      if (state.status !== STATUS.TEST) return state;
      return endState(
        state,
        STATUS.FAIL,
        'Ran out of time. Press CTRL + R to try again.',
        RESTART_TEXT,
      );

    case 'SCORE_SAVED':
      return endState(
        state,
        STATUS.SUCCESS,
        'Nice Job. Press CTRL + R to try again.',
        'Score Saved',
      );

    case 'SCORE_FAILED':
      return endState(state, STATUS.FAIL, action.message, RESTART_TEXT);
  }
}
