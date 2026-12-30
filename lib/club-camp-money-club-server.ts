import 'server-only';
/**
 * WHAT THE CLUB SEES OF A CAMP'S MONEY (Board Ready Stage 7 Session 4; drawing tabs 2, 5 and 6; C10, C11, C21). The list's Fee column
 * and the camp page's band (`readCampListMoney`), and one sign-up's money for its window (`readCampClubMoney`): what is owed, every
 * payment, every refund, each child's receipt, and an open request to withdraw. The figures are the database's; the presses are
 * lib/club-camp-money-server.ts and lib/club-camp-refund-server.ts. Every door that calls this asks the camps hold first.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { campsOpen } from './camps-open';
import {
  CAMP_PAYMENT_COLUMNS, campRecordOfSignup, readCampDue, readCampFullBack, readCampMoney, type CampPayment,
} from './club-camp-money-server';
import { CAMP_PART_COLUMNS, CAMP_REFUND_COLUMNS, readCampRequests, type CampRefund, type CampRefundPart } from './club-camp-refund-server';
import { readCampReceiptRows } from './club-camp-receipt-server';
import {
  NOTHING_TO_SETTLE, campCounted, campLateFrom, campRestLate, campToGiveBack, finishedCampsToSettle, sumCents,
  type CampAdminMoney, type CampClubMoney, type CampClubPayment, type FinishedCampRow, type FinishedCampsToSettle,
} from './club-camp-money';
import { disputedPayments } from './refund-guard';
import { orgDayKey, tournamentToday } from './timezone';
import type { CampChildState } from './club-camp-signup';
import type { ClubEvent } from './club-events';

type Share = { line_id: string; amount_cents: number };

/**
 * Every row's money across these camps, by row id. A camp whose sign-ups never cost anything reads nothing (no record exists), and
 * neither does a free session of a priced one, unless its child was moved there after paying.
 */
export async function readCampListMoney(orgId: string, camps: readonly { id: string; restDueOn: string | null }[],
  rows: readonly { id: string; event_id: string; state: CampChildState; price_cents: number | null; decided_at: string | null }[], today: string): Promise<Map<string, CampAdminMoney>> {
  const out = new Map<string, CampAdminMoney>();
  const signedUp = camps.filter(c => rows.some(r => r.event_id === c.id));
  if (!signedUp.length) return out;
  // A record is made with a priced sign-up and stays when its child moves to a free session: a camp with one is read either way.
  const records = await fetchAllIn<{ id: string; event_id: string }>(signedUp.map(c => c.id), (chunk, a, b) => supabaseAdmin.from('club_camp_records')
    .select('id, event_id').eq('org_id', orgId).in('event_id', chunk).order('id').range(a, b));
  const recorded = new Set(records.map(r => r.event_id));
  const priced = signedUp.filter(c => recorded.has(c.id) || rows.some(r => r.event_id === c.id && (r.price_cents ?? 0) > 0));
  if (!priced.length) return out;
  const money = await Promise.all(priced.map(c => readCampMoney(c.id, null)));
  const recordIds = records.map(r => r.id);
  const [lines, asks, parts] = recordIds.length ? await Promise.all([
    fetchAllIn<{ id: string; record_id: string; closed_at: string | null; full_back_at: string | null }>(recordIds, (chunk, a, b) => supabaseAdmin.from('club_camp_record_lines')
      .select('id, record_id, closed_at, full_back_at').in('record_id', chunk).order('id').range(a, b)),
    fetchAllIn<{ line_ids: string[] }>(recordIds, (chunk, a, b) => supabaseAdmin.from('club_camp_withdraw_requests')
      .select('id, line_ids').in('record_id', chunk).eq('state', 'open').order('id').range(a, b)),
    fetchAll<{ id: string; refund: { record_id: string } | null }>((a, b) => supabaseAdmin.from('club_camp_refund_parts')
      .select('id, refund:club_camp_refunds(record_id)').eq('org_id', orgId).eq('status', 'by_hand').order('id').range(a, b)
      .overrideTypes<{ id: string; refund: { record_id: string } | null }[], { merge: false }>()),
  ]) : [[], [], []];
  const lineOf = new Map(lines.map(l => [l.id, l]));
  const asked = new Set(asks.flatMap(a => a.line_ids)), sends = new Map<string, number>();
  for (const p of parts) if (p.refund) sends.set(p.refund.record_id, (sends.get(p.refund.record_id) ?? 0) + 1);
  // The stamp alone isn't the promise (paying more, or the start, ends it): the few records that carry one are asked.
  const stamped = [...new Set(lines.filter(l => l.full_back_at).map(l => l.record_id))];
  const promised = new Set((await Promise.all(stamped.map(readCampFullBack))).flatMap(s => [...s]));
  const dueOf = new Map(priced.map(c => [c.id, c.restDueOn]));
  const byRow = new Map(money.flatMap(m => [...m]));
  for (const r of rows) {
    const m = byRow.get(r.id);
    if (!m) continue;
    const line = m.line ? lineOf.get(m.line) : undefined;
    const asks = !!m.line && asked.has(m.line), toSend = line ? sends.get(line.record_id) ?? 0 : 0;
    const counted = campCounted(m);
    // A free session, unless the child came to it with money paid (given back since or not: a move to a priced one still counts it).
    if (m.priceCents <= 0 && counted <= 0 && !asks && !toSend) continue;
    const due = campLateFrom(dueOf.get(r.event_id) ?? null, r.decided_at);
    out.set(r.id, {
      priceCents: m.priceCents, heldCents: m.heldCents, owedCents: r.state === 'accepted' ? m.owedCents : 0, clearingCents: m.clearingCents, paying: m.openingCents > 0,
      countedCents: counted,
      giveBackCents: campToGiveBack(r.state, m, !!line?.closed_at), lateSince: campRestLate(r.state, m.owedCents, due, today) ? due : null,
      asks, toSend, fullBack: !!m.line && promised.has(m.line),
    });
  }
  return out;
}

/**
 * This morning's "Finished camps" (/legal O-1, owner 2026-12-23: a nudge, no time limit): on camps that are over (the last day has
 * passed, or the camp was cancelled), the refunds the club still has to send itself and the requests to withdraw nobody has
 * answered, and the sign-ups with money to give back and no refund started (owner 2026-12-24, mig 678). A refund on its way online is
 * not counted: there is nothing for the club to do. `eventId`: the one camp, when it is one.
 */
export async function countFinishedCampsToSettle(orgId: string, today = tournamentToday()): Promise<FinishedCampsToSettle> {
  if (!campsOpen()) return NOTHING_TO_SETTLE;
  type Rec = { camp: FinishedCampRow | null } | null;
  const [parts, asks, back] = await Promise.all([
    fetchAll<{ id: string; refund: { record: Rec } | null }>((a, b) => supabaseAdmin.from('club_camp_refund_parts')
      .select('id, refund:club_camp_refunds(record:club_camp_records(camp:club_events(id, ends_on, cancelled_at)))').eq('org_id', orgId).eq('status', 'by_hand').order('id').range(a, b)),
    fetchAll<{ id: string; record: Rec }>((a, b) => supabaseAdmin.from('club_camp_withdraw_requests')
      .select('id, record:club_camp_records(camp:club_events(id, ends_on, cancelled_at))').eq('org_id', orgId).eq('state', 'open').order('id').range(a, b)),
    supabaseAdmin.rpc('club_camp_give_back_by_camp', { p_org: orgId }), // one line a camp
  ]);
  if (back.error) throw new Error(back.error.message);
  return finishedCampsToSettle(parts.map(p => p.refund?.record?.camp), asks.map(a => a.record?.camp), (back.data ?? []) as (FinishedCampRow & { signups: number })[], today);
}

/** One sign-up's money, whole. Null: the camp was free when it was made, or it isn't this camp's. */
export async function readCampClubMoney(orgId: string, event: ClubEvent, signupId: string): Promise<CampClubMoney | null> {
  if (!campsOpen()) return null;
  const record = await campRecordOfSignup(orgId, signupId);
  if (!record || record.event_id !== event.id) return null;
  const [money, due, rows, lines, pays, refunds, receipts, requests, fullBack] = await Promise.all([
    readCampMoney(event.id, signupId), readCampDue(signupId),
    fetchAll<{ id: string; state: CampChildState; session_id: string; child: { id: string; first_name: string; position: number } | null }>((a, b) => supabaseAdmin.from('club_camp_child_sessions')
      .select('id, state, session_id, child:club_camp_children(id, first_name, position)').eq('signup_id', signupId).order('id').range(a, b)
      .overrideTypes<{ id: string; state: CampChildState; session_id: string; child: { id: string; first_name: string; position: number } | null }[], { merge: false }>()),
    fetchAll<{ id: string; child_key: string; child_session_id: string | null; closed_at: string | null }>((a, b) => supabaseAdmin.from('club_camp_record_lines')
      .select('id, child_key, child_session_id, closed_at').eq('record_id', record.id).order('id').range(a, b)),
    fetchAll<CampPayment & { shares: Share[] }>((a, b) => supabaseAdmin.from('club_camp_payments')
      .select(`${CAMP_PAYMENT_COLUMNS}, shares:club_camp_payment_shares(line_id, amount_cents)`).eq('record_id', record.id).neq('state', 'expired')
      .order('paid_on', { ascending: false, nullsFirst: true }).order('created_at', { ascending: false }).range(a, b)
      .overrideTypes<(CampPayment & { shares: Share[] })[], { merge: false }>()),
    fetchAll<CampRefund & { parts: (CampRefundPart & { shares: Share[] })[] }>((a, b) => supabaseAdmin.from('club_camp_refunds')
      .select(`${CAMP_REFUND_COLUMNS}, parts:club_camp_refund_parts(${CAMP_PART_COLUMNS}, shares:club_camp_refund_shares(line_id, amount_cents))`).eq('record_id', record.id)
      .order('created_at', { ascending: false }).order('id').range(a, b).overrideTypes<(CampRefund & { parts: (CampRefundPart & { shares: Share[] })[] })[], { merge: false }>()),
    readCampReceiptRows(record.id), readCampRequests(record.id), readCampFullBack(record.id),
  ]);
  const parts = refunds.flatMap(f => f.parts).filter(p => p.status !== 'void');
  const disputed = await disputedPayments([...new Set(pays.flatMap(p => (p.online_payment_id ? [p.online_payment_id] : [])))]);
  // Newest first, a debit still clearing before all: the order the database takes a refund off (mig 669).
  const payments = [...pays].sort((a, b) => Number(b.state === 'clearing') - Number(a.state === 'clearing')).map((p): CampClubPayment => {
    const own = parts.filter(t => t.payment_id === p.id);
    const live = p.state === 'paid' || p.state === 'clearing';
    return {
      id: p.id, state: p.state as CampClubPayment['state'], method: p.method, cents: p.amount_cents, feeCents: p.fee_cents, feePayer: p.fee_payer,
      on: p.paid_on, by: p.by_name, undoneBy: p.undone_by_name, reference: p.reference,
      canUndo: p.state === 'paid' && !p.online_payment_id && own.length === 0,
      left: !live ? [] : p.shares.map(s => ({ line: s.line_id, cents: s.amount_cents - own.flatMap(t => t.shares).filter(x => x.line_id === s.line_id).reduce((n, x) => n + x.amount_cents, 0) }))
        .filter(l => l.cents > 0),
    };
  });
  const methodOf = new Map(pays.map(p => [p.id, p.method]));
  const lineOfRow = new Map(lines.map(l => [l.child_session_id ?? '', l]));
  const dueOf = new Map(due.map(d => [d.row, d]));
  const session = new Map((event.camp?.sessions ?? []).map((s, i) => [s.id, { name: s.name, at: i, first: [...s.days].sort()[0] ?? '' }]));
  const own = rows.flatMap(r => {
    const m = money.get(r.id), l = lineOfRow.get(r.id), d = dueOf.get(r.id);
    if (!m || (m.priceCents <= 0 && m.heldCents <= 0) || !r.child) return [];
    return [{
      place: r.child.position, first: session.get(r.session_id)?.first ?? '', line: {
        id: l?.id ?? '', row: r.id, child: r.child.first_name, childKey: l?.child_key ?? r.child.id, session: session.get(r.session_id)?.name ?? '', state: r.state,
        priceCents: m.priceCents, heldCents: m.heldCents, owedCents: d?.owedCents ?? 0, dueCents: d?.dueCents ?? 0, giveBackCents: campToGiveBack(r.state, m, !!l?.closed_at),
        fullBack: !!l && fullBack.has(l.id),
      },
    }];
  }).sort((a, b) => a.place - b.place || a.first.localeCompare(b.first) || a.line.session.localeCompare(b.line.session)).map(x => x.line);
  const all = [...money.values()], clearing = sumCents(all.map(m => m.clearingCents)), held = sumCents(all.map(m => m.heldCents)), owed = sumCents(due.map(d => d.owedCents));
  return {
    signupId, ref: record.ref, camp: event.name, name: record.contact_name ?? '', taxable: record.tax_class === 'taxable', cancelled: !!event.cancelledAt,
    feesCents: held + owed, receivedCents: Math.max(0, held - clearing), clearingCents: clearing, owedCents: owed,
    paying: all.some(m => m.openingCents > 0), lines: own, payments,
    refunds: refunds.map(f => ({
      id: f.id, startedOn: orgDayKey(f.created_at), by: f.by_name, note: f.note_body ? f.note_number : null,
      parts: f.parts.filter(t => t.status !== 'void').map(t => ({
        id: t.id, status: t.status, cents: t.amount_cents + t.fee_cents, on: t.refunded_on, method: t.method ?? methodOf.get(t.payment_id) ?? 'other',
        online: !!t.online_payment_id, disputed: !!t.online_payment_id && disputed.has(t.online_payment_id), failure: t.failure_reason,
      })),
    })).filter(f => f.parts.length > 0),
    receipts: receipts.map(r => ({ childKey: r.childKey, child: r.child, version: r.version })),
    request: requests.open, policy: record.refund_policy ? { text: record.refund_policy, fixed: record.refund_fixed_line } : null, today: tournamentToday(),
  };
}
