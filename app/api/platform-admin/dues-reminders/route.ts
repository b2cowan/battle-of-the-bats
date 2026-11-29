import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { runDuesRemindersSweep } from '@/lib/dues-reminders';
import { sweepHandBacks } from '@/lib/club-hand-back';
import { sweepTradesDaily } from '@/lib/club-schedule-trade-coach';

/**
 * Dues reminders — platform-wide daily sweep trigger. Runs BOTH proximity waves (30-day and
 * 7-day) for every rep team with a current program year, across all orgs, honoring each team's
 * Automatic Dues Reminders toggle. Sent-stamps + the 7-day resend cooldown make it safe to
 * fire any time (a double-fire sends nothing twice); families with a sending failure are NOT
 * stamped, so the next tick retries them.
 *
 * Callers: the pg_cron scheduler (daily, via x-cron-secret — migration 183) or a super-admin
 * by hand. Body (all optional): { orgId?, teamId?, dryRun? } — dryRun computes every wave and
 * returns per-guardian previews without sending or stamping.
 */

// Raise the serverless timeout: the sweep sends sequentially across all teams. Comfortable at
// today's scale; the plan's "batch/paginate per-org" note is the fix if team count ever makes
// even 300s tight. (pg_net's own 27s dispatch timeout is fire-and-forget — the handler keeps
// running past it, so the audit-log write still lands.)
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

  let body: { orgId?: string; teamId?: string; dryRun?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    // empty body = full sweep
  }
  const orgId = typeof body.orgId === 'string' && body.orgId ? body.orgId : undefined;
  const teamId = typeof body.teamId === 'string' && body.teamId ? body.teamId : undefined;
  const dryRun = body.dryRun === true;

  const result = await runDuesRemindersSweep({ orgId, teamId, dryRun });

  await writePlatformAuditLog(
    actor,
    null,
    'dues_reminders_sweep',
    'result',
    null,
    {
      dryRun,
      orgId: orgId ?? null,
      teamId: teamId ?? null,
      teamsConsidered: result.teamsConsidered,
      teamsSkippedToggle: result.teamsSkippedToggle,
      remindersChecked: result.remindersChecked,
      emailsSent: result.emailsSent,
      emailsFailed: result.emailsFailed,
      noGuardianEmail: result.noGuardianEmail,
      installmentsTagged: result.installmentsTagged,
      errorCount: result.errors.length,
    },
  );

  /* ⚖ CLUB TIER STAGE 11d, Ask 7 — A STEP IN THIS DAILY SWEEP (owner, 2026-10-12: "a step in the existing daily scheduled
     sweep (the one that sends dues reminders)" — the only option that tells the coach on the day). A hand-back that asked
     for money back closes when every Sunday in it has started unanswered (lapsed — nothing changed) and the team's money
     people are told; a waiting one's request is trued to the Sundays still to come. Platform-wide, safe to run any time
     (a second run changes nothing). A dry run, or a sweep narrowed to one club or team, leaves it alone. Its failure never
     fails the dues sweep it rides with. */
  let handBacks: { lapsed: number; trued: number } | { error: string } | null = null;
  if (!dryRun && !orgId && !teamId) {
    try {
      handBacks = await sweepHandBacks();
      await writePlatformAuditLog(actor, null, 'club_hand_back_sweep', 'result', null, handBacks);
    } catch (e) {
      console.error('[dues-reminders] the hand-back sweep failed (the dues sweep went):', e);
      handBacks = { error: e instanceof Error ? e.message : 'failed' };
    }
  }

  /* Club schedules Stage 4 (4B's owed item 2) — COACH TRADES, BESIDE THE HAND-BACK SWEEP. An offer nobody answered before its
     first practice ends (lapsed), as does one whose practice changed or whose schedule's trades were turned off, and the
     offering team's coaches are told — on the day, even when nobody opens a schedule. One club per call (never every club
     in one transaction), safe to run any time; the same guard as the hand-back sweep; its failure never fails the dues. */
  let trades: Awaited<ReturnType<typeof sweepTradesDaily>> | { error: string } | null = null;
  if (!dryRun && !orgId && !teamId) {
    try {
      trades = await sweepTradesDaily();
      await writePlatformAuditLog(actor, null, 'club_schedule_trade_sweep', 'result', null, trades);
    } catch (e) {
      console.error('[dues-reminders] the trade sweep failed (the dues sweep went):', e);
      trades = { error: e instanceof Error ? e.message : 'failed' };
    }
  }

  return NextResponse.json(
    { ok: result.errors.length === 0 && result.emailsFailed === 0, ...result, handBacks, trades },
    { status: result.errors.length > 0 ? 207 : 200 },
  );
}, { route: '/api/platform-admin/dues-reminders' });
