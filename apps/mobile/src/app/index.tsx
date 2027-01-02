import { paceSecondsPerKm, runningTimeMs, sessionDistanceMeters } from '@pitad/geo-core';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { formatDuration, formatPace } from '@/features/run/format';
import { useRunTracker } from '@/features/run/use-run-tracker';

/** Below this the average pace swings too much to be useful. */
const MIN_PACE_DISTANCE_M = 50;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <ThemedView style={styles.stat}>
      <ThemedText type="title">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </ThemedView>
  );
}

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <ThemedView type="backgroundSelected" style={styles.button}>
        <ThemedText type="smallBold">{label}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

export default function RunScreen() {
  const { session, error, accuracy, start, pause, resume, finish, reset } = useRunTracker();
  const [now, setNow] = useState(() => Date.now());
  const { status } = session;

  useEffect(() => {
    if (status !== 'running') return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [status]);

  const elapsedMs = runningTimeMs(session, now);
  const meters = sessionDistanceMeters(session);
  const pace = meters < MIN_PACE_DISTANCE_M ? null : paceSecondsPerKm(meters, elapsedMs / 1000);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <Stat label="Time" value={formatDuration(elapsedMs)} />
        <Stat label="Distance (km)" value={(meters / 1000).toFixed(2)} />
        <Stat label="Average pace (min/km)" value={formatPace(pace)} />

        <ThemedText type="small" themeColor="textSecondary">
          {accuracy === null
            ? `Status: ${status}`
            : `Status: ${status} · GPS ±${Math.round(accuracy)} m`}
        </ThemedText>
        {error && <ThemedText type="small">{error}</ThemedText>}

        <ThemedView style={styles.buttons}>
          {status === 'idle' && <Button label="Start" onPress={start} />}
          {status === 'running' && <Button label="Pause" onPress={pause} />}
          {status === 'paused' && <Button label="Resume" onPress={resume} />}
          {(status === 'running' || status === 'paused') && (
            <Button label="Finish" onPress={finish} />
          )}
          {status === 'finished' && <Button label="New run" onPress={reset} />}
        </ThemedView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    padding: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
  },
  stat: { alignItems: 'center' },
  buttons: { flexDirection: 'row', gap: Spacing.three },
  button: {
    paddingHorizontal: Spacing.five,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.five,
  },
});
