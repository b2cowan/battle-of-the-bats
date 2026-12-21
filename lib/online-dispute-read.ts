import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { disputeAnswerer } from './online-payment-landing';
import { clubPublicContact } from './club-email-context';
import { childList } from './league-pay-words';
import { currentDispute, isDisputeOpen, isInquiry, type DisputeRecord, type DisputeView } from './online-payment-dispute';
import { DEBIT_NOTICE_WORDS as DW, DISPUTE_WORDS as D, SCOPE_WORDS, disputeFactsText, eventDisputeFactsText, money } from './online-payment-words';
import { eventPeople } from './club-event-card';
import { formatStoredDate } from './timezone';
import { possessive } from './utils';

/**
 * A PAYMENT'S DISPUTE, AS ONE READER'S RECORD SHOWS IT (Club Tier Stage 12d-1 Part 3; words §1.1–§1.3). One read for both
 * flows: the team's record (Payments) and the house-league record (Fee) and Registrations' Fee cell. Keyed by online
 * payment; only payments with a dispute appear. `viewer.canCopy` is the route's own answer (whoever refunds in that flow,
 * or the owner); amber and "Answer in Stripe" follow from being the answerer.
 */

type Row = {
  id: string; online_payment_id: string; stripe_dispute_id: string; status: string; reason: string | null; amount: number;
  held: number; due_by: string | null; answered: boolean; answered_at: string | null; opened_at: string; closed_at: string | null;
  stripe_fee: number | null; fee_paid_from: 'club' | 'platform' | null; lost_booked_at: string | null; won_back_at: string | null;
  opened_emailed_at: string | null;
  taken_back: { amount?: number; children?: Array<{ registrationId: string; amount: number }> } | null;
  won_back: { refused?: Array<{ registrationId: string }> } | null;
};
type Pay = {
  id: string; flow: 'tournament_team' | 'league_signup' | 'event' | 'camp'; team_id: string | null; tournament_id: string | null; season_id: string | null;
  receipt_no: number | null; total_amount: number; paid_on: string | null; card_last4: string | null; payer_email: string | null;
  receipt_emailed_at: string | null; livemode: boolean; scope: 'deposit' | 'balance' | 'full' | null; status: string;
  /** The refund words this payer was shown, kept with the payment (mig 580); null on one that kept none. */
  refund_policy: string | null;
};
/** Stage 3 Session B3: a club event's payment record, the facts its dispute names (the sign-up, never anyone coming; /legal B3). */
type EventPay = {
  id: string; online_payment_id: string; event_name: string; event_starts_on: string | null; ref: string;
  contact_name: string | null; contact_email: string | null; refund_policy: string | null; refund_fixed_line: string | null;
  copy_emailed_at: string | null; adult_count: number; child_count: number; price_kind: 'one' | 'adult_child';
  /** Made by the sign-up's own press (`club_event_signup_place`): the day it signed up, read without opening the sign-up row. */
  created_at: string;
};
type EventRefund = {
  payment_id: string; whole: boolean; amount_cents: number; refunded_on: string | null; created_at: string;
  /** Marked refunded by staff: a refund by hand (/marketing: "refunded by hand on {day}"). */
  marked_at: string | null;
};
type Reg = { id: string; player_first_name: string; player_last_name: string; guardian_first_name: string | null; guardian_last_name: string | null; registered_at: string | null; division_id: string | null; season_id: string };

const day = (v: string | null | undefined, withYear = false) => (v ? formatStoredDate(v, { withYear }) : null);

/**
 * Stage 3 Session B3: the club event records behind these online payments and their refunds. An event's
 * refunds live in `club_event_refunds` (mig 584), never `online_payment_refunds`, so a refund the screen shows is never left out
 * of what the club tells the bank (/legal B3 MUST 2).
 */
async function readEventPays(orgId: string, onlinePaymentIds: readonly string[]): Promise<{ byPay: Map<string, EventPay>; refunds: Map<string, EventRefund[]> }> {
  const empty = { byPay: new Map<string, EventPay>(), refunds: new Map<string, EventRefund[]>() };
  if (!onlinePaymentIds.length) return empty;
  const { data, error } = await supabaseAdmin.from('club_event_payments')
    .select('id, online_payment_id, event_name, event_starts_on, ref, contact_name, contact_email, refund_policy, refund_fixed_line, copy_emailed_at, adult_count, child_count, price_kind, created_at')
    .eq('org_id', orgId).in('online_payment_id', [...onlinePaymentIds]);
  if (error) throw error;
  const recs = (data ?? []) as EventPay[];
  if (!recs.length) return empty;
  const { data: refundData, error: rErr } = await supabaseAdmin.from('club_event_refunds')
    .select('payment_id, whole, amount_cents, refunded_on, created_at, marked_at')
    .eq('org_id', orgId).in('payment_id', recs.map(r => r.id)).eq('status', 'succeeded').order('created_at');
  if (rErr) throw rErr;
  const refunds = new Map<string, EventRefund[]>();
  for (const r of (refundData ?? []) as EventRefund[]) refunds.set(r.payment_id, [...(refunds.get(r.payment_id) ?? []), r]);
  return {
    byPay: new Map(recs.map(r => [r.online_payment_id, r])),
    refunds,
  };
}
/**
 * Board Ready Stage 7 Session 4: a camp's payment, the facts its dispute names. One sign-up may have several camp payments (a
 * deposit, then the rest), so this is the PAYMENT's own online payment that is looked up, and the record's kept words and
 * contact are joined on. It names the camp, the contact and the sign-up reference, never a child (the lines carry them; this
 * read does not touch them). A camp's refunds are parts (club_camp_refund_parts), never `online_payment_refunds`.
 */
type CampPay = {
  id: string; online_payment_id: string; copy_emailed_at: string | null;
  record: {
    ref: string; camp_name: string; camp_starts_on: string | null; contact_name: string | null; contact_email: string | null;
    refund_policy: string | null; refund_fixed_line: string | null;
    /** The sign-up's own day: the record is written with it, so its day is the day signed up. */
    created_at: string;
  };
};
type CampRefund = { payment_id: string; amount_cents: number; refunded_on: string | null; created_at: string; online_payment_id: string | null };
async function readCampPays(orgId: string, onlinePaymentIds: readonly string[]): Promise<{ byPay: Map<string, CampPay>; refunds: Map<string, CampRefund[]> }> {
  const empty = { byPay: new Map<string, CampPay>(), refunds: new Map<string, CampRefund[]>() };
  if (!onlinePaymentIds.length) return empty;
  const { data, error } = await supabaseAdmin.from('club_camp_payments')
    .select('id, online_payment_id, copy_emailed_at, record_id')
    .eq('org_id', orgId).in('online_payment_id', [...onlinePaymentIds]);
  if (error) throw error;
  const pays = (data ?? []) as Array<{ id: string; online_payment_id: string; copy_emailed_at: string | null; record_id: string }>;
  if (!pays.length) return empty;
  const [{ data: recData, error: recErr }, { data: refundData, error: rErr }] = await Promise.all([
    supabaseAdmin.from('club_camp_records')
      .select('id, ref, camp_name, camp_starts_on, contact_name, contact_email, refund_policy, refund_fixed_line, created_at')
      .eq('org_id', orgId).in('id', [...new Set(pays.map(p => p.record_id))]),
    supabaseAdmin.from('club_camp_refund_parts')
      .select('payment_id, amount_cents, refunded_on, created_at, online_payment_id')
      .eq('org_id', orgId).in('payment_id', pays.map(p => p.id)).eq('status', 'succeeded').order('created_at'),
  ]);
  if (recErr) throw recErr;
  if (rErr) throw rErr;
  const records = new Map(((recData ?? []) as Array<CampPay['record'] & { id: string }>).map(r => [r.id, r]));
  const refunds = new Map<string, CampRefund[]>();
  for (const r of (refundData ?? []) as CampRefund[]) refunds.set(r.payment_id, [...(refunds.get(r.payment_id) ?? []), r]);
  const byPay = new Map<string, CampPay>();
  for (const p of pays) {
    const record = records.get(p.record_id);
    if (record) byPay.set(p.online_payment_id, { id: p.id, online_payment_id: p.online_payment_id, copy_emailed_at: p.copy_emailed_at, record });
  }
  return { byPay, refunds };
}
const name = (first: string | null | undefined, last: string | null | undefined) => [first, last].filter(Boolean).join(' ').trim();

export async function readDisputes(p: {
  orgId: string; onlinePaymentIds: readonly string[]; viewer: { userId: string; canCopy: boolean };
}): Promise<Map<string, DisputeRecord>> {
  const out = new Map<string, DisputeRecord>();
  const ids = [...new Set(p.onlinePaymentIds)];
  if (!ids.length) return out;
  const { data: rowData, error } = await supabaseAdmin.from('online_payment_disputes')
    .select('id, online_payment_id, stripe_dispute_id, status, reason, amount, held, due_by, answered, answered_at, opened_at, closed_at, stripe_fee, fee_paid_from, lost_booked_at, won_back_at, opened_emailed_at, taken_back, won_back')
    .eq('org_id', p.orgId).in('online_payment_id', ids);
  if (error) throw error;
  const rows = (rowData ?? []) as Row[];
  if (!rows.length) return out;
  const payIds = [...new Set(rows.map(r => r.online_payment_id))];

  const [{ data: payData }, { data: refunds }, { data: items }, { data: org }, answerer, contact] = await Promise.all([
    supabaseAdmin.from('online_payments')
      .select('id, flow, team_id, tournament_id, season_id, receipt_no, total_amount, paid_on, card_last4, payer_email, receipt_emailed_at, livemode, scope, status, refund_policy')
      .in('id', payIds),
    supabaseAdmin.from('online_payment_refunds').select('online_payment_id, succeeded_at').in('online_payment_id', payIds).eq('status', 'succeeded')
      .order('succeeded_at', { ascending: false }),
    supabaseAdmin.from('online_payment_items').select('online_payment_id, registration_id').in('online_payment_id', payIds).order('created_at'),
    supabaseAdmin.from('organizations').select('name').eq('id', p.orgId).maybeSingle(),
    disputeAnswerer(p.orgId),
    clubPublicContact(p.orgId),
  ]);
  const pays = new Map(((payData ?? []) as Pay[]).map(o => [o.id, o]));
  const refundedOn = new Map<string, string>();
  for (const r of (refunds ?? []) as Array<{ online_payment_id: string; succeeded_at: string | null }>) {
    if (r.succeeded_at && !refundedOn.has(r.online_payment_id)) refundedOn.set(r.online_payment_id, r.succeeded_at);
  }
  const regIdsOf = new Map<string, string[]>();
  for (const i of (items ?? []) as Array<{ online_payment_id: string; registration_id: string | null }>) {
    if (i.registration_id) regIdsOf.set(i.online_payment_id, [...(regIdsOf.get(i.online_payment_id) ?? []), i.registration_id]);
  }
  const regIds = [...new Set([...regIdsOf.values()].flat())];
  const teamIds = [...new Set([...pays.values()].map(o => o.team_id).filter((x): x is string => !!x))];
  const eventPayIds = [...pays.values()].filter(o => o.flow === 'event').map(o => o.id);
  const campPayIds = [...pays.values()].filter(o => o.flow === 'camp').map(o => o.id);
  const [{ data: regData }, { data: teamData }, events, camps] = await Promise.all([
    regIds.length
      ? supabaseAdmin.from('league_registrations')
        .select('id, player_first_name, player_last_name, guardian_first_name, guardian_last_name, registered_at, division_id, season_id').in('id', regIds)
      : Promise.resolve({ data: [] }),
    teamIds.length ? supabaseAdmin.from('teams').select('id, name, coach, registered_at, tournaments(name)').in('id', teamIds) : Promise.resolve({ data: [] }),
    readEventPays(p.orgId, eventPayIds),
    readCampPays(p.orgId, campPayIds),
  ]);
  const regs = new Map(((regData ?? []) as Reg[]).map(r => [r.id, r]));
  const divIds = [...new Set([...regs.values()].map(r => r.division_id).filter((x): x is string => !!x))];
  const seasonIds = [...new Set([...regs.values()].map(r => r.season_id))];
  const [{ data: divData }, { data: seasonData }] = await Promise.all([
    divIds.length ? supabaseAdmin.from('league_divisions').select('id, name').in('id', divIds) : Promise.resolve({ data: [] }),
    seasonIds.length ? supabaseAdmin.from('league_seasons').select('id, name').in('id', seasonIds) : Promise.resolve({ data: [] }),
  ]);
  const divName = new Map(((divData ?? []) as Array<{ id: string; name: string }>).map(d => [d.id, d.name]));
  const seasonName = new Map(((seasonData ?? []) as Array<{ id: string; name: string }>).map(s => [s.id, s.name]));
  const teams = new Map(((teamData ?? []) as Array<{ id: string; name: string; coach: string | null; registered_at: string | null; tournaments: { name: string } | { name: string }[] | null }>)
    .map(t => [t.id, t]));
  const club = (org?.name as string | undefined) ?? '';
  const firstNames = (ids: readonly string[]) => ids.map(id => regs.get(id)?.player_first_name ?? '').filter(Boolean);
  const youAnswer = answerer.ids.includes(p.viewer.userId);
  const canCopy = p.viewer.canCopy || youAnswer;

  for (const op of pays.values()) {
    const views: Array<DisputeView & { row: Row }> = rows.filter(r => r.online_payment_id === op.id).map(r => ({
      row: r, id: r.id, status: r.status, reason: r.reason, amount: Number(r.amount), held: Number(r.held), dueBy: r.due_by,
      answered: r.answered, answeredAt: r.answered_at, openedAt: r.opened_at, closedAt: r.closed_at,
      stripeFee: r.stripe_fee == null ? null : Number(r.stripe_fee), feePaidFrom: r.fee_paid_from,
      stripeDisputeId: r.stripe_dispute_id, lostBookedAt: r.lost_booked_at, wonBackAt: r.won_back_at, openedEmailedAt: r.opened_emailed_at,
    }));
    const cur = currentDispute(views);
    if (!cur) continue;
    const { row, ...view } = cur;
    const amount = money(Number(op.total_amount));
    const receiptNo = String(op.receipt_no ?? '');
    const taken = row.taken_back ?? {};
    // What each flow says differently. Who may read what (below) is one rule for every flow.
    let facts: string[]; let wordsKept: boolean; let text: () => string;
    let refundedOnDay = op.status === 'refunded' ? refundedOn.get(op.id) ?? null : null;
    let children: string[] = []; let owesAgain = ''; let signupRef: string | undefined;
    if (op.flow === 'event') {
      // Stage 3 Session B3 (Ask 1): the sign-up and its reference, never a team, never anyone coming (/legal B3).
      const ev = events.byPay.get(op.id);
      // Who's coming starts from the payment record, so it is always here; without it there is no sign-up to speak of.
      if (!ev) continue;
      const signedUpAt = ev?.created_at ?? null;
      const contactName = ev?.contact_name?.trim() || null;
      const contactEmail = ev?.contact_email?.trim() || null;
      // ⚖ The words this sign-up kept (mig 580), never today's (/legal B3 MUST 1).
      const policy = ev?.refund_policy?.trim() || null;
      const fixed = ev?.refund_fixed_line?.trim() || null;
      const refunds = ev ? events.refunds.get(ev.id) ?? [] : [];
      const ref = ev.ref;
      facts = [
        signedUpAt && contactName ? D.factSignup(day(signedUpAt)!, contactName) : null,
        policy && fixed ? D.factPolicyEvent : policy || fixed ? D.factPolicy : null,
        ev?.copy_emailed_at && contactEmail ? D.factCopy(contactEmail, day(ev.copy_emailed_at)!) : null,
        refunds.length ? D.factRefunds(refunds.length) : null,
      ].filter((x): x is string => !!x);
      wordsKept = !!(policy || fixed);
      text = () => eventDisputeFactsText({
        test: !op.livemode, ref, amount, paidDay: day(op.paid_on, true) ?? '', cardLast4: op.card_last4, inquiry: isInquiry(view.status),
        signedUpDay: day(signedUpAt, true), contactName, contactEmail,
        eventName: ev?.event_name ?? '', eventDay: day(ev?.event_starts_on, true),
        people: ev ? eventPeople(ev.adult_count, ev.child_count, ev.price_kind === 'one') : '', club,
        refundPolicy: policy, refundFixedLine: fixed, copyEmailedDay: day(ev?.copy_emailed_at, true),
        // By hand only when staff marked it so (a refund of an online payment is otherwise Stripe's; /review 2026-12-13).
        refunds: refunds.map(r => ({ amount: money(r.amount_cents / 100), day: day(r.refunded_on ?? r.created_at, true)!, byHand: !!r.marked_at })),
        clubEmail: contact,
      });
      // An event's refunds are its own (mig 584). A payment reads refunded once its refunds reach the charge, whole or in parts
      // (migs 589, 592): the newest one's day, as on the other paths (/review 2026-12-13).
      const last = refunds[refunds.length - 1];
      refundedOnDay = op.status === 'refunded' && last ? last.refunded_on ?? last.created_at : null;
      signupRef = ref;
    } else if (op.flow === 'camp') {
      // Board Ready Stage 7 Session 4: the camp's own record, event-shaped (the sign-up's reference, the words it kept, the
      // contact as who signed up) but naming the camp and never a child (/legal B3 MUST 2 carries over).
      const cp = camps.byPay.get(op.id);
      if (!cp) continue;
      const rec = cp.record;
      const contactName = rec.contact_name?.trim() || null;
      const contactEmail = rec.contact_email?.trim() || null;
      // ⚖ The words this sign-up kept (mig 668), never today's.
      const policy = rec.refund_policy?.trim() || null;
      const fixed = rec.refund_fixed_line?.trim() || null;
      const refunds = camps.refunds.get(cp.id) ?? [];
      facts = [
        contactName ? D.factSignup(day(rec.created_at)!, contactName) : null,
        policy && fixed ? D.factPolicyEvent : policy || fixed ? D.factPolicy : null,
        cp.copy_emailed_at && contactEmail ? D.factCopy(contactEmail, day(cp.copy_emailed_at)!) : null,
        refunds.length ? D.factRefunds(refunds.length) : null,
      ].filter((x): x is string => !!x);
      wordsKept = !!(policy || fixed);
      text = () => eventDisputeFactsText({
        test: !op.livemode, ref: rec.ref, amount, paidDay: day(op.paid_on, true) ?? '', cardLast4: op.card_last4, inquiry: isInquiry(view.status),
        signedUpDay: day(rec.created_at, true), contactName, contactEmail,
        eventName: rec.camp_name, eventDay: day(rec.camp_starts_on, true), people: '', club,
        refundPolicy: policy, refundFixedLine: fixed, copyEmailedDay: day(cp.copy_emailed_at, true),
        // A part the club sent itself (no online payment under it) is "by hand"; one that went back through Stripe is not.
        refunds: refunds.map(r => ({ amount: money(r.amount_cents / 100), day: day(r.refunded_on ?? r.created_at, true)!, byHand: !r.online_payment_id })),
        clubEmail: contact,
      });
      // A camp's refunds are its own parts. The payment reads refunded once they reach the charge (the newest part's day).
      const last = refunds[refunds.length - 1];
      refundedOnDay = op.status === 'refunded' && last ? last.refunded_on ?? last.created_at : null;
      signupRef = rec.ref;
    } else {
      // ⚖ The words THIS payment kept, never today's policy and never backfilled (/legal M3, ruled 2026-11-30).
      const policy = op.refund_policy?.trim() || null;
      let forLine: string; let payerName: string | null; let registeredDay: string | null; let registeredBy: string | null;
      let signupFact: string | null;
      if (op.flow === 'tournament_team') {
        const t = op.team_id ? teams.get(op.team_id) : undefined;
        const tName = t?.name ?? '';
        const tour = Array.isArray(t?.tournaments) ? t?.tournaments[0]?.name : t?.tournaments?.name;
        forLine = `${possessive(tName)} ${SCOPE_WORDS.scope[op.scope ?? 'full']}${tour ? ` for ${tour}` : ''}`;
        payerName = t?.coach?.trim() || null;
        registeredDay = day(t?.registered_at, true);
        registeredBy = payerName;
        signupFact = t?.registered_at && payerName ? D.factTeamSignup(day(t.registered_at)!, payerName) : null;
        if (row.lost_booked_at) owesAgain = DW.owesAgain(tName, money(Number(taken.amount ?? view.amount)), false);
      } else {
        const kids = (regIdsOf.get(op.id) ?? []).map(id => regs.get(id)).filter((r): r is Reg => !!r);
        const first = kids[0];
        const guardian = first ? name(first.guardian_first_name, first.guardian_last_name) : '';
        payerName = guardian || null;
        children = kids.length > 1 ? kids.map(k => k.player_first_name) : [];
        const childNames = kids.map(k => name(k.player_first_name, k.player_last_name)).join(', ');
        forLine = [childNames, first?.division_id ? divName.get(first.division_id) : null, first ? seasonName.get(first.season_id) : null]
          .filter(Boolean).join(', ') + (club ? ` with ${club}` : '');
        registeredDay = day(first?.registered_at, true);
        registeredBy = payerName;
        signupFact = first?.registered_at && payerName ? D.factSignup(day(first.registered_at)!, payerName) : null;
        if (row.lost_booked_at) {
          const lostKids = (taken.children ?? []).map(c => c.registrationId);
          const names = firstNames(lostKids);
          owesAgain = DW.owesAgain(childList(names), money((taken.children ?? []).reduce((s, c) => s + Number(c.amount), 0)), names.length > 1);
        }
      }
      facts = [
        signupFact,
        policy ? D.factPolicy : null,
        op.receipt_emailed_at && op.payer_email ? D.factReceipt(receiptNo, op.payer_email, day(op.receipt_emailed_at)!) : null,
      ].filter((x): x is string => !!x);
      wordsKept = !!policy;
      text = () => disputeFactsText({
        test: !op.livemode, receiptNo, amount, paidDay: day(op.paid_on, true) ?? '', cardLast4: op.card_last4,
        payerName, payerEmail: op.payer_email, forLine, registeredDay, registeredBy, refundPolicy: policy,
        receiptEmailedDay: day(op.receipt_emailed_at, true), club, contactEmail: contact, inquiry: isInquiry(view.status),
      });
    }
    out.set(op.id, {
      ...view,
      // What this reader may not use is never sent (/review 2026-10-27): the clipboard text carries the payer's details,
      // and the fee line is the owner's.
      stripeFee: youAnswer ? view.stripeFee : null,
      feePaidFrom: youAnswer ? view.feePaidFrom : null,
      receiptNo: op.receipt_no,
      answererName: answerer.name ?? 'The owner',
      youAnswer,
      canCopy,
      showFee: youAnswer,
      factsList: canCopy ? childList(facts) : '',
      wordsNotKept: canCopy && !wordsKept,
      factsText: canCopy ? text() : '',
      refundedOn: refundedOnDay,
      children,
      paidAgain: firstNames((row.won_back?.refused ?? []).map(r => r.registrationId)),
      owesAgain,
      book: op.flow === 'tournament_team' ? 'tournament' : op.flow === 'event' ? 'event' : op.flow === 'camp' ? 'camp' : 'season',
      ...(signupRef ? { signupRef } : {}),
    });
  }
  return out;
}

/** The online payments of this club that have a dispute. Start from these, which are few, never from a season's or an event's
 *  sign-ups (/review 2026-10-27: a long id list rides in the URL and fails on its length, and a select stops at 1,000 rows). */
async function orgDisputedPayIds(orgId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('online_payment_disputes').select('online_payment_id').eq('org_id', orgId);
  if (error) throw error;
  return [...new Set(((data ?? []) as Array<{ online_payment_id: string }>).map(d => d.online_payment_id))];
}

/** House league: each registration's dispute (the newest card payment with one wins when a child paid by card twice). */
export async function readRegistrationDisputes(p: {
  orgId: string; registrationIds: readonly string[]; viewer: { userId: string; canCopy: boolean };
}): Promise<Record<string, DisputeRecord>> {
  if (!p.registrationIds.length) return {};
  const payIds = await orgDisputedPayIds(p.orgId);
  if (!payIds.length) return {};
  const shown = new Set(p.registrationIds);
  const { data, error } = await supabaseAdmin.from('online_payment_items')
    .select('online_payment_id, registration_id, created_at').in('online_payment_id', payIds).order('created_at', { ascending: false });
  if (error) throw error;
  const items = ((data ?? []) as Array<{ online_payment_id: string; registration_id: string | null }>)
    .filter((i): i is { online_payment_id: string; registration_id: string } => !!i.registration_id && shown.has(i.registration_id));
  const byPay = await readDisputes({ orgId: p.orgId, onlinePaymentIds: items.map(i => i.online_payment_id), viewer: p.viewer });
  const out: Record<string, DisputeRecord> = {};
  for (const i of items) {
    const d = byPay.get(i.online_payment_id);
    if (!d) continue;
    const had = out[i.registration_id];
    // The open one first, else the newest (items arrive newest first).
    if (!had || (!isDisputeOpen(had.status) && isDisputeOpen(d.status))) out[i.registration_id] = d;
  }
  return out;
}

/**
 * Club events (Stage 3 Session B3, Ask 1): one event's disputes by sign-up, for Who's coming. Like house league, it starts from the
 * club's disputes (few); the event's own id narrows them, so the route reads it beside the list rather than after it. One payment
 * record per sign-up (`club_event_payments.signup_id` is unique); the route shows only the sign-ups its list holds.
 */
export async function readSignupDisputes(p: {
  orgId: string; eventId: string; viewer: { userId: string; canCopy: boolean };
}): Promise<Record<string, DisputeRecord>> {
  const payIds = await orgDisputedPayIds(p.orgId);
  if (!payIds.length) return {};
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('signup_id, online_payment_id')
    .eq('org_id', p.orgId).eq('event_id', p.eventId).in('online_payment_id', payIds);
  if (error) throw error;
  const recs = ((data ?? []) as Array<{ signup_id: string | null; online_payment_id: string }>)
    .filter((r): r is { signup_id: string; online_payment_id: string } => !!r.signup_id);
  const byPay = await readDisputes({ orgId: p.orgId, onlinePaymentIds: recs.map(r => r.online_payment_id), viewer: p.viewer });
  const out: Record<string, DisputeRecord> = {};
  for (const r of recs) {
    const d = byPay.get(r.online_payment_id);
    if (d) out[r.signup_id] = d;
  }
  return out;
}

/**
 * Camps (Board Ready Stage 7 Session 4): one camp's disputes by sign-up, for the camp's sign-ups. A sign-up may have several card
 * payments (a deposit, then the rest), so the open dispute wins, else the newest; the camp's own id narrows the club's few disputes.
 */
export async function readCampSignupDisputes(p: {
  orgId: string; eventId: string; viewer: { userId: string; canCopy: boolean };
}): Promise<Record<string, DisputeRecord>> {
  const payIds = await orgDisputedPayIds(p.orgId);
  if (!payIds.length) return {};
  const { data: recData, error: recErr } = await supabaseAdmin.from('club_camp_records').select('id, signup_id')
    .eq('org_id', p.orgId).eq('event_id', p.eventId).not('signup_id', 'is', null);
  if (recErr) throw recErr;
  const signupOf = new Map(((recData ?? []) as Array<{ id: string; signup_id: string }>).map(r => [r.id, r.signup_id]));
  if (!signupOf.size) return {};
  const { data, error } = await supabaseAdmin.from('club_camp_payments').select('record_id, online_payment_id')
    .eq('org_id', p.orgId).in('record_id', [...signupOf.keys()]).in('online_payment_id', payIds);
  if (error) throw error;
  const recs = ((data ?? []) as Array<{ record_id: string; online_payment_id: string }>);
  const byPay = await readDisputes({ orgId: p.orgId, onlinePaymentIds: recs.map(r => r.online_payment_id), viewer: p.viewer });
  const out: Record<string, DisputeRecord> = {};
  for (const r of recs) {
    const d = byPay.get(r.online_payment_id);
    const signupId = signupOf.get(r.record_id);
    if (!d || !signupId) continue;
    const had = out[signupId];
    if (!had || (!isDisputeOpen(had.status) && isDisputeOpen(d.status)) || (isDisputeOpen(had.status) === isDisputeOpen(d.status) && d.openedAt > had.openedAt)) out[signupId] = d;
  }
  return out;
}
