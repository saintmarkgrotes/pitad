import { totalDistanceMeters } from './distance.js';
import { acceptsPoint } from './filter.js';
import type { TrackPoint } from './types.js';

export type RunStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface RunSession {
  readonly status: RunStatus;
  /** One list of points per unpaused stretch, so pauses add no distance. */
  readonly segments: readonly (readonly TrackPoint[])[];
  /** Running time of the stretches already closed, in milliseconds. */
  readonly bankedMs: number;
  /** When the current stretch began, or null while not running. */
  readonly resumedAt: number | null;
}

export type RunAction =
  | { readonly type: 'start' | 'pause' | 'resume' | 'finish'; readonly now: number }
  | { readonly type: 'point'; readonly point: TrackPoint }
  | { readonly type: 'reset' };

export const IDLE_SESSION: RunSession = {
  status: 'idle',
  segments: [],
  bankedMs: 0,
  resumedAt: null,
};

/** Phones can hand over a cached fix from before the run. Allow a little clock drift. */
const STALE_TOLERANCE_MS = 2000;

export function runningTimeMs(session: RunSession, now: number): number {
  const current = session.resumedAt === null ? 0 : Math.max(0, now - session.resumedAt);
  return session.bankedMs + current;
}

export function sessionDistanceMeters(session: RunSession): number {
  return session.segments.reduce((sum, segment) => sum + totalDistanceMeters(segment), 0);
}

function addPoint(session: RunSession, point: TrackPoint): RunSession {
  if (session.resumedAt === null || point.timestamp < session.resumedAt - STALE_TOLERANCE_MS) {
    return session;
  }
  const segment = session.segments.at(-1) ?? [];
  if (!acceptsPoint(segment.at(-1), point)) return session;
  return { ...session, segments: [...session.segments.slice(0, -1), [...segment, point]] };
}

/** State changes of a run. Actions that make no sense in the current state are ignored. */
export function runReducer(session: RunSession, action: RunAction): RunSession {
  switch (action.type) {
    case 'start':
      if (session.status !== 'idle') return session;
      return { status: 'running', segments: [[]], bankedMs: 0, resumedAt: action.now };
    case 'pause':
      if (session.status !== 'running') return session;
      return {
        ...session,
        status: 'paused',
        bankedMs: runningTimeMs(session, action.now),
        resumedAt: null,
      };
    case 'resume':
      if (session.status !== 'paused') return session;
      return {
        ...session,
        status: 'running',
        segments: [...session.segments, []],
        resumedAt: action.now,
      };
    case 'finish':
      if (session.status !== 'running' && session.status !== 'paused') return session;
      return {
        ...session,
        status: 'finished',
        bankedMs: runningTimeMs(session, action.now),
        resumedAt: null,
      };
    case 'point':
      return addPoint(session, action.point);
    case 'reset':
      return IDLE_SESSION;
  }
}
