import type { ThemeName } from '../types';

/**
 * Every custom property a theme controls. Themes are keyed by this list, so a
 * theme that forgets one is a type error rather than a colour left over from
 * whichever theme was applied before it.
 */
export const THEME_VARS = [
  '--bg-color',
  '--text-color',
  '--highlight-color',
  '--incorrect-color',
  '--typed-color',
] as const;

export type ThemeVar = (typeof THEME_VARS)[number];
export type ThemeVars = Record<ThemeVar, string>;

export const THEMES: Record<ThemeName, ThemeVars> = {
  light: {
    '--bg-color': '#f7fafc',
    '--text-color': '#2d3748',
    '--highlight-color': '#e0e0e0',
    '--incorrect-color': '#fc8181',
    '--typed-color': '#a0aec0',
  },
  grey: {
    '--bg-color': '#1a202c',
    '--text-color': '#e2e8f0',
    '--highlight-color': '#38b2ac',
    '--incorrect-color': '#e53e3e',
    '--typed-color': '#b7b7b7',
  },
  dark: {
    '--bg-color': '#000000',
    '--text-color': '#ffffff',
    '--highlight-color': '#1e90ff',
    '--incorrect-color': '#ff4500',
    '--typed-color': '#696969',
  },
};

export const THEME_NAMES = Object.keys(THEMES) as ThemeName[];

export const DEFAULT_THEME: ThemeName = 'grey';

export function isThemeName(value: unknown): value is ThemeName {
  return typeof value === 'string' && value in THEMES;
}

export function applyTheme(theme: ThemeName): void {
  const vars = THEMES[theme];
  for (const name of THEME_VARS) {
    document.documentElement.style.setProperty(name, vars[name]);
  }
}
