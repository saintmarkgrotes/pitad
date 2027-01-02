import { describe, expect, it } from 'vitest';
import { restoreRun } from './restore.js';
import { IDLE_SESSION, type RunAction, runningTimeMs } from './session.js';

const start: RunAction = { type: 'start', now: 1_000 };
const point: RunAction = {
  type: 'point',
  point: { latitude: 0, longitude: 0, timestamp: 9_000, accuracy: 5 },
};

describe('restoreRun', () => {
  it('is idle when nothing was saved', () => {
    expect(restoreRun([])).toEqual({ session: IDLE_SESSION, added: null });
  });

  it('pauses an interrupted run at its last point', () => {
    const { session, added } = restoreRun([start, point]);

    expect(session.status).toBe('paused');
    expect(added).toEqual({ type: 'pause', now: 9_000 });
    expect(runningTimeMs(session, 999_000)).toBe(8_000);
  });

  it('counts no time for a run interrupted before its first point', () => {
    expect(runningTimeMs(restoreRun([start]).session, 999_000)).toBe(0);
  });

  it('leaves a finished run as it was', () => {
    const { session, added } = restoreRun([start, point, { type: 'finish', now: 10_000 }]);

    expect(session.status).toBe('finished');
    expect(added).toBeNull();
  });
});
