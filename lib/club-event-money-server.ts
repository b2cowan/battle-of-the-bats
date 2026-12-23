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
import { gstRegisteredOn, readClubGstHst, readClubRefundPolicy, readClubTaxPlace, readClubTaxRate, type ClubTaxRate } from './club-money-settings-server';
import { PAID_WORDS as PW, type PaidHow, type PayMethod } from './club-event-paid-words';
import { TEAM_BILL_WORDS } from './club-event-team-bill-words';
import { MANUAL_HOLD_END, holdDay, holdEndsAt, isPriced, unitPrices } from './club-event-price';
import { signupClosesAt, type BoxPricing, type PublicPrice } from './club-event-signup';
import { paidEventsOpen } from './paid-events-open';
import { disputedPayments } from './refund-guard';
import { paidShutReason } from './club-event-shut';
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
  tax: { registered: false } | { registered: true; rate: ClubTaxRate | null; /** The day it took effect (Club seats Stage 2, ruling 6). */ from: string;
    /** The club's billing province (a camp's provincial sales tax warning, Camps Session 5 second half), or null. */ province: string | null };
  /** People coming on this event with a price on their sign-up (held or paid): the window's "keep the price" line and the
   *  paid-to-free refusal read it. 0 for a new event. */
  pricedComing: number;
  /** The club's mailing address is on its public site: the family's copy names the seller's address (/legal SHOULD 3). */
  hasAddress: boolean;
  /** Session 3: how the club is paid, added by the paid-setup route (`readEventCardClub`): `records` (Hold my spots, How
   *  families pay) or `card` (at the press; `why` says what a connected club waits for before paid sign-ups open). */
  /** Club seats Stage 2 (rulings 2 and 6): where the club's money settings live, for someone who can open it (the price's
   *  GST/HST line and refund door link there); null for anyone else, who reads the plain line. Added by the paid-setup route. */
  moneySetup?: { path: string; refundHref: string; gstHref: string | null } | null;
  way?: { kind: 'records'; /** Stage 3 Session B (U2 A): the owner's door to the Payouts card, while the club could connect. */ setUpHref?: string | null } | { kind: 'card'; ready: boolean; why: 'paused' | 'terms' | null; feePayer: 'family' | 'club'; bank: boolean };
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
    tax: registered && gst.from ? { registered: true, ...(await readClubTaxPlace(org.id, today)), from: gst.from } : { registered: false },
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
  heldUntilDay: string | null;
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
  if (!units) return null;
  const club = await readClubPaidFacts(orgId, today);
  if (paidShutReason(event, way, club) || !club.policy) return null;
  const tax: PublicPaidTerms['tax'] = club.registered && event.paid.taxClass === 'taxable' && club.rate ? { name: club.rate.name, bp: club.rate.bp } : null;
  // Release by hand (mig 644): the hold never ends, so no day is told.
  const heldUntil = event.paid.holdManual ? MANUAL_HOLD_END : holdEndsAt(today, event.paid.holdDays, signupClosesAt(event));
  return {
    price: { adult: units.adult, child: units.child, one: event.paid.kind === 'one', taxed: !!tax },
    tax, policy: club.policy, heldUntil, heldUntilDay: holdDay(heldUntil),
    pay: way.kind === 'card' ? { feePayer: way.feePayer, bank: way.bank } : null,
  };
}

/** The club's paid facts on a day, read ONCE per request (the club home asks every priced event's box). */
export const readClubPaidFacts = cache(async (orgId: string, today: string) => {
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
  /** Only a Taxable sign-up writes a credit note and emails one. An Exempt one has a GST/HST number too, so never read "taxable" off the number. */
  taxClass: 'taxable' | 'exempt' | 'none';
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
  /** Session 4A: the club's refund that ENDS this record's sign-up (a cancel, a take-off, a whole refund in Stripe; its latest
   *  that isn't void), or null. Session 4B: part refunds are `parts`, never here. */
  refund: SignupRefund | null;
  /** Session 4B (mig 589): the part refunds that left the sign-up standing — a withdrawal's, a part refund made in Stripe — oldest
   *  first, none void. */
  parts: SignupRefund[];
  /** What the club's own Stripe dashboard already sent back (ruling 7: "$50.00 already refunded in Stripe on this sign-up"). */
  inStripeCents: number;
  /** What is left to refund (tickets and the family's fee, less every refund before): what Refund and take off the list sends. */
  leftCents: number;
  /** Session 4B: the latest Ask to withdraw on this record (open, or how it was answered), or null. */
  request: WithdrawRequest | null;
  /** The people a request the club said no to named (their door stays closed, /legal 4B S2) — never a no given before the club
   *  moved the event (Session 2, mig 592: the door comes back, /legal 4B M2.3). */
  refusedPeople: string[];
  /** Session 2 (mig 592): the club moved the event while this was paid or clearing (told of a move: the after-move request kind,
   *  the reopened door, the reminder). Null: never moved since it was paid, or an undone Mark received cleared it. */
  movedAt: string | null;
  /** Mig 648 ("A move is the club's choice"): a move promised this payment a full refund on request (the club ticked it, or the
   *  payment's stored line was the old "cancels or moves" one). Then no Say no and the fee share fixed, and the family's page and
   *  the club's window say the club refunds. Kept until the event starts, whatever a later move says (/legal M4). */
  movePromisedAt: string | null;
  /** Online payments Stage 1 Session B (O0-1): a dispute that blocks refunds is open on its online payment. Cancel holds its refund. */
  disputed: boolean;
};

/** A family's request to withdraw (mig 589). `people` are the ids of the people it named (empty once the sign-up was removed). */
export type WithdrawRequest = {
  id: string; kind: 'ordinary' | 'moved'; state: 'open' | 'approved' | 'declined' | 'closed'; everyone: boolean;
  adults: number; children: number; askedAt: string; answeredAt: string | null; answeredBy: string | null;
  feeTicked: boolean | null; refundId: string | null; people: string[];
};

/** A club refund as the screens read it (mig 584). `status`: on its way (Stripe has it), refunded, Refund by hand, or waiting
 *  on a bank debit still clearing. */
export type SignupRefund = {
  id: string; reason: 'cancel' | 'take_off' | 'stripe_dashboard' | 'withdraw'; whole: boolean;
  status: 'waiting' | 'pending' | 'succeeded' | 'by_hand';
  rail: 'card' | 'bank_debit' | null; amountCents: number;
  /** Stripe's own failure code when a card or bank refund moved to Refund by hand (mapped to words on screen; never shown raw). */
  failureReason: string | null;
  startedBy: string | null; createdAt: string; refundedOn: string | null;
  marked: { by: string; at: string; method: PayMethod } | null;
  creditNote: string | null;
  /** Session 4B: its parts, stored when it opened (mig 589): tickets, the family's processing fee, and the tax inside them. */
  ticketsCents: number; feeCents: number; taxCents: number;
  /** Online payments Stage 1 Session B (O0-1, H1): pending, never asked of Stripe, and a dispute that blocks refunds is open on the
   *  payment. It goes out by itself if the club wins (the sweep, or the dispute's own answer); a loss voids it (mig 634). */
  waitsForDispute: boolean;
};

type PaymentRow = {
  id: string; signup_id: string | null; state: PaymentState; price_kind: 'one' | 'adult_child';
  adult_count: number; child_count: number; adult_cents: number; child_cents: number; total_cents: number;
  tax_cents: number; tax_name: 'GST' | 'HST' | null; tax_number: string | null; tax_class: 'taxable' | 'exempt' | 'none'; held_until: string;
  paid_on: string | null; paid_method: PaidHow | null; released_at: string | null;
  rail: 'card' | 'bank_debit' | null; fee_payer: 'family' | 'club' | null; fee_cents: number; created_at: string; reversed_at: string | null;
  refund_policy: string; refund_fixed_line: string | null; how_to_pay: string | null; seller_name: string; received_again_at: string | null;
  moved_at: string | null; move_promised_at: string | null; online_payment_id: string | null;
};
const PAYMENT_COLUMNS = 'id, signup_id, state, price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_cents, tax_name, tax_number, tax_class, held_until, paid_on, paid_method, released_at, refund_policy, refund_fixed_line, how_to_pay, seller_name, rail, fee_payer, fee_cents, created_at, reversed_at, received_again_at, moved_at, move_promised_at, online_payment_id';

type RefundRow = {
  id: string; payment_id: string; reason: SignupRefund['reason']; whole: boolean; status: SignupRefund['status'] | 'failed' | 'void';
  rail: SignupRefund['rail']; amount_cents: number; failure_reason: string | null; started_by_name: string | null; created_at: string;
  refunded_on: string | null; marked_by_name: string | null; marked_at: string | null; by_hand_method: PayMethod | null;
  tickets_cents: number; fee_back_cents: number; tax_back_cents: number; stripe_refund_id: string | null;
};

type RecordRefunds = { ending: SignupRefund | null; parts: SignupRefund[]; inStripeCents: number; takenCents: { tickets: number; fee: number } };

/** The club refunds (not void) on these records: the one that ended the sign-up (its latest) and the part refunds, each with its
 *  live credit note's number (migs 584, 589). */
async function readRefunds(paymentIds: readonly string[], disputed: ReadonlySet<string> = new Set()): Promise<Map<string, RecordRefunds>> {
  const out = new Map<string, RecordRefunds>();
  if (!paymentIds.length) return out;
  const [rows, notes] = await Promise.all([
    fetchAllIn<RefundRow>([...paymentIds], (chunk, a, b) => supabaseAdmin.from('club_event_refunds')
      .select('id, payment_id, reason, whole, status, rail, amount_cents, failure_reason, started_by_name, created_at, refunded_on, marked_by_name, marked_at, by_hand_method, tickets_cents, fee_back_cents, tax_back_cents, stripe_refund_id')
      .in('payment_id', chunk).in('reason', ['cancel', 'take_off', 'stripe_dashboard', 'withdraw']).neq('status', 'void').order('created_at').range(a, b)),
    fetchAllIn<{ refund_id: string; number: string }>([...paymentIds], (chunk, a, b) => supabaseAdmin.from('club_event_credit_notes')
      .select('refund_id, number').in('payment_id', chunk).is('cancelled_at', null).order('id').range(a, b)),
  ]);
  const noteOf = new Map(notes.map(n => [n.refund_id, n.number]));
  for (const r of rows) {
    if (r.status === 'failed' || r.status === 'void') continue;
    const one: SignupRefund = {
      id: r.id, reason: r.reason, whole: r.whole, status: r.status, rail: r.rail, amountCents: r.amount_cents,
      failureReason: r.failure_reason, startedBy: r.started_by_name, createdAt: r.created_at, refundedOn: r.refunded_on,
      marked: r.marked_at && r.marked_by_name && r.by_hand_method ? { by: r.marked_by_name, at: r.marked_at, method: r.by_hand_method } : null,
      creditNote: noteOf.get(r.id) ?? null,
      ticketsCents: r.tickets_cents, feeCents: r.fee_back_cents, taxCents: r.tax_back_cents,
      waitsForDispute: r.status === 'pending' && !r.stripe_refund_id && disputed.has(r.payment_id),
    };
    const rec = out.get(r.payment_id) ?? { ending: null, parts: [], inStripeCents: 0, takenCents: { tickets: 0, fee: 0 } };
    rec.takenCents.tickets += r.tickets_cents; rec.takenCents.fee += r.fee_back_cents;
    if (r.whole) rec.ending = one;
    else {
      rec.parts.push(one);
      if (r.reason === 'stripe_dashboard') rec.inStripeCents += r.amount_cents;
    }
    out.set(r.payment_id, rec);
  }
  return out;
}

type RequestRow = {
  id: string; payment_id: string; kind: WithdrawRequest['kind']; state: WithdrawRequest['state']; everyone: boolean;
  adult_count: number; child_count: number; asked_at: string; answered_at: string | null; answered_by_name: string | null;
  fee_ticked: boolean | null; refund_id: string | null;
};

/** The latest withdraw request on each record, with the people it named (mig 589). */
async function readRequests(paymentIds: readonly string[], movedOf: ReadonlyMap<string, string | null> = new Map()): Promise<Map<string, { latest: WithdrawRequest; refused: string[] }>> {
  const out = new Map<string, { latest: WithdrawRequest; refused: string[] }>();
  if (!paymentIds.length) return out;
  const rows = await fetchAllIn<RequestRow>([...paymentIds], (chunk, a, b) => supabaseAdmin.from('club_event_withdraw_requests')
    .select('id, payment_id, kind, state, everyone, adult_count, child_count, asked_at, answered_at, answered_by_name, fee_ticked, refund_id')
    .in('payment_id', chunk).order('asked_at').range(a, b));
  if (!rows.length) return out;
  const named = await fetchAllIn<{ id: string; withdraw_request_id: string }>(rows.map(r => r.id), (chunk, a, b) => supabaseAdmin
    .from('club_event_signup_people').select('id, withdraw_request_id').in('withdraw_request_id', chunk).order('id').range(a, b));
  const peopleOf = new Map<string, string[]>();
  for (const p of named) peopleOf.set(p.withdraw_request_id, [...(peopleOf.get(p.withdraw_request_id) ?? []), p.id]);
  // A no given before the club moved the event no longer closes the door (mig 592's club_event_withdraw_ask; /legal 4B M2.3).
  const stillRefused = (r: RequestRow) => {
    const moved = movedOf.get(r.payment_id);
    return r.state === 'declined' && (!moved || (!!r.answered_at && r.answered_at > moved));
  };
  const declined = new Set(rows.filter(stillRefused).map(r => r.id));
  const refusedOf = new Map<string, string[]>();
  for (const r of rows) if (declined.has(r.id)) refusedOf.set(r.payment_id, [...(refusedOf.get(r.payment_id) ?? []), ...(peopleOf.get(r.id) ?? [])]);
  for (const r of rows) {
    out.set(r.payment_id, { refused: refusedOf.get(r.payment_id) ?? [], latest: {
      id: r.id, kind: r.kind, state: r.state, everyone: r.everyone, adults: r.adult_count, children: r.child_count,
      askedAt: r.asked_at, answeredAt: r.answered_at, answeredBy: r.answered_by_name, feeTicked: r.fee_ticked, refundId: r.refund_id,
      people: peopleOf.get(r.id) ?? [],
    } });
  }
  return out;
}

/** The state a record reads as now: a hold past its time is released (ruling 7: "free and read as ended the moment the hold
 *  ends"). */
export const readState = (state: PaymentState, heldUntil: string, now = Date.now()): PaymentState =>
  (state === 'held' && Date.parse(heldUntil) <= now ? 'released' : state);

/** What is left to refund on a record (mig 589's `club_event_refund_left`): tickets, and the family's fee when it paid online. */
const leftOf = (r: PaymentRow, taken: RecordRefunds['takenCents']): number =>
  Math.max(0, r.total_cents - taken.tickets)
  + (r.rail && !r.received_again_at && r.fee_payer === 'family' ? Math.max(0, r.fee_cents - taken.fee) : 0);

const toMoney = (r: PaymentRow, marks: SignupMoney['marks'], now: number, refunds: RecordRefunds | null,
  requests: { latest: WithdrawRequest; refused: string[] } | null, disputed = false): SignupMoney => ({
  disputed,
  request: requests?.latest ?? null, refusedPeople: requests?.refused ?? [], movedAt: r.moved_at, movePromisedAt: r.move_promised_at,
  feeCents: r.fee_cents, receivedAgainAt: r.received_again_at, refund: refunds?.ending ?? null,
  parts: refunds?.parts ?? [], inStripeCents: refunds?.inStripeCents ?? 0,
  leftCents: leftOf(r, refunds?.takenCents ?? { tickets: 0, fee: 0 }),
  id: r.id, signupId: r.signup_id, state: readState(r.state, r.held_until, now), priceKind: r.price_kind,
  adults: r.adult_count, children: r.child_count, adultCents: r.adult_cents, childCents: r.child_cents, totalCents: r.total_cents,
  taxCents: r.tax_cents, taxName: r.tax_name, taxNumber: r.tax_number, taxClass: r.tax_class, heldUntil: r.held_until,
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
  const paidIds = rows.filter(r => r.state === 'paid' || r.state === 'clearing').map(r => r.id);
  // Session 4B: a request is made only on a paid record (mig 589).
  // Stage 1 Session B (O0-1): which paid records the payer's bank is disputing (a refund on one waits). A screen, so a failed read
  // says no dispute (its refund reads "on its way", as before) rather than breaking the list; every refund press asks again itself.
  const onlineOf = new Map(rows.filter(r => r.online_payment_id && paidIds.includes(r.id)).map(r => [r.online_payment_id!, r.id]));
  const disputedOnline = await disputedPayments([...onlineOf.keys()]).catch(e => {
    console.error('[club-event-money] the dispute read failed:', e instanceof Error ? e.message : String(e));
    return new Set<string>();
  });
  const disputed = new Set([...disputedOnline].map(id => onlineOf.get(id)!));
  const [refunds, requests] = await Promise.all([readRefunds(paidIds, disputed), readRequests(paidIds, new Map(rows.map(r => [r.id, r.moved_at ?? r.move_promised_at])))]);
  for (const r of rows) {
    if (r.signup_id) out.set(r.signup_id, toMoney(r, marksOf.get(r.id) ?? [], now, refunds.get(r.id) ?? null, requests.get(r.id) ?? null, disputed.has(r.id)));
  }
  return out;
}

// ─── Mark received and its undo (rulings 2, 7, 8) ───────────────────────────────────────────────────────────────────

export type MoneyAct = { ok: true } | { ok: false; status: number; error: string };

const RW = PW.receive.say;
/** A team's bill refuses in a bill's words, never "sign-up" (2b): the on-the-record acts default to them, the sign-up acts pass RW. */
type ReceivedSay = Record<Exclude<keyof typeof RW, 'noSpots'>, string> & { noSpots: (n: number) => string };
const BILL_RW: ReceivedSay = { ...RW, ...TEAM_BILL_WORDS.club.say };

function moneyRefusal(error: { code?: string; details?: string | null; message?: string }, say: ReceivedSay = RW): MoneyAct {
  switch (error.code) {
    case 'ES032': return { ok: false, status: 409, error: say.noSpots(Number(error.details) || 0) };
    case 'ES033': return { ok: false, status: 409, error: say.ended };
    case 'ES034': return { ok: false, status: 409, error: say.cancelled };
    case 'ES035': return { ok: false, status: 409, error: say.already };
    case 'ES036': return { ok: false, status: 409, error: say.notReceived };
    case 'ES037': return { ok: false, status: 400, error: say.refused };
    default:
      // A day in a closed fiscal year (mig 318's accounting_entries_fiscal_lock) is the books' own refusal.
      if ((error.message ?? '').startsWith('year_closed:')) return { ok: false, status: 409, error: say.closedYear };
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
  return markPaymentReceived(orgId, paymentId, body, actor, RW);
}

/** Mark received ON THE RECORD (a team's bill: its list may be gone with the clean-up, the bill stays; mig 629). The caller
 *  has proved the record is this club's and the kind it means. */
export async function markPaymentReceived(orgId: string, paymentId: string,
  body: { on?: unknown; method?: unknown; reference?: unknown }, actor: { id: string | null; name: string }, say: ReceivedSay = BILL_RW): Promise<MoneyAct> {
  const on = typeof body.on === 'string' && isRealDay(body.on) ? body.on : null;
  const method = typeof body.method === 'string' && (['etransfer', 'cash', 'cheque', 'other'] as string[]).includes(body.method) ? body.method : null;
  const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 60) : '';
  if (!on || !method || on > tournamentToday()) return { ok: false, status: 400, error: say.refused };
  const { error } = await supabaseAdmin.rpc('club_event_payment_received', {
    p_org: orgId, p_payment: paymentId, p_on: on, p_method: method, p_reference: reference || null,
    p_actor: actor.id, p_actor_name: actor.name,
  });
  return error ? moneyRefusal(error, say) : { ok: true };
}

/**
 * Confirm received on a TEAM's bill (part 3, mig 638; ask 76): one press covers what the team said it sent, or everything left when
 * nothing waits. `expectCents` is the amount the window showed: a second press (Who's coming and Coming due both offer it,
 * /accounting S7) or a version 2 that crossed it finds a different amount and writes nothing (ES070).
 */
export async function markTeamBillReceived(orgId: string, paymentId: string,
  body: { on?: unknown; method?: unknown; reference?: unknown; expectCents?: unknown }, actor: { id: string | null; name: string }): Promise<MoneyAct> {
  const on = typeof body.on === 'string' && isRealDay(body.on) ? body.on : null;
  const method = typeof body.method === 'string' && (['etransfer', 'cash', 'cheque', 'other'] as string[]).includes(body.method) ? body.method : null;
  const reference = typeof body.reference === 'string' ? body.reference.trim().slice(0, 60) : '';
  const expect = typeof body.expectCents === 'number' && Number.isInteger(body.expectCents) && body.expectCents > 0 ? body.expectCents : null;
  if (!on || !method || on > tournamentToday()) return { ok: false, status: 400, error: BILL_RW.refused };
  const { error } = await supabaseAdmin.rpc('club_event_team_bill_received', {
    p_org: orgId, p_payment: paymentId, p_on: on, p_method: method, p_reference: reference || null,
    p_actor: actor.id, p_actor_name: actor.name, p_expect: expect,
  });
  if (error?.code === 'ES070') return { ok: false, status: 409, error: TEAM_BILL_WORDS.club.say.moved };
  return error ? moneyRefusal(error, BILL_RW) : { ok: true };
}

/** Undo a mistaken Mark received: a visible entry (its lines voided, kept), never a delete. */
export async function undoReceived(orgId: string, eventId: string, signupId: string, actor: { id: string | null; name: string }): Promise<MoneyAct> {
  const paymentId = await paymentOf(orgId, eventId, signupId);
  if (!paymentId) return { ok: false, status: 404, error: RW.notReceived };
  return undoPaymentReceived(orgId, paymentId, actor, RW);
}

/** Undo ON THE RECORD (a team's bill; mig 629 voids the team's line with the club's two). */
export async function undoPaymentReceived(orgId: string, paymentId: string, actor: { id: string | null; name: string }, say: ReceivedSay = BILL_RW): Promise<MoneyAct> {
  const { error } = await supabaseAdmin.rpc('club_event_payment_undo', { p_org: orgId, p_payment: paymentId, p_actor: actor.id, p_actor_name: actor.name });
  return error ? moneyRefusal(error, say) : { ok: true };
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
