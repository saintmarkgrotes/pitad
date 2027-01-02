import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { PermissionsAndroid, Platform } from 'react-native';
import { z } from 'zod';

import { type FixListener, saveFix } from './save-fix';

const TASK_NAME = 'pitad-run-location';
const dataSchema = z.object({ locations: z.array(z.unknown()) });

let listener: FixListener | undefined;

// Must run when the app loads, not inside a component. _layout.tsx imports this file.
TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
  if (error) return;
  const parsed = dataSchema.safeParse(data);
  if (!parsed.success) return;
  for (const location of parsed.data.locations) saveFix(location, listener);
});

// Starting and stopping are async, so run them one at a time, in order.
let queue: Promise<unknown> = Promise.resolve();

function inOrder(operation: () => Promise<void>): Promise<void> {
  const result = queue.then(operation);
  queue = result.catch(() => undefined);
  return result;
}

async function stopIfStarted(): Promise<void> {
  if (await Location.hasStartedLocationUpdatesAsync(TASK_NAME)) {
    await Location.stopLocationUpdatesAsync(TASK_NAME);
  }
}

/** Android 13+ hides the tracking notification unless this is allowed. */
export async function prepareTracking(): Promise<void> {
  if (Number(Platform.Version) >= 33) {
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  }
}

export function stopTracking(): Promise<void> {
  listener = undefined;
  return inOrder(stopIfStarted);
}

/** Keeps recording with the screen off, shown to the user as a notification. */
export function startTracking(next: FixListener): Promise<void> {
  listener = next;
  return inOrder(async () => {
    await stopIfStarted();
    await Location.startLocationUpdatesAsync(TASK_NAME, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 1000,
      distanceInterval: 0,
      foregroundService: {
        notificationTitle: 'pitad is recording your run',
        notificationBody: 'Tap to open the app.',
        killServiceOnDestroy: true,
      },
    });
  });
}
