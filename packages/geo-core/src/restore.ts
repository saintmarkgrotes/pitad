import { IDLE_SESSION, type RunAction, type RunSession, runReducer } from './session.js';

export interface RestoredRun {
  readonly session: RunSession;
  /** The pause that restoring had to add, so the caller can save it too. */
  readonly added: RunAction | null;
}

/**
 * Rebuilds a run from its saved actions. A run that was still recording (the app
 * was killed) comes back paused at the last moment we know it was alive.
 */
export function restoreRun(actions: readonly RunAction[]): RestoredRun {
  const session = actions.reduce(runReducer, IDLE_SESSION);
  if (session.status !== 'running' || session.resumedAt === null) {
    return { session, added: null };
  }

  const lastPoint = session.segments.at(-1)?.at(-1);
  const now = Math.max(session.resumedAt, lastPoint?.timestamp ?? 0);
  const added: RunAction = { type: 'pause', now };
  return { session: runReducer(session, added), added };
}
