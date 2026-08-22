import { VISIBLE_CHARS } from '../lib/constants';

interface TypingAreaProps {
  endMessage: string;
  leftPad: string;
  typed: string;
  current: string;
  incoming: string;
  rightPad: string;
  invalidInput: boolean;
  /** Renders the current field as asterisks, for the passcode prompt. */
  masked?: boolean;
}

/**
 * The single line of text with a fixed caret in the middle. The padding
 * strings are what keep the caret centred as the text scrolls through it.
 */
export function TypingArea({
  endMessage,
  leftPad,
  typed,
  current,
  incoming,
  rightPad,
  invalidInput,
  masked = false,
}: TypingAreaProps) {
  return (
    <div className="section text-[calc(20px_+_2vmin)] absolute">
      <div>{endMessage}</div>
      {/* The line is three spans either side of the caret; label it so it
          reads as one thing rather than three unlabelled fragments. */}
      <p className="whitespace-pre" aria-label="Typing line">
        <span className="typed-color">{(leftPad + typed).slice(-VISIBLE_CHARS)}</span>
        <span className={invalidInput ? 'incorrectCharColor' : 'correctCharColor'}>
          {masked ? '*'.repeat(current.length) : current}
        </span>
        <span>{incoming.slice(0, VISIBLE_CHARS) + rightPad}</span>
      </p>
    </div>
  );
}

export default TypingArea;
