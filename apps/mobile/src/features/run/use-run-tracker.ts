import { IDLE_SESSION, runReducer } from '@pitad/geo-core';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { useEffect, useReducer, useState } from 'react';
import { z } from 'zod';

const fixSchema = z.object({
  timestamp: z.number(),
  coords: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().nonnegative().nullable(),
  }),
});

const KEEP_AWAKE_TAG = 'run';

/** Returns why tracking cannot start, or null when it can. */
async function locationProblem(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return 'Allow location access in Settings to record a run.';
  if (permission.android?.accuracy === 'coarse') {
    return 'Turn on precise location for pitad in Settings.';
  }
  if (!(await Location.hasServicesEnabledAsync())) return 'Turn on location (GPS) on your phone.';
  return null;
}

/** Records a run while the app is open. Background tracking is a later step. */
export function useRunTracker() {
  const [session, dispatch] = useReducer(runReducer, IDLE_SESSION);
  const [error, setError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const isRunning = session.status === 'running';

  useEffect(() => {
    if (!isRunning) return;

    let cancelled = false;
    let subscription: Location.LocationSubscription | undefined;
    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);

    Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
      (location) => {
        const fix = fixSchema.safeParse(location);
        if (cancelled || !fix.success) return;
        const { latitude, longitude, accuracy: radius } = fix.data.coords;
        setAccuracy(radius);
        dispatch({
          type: 'point',
          point: {
            latitude,
            longitude,
            timestamp: fix.data.timestamp,
            accuracy: radius ?? undefined,
          },
        });
      },
    )
      .then((created) => {
        // The run may have been paused while the watcher was starting.
        if (cancelled) created.remove();
        else subscription = created;
      })
      .catch(() => setError('Could not read your location. Pause, then resume to retry.'));

    return () => {
      cancelled = true;
      subscription?.remove();
      void deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [isRunning]);

  const begin = async (type: 'start' | 'resume') => {
    try {
      const problem = await locationProblem();
      setError(problem);
      if (!problem) dispatch({ type, now: Date.now() });
    } catch {
      setError('Could not check location access.');
    }
  };

  return {
    session,
    error,
    accuracy,
    start: () => void begin('start'),
    resume: () => void begin('resume'),
    pause: () => dispatch({ type: 'pause', now: Date.now() }),
    finish: () => dispatch({ type: 'finish', now: Date.now() }),
    reset: () => {
      setError(null);
      setAccuracy(null);
      dispatch({ type: 'reset' });
    },
  };
}
