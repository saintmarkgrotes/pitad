import { describe, expect, it } from 'vitest';
import { projectRoute, routeBounds } from './route.js';

const route = [
  [
    { latitude: 0, longitude: 0 },
    { latitude: 0.001, longitude: 0.001 },
  ],
];

describe('route', () => {
  it('finds the bounds', () => {
    expect(routeBounds(route)).toEqual([0, 0, 0.001, 0.001]);
    expect(routeBounds([[]])).toBeNull();
  });

  it('fits a route in the box with north up', () => {
    expect(projectRoute(route, 100, 200, 10)).toEqual(['10.0,140.0 90.0,60.0']);
    expect(projectRoute([[]], 100, 100, 10)).toEqual([]);
  });
});
