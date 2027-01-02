import { paceSecondsPerKm, runningTimeMs, sessionDistanceMeters } from '@pitad/geo-core';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { formatDuration, formatPace } from '@/features/run/format';
import { RunMap } from '@/features/run/run-map';
import { useRunTracker } from '@/features/run/use-run-tracker';
import { color, Header, PillButton, ui } from '@/features/ui';

/** Below this the average pace swings too much to be useful. */
const MIN_PACE_DISTANCE_M = 50;
const WEAK_SIGNAL_M = 30;

const TITLES = {
  idle: 'Outdoor run',
  running: 'Running',
  paused: 'Paused',
  finished: 'Run complete',
};

export default function RecordScreen() {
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
  const done = status === 'finished';
  const ink = { color: done ? color.ink : color.white };
  const weak = status === 'running' && (accuracy === null || accuracy > WEAK_SIGNAL_M);

  return (
    <View style={ui.screen}>
      <Header yellow={done}>
        <Text style={[styles.heading, ink]}>{TITLES[status]}</Text>
        {status !== 'idle' && (
          <>
            <Text style={[styles.distance, ink]}>{(meters / 1000).toFixed(2)}</Text>
            <Text style={[styles.label, ink]}>Kilometers</Text>
            <View style={styles.row}>
              {[
                [formatDuration(elapsedMs), 'Time'],
                [formatPace(pace), 'Avg /km'],
              ].map(([value, label]) => (
                <View key={label}>
                  <Text style={[styles.value, ink]}>{value}</Text>
                  <Text style={[styles.label, ink]}>{label}</Text>
                </View>
              ))}
            </View>
          </>
        )}
      </Header>

      <View style={ui.body}>
        <RunMap segments={session.segments} status={status} />
        {status === 'idle' && <Text style={ui.title}>Ready to run</Text>}
        {weak && <Text style={ui.title}>Waiting for GPS</Text>}
        {status === 'running' && accuracy !== null && (
          <Text style={ui.muted}>GPS ±{Math.round(accuracy)} m</Text>
        )}
        {done && <Text style={ui.muted}>Saved on this phone until you delete it.</Text>}
        {error && <Text style={ui.muted}>{error}</Text>}

        <View style={styles.row}>
          {status === 'idle' && <PillButton label="Start run" icon="play" onPress={start} />}
          {status === 'running' && <PillButton label="Pause" icon="pause" onPress={pause} />}
          {status === 'paused' && (
            <>
              <PillButton label="Resume" icon="play" onPress={resume} />
              <PillButton label="Finish" icon="square" onPress={finish} blue />
            </>
          )}
          {done && <PillButton label="Delete and start new" icon="trash-2" onPress={reset} />}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  distance: { fontSize: 88, fontWeight: '700', textAlign: 'center' },
  label: { fontSize: 14, textAlign: 'center' },
  value: { fontSize: 26, fontWeight: '700', textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-around', gap: 12 },
});
