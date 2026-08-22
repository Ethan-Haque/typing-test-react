import { describe, expect, it } from 'vitest';
import { THEMES, THEME_NAMES, THEME_VARS, applyTheme, isThemeName } from './themes';

describe('themes', () => {
  it('defines every custom property for every theme', () => {
    // A theme that omitted a variable used to leave the previous theme's
    // colour applied to the document root.
    for (const name of THEME_NAMES) {
      for (const variable of THEME_VARS) {
        expect(THEMES[name][variable], `${name} is missing ${variable}`).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
  });

  it('replaces every variable when switching themes', () => {
    applyTheme('dark');
    const darkTyped = document.documentElement.style.getPropertyValue('--typed-color');

    applyTheme('light');
    const lightTyped = document.documentElement.style.getPropertyValue('--typed-color');

    expect(darkTyped).toBe(THEMES.dark['--typed-color']);
    expect(lightTyped).toBe(THEMES.light['--typed-color']);
    expect(lightTyped).not.toBe(darkTyped);
  });

  it('recognises only known theme names', () => {
    expect(isThemeName('grey')).toBe(true);
    expect(isThemeName('neon')).toBe(false);
    expect(isThemeName(null)).toBe(false);
  });
});
