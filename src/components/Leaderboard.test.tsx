import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Leaderboard } from './Leaderboard';
import { getScores } from '../api/client';
import type { Score, ScoreSavedEvent } from '../types';

vi.mock('../api/client', () => ({ getScores: vi.fn() }));

const mockGetScores = vi.mocked(getScores);

const rowsFor = (count: number): Score[] => [
  { username: `player${count}`, wpm: 60 + count, accuracy: 90 + count },
];

describe('Leaderboard', () => {
  beforeEach(() => {
    mockGetScores.mockReset();
    mockGetScores.mockImplementation((count) => Promise.resolve(rowsFor(count)));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches once on mount, not once per effect', async () => {
    // Three overlapping effects used to fire three requests on the first render.
    render(<Leaderboard refresh={null} />);

    expect(await screen.findByText('player1')).toBeInTheDocument();
    expect(mockGetScores).toHaveBeenCalledTimes(1);
    expect(mockGetScores).toHaveBeenCalledWith(1);
  });

  it('renders a row per score', async () => {
    mockGetScores.mockResolvedValue([
      { username: 'ada', wpm: 90, accuracy: 99 },
      { username: 'grace', wpm: 80, accuracy: 98 },
    ]);
    render(<Leaderboard refresh={null} />);

    expect(await screen.findByText('ada')).toBeInTheDocument();
    expect(screen.getByText('grace')).toBeInTheDocument();
    expect(screen.getByText('99%')).toBeInTheDocument();
  });

  it('fetches the new length when the filter changes', async () => {
    const user = userEvent.setup();
    render(<Leaderboard refresh={null} />);
    await screen.findByText('player1');

    await user.click(screen.getByLabelText('2'));

    expect(await screen.findByText('player2')).toBeInTheDocument();
    expect(mockGetScores).toHaveBeenLastCalledWith(2);
  });

  it('serves a filter it has already loaded from cache', async () => {
    const user = userEvent.setup();
    render(<Leaderboard refresh={null} />);
    await screen.findByText('player1');

    await user.click(screen.getByLabelText('2'));
    await screen.findByText('player2');
    await user.click(screen.getByLabelText('1'));
    await screen.findByText('player1');

    expect(mockGetScores).toHaveBeenCalledTimes(2);
  });

  it('follows a saved score to that run length', async () => {
    // Submitting a three-sentence score used to snap the table back to one.
    const { rerender } = render(<Leaderboard refresh={null} />);
    await screen.findByText('player1');

    const saved: ScoreSavedEvent = { sentenceCount: 3, nonce: 1 };
    rerender(<Leaderboard refresh={saved} />);

    expect(await screen.findByText('player3')).toBeInTheDocument();
    expect(mockGetScores).toHaveBeenLastCalledWith(3);
    expect(screen.getByLabelText('3')).toBeChecked();
  });

  it('refetches after a score is saved, bypassing the stale cache', async () => {
    const { rerender } = render(<Leaderboard refresh={null} />);
    await screen.findByText('player1');
    expect(mockGetScores).toHaveBeenCalledTimes(1);

    rerender(<Leaderboard refresh={{ sentenceCount: 1, nonce: 1 }} />);

    await waitFor(() => expect(mockGetScores).toHaveBeenCalledTimes(2));
    expect(mockGetScores).toHaveBeenLastCalledWith(1);
  });

  it('shows a message when the fetch fails', async () => {
    mockGetScores.mockRejectedValue(new Error('offline'));
    render(<Leaderboard refresh={null} />);

    expect(await screen.findByText('Could not load the leaderboard.')).toBeInTheDocument();
  });
});
