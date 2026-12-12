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
import { paidEventsOpen } from './paid-events-open';
import { isUuid } from './utils';
import { comingDueBand, clubInstallmentDaysLate, clubInstallmentState, type ComingDueBand } from './club-money-figures';
import { howItCame } from './club-money-words';
import { TEAM_BILL_WORDS as BW } from './club-event-team-bill-words';
import type { TeamBill, TeamBillLine } from './club-event-team-bill';
import type { RepAllocationInstallment, DuesPaymentMethod } from './types';
import type { SeasonClubBill } from './coach-club-bills';

export type { TeamBill, TeamBillLine } from './club-event-team-bill';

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
    // How is optional (mig 633): a press with no method is still sent, its how "not recorded".
    sent: m.team_sent_at && m.team_sent_on ? {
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
  paidAt: b.received ? b.received.on : null, sentAt: b.sent ? b.sent.on : null, sentOn: b.sent?.on ?? null,
});

/** Where a team bill sits in Coming due: the club bills' bands (overdue, sent, due in 14 days), 'later', or null once received. */
export function teamBillBand(b: TeamBill, today: string): ComingDueBand | 'later' | null {
  const f = billFacts(b);
  return comingDueBand(f, today) ?? (clubInstallmentState(f, today) === 'upcoming' ? 'later' : null);
}

export const teamBillDaysLate = (b: TeamBill, today: string): number => clubInstallmentDaysLate(billFacts(b), today);

// ══ THE TEAM'S SIDE (part 2b, mig 633) ════════════════════════════════════════════════════════════════════════════════════
// A team's bill is ONE BILL OF ONE PAYMENT on the team's side: shaped as a club bill (`SeasonClubBill`, with `eventBill` as its
// kind marker) so every team money figure counts it through the one club-bill reader (`lib/coach-club-bills.ts`) and the one
// set of rules (`lib/club-money-figures.ts`). The bill is made on `team_program_year_id`; its payment is carried by
// `team_carried_by_program_year_id` (mig 318's rule, the same trigger shape). ⚠ The team's figures read the BILL, never its
// `club_event_team_bill` line in the team's book (/accounting 2a): one dollar, counted once.

type TeamSideRow = BillRow & {
  team_program_year_id: string | null; team_carried_by_program_year_id: string | null;
  team_budget_category_id: string | null; team_budget_item_id: string | null; team_sent_by: string | null;
  budget_items: { name: string } | null; budget_categories: { name: string } | null;
};
const TEAM_SIDE_COLUMNS = `${BILL_COLUMNS}, team_program_year_id, team_carried_by_program_year_id, team_budget_category_id, team_budget_item_id, team_sent_by, `
  + 'budget_items!team_budget_item_id ( name ), budget_categories!team_budget_category_id ( name )';
/** What the team's figures count: a bill owed or received. An ended one is part 4's (a cancel's refund), and a team bill is never
 *  released (its hold is the far end of time). */
const COUNTED_STATES = ['held', 'paid'];

/** The bill's one payment, in the installment shape every club-bill rule reads. Nothing credited until part 3. */
function asInstallment(m: TeamSideRow, mark: MarkRow | undefined): RepAllocationInstallment {
  const paid = m.state === 'paid' && !!m.paid_on;
  return {
    id: m.id, splitId: m.id, installmentNumber: 1, amount: m.total_cents / 100, dueDate: m.due_on,
    paidAt: paid ? (mark?.at ?? m.paid_on) : null, paidBy: null, accountingEntryId: null, reminderSentAt: null, createdAt: m.created_at,
    sentOn: m.team_sent_on, sentMethod: m.team_sent_method as DuesPaymentMethod | null, sentReference: m.team_sent_reference,
    sentBy: m.team_sent_by, sentAt: m.team_sent_at,
    paidOn: paid ? m.paid_on : null, paidMethod: paid ? m.paid_method as DuesPaymentMethod | null : null,
    paidReference: paid ? mark?.reference ?? null : null,
    undoneAt: null, undoneBy: null, undoneReason: null, credited: 0,
  };
}

function asClubBill(m: TeamSideRow, mark: MarkRow | undefined, read: boolean, carriedOnly: boolean): SeasonClubBill {
  return {
    id: m.id, allocationId: '', allocationDescription: BW.club.what(m.event_name),
    teamId: m.rep_team_id ?? '', programYearId: m.team_program_year_id ?? '',
    amount: m.total_cents / 100, splitMethod: 'event', splitValue: m.total_cents / 100, paymentSchedule: 'single', notes: null,
    budgetCategoryId: m.team_budget_category_id, budgetItemId: m.team_budget_item_id,
    budgetCategoryName: m.budget_categories?.name ?? null, budgetItemName: m.budget_items?.name ?? null,
    installments: read ? [asInstallment(m, mark)] : [], installmentCount: 1, carriedOnly,
    eventBill: shape(m, mark),
  };
}

/** Each bill whole: made on the season asked about, its payment read with it (every reader but the season's own). */
const wholeBills = (rows: TeamSideRow[], marks: Map<string, MarkRow>): SeasonClubBill[] =>
  rows.map(m => asClubBill(m, marks.get(m.id), true, false));

async function teamSideRows(teamId: string, narrow: (q: any) => any, extra = ''): Promise<{ rows: (TeamSideRow & Record<string, any>)[]; marks: Map<string, MarkRow> }> {
  // Only while paid events are open, as every club-side read of these bills and the bill's own door (part 2b review).
  if (!paidEventsOpen() || !isUuid(teamId)) return { rows: [], marks: new Map() };
  const rows = await fetchAll<TeamSideRow & Record<string, any>>((a, b) => narrow(supabaseAdmin.from('club_event_payments')
    .select(`${TEAM_SIDE_COLUMNS}${extra}`).eq('rep_team_id', teamId).not('team_name', 'is', null))
    .order('due_on').order('id').range(a, b));
  const marks = await standingReceipts(rows.filter(r => r.state === 'paid').map(r => r.id));
  return { rows, marks };
}

/**
 * THE SEASON'S HALF OF THE ONE CLUB-BILL READER (`getSeasonClubBills`): the team's bills made on this season — with their payment
 * only while it is still the team's or was carried by this season — and every bill of another season whose payment this season
 * carries (`carriedOnly`), by `seasonReadsClubInstallment`, the rule an allocation's installment is read by.
 */
export async function teamBillsForSeason(
  teamId: string, seasonId: string,
  seasonReads: (i: RepAllocationInstallment & { carriedByProgramYearId: string | null }, billSeason: string, season: string) => boolean,
): Promise<SeasonClubBill[]> {
  if (!isUuid(seasonId)) return [];
  const { rows, marks } = await teamSideRows(teamId, q => q.in('state', COUNTED_STATES)
    .or(`team_program_year_id.eq.${seasonId},team_carried_by_program_year_id.eq.${seasonId}`));
  return rows.map(m => {
    const mark = marks.get(m.id);
    if (m.team_program_year_id === seasonId) {
      const read = seasonReads({ ...asInstallment(m, mark), carriedByProgramYearId: m.team_carried_by_program_year_id }, seasonId, seasonId);
      return asClubBill(m, mark, read, false);
    }
    return asClubBill(m, mark, true, true);
  });
}

/** The Club tab's own list and Cash on hand's "this season's bills" questions: every bill made on this season, its payment whole. */
export async function teamBillsMadeOn(teamId: string, seasonId: string): Promise<SeasonClubBill[]> {
  if (!isUuid(seasonId)) return [];
  const { rows, marks } = await teamSideRows(teamId, q => q.in('state', COUNTED_STATES).eq('team_program_year_id', seasonId));
  return wholeBills(rows, marks);
}

/** The Club tab's earlier bills (Ask 8b): a bill made on an EARLIER season whose money is still the team's, with its season's
 *  name. No year parameter: the read is "still owed". */
export async function teamBillsStillOwedFromEarlier(teamId: string, workingSeasonId: string): Promise<(SeasonClubBill & { season: { id: string; name: string } })[]> {
  if (!isUuid(workingSeasonId)) return [];
  const { rows, marks } = await teamSideRows(teamId, q => q.eq('state', 'held').is('team_sent_at', null)
    .not('team_program_year_id', 'is', null).neq('team_program_year_id', workingSeasonId), ', rep_program_years!team_program_year_id ( id, name )');
  return rows.map(m => ({
    ...asClubBill(m, marks.get(m.id), true, false),
    season: { id: m.rep_program_years?.id ?? m.team_program_year_id ?? '', name: m.rep_program_years?.name ?? '' },
  }));
}

/** A team's bills due by a day, any season (the coach Overview's payables lane asks it of the club's own bills): still owed and not
 *  yet said sent, or — `includePaid` — every bill owed or received. */
export async function teamBillsDueBy(teamId: string, lastDay: string, includePaid: boolean): Promise<SeasonClubBill[]> {
  const { rows, marks } = await teamSideRows(teamId, q => {
    // A bill still waiting for a season is on no Club tab yet, so it isn't on this lane either (its link would open nothing).
    const due = q.lte('due_on', lastDay).not('team_program_year_id', 'is', null);
    return includePaid ? due.in('state', COUNTED_STATES) : due.eq('state', 'held').is('team_sent_at', null);
  });
  return wholeBills(rows, marks);
}

