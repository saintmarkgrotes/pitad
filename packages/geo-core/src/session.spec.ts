import { describe, expect, it } from 'vitest';
import {
  IDLE_SESSION,
  type RunAction,
  runningTimeMs,
  runReducer,
  sessionDistanceMeters,
} from './session.js';

const point = (latitude: number, timestamp: number): RunAction => ({
  type: 'point',
  point: { latitude, longitude: 0, timestamp, accuracy: 5 },
});

const play = (...actions: RunAction[]) => actions.reduce(runReducer, IDLE_SESSION);

describe('runReducer', () => {
  it('counts neither time nor distance while paused', () => {
    const session = play(
      { type: 'start', now: 0 },
      point(0, 0),
      point(0.0001, 5_000),
      { type: 'pause', now: 10_000 },
      point(0.005, 30_000),
      { type: 'resume', now: 60_000 },
      point(0.01, 60_000),
      point(0.0101, 65_000),
      { type: 'finish', now: 70_000 },
    );

    expect(runningTimeMs(session, 999_000)).toBe(20_000);
    expect(sessionDistanceMeters(session)).toBeCloseTo(22.24, 1);
  });

  it('ignores a cached fix from before the start', () => {
    const session = play({ type: 'start', now: 100_000 }, point(0, 40_000));
    expect(session.segments).toEqual([[]]);
  });

  it('ignores actions that do not fit the state', () => {
    expect(play({ type: 'pause', now: 1 })).toBe(IDLE_SESSION);
    expect(play(point(0, 0))).toBe(IDLE_SESSION);
  });

  it('resets after a run', () => {
    const session = play({ type: 'start', now: 0 }, { type: 'finish', now: 1 }, { type: 'reset' });
    expect(session).toBe(IDLE_SESSION);
  });
});
