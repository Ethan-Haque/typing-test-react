import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useKeyPress } from './useKeyPress';
import type { KeyHandler } from './useKeyPress';

interface HookProps {
  cb: KeyHandler;
}

function press(key: string) {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true }));
}

function release(key: string) {
  window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
}

describe('useKeyPress', () => {
  let addSpy: ReturnType<typeof vi.spyOn>;
  let removeSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    addSpy = vi.spyOn(window, 'addEventListener');
    removeSpy = vi.spyOn(window, 'removeEventListener');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports each key press', () => {
    const callback = vi.fn();
    renderHook(() => useKeyPress(callback));

    press('a');
    release('a');
    press('b');

    expect(callback.mock.calls).toEqual([['a'], ['b']]);
  });

  it('ignores the repeats a held key produces', () => {
    const callback = vi.fn();
    renderHook(() => useKeyPress(callback));

    press('a');
    press('a');
    press('a');

    expect(callback).toHaveBeenCalledTimes(1);

    release('a');
    press('a');
    expect(callback).toHaveBeenCalledTimes(2);
  });

  it('stops space from scrolling the page', () => {
    renderHook(() => useKeyPress(vi.fn()));

    const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true });
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it('binds its listeners once, not on every render', () => {
    // The listeners used to be re-bound on every render, because the effect
    // had no dependency array.
    const { rerender } = renderHook<void, HookProps>(({ cb }) => useKeyPress(cb), {
      initialProps: { cb: vi.fn() },
    });

    const countKeyListeners = (spy: typeof addSpy) =>
      spy.mock.calls.filter(([type]) => type === 'keydown' || type === 'keyup').length;

    expect(countKeyListeners(addSpy)).toBe(2);

    rerender({ cb: vi.fn() });
    rerender({ cb: vi.fn() });

    expect(countKeyListeners(addSpy)).toBe(2);
    expect(countKeyListeners(removeSpy)).toBe(0);
  });

  it('always calls the latest callback', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook<void, HookProps>(({ cb }) => useKeyPress(cb), {
      initialProps: { cb: first },
    });

    rerender({ cb: second });
    press('a');

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith('a');
  });

  it('removes its listeners on unmount', () => {
    const { unmount } = renderHook(() => useKeyPress(vi.fn()));
    unmount();

    const removed = removeSpy.mock.calls.filter(([type]) => type === 'keydown' || type === 'keyup');
    expect(removed).toHaveLength(2);
  });
});
