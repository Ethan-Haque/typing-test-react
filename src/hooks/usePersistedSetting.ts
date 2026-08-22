import { useCallback, useState } from 'react';

/**
 * `useState` backed by localStorage, for settings that should survive a
 * reload. Values are JSON encoded, matching the format the app has always
 * written, so existing preferences keep working.
 */
export function usePersistedSetting<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): [T, (value: T) => void] {
  const [value, setValue] = useState<T>(() => {
    const stored = localStorage.getItem(key);
    if (stored === null) return fallback;
    try {
      const parsed: unknown = JSON.parse(stored);
      return isValid(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  });

  const set = useCallback(
    (next: T) => {
      setValue(next);
      localStorage.setItem(key, JSON.stringify(next));
    },
    [key],
  );

  return [value, set];
}

export default usePersistedSetting;
