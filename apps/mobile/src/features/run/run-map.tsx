import type { RunSession } from '@pitad/geo-core';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform, StyleSheet, View } from 'react-native';

import { RouteSketch } from './route-sketch';

const hasMapLibre =
  Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

// Loaded only when the native module exists, because importing it in Expo Go crashes.
const streetMap: typeof import('./street-map') | null = hasMapLibre
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('./street-map')
  : null;

export function RunMap(props: Pick<RunSession, 'segments' | 'status'>) {
  return (
    <View style={styles.frame}>
      {streetMap ? <streetMap.StreetMap {...props} /> : <RouteSketch {...props} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, borderRadius: 24, overflow: 'hidden', backgroundColor: '#e4ebf7' },
});
