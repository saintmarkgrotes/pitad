import type { TrackPoint } from '@pitad/geo-core';
import { z } from 'zod';

import { appendAction } from './run-log';

const fixSchema = z.object({
  timestamp: z.number(),
  coords: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().nonnegative().nullable(),
  }),
});

export type FixListener = (point: TrackPoint, saved: boolean) => void;

/** Validates a location from the phone, saves it to the run, then hands it on. */
export function saveFix(location: unknown, listener: FixListener | undefined): void {
  const fix = fixSchema.safeParse(location);
  if (!fix.success) return;

  const { latitude, longitude, accuracy } = fix.data.coords;
  const point: TrackPoint = {
    latitude,
    longitude,
    timestamp: fix.data.timestamp,
    accuracy: accuracy ?? undefined,
  };

  let saved = true;
  try {
    appendAction({ type: 'point', point });
  } catch {
    saved = false;
  }
  listener?.(point, saved);
}
