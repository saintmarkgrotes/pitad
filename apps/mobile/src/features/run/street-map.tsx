import { routeBounds, type RunSession } from '@pitad/geo-core';
import { Camera, GeoJSONSource, Layer, Map, UserLocation } from '@maplibre/maplibre-react-native';
import { StyleSheet } from 'react-native';

import { color } from '@/features/ui';

// Free tiles with no key. Using them is approved in the cost review.
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function StreetMap({ segments, status }: Pick<RunSession, 'segments' | 'status'>) {
  // Follow the runner while recording. Otherwise show the whole route.
  const bounds = status === 'running' ? null : routeBounds(segments);
  const lines = segments.filter((segment) => segment.length > 1);

  return (
    <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE}>
      {bounds ? (
        <Camera bounds={bounds} padding={{ top: 40, right: 40, bottom: 40, left: 40 }} />
      ) : (
        <Camera trackUserLocation="default" zoom={15} />
      )}
      <GeoJSONSource
        id="route"
        data={{
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'MultiLineString',
            coordinates: lines.map((line) => line.map((p) => [p.longitude, p.latitude])),
          },
        }}
      >
        <Layer
          id="route-line"
          type="line"
          paint={{ 'line-color': color.cobalt, 'line-width': 5 }}
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        />
      </GeoJSONSource>
      <UserLocation />
    </Map>
  );
}
