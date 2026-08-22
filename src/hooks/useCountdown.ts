import { useEffect, useRef, useState } from 'react';
import { TICK_MS } from '../lib/constants';

export interface Countdown {
  remainingMs: number;
  elapsedMs: number;
}

/**
 * A countdown driven by a wall-clock deadline rather than by accumulating
 * ticks, so a throttled or delayed interval cannot make the timer drift.
 *
 * Expiry is reported through `onExpire` instead of being derived during
 * render, which is what previously forced `StrictMode` to be switched off.
 */
export function useCountdown(
  durationMs: number,
  running: boolean,
  onExpire: () => void,
): Countdown {
  const [remainingMs, setRemainingMs] = useState(durationMs);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  // Follow the configured duration while idle. Deliberately not keyed on
  // `running`: after the timer expires it must stay at zero, not snap back.
  useEffect(() => {
    setRemainingMs(durationMs);
  }, [durationMs]);

  useEffect(() => {
    if (!running) return;

    const deadline = Date.now() + durationMs;
    setRemainingMs(durationMs);

    const interval = setInterval(() => {
      const left = deadline - Date.now();
      if (left > 0) {
        setRemainingMs(left);
        return;
      }
      setRemainingMs(0);
      clearInterval(interval);
      onExpireRef.current();
    }, TICK_MS);

    return () => clearInterval(interval);
  }, [running, durationMs]);

  return { remainingMs, elapsedMs: durationMs - remainingMs };
}

export default useCountdown;
