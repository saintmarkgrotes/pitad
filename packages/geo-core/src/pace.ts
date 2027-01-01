import { distanceMeters } from './distance.js';
import type { TrackPoint } from './types.js';

export interface Split {
  /** 1 for the first split. */
  readonly index: number;
  readonly distanceMeters: number;
  readonly durationSeconds: number;
  readonly paceSecondsPerKm: number;
}

/** Seconds per kilometre, or null when there is no distance to divide by. */
export function paceSecondsPerKm(meters: number, seconds: number): number | null {
  if (meters <= 0 || seconds < 0) return null;
  return seconds / (meters / 1000);
}

function toSplit(index: number, meters: number, ms: number): Split {
  const durationSeconds = ms / 1000;
  return {
    index,
    distanceMeters: meters,
    durationSeconds,
    paceSecondsPerKm: durationSeconds / (meters / 1000),
  };
}

/**
 * Splits of equal distance, plus a final shorter one for the remainder.
 * The time at each boundary is interpolated between the two points around it.
 * Time includes any stops; pausing is not handled here.
 */
export function computeSplits(points: readonly TrackPoint[], splitMeters = 1000): Split[] {
  if (!(splitMeters > 0)) throw new RangeError('splitMeters must be greater than 0');

  const splits: Split[] = [];
  let previous: TrackPoint | undefined;
  let covered = 0; // metres in the split being filled
  let startedAt = 0; // timestamp at which that split began
  let lastTimestamp = 0;

  for (const point of points) {
    lastTimestamp = point.timestamp;
    if (!previous) {
      startedAt = point.timestamp;
      previous = point;
      continue;
    }

    const segment = distanceMeters(previous, point);
    let used = 0;
    // A long segment can cross more than one boundary.
    while (segment > 0 && covered + (segment - used) >= splitMeters) {
      used += splitMeters - covered;
      const boundary =
        previous.timestamp + (point.timestamp - previous.timestamp) * (used / segment);
      splits.push(toSplit(splits.length + 1, splitMeters, boundary - startedAt));
      startedAt = boundary;
      covered = 0;
    }
    covered += segment - used;
    previous = point;
  }

  // Ignore a remainder under a millimetre: it is floating-point noise.
  if (covered > 0.001) {
    splits.push(toSplit(splits.length + 1, covered, lastTimestamp - startedAt));
  }
  return splits;
}
