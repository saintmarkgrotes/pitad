import * as Location from 'expo-location';

import { type FixListener, saveFix } from './save-fix';

// iOS and web: records only while the app is open. Android uses tracking.android.ts.

let subscription: Location.LocationSubscription | undefined;
let generation = 0;

export async function prepareTracking(): Promise<void> {}

export async function stopTracking(): Promise<void> {
  generation += 1;
  subscription?.remove();
  subscription = undefined;
}

export async function startTracking(listener: FixListener): Promise<void> {
  await stopTracking();
  const mine = generation;
  const created = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 0 },
    (location) => {
      if (mine === generation) saveFix(location, listener);
    },
  );
  // The run may have been paused while the watcher was starting.
  if (mine === generation) subscription = created;
  else created.remove();
}
