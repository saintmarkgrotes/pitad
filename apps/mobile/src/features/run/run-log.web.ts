import type { RunAction } from '@pitad/geo-core';

// Runs are only saved on phones. The web build keeps them in memory.
export function appendAction(_action: RunAction): void {}

export function readActions(): RunAction[] {
  return [];
}

export function clearActions(): void {}
