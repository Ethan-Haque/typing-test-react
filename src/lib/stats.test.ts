import { describe, expect, it } from 'vitest';
import { calculateAccuracy, calculateWpm, formatRemaining } from './stats';

describe('calculateWpm', () => {
  it('scales words against elapsed minutes', () => {
    expect(calculateWpm(30, 60_000)).toBe(30);
    expect(calculateWpm(15, 30_000)).toBe(30);
    expect(calculateWpm(10, 60_000)).toBe(10);
  });

  it('returns zero before the clock has moved rather than Infinity', () => {
    expect(calculateWpm(1, 0)).toBe(0);
    expect(calculateWpm(1, -5)).toBe(0);
  });
});

describe('calculateAccuracy', () => {
  it('reports correct characters as a percentage of keys pressed', () => {
    expect(calculateAccuracy(50, 50)).toBe(100);
    expect(calculateAccuracy(45, 50)).toBe(90);
  });

  it('treats an untouched test as perfect rather than NaN', () => {
    expect(calculateAccuracy(0, 0)).toBe(100);
  });
});

describe('formatRemaining', () => {
  it('formats as m:ss', () => {
    expect(formatRemaining(60_000)).toBe('1:00');
    expect(formatRemaining(30_000)).toBe('0:30');
    expect(formatRemaining(5_000)).toBe('0:05');
    expect(formatRemaining(0)).toBe('0:00');
  });
});
