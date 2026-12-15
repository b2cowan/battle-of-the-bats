import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { runPeopleRetention } from '@/lib/club-people-retention-server';

/**
 * People saved files — the daily retention sweep (Board Ready Stage 3, Session 4; /legal B2). Deletes a saved file when its
 * club's file clock says (30 days, 12 or 36 months after the person's last role ended) or when it is the earlier copy of a
 * renewal 30 days on, and drains the removal queue (lib/club-people-retention-server.ts). The record, dates and person stay. Safe
 * to fire any time: a file already gone is not touched twice.
 *
 * Callers: the pg_cron scheduler (daily, mig 651) or a platform admin with the run-jobs power by hand. Writes one counts-only
 * platform audit row ('people_retention_sweep'): never a club, a name, a path or a document.
 */
export const maxDuration = 300;

export const POST = withObservability(async (req: Request) => {
  const { machine, refused } = await scheduledCall(req);
  if (refused) return refused;
  let actor = 'cron-scheduler';
  if (!machine) {
    const auth = await requirePlatformPower('run_jobs');
    if (auth.response) return auth.response;
    actor = auth.user.email ?? 'platform-admin';
  }

  let result: Awaited<ReturnType<typeof runPeopleRetention>> | null = null;
  let error: string | null = null;
  try {
    result = await runPeopleRetention();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }
  await writePlatformAuditLog(actor, null, 'people_retention_sweep', 'result', null, { ...(result ?? {}), error });
  if (error) return NextResponse.json({ ok: false, error: 'The people file retention sweep failed.' }, { status: 500 });
  return NextResponse.json({ ok: true, ...result });
}, { route: '/api/platform-admin/people-retention' });
