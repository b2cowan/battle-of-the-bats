import 'server-only';
/**
 * RECORD A FEE RETURNED BY HAND (Board Ready Stage 5 Part 4 Session 6; owner 2026-12-06; /accounting 2026-12-06,
 * docs/agents/accounting/BOARD_READY_STAGE5_P4_S6_FEE_BY_HAND_REVIEW.md).
 *
 * ⚠ Since Online payments Stage 0 (owner ruling S0-6, 2026-12-11) we no longer ask Stripe to return our fee on a late event
 * refund, so no new refund needs this door; it stays for refunds settled before then. Was: a late event payment is refunded
 * in full and we ask Stripe to return our own fee with it. When Stripe showed none at the time,
 * the refund keeps `fee_returned_cents` empty (and a note), no credit record is written, and the owner returns the fee from Stripe's
 * dashboard. This is the one door that then records it, in TWO steps: `lookAtFeeReturn` reads what STRIPE says came back and shows it
 * (nothing is written), then `recordFeeReturnedByHand` reads again, refuses if the figure moved, and sets `fee_returned_cents` and
 * `stripe_fee_refund_id` exactly as the automatic path does (`settleFromStripe`), so the database's own trigger (mig 604,
 * `club_event_refunds_fee_credit`) writes the credit record. No migration, no new database function.
 *
 *   · only what Stripe says (M7): never a figure of ours. The one 0 is a payment that took no fee of ours, and only when our own fee
 *     record agrees (a record with a fee and a column saying 0 is refused: a developer looks);
 *   · a PART return is refused (the credit is one per refund and cannot be topped up later, S-B); so is an unreadable answer;
 *   · Stripe showing NONE of our fee returned is recorded as 0, kept (S0-6; Stage 4 A4, 2026-12-14): the ruled outcome, so the row
 *     leaves the list and the return export opens, instead of a refusal the owner could never clear;
 *   · idempotent: the update stays `.is('fee_returned_cents', null)`, so a second press, or one racing the automatic path, writes nothing;
 *   · the change-log row is written FIRST (a money record), with the typed reason, counts and ids only, no person;
 *   · after the write it looks for the credit row and says so plainly when the trigger wrote none (a payment with no fee record).
 */
import { supabaseAdmin } from './supabase-admin';
import { readFeeReturn, type FeeReturnRead } from './club-event-card-server';
import { readApplicationFeeReturn } from './stripe-connect';
import { writeAuditBeforeChange } from './platform-audit';
import { FEE_HAND_REASON_MAX, type FeeReturnKind } from './our-fee-record';

export const FEE_RETURN_ACTION = 'record_fee_returned';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Wrote = 'recorded' | 'recorded_no_fee' | 'recorded_no_credit' | 'recorded_unchecked';

/** What the window shows before anything is written: Stripe's figure beside our fee, or a refusal that changes nothing. */
export type FeeReturnLook =
  | { ok: true; kind: 'ready'; cents: number; feeCents: number; returnedAt: string | null }
  | { ok: true; kind: Exclude<FeeReturnKind, Wrote | 'changed'>; cents: null }
  | { ok: false; status: 400; error: string };

export type FeeReturnAnswer =
  | { ok: true; kind: FeeReturnKind; cents: number | null }
  | { ok: false; status: 400; error: string };

type Looked =
  | { ok: false; status: 400; error: string }
  | { ok: true; refusal: Exclude<FeeReturnKind, Wrote | 'changed'> }
  | { ok: true; refusal: null; refundId: string; orgId: string; paymentId: string; read: FeeReturnRead & { cents: number }; feeCents: number; kept: boolean };

async function look(refundIdRaw: unknown): Promise<Looked> {
  const refundId = typeof refundIdRaw === 'string' && UUID.test(refundIdRaw) ? refundIdRaw : null;
  if (!refundId) return { ok: false, status: 400, error: 'That refund could not be found.' };

  // A read that failed is "could not read", never "not a finished refund" (review: a refusal must say the true thing).
  const { data: refund, error: refundError } = await supabaseAdmin.from('club_event_refunds')
    .select('id, org_id, online_payment_id, reason, status, livemode, fee_returned_cents').eq('id', refundId).maybeSingle();
  if (refundError) return { ok: true, refusal: 'unread' };
  if (!refund || refund.reason !== 'late_payment' || refund.status !== 'succeeded' || refund.livemode !== true) return { ok: true, refusal: 'not_eligible' };
  if (refund.fee_returned_cents != null) return { ok: true, refusal: 'already' };

  const paymentId = refund.online_payment_id as string;
  const { data: op, error: opError } = await supabaseAdmin.from('online_payments')
    .select('stripe_account_id, stripe_charge_id, application_fee_amount').eq('id', paymentId).maybeSingle();
  if (opError) return { ok: true, refusal: 'unread' };
  if (!op) return { ok: true, refusal: 'not_eligible' };
  const feeCents = Math.round(Number(op.application_fee_amount ?? 0) * 100);

  // What Stripe says, read once (the owner returned the fee already, so no waiting for it to show).
  const read = await readFeeReturn(op, { wait: false });
  if (read.cents == null && read.why === 'none_returned') {
    // ⚖ OUR FEE IS KEPT (owner ruling S0-6, 2026-12-11; Online payments Stage 4 A4): Stripe shows the charge carried our fee and none
    // of it came back. That is the ruled outcome, not a gap, so it is recorded as 0 kept, exactly as the automatic path records it
    // (`settleFromStripe`), and the refund leaves the owner's list. A fee of ours that our own column says is 0 disagrees: a developer looks.
    if (feeCents <= 0) return { ok: true, refusal: 'fee_unclear' };
    return { ok: true, refusal: null, refundId, orgId: refund.org_id as string, paymentId, read: { ...read, cents: 0, note: null }, feeCents, kept: true };
  }
  if (read.cents == null) {
    // Only a read that FAILED is worth trying again; a charge that is missing or carries no fee at Stripe will not change on a retry.
    return { ok: true, refusal: read.why === 'unreadable' ? 'unread' : 'fee_unclear' };
  }

  if (read.cents === 0) {
    // OUR column says this payment took no fee, so the reader did not ask Stripe. A 0 is written only when our own fee record agrees
    // AND Stripe says the charge carries no application fee (review: the 0 must not be a figure of ours).
    const { data: rec, error: recError } = await supabaseAdmin.from('online_payment_fee_records').select('fee_cents').eq('online_payment_id', paymentId).maybeSingle();
    if (recError) return { ok: true, refusal: 'unread' };
    if (rec && Number(rec.fee_cents) > 0) return { ok: true, refusal: 'fee_unclear' };
    if (!op.stripe_charge_id) return { ok: true, refusal: 'fee_unclear' };
    try {
      if (await readApplicationFeeReturn(op.stripe_account_id as string, op.stripe_charge_id as string)) return { ok: true, refusal: 'fee_unclear' };
    } catch { return { ok: true, refusal: 'unread' }; }
  } else if (read.cents !== feeCents) {
    // Part of the fee came back (or Stripe shows more than we took): the credit is one per refund and cannot be topped up, so wait.
    return { ok: true, refusal: read.cents < feeCents ? 'partial_return' : 'fee_unclear' };
  }
  return { ok: true, refusal: null, refundId, orgId: refund.org_id as string, paymentId, read: { ...read, cents: read.cents }, feeCents, kept: false };
}

/** Step one: read Stripe and say what recording would write. Changes nothing. */
export async function lookAtFeeReturn(refundId: unknown): Promise<FeeReturnLook> {
  const l = await look(refundId);
  if (!l.ok) return l;
  if (l.refusal) return { ok: true, kind: l.refusal, cents: null };
  return { ok: true, kind: 'ready', cents: l.read.cents, feeCents: l.feeCents, returnedAt: l.read.returnedAt ?? null };
}

/** Step two: read again, refuse if Stripe's figure is not the one the owner was shown, then record it. */
export async function recordFeeReturnedByHand(args: { refundId: unknown; reason: unknown; expectCents: unknown; actorEmail: string }): Promise<FeeReturnAnswer> {
  const reason = typeof args.reason === 'string' ? args.reason.trim() : '';
  if (!reason) return { ok: false, status: 400, error: 'Say why you are recording this.' };
  if (reason.length > FEE_HAND_REASON_MAX) return { ok: false, status: 400, error: `Keep the reason under ${FEE_HAND_REASON_MAX} characters.` };
  if (typeof args.expectCents !== 'number' || !Number.isInteger(args.expectCents) || args.expectCents < 0) {
    return { ok: false, status: 400, error: 'Look at the refund again before recording it.' };
  }

  const l = await look(args.refundId);
  if (!l.ok) return l;
  if (l.refusal) return { ok: true, kind: l.refusal, cents: null };
  // The owner agreed to the figure on the screen; Stripe now says something else: nothing is written.
  if (l.read.cents !== args.expectCents) return { ok: true, kind: 'changed', cents: null };
  const { read, refundId } = l;
  // The credit is dated the day STRIPE says our fee came back (mig 608, /accounting M-A), never the refund's day. A 0 makes no credit, so no date.
  // If Stripe gave no time for a real return, today (the day it was recorded) is the safe side: it can only land the credit later, never in a filed period.
  const returnedAt = read.cents > 0 ? (read.returnedAt ?? new Date().toISOString()) : null;

  const failed = await writeAuditBeforeChange(args.actorEmail, l.orgId, FEE_RETURN_ACTION, 'fee_returned_cents', null,
    { refundId, onlinePaymentId: l.paymentId, cents: read.cents, stripeFeeRefundId: read.refundId, returnedAt }, { reason });

  const { data: wrote, error } = await supabaseAdmin.from('club_event_refunds')
    .update({ fee_returned_cents: read.cents, ...(read.refundId ? { stripe_fee_refund_id: read.refundId } : {}), ...(returnedAt ? { fee_returned_at: returnedAt } : {}), fee_return_error: read.note })
    .eq('id', refundId).is('fee_returned_cents', null).select('id');
  // A failed attempt's own row is best effort: it must never hide what happened (the owner reads the answer, not a 500).
  if (error) { await failed(error).catch(() => undefined); throw new Error('The fee return could not be recorded'); }
  if (!wrote?.length) { await failed(new Error('already recorded by another write')).catch(() => undefined); return { ok: true, kind: 'already', cents: null }; }

  // Nothing returned: recorded as 0, no credit is made (mig 604's trigger fires only above 0), the row leaves the list. Either our fee
  // was kept (S0-6) or the payment took none.
  if (read.cents === 0) return { ok: true, kind: l.kept ? 'recorded_kept' : 'recorded_no_fee', cents: 0 };

  // The figure is written; only the CHECK for its credit can fail here, and a failed check is not "no credit".
  const { data: credit, error: creditError } = await supabaseAdmin.from('online_payment_fee_credit_records').select('id').eq('source_refund_id', refundId).maybeSingle();
  if (creditError) return { ok: true, kind: 'recorded_unchecked', cents: read.cents };
  return { ok: true, kind: credit ? 'recorded' : 'recorded_no_credit', cents: read.cents };
}
