import 'server-only';
/**
 * A PAID CLUB EVENT'S MONEY — the server's one door (Board Ready Stage 5 Part 4, Session 2; Session 1 rulings 1, 2, 4, 5, 7, 8
 * and 10, all A 2026-11-30; mig 578). Every read of `club_event_payments` / `club_event_payment_marks` and every money act goes
 * through here; mig 578's SECURITY DEFINER functions do the writes. The Events routes call it (ruling 2: event money follows
 * Events — whoever opens Events sees who paid and marks received), and every route answers only while paid events are open.
 *
 *   · ruling 1 — the record lives apart from the sign-up; the clean-up and Take off the list never reach it.
 *   · ruling 7 — a hold reads as ended the moment it runs out; the six-hourly job releases it and sends the one email.
 *   · ruling 8 — Mark received writes the books; a mistaken one is undone by a visible entry, never deleted.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { tournamentToday } from './timezone';
import { cache } from 'react';
import { gstRegisteredOn, readClubGstHst, readClubRefundPolicy, readClubTaxRate, type ClubTaxRate } from './club-money-settings-server';
import { PAID_WORDS as PW, type PaidHow, type PayMethod } from './club-event-paid-words';
import { heldUntilDay, holdEndsAt, isPriced, unitPrices } from './club-event-price';
import { signupClosesAt, type BoxPricing, type PublicPrice } from './club-event-signup';
import { paidEventsOpen } from './paid-events-open';
import { ownRefundWords } from './refund-words';
import { readRefundSourceWords } from './refund-words-server';
import type { EntitlementOrg } from './module-entitlements';
import type { ClubEvent } from './club-events';
import type { EventPayWay } from './club-event-card';
import type { OnlineFeePayer } from './online-payment-fee';

// ─── What the event window reads (ruling 5) ─────────────────────────────────────────────────────────────────────────

export type PaidSetup = {
  clubName: string;
  /** The club's one refund policy, or null before the owner writes it. */
  policy: string | null;
  /** Club events' own words, where the club wrote them and they apply (lib/refund-words.ts); null: events use the policy. */
  eventWords: string | null;
  /** The owner writes the policy (ruling 4); everyone else reads it. */
  isOwner: boolean;
  /** Registered for GST/HST on this day (ruling 10): only then does the window offer Taxable or Exempt. `rate` is null when the
   *  club's billing address names no province we can read. */
  tax: { registered: false } | { registered: true; rate: ClubTaxRate | null };
  /** People coming on this event with a price on their sign-up (held or paid): the window's "keep the price" line and the
   *  paid-to-free refusal read it. 0 for a new event. */
  pricedComing: number;
  /** The club's mailing address is on its public site: the family's copy names the seller's address (/legal SHOULD 3). */
  hasAddress: boolean;
  /** Session 3: how the club is paid, added by the paid-setup route (`readEventCardClub`): `records` (Hold my spots, How
   *  families pay) or `card` (at the press; `why` says what a connected club waits for before paid sign-ups open). */
  way?: { kind: 'records' } | { kind: 'card'; ready: boolean; why: 'paused' | 'terms' | null; feePayer: 'family' | 'club'; bank: boolean };
};

export async function readPaidSetup(org: { id: string; name: string } & EntitlementOrg, role: string, eventId: string | null, today = tournamentToday()): Promise<PaidSetup> {
  const [policy, own, gst, priced, address] = await Promise.all([
    readClubRefundPolicy(org.id),
    readRefundSourceWords(org.id),
    readClubGstHst(org.id),
    eventId ? readPricedComing(org.id, eventId) : Promise.resolve(0),
    readClubMailingAddress(org.id),
  ]);
  const registered = gstRegisteredOn(gst, today);
  return {
    clubName: org.name, policy, isOwner: role === 'owner',
    eventWords: ownRefundWords(org, 'event', policy, own),
    tax: registered ? { registered: true, rate: await readClubTaxRate(org.id, today) } : { registered: false },
    pricedComing: priced,
    hasAddress: !!address,
  };
}

async function readPricedComing(orgId: string, eventId: string): Promise<number> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('signup_id, adult_count, child_count, state')
    .eq('org_id', orgId).eq('event_id', eventId).in('state', ['held', 'clearing', 'paid']);
  if (error) throw error;
  return (data ?? []).filter(r => r.signup_id).reduce((n, r) => n + Number(r.adult_count) + Number(r.child_count), 0);
}

/** Families on the card or bank page now (Session 3, owner ruling 2026-12-01 ask 3): counted in Spots left, not yet in the
 *  list. Their sign-ups and their people. */
export async function readPayingNow(orgId: string, eventId: string): Promise<{ signups: number; people: number }> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('adult_count, child_count')
    .eq('org_id', orgId).eq('event_id', eventId).eq('state', 'held').not('rail', 'is', null).gt('held_until', new Date().toISOString());
  if (error) throw error;
  const rows = (data ?? []) as { adult_count: number; child_count: number }[];
  return { signups: rows.length, people: rows.reduce((n, r) => n + Number(r.adult_count) + Number(r.child_count), 0) };
}

/** The rate a sign-up's database call carries while paid events are open (mig 578 `p_paid`): the club's province today, or
 *  `{}` when it has none (a taxable event then refuses, ES013, and the window said why). */
export async function paidPlaceArgs(orgId: string, today = tournamentToday()): Promise<{ taxRateBp?: number; taxName?: string }> {
  const rate = await readClubTaxRate(orgId, today);
  return rate ? { taxRateBp: rate.bp, taxName: rate.name } : {};
}

// ─── What a family meets (drawing tab 3) ────────────────────────────────────────────────────────────────────────────

/** A priced event's terms as a family meets them, or null when it can't take a paid sign-up now (Free, or not ready: no
 *  price, no refund policy, no How families pay, or a taxable one with no rate). Read at the request, so the check step's hold
 *  day, total and tax are today's; the database works them again inside its lock. */
export type PublicPaidTerms = {
  price: PublicPrice;
  tax: { name: 'GST' | 'HST'; bp: number } | null;
  policy: string;
  /** When a hold made now ends, and the day the family reads ("held until Mon, Apr 19"). */
  heldUntil: string;
  heldUntilDay: string;
  /** Session 3: a club whose payouts are connected takes the money at the press (ruling 3): who pays the fee, and whether
   *  bank debit is on. Null: the family holds its spots and pays the club directly. */
  pay: { feePayer: OnlineFeePayer; bank: boolean } | null;
};

/**
 * `way` is how the club is paid (lib/club-event-card-server.ts `readEventCardClub`; passed in so this file never imports the
 * card door). A connected club that can't take a paid sign-up now (paused, or terms not agreed) reads closed — never Hold my
 * spots instead (/legal Session 3 item 7). A card club needs no How families pay.
 */
export async function readPublicPaidTerms(orgId: string, event: ClubEvent, way: EventPayWay, today = tournamentToday()): Promise<PublicPaidTerms | null> {
  if (!isPriced(event.paid)) return null;
  const units = unitPrices(event.paid);
  if (way.kind === 'card' && !way.ready) return null;
  if (!units || (way.kind === 'records' && !event.paid.howToPay)) return null;
  const club = await readClubPaidFacts(orgId, today);
  if (!club.policy || !club.address) return null;
  let tax: PublicPaidTerms['tax'] = null;
  if (club.registered && event.paid.taxClass === 'taxable') {
    if (!club.rate) return null;
    tax = { name: club.rate.name, bp: club.rate.bp };
  }
  const heldUntil = holdEndsAt(today, event.paid.holdDays, signupClosesAt(event));
  return {
    price: { adult: units.adult, child: units.child, one: event.paid.kind === 'one', taxed: !!tax },
    tax, policy: club.policy, heldUntil, heldUntilDay: heldUntilDay(heldUntil),
    pay: way.kind === 'card' ? { feePayer: way.feePayer, bank: way.bank } : null,
  };
}

/** The club's paid facts on a day, read ONCE per request (the club home asks every priced event's box). */
const readClubPaidFacts = cache(async (orgId: string, today: string) => {
  const [policy, gst, address] = await Promise.all([readClubRefundPolicy(orgId), readClubGstHst(orgId), readClubMailingAddress(orgId)]);
  const registered = gstRegisteredOn(gst, today);
  return { policy, address, registered, rate: registered ? await readClubTaxRate(orgId, today) : null };
});

/** The box's pricing (`signupBox`): free, closed (the switch, or not ready), or the price. */
export async function readBoxPricing(orgId: string, event: ClubEvent, way: EventPayWay): Promise<BoxPricing> {
  if (!isPriced(event.paid)) return null;
  if (!paidEventsOpen()) return 'closed';
  return (await readPublicPaidTerms(orgId, event, way))?.price ?? 'closed';
}

/** The club's mailing address (its public site's contact), one line: the seller's address in a paid email's foot. */
export async function readClubMailingAddress(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('org_public_site_content').select('mailing_address').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  const raw = (data as { mailing_address: string | null } | null)?.mailing_address ?? null;
  return raw && raw.trim() ? raw.trim().replace(/\s*\n\s*/g, ', ') : null;
}

// ─── The records ────────────────────────────────────────────────────────────────────────────────────────────────────

export type PaymentState = 'held' | 'clearing' | 'paid' | 'released' | 'ended';

/** A sign-up's money as the club and the family read it. `state` is as READ: a hold past its time reads `released` at once
 *  (ruling 7), whatever the job has done. */
export type SignupMoney = {
  id: string;
  signupId: string | null;
  state: PaymentState;
  priceKind: 'one' | 'adult_child';
  adults: number; children: number; adultCents: number; childCents: number;
  totalCents: number;
  taxCents: number; taxName: 'GST' | 'HST' | null; taxNumber: string | null;
  heldUntil: string;
  paidOn: string | null; paidMethod: PaidHow | null;
  releasedAt: string | null;
  /** Session 3: paid at the press (card | bank_debit), what the family was charged (the fee in when it paid it), and when the
   *  hold started (a debit's start). Null rail: paid to the club directly. */
  rail: 'card' | 'bank_debit' | null; chargeCents: number; startedAt: string;
  /** A lost dispute or a debit reversed after it cleared took it back (mig 581). */
  reversedAt: string | null;
  refundPolicy: string;
  /** The cancel-or-move line kept with those words (mig 580); null on a sign-up held before it. */
  refundFixedLine: string | null;
  howToPay: string; sellerName: string;
  marks: { act: 'received' | 'undone'; by: string; at: string; on: string | null; method: PayMethod | null }[];
  /** Session 4A: the processing fee in cents (whoever paid it), and a payment taken back then received again by hand (4A-9). */
  feeCents: number;
  receivedAgainAt: string | null;
  /** Session 4A: the club's refund on this record (its latest that isn't void), or null. */
  refund: SignupRefund | null;
};

/** A club refund as the screens read it (mig 584). `status`: on its way (Stripe has it), refunded, Refund by hand, or waiting
 *  on a bank debit still clearing. */
export type SignupRefund = {
  id: string; reason: 'cancel' | 'take_off' | 'stripe_dashboard'; whole: boolean;
  status: 'waiting' | 'pending' | 'succeeded' | 'by_hand';
  rail: 'card' | 'bank_debit' | null; amountCents: number;
  /** Stripe's own failure code when a card or bank refund moved to Refund by hand (mapped to words on screen; never shown raw). */
  failureReason: string | null;
  startedBy: string | null; createdAt: string; refundedOn: string | null;
  marked: { by: string; at: string; method: PayMethod } | null;
  creditNote: string | null;
};

type PaymentRow = {
  id: string; signup_id: string | null; state: PaymentState; price_kind: 'one' | 'adult_child';
  adult_count: number; child_count: number; adult_cents: number; child_cents: number; total_cents: number;
  tax_cents: number; tax_name: 'GST' | 'HST' | null; tax_number: string | null; held_until: string;
  paid_on: string | null; paid_method: PaidHow | null; released_at: string | null;
  rail: 'card' | 'bank_debit' | null; fee_payer: 'family' | 'club' | null; fee_cents: number; created_at: string; reversed_at: string | null;
  refund_policy: string; refund_fixed_line: string | null; how_to_pay: string | null; seller_name: string; received_again_at: string | null;
};
const PAYMENT_COLUMNS = 'id, signup_id, state, price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_cents, tax_name, tax_number, held_until, paid_on, paid_method, released_at, refund_policy, refund_fixed_line, how_to_pay, seller_name, rail, fee_payer, fee_cents, created_at, reversed_at, received_again_at';

type RefundRow = {
  id: string; payment_id: string; reason: SignupRefund['reason']; whole: boolean; status: SignupRefund['status'] | 'failed' | 'void';
  rail: SignupRefund['rail']; amount_cents: number; failure_reason: string | null; started_by_name: string | null; created_at: string;
  refunded_on: string | null; marked_by_name: string | null; marked_at: string | null; by_hand_method: PayMethod | null;
};

/** The club refunds (not void) on these records, the latest per record, with its live credit note's number (mig 584). */
async function readRefunds(paymentIds: readonly string[]): Promise<Map<string, SignupRefund>> {
  const out = new Map<string, SignupRefund>();
  if (!paymentIds.length) return out;
  const [rows, notes] = await Promise.all([
    fetchAllIn<RefundRow>([...paymentIds], (chunk, a, b) => supabaseAdmin.from('club_event_refunds')
      .select('id, payment_id, reason, whole, status, rail, amount_cents, failure_reason, started_by_name, created_at, refunded_on, marked_by_name, marked_at, by_hand_method')
      .in('payment_id', chunk).in('reason', ['cancel', 'take_off', 'stripe_dashboard']).neq('status', 'void').order('created_at').range(a, b)),
    fetchAllIn<{ refund_id: string; number: string }>([...paymentIds], (chunk, a, b) => supabaseAdmin.from('club_event_credit_notes')
      .select('refund_id, number').in('payment_id', chunk).is('cancelled_at', null).order('id').range(a, b)),
  ]);
  const noteOf = new Map(notes.map(n => [n.refund_id, n.number]));
  for (const r of rows) {
    if (r.status === 'failed' || r.status === 'void') continue;
    out.set(r.payment_id, {
      id: r.id, reason: r.reason, whole: r.whole, status: r.status, rail: r.rail, amountCents: r.amount_cents,
      failureReason: r.failure_reason, startedBy: r.started_by_name, createdAt: r.created_at, refundedOn: r.refunded_on,
      marked: r.marked_at && r.marked_by_name && r.by_hand_method ? { by: r.marked_by_name, at: r.marked_at, method: r.by_hand_method } : null,
      creditNote: noteOf.get(r.id) ?? null,
    });
  }
  return out;
}

/** The state a record reads as now: a hold past its time is released (ruling 7: "free and read as ended the moment the hold
 *  ends"). */
export const readState = (state: PaymentState, heldUntil: string, now = Date.now()): PaymentState =>
  (state === 'held' && Date.parse(heldUntil) <= now ? 'released' : state);

const toMoney = (r: PaymentRow, marks: SignupMoney['marks'], now: number, refund: SignupRefund | null): SignupMoney => ({
  feeCents: r.fee_cents, receivedAgainAt: r.received_again_at, refund,
  id: r.id, signupId: r.signup_id, state: readState(r.state, r.held_until, now), priceKind: r.price_kind,
  adults: r.adult_count, children: r.child_count, adultCents: r.adult_cents, childCents: r.child_cents, totalCents: r.total_cents,
  taxCents: r.tax_cents, taxName: r.tax_name, taxNumber: r.tax_number, heldUntil: r.held_until,
  paidOn: r.paid_on, paidMethod: r.paid_method, releasedAt: r.released_at,
  rail: r.rail, chargeCents: r.total_cents + (r.fee_payer === 'family' ? r.fee_cents : 0), startedAt: r.created_at, reversedAt: r.reversed_at,
  refundPolicy: r.refund_policy, refundFixedLine: r.refund_fixed_line, howToPay: r.how_to_pay ?? '', sellerName: r.seller_name, marks,
});

/** The money on these sign-ups (Who's coming, a sign-up's window, Your sign-up), keyed by sign-up. */
export async function readSignupMoney(orgId: string, signupIds: readonly string[], withMarks = false): Promise<Map<string, SignupMoney>> {
  const out = new Map<string, SignupMoney>();
  if (!signupIds.length) return out;
  const rows = await fetchAllIn<PaymentRow>([...signupIds], (chunk, a, b) => supabaseAdmin.from('club_event_payments')
    .select(PAYMENT_COLUMNS).eq('org_id', orgId).in('signup_id', chunk).order('id').range(a, b));
  const marksOf = new Map<string, SignupMoney['marks']>();
  if (withMarks && rows.length) {
    const marks = await fetchAllIn<{ payment_id: string; act: 'received' | 'undone'; by_name: string; at: string; received_on: string | null; method: PayMethod | null }>(
      rows.map(r => r.id), (chunk, a, b) => supabaseAdmin.from('club_event_payment_marks')
        .select('payment_id, act, by_name, at, received_on, method').in('payment_id', chunk).order('at').range(a, b));
    for (const m of marks) {
      const list = marksOf.get(m.payment_id) ?? [];
      list.push({ act: m.act, by: m.by_name, at: m.at, on: m.received_on, method: m.method });
      marksOf.set(m.payment_id, list);
    }
  }
  const now = Date.now();
  // Session 4A: a refund exists only on a record that was paid (paid events open; nothing to read otherwise).
  const refunds = await readRefunds(rows.filter(r => r.state === 'paid' || r.state === 'clearing').map(r => r.id));
  for (const r of rows) if (r.signup_id) out.set(r.signup_id, toMoney(r, marksOf.get(r.id) ?? [], now, refunds.get(r.id) ?? null));
  return out;
}

// ─── Mark received and its undo (rulings 2, 7, 8) ───────────────────────────────────────────────────────────────────

export type MoneyAct = { ok: true } | { ok: false; status: number; error: string };

const RW = PW.receive.say;

function moneyRefusal(error: { code?: string; details?: string | null; message?: string }): MoneyAct {
  switch (error.code) {
    case 'ES032': return { ok: false, status: 409, error: RW.noSpots(Number(error.details) || 0) };
    case 'ES033': return { ok: false, status: 409, error: RW.ended };
    case 'ES034': return { ok: false, status: 409, error: RW.cancelled };
    case 'ES035': return { ok: false, status: 409, error: RW.already };
    case 'ES036': return { ok: false, status: 409, error: RW.notReceived };
    case 'ES037': return { ok: false, status: 400, error: RW.refused };
    default:
      // A day in a closed fiscal year (mig 318's accounting_entries_fiscal_lock) is the books' own refusal.
      if ((error.message ?? '').startsWith('year_closed:')) return { ok: false, status: 409, error: RW.closedYear };
      throw error;
  }
}

/** The payment record on this sign-up of this club's event, or null. */
async function paymentOf(orgId: string, eventId: string, signupId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('id')
    .eq('org_id', orgId).eq('event_id', eventId).eq('signup_id', signupId).maybeSingle();
  if (error) throw error;
  return (data?.id as string | undefined) ?? null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A real calendar day ("2026-02-31" is not one: the database would throw on it). */
const isRealDay = (s: string): boolean => DAY.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

/** Mark received (house league's window): the whole amount, the day, how, an optional reference; who is recorded. */
export async function markReceived(orgId: string, eventId: string, signupId: string,
  body: { on?: unknown; method?: unknown; reference?: unknown }, actor: { id: string | null; name: string }): Promise<MoneyAct> {
  const paymentId = await paymentOf(orgId, eventId, signupId);
  if (!paymentId) return { ok: false, status: 404, error: RW.ended };
  const on = typeof body.on === 'string' && isRealDay(body.on) ? body.on : null;
  const method = typeof body.method === 'string' && (['etransfer', 'cash', 'cheque', 'other'] as string[]).includes(body.method) ? body.method : null;
  const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 60) : '';
  if (!on || !method || on > tournamentToday()) return { ok: false, status: 400, error: RW.refused };
  const { error } = await supabaseAdmin.rpc('club_event_payment_received', {
    p_org: orgId, p_payment: paymentId, p_on: on, p_method: method, p_reference: reference || null,
    p_actor: actor.id, p_actor_name: actor.name,
  });
  return error ? moneyRefusal(error) : { ok: true };
}

/** Undo a mistaken Mark received: a visible entry (its lines voided, kept), never a delete. */
export async function undoReceived(orgId: string, eventId: string, signupId: string, actor: { id: string | null; name: string }): Promise<MoneyAct> {
  const paymentId = await paymentOf(orgId, eventId, signupId);
  if (!paymentId) return { ok: false, status: 404, error: RW.notReceived };
  const { error } = await supabaseAdmin.rpc('club_event_payment_undo', { p_org: orgId, p_payment: paymentId, p_actor: actor.id, p_actor_name: actor.name });
  return error ? moneyRefusal(error) : { ok: true };
}

// ─── The release (ruling 7), in the shipped six-hourly job ──────────────────────────────────────────────────────────

export type Released = { paymentId: string; orgId: string; eventId: string | null; signupId: string | null; cancelled: boolean };

/** Every hold that has run out: released in the database, returned so the job sends each its one email. */
export async function releaseRunOutHolds(): Promise<Released[]> {
  const { data, error } = await supabaseAdmin.rpc('club_event_holds_release');
  if (error) throw error;
  return ((data ?? []) as { payment_id: string; org_id: string; event_id: string | null; signup_id: string | null; cancelled: boolean }[])
    .map(r => ({ paymentId: r.payment_id, orgId: r.org_id, eventId: r.event_id, signupId: r.signup_id, cancelled: r.cancelled }));
}

export async function markReleaseEmailed(paymentId: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc('club_event_release_emailed', { p_payment: paymentId });
  if (error) throw error;
}
