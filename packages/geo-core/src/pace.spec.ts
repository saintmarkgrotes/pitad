import { describe, expect, it } from 'vitest';
import { totalDistanceMeters } from './distance.js';
import { computeSplits, paceSecondsPerKm } from './pace.js';

// About 2501.9 m due north at a steady speed, in 750 seconds.
const steady = [0, 0.0075, 0.015, 0.0225].map((latitude, i) => ({
  latitude,
  longitude: 0,
  timestamp: i * 250_000,
}));

describe('paceSecondsPerKm', () => {
  it('converts distance and time to pace', () => {
    expect(paceSecondsPerKm(5000, 1500)).toBe(300);
  });

  it('returns null without distance', () => {
    expect(paceSecondsPerKm(0, 60)).toBeNull();
  });
});

describe('computeSplits', () => {
  it('gives whole kilometres plus the remainder', () => {
    const splits = computeSplits(steady);
    const total = totalDistanceMeters(steady);

    expect(splits.map((s) => s.index)).toEqual([1, 2, 3]);
    expect(splits[0]?.distanceMeters).toBe(1000);
    expect(splits[2]?.distanceMeters).toBeCloseTo(total - 2000, 6);
    expect(splits.reduce((sum, s) => sum + s.durationSeconds, 0)).toBeCloseTo(750, 6);
    expect(splits[0]?.paceSecondsPerKm).toBeCloseTo(750 / (total / 1000), 6);
  });

  it('handles one segment that crosses several boundaries', () => {
    const jump = [steady[0], steady[3]].filter((p) => p !== undefined);
    expect(computeSplits(jump)).toHaveLength(3);
  });

  it('returns nothing for fewer than two points', () => {
    expect(computeSplits([])).toEqual([]);
    expect(computeSplits(steady.slice(0, 1))).toEqual([]);
  });

  it('rejects a split length that would never end', () => {
    expect(() => computeSplits(steady, 0)).toThrow(RangeError);
  });
});
