/**
 * Words per minute. Guards the opening moments of a run, where the elapsed
 * time is still zero and the naive division yields Infinity.
 */
export function calculateWpm(wordsCompleted: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  return wordsCompleted / (elapsedMs / 60000);
}

/**
 * Correct characters as a percentage of keys pressed. An untouched test is
 * 100% accurate rather than NaN.
 */
export function calculateAccuracy(correctChars: number, keystrokes: number): number {
  if (keystrokes <= 0) return 100;
  return (correctChars * 100) / keystrokes;
}

/** Formats a countdown in milliseconds as `m:ss`. */
export function formatRemaining(remainingMs: number): string {
  const minutes = Math.floor((remainingMs / 60000) % 60);
  const seconds = Math.floor((remainingMs / 1000) % 60);
  return `${`0${minutes}`.slice(-1)}:${`0${seconds}`.slice(-2)}`;
}
