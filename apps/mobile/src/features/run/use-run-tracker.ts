import { IDLE_SESSION, restoreRun, type RunAction, runReducer } from '@pitad/geo-core';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { useCallback, useEffect, useReducer, useState } from 'react';

import { appendAction, clearActions, readActions } from './run-log';
import { prepareTracking, startTracking, stopTracking } from './tracking';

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

/** Records a run. On Android it keeps going with the screen off. */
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
    // Also stops a service left over from a run that was cut off.
    if (!isRunning) {
      stopTracking().catch(() => setError('Could not stop location tracking. Restart the app.'));
      return;
    }

    void activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    startTracking((point, saved) => {
      setAccuracy(point.accuracy ?? null);
      if (!saved) setError(SAVE_ERROR);
      // Already saved by the tracker, so only update the screen.
      dispatch({ type: 'point', point });
    }).catch(() => setError('Could not read your location. Pause, then resume to retry.'));

    return () => {
      void deactivateKeepAwake(KEEP_AWAKE_TAG);
      stopTracking().catch(() => undefined);
    };
  }, [isRunning]);

  const begin = async (type: 'start' | 'resume') => {
    try {
      const problem = await locationProblem();
      setError(problem);
      if (problem) return;
      await prepareTracking();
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
