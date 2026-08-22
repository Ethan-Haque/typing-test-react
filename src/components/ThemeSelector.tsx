import { RadioGroup } from './RadioGroup';
import type { RadioOption } from './RadioGroup';
import type { ThemeName } from '../types';

const THEME_OPTIONS: readonly RadioOption<ThemeName>[] = [
  { value: 'light', label: ' Light ', shortcut: 'z' },
  { value: 'grey', label: ' Grey ', shortcut: 'x' },
  { value: 'dark', label: ' Dark ', shortcut: 'c' },
];

interface ThemeSelectorProps {
  theme: ThemeName;
  onChange: (theme: ThemeName) => void;
}

/** Replaces the typing line while the menu is open. */
export function ThemeSelector({ theme, onChange }: ThemeSelectorProps) {
  return (
    <div className="absolute">
      <RadioGroup
        name="theme"
        label="Theme"
        options={THEME_OPTIONS}
        value={theme}
        onChange={onChange}
      />
    </div>
  );
}

export default ThemeSelector;
