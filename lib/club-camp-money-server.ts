import 'server-only';
/**
 * A CAMP'S MONEY, COMING IN — the server's door (Board Ready Stage 7 Session 4; C10, C14, C15; owner rulings 2026-12-21; mig 668).
 * What a sign-up owes and has paid, its one payment page, Mark received and its Undo, and what the family and the club are told once
 * Stripe has answered. The landing lives in lib/online-payment-landing.ts (`landCamp`), which calls the steps here; nothing here
 * imports it. Money going back is lib/club-camp-refund-server.ts.
 *
 *   · Every figure is the database's (`club_camp_money`, `club_camp_due`); the write functions work it again inside the sign-up's lock.
 *   · The family's doors ask the camps hold (`campsOpen()`), and so do the club's. The steps after Stripe answers do NOT: money that
 *     arrives always lands, whatever the switch says.
 *   · Nothing about a person reaches Stripe (/legal MUST): the camp's name and our ids, the contact's address for Stripe's own page.
 *   · No email names a child (/legal MUST 1).
 */
import { randomUUID } from 'crypto';
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { campsOpen } from './camps-open';
import { canOpen, toDollars } from './online-payment-fee';
import { createCheckout, expireCheckout } from './stripe-connect';
import { closeOpenPage, markPageExpired } from './stripe-page-close';
import { debitReasonWords, readEventCardClub } from './club-event-card-server';
import type { PayRail } from './club-event-card';
import { campCharge, campPayChoices, type CampDueRow, type CampPayWhat, type CampRowMoney } from './club-camp-money';
import { CAMP_MONEY_WORDS as MW, type CampMethod } from './club-camp-money-words';
import { sendCampRecordMail, type CampMailRecord } from './club-camp-mail';
import { campSignupPath, campSignupToken } from './club-camp-link';
import { eventMoneyPeople, campNoticeHref } from './money-notice-people';
import { notify } from './notify';
import { writeOrgAudit } from './org-audit';
import { isCalendarDate, tournamentToday } from './timezone';
import { PAY_METHODS } from './club-event-paid-words';
import type { CampChildState } from './club-camp-signup';

type Org = { id: string; name: string; slug: string };
export type CampActor = { id: string; name: string };
export type CampMoneyAct = { ok: true } | { ok: false; status: number; error: string };
const no = (status: number, error: string) => ({ ok: false as const, status, error });
const cents = (n: unknown): number => Number(n) || 0;

// ─── What is owed and paid ──────────────────────────────────────────────────────────────────────────────────────────

export type CampMoneyRow = CampRowMoney & { signupId: string; state: CampChildState; /** Given back, and owed again. */ backOwedCents: number };

/** Every child-and-session's money, for one sign-up or the whole camp, by its row. */
export async function readCampMoney(eventId: string, signupId: string | null): Promise<Map<string, CampMoneyRow>> {
  const { data, error } = await supabaseAdmin.rpc('club_camp_money', { p_event: eventId, p_signup: signupId });
  if (error) throw error;
  return new Map(((data ?? []) as Record<string, string | number | null>[]).map(r => [r.row_id as string, {
    row: r.row_id as string, line: (r.line_id as string | null) ?? null, signupId: r.signup_id as string, state: r.state as CampChildState,
    priceCents: cents(r.price_cents), depositCents: r.deposit_cents == null ? null : Number(r.deposit_cents),
    paidCents: cents(r.paid_cents), clearingCents: cents(r.clearing_cents), openingCents: cents(r.opening_cents),
    backCents: cents(r.back_cents), backOwedCents: cents(r.back_owed_cents), goingCents: cents(r.going_cents), heldCents: cents(r.held_cents), owedCents: cents(r.owed_cents),
  }]));
}

/** The lines whose family was promised everything back (a dearer session the club moved the child to, unasked), while that stands (mig 683). */
export async function readCampFullBack(recordId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.rpc('club_camp_full_back_lines', { p_record: recordId });
  if (error) throw error;
  return new Set(((data ?? []) as { line_id: string }[]).map(r => r.line_id));
}

/** What a payment made now would cover. */
export async function readCampDue(signupId: string): Promise<CampDueRow[]> {
  const { data, error } = await supabaseAdmin.rpc('club_camp_due', { p_signup: signupId });
  if (error) throw error;
  return ((data ?? []) as { row_id: string; due_cents: number; owed_cents: number }[])
    .map(r => ({ row: r.row_id, dueCents: cents(r.due_cents), owedCents: cents(r.owed_cents) }));
}

/** The paid record of a sign-up, as this module and the refunds read it. */
export type CampRecord = CampMailRecord & {
  camp_kind: 'camp' | 'clinic'; contact_name: string | null; seller_name: string; seller_address: string | null; tax_class: 'taxable' | 'exempt' | 'none';
  tax_name: 'GST' | 'HST' | null; tax_rate_bp: number | null; refund_policy: string; refund_fixed_line: string | null;
};
export const CAMP_RECORD_COLUMNS = 'id, org_id, event_id, signup_id, ref, camp_name, camp_kind, contact_name, contact_email, seller_name, seller_address, tax_class, tax_name, tax_rate_bp, refund_policy, refund_fixed_line, link_version';

/** Null: a camp that was free when this sign-up was made, or another club's. */
export async function campRecordOfSignup(orgId: string, signupId: string): Promise<CampRecord | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_records').select(CAMP_RECORD_COLUMNS).eq('org_id', orgId).eq('signup_id', signupId).maybeSingle();
  if (error) throw error;
  return data as CampRecord | null;
}
export async function campRecordById(id: string): Promise<CampRecord | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_records').select(CAMP_RECORD_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as CampRecord | null;
}

export type CampPayment = {
  id: string; record_id: string; state: 'open' | 'clearing' | 'paid' | 'expired' | 'returned' | 'undone' | 'reversed'; method: CampMethod; what: 'deposits' | 'all' | 'part';
  amount_cents: number; tax_cents: number; fee_payer: 'family' | 'club' | null; fee_cents: number; fee_tax_cents: number; reference: string | null;
  paid_on: string | null; open_until: string | null; online_payment_id: string | null; by_name: string | null; undone_by_name: string | null;
  copy_emailed_at: string | null; created_at: string;
};
export const CAMP_PAYMENT_COLUMNS = 'id, record_id, state, method, what, amount_cents, tax_cents, fee_payer, fee_cents, fee_tax_cents, reference, paid_on, open_until, online_payment_id, by_name, undone_by_name, copy_emailed_at, created_at';
/** What the family was charged for one payment. */
const campChargeOf = (p: Pick<CampPayment, 'amount_cents' | 'fee_cents' | 'fee_payer'>) => p.amount_cents + (p.fee_payer === 'family' ? p.fee_cents : 0);

async function paymentAndRecord(onlinePaymentId: string): Promise<{ pay: CampPayment; record: CampRecord } | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_payments').select(CAMP_PAYMENT_COLUMNS).eq('online_payment_id', onlinePaymentId).maybeSingle();
  if (error) throw error;
  const pay = data as CampPayment | null;
  const record = pay ? await campRecordById(pay.record_id) : null;
  return pay && record ? { pay, record } : null;
}
async function paymentOf(onlinePaymentId: string): Promise<{ pay: CampPayment; record: CampRecord; org: Org } | null> {
  const p = await paymentAndRecord(onlinePaymentId);
  const org = p ? await campOrgOf(p.record.org_id) : null;
  return p && org ? { ...p, org } : null;
}

export async function campOrgOf(orgId: string): Promise<Org | null> {
  const { data, error } = await supabaseAdmin.from('organizations').select('id, name, slug').eq('id', orgId).maybeSingle();
  if (error) throw error;
  return data as Org | null;
}

/** The record an online payment is for, as the landing's notices name it: the camp, never a person. Null when it isn't a camp's. */
export async function campOfPayment(onlinePaymentId: string): Promise<{ camp: string; ref: string; contact: string | null; eventId: string | null; signupId: string | null } | null> {
  const p = await paymentAndRecord(onlinePaymentId); // the notices name the camp: no club read
  return p ? { camp: p.record.camp_name, ref: p.record.ref, contact: p.record.contact_name, eventId: p.record.event_id, signupId: p.record.signup_id } : null;
}

// ─── The payment page (C10: one press pays every child and session) ─────────────────────────────────────────────────

/** A camp's page is open 32 minutes; the database counts it open 36, the webhook's slack (paid events' figures). */
const PAGE_SECONDS = 32 * 60;
const HELD_MS = 36 * 60 * 1000;

/** The sign-up's open page, closed: null when there is none left open. 'paid' / 'clearing': it completed meanwhile, and its landing answers. */
async function closeCampPage(recordId: string): Promise<'paid' | 'clearing' | 'busy' | null> {
  const { data, error } = await supabaseAdmin.from('club_camp_payments').select('id, online_payment_id').eq('record_id', recordId).eq('state', 'open').maybeSingle();
  if (error) throw error;
  const op = data?.online_payment_id as string | null | undefined;
  if (!op) return null;
  const { data: online, error: onlineError } = await supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_checkout_session_id, status').eq('id', op).maybeSingle();
  if (onlineError) throw onlineError;
  if (online?.status === 'open' && online.stripe_checkout_session_id) {
    const end = await closeOpenPage(online.stripe_account_id as string, online.stripe_checkout_session_id as string);
    if (end !== 'closed') return end;
    await markPageExpired(op);
  } else if (online && online.status !== 'expired') return online.status === 'clearing' ? 'clearing' : 'paid';
  await campPageExpired(op);
  return null;
}

async function campPaidUnrecorded(recordId: string): Promise<boolean> {
  const { data: pays, error } = await supabaseAdmin.from('club_camp_payments').select('online_payment_id').eq('record_id', recordId)
    .in('state', ['open', 'clearing', 'expired']).not('online_payment_id', 'is', null);
  if (error) throw error;
  if (!pays?.length) return false;
  const { count, error: onlineError } = await supabaseAdmin.from('online_payments').select('id', { count: 'exact', head: true })
    .in('id', pays.map(x => x.online_payment_id as string)).eq('status', 'paid').is('landed_at', null);
  if (onlineError) throw onlineError;
  return (count ?? 0) > 0;
}

/** Stripe closed the page unpaid, or the family left it: the payment ends and the children stay as they were. */
export async function campPageExpired(onlinePaymentId: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc('club_camp_online_expired', { p_online_payment: onlinePaymentId });
  if (error) throw new Error(error.message);
}

/** Back from the page unpaid ("?left=1"). True once nothing is open. */
export async function leaveCampPage(orgId: string, signupId: string): Promise<boolean> {
  const record = await campRecordOfSignup(orgId, signupId);
  return !record || (await closeCampPage(record.id)) === null;
}

/** Before the club refunds, cancels or takes a child off: a page the family has open is closed first. False: they are paying now. */
export const closeCampPageOf = async (recordId: string): Promise<boolean> => (await closeCampPage(recordId)) === null;

/**
 * "Pay $105.00 by card": the one page for what the family chose. `centsShown` is what the button said, so a figure that moved
 * (the rest-due day passed, a child accepted meanwhile) is shown again and never charged. Asked of Stripe first and recorded after
 * (the shipped order); any failure closes what opened.
 */
export async function openCampPage(p: {
  org: Org; eventSlug: string; origin: string; signup: { id: string; version: number }; what: unknown; rail: unknown; centsShown: unknown;
}): Promise<{ ok: true; url: string } | { ok: false; status: number; error: string }> {
  if (!campsOpen()) return no(404, 'Not found');
  const what: CampPayWhat | null = p.what === 'deposits' || p.what === 'all' ? p.what : null;
  const rail: PayRail | null = p.rail === 'card' || p.rail === 'bank_debit' ? p.rail : null;
  if (!what || !rail) return no(400, MW.pay.changed);
  const [record, club] = await Promise.all([campRecordOfSignup(p.org.id, p.signup.id), readEventCardClub(p.org.id)]);
  if (!record || club.kind !== 'card') return no(409, MW.pay.changed);
  if (!club.ready || (rail === 'bank_debit' && !club.bank)) return no(409, MW.pay.paused(p.org.name));
  // Paid at Stripe but never recorded (a person settles it): never charged twice for it.
  if (await campPaidUnrecorded(record.id)) return no(409, MW.pay.received(p.org.name));
  const open = await closeCampPage(record.id);
  if (open) return no(409, open === 'busy' ? MW.pay.elsewhere : MW.pay.changed);
  const choice = campPayChoices(await readCampDue(p.signup.id)).find(c => c.what === what);
  if (!choice) return no(409, MW.pay.changed);
  const c = campCharge(choice.cents, record.tax_class === 'taxable' ? record.tax_rate_bp : null, club.feePayer, rail);
  if (c.chargeCents !== Number(p.centsShown)) return no(409, MW.pay.changed);
  const token = campSignupToken(p.signup.id, p.signup.version);
  if (!token || !canOpen({ feeCents: c.feeCents, totalCents: c.chargeCents, applicationFeeCents: c.applicationFeeCents })) return no(409, MW.pay.couldntOpen);
  const id = randomUUID();
  // The camp and what it is, never a child (/legal MUST 1); the club's name is on the page already (its own account).
  const line = `${record.camp_name}: ${what === 'deposits' && !choice.whole ? 'deposits' : 'camp fees'}`.slice(0, 200);
  const back = `${p.origin}${campSignupPath(p.org.slug, p.eventSlug, token)}`;
  const now = Date.now();
  let session: Stripe.Checkout.Session;
  try {
    session = await createCheckout({
      accountId: club.stripeAccountId, currency: 'cad', rail,
      lines: [{ name: line, amountCents: choice.cents }, ...(club.feePayer === 'family' ? [{ name: 'Processing fee', amountCents: c.feeCents }] : [])],
      applicationFeeCents: c.applicationFeeCents, payerEmail: record.contact_email,
      successUrl: `${back}?paid={CHECKOUT_SESSION_ID}`, cancelUrl: `${back}?left=1`, description: line,
      // Ids and the rail only (/accounting Q7, /legal must-have 5).
      metadata: { online_payment_id: id, org_id: p.org.id, flow: 'camp', rail },
      idempotencyKey: `checkout:${id}`, expiresAt: Math.floor(now / 1000) + PAGE_SECONDS,
    });
  } catch {
    return no(502, MW.pay.couldntOpen);
  }
  const { error } = await supabaseAdmin.rpc('club_camp_online_open', {
    p_id: id, p_org: p.org.id, p_signup: p.signup.id, p_version: p.signup.version, p_what: what, p_rail: rail, p_amount: choice.cents,
    p_fee_payer: club.feePayer, p_fee: c.feeCents, p_application_fee: toDollars(c.applicationFeeCents), p_fee_pct: c.pctBps / 100,
    p_fee_flat: toDollars(c.flatCents), p_livemode: club.livemode, p_stripe_account: club.stripeAccountId, p_session: session.id,
    p_description: line, p_open_until: new Date(now + HELD_MS).toISOString(),
  });
  if (error || !session.url) {
    await expireCheckout(club.stripeAccountId, session.id).catch(() => null);
    if (error && error.code !== 'ES003' && error.code !== 'ES097' && error.code !== 'ES098') console.error('[camp-money] a payment page was not recorded:', error.message);
    return no(409, error?.code === 'ES098' ? MW.pay.elsewhere : error?.code === 'ES097' || error?.code === 'ES003' ? MW.pay.changed : MW.pay.couldntOpen);
  }
  return { ok: true, url: session.url };
}

// ─── After Stripe answers (called by the landing) ───────────────────────────────────────────────────────────────────

/** The sessions a payment covers, each once, in its order. */
async function sessionsOf(paymentId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('club_camp_payment_shares').select('line:club_camp_record_lines(session_name, session_first)').eq('payment_id', paymentId);
  if (error) throw error;
  const lines = ((data ?? []) as unknown as { line: { session_name: string; session_first: string } | null }[]).flatMap(r => (r.line ? [r.line] : []));
  return [...new Set(lines.sort((a, b) => a.session_first.localeCompare(b.session_first)).map(l => l.session_name))];
}

/** A bank debit finished Stripe's page: "Your bank payment is clearing", told on the first delivery only. */
export async function campDebitStarted(onlinePaymentId: string, tell = true): Promise<void> {
  const { data: step, error } = await supabaseAdmin.rpc('club_camp_online_clearing', { p_online_payment: onlinePaymentId });
  if (error) throw new Error(error.message);
  // Landing in the same breath: "Payment received" says it all.
  if (step !== 'clearing' || !tell) return;
  try {
    const p = await paymentOf(onlinePaymentId);
    if (!p) return;
    const E = MW.email.clearing;
    await sendCampRecordMail(p.org, p.record, 'club_camp_payment_clearing', {
      subject: E.subject(p.record.camp_name), heading: E.heading, body: E.body(p.org.name, p.record.camp_name, campChargeOf(p.pay)), more: [E.ifNot],
    });
  } catch (e) {
    console.error('[camp-money] the clearing email did not send:', e instanceof Error ? e.message : String(e));
  }
}

/** The bank said no before the debit cleared: the amount is owed again. Answers whether this call ended it (the family's one email). */
export async function campDebitReturned(onlinePaymentId: string): Promise<void> {
  const { data: moved, error } = await supabaseAdmin.rpc('club_camp_online_returned', { p_online_payment: onlinePaymentId });
  if (error) throw new Error(error.message);
  if (moved !== true) return;
  try {
    const p = await paymentOf(onlinePaymentId);
    if (!p) return;
    const { data: op } = await supabaseAdmin.from('online_payments').select('return_reason').eq('id', onlinePaymentId).maybeSingle();
    const E = MW.email.returned;
    await sendCampRecordMail(p.org, p.record, 'club_camp_payment_returned', {
      subject: E.subject(p.record.camp_name), heading: E.heading,
      body: E.body(campChargeOf(p.pay), p.record.camp_name, debitReasonWords((op?.return_reason as string | null) ?? null)),
    });
  } catch (e) {
    console.error('[camp-money] the returned payment’s email did not send:', e instanceof Error ? e.message : String(e));
  }
}

/** A debit the bank took back after it cleared: the family's one email (a lost card dispute emails no family). Never throws. */
export async function tellCampTakenBack(onlinePaymentId: string): Promise<void> {
  try {
    const p = await paymentOf(onlinePaymentId);
    if (!p) return;
    const E = MW.email.takenBack;
    await sendCampRecordMail(p.org, p.record, 'club_camp_payment_taken_back', {
      subject: E.subject(p.record.camp_name), heading: E.heading, body: E.body(p.org.name, p.record.camp_name, campChargeOf(p.pay)),
    });
  } catch (e) {
    console.error('[camp-money] the taken-back email did not send:', e instanceof Error ? e.message : String(e));
  }
}

/**
 * "Payment received", once it is true: what was paid, what it covers, the fee, the tax inside, what is left, and where each child's
 * receipt is. Claimed first; a send that didn't go releases the claim, so a replay or the daily job sends it.
 */
export async function sendCampPaidOnce(onlinePaymentId: string): Promise<boolean> {
  const p = await paymentOf(onlinePaymentId);
  if (!p || p.pay.state !== 'paid' || p.pay.copy_emailed_at || !p.record.contact_email) return false;
  const { data: claimed } = await supabaseAdmin.from('club_camp_payments').update({ copy_emailed_at: new Date().toISOString() })
    .eq('id', p.pay.id).is('copy_emailed_at', null).select('id');
  if (!claimed?.length) return false;
  let sent = false;
  try {
    const rail: PayRail = p.pay.method === 'bank_debit' ? 'bank_debit' : 'card';
    const [names, money, camp] = await Promise.all([
      sessionsOf(p.pay.id),
      p.record.event_id && p.record.signup_id ? readCampMoney(p.record.event_id, p.record.signup_id) : Promise.resolve(new Map<string, CampMoneyRow>()),
      p.record.event_id ? supabaseAdmin.from('club_events').select('rest_due_on').eq('id', p.record.event_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const left = [...money.values()].reduce((n, m) => n + m.owedCents, 0);
    const due = (camp.data as { rest_due_on: string | null } | null)?.rest_due_on ?? null;
    const E = MW.email.paid;
    sent = await sendCampRecordMail(p.org, p.record, 'club_camp_payment_received', {
      subject: E.subject(p.record.camp_name), heading: E.heading, body: E.body(p.org.name, p.record.camp_name, campChargeOf(p.pay), rail),
      more: [
        E.sessions(names),
        ...(p.pay.fee_payer === 'family' && p.pay.fee_cents > 0 ? [E.fee(p.pay.fee_cents, rail)] : []),
        ...(p.pay.tax_cents + p.pay.fee_tax_cents > 0 ? [E.tax(p.pay.tax_cents + p.pay.fee_tax_cents, p.record.tax_name ?? 'GST/HST')] : []),
        E.left(left, due && due >= tournamentToday() ? due : null), E.receipt,
      ],
    });
  } catch (e) {
    console.error('[camp-money] the payment email did not send:', e instanceof Error ? e.message : String(e));
  }
  if (!sent) await supabaseAdmin.from('club_camp_payments').update({ copy_emailed_at: null }).eq('id', p.pay.id);
  return sent;
}

/** The daily job: a payment that landed in the last 15 days whose email never went is offered again. */
export async function retryCampPaidEmails(now = new Date()): Promise<{ looked: number; sent: number }> {
  const since = new Date(now.getTime() - 15 * 86_400_000).toISOString(), before = new Date(now.getTime() - 3_600_000).toISOString();
  const { data, error } = await supabaseAdmin.from('club_camp_payments').select('online_payment_id').eq('state', 'paid')
    .is('copy_emailed_at', null).not('online_payment_id', 'is', null).gte('updated_at', since).lte('updated_at', before).limit(200);
  if (error) throw error;
  let sent = 0;
  for (const r of (data ?? []) as { online_payment_id: string }[]) {
    try { if (await sendCampPaidOnce(r.online_payment_id)) sent += 1; } catch (e) {
      console.error('[camp-money] a payment email retry failed:', e instanceof Error ? e.message : String(e));
    }
  }
  return { looked: (data ?? []).length, sent };
}

/** A notice to whoever opens Events (event money follows Events), opening the sign-up. A camp and an amount, never a person. */
export async function tellCampPeople(org: Org, record: Pick<CampRecord, 'event_id' | 'signup_id'> | null, title: string, body: string, metadata: Record<string, string>,
  eventType: 'event_refund' | 'card_refund_failed' | 'event_withdraw_request' = 'event_refund'): Promise<boolean> {
  const userIds = await eventMoneyPeople(org.id);
  if (!userIds.length) return false;
  try {
    await notify({ orgId: org.id, userIds, eventType, title, body, link: campNoticeHref(org.slug, record?.event_id ?? null, record?.signup_id ?? null), metadata });
    return true;
  } catch (e) {
    console.error('[camp-money] a notice did not go:', e instanceof Error ? e.message : String(e));
    return false;
  }
}

// ─── Mark received, and its Undo (C10) ──────────────────────────────────────────────────────────────────────────────

/** What the club's presses are refused with, in its words. Throws what it doesn't know. */
export function campMoneyRefusal(error: { code?: string; details?: string | null; message?: string }): { ok: false; status: number; error: string } {
  const C = MW.check;
  const d = Number(error.details) || 0;
  switch (error.code) {
    case 'ES003': return no(409, C.gone);
    case 'ES092': return no(409, error.details === 'full_back' ? C.fullBack : C.gone);
    case 'ES034': return no(409, C.cancelled);
    case 'ES035': return no(409, C.already);
    case 'ES037': return no(400, C.refused);
    case 'ES038': return no(409, C.paidOnline);
    case 'ES040': return no(409, C.refundBegun);
    case 'ES041': return no(409, C.notByHand);
    case 'ES097': return no(409, C.tooMuch(d));
    case 'ES098': return no(409, C.paying);
    default:
      // A day in a closed fiscal year is the books' own refusal (mig 318).
      if ((error.message ?? '').startsWith('year_closed:')) return no(409, C.closedYear);
      throw error;
  }
}

export async function markCampReceived(org: Org, eventId: string, signupId: string, body: { cents?: unknown; on?: unknown; method?: unknown; reference?: unknown }, actor: CampActor): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const amount = Number(body.cents);
  if (!Number.isInteger(amount) || amount <= 0) return no(400, MW.check.amount);
  if (typeof body.on !== 'string' || !isCalendarDate(body.on) || body.on > tournamentToday() || !(PAY_METHODS as readonly unknown[]).includes(body.method)) return no(400, MW.check.refused);
  const record = await campRecordOfSignup(org.id, signupId);
  if (!record || record.event_id !== eventId) return no(409, MW.check.gone);
  const { error } = await supabaseAdmin.rpc('club_camp_payment_received', {
    p_org: org.id, p_signup: signupId, p_amount: amount, p_on: body.on, p_method: body.method,
    p_reference: typeof body.reference === 'string' ? body.reference.trim().slice(0, 120) : null, p_actor: actor.id, p_actor_name: actor.name,
  });
  if (error) return campMoneyRefusal(error);
  await writeOrgAudit(org.id, actor.id, null, 'camp_payment_received', { eventId, signup: signupId, cents: amount, method: body.method as string });
  return { ok: true };
}

export async function undoCampReceived(org: Org, eventId: string, signupId: string, paymentId: string, actor: CampActor): Promise<CampMoneyAct> {
  if (!campsOpen()) return no(404, MW.check.gone);
  const record = await campRecordOfSignup(org.id, signupId);
  const { data: pay } = await supabaseAdmin.from('club_camp_payments').select('id, record_id').eq('id', paymentId).eq('org_id', org.id).maybeSingle();
  if (!record || record.event_id !== eventId || pay?.record_id !== record.id) return no(409, MW.check.gone);
  const { error } = await supabaseAdmin.rpc('club_camp_payment_undo', { p_org: org.id, p_payment: paymentId, p_actor: actor.id, p_actor_name: actor.name });
  if (error) return campMoneyRefusal(error);
  await writeOrgAudit(org.id, actor.id, null, 'camp_payment_undone', { eventId, signup: signupId, payment: paymentId });
  return { ok: true };
}
