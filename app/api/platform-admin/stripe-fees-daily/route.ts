import { NextResponse } from 'next/server';
import { requirePlatformPower } from '@/lib/platform-auth';
import { writePlatformAuditLog } from '@/lib/platform-audit';
import { withObservability } from '@/lib/observability';
import { scheduledCall } from '@/lib/cron-auth';
import { bookLostDisputesSweep, carryOutWaitingDecisions, catchUpStripeFees, sendDisputeReminders, sweepStuckCardRefunds, sweepStuckSponsorRefunds, takeStandaloneStripeFees } from '@/lib/online-payment-landing';
import { sendEndingWarnings, sendTermsNotices } from '@/lib/online-payment-owner-notices';
import { countOverdueEndings, sendEndingEmails } from '@/lib/plan-ending-server';
import { closeAgainEndedFreeTime } from '@/lib/free-time-reclose-server';
import { backfillChargeTaxRecords, catchUpChargeTaxRecords } from '@/lib/charge-tax-record-server';
import { catchUpPurchaseEmails } from '@/lib/purchase-details-server';
import { sendRenewalReminders } from '@/lib/renewal-reminder-server';
import { retryEventCopies } from '@/lib/club-event-card-server';
import { settleOverdueDebits } from '@/lib/bank-debit-overdue';
import { sweepClubRefunds } from '@/lib/club-event-refund-server';
import { remindMovedRequests } from '@/lib/club-event-move-server';
import { retryCampPaidEmails } from '@/lib/club-camp-money-server';
import { runCampRefundSweep } from '@/lib/club-camp-refund-server';
import { remindMovedTeamRequests } from '@/lib/club-event-team-list-server';

/**
 * THE ONLINE-PAYMENTS DAILY JOB (Club Tier Stage 12d-1 Part 4; owner 2026-10-27, the build's ask 2: one new daily job).
 * Each step is decided from the rows and a once-only stamp, so it is safe to run any time and a run that stopped part-way
 * finishes on the next (a double-fire sends nothing twice).
 *
 * ⚠ The path, the pg_cron job that calls it (`stripe_fees_tick`, mig 395, WATCHED AUTOMATION) and the audit action
 * `stripe_fees_sweep` (the GST/HST worksheet finds the backfill's marker by it) keep their "stripe fees" names on purpose.
 * The six steps that billed clubs for Stripe's extras were retired by Stripe-owned pricing Stage 4 (2026-11-18): Stripe now
 * takes those from the club's own balance. In order:
 *   1. the dispute email three days before it is due, while unanswered (words §1.6 email 2);
 *   2. (Part 4b) a card dispute lost before its payment landed, whose booking at the landing failed;
 *   3. (12d-2, owner ruling 4) the payments terms changed: the owners' item and one email the day a club is found behind,
 *      one reminder 14 days later (nothing while the version is the placeholder draft);
 *   4. (12d-2) an ending the owner didn't choose: the owners' item and one email (seven days before a comp runs out; the
 *      day a subscription payment fails), and the open pay pages of a club whose plan no longer offers online payments
 *      closed (free time runs out with no event of its own);
 *   4b. (Free time on an ended club, owner ruling 2026-11-18) a club whose plan ended and that billing-status free time
 *      reopened is closed again, through the one ending, once that free time ran out by date and it still hasn't paid: a
 *      fresh 90-day window and the owners' "has ended" email (lib/free-time-reclose.ts). Only those clubs, never another;
 *   5. (Plans end at the renewal date, Part C, G6) a cancel that waits: the "ends on" email a failed send left owed, and
 *      the ONE reminder seven days before the end — each stamped once on its row;
 *   6. (G3) the endings Stripe hasn't finished — a cancel still waiting more than three days past its date — counted on
 *      this job's record. Never acted on here: a platform admin finishes each from the club's record, after Stripe is read;
 *   7. (GST/HST Stage 3 Part 1) every invoice and credit note Stripe made in the last 35 days that has no tax record gets one
 *      (a missed or failed webhook event), and every record still open has its payment state re-read; then
 *   7b. (GST/HST 6.4) the purchase email still owed by an invoice paid in the last three days (a webhook that failed or never
 *      arrived), through the same send as the webhook — once only, on the record's stamp; then
 *   7c. (GST/HST 6.4 Part B) the yearly reminder: every owner of a yearly plan, 30 to 37 days before its next charge (a renewal, a
 *      yearly trial ending, a yearly next-season choice's first charge), the date and the amount with its tax as Stripe would charge
 *      it — once per charge date, on the account's stamp; under 30 days and still untold, it goes anyway and is counted `late`; then
 *   8. (Stage 4 Ask 11, owner 2026-11-06) the BACKFILL: invoices and credit notes from 2026-05-01 up to the first record the webhook
 *      wrote, 120 a run until none is missing.
 *   9. (Board Ready Stage 5 Part 4 Session 4A) a paid club event's copy to the family still owed (15 days), and its bank debits
 *      still clearing past Stripe's window asked about (house league's overdue rule).
 *  10. (Online payments, one standard — Stage 0, B4 and B5) the safety sweeps cover EVERY path: a tournament or house league
 *      card refund stuck "on its way" is settled or asked again (as sponsorships and events already were), and a bank debit
 *      still clearing past Stripe's window is asked about for tournament teams and house league families too, not events only.
 *  11. (Board Ready Stage 5 Part 5 Session 3 part 4) after a move, the families' unanswered withdraw requests and the teams'
 *      unanswered take-off requests each get ONE Needs attention reminder 7 days on.
 * One step's failure never stops the next.
 *
 * Callers: the pg_cron scheduler (daily, via x-cron-secret) or a person with `run_jobs`, by hand.
 */
export const maxDuration = 300;

type Step = { step: string; ok: boolean; result?: unknown; error?: string };

export const POST = withObservability(async (req: Request) => {
  const { machine, refused } = await scheduledCall(req);
  if (refused) return refused;
  let actor = 'cron-scheduler';
  if (!machine) {
    const auth = await requirePlatformPower('run_jobs');
    if (auth.response) return auth.response;
    actor = auth.user.email ?? 'platform-admin';
  }
  const now = new Date();
  const steps: Step[] = [];
  const run = async (step: string, fn: () => Promise<unknown>) => {
    try { steps.push({ step, ok: true, result: await fn() }); }
    catch (e) {
      console.error(`[stripe-fees-daily] ${step} failed:`, e);
      steps.push({ step, ok: false, error: e instanceof Error ? e.message : 'failed' });
    }
  };
  await run('dispute_reminders', () => sendDisputeReminders(now));
  await run('lost_disputes', () => bookLostDisputesSweep(now));
  await run('terms_notices', () => sendTermsNotices(now));
  await run('ending_warnings', () => sendEndingWarnings(now));
  // 4b. Free time on an ended club (owner ruling 2026-11-18): a club whose plan ended, that free time reopened, is closed
  // again with a fresh 90-day window once that free time has run out by date and it still hasn't paid.
  await run('free_time_close_again', () => closeAgainEndedFreeTime());
  await run('plan_ending_emails', () => sendEndingEmails(now));
  await run('overdue_endings', () => countOverdueEndings(now));
  await run('tax_records', () => catchUpChargeTaxRecords(now));
  await run('purchase_emails', () => catchUpPurchaseEmails(now));
  await run('renewal_reminders', () => sendRenewalReminders(now));
  await run('tax_records_backfill', () => backfillChargeTaxRecords(now));
  // Board Ready Stage 6 Part 3b (walk §564 owner call (h)): a sponsor's card refund stuck 'on its way' after a crash is settled or retried.
  await run('sponsor_refunds', () => sweepStuckSponsorRefunds(now));
  // Online payments Stage 0, B4: a tournament or house league card refund stuck "on its way" (nothing settled one before).
  await run('card_refunds', () => sweepStuckCardRefunds(now));
  // Stage 0 (owner ruling S0-4): a "send it back" answered while a debit cleared, that waited while the switch was off.
  await run('waiting_send_backs', () => carryOutWaitingDecisions());
  // Board Ready Stage 5 Part 4 Session 4A (Session 3's leftovers): a paid event's copy to the family that didn't send is offered
  // again for 15 days, and a bank debit still clearing past Stripe's window is asked about, freeing or keeping its spots.
  await run('event_copies', () => retryEventCopies(now));
  // Online payments Stage 0, B5: every path's overdue debits (events only, before).
  await run('overdue_debits', () => settleOverdueDebits({ all: true }));
  // Session 4A: club event refunds Stripe was never asked are asked; ones it hasn't finished a day on are read (and the club told
  // once); FieldLogicHQ's late refund still unfinished a day on tells the owners to look (/legal h).
  await run('event_refunds', () => sweepClubRefunds(now));
  // Session 4B Session 2 (/legal 4B S7; owner call 2, 2026-12-03): an after-move request to withdraw unanswered 7 days puts ONE
  // reminder in the club's Needs attention (claimed once by the database; never a family email).
  await run('event_withdraw_reminders', () => remindMovedRequests(now));
  // Board Ready Stage 5 Part 5 Session 3 part 4 (mig 641): a team's take-off request on a list the club moved after it was sent,
  // still open 7 days after the move, puts ONE reminder in Needs attention for the people who can answer that team.
  await run('event_team_take_off_reminders', () => remindMovedTeamRequests(now));
  // Board Ready Stage 7 Session 4: a camp payment's email that didn't send, and every camp refund a press, a webhook or a landing
  // left unasked, unfinished or untold (a cancelled session's refunds too).
  await run('camp_payment_emails', () => retryCampPaidEmails(now));
  await run('camp_refunds', () => runCampRefundSweep(now));
  // Stripe-owned pricing Stage 3: Stripe's own fee on a payment it wasn't ready for at the landing (and a dispute fee whose
  // event came before the landing), and Stripe's stand-alone fees (a failed debit's $5, an answered dispute's $15) matched
  // to their payment and booked (owner ruling (d), 2026-11-18). LAST (hardening, owner 2026-11-18): they read Stripe per
  // club and per payment, so a slow Stripe or a long list can only run out of time after every step above has run.
  await run('stripe_fee_catch_up', () => catchUpStripeFees());
  await run('standalone_stripe_fees', () => takeStandaloneStripeFees());

  await writePlatformAuditLog(actor, null, 'stripe_fees_sweep', 'result', null, steps);
  const ok = steps.every(s => s.ok);
  return NextResponse.json({ ok, steps }, { status: ok ? 200 : 207 });
}, { route: '/api/platform-admin/stripe-fees-daily' });
