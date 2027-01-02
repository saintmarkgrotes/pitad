import { projectRoute, type RunSession } from '@pitad/geo-core';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { color, ui } from '@/features/ui';

/** The route line with no streets, for Expo Go, which does not include MapLibre. */
export function RouteSketch({ segments }: Pick<RunSession, 'segments'>) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const lines = projectRoute(segments, size.width, size.height, 24);

  return (
    <View
      style={styles.box}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
    >
      {lines.length === 0 ? (
        <Text style={ui.muted}>Your route will appear here.</Text>
      ) : (
        <Svg style={StyleSheet.absoluteFill}>
          {lines.map((points, i) => (
            <Polyline
              key={i}
              points={points}
              fill="none"
              stroke={color.cobalt}
              strokeWidth={5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
