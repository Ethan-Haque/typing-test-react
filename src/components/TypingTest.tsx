import { useCallback, useEffect, useReducer, useState } from 'react';
import { Element, scroller } from 'react-scroll';

import { Menu } from './Menu';
import { Stats } from './Stats';
import { ThemeSelector } from './ThemeSelector';
import { TypingArea } from './TypingArea';
import {
  checkUserExists,
  fetchSentences,
  getSession,
  login,
  signup,
  submitScore,
} from '../api/client';
import { useCountdown } from '../hooks/useCountdown';
import { useKeyPress } from '../hooks/useKeyPress';
import { usePersistedSetting } from '../hooks/usePersistedSetting';
import { useTheme } from '../hooks/useTheme';
import { MIN_CREDENTIAL_LENGTH, SCROLL_DURATION_MS, STORAGE_KEYS } from '../lib/constants';
import { createInitialState, gameReducer } from '../state/gameMachine';
import {
  DEFAULT_SENTENCE_COUNT,
  DEFAULT_TIMER_MS,
  STATUS,
  isSentenceCount,
  isTimerMs,
} from '../types';
import type { Page, SentenceCount, TimerMs } from '../types';

interface TypingTestProps {
  /** Fired once a score is persisted, so the leaderboard can follow the run. */
  onScoreSaved: (sentenceCount: SentenceCount) => void;
}

/**
 * Owns the run: settings, the countdown, the keyboard router, and the async
 * auth and submission steps. All synchronous state lives in `gameMachine`.
 */
export function TypingTest({ onScoreSaved }: TypingTestProps) {
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialState);
  const [theme, setTheme] = useTheme();
  const [durationMs, setDurationMs] = usePersistedSetting<TimerMs>(
    STORAGE_KEYS.timer,
    DEFAULT_TIMER_MS,
    isTimerMs,
  );
  const [sentenceCount, setSentenceCount] = usePersistedSetting<SentenceCount>(
    STORAGE_KEYS.sentenceCount,
    DEFAULT_SENTENCE_COUNT,
    isSentenceCount,
  );
  const [page, setPage] = useState<Page>('test');

  const handleExpire = useCallback(() => dispatch({ type: 'TIMEOUT' }), []);
  const { remainingMs, elapsedMs } = useCountdown(
    durationMs,
    state.status === STATUS.TEST,
    handleExpire,
  );

  useEffect(() => {
    // The two pages are stacked full-screen sections scrolled between, so the
    // window itself must not scroll and must not restore a previous position.
    document.body.style.overflow = 'hidden';
    window.history.scrollRestoration = 'manual';

    let cancelled = false;
    fetchSentences()
      .then((words) => {
        if (!cancelled) dispatch({ type: 'SET_WORDS', words });
      })
      .catch((error: unknown) => console.error('Could not load sentences:', error));

    return () => {
      cancelled = true;
      document.body.style.overflow = '';
    };
  }, []);

  const switchPage = useCallback(() => {
    const target: Page = page === 'test' ? 'leaderboard' : 'test';
    setPage(target);
    scroller.scrollTo(target, { duration: SCROLL_DURATION_MS, smooth: true });
  }, [page]);

  const saveScore = useCallback(async () => {
    try {
      // The API reads the user from the session cookie, so no name is sent.
      await submitScore({
        accuracy: state.accuracy.toFixed(2),
        wpm: state.wpm.toFixed(2),
        sentencecount: sentenceCount,
        timer: durationMs / 1000,
      });
      dispatch({ type: 'SCORE_SAVED' });
      onScoreSaved(sentenceCount);
    } catch (error) {
      console.error('Could not save score:', error);
      dispatch({
        type: 'SCORE_FAILED',
        message: 'Could not save your score. Press CTRL + R to try again.',
      });
    }
  }, [state.accuracy, state.wpm, sentenceCount, durationMs, onScoreSaved]);

  /** Menu shortcuts, available on the start screen while the menu is open. */
  const applyMenuShortcut = useCallback(
    (key: string) => {
      switch (key) {
        case 'a':
          return setDurationMs(15000);
        case 's':
          return setDurationMs(30000);
        case 'd':
          return setDurationMs(60000);
        case 'j':
          return setSentenceCount(1);
        case 'k':
          return setSentenceCount(2);
        case 'l':
          return setSentenceCount(3);
        case 'z':
          return setTheme('light');
        case 'x':
          return setTheme('grey');
        case 'c':
          return setTheme('dark');
        default:
          return;
      }
    },
    [setDurationMs, setSentenceCount, setTheme],
  );

  const submitCredential = useCallback(async () => {
    if (state.status === STATUS.NAME) {
      try {
        const { exists } = await checkUserExists(state.current);
        dispatch({ type: 'ACCOUNT_CHECKED', username: state.current, exists });
      } catch (error) {
        console.error('Could not look up that name:', error);
        dispatch({ type: 'AUTH_FAILED', message: 'Could not reach the server.' });
      }
      return;
    }

    const credentials = { username: state.username, passcode: state.current };
    try {
      const accepted = state.accountExists ? await login(credentials) : await signup(credentials);
      const ok = 'loggedIn' in accepted ? accepted.loggedIn : accepted.success;
      if (ok) {
        await saveScore();
      } else {
        dispatch({
          type: 'AUTH_FAILED',
          message: accepted.msg ?? 'That passcode was not accepted.',
        });
      }
    } catch (error) {
      console.error('Could not sign in:', error);
      dispatch({ type: 'AUTH_FAILED', message: 'Could not reach the server.' });
    }
  }, [state, saveScore]);

  const handleKey = useCallback(
    async (key: string) => {
      // While the leaderboard is showing it owns the keyboard; only "r" returns.
      if (page === 'leaderboard') {
        if (key === 'r') switchPage();
        return;
      }

      const { status } = state;

      if (status === STATUS.NAME || status === STATUS.PASSWORD) {
        if (key !== 'Enter') {
          dispatch({ type: 'PROMPT_INPUT', key });
          return;
        }
        if (state.invalidInput || state.current.length < MIN_CREDENTIAL_LENGTH) return;
        await submitCredential();
        return;
      }

      if (status === STATUS.BEGIN) {
        if (key === 'm') {
          dispatch({ type: 'TOGGLE_MENU' });
          return;
        }
        if (key === 'r') {
          switchPage();
          return;
        }
        if (state.menu === 'open') {
          applyMenuShortcut(key);
          return;
        }
      } else if (status === STATUS.SUCCESS || status === STATUS.FAIL) {
        if (key === 'r') switchPage();
        return;
      }

      if (key.length !== 1) return;

      // Completing the "submit" word skips the name prompt when the browser
      // still has a valid session.
      if (status === STATUS.SUBMIT && key === state.current && state.incoming.length === 0) {
        try {
          const session = await getSession();
          if (session.loggedIn && session.username) {
            await saveScore();
            return;
          }
        } catch (error) {
          console.error('Could not check the session:', error);
        }
        dispatch({ type: 'PROMPT', status: STATUS.NAME, message: 'Name:  ' });
        return;
      }

      dispatch({ type: 'TYPE_CHAR', key, elapsedMs, sentenceCount });
    },
    [
      page,
      state,
      elapsedMs,
      sentenceCount,
      switchPage,
      saveScore,
      submitCredential,
      applyMenuShortcut,
    ],
  );

  useKeyPress(handleKey);

  return (
    <Element
      name="test"
      className="flex flex-col justify-around items-center h-screen text-[2vmin] gap-4"
    >
      <Menu
        menu={state.menu}
        topText={state.topText}
        topKey={state.topKey}
        durationMs={durationMs}
        onDurationChange={setDurationMs}
        sentenceCount={sentenceCount}
        onSentenceCountChange={setSentenceCount}
        onToggleMenu={() => dispatch({ type: 'TOGGLE_MENU' })}
        onRestart={() => window.location.reload()}
        page={page}
        onSwitchPage={switchPage}
      />

      {state.menu === 'open' ? (
        <ThemeSelector theme={theme} onChange={setTheme} />
      ) : (
        <TypingArea
          endMessage={state.endMessage}
          leftPad={state.leftPad}
          typed={state.typed}
          current={state.current}
          incoming={state.incoming}
          rightPad={state.rightPad}
          invalidInput={state.invalidInput}
          masked={state.status === STATUS.PASSWORD}
        />
      )}

      <Stats remainingMs={remainingMs} wpm={state.wpm} accuracy={state.accuracy} />
    </Element>
  );
}

export default TypingTest;
