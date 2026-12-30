import 'server-only';
/**
 * WHAT A FAMILY SEES OF ITS CAMP'S MONEY (Board Ready Stage 7 Session 4; drawing tabs 5 and 6). Read behind the sign-up's own link,
 * after `openCampSignup` proved it. First names and session names only; a receipt is named by its child's key, never by a name.
 * The figures are the database's; the choices and fees are lib/club-camp-money.ts.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { readEventCardClub } from './club-event-card-server';
import {
  CAMP_PAYMENT_COLUMNS, campRecordOfSignup, readCampDue, readCampFullBack, readCampMoney, type CampPayment,
} from './club-camp-money-server';
import { CAMP_PART_COLUMNS, readCampRequests, type CampRefundPart } from './club-camp-refund-server';
import { campCharge, campPaidState, campPayChoices, sumCents, type CampFamilyLine, type CampFamilyMoney, type CampPayPrice } from './club-camp-money';
import type { MyCampSignup } from './club-camp-signup';
import type { ClubEvent } from './club-events';

type Org = { id: string; name: string };

/** Null: a camp that was free when this sign-up was made. */
export async function readCampFamilyMoney(org: Org, event: ClubEvent, mine: MyCampSignup): Promise<CampFamilyMoney | null> {
  const record = await campRecordOfSignup(org.id, mine.id);
  if (!record) return null;
  const [money, due, club, lines, pays, requests, receipts, fullBack] = await Promise.all([
    readCampMoney(event.id, mine.id), readCampDue(mine.id), readEventCardClub(org.id),
    supabaseAdmin.from('club_camp_record_lines').select('id, child_key, child_session_id').eq('record_id', record.id),
    supabaseAdmin.from('club_camp_payments').select(`${CAMP_PAYMENT_COLUMNS}, shares:club_camp_payment_shares(line_id, amount_cents)`).eq('record_id', record.id)
      .in('state', ['paid', 'clearing']).order('paid_on').order('created_at'),
    readCampRequests(record.id),
    supabaseAdmin.from('club_camp_receipts').select('child_key').eq('record_id', record.id),
    readCampFullBack(record.id),
  ]);
  if (lines.error) throw lines.error;
  if (receipts.error) throw receipts.error;
  if (pays.error) throw pays.error;
  const payments = (pays.data ?? []) as unknown as (CampPayment & { shares: { line_id: string; amount_cents: number }[] })[];
  const parts = await fetchAllIn<CampRefundPart & { shares: { line_id: string; amount_cents: number }[] }>(payments.map(p => p.id), (chunk, a, b) => supabaseAdmin
    .from('club_camp_refund_parts').select(`${CAMP_PART_COLUMNS}, shares:club_camp_refund_shares(line_id, amount_cents)`).in('payment_id', chunk).neq('status', 'void')
    .order('created_at').order('id').range(a, b));
  const withReceipt = new Set((receipts.data ?? []).map(r => r.child_key as string));
  const method = new Map(payments.map(p => [p.id, p.method]));
  const lineOf = new Map(((lines.data ?? []) as { id: string; child_key: string; child_session_id: string | null }[]).map(l => [l.id, l]));

  const sessions = mine.children.flatMap(c => c.sessions.map(s => ({ child: c.id, s })));
  const nameOf = new Map(sessions.map(x => [x.s.row, x.s]));
  const taxBp = record.tax_class === 'taxable' ? record.tax_rate_bp : null;
  const feePayer = club.kind === 'card' ? club.feePayer : 'club';
  const price = (cents: number, rail: 'card' | 'bank_debit'): CampPayPrice => {
    const c = campCharge(cents, taxBp, feePayer, rail);
    return { chargeCents: c.chargeCents, feeCents: feePayer === 'family' ? c.feeCents : 0, taxCents: c.taxInChargeCents };
  };
  const uniq = (xs: string[]) => [...new Set(xs)];
  const choices = campPayChoices(due).map(ch => {
    const covered = ch.rows.flatMap(r => { const s = nameOf.get(r); return s ? [s] : []; });
    return {
      ...ch, accepted: uniq(covered.filter(s => s.state === 'accepted').map(s => s.name)), offered: uniq(covered.filter(s => s.state === 'offered').map(s => s.name)),
      card: price(ch.cents, 'card'), bank: club.kind === 'card' && club.bank ? price(ch.cents, 'bank_debit') : null,
    };
  });

  const children: CampFamilyMoney['children'] = {};
  for (const c of mine.children) {
    const own = [...lineOf.values()].filter(l => c.sessions.some(s => s.row === l.child_session_id));
    const ids = new Set(own.map(l => l.id));
    const share = (shares: { line_id: string; amount_cents: number }[]) => sumCents(shares.filter(s => ids.has(s.line_id)).map(s => s.amount_cents));
    const out: CampFamilyLine[] = [
      ...payments.map(p => ({ kind: p.state === 'clearing' ? 'clearing' as const : 'paid' as const, day: p.paid_on, method: p.method, cents: share(p.shares) })),
      ...parts.map(t => ({
        kind: t.status === 'succeeded' ? 'refunded' as const : t.status === 'by_hand' ? 'club_sends' as const : 'going' as const,
        day: t.refunded_on, method: t.method ?? method.get(t.payment_id)!, cents: share(t.shares),
      })),
    ].filter(l => l.cents > 0);
    const rows = c.sessions.flatMap(s => { const m = money.get(s.row); return m ? [m] : []; });
    const key = own.find(l => withReceipt.has(l.child_key))?.child_key ?? null;
    if (out.length) children[c.id] = { lines: out, stillCents: sumCents(rows.map(m => m.owedCents)), feesCents: sumCents(rows.map(m => m.heldCents + m.owedCents)), receipt: key };
  }

  return {
    rows: Object.fromEntries(sessions.flatMap(({ s }) => {
      const m = money.get(s.row);
      return m ? [[s.row, {
        state: campPaidState(m), paidCents: Math.max(0, m.heldCents), heldCents: m.heldCents,
        canAsk: s.state === 'accepted' && m.heldCents > 0 && !s.started && !s.cancelled,
        fullBack: !!m.line && fullBack.has(m.line),
      }]] : [];
    })),
    children, choices, dueNow: due.some(d => d.dueCents > 0), restDueOn: event.camp?.settings.restDueOn ?? null,
    clearingCents: sumCents([...money.values()].map(m => m.clearingCents)), taxName: taxBp ? record.tax_name : null, feePaidBy: feePayer,
    how: club.kind === 'card' ? (club.ready ? { kind: 'online' } : { kind: 'paused' })
      : { kind: 'direct', text: event.paid.howToPay, payableTo: record.seller_name },
    // As this family read it when it signed up.
    policy: record.refund_policy ? { text: record.refund_policy, fixed: record.refund_fixed_line } : null,
    sellerAddress: record.seller_address,
    asked: requests.open ? [...money.values()].filter(m => m.line && requests.open!.lines.includes(m.line)).map(m => m.row) : null,
    declined: requests.declined,
  };
}
