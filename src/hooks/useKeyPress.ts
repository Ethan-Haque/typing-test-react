import { useEffect, useRef } from 'react';

/** The handler may be async; a rejection is logged rather than left floating. */
export type KeyHandler = (key: string) => void | Promise<void>;

/**
 * Routes every keydown on the window to `callback`, once per physical press.
 *
 * The callback is held in a ref so the listeners are attached exactly once:
 * binding them on every render (which is what an effect with no dependency
 * array does) churns two event listeners per keystroke.
 */
export function useKeyPress(callback: KeyHandler): void {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    // Held keys repeat; only the first press of a given key counts.
    let heldKey: string | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Space would otherwise scroll the page out from under the test.
      if (event.key === ' ') event.preventDefault();
      if (heldKey === event.key) return;
      heldKey = event.key;
      const result = callbackRef.current(event.key);
      if (result instanceof Promise) {
        result.catch((error: unknown) => console.error('Key handler failed:', error));
      }
    };

    const handleKeyUp = () => {
      heldKey = null;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);
}

export default useKeyPress;
