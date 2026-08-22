import { describe, expect, it } from 'vitest';
import { createInitialState, gameReducer } from './gameMachine';
import type { GameState } from './gameMachine';
import { BEGIN_WORD, MAX_CREDENTIAL_LENGTH, SUBMIT_WORD } from '../lib/constants';
import { STATUS } from '../types';
import type { SentenceCount } from '../types';

const SENTENCES = 'One two three. Four five six. Seven eight nine.';

/** Types a whole string one character at a time, as the key handler would. */
function type(state: GameState, text: string, elapsedMs = 0, sentenceCount: SentenceCount = 1) {
  return [...text].reduce(
    (current, key) => gameReducer(current, { type: 'TYPE_CHAR', key, elapsedMs, sentenceCount }),
    state,
  );
}

function loaded() {
  return gameReducer(createInitialState(), { type: 'SET_WORDS', words: SENTENCES });
}

describe('initial state', () => {
  it('starts on the begin word with the menu closed', () => {
    const state = createInitialState();
    expect(state.status).toBe(STATUS.BEGIN);
    expect(state.current + state.incoming).toBe(BEGIN_WORD);
    expect(state.menu).toBe('closed');
  });
});

describe('SET_WORDS', () => {
  it('stores the fetched text without disturbing the begin word', () => {
    const state = loaded();
    expect(state.words).toBe(SENTENCES);
    expect(state.current + state.incoming).toBe(BEGIN_WORD);
  });
});

describe('BEGIN -> TEST', () => {
  it('starts the run once the begin word is typed', () => {
    const state = type(loaded(), BEGIN_WORD);
    expect(state.status).toBe(STATUS.TEST);
    // The menu button is removed outright for the duration of a run.
    expect(state.menu).toBe('hidden');
  });

  it('slices the fetched text to the chosen number of sentences', () => {
    expect(type(loaded(), BEGIN_WORD, 0, 1).words).toBe('One two three.');
    expect(type(loaded(), BEGIN_WORD, 0, 2).words).toBe('One two three. Four five six.');
    expect(type(loaded(), BEGIN_WORD, 0, 3).words).toBe(SENTENCES);
  });

  it('falls back to the raw text when it has no sentence punctuation', () => {
    const noPunctuation = gameReducer(createInitialState(), {
      type: 'SET_WORDS',
      words: 'no punctuation here',
    });
    expect(type(noPunctuation, BEGIN_WORD).words).toBe('no punctuation here');
  });

  it('does not count begin-word keystrokes against accuracy', () => {
    const state = type(loaded(), 'bexgin');
    expect(state.keystrokes).toBe(0);
    expect(state.accuracy).toBe(100);
  });
});

describe('typing during a run', () => {
  const started = () => type(loaded(), BEGIN_WORD, 0, 1);

  it('advances the caret through the paragraph', () => {
    const state = type(started(), 'One');
    expect(state.typed).toBe('One');
    expect(state.current).toBe(' ');
    expect(state.invalidInput).toBe(false);
  });

  it('flags a wrong key and counts it against accuracy', () => {
    const state = type(started(), 'Q');
    expect(state.invalidInput).toBe(true);
    expect(state.typed).toBe('');
    expect(state.keystrokes).toBe(1);
    expect(state.accuracy).toBe(0);
  });

  it('recovers once the right key follows a wrong one', () => {
    const state = type(started(), 'QO');
    expect(state.invalidInput).toBe(false);
    expect(state.typed).toBe('O');
    expect(state.keystrokes).toBe(2);
    expect(state.accuracy).toBe(50);
  });

  it('counts a word and recomputes wpm on each space', () => {
    const state = type(started(), 'One ', 60_000);
    expect(state.wordCount).toBe(1);
    expect(state.wpm).toBe(1);
  });
});

describe('TEST -> SUBMIT', () => {
  it('shows the submit prompt and counts the final word', () => {
    const state = type(type(loaded(), BEGIN_WORD, 0, 1), 'One two three.', 60_000);
    expect(state.status).toBe(STATUS.SUBMIT);
    expect(state.current + state.incoming).toBe(SUBMIT_WORD);
    expect(state.menu).toBe('closed');
    expect(state.topText).toBe('RESTART');
    // Three words: two counted at their spaces, the last on completion.
    expect(state.wordCount).toBe(3);
  });
});

describe('TIMEOUT', () => {
  it('ends the run and clears the typing line', () => {
    const state = gameReducer(type(loaded(), BEGIN_WORD), { type: 'TIMEOUT' });
    expect(state.status).toBe(STATUS.FAIL);
    expect(state.endMessage).toMatch(/Ran out of time/);
    expect(state.current).toBe('');
    expect(state.menu).toBe('closed');
  });

  it('is ignored outside a run, so a late tick cannot end a finished test', () => {
    const finished = gameReducer(createInitialState(), { type: 'SCORE_SAVED' });
    expect(gameReducer(finished, { type: 'TIMEOUT' })).toBe(finished);
  });
});

describe('credential prompts', () => {
  const naming = () =>
    gameReducer(createInitialState(), { type: 'PROMPT', status: STATUS.NAME, message: 'Name:  ' });

  it('refuses an empty field, so Enter cannot submit a blank name', () => {
    expect(naming().invalidInput).toBe(true);
  });

  it('accepts input and clears the invalid flag at the minimum length', () => {
    let state = naming();
    state = gameReducer(state, { type: 'PROMPT_INPUT', key: 'a' });
    expect(state.invalidInput).toBe(true);
    state = gameReducer(state, { type: 'PROMPT_INPUT', key: 'b' });
    expect(state.invalidInput).toBe(true);
    state = gameReducer(state, { type: 'PROMPT_INPUT', key: 'c' });
    expect(state.current).toBe('abc');
    expect(state.invalidInput).toBe(false);
  });

  it('stops at the maximum length', () => {
    const state = [...'abcdefghijklmnop'].reduce(
      (current, key) => gameReducer(current, { type: 'PROMPT_INPUT', key }),
      naming(),
    );
    expect(state.current).toHaveLength(MAX_CREDENTIAL_LENGTH);
  });

  it('handles backspace and re-flags a short field', () => {
    let state = type(naming(), '');
    state = [...'abcd'].reduce((c, key) => gameReducer(c, { type: 'PROMPT_INPUT', key }), state);
    state = gameReducer(state, { type: 'PROMPT_INPUT', key: 'Backspace' });
    expect(state.current).toBe('abc');
    expect(state.invalidInput).toBe(false);
    state = gameReducer(state, { type: 'PROMPT_INPUT', key: 'Backspace' });
    expect(state.current).toBe('ab');
    expect(state.invalidInput).toBe(true);
  });

  it('ignores punctuation and other non-alphanumeric keys', () => {
    const state = gameReducer(naming(), { type: 'PROMPT_INPUT', key: '!' });
    expect(state.current).toBe('');
  });
});

describe('ACCOUNT_CHECKED', () => {
  it('moves to the passcode prompt and greets a returning user', () => {
    const state = gameReducer(createInitialState(), {
      type: 'ACCOUNT_CHECKED',
      username: 'ethan',
      exists: true,
    });
    expect(state.status).toBe(STATUS.PASSWORD);
    expect(state.username).toBe('ethan');
    expect(state.accountExists).toBe(true);
    expect(state.topText).toBe('Welcome back, ethan');
    expect(state.current).toBe('');
  });

  it('welcomes a new user instead', () => {
    const state = gameReducer(createInitialState(), {
      type: 'ACCOUNT_CHECKED',
      username: 'ethan',
      exists: false,
    });
    expect(state.accountExists).toBe(false);
    expect(state.topText).toBe('Thank you for joining ethan');
  });
});

describe('AUTH_FAILED', () => {
  it('keeps the prompt and its label, clearing the field for another try', () => {
    const password = gameReducer(createInitialState(), {
      type: 'ACCOUNT_CHECKED',
      username: 'ethan',
      exists: true,
    });
    const typed = gameReducer(password, { type: 'PROMPT_INPUT', key: 'x' });
    const failed = gameReducer(typed, { type: 'AUTH_FAILED', message: 'Wrong passcode.' });

    expect(failed.status).toBe(STATUS.PASSWORD);
    expect(failed.endMessage).toBe(password.endMessage);
    expect(failed.topText).toBe('Wrong passcode.');
    expect(failed.current).toBe('');
    expect(failed.invalidInput).toBe(true);
  });
});

describe('menu', () => {
  it('toggles open and closed', () => {
    const closed = createInitialState();
    const open = gameReducer(closed, { type: 'TOGGLE_MENU' });
    expect(open.menu).toBe('open');
    expect(gameReducer(open, { type: 'TOGGLE_MENU' }).menu).toBe('closed');
  });

  it('stays hidden during a run', () => {
    const running = type(loaded(), BEGIN_WORD);
    expect(gameReducer(running, { type: 'TOGGLE_MENU' }).menu).toBe('hidden');
  });
});

describe('score outcomes', () => {
  it('reports success', () => {
    const state = gameReducer(createInitialState(), { type: 'SCORE_SAVED' });
    expect(state.status).toBe(STATUS.SUCCESS);
    expect(state.topText).toBe('Score Saved');
  });

  it('reports a failed save without claiming the score was kept', () => {
    const state = gameReducer(createInitialState(), {
      type: 'SCORE_FAILED',
      message: 'Could not save your score.',
    });
    expect(state.status).toBe(STATUS.FAIL);
    expect(state.endMessage).toBe('Could not save your score.');
  });
});

describe('full run', () => {
  it('walks BEGIN -> TEST -> SUBMIT -> NAME -> PASSWORD -> SUCCESS', () => {
    let state = loaded();
    state = type(state, BEGIN_WORD, 0, 1);
    expect(state.status).toBe(STATUS.TEST);

    state = type(state, 'One two three.', 30_000);
    expect(state.status).toBe(STATUS.SUBMIT);

    state = type(state, SUBMIT_WORD.slice(0, -1), 30_000);
    state = gameReducer(state, { type: 'PROMPT', status: STATUS.NAME, message: 'Name:  ' });
    expect(state.status).toBe(STATUS.NAME);

    state = [...'ethan'].reduce((c, key) => gameReducer(c, { type: 'PROMPT_INPUT', key }), state);
    state = gameReducer(state, { type: 'ACCOUNT_CHECKED', username: 'ethan', exists: true });
    expect(state.status).toBe(STATUS.PASSWORD);

    state = gameReducer(state, { type: 'SCORE_SAVED' });
    expect(state.status).toBe(STATUS.SUCCESS);
  });
});
