import { IDLE_SESSION, restoreRun, type RunAction, runReducer } from '@pitad/geo-core';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { useCallback, useEffect, useReducer, useState } from 'react';
import { z } from 'zod';

import { appendAction, clearActions, readActions } from './run-log';

const fixSchema = z.object({
  timestamp: z.number(),
  coords: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().nonnegative().nullable(),
  }),
});

const KEEP_AWAKE_TAG = 'run';
const SAVE_ERROR = 'This run could not be saved. It will be lost if the app closes.';

function loadSession() {
  try {
    const { session, added } = restoreRun(readActions());
    if (added) appendAction(added);
    return session;
  } catch (error) {
    console.warn('Could not restore the saved run', error);
    return IDLE_SESSION;
  }
}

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
  const [session, dispatch] = useReducer(runReducer, undefined, loadSession);
  const [error, setError] = useState<string | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const isRunning = session.status === 'running';

  /** Applies an action and saves it, so the run survives the app closing. */
  const record = useCallback((action: RunAction) => {
    dispatch(action);
    try {
      appendAction(action);
    } catch {
      setError(SAVE_ERROR);
    }
  }, []);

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
        record({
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
  }, [isRunning, record]);

  const begin = async (type: 'start' | 'resume') => {
    try {
      const problem = await locationProblem();
      setError(problem);
      if (problem) return;
      // A new run replaces whatever was saved before.
      if (type === 'start') clearActions();
      record({ type, now: Date.now() });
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
    pause: () => record({ type: 'pause', now: Date.now() }),
    finish: () => record({ type: 'finish', now: Date.now() }),
    reset: () => {
      setError(null);
      setAccuracy(null);
      try {
        clearActions();
      } catch {
        setError('Could not delete the saved run.');
      }
      dispatch({ type: 'reset' });
    },
  };
}
