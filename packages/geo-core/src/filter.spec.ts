import { describe, expect, it } from 'vitest';
import { filterPoints } from './filter.js';

// 0.0001 degrees of latitude is about 11 m.
const at = (latitude: number, seconds: number, accuracy = 5) => ({
  latitude,
  longitude: 0,
  timestamp: seconds * 1000,
  accuracy,
});

describe('filterPoints', () => {
  it('keeps a normal run', () => {
    const run = [at(0, 0), at(0.0001, 4), at(0.0002, 8)];
    expect(filterPoints(run)).toEqual(run);
  });

  it('drops inaccurate points, including the first one', () => {
    const good = at(0.0001, 4);
    expect(filterPoints([at(0, 0, 80), good])).toEqual([good]);
  });

  it('drops a GPS jump and carries on from the last good point', () => {
    const points = [at(0, 0), at(0.01, 4), at(0.0001, 8)];
    expect(filterPoints(points)).toEqual([points[0], points[2]]);
  });

  it('drops jitter while standing still', () => {
    expect(filterPoints([at(0, 0), at(0.00001, 4)])).toHaveLength(1);
  });

  it('drops duplicate and out-of-order timestamps', () => {
    expect(filterPoints([at(0, 8), at(0.0001, 8), at(0.0002, 4)])).toHaveLength(1);
  });
});
