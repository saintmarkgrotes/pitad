import type { RunAction } from '@pitad/geo-core';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { z } from 'zod';

const actionSchema = z.union([
  z.object({ type: z.enum(['start', 'pause', 'resume', 'finish']), now: z.number() }),
  z.object({
    type: z.literal('point'),
    point: z.object({
      latitude: z.number(),
      longitude: z.number(),
      timestamp: z.number(),
      accuracy: z.number().optional(),
    }),
  }),
]);

const rowSchema = z.object({ payload: z.string() });

let database: SQLiteDatabase | undefined;

function db(): SQLiteDatabase {
  if (!database) {
    database = openDatabaseSync('run-log.db');
    database.execSync(
      'CREATE TABLE IF NOT EXISTS run_events (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)',
    );
  }
  return database;
}

/** The current run is saved as the list of actions that produced it. */
export function appendAction(action: RunAction): void {
  db().runSync('INSERT INTO run_events (payload) VALUES (?)', JSON.stringify(action));
}

export function readActions(): RunAction[] {
  const actions: RunAction[] = [];
  for (const row of db().getAllSync('SELECT payload FROM run_events ORDER BY id')) {
    const { payload } = rowSchema.parse(row);
    actions.push(actionSchema.parse(JSON.parse(payload)));
  }
  return actions;
}

export function clearActions(): void {
  db().runSync('DELETE FROM run_events');
}
