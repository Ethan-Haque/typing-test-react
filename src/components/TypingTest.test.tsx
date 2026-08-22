import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TypingTest } from './TypingTest';
import { fetchSentences } from '../api/client';
import { THEMES } from '../lib/themes';

vi.mock('../api/client', () => ({
  fetchSentences: vi.fn(),
  checkUserExists: vi.fn(),
  getSession: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  submitScore: vi.fn(),
}));

vi.mock('react-scroll', () => ({
  Element: ({ children, ...props }: { children: React.ReactNode }) => (
    <div {...props}>{children}</div>
  ),
  scroller: { scrollTo: vi.fn() },
}));

const SENTENCES = 'Alpha beta. Gamma delta. Epsilon zeta.';

describe('TypingTest', () => {
  beforeEach(() => {
    vi.mocked(fetchSentences).mockResolvedValue(SENTENCES);
    localStorage.clear();
    document.documentElement.removeAttribute('style');
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('starts on the begin word with the default settings', async () => {
    render(<TypingTest onScoreSaved={vi.fn()} />);

    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());
    expect(screen.getByLabelText('Typing line')).toHaveTextContent('begin');
    expect(screen.getByRole('button', { name: /Menu/ })).toBeEnabled();
    expect(screen.getByLabelText('30s')).toBeChecked();
  });

  it('begins the run once the begin word is typed', async () => {
    const user = userEvent.setup();
    render(<TypingTest onScoreSaved={vi.fn()} />);
    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());

    await user.keyboard('begin');

    // The first sentence is now on the line and the menu button is gone.
    await waitFor(() =>
      expect(screen.getByLabelText('Typing line')).toHaveTextContent('Alpha beta.'),
    );
    expect(screen.getByRole('button', { name: /RESTART|Menu/ })).toBeDisabled();
  });

  it('counts the timer down once the run starts', async () => {
    const user = userEvent.setup();
    render(<TypingTest onScoreSaved={vi.fn()} />);
    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());

    expect(screen.getByText(/Time left: 0:30s/)).toBeInTheDocument();
    await user.keyboard('begin');

    await waitFor(() => expect(screen.getByText(/Time left: 0:29s/)).toBeInTheDocument(), {
      timeout: 2000,
    });
  });

  it('opens the menu on "m" and applies the keyboard shortcuts', async () => {
    const user = userEvent.setup();
    render(<TypingTest onScoreSaved={vi.fn()} />);
    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());

    await user.keyboard('m');
    expect(screen.getByText('Theme')).toBeInTheDocument();

    await user.keyboard('a');
    expect(screen.getByLabelText('15s')).toBeChecked();

    await user.keyboard('l');
    expect(screen.getByLabelText('3')).toBeChecked();
  });

  it('writes every theme variable when switching, leaving nothing behind', async () => {
    const user = userEvent.setup();
    render(<TypingTest onScoreSaved={vi.fn()} />);
    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());

    await user.keyboard('m');
    await user.keyboard('c');
    expect(document.documentElement.style.getPropertyValue('--typed-color')).toBe(
      THEMES.dark['--typed-color'],
    );

    // Light used to omit --typed-color, so dark's value stayed applied.
    await user.keyboard('z');
    expect(document.documentElement.style.getPropertyValue('--typed-color')).toBe(
      THEMES.light['--typed-color'],
    );
  });

  it('remembers the timer and sentence count across a reload', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<TypingTest onScoreSaved={vi.fn()} />);
    await waitFor(() => expect(fetchSentences).toHaveBeenCalled());

    await user.keyboard('m');
    await user.keyboard('d');
    await user.keyboard('k');
    unmount();

    render(<TypingTest onScoreSaved={vi.fn()} />);
    expect(screen.getByLabelText('60s')).toBeChecked();
    expect(screen.getByLabelText('2')).toBeChecked();
  });
});
