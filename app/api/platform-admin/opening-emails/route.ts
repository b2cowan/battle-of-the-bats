import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { runOpeningEmailClocks, sendDueOpeningEmails } from '@/lib/opening-email-server';

/**
 * "Email me when it opens" — the 5-minute job (Club Website Stage 9, Session 9B; owner yes 2026-12-17: one job, every five
 * minutes, migration 658). Callers: the pg_cron scheduler through `app_cron_http_tick` (a one-use receipt), or a platform
 * admin by hand.
 *
 * Each run (1) sends every house league season's waiting emails once its Form opens has passed — a moved date is simply
 * read again on the next tick, so the email follows it — and picks up any tryout row the Open sign-ups press could not
 * reach; (2) runs the clocks (lib/opening-email-server.ts: unsent rows 60 days after the last Form opens date shown or once
 * the last tryout day passed, the proof 3 years after the send). Safe to double-fire: every row is claimed before its send.
 * A lost tick is harmless: the next one finds the same rows.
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

  let sends: Awaited<ReturnType<typeof sendDueOpeningEmails>> | null = null;
  let clocks: Awaited<ReturnType<typeof runOpeningEmailClocks>> | null = null;
  const errors: string[] = [];
  try { sends = await sendDueOpeningEmails(); } catch (e) { errors.push(`sends: ${e instanceof Error ? e.message : String(e)}`); }
  try { clocks = await runOpeningEmailClocks(); } catch (e) { errors.push(`clocks: ${e instanceof Error ? e.message : String(e)}`); }

  const ok = errors.length === 0 && (sends?.errors ?? 0) === 0 && (sends?.failed ?? 0) === 0;
  // Only a run that did something, or went wrong, is logged: an empty */5 tick would write 288 rows a day. Counts only,
  // never an address (q4, MUST 11).
  const did = (sends?.sent ?? 0) + (sends?.stopped ?? 0) + (clocks?.unsentDeleted ?? 0) + (clocks?.proofDeleted ?? 0) > 0;
  if (did || !ok) {
    await writePlatformAuditLog(actor, null, 'opening_emails_tick', 'result', null, {
      ...(sends ?? {}), ...(clocks ?? {}), ...(errors.length ? { error: errors.join('; ') } : {}),
    });
  }
  return NextResponse.json({ ok, sends, clocks, ...(errors.length ? { errors } : {}) }, { status: ok ? 200 : 207 });
}, { route: '/api/platform-admin/opening-emails' });
