import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { addCalendarDays, tournamentToday } from './timezone';
import { readPayouts } from './online-payouts';
import type { PayoutLineKind, PayoutStatus } from './online-payouts-map';

/**
 * WHICH PAYOUTS CARRIED A PAYMENT (Online payments Stage 4 Session B: the payment window's "In payouts" and the export's two
 * payout dates). Stripe's own answer, through the Payouts tab's read (`readPayouts`: live, held a few minutes, never stored):
 * the payouts that arrived from the payment's day onward, and each line inside them that is ours (`PayoutLine.paymentId`).
 * Throws when Stripe doesn't answer; the caller says so, never a blank that reads as "not paid out".
 */

/** How long after a payment (or a refund) its payout can arrive: Stripe pays a new account out on a slower schedule. */
const REACH_DAYS = 30;

export interface PaymentPayoutLine {
  payoutId: string;
  /** The payout's own facts: when Stripe sent it and when the bank gets it. */
  sent: string;
  arrives: string | null;
  payoutStatus: PayoutStatus;
  /** The line inside it that is this payment's. */
  lineId: string;
  kind: PayoutLineKind;
  what: string;
  amount: number;
  at: string;
}

async function account(orgId: string): Promise<{ accountId: string; livemode: boolean } | null> {
  const { data, error } = await supabaseAdmin.from('org_payment_accounts').select('stripe_account_id, livemode').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return data ? { accountId: data.stripe_account_id as string, livemode: !!data.livemode } : null;
}

/** Every payout line of ours that arrived in some club-day windows, keyed by our payment. */
async function linesIn(orgId: string, windows: readonly { from: string; to: string }[], wanted: ReadonlySet<string>): Promise<Map<string, PaymentPayoutLine[]>> {
  const out = new Map<string, PaymentPayoutLine[]>();
  const acct = await account(orgId);
  if (!acct) return out;
  const seen = new Set<string>();
  // The windows never overlap (`reachOf` merges them), so they are read side by side.
  const reads = await Promise.all(windows.map(w => readPayouts({ orgId, accountId: acct.accountId, livemode: acct.livemode, from: w.from, to: w.to })));
  for (const read of reads) {
    for (const p of read.payouts) {
      for (const l of p.lines) {
        if (!l.paymentId || !wanted.has(l.paymentId) || seen.has(l.id)) continue;
        seen.add(l.id);
        const line: PaymentPayoutLine = {
          payoutId: p.id, sent: p.sent, arrives: p.arrives, payoutStatus: p.status,
          lineId: l.id, kind: l.kind, what: l.what, amount: l.amount, at: l.at,
        };
        out.set(l.paymentId, [...(out.get(l.paymentId) ?? []), line]);
      }
    }
  }
  for (const lines of out.values()) lines.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return out;
}

/** The last day a payout can carry money moved on `day`: `REACH_DAYS` on, never past today. */
const reachTo = (day: string, today: string) => [addCalendarDays(day, REACH_DAYS), today].sort()[0];

/** The payouts that can carry money moved on these days, overlapping reaches merged into one, so Stripe is read once for
 *  days close together. */
function reachOf(days: readonly string[], today: string): { from: string; to: string }[] {
  const out: { from: string; to: string }[] = [];
  for (const d of [...new Set(days)].filter(x => x <= today).sort()) {
    const to = reachTo(d, today);
    const last = out[out.length - 1];
    if (last && d <= last.to) { if (to > last.to) last.to = to; } else out.push({ from: d, to });
  }
  return out;
}

/** One payment's payout lines: from its own day, and from each refund's day (a refund leaves in a later payout). */
export async function payoutsOfPayment(orgId: string, paymentId: string, days: readonly string[]): Promise<PaymentPayoutLine[]> {
  return (await linesIn(orgId, reachOf(days, tournamentToday()), new Set([paymentId]))).get(paymentId) ?? [];
}

/** The export's two dates: the payout each payment itself went out in (its "payment" line), over the dates on screen. */
export async function payoutDatesOf(orgId: string, rows: readonly { id: string; day: string }[]): Promise<Map<string, { sent: string; arrives: string | null }>> {
  const out = new Map<string, { sent: string; arrives: string | null }>();
  if (!rows.length) return out;
  // One window over the dates on screen: from the first day to the last day's reach.
  const days = rows.map(r => r.day).sort();
  const window = { from: days[0], to: reachTo(days[days.length - 1], tournamentToday()) };
  const lines = await linesIn(orgId, [window], new Set(rows.map(r => r.id)));
  for (const [id, ls] of lines) {
    const own = ls.find(l => l.kind === 'payment');
    if (own) out.set(id, { sent: own.sent, arrives: own.arrives });
  }
  return out;
}
