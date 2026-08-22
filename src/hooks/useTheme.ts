import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../lib/constants';
import { DEFAULT_THEME, applyTheme, isThemeName } from '../lib/themes';
import type { ThemeName } from '../types';

/**
 * Applies a theme's custom properties to the document root and remembers the
 * choice. Every theme defines the full set of variables, so switching cannot
 * leave a colour behind from the previous one.
 */
export function useTheme(): [ThemeName, (theme: ThemeName) => void] {
  const [theme, setTheme] = useState<ThemeName>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    return isThemeName(stored) ? stored : DEFAULT_THEME;
  });

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEYS.theme, theme);
  }, [theme]);

  return [theme, useCallback((next: ThemeName) => setTheme(next), [])];
}

export default useTheme;
