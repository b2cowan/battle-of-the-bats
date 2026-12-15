import type { WipeResult } from './account-close';

/**
 * THE NIGHTLY WIPE'S BATCH (Close my account, Stage 6; plan §8). The logic only, so a test drives it: the due list comes in
 * oldest first, each closure is wiped in its own try/catch (one failure never stops the rest), and every outcome is counted
 * for the route's one audit line. The wipe itself, its order and its idempotence live in lib/account-close.ts `wipeClosure`.
 */

/** At most this many closures a night. Each wipe makes a few Stripe and sign-in calls; the route's ceiling is 120 seconds.
 *  A closure left over is simply first in line the next night (the list is oldest first). */
export const NIGHTLY_WIPE_BATCH = 25;

export type NightlyWipeReport = {
  due: number;
  wipedKept: number;
  wipedDeleted: number;
  /** The person's details are wiped; a paid team waits on money in flight (S6-3), tried again next night. */
  waiting: number;
  notDue: number;
  lostRace: number;
  /** Not found or no longer closed (reopened, or wiped by a run that overlapped). */
  skipped: number;
  failed: number;
  /** Closure ids only (never an address or a name), for support to look at. */
  failures: Array<{ closureId: string; error: string }>;
  /** True when the list was cut at the batch size: more were due. */
  capped: boolean;
};

export interface NightlyWipeDeps {
  /** Closures still `closed` whose purge_after + the grace hour is past, oldest first, at most `limit`. */
  listDue(limit: number): Promise<string[]>;
  wipe(closureId: string): Promise<WipeResult>;
}

export async function runNightlyWipe(deps: NightlyWipeDeps, limit = NIGHTLY_WIPE_BATCH): Promise<NightlyWipeReport> {
  const ids = await deps.listDue(limit);
  const report: NightlyWipeReport = {
    due: ids.length, wipedKept: 0, wipedDeleted: 0, waiting: 0, notDue: 0, lostRace: 0, skipped: 0, failed: 0, failures: [],
    capped: ids.length >= limit,
  };
  for (const closureId of ids) {
    try {
      const r = await deps.wipe(closureId);
      if (r.outcome === 'wiped') {
        if (r.endState === 'kept_as_who') report.wipedKept += 1;
        else report.wipedDeleted += 1;
      } else if (r.outcome === 'waiting') {
        report.waiting += 1;
      } else if (r.why === 'not_due') {
        report.notDue += 1;
      } else if (r.why === 'lost_race') {
        report.lostRace += 1;
      } else {
        report.skipped += 1;
      }
    } catch (e) {
      report.failed += 1;
      report.failures.push({ closureId, error: (e instanceof Error ? e.message : String(e)).slice(0, 300) });
    }
  }
  return report;
}
