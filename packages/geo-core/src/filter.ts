import { distanceMeters } from './distance.js';
import type { TrackPoint } from './types.js';

export interface FilterOptions {
  /** Drop points whose accuracy radius is larger than this. */
  readonly maxAccuracyMeters: number;
  /** Drop points that imply moving faster than this (GPS jumps). */
  readonly maxSpeedMps: number;
  /** Drop points closer than this to the last kept one (jitter while standing). */
  readonly minDistanceMeters: number;
}

/** Starting values for running. Tune them against real recordings. */
export const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  maxAccuracyMeters: 30,
  maxSpeedMps: 12,
  minDistanceMeters: 3,
};

/**
 * Whether `point` should be added to a track that currently ends at `last`.
 * Works one point at a time, so live tracking can use it too.
 */
export function acceptsPoint(
  last: TrackPoint | undefined,
  point: TrackPoint,
  options: FilterOptions = DEFAULT_FILTER_OPTIONS,
): boolean {
  if (point.accuracy !== undefined && point.accuracy > options.maxAccuracyMeters) return false;
  if (!last) return true;

  const seconds = (point.timestamp - last.timestamp) / 1000;
  if (seconds <= 0) return false; // duplicate or out of order

  const meters = distanceMeters(last, point);
  return meters >= options.minDistanceMeters && meters / seconds <= options.maxSpeedMps;
}

export function filterPoints(
  points: readonly TrackPoint[],
  options: FilterOptions = DEFAULT_FILTER_OPTIONS,
): TrackPoint[] {
  const kept: TrackPoint[] = [];
  for (const point of points) {
    if (acceptsPoint(kept.at(-1), point, options)) kept.push(point);
  }
  return kept;
}
