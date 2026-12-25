import 'server-only';
/**
 * A CAMP'S MONEY, GOING BACK — the server's door (Board Ready Stage 7 Session 4; C10, C11; mig 669). A family's request to withdraw
 * and the club's answer, a refund the club makes, what a cancelled session or camp gives back, a refund made in the club's own
 * Stripe account, and Stripe's answers (the press, the webhook, the daily sweep). Every word: lib/club-camp-money-words.ts.
 *
 *   · One refund is one or more PARTS, one per payment it comes off, newest first. A part on a card or bank payment is asked of
 *     Stripe; one paid to the club directly is the club's to send, then Mark refunded.
 *   · The database decides what is held and books what settled; this file asks Stripe, takes its answer and tells people.
 *   · Our fee is never returned (/accounting). The family's own card fee goes back only when the CLUB cancelled.
 *   · While online payments are off or the bank disputes the payment, nothing is asked of Stripe: the part waits and the sweep asks.
 *   · Nothing about a person reaches Stripe (/legal MUST 12): a refund's metadata is our ids only. No email names a child.
 *   · A spot this frees may be offered to the next child: the rows are answered back, and the sign-up's own door emails them.
 */
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { listRefunds, refundToCard, retrieveRefund } from './stripe-connect';
import { hasRecentNotification } from './db';
import { escapeHtml } from './email';
import { warmEmailSmall } from './email-envelope-warm';
import { campsOpen } from './camps-open';
import { onlinePaymentsOn } from './online-payments-switch';
import { disputedPayments } from './refund-guard';
import { orgDayKey } from './timezone';
import { PAY_METHODS } from './club-event-paid-words';
import { isUuid } from './utils';
import { contactOf, refusalCode, stripeRefused } from './club-event-card-server';
import type { PayRail } from './club-event-card';
import { refundFailureWords } from './club-event-refund-words';
import { CAMP_MONEY_WORDS as MW, campNoteLines, type CampMethod, type CampNote } from './club-camp-money-words';
import { campRefundMixed, campToGiveBack } from './club-camp-money';
import { isCampEnded, type CampChildState } from './club-camp-signup';
import { sendCampRecordMail } from './club-camp-mail';
import {
  campMoneyRefusal, campOrgOf, campRecordById, campRecordOfSignup, closeCampPageOf, readCampMoney, tellCampPeople,
  type CampActor, type CampMoneyAct, type CampRecord,
} from './club-camp-money-server';
import { writeOrgAudit } from './org-audit';

type Org = { id: string; name: string; slug: string };
const no = (status: number, error: string) => ({ ok: false as const, status, error });
const E = MW.email.refund;
const EVER = '1970-01-01T00:00:00Z';

type NoteBody = {
  number: string; ref: string; camp: string; payer: string | null; seller: string; taxName: string | null; taxBp: number | null; taxNumber: string | null;
  amount: number; tax: number; fee: number; feeTax: number; children: { child: string; session: string; cents: number }[];
};
export type CampRefund = {
  id: string; org_id: string; record_id: string; request_id: string | null; reason: 'withdraw' | 'take_off' | 'part' | 'cancel' | 'stripe_dashboard';
  amount_cents: number; fee_cents: number; by_name: string | null; note_number: string | null; note_issued_on: string | null; note_body: NoteBody | null;
  settled_at: string | null; family_told_at: string | null; created_at: string;
};
export const CAMP_REFUND_COLUMNS = 'id, org_id, record_id, request_id, reason, amount_cents, fee_cents, by_name, note_number, note_issued_on, note_body, settled_at, family_told_at, created_at';
export type CampRefundPart = {
  id: string; refund_id: string; payment_id: string; online_payment_id: string | null; amount_cents: number; fee_cents: number;
  status: 'pending' | 'waiting' | 'by_hand' | 'succeeded' | 'void'; stripe_refund_id: string | null; refunded_on: string | null; method: CampMethod | null;
  failure_reason: string | null; failure_told_at: string | null; created_at: string;
};
export const CAMP_PART_COLUMNS = 'id, refund_id, payment_id, online_payment_id, amount_cents, fee_cents, status, stripe_refund_id, refunded_on, method, failure_reason, failure_told_at, created_at';

/** A settled taxable refund's credit note, as the email and the receipt print it (its children are on the receipt itself). */
export function campNoteOf(f: Pick<CampRefund, 'note_body' | 'note_issued_on'>): CampNote | null {
  const b = f.note_body;
  if (!b || !f.note_issued_on) return null;
  return {
    number: b.number, issuedOn: f.note_issued_on, amount: b.amount, tax: b.tax, fee: b.fee, feeTax: b.feeTax, taxName: b.taxName, taxBp: b.taxBp,
    taxNumber: b.taxNumber, payer: b.payer, seller: b.seller, ref: b.ref, camp: b.camp,
  };
}
const noteHtml = (f: CampRefund): string | undefined => {
  const n = campNoteOf(f);
  return n ? warmEmailSmall(campNoteLines(n).map(escapeHtml).join('<br>')) : undefined;
};

/** What the family receives for a part: the camp fees and any card fee going back with them. */
const back = (t: Pick<CampRefundPart, 'amount_cents' | 'fee_cents'>) => t.amount_cents + t.fee_cents;
const railOf = (m: CampMethod | undefined): PayRail => (m === 'bank_debit' ? 'bank_debit' : 'card');

async function refundById(id: string): Promise<CampRefund | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_refunds').select(CAMP_REFUND_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as CampRefund | null;
}
async function partsOf(refundId: string): Promise<CampRefundPart[]> {
  const { data, error } = await supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS).eq('refund_id', refundId).order('created_at').order('id');
  if (error) throw error;
  return (data ?? []) as unknown as CampRefundPart[];
}
async function partById(id: string): Promise<CampRefundPart | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as CampRefundPart | null;
}
/** How each of these payments was made: what a part goes back to, before it settles. */
async function methodsOf(paymentIds: readonly string[]): Promise<Map<string, CampMethod>> {
  const rows = await fetchAllIn<{ id: string; method: CampMethod }>([...new Set(paymentIds)], (chunk, a, b) => supabaseAdmin.from('club_camp_payments')
    .select('id, method').in('id', chunk).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r.method]));
}
async function whoseRefund(refundId: string): Promise<{ refund: CampRefund; record: CampRecord; org: Org } | null> {
  const refund = await refundById(refundId);
  const record = refund ? await campRecordById(refund.record_id) : null;
  const org = record ? await campOrgOf(record.org_id) : null;
  return refund && record && org ? { refund, record, org } : null;
}
const quietly = async (what: string, run: () => Promise<unknown>): Promise<void> => {
  try { await run(); } catch (e) { console.error(`[camp-refund] ${what}:`, e instanceof Error ? e.message : String(e)); }
};

// ─── Stripe: ask, and take its answer ───────────────────────────────────────────────────────────────────────────────

/** `done` / `failed`: this call moved it. `pending`: Stripe has it and hasn't finished. `none`: nothing changed. */
type Answer = 'done' | 'failed' | 'pending' | 'none';

async function failPart(partId: string, reason: string): Promise<Answer> {
  const { data, error } = await supabaseAdmin.rpc('club_camp_refund_part_failed', { p_part: partId, p_reason: reason });
  if (error) throw new Error(error.message);
  return data === true ? 'failed' : 'none';
}

/** Stripe's word on a part, written once. Throws on a failed write, so it is asked or delivered again. */
async function takeAnswer(part: CampRefundPart, refund: Stripe.Refund): Promise<Answer> {
  if (refund.status === 'failed' || refund.status === 'canceled') return failPart(part.id, refund.failure_reason ?? 'failed');
  if (part.status === 'void') { await tellVoidMade(part, refund); return 'none'; }
  if (!part.stripe_refund_id) {
    const { error } = await supabaseAdmin.from('club_camp_refund_parts').update({ stripe_refund_id: refund.id }).eq('id', part.id).is('stripe_refund_id', null);
    if (error) throw new Error(error.message);
  }
  if (refund.status !== 'succeeded') return 'pending';
  const { data, error } = await supabaseAdmin.rpc('club_camp_refund_part_done', {
    p_part: part.id, p_stripe_refund: refund.id, p_on: orgDayKey(new Date((refund.created ?? Date.now() / 1000) * 1000).toISOString()), p_method: null, p_actor: null,
  });
  if (error) throw new Error(error.message);
  return data === true ? 'done' : 'none';
}

/** Stripe made a refund in the moment it stopped being owed (a lost dispute voided the part): nothing books it, the club is told once. */
async function tellVoidMade(part: CampRefundPart, refund: Stripe.Refund): Promise<void> {
  const { data } = await supabaseAdmin.from('club_camp_refund_parts').update({ stripe_refund_id: refund.id }).eq('id', part.id).is('stripe_refund_id', null).select('id');
  if (!data?.length) return;
  const at = await whoseRefund(part.refund_id);
  if (at) await tellCampPeople(at.org, at.record, MW.notice.inStripeUnknown.title(at.record.camp_name), MW.notice.inStripeUnknown.body(refund.amount ?? 0), { campRefundVoid: part.id });
}

/**
 * Ask Stripe for a part that is pending and unasked. Idempotent on the part's id, and one already made for it is adopted. A refusal
 * Stripe gives makes it the club's to send. Throws on a passing failure, so the sweep asks again.
 */
async function askStripe(seen: CampRefundPart): Promise<Answer> {
  if (seen.status !== 'pending' || seen.stripe_refund_id || !seen.online_payment_id) return 'none';
  // Read again just before money moves: a sweep's list can be minutes old, and a lost dispute or a returned debit may have voided
  // this part since (Stripe must never be asked for a refund the books no longer hold).
  const part = await partById(seen.id);
  if (!part || part.status !== 'pending' || part.stripe_refund_id || !part.online_payment_id) return 'none';
  if (!onlinePaymentsOn() || (await disputedPayments([part.online_payment_id])).size) return 'none';
  const { data: op, error } = await supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_payment_intent_id').eq('id', part.online_payment_id).maybeSingle();
  if (error) throw error;
  if (!op?.stripe_payment_intent_id) return 'none';
  const account = op.stripe_account_id as string, intent = op.stripe_payment_intent_id as string;
  const made = (await listRefunds(account, intent)).find(x => x.metadata?.club_camp_refund_part_id === part.id);
  let refund: Stripe.Refund;
  try {
    refund = made ?? await refundToCard({
      accountId: account, paymentIntentId: intent, amountCents: back(part), refundId: part.id, metadata: { club_camp_refund_part_id: part.id },
    });
  } catch (e) {
    if (!stripeRefused(e)) throw e;
    return failPart(part.id, refusalCode(e));
  }
  return takeAnswer(part, refund);
}

/** Parts asked one after another within a time budget; what is left is the daily sweep's. `tell`: Stripe's answer reaches people now. */
async function askParts(parts: readonly CampRefundPart[], tell: boolean, budgetMs = 20_000): Promise<void> {
  const until = Date.now() + budgetMs;
  for (const p of parts) {
    if (Date.now() > until) return;
    await quietly('a refund was not asked of Stripe (the sweep asks again)', async () => {
      const a = await askStripe(p);
      if (tell) await afterAnswer(p.id, a);
    });
  }
}

// ─── Telling people ─────────────────────────────────────────────────────────────────────────────────────────────────

/** Where the money of a refund is going, as a family's email says it: after it was tried, never before. */
async function whereLines(org: Org, record: CampRecord, parts: readonly CampRefundPart[]): Promise<string[]> {
  const live = parts.filter(p => p.status !== 'void');
  const [methods, contact] = await Promise.all([methodsOf(live.map(p => p.payment_id)), contactOf(org.id)]);
  const sum = (ps: readonly CampRefundPart[]) => ps.reduce((n, p) => n + back(p), 0);
  const online = live.filter(p => p.online_payment_id && (p.status === 'succeeded' || p.status === 'pending'));
  const lines: string[] = [];
  for (const rail of ['card', 'bank_debit'] as const) {
    const cents = sum(online.filter(p => railOf(methods.get(p.payment_id)) === rail));
    if (cents > 0) lines.push(E.online(org.name, record.camp_name, cents, rail));
  }
  const waits = sum(live.filter(p => p.status === 'waiting'));
  if (waits > 0) lines.push(E.waits(waits));
  for (const p of live.filter(x => x.status === 'by_hand' && x.online_payment_id)) lines.push(E.failed(org.name, record.camp_name, back(p), railOf(methods.get(p.payment_id)), contact));
  const direct = sum(live.filter(p => !p.online_payment_id));
  if (direct > 0) lines.push(E.byHand(org.name, record.camp_name, direct, contact));
  return lines;
}

/** The family's one email about a refund, claimed once; a send that didn't go releases the claim and the sweep tries again. */
async function tellFamilyOnce(refundId: string, more?: { n: number; keptCents: number }): Promise<boolean> {
  const at = await whoseRefund(refundId);
  if (!at || at.refund.family_told_at) return false;
  const { org, record, refund } = at;
  const parts = await partsOf(refundId);
  if (parts.every(p => p.status === 'void')) return false;
  const { data: claimed, error } = await supabaseAdmin.from('club_camp_refunds').update({ family_told_at: new Date().toISOString() }).eq('id', refundId).is('family_told_at', null).select('id');
  if (error) throw error;
  if (!claimed?.length) return false;
  let sent = false;
  try {
    const withdraw = refund.reason === 'withdraw';
    const lines = [
      ...(withdraw ? [E.withdrew(org.name, more?.n ?? 1)] : refund.reason === 'take_off' ? [E.takenOff(org.name)] : []),
      ...await whereLines(org, record, parts),
      ...(more && more.keptCents > 0 ? [E.kept(org.name, more.keptCents)] : []),
      ...(record.signup_id ? [E.page] : []),
    ];
    sent = await sendCampRecordMail(org, record, withdraw ? 'club_camp_withdraw_answer' : 'club_camp_refund', {
      subject: withdraw ? E.withdrawSubject(record.camp_name) : E.subject(org.name, record.camp_name), heading: withdraw ? E.withdrawHeading : E.heading,
      body: lines[0], more: lines.slice(1), extraHtml: noteHtml(refund),
    });
    const failed = parts.filter(p => p.status === 'by_hand' && p.online_payment_id && !p.failure_told_at).map(p => p.id);
    if (sent && failed.length) await supabaseAdmin.from('club_camp_refund_parts').update({ failure_told_at: new Date().toISOString() }).in('id', failed);
  } catch (e) {
    console.error('[camp-refund] the refund email did not send:', e instanceof Error ? e.message : String(e));
  }
  if (!sent && record.contact_email) await supabaseAdmin.from('club_camp_refunds').update({ family_told_at: null }).eq('id', refundId);
  return sent;
}

/** What follows Stripe's answer when nobody is at the window: the family told, a refund that didn't reach them, the club's notices. */
async function afterAnswer(partId: string, a: Answer): Promise<void> {
  if (a === 'none') return;
  const part = await partById(partId);
  const at = part ? await whoseRefund(part.refund_id) : null;
  if (!part || !at) return;
  const { refund, record, org } = at;
  if (a === 'failed') {
    const rail = railOf((await methodsOf([part.payment_id])).get(part.payment_id));
    if (refund.family_told_at) {
      const { data: claimed } = await supabaseAdmin.from('club_camp_refund_parts').update({ failure_told_at: new Date().toISOString() }).eq('id', part.id).is('failure_told_at', null).select('id');
      if (claimed?.length) {
        const sent = await sendCampRecordMail(org, record, 'club_camp_refund_didnt_reach', {
          subject: E.failedSubject(record.camp_name), heading: E.failedHeading(rail), body: E.failed(org.name, record.camp_name, back(part), rail, await contactOf(org.id)),
        }).catch(() => false);
        if (!sent) await supabaseAdmin.from('club_camp_refund_parts').update({ failure_told_at: null }).eq('id', part.id);
      }
    } else await tellFamilyOnce(refund.id);
    await tellCampPeople(org, record, MW.notice.failed.title(record.camp_name), MW.notice.failed.body(back(part), refundFailureWords(part.failure_reason)),
      { campRefundPartId: part.id }, 'card_refund_failed');
    return;
  }
  if (a === 'done' && refund.reason === 'stripe_dashboard') {
    await tellCampPeople(org, record, MW.notice.inStripe.title(record.camp_name), MW.notice.inStripe.body(back(part)), { campRefundPart: part.id });
  }
  if (!refund.family_told_at) { await tellFamilyOnce(refund.id); return; }
  // The family heard it was on its way; the credit note follows once every part is settled.
  if (a === 'done' && refund.settled_at && refund.note_body) {
    await sendCampRecordMail(org, record, 'club_camp_refund_recorded', {
      subject: E.subject(org.name, record.camp_name), heading: E.heading, body: E.noteFollows(record.camp_name), extraHtml: noteHtml(refund),
    }).catch(() => false);
  }
}

// ─── The club's presses ─────────────────────────────────────────────────────────────────────────────────────────────

export type CampRefundPress = { lines?: unknown; cents?: unknown; heldCents?: unknown; off?: unknown; keep?: unknown; request?: unknown };
export type CampRefundDone = { ok: true; offered: string[] } | { ok: false; status: number; error: string };

/**
 * Refund: the children's sessions chosen, how much goes back (up to what they hold), and whether they come off. With `request`, it
 * answers the family's request. `keep` (with 0): nothing goes back of what is still held for children who already left, and their
 * lines close, as they do when a child is taken off with nothing back (owner 2026-12-24; mig 678 `club_camp_keep` checks it again
 * under the lock). `heldCents` is what the window showed: money that moved meanwhile is shown again, never refunded on.
 */
export async function refundCampSignup(org: Org, eventId: string, signupId: string, body: CampRefundPress, actor: CampActor): Promise<CampRefundDone> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const ids = Array.isArray(body.lines) ? [...new Set(body.lines.filter((x): x is string => typeof x === 'string' && isUuid(x)))] : [];
  if (!ids.length) return no(400, MW.check.pick);
  const cents = Number(body.cents), off = body.off === true, keep = body.keep === true;
  if (!Number.isInteger(cents) || cents < 0 || (cents === 0 && !off && !keep) || (keep && (off || cents !== 0 || !!body.request))) return no(400, MW.check.amount);
  const record = await campRecordOfSignup(org.id, signupId);
  if (!record || record.event_id !== eventId) return no(409, MW.check.gone);
  const request = typeof body.request === 'string' && isUuid(body.request) ? body.request : null;
  if (request) {
    const { data: q } = await supabaseAdmin.from('club_camp_withdraw_requests').select('id').eq('id', request).eq('record_id', record.id).eq('state', 'open').maybeSingle();
    if (!q || !off) return no(409, MW.check.gone);
  }
  if (!(await closeCampPageOf(record.id))) return no(409, MW.check.paying);
  const money = [...(await readCampMoney(eventId, signupId)).values()].filter(m => m.line && ids.includes(m.line));
  const held = money.reduce((n, m) => n + m.heldCents, 0);
  if (money.length !== ids.length || held !== Number(body.heldCents)) return no(409, MW.check.gone);
  if (cents > held) return no(400, MW.check.refundTooMuch(held));
  if (cents > 0) {
    const refusal = await onlineRefusal(ids);
    if (refusal) return refusal;
  }
  const { data: rows, error: rowsError } = await supabaseAdmin.from('club_camp_child_sessions').select('id, child_id, state').in('id', money.map(m => m.row));
  if (rowsError) throw rowsError;
  if (off && (rows ?? []).some(r => !['review', 'accepted', 'offered', 'waitlist'].includes(r.state as string))) return no(409, MW.check.gone);
  if (!off) {
    const { data: lines, error: linesError } = await supabaseAdmin.from('club_camp_record_lines').select('id, closed_at').in('id', ids);
    if (linesError) throw linesError;
    const closed = new Set((lines ?? []).filter(l => l.closed_at).map(l => l.id as string)), state = new Map((rows ?? []).map(r => [r.id as string, r.state as CampChildState]));
    const back = money.map(m => { const s = state.get(m.row); return { state: s, heldCents: m.heldCents, clearingCents: m.clearingCents, giveBackCents: s ? campToGiveBack(s, m, closed.has(m.line!)) : 0 }; });
    // Only a child who left, and only while there is money to give back: a line the club already closed is settled.
    if (keep && back.some(b => !b.state || !isCampEnded(b.state) || b.giveBackCents <= 0)) return no(409, MW.check.gone);
    if (keep && back.some(b => b.clearingCents > 0)) return no(409, MW.refund.keepAfterClear);
    if (!keep && cents < held && campRefundMixed(back)) return no(400, MW.refund.oneAtATime);
  }
  if (keep) {
    const { error: keepError } = await supabaseAdmin.rpc('club_camp_keep', {
      p_org: org.id, p_record: record.id, p_lines: ids, p_held: held, p_actor: actor.id, p_actor_name: actor.name,
    });
    if (keepError) return campMoneyRefusal(keepError);
    await quietly('the email about money kept did not go', async () => sendCampRecordMail(org, record, 'club_camp_refund', {
      subject: E.offSubject(record.camp_name), heading: E.keptHeading, body: E.keptFor(org.name, held, new Set((rows ?? []).map(r => r.child_id as string)).size),
      more: [E.keptWhy(org.name), MW.email.questions(await contactOf(org.id), org.name)],
    }));
    await writeOrgAudit(org.id, actor.id, null, 'camp_refund', { eventId, signup: signupId, cents: 0, off: false, keptCents: held, refund: null });
    return { ok: true, offered: [] };
  }
  const { data, error } = await supabaseAdmin.rpc('club_camp_refund_open', {
    p_org: org.id, p_record: record.id, p_lines: ids, p_amount: cents, p_reason: request ? 'withdraw' : off ? 'take_off' : 'part', p_off: off,
    p_request: request, p_actor: actor.id, p_actor_name: actor.name,
  });
  if (error?.code === 'ES097') return no(409, MW.check.refundTooMuch(Number(error.details) || 0));
  if (error) return campMoneyRefusal(error);
  const out = data as { refundId: string | null; offered: string[] };
  const n = new Set((rows ?? []).map(r => r.child_id as string)).size, keptCents = off ? held - cents : 0;
  if (out.refundId) {
    await askParts(await partsOf(out.refundId), false);
    await quietly('the refund email did not go', () => tellFamilyOnce(out.refundId!, { n, keptCents }));
  } else if (off) {
    // Nothing goes back: the family still hears that a child came off, and why nothing is refunded.
    await quietly('the withdrawal email did not go', () => sendCampRecordMail(org, record, request ? 'club_camp_withdraw_answer' : 'club_camp_refund', {
      subject: request ? E.withdrawSubject(record.camp_name) : E.offSubject(record.camp_name), heading: request ? E.withdrawHeading : E.offHeading,
      body: request ? E.withdrew(org.name, n) : E.takenOff(org.name), more: [...(held > 0 ? [E.nothing(org.name)] : []), E.page],
    }));
  }
  if (request) await supabaseAdmin.from('club_camp_withdraw_requests').update({ family_told_at: new Date().toISOString() }).eq('id', request);
  await writeOrgAudit(org.id, actor.id, null, request ? 'camp_withdraw_yes' : 'camp_refund', { eventId, signup: signupId, cents, off, refund: out.refundId });
  return { ok: true, offered: out.offered ?? [] };
}

/** A press that sends money back online: refused while online payments are off, or while a payment on these sessions is disputed. */
async function onlineRefusal(lineIds: readonly string[]): Promise<{ ok: false; status: number; error: string } | null> {
  const shares = await fetchAllIn<{ payment: { online_payment_id: string | null; state: string } | null }>([...lineIds], (chunk, a, b) => supabaseAdmin
    .from('club_camp_payment_shares').select('payment:club_camp_payments(online_payment_id, state)').in('line_id', chunk).order('payment_id').range(a, b)
    .overrideTypes<{ payment: { online_payment_id: string | null; state: string } | null }[], { merge: false }>());
  const online = [...new Set(shares.flatMap(s => (s.payment?.online_payment_id && ['paid', 'clearing'].includes(s.payment.state) ? [s.payment.online_payment_id] : [])))];
  if (!online.length) return null;
  if (!onlinePaymentsOn()) return no(409, MW.check.switchOff);
  return (await disputedPayments(online)).size ? no(409, MW.check.disputed) : null;
}

/** "Say no" to a request to withdraw: the sign-up stays as it is, and the family is emailed the club's note. */
export async function declineCampWithdraw(org: Org, eventId: string, signupId: string, body: { request?: unknown; note?: unknown }, actor: CampActor): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const record = await campRecordOfSignup(org.id, signupId);
  const request = typeof body.request === 'string' && isUuid(body.request) ? body.request : null;
  if (!record || record.event_id !== eventId || !request) return no(409, MW.check.gone);
  const { data: q } = await supabaseAdmin.from('club_camp_withdraw_requests').select('id').eq('id', request).eq('record_id', record.id).maybeSingle();
  if (!q) return no(409, MW.check.gone);
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 300) : '';
  const { error } = await supabaseAdmin.rpc('club_camp_withdraw_close', {
    p_org: org.id, p_request: request, p_drop: false, p_note: note || null, p_actor: actor.id, p_actor_name: actor.name,
  });
  if (error) return campMoneyRefusal(error);
  await quietly('the answer to a request did not go', async () => {
    const sent = await sendCampRecordMail(org, record, 'club_camp_withdraw_answer', {
      subject: E.withdrawSubject(record.camp_name), heading: E.withdrawHeading, body: E.no(org.name),
      more: [...(note ? [E.noNote(org.name, note)] : []), MW.email.questions(await contactOf(org.id), org.name)],
    });
    if (sent) await supabaseAdmin.from('club_camp_withdraw_requests').update({ family_told_at: new Date().toISOString() }).eq('id', request);
  });
  await writeOrgAudit(org.id, actor.id, null, 'camp_withdraw_no', { eventId, signup: signupId });
  return { ok: true };
}

/** "Mark refunded": the club sent a part itself, on a day and a way. The family is emailed, with its credit note. */
export async function markCampRefunded(org: Org, eventId: string, signupId: string, body: { part?: unknown; on?: unknown; method?: unknown }, actor: CampActor): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const part = typeof body.part === 'string' && isUuid(body.part) ? await partById(body.part) : null;
  const at = part ? await whoseRefund(part.refund_id) : null;
  if (!part || !at || at.record.org_id !== org.id || at.record.event_id !== eventId || at.record.signup_id !== signupId) return no(409, MW.check.gone);
  const on = typeof body.on === 'string' ? body.on : null, method = typeof body.method === 'string' ? body.method : null;
  // How the club sent it is required (the Mark refunded window always asks): a missing one would pass the database's `not in` test
  // as NULL and file the part under the payment's own method.
  if (!(PAY_METHODS as readonly unknown[]).includes(method)) return no(400, MW.check.refundRefused);
  const { data: done, error } = await supabaseAdmin.rpc('club_camp_refund_marked', { p_org: org.id, p_part: part.id, p_on: on, p_method: method, p_actor: actor.id });
  // 22007 / 22008: not a day at all.
  if (error) return error.code === 'ES037' || error.code === '22007' || error.code === '22008' ? no(400, MW.check.refundRefused) : campMoneyRefusal(error);
  if (done === true) {
    await quietly('the recorded refund’s email did not go', async () => {
      const now = await refundById(at.refund.id);
      if (now) await sendCampRecordMail(org, at.record, 'club_camp_refund_recorded', {
        subject: E.subject(org.name, at.record.camp_name), heading: E.heading,
        body: E.sent(org.name, at.record.camp_name, back(part), on!, method as CampMethod), extraHtml: noteHtml(now),
      });
    });
    await writeOrgAudit(org.id, actor.id, null, 'camp_refund_marked', { eventId, signup: signupId, part: part.id });
  }
  return { ok: true };
}

// ─── The family asks to withdraw (C11) ──────────────────────────────────────────────────────────────────────────────

export async function askCampWithdraw(org: Org, signup: { id: string; version: number }, rows: unknown): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const ids = Array.isArray(rows) ? [...new Set(rows.filter((x): x is string => typeof x === 'string' && isUuid(x)))] : [];
  if (!ids.length) return no(400, MW.ask.choose);
  const { data, error } = await supabaseAdmin.rpc('club_camp_withdraw_ask', { p_org: org.id, p_signup: signup.id, p_version: signup.version, p_rows: ids });
  if (error?.code === 'ES003' || error?.code === 'ES092') return no(409, MW.check.gone);
  if (error) throw error;
  await quietly('the club was not told of a request', () => tellAsked(data as string));
  return { ok: true };
}

async function tellAsked(requestId: string): Promise<void> {
  const { data: claimed, error } = await supabaseAdmin.from('club_camp_withdraw_requests').update({ club_told_at: new Date().toISOString() })
    .eq('id', requestId).eq('state', 'open').is('club_told_at', null).select('record_id');
  if (error) throw error;
  if (!claimed?.length) return;
  const record = await campRecordById(claimed[0].record_id as string);
  const org = record ? await campOrgOf(record.org_id) : null;
  if (!record || !org) return;
  // Asked again before an answer adds to the one request: one notice, not two.
  if (await hasRecentNotification(org.id, 'event_withdraw_request', { campRequestId: requestId }, EVER)) return;
  const went = await tellCampPeople(org, record, MW.notice.asked.title(record.camp_name), MW.notice.asked.body, { campRequestId: requestId }, 'event_withdraw_request');
  if (!went) await supabaseAdmin.from('club_camp_withdraw_requests').update({ club_told_at: null }).eq('id', requestId);
}

/** The family takes its request back: nothing changes, and nobody is emailed. */
export async function dropCampWithdraw(org: Org, signupId: string): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const record = await campRecordOfSignup(org.id, signupId);
  const { data: q } = record
    ? await supabaseAdmin.from('club_camp_withdraw_requests').select('id').eq('record_id', record.id).eq('state', 'open').maybeSingle() : { data: null };
  if (!q) return no(409, MW.check.gone);
  const { error } = await supabaseAdmin.rpc('club_camp_withdraw_close', { p_org: org.id, p_request: q.id, p_drop: true, p_note: null, p_actor: null, p_actor_name: null });
  return error ? campMoneyRefusal(error) : { ok: true };
}

export type CampRequest = { id: string; lines: string[]; askedOn: string };
/** The open request on a record, and a "no" from the last two weeks that nothing has followed. */
export async function readCampRequests(recordId: string): Promise<{ open: CampRequest | null; declined: { note: string | null } | null }> {
  const { data, error } = await supabaseAdmin.from('club_camp_withdraw_requests').select('id, state, line_ids, answer_note, asked_at, answered_at').eq('record_id', recordId)
    .order('asked_at', { ascending: false }).limit(5);
  if (error) throw error;
  const rows = (data ?? []) as { id: string; state: string; line_ids: string[]; answer_note: string | null; asked_at: string; answered_at: string | null }[];
  const open = rows.find(r => r.state === 'open'), last = rows[0], twoWeeks = Date.now() - 14 * 86_400_000;
  return {
    open: open ? { id: open.id, lines: open.line_ids, askedOn: orgDayKey(open.asked_at) } : null,
    declined: last?.state === 'declined' && last.answered_at && Date.parse(last.answered_at) > twoWeeks ? { note: last.answer_note } : null,
  };
}

// ─── A cancelled session or camp gives everything back ──────────────────────────────────────────────────────────────

/**
 * Everything held for children in a cancelled session (or a cancelled camp) goes back, the family's card fee too. Idempotent: what
 * was already given back holds nothing, and a child who left first (their money kept under the policy) is left alone. Answers each
 * sign-up's refund, for the cancel's own email; the money is asked of Stripe by `sendCampRefunds` after that email.
 */
export async function openCancelledCampRefunds(orgId: string, eventId: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const [{ data: camp, error }, sessions] = await Promise.all([
    supabaseAdmin.from('club_events').select('cancelled_at').eq('id', eventId).eq('org_id', orgId).maybeSingle(),
    fetchAll<{ id: string; cancelled_at: string | null }>((a, b) => supabaseAdmin.from('club_event_sessions').select('id, cancelled_at').eq('event_id', eventId).order('id').range(a, b)),
  ]);
  if (error) throw error;
  if (!camp) return out;
  const gone = new Set(sessions.filter(s => camp.cancelled_at || s.cancelled_at).map(s => s.id));
  if (!gone.size) return out;
  const [money, rows] = await Promise.all([
    readCampMoney(eventId, null),
    fetchAll<{ id: string; session_id: string }>((a, b) => supabaseAdmin.from('club_camp_child_sessions').select('id, session_id').eq('event_id', eventId).order('id').range(a, b)),
  ]);
  const held = rows.filter(r => gone.has(r.session_id)).flatMap(r => { const m = money.get(r.id); return m?.line && m.heldCents > 0 ? [{ line: m.line, signupId: m.signupId }] : []; });
  if (!held.length) return out;
  const open = new Set((await fetchAllIn<{ id: string }>(held.map(m => m.line), (chunk, a, b) => supabaseAdmin.from('club_camp_record_lines')
    .select('id').in('id', chunk).is('closed_at', null).order('id').range(a, b))).map(l => l.id));
  const bySignup = new Map<string, string[]>();
  for (const m of held) if (open.has(m.line)) bySignup.set(m.signupId, [...(bySignup.get(m.signupId) ?? []), m.line]);
  for (const [signupId, lines] of bySignup) {
    await quietly('a cancelled session’s refund did not open (the sweep opens it)', async () => {
      const record = await campRecordOfSignup(orgId, signupId);
      if (!record || !(await closeCampPageOf(record.id))) return;
      const { data, error: openError } = await supabaseAdmin.rpc('club_camp_refund_open', {
        p_org: orgId, p_record: record.id, p_lines: lines, p_amount: null, p_reason: 'cancel', p_off: false, p_request: null, p_actor: null, p_actor_name: null,
      });
      if (openError) throw new Error(openError.message);
      const id = (data as { refundId: string | null }).refundId;
      if (id) out.set(signupId, id);
    });
  }
  return out;
}

/** What the cancel's email says about a sign-up's money. */
export async function cancelledRefundLines(org: Org, refundId: string): Promise<string[]> {
  const at = await whoseRefund(refundId);
  if (!at) return [];
  const parts = (await partsOf(refundId)).filter(p => p.status !== 'void');
  const online = parts.filter(p => p.online_payment_id).reduce((n, p) => n + back(p), 0);
  const direct = parts.filter(p => !p.online_payment_id).reduce((n, p) => n + back(p), 0);
  return [
    ...(online > 0 ? [MW.email.cancelled(online)] : []),
    ...(direct > 0 ? [E.byHand(org.name, at.record.camp_name, direct, await contactOf(org.id))] : []),
  ];
}
/** The cancel's own email carried it: no second email about the same money. */
export async function markCampRefundsTold(refundIds: readonly string[]): Promise<void> {
  if (refundIds.length) await supabaseAdmin.from('club_camp_refunds').update({ family_told_at: new Date().toISOString() }).in('id', [...refundIds]).is('family_told_at', null);
}

/** Ask Stripe for these refunds' parts, and tell people what it answered (each family once). */
export async function sendCampRefunds(refundIds: readonly string[], budgetMs?: number): Promise<void> {
  if (!refundIds.length) return;
  const parts = await fetchAllIn<CampRefundPart>([...refundIds], (chunk, a, b) => supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS)
    .in('refund_id', chunk).eq('status', 'pending').is('stripe_refund_id', null).order('id').range(a, b));
  await askParts(parts, true, budgetMs);
  for (const id of refundIds) await quietly('a refund email did not go', () => tellFamilyOnce(id));
}

// ─── What the landing, the webhook and the daily job call ───────────────────────────────────────────────────────────

/** A payment that just landed: what was cancelled while the family paid goes back, a refund waiting on a debit goes out, and the club
 *  hears of money for a child who had left. Never throws. */
export async function afterCampPaymentIn(onlinePaymentId: string): Promise<void> {
  await quietly('what follows a camp payment did not finish (the sweep does)', async () => {
    const { data: pay } = await supabaseAdmin.from('club_camp_payments').select('id, record_id').eq('online_payment_id', onlinePaymentId).maybeSingle();
    const record = pay ? await campRecordById(pay.record_id as string) : null;
    if (!pay || !record) return;
    if (record.event_id) await sendCampRefunds([...(await openCancelledCampRefunds(record.org_id, record.event_id)).values()]);
    await sendWaitingCampParts(onlinePaymentId);
    if (!record.event_id || !record.signup_id) return;
    const [money, rows, shares, org] = await Promise.all([
      readCampMoney(record.event_id, record.signup_id),
      supabaseAdmin.from('club_camp_child_sessions').select('id, state').eq('event_id', record.event_id).in('state', ['withdrawn', 'declined', 'lapsed']),
      supabaseAdmin.from('club_camp_payment_shares').select('line_id').eq('payment_id', pay.id),
      campOrgOf(record.org_id),
    ]);
    const covered = new Set((shares.data ?? []).map(s => s.line_id as string));
    const left = (rows.data ?? []).some(r => { const m = money.get(r.id as string); return !!m?.line && covered.has(m.line) && m.heldCents > 0; });
    if (left && org && !(await hasRecentNotification(org.id, 'event_refund', { campLeft: onlinePaymentId }, EVER))) {
      await tellCampPeople(org, record, MW.notice.left.title(record.camp_name), MW.notice.left.body, { campLeft: onlinePaymentId });
    }
  });
}

/** Parts that waited for a debit to clear or a dispute to close go out now: this payment's, or (the sweep) released for later. */
export async function sendWaitingCampParts(onlinePaymentId?: string): Promise<void> {
  await quietly('a waiting refund was not asked (the sweep asks again)', async () => {
    const { error } = await supabaseAdmin.rpc('club_camp_refund_parts_release');
    if (error) throw new Error(error.message);
    if (!onlinePaymentId) return;
    const { data, error: readError } = await supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS).eq('online_payment_id', onlinePaymentId)
      .eq('status', 'pending').is('stripe_refund_id', null).order('created_at');
    if (readError) throw readError;
    await askParts((data ?? []) as unknown as CampRefundPart[], true);
  });
}

/**
 * A refund event on a camp's payment: ours (by Stripe's id or our id on its metadata) takes Stripe's answer; anything else is a
 * refund the club made in its own Stripe account, recorded against what that payment still holds. Throws on a failed read or write,
 * so Stripe sends it again.
 */
export async function applyCampRefundEvent(op: { id: string; org_id: string }, refund: Stripe.Refund): Promise<void> {
  const mine = refund.metadata?.club_camp_refund_part_id;
  const byStripe = await supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS).eq('stripe_refund_id', refund.id).maybeSingle();
  if (byStripe.error) throw new Error(`Camp refund will retry: ${byStripe.error.message}`);
  let part = byStripe.data as CampRefundPart | null;
  if (!part && typeof mine === 'string' && isUuid(mine)) {
    const own = await partById(mine);
    if (own?.online_payment_id === op.id) part = own;
  }
  if (!part) {
    if (refund.status === 'failed' || refund.status === 'canceled') return; // it moved no money
    const { data: id, error } = await supabaseAdmin.rpc('club_camp_refund_from_stripe', { p_online_payment: op.id, p_stripe_refund: refund.id, p_total: refund.amount });
    if (error) throw new Error(`Camp refund will retry: ${error.message}`);
    if (!id) { await tellUnrecorded(op, refund); return; }
    part = await partById(id as string);
  }
  if (!part) return;
  const { id: partId } = part;
  const a = await takeAnswer(part, refund);
  await quietly('what follows a refund’s answer did not finish', () => afterAnswer(partId, a));
}

/** A refund in the club's Stripe account that nothing here is left for: told once, for a person to look at. */
async function tellUnrecorded(op: { id: string; org_id: string }, refund: Stripe.Refund): Promise<void> {
  const { data: pay } = await supabaseAdmin.from('club_camp_payments').select('record_id').eq('online_payment_id', op.id).maybeSingle();
  const [record, org] = await Promise.all([pay ? campRecordById(pay.record_id as string) : null, campOrgOf(op.org_id)]);
  if (!org || !record || await hasRecentNotification(org.id, 'event_refund', { campStripeRefund: refund.id }, EVER)) return;
  await tellCampPeople(org, record, MW.notice.inStripeUnknown.title(record.camp_name), MW.notice.inStripeUnknown.body(refund.amount ?? 0), { campStripeRefund: refund.id });
}

/** The daily job: what a press, a webhook or a landing left behind. Each step alone, so one failure never stops the rest. */
export async function runCampRefundSweep(now = new Date()): Promise<{ asked: number; read: number; told: number; cancelled: number }> {
  const out = { asked: 0, read: 0, told: 0, cancelled: 0 };
  const before = new Date(now.getTime() - 10 * 60_000).toISOString();
  await sendWaitingCampParts();
  await quietly('the sweep of cancelled sessions failed', async () => {
    // Only a camp with something cancelled (the whole camp or one session) can open a refund here, and only one somebody paid
    // for (its records name it): find those first, never every camp record there is.
    const [camps, sessions] = await Promise.all([
      fetchAll<{ id: string }>((a, b) => supabaseAdmin.from('club_events').select('id').in('kind', ['camp', 'clinic'])
        .not('cancelled_at', 'is', null).order('id').range(a, b)),
      fetchAll<{ id: string; event_id: string }>((a, b) => supabaseAdmin.from('club_event_sessions').select('id, event_id')
        .not('cancelled_at', 'is', null).order('id').range(a, b)),
    ]);
    const cancelled = [...new Set([...camps.map(c => c.id), ...sessions.map(s => s.event_id)])];
    const paid = await fetchAllIn<{ id: string; org_id: string; event_id: string }>(cancelled, (chunk, a, b) => supabaseAdmin.from('club_camp_records')
      .select('id, org_id, event_id').in('event_id', chunk).order('id').range(a, b));
    for (const [eventId, orgId] of new Map(paid.map(r => [r.event_id, r.org_id]))) {
      const opened = await openCancelledCampRefunds(orgId, eventId);
      out.cancelled += opened.size;
      await sendCampRefunds([...opened.values()]);
    }
  });
  await quietly('the sweep of refunds failed', async () => {
    const { data, error } = await supabaseAdmin.from('club_camp_refund_parts').select(CAMP_PART_COLUMNS).eq('status', 'pending').lte('created_at', before).order('created_at').limit(300);
    if (error) throw error;
    for (const p of (data ?? []) as unknown as CampRefundPart[]) {
      await quietly('a refund in the sweep', async () => {
        if (!p.stripe_refund_id) { out.asked += 1; await afterAnswer(p.id, await askStripe(p)); return; }
        const { data: op } = await supabaseAdmin.from('online_payments').select('stripe_account_id').eq('id', p.online_payment_id!).maybeSingle();
        if (!op) return;
        out.read += 1;
        await afterAnswer(p.id, await takeAnswer(p, await retrieveRefund(op.stripe_account_id as string, p.stripe_refund_id)));
      });
    }
  });
  await quietly('the sweep of refund emails failed', async () => {
    const since = new Date(now.getTime() - 15 * 86_400_000).toISOString();
    const [refunds, asks] = await Promise.all([
      supabaseAdmin.from('club_camp_refunds').select('id').is('family_told_at', null).gte('created_at', since).lte('created_at', before).limit(200),
      supabaseAdmin.from('club_camp_withdraw_requests').select('id').eq('state', 'open').is('club_told_at', null).lte('asked_at', before).limit(200),
    ]);
    for (const r of refunds.data ?? []) if (await tellFamilyOnce(r.id as string)) out.told += 1;
    for (const q of asks.data ?? []) await tellAsked(q.id as string);
  });
  return out;
}
