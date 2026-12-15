import 'server-only';
/**
 * A TEAM'S BILL FOR EVENT TICKETS — the reads (Board Ready Stage 5 Part 5 Session 3, parts 2a, 2b, 3; mig 628, 629, 633, 638;
 * asks 67 to 81; drawings BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html and _S3P3_DRAWINGS.html).
 *
 * A team's bill is a `club_event_payments` row with `team_name` (ruling 55: Part 4's event payment record, never an Allocation).
 * Part 3 (mig 638) gives it versions (`club_event_team_bill_versions`; the row holds the version in force), credit notes on the
 * version in force (`club_event_credit_notes` with no refund), PAY LINES (`club_event_team_bill_pays`: every We've sent it and
 * Confirm received covers what was not yet covered, ask 76), refunds by hand (`club_event_refunds`, reason 'team_take_off') and
 * one take-off request at a time (`club_event_team_requests`). The money is worked here by the database's own rules
 * (`club_event_team_bill_money`, mig 638): owed = total − credited; paid = received less given back; uncovered = owed − (covered −
 * owed back), never below 0.
 *
 * ⚠ Never shown for a team: a hold or "held until" day (`held_until` is the far end of time by mig 628's trigger). The request's
 * names reach the two screens that already show the list (the coach's room, the club's bill window), never a document.
 * Server only: supabaseAdmin bypasses row security, so every query is scoped by the caller's proved org.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { paidEventsOpen } from './paid-events-open';
import { isUuid } from './utils';
import { readEventMoves } from './club-events-server';
import { movesAfterSend, teamMovePromised, type EventMove } from './club-event-move';
import { howItCame } from './club-money-words';
import { orgDayKey } from './timezone';
import { TEAM_BILL_WORDS as BW } from './club-event-team-bill-words';
import type { TeamBill, TeamBillLine, TeamBillNote, TeamBillPay, TeamBillRequest, TeamBillVersion } from './club-event-team-bill';
import type { RepAllocationInstallment, DuesPaymentMethod } from './types';
import type { SeasonClubBill } from './coach-club-bills';

export type { TeamBill, TeamBillLine } from './club-event-team-bill';

type BillRow = {
  id: string; event_id: string | null; signup_id: string | null; ref: string; event_name: string; event_starts_on: string;
  rep_team_id: string | null; team_name: string; due_on: string; state: string; created_at: string;
  price_kind: 'one' | 'adult_child'; adult_count: number; child_count: number; adult_cents: number; child_cents: number;
  total_cents: number; tax_class: 'taxable' | 'exempt' | 'none'; tax_name: 'GST' | 'HST' | null; tax_rate_bp: number | null; tax_cents: number;
  how_to_pay: string | null; team_billed_by_name: string | null; paid_on: string | null; paid_method: string | null;
  team_version: number | null; team_reissued_on: string | null; refund_policy: string | null; refund_fixed_line: string | null;
  ended_at: string | null; ended_by: string | null;
};
const BILL_COLUMNS = 'id, event_id, signup_id, ref, event_name, event_starts_on, rep_team_id, team_name, due_on, state, created_at, '
  + 'price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_class, tax_name, tax_rate_bp, tax_cents, '
  + 'how_to_pay, team_billed_by_name, paid_on, paid_method, team_version, team_reissued_on, refund_policy, refund_fixed_line, ended_at, ended_by';

type PayRow = {
  id: string; payment_id: string; amount_cents: number; back_cents: number; created_at: string;
  sent_at: string | null; sent_on: string | null; sent_method: string | null; sent_reference: string | null; sent_by: string | null; sent_by_name: string | null;
  received_on: string | null; received_method: string | null; received_reference: string | null; received_by_name: string | null;
  carried_by_program_year_id: string | null;
};
type VersionRow = {
  payment_id: string; version: number; issued_on: string; change: 'first' | 'add' | 'lower' | 'cancel' | 'again'; adult_count: number; child_count: number;
  total_cents: number; tax_cents: number; added_adults: number; added_children: number; off_adults: number; off_children: number; by_name: string | null;
};
type NoteRow = {
  id: string; payment_id: string; seq: number; number: string; issued_on: string; amount_cents: number; tax_cents: number; team_version: number | null;
  team_off_adults: number; team_off_children: number; team_left_cents: number | null; stands_paid_cents: number; cancelled_at: string | null; team_cancel: boolean;
};
type RefundRow = { payment_id: string; amount_cents: number; status: string; refunded_on: string | null };
type RequestRow = {
  id: string; payment_id: string; signup_id: string; state: string; whole: boolean; asked_at: string; asked_by_name: string;
  answered_at: string | null; answered_by_name: string | null; off_adults: number | null; off_children: number | null;
  lowered_cents: number | null; credit_note_id: string | null; club_event_signups: { team_changed_at: string | null } | null;
};

const lineOf = (m: Pick<BillRow, 'price_kind' | 'adult_count' | 'child_count' | 'adult_cents' | 'child_cents'>): TeamBillLine[] => {
  if (m.price_kind === 'one') {
    const n = m.adult_count + m.child_count;
    return n > 0 ? [{ kind: 'person', count: n, eachCents: m.adult_cents, amountCents: n * m.adult_cents }] : [];
  }
  return [
    ...(m.adult_count > 0 ? [{ kind: 'adult' as const, count: m.adult_count, eachCents: m.adult_cents, amountCents: m.adult_count * m.adult_cents }] : []),
    ...(m.child_count > 0 ? [{ kind: 'child' as const, count: m.child_count, eachCents: m.child_cents, amountCents: m.child_count * m.child_cents }] : []),
  ];
};

/** What part 3 keeps beside each bill, read once for many bills. */
type Beside = {
  pays: Map<string, PayRow[]>; versions: Map<string, VersionRow[]>; notes: Map<string, NoteRow[]>;
  refunds: Map<string, RefundRow[]>; requests: Map<string, TeamBillRequest>;
  /** Part 4, part 5 (migs 641, 648): each event's Move presses with their ticks; each list's send (a move after it opens take-offs). */
  moves: Map<string, EventMove[]>;
  sentAt: Map<string, string | null>;
};

const group = <T extends { payment_id: string }>(rows: T[]): Map<string, T[]> => {
  const out = new Map<string, T[]>();
  for (const r of rows) (out.get(r.payment_id) ?? out.set(r.payment_id, []).get(r.payment_id)!).push(r);
  return out;
};

async function readBeside(rows: readonly Pick<BillRow, 'id' | 'event_id' | 'signup_id'>[]): Promise<Beside> {
  const ids = rows.map(r => r.id);
  if (!ids.length) return { pays: new Map(), versions: new Map(), notes: new Map(), refunds: new Map(), requests: new Map(), moves: new Map(), sentAt: new Map() };
  const list = [...ids];
  const events = [...new Set(rows.map(r => r.event_id).filter((x): x is string => !!x))];
  const [pays, versions, notes, refunds, requests, moves, sends] = await Promise.all([
    fetchAllIn<PayRow>(list, (c, a, b) => supabaseAdmin.from('club_event_team_bill_pays')
      .select('id, payment_id, amount_cents, back_cents, created_at, sent_at, sent_on, sent_method, sent_reference, sent_by, sent_by_name, received_on, received_method, received_reference, received_by_name, carried_by_program_year_id')
      .in('payment_id', c).order('created_at').order('id').range(a, b)),
    fetchAllIn<VersionRow>(list, (c, a, b) => supabaseAdmin.from('club_event_team_bill_versions')
      .select('payment_id, version, issued_on, change, adult_count, child_count, total_cents, tax_cents, added_adults, added_children, off_adults, off_children, by_name')
      .in('payment_id', c).order('version').range(a, b)),
    fetchAllIn<NoteRow>(list, (c, a, b) => supabaseAdmin.from('club_event_credit_notes')
      .select('id, payment_id, seq, number, issued_on, amount_cents, tax_cents, team_version, team_off_adults, team_off_children, team_left_cents, stands_paid_cents, cancelled_at, team_cancel')
      .in('payment_id', c).is('refund_id', null).order('seq').range(a, b)),
    fetchAllIn<RefundRow>(list, (c, a, b) => supabaseAdmin.from('club_event_refunds').select('payment_id, amount_cents, status, refunded_on')
      .in('payment_id', c).eq('reason', 'team_take_off').in('status', ['by_hand', 'succeeded']).order('id').range(a, b)),
    fetchAllIn<RequestRow>(list, (c, a, b) => supabaseAdmin.from('club_event_team_requests')
      .select('id, payment_id, signup_id, state, whole, asked_at, asked_by_name, answered_at, answered_by_name, off_adults, off_children, lowered_cents, credit_note_id, club_event_signups ( team_changed_at )')
      .in('payment_id', c).in('state', ['open', 'yes', 'no']).order('asked_at', { ascending: false }).range(a, b)),
    readEventMoves(events),
    // The list's send, through the bill's own row (the sign-up rows have their one door, mig 586's guard).
    fetchAllIn<{ signup_id: string; club_event_signups: { sent_at: string | null } | null }>(ids, (c, a, b) => supabaseAdmin.from('club_event_payments')
      .select('signup_id, club_event_signups!signup_id ( sent_at )').in('id', c).not('signup_id', 'is', null).order('id').range(a, b)),
  ]);
  const sentAt = new Map(sends.map(r => [r.signup_id, r.club_event_signups?.sent_at ?? null]));
  const noteNumber = new Map(notes.map(n => [n.id, n.number]));
  // The open request, else the last one answered — only until the list next changes (a later Send the changes replaces it).
  const latest = new Map<string, RequestRow>();
  for (const r of requests) {
    if (r.state === 'open') { latest.set(r.payment_id, r); continue; }
    if (latest.has(r.payment_id)) continue;
    const changed = r.club_event_signups?.team_changed_at ?? null;
    if (r.answered_at && (!changed || r.answered_at >= changed)) latest.set(r.payment_id, r);
  }
  const shown = [...latest.values()];
  const people = await fetchAllIn<{ request_id: string; first_name: string; last_name: string; is_child: boolean; position: number; coming: boolean; taken_off_at: string | null }>(
    shown.map(r => r.id), (c, a, b) => supabaseAdmin.from('club_event_signup_people')
      .select('request_id, first_name, last_name, is_child, position, coming, taken_off_at').in('request_id', c).order('position').range(a, b));
  const out = new Map<string, TeamBillRequest>();
  for (const r of shown) {
    // An open request is the names still on it, as the club's answer counts them (a name the club took off meanwhile has left it).
    const mine = people.filter(p => p.request_id === r.id && (r.state !== 'open' || (p.coming && !p.taken_off_at)));
    const adults = r.state === 'open' ? mine.filter(p => !p.is_child).length : r.off_adults ?? 0;
    const children = r.state === 'open' ? mine.filter(p => p.is_child).length : r.off_children ?? 0;
    out.set(r.payment_id, {
      id: r.id, state: r.state as TeamBillRequest['state'], whole: r.whole, askedAt: r.asked_at, askedBy: r.asked_by_name,
      answeredAt: r.answered_at, answeredBy: r.answered_by_name,
      names: mine.map(p => `${p.first_name} ${p.last_name}`.trim()),
      adults, children, loweredCents: r.lowered_cents ?? 0, // an open request's: set where the bill is shaped (it needs the prices)
      creditNumber: r.credit_note_id ? noteNumber.get(r.credit_note_id) ?? null : null,
    });
  }
  return { pays: group(pays), versions: group(versions), notes: group(notes), refunds: group(refunds), requests: out, moves, sentAt };
}

const sentOf = (p: PayRow) => p.sent_on
  ? { on: p.sent_on, how: howItCame(p.sent_method, p.sent_reference), method: p.sent_method, reference: p.sent_reference, byName: p.sent_by_name }
  : null;
const receivedOf = (p: PayRow) => p.received_on
  ? { on: p.received_on, how: howItCame(p.received_method, p.received_reference), method: p.received_method, reference: p.received_reference, byName: p.received_by_name }
  : null;

function shape(m: BillRow, x: Beside): TeamBill {
  const pays = x.pays.get(m.id) ?? [];
  const version = m.team_version ?? 1;
  const everyNote = x.notes.get(m.id) ?? [];
  const allNotes = everyNote.filter(n => !n.cancelled_at);
  const credited = allNotes.filter(n => n.team_version === version).reduce((s, n) => s + n.amount_cents, 0);
  const owed = Math.max(m.total_cents - credited, 0);
  const covered = pays.reduce((s, p) => s + p.amount_cents - p.back_cents, 0);
  const paid = pays.filter(p => p.received_on).reduce((s, p) => s + p.amount_cents - p.back_cents, 0);
  const waiting = pays.filter(p => !p.received_on).reduce((s, p) => s + p.amount_cents, 0);
  const refunds = x.refunds.get(m.id) ?? [];
  const backOwed = refunds.filter(r => r.status === 'by_hand').reduce((s, r) => s + r.amount_cents, 0);
  const backGiven = refunds.filter(r => r.status === 'succeeded').reduce((s, r) => s + r.amount_cents, 0);
  const uncovered = Math.max(owed - (covered - backOwed), 0);
  const lastWaiting = [...pays].reverse().find(p => !p.received_on && p.sent_on);
  const lastReceived = [...pays].reverse().find(p => p.received_on);
  return {
    id: m.id, eventId: m.event_id, eventName: m.event_name, eventDay: m.event_starts_on,
    teamId: m.rep_team_id, teamName: m.team_name, ref: m.ref, dueOn: m.due_on,
    billedOn: m.created_at, billedBy: m.team_billed_by_name,
    lines: lineOf(m), totalCents: m.total_cents,
    taxCents: m.tax_class === 'taxable' ? m.tax_cents : 0, taxName: m.tax_class === 'taxable' ? m.tax_name : null,
    taxRateBp: m.tax_class === 'taxable' ? m.tax_rate_bp : null,
    howToPay: m.how_to_pay,
    policy: m.refund_policy?.trim() || null,
    nextNoteNumber: m.tax_class === 'taxable' ? `${m.ref}-C${everyNote.reduce((n, x) => Math.max(n, x.seq), 0) + 1}` : null,
    version, reissuedOn: m.team_reissued_on,
    versions: (x.versions.get(m.id) ?? []).map((v): TeamBillVersion => ({
      version: v.version, issuedOn: v.issued_on, change: v.change, totalCents: v.total_cents, taxCents: v.tax_cents,
      adults: v.adult_count, children: v.child_count, addedAdults: v.added_adults, addedChildren: v.added_children,
      offAdults: v.off_adults, offChildren: v.off_children, byName: v.by_name,
    })),
    creditedCents: credited,
    notes: allNotes.map((n): TeamBillNote => ({
      id: n.id, number: n.number, issuedOn: n.issued_on, amountCents: n.amount_cents, taxCents: n.tax_cents,
      offAdults: n.team_off_adults, offChildren: n.team_off_children, version: n.team_version ?? 1,
      leftCents: n.team_left_cents ?? 0, paidCents: n.stands_paid_cents, cancel: n.team_cancel === true,
    })),
    pays: pays.map((p): TeamBillPay => ({ id: p.id, amountCents: p.amount_cents, backCents: p.back_cents, sent: sentOf(p), received: receivedOf(p) })),
    owedCents: owed, paidCents: paid, waitingCents: waiting, uncoveredCents: uncovered, backOwedCents: backOwed, backGivenCents: backGiven,
    sent: lastWaiting ? { ...sentOf(lastWaiting)!, amountCents: lastWaiting.amount_cents, payId: lastWaiting.id } : null,
    received: lastReceived ? { ...receivedOf(lastReceived)!, byName: lastReceived.received_by_name ?? '', amountCents: lastReceived.amount_cents } : null,
    paidOff: uncovered === 0 && waiting === 0 && paid - backOwed > 0,
    request: requestOf(x.requests.get(m.id), m, owed),
    cancelledOn: m.state === 'ended' && m.ended_by === 'club' && m.ended_at ? orgDayKey(m.ended_at) : null,
    backGivenOn: refunds.filter(r => r.status === 'succeeded' && r.refunded_on).map(r => r.refunded_on!).sort().pop() ?? null,
    // A Move press after the list was sent (club_event_team_after_move's rule, so the coach's room and the club's answer agree): the
    // team can ask to take people off until the new day (ruling 4B-2), and the club can't say no only when a move promised it
    // (mig 648's club_event_team_move_promised: a ticked move, or the bill's old "cancels or moves" line).
    moved: (() => {
      const sent = m.signup_id ? x.sentAt.get(m.signup_id) ?? null : null;
      const all = (m.event_id ? x.moves.get(m.event_id) : undefined) ?? [];
      const after = movesAfterSend(all, sent);
      return after.length && m.state !== 'ended'
        ? { moves: after, promised: teamMovePromised(all, sent, { line: m.refund_fixed_line }) } : null;
    })(),
  };
}

/** An open request lowers the bill by what its names cost, never below nothing: the club's answer window's figure and the
 *  database's ES070 check (mig 638, club_event_team_request_answer). An answered one keeps what it did. */
function requestOf(q: TeamBillRequest | undefined, m: Pick<BillRow, 'adult_cents' | 'child_cents'>, owed: number): TeamBillRequest | null {
  if (!q) return null;
  return q.state === 'open' ? { ...q, loweredCents: Math.min(q.adults * m.adult_cents + q.children * m.child_cents, owed) } : q;
}

async function shapeAll(rows: BillRow[]): Promise<TeamBill[]> {
  const beside = await readBeside(rows);
  return rows.map(r => shape(r, beside));
}

/** A club's team bills: every bill of one event, or every bill still owed (Coming due). Only a team's bill, never a family's. */
export async function readTeamBills(orgId: string, opts: { eventId: string; teamId?: string } | { owed: true }): Promise<TeamBill[]> {
  const rows = await fetchAll<BillRow>((a, b) => {
    let q = supabaseAdmin.from('club_event_payments').select(BILL_COLUMNS).eq('org_id', orgId).not('team_name', 'is', null);
    q = 'eventId' in opts ? q.eq('event_id', opts.eventId) : q.eq('state', 'held');
    if ('teamId' in opts && opts.teamId) q = q.eq('rep_team_id', opts.teamId);
    return q.order('due_on').order('id').range(a, b);
  });
  return shapeAll(rows);
}

/** One team bill of this club, or null (a family's record, another club's, or no such id). */
export async function readTeamBill(orgId: string, paymentId: string): Promise<TeamBill | null> {
  if (!isUuid(paymentId)) return null;
  const { data, error } = await supabaseAdmin.from('club_event_payments').select(BILL_COLUMNS)
    .eq('org_id', orgId).eq('id', paymentId).not('team_name', 'is', null).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return (await shapeAll([data as unknown as BillRow]))[0];
}

// The facts a bill asks, its bands and its Coming due rows are pure, so they live in ./club-event-team-bill-parts (a test loads them).
export { billFacts, billFactList, teamBillBand, teamBillParts, teamBillDaysLate } from './club-event-team-bill-parts';

// ══ THE TEAM'S SIDE (part 2b, mig 633; part 3, mig 638) ═══════════════════════════════════════════════════════════════════
// A team's bill is shaped as a club bill (`SeasonClubBill`, with `eventBill` as its kind marker) so every team money figure counts
// it through the one club-bill reader (`lib/coach-club-bills.ts`) and the one set of rules (`lib/club-money-figures.ts`).
// ⚖ Part 3 (F3, ruling 76): its payments are its PAY LINES, each a decided, visible line (what the team sent, what the club
// confirmed), plus one line for what is still left to send — never a hidden second installment. Each pay line is carried by the
// season running when it left the team (mig 638, per line); the line still to send belongs to the bill's season. Money the club
// gave back by hand reads as credited off the line it came from, and a credit note as credited off what is left to send, so
// billed − credited − collected holds in every state. ⚠ The team's figures read the BILL, never its `club_event_team_bill` lines
// in the team's book (/accounting 2a): one dollar, counted once.

type TeamSideRow = BillRow & {
  team_program_year_id: string | null;
  team_budget_category_id: string | null; team_budget_item_id: string | null;
  budget_items: { name: string } | null; budget_categories: { name: string } | null;
};
const TEAM_SIDE_COLUMNS = `${BILL_COLUMNS}, team_program_year_id, team_budget_category_id, team_budget_item_id, `
  + 'budget_items!team_budget_item_id ( name ), budget_categories!team_budget_category_id ( name )';
/** What the team's figures count: a bill owed or received, and (Part 4, mig 641) one the club's cancel ended — its credit note
 *  takes it to $0.00, and what the team sent stays counted until the club gives it back (a team bill is never released). */
const COUNTED_STATES = ['held', 'paid', 'ended'];
/** The bills a payables lane lists: owed or received, never a cancelled one (nothing is due on it). */
const DUE_STATES = ['held', 'paid'];

type Installment = RepAllocationInstallment & { carriedByProgramYearId: string | null };

/** The bill's payment lines, in the installment shape every club-bill rule reads. */
function installmentsOf(m: TeamSideRow, b: TeamBill, pays: readonly PayRow[]): Installment[] {
  // What the lines still hold (given back comes off), and what is owed back but not yet given (it still counts as held).
  const held = pays.reduce((s, p) => s + p.amount_cents - p.back_cents, 0) - b.backOwedCents;
  const lines: Installment[] = pays.map((p, i) => ({
    id: p.id, splitId: m.id, installmentNumber: i + 1, amount: p.amount_cents / 100, dueDate: m.due_on,
    paidAt: p.received_on, paidBy: null, accountingEntryId: null, reminderSentAt: null, createdAt: p.created_at,
    sentOn: p.sent_on, sentMethod: p.sent_method as DuesPaymentMethod | null, sentReference: p.sent_reference, sentBy: p.sent_by, sentAt: p.sent_at,
    paidOn: p.received_on, paidMethod: p.received_method as DuesPaymentMethod | null, paidReference: p.received_reference,
    undoneAt: null, undoneBy: null, undoneReason: null, credited: p.back_cents / 100,
    carriedByProgramYearId: p.carried_by_program_year_id,
  }));
  // The line still to send, before the credit notes: so its due (rest less credited) is exactly the bill's uncovered, in every
  // state, a bill raised after money was given back included.
  const rest = Math.max(m.total_cents - held, 0);
  // A bill the cancel took to $0.00 with nothing sent has no line: a $0 stand-in reads as due, then overdue (review 12-13).
  if (rest > 0 || (lines.length === 0 && m.state !== 'ended')) {
    lines.push({
      id: m.id, splitId: m.id, installmentNumber: lines.length + 1, amount: rest / 100, dueDate: m.due_on,
      paidAt: null, paidBy: null, accountingEntryId: null, reminderSentAt: null, createdAt: m.created_at,
      sentOn: null, sentMethod: null, sentReference: null, sentBy: null, sentAt: null, paidOn: null, paidMethod: null, paidReference: null,
      undoneAt: null, undoneBy: null, undoneReason: null, credited: Math.min(rest, b.creditedCents) / 100,
      carriedByProgramYearId: null,
    });
  }
  return lines;
}

function asClubBill(m: TeamSideRow, b: TeamBill, installments: Installment[], count: number, carriedOnly: boolean): SeasonClubBill {
  return {
    id: m.id, allocationId: '', allocationDescription: BW.club.what(m.event_name),
    teamId: m.rep_team_id ?? '', programYearId: m.team_program_year_id ?? '',
    amount: m.total_cents / 100, splitMethod: 'event', splitValue: m.total_cents / 100, paymentSchedule: 'single', notes: null,
    budgetCategoryId: m.team_budget_category_id, budgetItemId: m.team_budget_item_id,
    budgetCategoryName: m.budget_categories?.name ?? null, budgetItemName: m.budget_items?.name ?? null,
    installments: installments.map(({ carriedByProgramYearId: _c, ...i }) => i), installmentCount: count, carriedOnly,
    eventBill: b,
  };
}

async function teamSideRows(teamId: string, narrow: (q: any) => any, extra = ''): Promise<{ rows: (TeamSideRow & Record<string, any>)[]; beside: Beside; bills: Map<string, TeamBill> }> {
  // Only while paid events are open, as every club-side read of these bills and the bill's own door (part 2b review).
  if (!paidEventsOpen() || !isUuid(teamId)) return { rows: [], beside: await readBeside([]), bills: new Map() };
  const rows = await fetchAll<TeamSideRow & Record<string, any>>((a, b) => narrow(supabaseAdmin.from('club_event_payments')
    .select(`${TEAM_SIDE_COLUMNS}${extra}`).eq('rep_team_id', teamId).not('team_name', 'is', null))
    .order('due_on').order('id').range(a, b));
  const beside = await readBeside(rows);
  return { rows, beside, bills: new Map(rows.map(r => [r.id, shape(r, beside)])) };
}

/** Each bill whole, every payment line read (every reader but the season's own). */
function wholeBills(rows: TeamSideRow[], beside: Beside, bills: Map<string, TeamBill>): SeasonClubBill[] {
  return rows.map(m => {
    const lines = installmentsOf(m, bills.get(m.id)!, beside.pays.get(m.id) ?? []);
    return asClubBill(m, bills.get(m.id)!, lines, lines.length, false);
  });
}

/**
 * THE SEASON'S HALF OF THE ONE CLUB-BILL READER (`getSeasonClubBills`): the team's bills made on this season — each payment line
 * by `seasonReadsClubInstallment` (money still the team's belongs to the bill's season; a line that left the team, to the season
 * that carried it) — and every bill of another season one of whose lines this season carries (`carriedOnly`).
 */
export async function teamBillsForSeason(
  teamId: string, seasonId: string,
  seasonReads: (i: RepAllocationInstallment & { carriedByProgramYearId: string | null }, billSeason: string, season: string) => boolean,
): Promise<SeasonClubBill[]> {
  if (!isUuid(seasonId) || !paidEventsOpen() || !isUuid(teamId)) return [];
  const carried = await fetchAll<{ payment_id: string }>((a, b) => supabaseAdmin.from('club_event_team_bill_pays').select('payment_id')
    .eq('carried_by_program_year_id', seasonId).order('id').range(a, b));
  const otherIds = [...new Set(carried.map(c => c.payment_id))];
  const { rows, beside, bills } = await teamSideRows(teamId, q => {
    const counted = q.in('state', COUNTED_STATES);
    return otherIds.length ? counted.or(`team_program_year_id.eq.${seasonId},id.in.(${otherIds.join(',')})`) : counted.eq('team_program_year_id', seasonId);
  });
  return rows.map(m => {
    const lines = installmentsOf(m, bills.get(m.id)!, beside.pays.get(m.id) ?? []);
    if (m.team_program_year_id === seasonId) {
      return asClubBill(m, bills.get(m.id)!, lines.filter(i => seasonReads(i, seasonId, seasonId)), lines.length, false);
    }
    return asClubBill(m, bills.get(m.id)!, lines.filter(i => i.carriedByProgramYearId === seasonId), lines.length, true);
  });
}

/** The Club tab's own list and Cash on hand's "this season's bills" questions: every bill made on this season, its lines whole. */
export async function teamBillsMadeOn(teamId: string, seasonId: string): Promise<SeasonClubBill[]> {
  if (!isUuid(seasonId)) return [];
  const { rows, beside, bills } = await teamSideRows(teamId, q => q.in('state', COUNTED_STATES).eq('team_program_year_id', seasonId));
  return wholeBills(rows, beside, bills);
}

/** The Club tab's earlier bills (Ask 8b): a bill made on an EARLIER season with money still to send, with its season's name. No
 *  year parameter: the read is "still owed". */
export async function teamBillsStillOwedFromEarlier(teamId: string, workingSeasonId: string): Promise<(SeasonClubBill & { season: { id: string; name: string } })[]> {
  if (!isUuid(workingSeasonId)) return [];
  const { rows, beside, bills } = await teamSideRows(teamId, q => q.eq('state', 'held')
    .not('team_program_year_id', 'is', null).neq('team_program_year_id', workingSeasonId), ', rep_program_years!team_program_year_id ( id, name )');
  return rows.filter(m => bills.get(m.id)!.uncoveredCents > 0).map(m => {
    const lines = installmentsOf(m, bills.get(m.id)!, beside.pays.get(m.id) ?? []);
    return {
      ...asClubBill(m, bills.get(m.id)!, lines, lines.length, false),
      season: { id: m.rep_program_years?.id ?? m.team_program_year_id ?? '', name: m.rep_program_years?.name ?? '' },
    };
  });
}

/** A team's bills due by a day, any season (the coach Overview's payables lane asks it of the club's own bills): money still to
 *  send, or — `includePaid` — every bill owed or received. */
export async function teamBillsDueBy(teamId: string, lastDay: string, includePaid: boolean): Promise<SeasonClubBill[]> {
  const { rows, beside, bills } = await teamSideRows(teamId, q => {
    // A bill still waiting for a season is on no Club tab yet, so it isn't on this lane either (its link would open nothing).
    const due = q.lte('due_on', lastDay).not('team_program_year_id', 'is', null);
    return includePaid ? due.in('state', DUE_STATES) : due.eq('state', 'held');
  });
  const keep = includePaid ? rows : rows.filter(m => bills.get(m.id)!.uncoveredCents > 0);
  return wholeBills(keep, beside, bills);
}
