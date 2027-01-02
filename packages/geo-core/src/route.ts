import type { Coordinate } from './types.js';

type Segments = readonly (readonly Coordinate[])[];

/** [west, south, east, north], or null with fewer than two points. */
export function routeBounds(segments: Segments): [number, number, number, number] | null {
  const points = segments.flat();
  if (points.length < 2) return null;
  const lons = points.map((p) => p.longitude);
  const lats = points.map((p) => p.latitude);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

/**
 * Fits the route into a box, north up, keeping its shape. Returns "x,y x,y" per
 * segment. Meant for run-sized areas that do not cross the date line.
 */
export function projectRoute(
  segments: Segments,
  width: number,
  height: number,
  padding: number,
): string[] {
  const bounds = routeBounds(segments);
  if (!bounds) return [];
  const [west, south, east, north] = bounds;
  // A degree of longitude gets shorter away from the equator.
  const shrink = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const spanX = (east - west) * shrink;
  const spanY = north - south;
  const scale = Math.min(
    (width - 2 * padding) / (spanX || 1e-9),
    (height - 2 * padding) / (spanY || 1e-9),
  );
  const left = (width - spanX * scale) / 2;
  const top = (height - spanY * scale) / 2;

  return segments.map((segment) =>
    segment
      .map((p) => {
        const x = left + (p.longitude - west) * shrink * scale;
        const y = top + (north - p.latitude) * scale;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' '),
  );
}
