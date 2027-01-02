export interface Coordinate {
  readonly latitude: number;
  readonly longitude: number;
}

export interface TrackPoint extends Coordinate {
  /** Milliseconds since the Unix epoch. */
  readonly timestamp: number;
  /** Reported horizontal accuracy radius in metres. Smaller is better. */
  readonly accuracy?: number;
}
