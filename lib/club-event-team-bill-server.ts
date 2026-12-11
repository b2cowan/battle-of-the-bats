import 'server-only';
/**
 * A TEAM'S BILL FOR EVENT TICKETS — the club's reads (Board Ready Stage 5 Part 5 Session 3, part 2a; mig 628, 629; asks 67 to 75,
 * ruled 2026-12-11; drawing BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html tabs 1, 2, 5).
 *
 * A team's bill is a `club_event_payments` row with `team_name` (ruling 55: Part 4's event payment record, never an Allocation).
 * It is read here for three places: Allocations › Coming due (its own rows in the club bills' bands, by the club bills' own band
 * rule), the bill window those rows open, and Who's coming's Teams view. The press, Confirm received, belongs to the BILL, not
 * its list: the 90-day clean-up deletes the list and the bill stays (mig 629).
 *
 * ⚠ Never shown for a team: a hold or "held until" day (`held_until` is the far end of time by mig 628's trigger), and the names
 * on the list. Server only: supabaseAdmin bypasses row security, so every query is scoped by the caller's proved org.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { isUuid } from './utils';
import { comingDueBand, clubInstallmentDaysLate, clubInstallmentState, type ComingDueBand } from './club-money-figures';
import { howItCame } from './club-money-words';

type BillRow = {
  id: string; event_id: string | null; signup_id: string | null; ref: string; event_name: string; event_starts_on: string;
  rep_team_id: string | null; team_name: string; due_on: string; state: string; created_at: string;
  price_kind: 'one' | 'adult_child'; adult_count: number; child_count: number; adult_cents: number; child_cents: number;
  total_cents: number; tax_class: 'taxable' | 'exempt' | 'none'; tax_name: 'GST' | 'HST' | null; tax_rate_bp: number | null; tax_cents: number;
  how_to_pay: string | null; team_billed_by_name: string | null;
  team_sent_at: string | null; team_sent_on: string | null; team_sent_method: string | null; team_sent_reference: string | null;
  team_sent_by_name: string | null; paid_on: string | null; paid_method: string | null;
};
const BILL_COLUMNS = 'id, event_id, signup_id, ref, event_name, event_starts_on, rep_team_id, team_name, due_on, state, created_at, '
  + 'price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_class, tax_name, tax_rate_bp, tax_cents, '
  + 'how_to_pay, team_billed_by_name, team_sent_at, team_sent_on, team_sent_method, team_sent_reference, team_sent_by_name, paid_on, paid_method';

type MarkRow = { payment_id: string; id: string; act: 'received' | 'undone'; undoes_mark_id: string | null; received_on: string | null; method: string | null; reference: string | null; by_name: string; at: string };

/** One line of a bill: "14 adults", $40.00 each, $560.00 (cents). */
export type TeamBillLine = { kind: 'adult' | 'child' | 'person'; count: number; eachCents: number; amountCents: number };

export type TeamBill = {
  id: string; eventId: string | null; eventName: string; eventDay: string;
  teamId: string | null; teamName: string; ref: string;
  /** YYYY-MM-DD the bill is due (fixed when it was sent: ask 73). */
  dueOn: string;
  /** YYYY-MM-DD it was sent (made), and by whom. */
  billedOn: string; billedBy: string | null;
  lines: TeamBillLine[];
  totalCents: number;
  /** The tax INSIDE the total; 0 on an exempt or unregistered bill. */
  taxCents: number; taxName: 'GST' | 'HST' | null; taxRateBp: number | null;
  howToPay: string | null;
  /** What the team said when it pressed We've sent it (part 2b's press). */
  sent: { on: string; how: string | null; method: string; reference: string | null; byName: string | null } | null;
  /** The club's Confirm received that stands (none once undone). */
  received: { on: string; how: string | null; method: string | null; reference: string | null; byName: string } | null;
};

const lineOf = (m: BillRow): TeamBillLine[] => {
  if (m.price_kind === 'one') {
    const n = m.adult_count + m.child_count;
    return n > 0 ? [{ kind: 'person', count: n, eachCents: m.adult_cents, amountCents: n * m.adult_cents }] : [];
  }
  return [
    ...(m.adult_count > 0 ? [{ kind: 'adult' as const, count: m.adult_count, eachCents: m.adult_cents, amountCents: m.adult_count * m.adult_cents }] : []),
    ...(m.child_count > 0 ? [{ kind: 'child' as const, count: m.child_count, eachCents: m.child_cents, amountCents: m.child_count * m.child_cents }] : []),
  ];
};

/** The received mark that stands on each bill (a received mark no undone mark points at). */
async function standingReceipts(ids: readonly string[]): Promise<Map<string, MarkRow>> {
  const out = new Map<string, MarkRow>();
  if (!ids.length) return out;
  const { data, error } = await supabaseAdmin.from('club_event_payment_marks')
    .select('payment_id, id, act, undoes_mark_id, received_on, method, reference, by_name, at').in('payment_id', [...ids]).order('at');
  if (error) throw error;
  const rows = (data ?? []) as MarkRow[];
  const undone = new Set(rows.filter(r => r.act === 'undone' && r.undoes_mark_id).map(r => r.undoes_mark_id as string));
  for (const r of rows) if (r.act === 'received' && !undone.has(r.id)) out.set(r.payment_id, r);
  return out;
}

function shape(m: BillRow, mark: MarkRow | undefined): TeamBill {
  const paid = m.state === 'paid';
  return {
    id: m.id, eventId: m.event_id, eventName: m.event_name, eventDay: m.event_starts_on,
    teamId: m.rep_team_id, teamName: m.team_name, ref: m.ref, dueOn: m.due_on,
    billedOn: m.created_at, billedBy: m.team_billed_by_name,
    lines: lineOf(m), totalCents: m.total_cents,
    taxCents: m.tax_class === 'taxable' ? m.tax_cents : 0, taxName: m.tax_class === 'taxable' ? m.tax_name : null,
    taxRateBp: m.tax_class === 'taxable' ? m.tax_rate_bp : null,
    howToPay: m.how_to_pay,
    sent: m.team_sent_at && m.team_sent_on && m.team_sent_method ? {
      on: m.team_sent_on, how: howItCame(m.team_sent_method, m.team_sent_reference), method: m.team_sent_method,
      reference: m.team_sent_reference, byName: m.team_sent_by_name,
    } : null,
    received: paid && m.paid_on ? {
      on: m.paid_on, how: howItCame(m.paid_method, mark?.reference ?? null), method: m.paid_method,
      reference: mark?.reference ?? null, byName: mark?.by_name ?? '',
    } : null,
  };
}

/** A club's team bills: every bill of one event, or every bill still owed (Coming due). Only a team's bill, never a family's. */
export async function readTeamBills(orgId: string, opts: { eventId: string; teamId?: string } | { owed: true }): Promise<TeamBill[]> {
  const rows = await fetchAll<BillRow>((a, b) => {
    let q = supabaseAdmin.from('club_event_payments').select(BILL_COLUMNS).eq('org_id', orgId).not('team_name', 'is', null);
    q = 'eventId' in opts ? q.eq('event_id', opts.eventId) : q.eq('state', 'held');
    if ('teamId' in opts && opts.teamId) q = q.eq('rep_team_id', opts.teamId);
    return q.order('due_on').order('id').range(a, b);
  });
  const marks = await standingReceipts(rows.filter(r => r.state === 'paid').map(r => r.id));
  return rows.map(r => shape(r, marks.get(r.id)));
}

/** One team bill of this club, or null (a family's record, another club's, or no such id). */
export async function readTeamBill(orgId: string, paymentId: string): Promise<TeamBill | null> {
  if (!isUuid(paymentId)) return null;
  const { data, error } = await supabaseAdmin.from('club_event_payments').select(BILL_COLUMNS)
    .eq('org_id', orgId).eq('id', paymentId).not('team_name', 'is', null).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const m = data as unknown as BillRow;
  const marks = m.state === 'paid' ? await standingReceipts([m.id]) : new Map<string, MarkRow>();
  return shape(m, marks.get(m.id));
}

/** The facts the club bills' own band rule reads (a team bill is one payment, nothing credited: part 3 brings credits). */
export const billFacts = (b: TeamBill) => ({
  amount: b.totalCents / 100, credited: 0, dueDate: b.dueOn,
  paidAt: b.received ? b.received.on : null, sentAt: b.sent ? b.sent.on : null,
});

/** Where a team bill sits in Coming due: the club bills' bands (overdue, sent, due in 14 days), 'later', or null once received. */
export function teamBillBand(b: TeamBill, today: string): ComingDueBand | 'later' | null {
  const f = billFacts(b);
  return comingDueBand(f, today) ?? (clubInstallmentState(f, today) === 'upcoming' ? 'later' : null);
}

export const teamBillDaysLate = (b: TeamBill, today: string): number => clubInstallmentDaysLate(billFacts(b), today);
