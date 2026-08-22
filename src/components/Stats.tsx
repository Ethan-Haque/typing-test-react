import { formatRemaining } from '../lib/stats';

interface StatsProps {
  remainingMs: number;
  wpm: number;
  accuracy: number;
}

export function Stats({ remainingMs, wpm, accuracy }: StatsProps) {
  return (
    <div className="section text-[calc(6px_+_2vmin)]">
      <div className="w-1/3 text">
        <span>Time left: {formatRemaining(remainingMs)}s</span>
      </div>
      <div className="w-1/4 text">WPM: {wpm.toFixed(2)}</div>
      <div className="w-1/3 text">Accuracy: {accuracy.toFixed(2)}%</div>
    </div>
  );
}

export default Stats;
