import { useCallback, useEffect, useRef, useState } from 'react';
import { Element } from 'react-scroll';

import { RadioGroup } from './RadioGroup';
import type { RadioOption } from './RadioGroup';
import { getScores } from '../api/client';
import { DEFAULT_SENTENCE_COUNT } from '../types';
import type { Score, ScoreSavedEvent, SentenceCount } from '../types';

const FILTER_OPTIONS: readonly RadioOption<SentenceCount>[] = [
  { value: 1, label: ' 1 ' },
  { value: 2, label: ' 2 ' },
  { value: 3, label: ' 3 ' },
];

interface LeaderboardProps {
  /** Set when a score is saved, so the table jumps to that run's length. */
  refresh: ScoreSavedEvent | null;
}

/**
 * The view is a single piece of state so that one effect drives one fetch. A
 * fresh object forces a reload even when the filter has not moved, which is
 * what a just-submitted score needs.
 */
interface View {
  count: SentenceCount;
  nonce: number;
}

export function Leaderboard({ refresh }: LeaderboardProps) {
  const [view, setView] = useState<View>({ count: DEFAULT_SENTENCE_COUNT, nonce: 0 });
  const [scores, setScores] = useState<Score[]>([]);
  const [error, setError] = useState<string | null>(null);
  const cache = useRef(new Map<SentenceCount, Score[]>());

  useEffect(() => {
    if (!refresh) return;
    // The submitted run has just changed this table, so the cached copy is stale.
    cache.current.delete(refresh.sentenceCount);
    setView({ count: refresh.sentenceCount, nonce: refresh.nonce });
  }, [refresh]);

  useEffect(() => {
    const cached = cache.current.get(view.count);
    if (cached) {
      setScores(cached);
      setError(null);
      return;
    }

    let cancelled = false;
    getScores(view.count)
      .then((data) => {
        if (cancelled) return;
        cache.current.set(view.count, data);
        setScores(data);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        console.error('Error fetching leaderboard data:', cause);
        setError('Could not load the leaderboard.');
      });

    return () => {
      cancelled = true;
    };
  }, [view]);

  const changeFilter = useCallback((count: SentenceCount) => setView({ count, nonce: 0 }), []);

  return (
    <Element name="leaderboard" className="flex justify-center items-center h-screen text-[2vmin]">
      <div className="h-[80%]">
        <table className="table-fixed text-left">
          <thead className="sticky top-0 block">
            <tr>
              <th className="px-6 py-4 w-[20vw]">Name</th>
              <th className="px-6 py-4 w-[20vw]">WPM</th>
              <th className="px-6 py-4 w-[20vw]">Accuracy</th>
            </tr>
          </thead>
          <tbody className="overflow-y-scroll block h-[70vh]">
            {scores.map((score) => (
              <tr key={score.username}>
                <td className="px-6 py-4 w-[20vw]">{score.username}</td>
                <td className="px-6 py-4 w-[20vw]">{score.wpm}</td>
                <td className="px-6 py-4 w-[20vw]">{score.accuracy}%</td>
              </tr>
            ))}
          </tbody>
        </table>

        {error && <div className="px-6 py-4">{error}</div>}

        <div className="px-6 py-4 text-right">
          Sentences:
          <RadioGroup
            name="tableSentences"
            options={FILTER_OPTIONS}
            value={view.count}
            onChange={changeFilter}
          />
        </div>
      </div>
    </Element>
  );
}

export default Leaderboard;
