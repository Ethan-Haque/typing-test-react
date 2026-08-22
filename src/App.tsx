import { useCallback, useState } from 'react';

import { Leaderboard } from './components/Leaderboard';
import { TypingTest } from './components/TypingTest';
import type { ScoreSavedEvent, SentenceCount } from './types';

export function App() {
  // A saved score both refreshes the leaderboard and points it at the run's
  // length. The nonce makes repeat submissions of the same length distinct.
  const [scoreSaved, setScoreSaved] = useState<ScoreSavedEvent | null>(null);

  const handleScoreSaved = useCallback((sentenceCount: SentenceCount) => {
    setScoreSaved((previous) => ({ sentenceCount, nonce: (previous?.nonce ?? 0) + 1 }));
  }, []);

  return (
    <div>
      <TypingTest onScoreSaved={handleScoreSaved} />
      <Leaderboard refresh={scoreSaved} />
    </div>
  );
}

export default App;
