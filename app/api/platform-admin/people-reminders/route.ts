import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { runPeopleReminders } from '@/lib/club-people-reminders-server';

/**
 * People document reminders — the daily sweep (Board Ready Stage 3, Session 3; ruling 10; /legal B5). Every club whose plan
 * carries People, with reminders on and a club contact: one email to the person when a needed document's Due soon window starts
 * and one on its expiry day, each once per document (lib/club-people-reminders-server.ts). Safe to fire any time: the
 * (document, milestone) claim sends nothing twice.
 *
 * Callers: the pg_cron scheduler (daily, mig 643) or a platform admin with the run-jobs power by hand. Writes one counts-only
 * platform audit row ('people_reminders_sweep'): never an address, a name, a club or a document.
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

  let result: Awaited<ReturnType<typeof runPeopleReminders>> | null = null;
  let error: string | null = null;
  try {
    result = await runPeopleReminders();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }
  await writePlatformAuditLog(actor, null, 'people_reminders_sweep', 'result', null, { ...(result ?? {}), error });
  if (error) return NextResponse.json({ ok: false, error: 'The people reminders sweep failed.' }, { status: 500 });
  return NextResponse.json({ ok: true, ...result });
}, { route: '/api/platform-admin/people-reminders' });
