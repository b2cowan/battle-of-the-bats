import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { runNightlyWipeNow } from '@/lib/account-close-server';
import { CLOSE_EMAILS } from '@/lib/account-close-emails';
import type { NightlyWipeReport } from '@/lib/account-closures-nightly';

/**
 * THE NIGHTLY WIPE (Close my account, Stage 6; plan §8). Every closure whose 14 days and the grace hour are past is wiped:
 * the day-14 email (13b) goes once, then the person's sign-in and contact details go (kept as a club's name where records
 * name them, else the account is deleted), a paid coach team no other staff carries on is deleted with its plan ended
 * (S6-3), and the closure gets its dated line. One closure's failure never stops the rest. Idempotent: a wiped closure is
 * never run again, and a wipe that stopped part-way resumes.
 *
 * Callers: the pg_cron scheduler (nightly, via x-cron-secret and its one-use receipt; mig 653) or a person with `run_jobs`,
 * by hand (the walk on dev, where no scheduler calls the local server).
 */
export const maxDuration = 120;

export const POST = withObservability(async (req: Request) => {
  const { machine, refused } = await scheduledCall(req);
  if (refused) return refused;
  let actor = 'cron-scheduler';
  if (!machine) {
    const auth = await requirePlatformPower('run_jobs');
    if (auth.response) return auth.response;
    actor = auth.user.email ?? 'platform-admin';
  }
  let report: NightlyWipeReport | null = null;
  let error: string | null = null;
  try {
    report = await runNightlyWipeNow(CLOSE_EMAILS);
  } catch (e) {
    console.error('[account-closures-nightly] failed:', e);
    error = e instanceof Error ? e.message : 'failed';
  }
  await writePlatformAuditLog(actor, null, 'account_closures_tick', 'result', null, report ?? { error });
  const ok = !error && (report?.failed ?? 0) === 0;
  return NextResponse.json({ ok, report, error }, { status: ok ? 200 : 207 });
}, { route: '/api/platform-admin/account-closures-nightly' });
