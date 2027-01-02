import { describe, expect, it } from 'vitest';
import { distanceMeters, totalDistanceMeters } from './distance.js';

const origin = { latitude: 0, longitude: 0 };
const north = { latitude: 0.001, longitude: 0 };

describe('distance', () => {
  it('measures one degree of latitude as about 111.195 km', () => {
    expect(distanceMeters(origin, { latitude: 1, longitude: 0 })).toBeCloseTo(111_195, -1);
  });

  it('is zero for the same place', () => {
    expect(distanceMeters(north, north)).toBe(0);
  });

  it('crosses the date line the short way', () => {
    const west = { latitude: 0, longitude: 179.999 };
    const east = { latitude: 0, longitude: -179.999 };
    expect(distanceMeters(west, east)).toBeCloseTo(222.39, 1);
  });

  it('adds up a path, including the way back', () => {
    expect(totalDistanceMeters([origin, north, origin])).toBeCloseTo(222.39, 1);
  });

  it('is zero with fewer than two points', () => {
    expect(totalDistanceMeters([])).toBe(0);
    expect(totalDistanceMeters([origin])).toBe(0);
  });
});
