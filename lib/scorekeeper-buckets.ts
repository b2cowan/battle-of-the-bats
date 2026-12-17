/**
 * lib/scorekeeper-buckets.ts — a game still waiting for its score: the scorekeeper screen's "To score" bucket, and the
 * count Today's "Needs you" shows a scorekeeper (One app R1, 2026-12-17). Client-safe: the screen reads it too.
 */
import type { GameStatus } from '@/lib/types';

/**
 * A stored game status as the scorekeeper reads it. `forfeit` is a final result: left off this list it fell through to
 * `scheduled`, so a forfeited game sat in the field's "To score" bucket with an "Enter final score" sheet that could
 * overwrite it. Anything unknown reads as scheduled.
 */
export function toGameStatus(value: string | null): GameStatus {
  if (value === 'submitted' || value === 'completed' || value === 'cancelled' || value === 'forfeit') return value;
  return 'scheduled';
}

export function isToScore(status: string | null | undefined): boolean {
  return status === 'scheduled';
}
