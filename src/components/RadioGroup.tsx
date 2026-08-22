import { Fragment } from 'react';

export interface RadioOption<T> {
  value: T;
  label: string;
  /** Keyboard shortcut shown under the option, if the group has any. */
  shortcut?: string;
}

interface RadioGroupProps<T> {
  name: string;
  options: readonly RadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

/**
 * The pill-style radio group used for the timer, sentence count, theme, and
 * leaderboard filter.
 */
export function RadioGroup<T extends string | number>({
  name,
  options,
  value,
  onChange,
  label,
}: RadioGroupProps<T>) {
  const hasShortcuts = options.some((option) => option.shortcut);

  return (
    <>
      {label && (
        <div className="section">
          <div className="text-[calc(1vmin_+_16px)]">{label}</div>
        </div>
      )}
      <div className="radio">
        {options.map((option) => {
          const id = `${name}-${option.value}`;
          return (
            <Fragment key={option.value}>
              <input
                type="radio"
                name={name}
                id={id}
                value={option.value}
                className="radio_input"
                checked={value === option.value}
                onChange={() => onChange(option.value)}
              />
              <label htmlFor={id} className="radio_label">
                {option.label}
              </label>
            </Fragment>
          );
        })}
      </div>
      {hasShortcuts && (
        <div className="section">
          {options.map((option, index) => (
            <div
              key={option.value}
              // The middle column is narrowed so the three keys sit under
              // their labels rather than spreading evenly.
              className={index === 1 ? 'w-1/4 radio_keys' : 'radio_keys'}
            >
              <span className="key">{option.shortcut}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default RadioGroup;
