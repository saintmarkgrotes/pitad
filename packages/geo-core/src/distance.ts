import type { Coordinate } from './types.js';

const EARTH_RADIUS_M = 6_371_008.8;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Great-circle (haversine) distance between two coordinates, in metres. */
export function distanceMeters(a: Coordinate, b: Coordinate): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Length of the path through the points, in order, in metres. */
export function totalDistanceMeters(points: readonly Coordinate[]): number {
  let total = 0;
  let previous: Coordinate | undefined;
  for (const point of points) {
    if (previous) total += distanceMeters(previous, point);
    previous = point;
  }
  return total;
}
