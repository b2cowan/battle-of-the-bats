import 'server-only';
/**
 * THE CLUB'S SPONSORSHIP DEALS — READS AND WRITES (Board Ready Stage 6, Part 2; mig 526). Service role only, as every club
 * money table: the admin routes have asked `requireSponsorships` before they reach here; the business's page reaches a deal
 * only through its link's one door (lib/sponsor-deal-view.ts). The answers a business gave are read only through
 * `readDealAnswers` in lib/club-form-staff.ts (the Stage 4 guard).
 *
 *   · Every offer EMAIL leaves a row in club_sponsor_offers with the address, the reason, its date and who sent it (a name
 *     kept as it was) — CASL's burden of proof is the sender's (/legal §1). "Make the link only" sends nothing and records
 *     no reason (owner call (c)).
 *   · A stop (unsubscribe, "Do not offer again") is insert-only and per club + address; a family opt-out is read live.
 *   · A deal's place shows only when `dealPlaceUp` says so (paid, or the logo line ticked); the logo the business sent is
 *     private until then, and copied to the public logo bucket when the place goes up (Part 2: "a public link only once the
 *     place shows").
 */
import { randomUUID } from 'crypto';
import { supabaseAdmin } from './supabase-admin';
import { ORG_LOGO_BUCKET } from './org-image-limits';
import { newSponsorLogoFileName, sponsorLogoObjectPath } from './sponsor-logo';
import { CLUB_FORM_BUCKET } from './club-form-server';
import { getFamilySuppressionList } from './family-email';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { dealPlacesFound, removeLogoFile } from './club-sponsorships-server';
import {
  dealPlaceUp, dealPlacesToSync, invoiceNumber, LOGO_ITEM,
  type ClubDeal, type DealPlace, type DealState, type OfferReason, stopsFollowingBusiness,
} from './club-sponsorship-deals';
import type { PackageItem, SponsorPlaceKind } from './club-sponsorships';
import { creditNoteNumber, invoiceStanding, refundLeft, type DealPayment, type DealRefund } from './club-sponsor-invoice';
import { DUES_PAYMENT_METHOD_LABEL, paymentMethodInSentence, type DuesPaymentMethod } from './types';
import { PAY_STATE_WORDS } from './pay-state-words';
import { blocksRefund, disputeOutcome } from './online-payment-dispute';

// ── Reading deals ──────────────────────────────────────────────────────────────────────────────────

type DealRow = {
  id: string; sponsor_id: string; package_id: string; package_name: string; package_items: PackageItem[]; logo_on_site: boolean;
  place_kind: SponsorPlaceKind; target_id: string | null; target_name: string | null; ends_on: string | null; amount: number | string;
  charge_tax: boolean; state: DealState; link_version: number; offered_on: string; offered_at: string; offered_by_name: string;
  offered_to: string | null; emailed_at: string | null; opened_at: string | null; link_unsent_at: string | null; form_at: string | null; business_name: string | null;
  invoice_year: number | null; invoice_seq: number | null; invoiced_on: string | null; due_on: string | null; tax_kind: 'GST' | 'HST' | null;
  tax_rate: number | string | null; tax_amount: number | string | null; total: number | string | null; withdrawn_at: string | null;
  revised_on: string | null; invoice_emailed_at: string | null; paid_on: string | null;
  invoice_places: { kind: SponsorPlaceKind; targetId: string | null; targetName: string | null }[] | null;
  card_fee: number | string | null; card_fee_tax: number | string | null;
  withdrawn_by_name: string | null; withdrawn_reason: string | null;
  club_sponsors: { name: string } | { name: string }[] | null;
  club_sponsor_deal_places: { position: number; place_kind: SponsorPlaceKind; target_id: string | null; target_name: string | null }[] | null;
};
const DEAL_COLUMNS = [
  'id', 'sponsor_id', 'package_id', 'package_name', 'package_items', 'logo_on_site', 'place_kind', 'target_id', 'target_name', 'ends_on',
  'amount', 'charge_tax', 'state', 'link_version', 'offered_on', 'offered_at', 'offered_by_name', 'offered_to', 'emailed_at', 'opened_at', 'link_unsent_at',
  'form_at', 'business_name', 'invoice_year', 'invoice_seq', 'invoiced_on', 'due_on', 'tax_kind', 'tax_rate', 'tax_amount', 'total',
  'withdrawn_at', 'withdrawn_by_name', 'withdrawn_reason', 'revised_on', 'invoice_emailed_at', 'paid_on', 'invoice_places', 'card_fee', 'card_fee_tax', 'club_sponsors(name)',
  'club_sponsor_deal_places(position, place_kind, target_id, target_name)',
].join(', ');

const num = (v: number | string | null): number => (v == null ? 0 : Number(v));

/** The deal's places in order; a deal with no rows (an older writer, before the trigger: never expected) is its own one place. */
function placesOf(r: DealRow): DealPlace[] {
  const rows = [...(r.club_sponsor_deal_places ?? [])].sort((a, b) => a.position - b.position);
  return rows.length
    ? rows.map(p => ({ kind: p.place_kind, targetId: p.target_id, targetName: p.target_name }))
    : [{ kind: r.place_kind, targetId: r.target_id, targetName: r.target_name }];
}

/** The places the invoice was issued with (mig 603), once the deal's places changed after it; null while they have not. */
function invoicedPlacesOf(r: DealRow): DealPlace[] | null {
  const list = Array.isArray(r.invoice_places) ? r.invoice_places : [];
  return list.length ? list.map(p => ({ kind: p.kind, targetId: p.targetId ?? null, targetName: p.targetName ?? null })) : null;
}

function dealOf(r: DealRow, done: ClubDeal['done'], payments: readonly DealPayment[]): ClubDeal & { linkVersion: number } {
  const { paid, live } = invoiceStanding(num(r.total), payments);
  const last = live[live.length - 1];
  const sponsor = Array.isArray(r.club_sponsors) ? r.club_sponsors[0] : r.club_sponsors;
  return {
    id: r.id, sponsorId: r.sponsor_id, businessName: r.business_name ?? sponsor?.name ?? '', packageId: r.package_id,
    packageName: r.package_name, items: Array.isArray(r.package_items) ? r.package_items : [], logoOnSite: r.logo_on_site,
    placeKind: r.place_kind, targetId: r.target_id, targetName: r.target_name, places: placesOf(r), invoicedPlaces: invoicedPlacesOf(r), endsOn: r.ends_on, amount: num(r.amount),
    chargeTax: r.charge_tax, state: r.state, offeredOn: r.offered_on, offeredAt: r.offered_at, offeredByName: r.offered_by_name,
    offeredTo: r.offered_to, emailedAt: r.emailed_at, openedAt: r.opened_at, linkUnsentAt: r.link_unsent_at, formAt: r.form_at,
    invoice: r.invoice_seq != null && r.invoice_year != null
      ? {
        number: invoiceNumber(r.invoice_year, r.invoice_seq), issuedOn: r.invoiced_on ?? '', dueOn: r.due_on ?? '',
        taxKind: r.tax_kind, taxRate: r.tax_rate == null ? null : Number(r.tax_rate), tax: num(r.tax_amount), total: num(r.total),
        ...(r.card_fee != null ? { cardFee: num(r.card_fee), cardFeeTax: num(r.card_fee_tax) } : {}),
      }
      : null,
    revisedOn: r.revised_on, invoiceEmailedAt: r.invoice_emailed_at, paidOn: r.paid_on,
    // "Paid Mar 3 · online, card": an online card payment says the shared staff word (D11); a card taken by hand says "card".
    paidHow: last ? paymentMethodInSentence(last.card ? PAY_STATE_WORDS.onlineCard : DUES_PAYMENT_METHOD_LABEL[last.method]) : null,
    paidAmount: paid,
    withdrawn: r.withdrawn_at ? { at: r.withdrawn_at, byName: r.withdrawn_by_name ?? '', reason: r.withdrawn_reason ?? '' } : null,
    done, linkVersion: r.link_version,
  };
}

async function doneFor(dealIds: string[]): Promise<Map<string, ClubDeal['done']>> {
  const out = new Map<string, ClubDeal['done']>();
  if (!dealIds.length) return out;
  const rows = await fetchAllIn<{ deal_id: string; item_id: string; done_at: string; done_by_name: string }>(dealIds, (ids, from, to) =>
    supabaseAdmin.from('club_sponsor_deal_items').select('deal_id, item_id, done_at, done_by_name').in('deal_id', ids)
      .order('deal_id').order('item_id').range(from, to));
  for (const r of rows) {
    const m = out.get(r.deal_id) ?? {};
    m[r.item_id] = { at: r.done_at, byName: r.done_by_name };
    out.set(r.deal_id, m);
  }
  return out;
}

// ── Payments (Part 3a, mig 528) ─────────────────────────────────────────────────────────────────────

type PaymentRow = {
  id: string; deal_id: string; amount: number | string; tax_part: number | string; received_on: string; method: DuesPaymentMethod;
  reference: string | null; note: string | null; recorded_by_name: string; recorded_at: string; voided_at: string | null; voided_by_name: string | null; void_reason: string | null; returned_at: string | null; dispute_lost_at: string | null;
  // Part 3b (mig 530): a card payment.
  online_payment_id: string | null; card_brand: string | null; card_last4: string | null; fee_paid_by: 'club' | 'sponsor' | null;
  fee_amount: number | string | null; fee_charged: number | string; fee_tax: number | string;
  online_payments: { paid_at: string | null; stripe_payment_intent_id: string | null } | { paid_at: string | null; stripe_payment_intent_id: string | null }[] | null;
};
const PAYMENT_COLUMNS = 'id, deal_id, amount, tax_part, received_on, method, reference, note, recorded_by_name, recorded_at, voided_at, voided_by_name, void_reason, returned_at, dispute_lost_at, '
  + 'online_payment_id, card_brand, card_last4, fee_paid_by, fee_amount, fee_charged, fee_tax, online_payments(paid_at, stripe_payment_intent_id)';
const paymentOf = (r: PaymentRow, disputed: ReadonlySet<string> = new Set()): DealPayment => {
  const op = Array.isArray(r.online_payments) ? r.online_payments[0] : r.online_payments;
  return {
    id: r.id, amount: num(r.amount), taxPart: num(r.tax_part), receivedOn: r.received_on, method: r.method, reference: r.reference, note: r.note,
    recordedByName: r.recorded_by_name, recordedAt: r.recorded_at,
    voided: r.voided_at ? { at: r.voided_at, byName: r.voided_by_name ?? '', reason: r.void_reason ?? '' } : null,
    returned: r.returned_at != null,
    disputeLost: r.dispute_lost_at != null,
    card: r.online_payment_id ? {
      brand: r.card_brand, last4: r.card_last4, paidAt: op?.paid_at ?? null, reference: op?.stripe_payment_intent_id ?? null,
      feePaidBy: r.fee_paid_by ?? 'club', fee: num(r.fee_amount), feeCharged: num(r.fee_charged), feeTax: num(r.fee_tax),
      disputed: disputed.has(r.online_payment_id),
    } : null,
  };
};

// ── Refunds to the card (Part 3b, mig 530) ──────────────────────────────────────────────────────────

type RefundRow = {
  id: string; deal_id: string; payment_id: string; amount: number | string; tax_part: number | string; whole: boolean; ends_deal: boolean;
  reason: string | null; status: DealRefund['status']; failure_reason: string | null; refunded_on: string | null; succeeded_at: string | null;
  failed_at: string | null; created_at: string; created_by_name: string | null; stripe_refund_id: string | null; emailed_at: string | null; credit_seq: number | null; income_entry_id: string | null;
  // Mig 542: a refund made in the club's own Stripe dashboard.
  origin: 'app' | 'stripe'; fee_part: number | string; fee_tax_part: number | string; fee_refund_entry_id: string | null; stripe_created_at: string | null; stripe_reason: string | null;
  finished_at: string | null; finished_by_name: string | null; outcome: 'ended' | 'owing' | null; after_lost_dispute: boolean; credit_on: string | null;
};
const REFUND_COLUMNS = 'id, deal_id, payment_id, amount, tax_part, whole, ends_deal, reason, status, failure_reason, refunded_on, succeeded_at, failed_at, created_at, created_by_name, stripe_refund_id, emailed_at, credit_seq, income_entry_id, '
  + 'origin, fee_part, fee_tax_part, fee_refund_entry_id, stripe_created_at, stripe_reason, finished_at, finished_by_name, outcome, after_lost_dispute, credit_on';
const refundOf = (r: RefundRow, invoiceNo: string | null): DealRefund => ({
  id: r.id, paymentId: r.payment_id, amount: num(r.amount), taxPart: num(r.tax_part), whole: r.whole, endsDeal: r.ends_deal, reason: r.reason,
  status: r.status, failureReason: r.failure_reason, refundedOn: r.refunded_on, succeededAt: r.succeeded_at, failedAt: r.failed_at,
  // A refund made in Stripe was nobody's here (no maker, no reason until it is finished; who finished it is `finished`).
  createdAt: r.created_at, createdByName: r.created_by_name, stripeRefundId: r.stripe_refund_id, emailedAt: r.emailed_at,
  // Booked: its lines were written (a Stripe refund that returned only the fee has a fee line and no sponsorship line).
  booked: r.income_entry_id != null || r.fee_refund_entry_id != null,
  creditNumber: r.credit_seq != null && invoiceNo ? creditNoteNumber(invoiceNo, r.credit_seq) : null,
  origin: r.origin, feePart: num(r.fee_part), feeTaxPart: num(r.fee_tax_part), stripeCreatedAt: r.stripe_created_at, stripeReason: r.stripe_reason,
  finished: r.finished_at ? { at: r.finished_at, byName: r.finished_by_name ?? '', outcome: r.outcome } : null,
  afterLostDispute: r.after_lost_dispute, creditOn: r.credit_on,
});

/** Every refund on these deals, oldest first (a failed one stays on record: "Refund didn't reach the card"). */
async function refundsFor(orgId: string, dealIds: string[], numbers: Map<string, string | null>): Promise<Map<string, DealRefund[]>> {
  const out = new Map<string, DealRefund[]>();
  for (let i = 0; i < dealIds.length; i += 200) {
    const { data, error } = await supabaseAdmin.from('club_sponsor_deal_refunds').select(REFUND_COLUMNS)
      .eq('org_id', orgId).in('deal_id', dealIds.slice(i, i + 200)).order('created_at');
    if (error) throw error;
    for (const r of (data ?? []) as unknown as RefundRow[]) out.set(r.deal_id, [...(out.get(r.deal_id) ?? []), refundOf(r, numbers.get(r.deal_id) ?? null)]);
  }
  return out;
}

async function paymentsFor(orgId: string, dealIds: string[]): Promise<Map<string, DealPayment[]>> {
  const out = new Map<string, DealPayment[]>();
  for (let i = 0; i < dealIds.length; i += 200) {
    const { data, error } = await supabaseAdmin.from('club_sponsor_deal_payments').select(PAYMENT_COLUMNS)
      .eq('org_id', orgId).in('deal_id', dealIds.slice(i, i + 200)).order('received_on').order('recorded_at');
    if (error) throw error;
    const rows = (data ?? []) as unknown as PaymentRow[];
    const disputed = await openDisputesOn(orgId, rows.map(r => r.online_payment_id).filter((id): id is string => !!id));
    for (const r of rows) out.set(r.deal_id, [...(out.get(r.deal_id) ?? []), paymentOf(r, disputed)]);
  }
  return out;
}

/** The card payments a dispute that stops a refund is open on (the refund's own check, `refundBlockedByDispute`, read from our
 *  rows rather than asked of Stripe: the window's early word, never the gate — the refund route still asks Stripe). It sits
 *  under EVERY deal read (the business's page and its pay step included), so a failed read is no flag, never a failed page
 *  (/review 2026-11-24). Chunked: a deal can hold several payments. */
async function openDisputesOn(orgId: string, onlinePaymentIds: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  for (let i = 0; i < onlinePaymentIds.length; i += 100) {
    const { data, error } = await supabaseAdmin.from('online_payment_disputes').select('online_payment_id, status')
      .eq('org_id', orgId).in('online_payment_id', onlinePaymentIds.slice(i, i + 100));
    if (error) { console.warn('[sponsorships] the dispute flag could not be read; the refund route still checks:', error.message); return out; }
    for (const d of (data ?? []) as Array<{ online_payment_id: string; status: string }>) if (blocksRefund(d.status)) out.add(d.online_payment_id);
  }
  return out;
}

/**
 * OFFER AGAIN'S REASON (Part 4a ruling 8A; /legal 2026-11-25, CASL s.10(10)(a)): for each business, the day of its latest
 * payment to THIS club that still stands, received on or before `today`. A payment stands when it isn't voided, hasn't gone
 * back (`returned_at`: refunded in full, or a dispute lost to the bank), and its deal isn't withdrawn (a refund that ended the
 * deal withdraws it, and its payment rows stay on record — so the deal's state is read too, not only the payment's). /legal's
 * should-fix, built as recommended: a payment with a dispute still open, or on a deal a pending refund would end, doesn't
 * count until that settles. A dispute lost to the bank never counts, whatever part of the payment it took (ruling 8A); one
 * won, closed or prevented counts again. A part payment and a partly refunded payment count: the business did buy. Every row is read
 * (paged): a payment missed here is a reason missed, and one counted wrongly is an email sent without one.
 */
export async function readStandingPaidOn(orgId: string, today: string): Promise<Map<string, string>> {
  const [deals, payments, ending, givenBack] = await Promise.all([
    fetchAll<{ id: string; sponsor_id: string }>((from, to) =>
      supabaseAdmin.from('club_sponsor_deals').select('id, sponsor_id').eq('org_id', orgId).neq('state', 'withdrawn').order('id').range(from, to)),
    fetchAll<{ id: string; deal_id: string; received_on: string; online_payment_id: string | null }>((from, to) =>
      supabaseAdmin.from('club_sponsor_deal_payments').select('id, deal_id, received_on, online_payment_id').eq('org_id', orgId)
        .is('voided_at', null).is('returned_at', null).lte('received_on', today).order('id').range(from, to)),
    fetchAll<{ deal_id: string }>((from, to) =>
      supabaseAdmin.from('club_sponsor_deal_refunds').select('deal_id').eq('org_id', orgId).eq('status', 'pending').eq('ends_deal', true).order('id').range(from, to)),
    givenBackInStripe(orgId),
  ]);
  // Unlike the refund flag, a failed dispute read fails the whole read: a reason must never be guessed.
  const disputes = await fetchAllIn<{ online_payment_id: string; status: string }>(
    payments.map(p => p.online_payment_id).filter((id): id is string => !!id),
    (ids, from, to) => supabaseAdmin.from('online_payment_disputes').select('online_payment_id, status')
      .eq('org_id', orgId).in('online_payment_id', ids).order('id').range(from, to),
  );
  const disputed = new Set(disputes.filter(d => disputeOutcome(d.status) !== 'won').map(d => d.online_payment_id));
  const sponsorOf = new Map(deals.map(d => [d.id, d.sponsor_id]));
  const endingDeals = new Set(ending.map(r => r.deal_id));
  const out = new Map<string, string>();
  for (const p of payments) {
    const sponsor = sponsorOf.get(p.deal_id);
    if (!sponsor || endingDeals.has(p.deal_id) || givenBack.has(p.id) || (p.online_payment_id && disputed.has(p.online_payment_id))) continue;
    const was = out.get(sponsor);
    if (!was || p.received_on > was) out.set(sponsor, p.received_on);
  }
  return out;
}

/**
 * Card payments given back in full by refunds made in Stripe that the club hasn't finished yet (Stage 6 fixes Part A: "Offer again
 * counts what is left after every refund, wherever it was made"). Finishing sets `returned_at`, which the read above already
 * filters; until then the payment row still reads as standing, so it is found here. A part refund keeps the payment counting.
 */
async function givenBackInStripe(orgId: string): Promise<Set<string>> {
  const waiting = await fetchAll<{ payment_id: string }>((from, to) =>
    supabaseAdmin.from('club_sponsor_deal_refunds').select('payment_id').eq('org_id', orgId).eq('origin', 'stripe')
      .is('finished_at', null).neq('status', 'failed').order('id').range(from, to));
  const ids = [...new Set(waiting.map(w => w.payment_id))];
  if (!ids.length) return new Set();
  const [pays, refunds] = await Promise.all([
    fetchAllIn<{ id: string; amount: number | string; tax_part: number | string; fee_charged: number | string; fee_tax: number | string }>(ids, (chunk, from, to) =>
      supabaseAdmin.from('club_sponsor_deal_payments').select('id, amount, tax_part, fee_charged, fee_tax').eq('org_id', orgId).in('id', chunk).order('id').range(from, to)),
    fetchAllIn<{ payment_id: string; status: DealRefund['status']; amount: number | string; tax_part: number | string; fee_part: number | string; fee_tax_part: number | string }>(ids, (chunk, from, to) =>
      supabaseAdmin.from('club_sponsor_deal_refunds').select('payment_id, status, amount, tax_part, fee_part, fee_tax_part').eq('org_id', orgId).in('payment_id', chunk)
        .order('id').range(from, to)),
  ]);
  // The one "what is left" sum (`refundLeft`, the payment window's and mig 542's): given back in full is nothing left.
  const shaped = refunds.map(r => ({ paymentId: r.payment_id, status: r.status, amount: num(r.amount), taxPart: num(r.tax_part), feePart: num(r.fee_part), feeTaxPart: num(r.fee_tax_part) }));
  return new Set(pays.filter(p => refundLeft({
    id: p.id, amount: num(p.amount), taxPart: num(p.tax_part),
    card: { feeCharged: num(p.fee_charged), feeTax: num(p.fee_tax) } as DealPayment['card'],
  }, shaped).left <= 0).map(p => p.id));
}

/** Has this business any payment on record other than voided ones, standing or not? */
export async function sponsorHasPayment(orgId: string, sponsorId: string): Promise<boolean> {
  const deals = await fetchAll<{ id: string }>((from, to) =>
    supabaseAdmin.from('club_sponsor_deals').select('id').eq('org_id', orgId).eq('sponsor_id', sponsorId).order('id').range(from, to));
  const paid = await fetchAllIn<{ id: string }>(deals.map(d => d.id), (ids, from, to) =>
    supabaseAdmin.from('club_sponsor_deal_payments').select('id').eq('org_id', orgId).in('deal_id', ids).is('voided_at', null).order('id').range(from, to));
  return paid.length > 0;
}

/** A deal's payments, voided ones included (they stay on record), in the order they arrived. */
export async function readDealPayments(orgId: string, dealId: string): Promise<DealPayment[]> {
  return (await paymentsFor(orgId, [dealId])).get(dealId) ?? [];
}

/** Every deal of the club, oldest offer first. */
export async function readDeals(orgId: string): Promise<(ClubDeal & { linkVersion: number })[]> {
  // Every deal, paged: Full, Offer again and "already holds it" are wrong the moment the newest ones fall off a page.
  const rows = await fetchAll<DealRow>((from, to) =>
    supabaseAdmin.from('club_sponsor_deals').select(DEAL_COLUMNS).eq('org_id', orgId).order('offered_at').order('id').range(from, to));
  const ids = rows.map(r => r.id);
  const [done, paid] = await Promise.all([doneFor(ids), paymentsFor(orgId, ids)]);
  return rows.map(r => dealOf(r, done.get(r.id) ?? {}, paid.get(r.id) ?? []));
}

/** One deal, with its payments (voided ones included) and its refunds — read once here, never again by a caller. */
export async function readDeal(orgId: string, id: string): Promise<(ClubDeal & { linkVersion: number; payments: DealPayment[]; refunds: DealRefund[] }) | null> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').select(DEAL_COLUMNS).eq('org_id', orgId).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as DealRow;
  const number = row.invoice_seq != null && row.invoice_year != null ? invoiceNumber(row.invoice_year, row.invoice_seq) : null;
  const [done, paid, back] = await Promise.all([doneFor([id]), paymentsFor(orgId, [id]), refundsFor(orgId, [id], new Map([[id, number]]))]);
  const payments = paid.get(id) ?? [];
  return { ...dealOf(row, done.get(id) ?? {}, payments), payments, refunds: back.get(id) ?? [] };
}

/** The business's own card on the deal's page (round 1 tab 5): what its link sent, as sent. */
export interface DealBusiness {
  name: string; contactName: string | null; email: string | null; phone: string | null; website: string | null;
  address: { street: string; city: string; province: string; postal: string } | null;
  /** The logo shown: the sponsor record's public one, or a short-lived signed link to the one sent and not yet showing. */
  logoUrl: string | null;
  logoWaiting: boolean;
}

export async function readDealBusiness(orgId: string, id: string): Promise<DealBusiness | null> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals')
    .select('business_name, contact_name, contact_email, phone, website, invoice_street, invoice_city, invoice_province, invoice_postal, logo_path, club_sponsors(name, logo_url, contact_name, contact_email, phone, link)')
    .eq('org_id', orgId).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const r = data as unknown as {
    business_name: string | null; contact_name: string | null; contact_email: string | null; phone: string | null; website: string | null;
    invoice_street: string | null; invoice_city: string | null; invoice_province: string | null; invoice_postal: string | null; logo_path: string | null;
    club_sponsors: { name: string; logo_url: string | null; contact_name: string | null; contact_email: string | null; phone: string | null; link: string | null } | null;
  };
  const s = Array.isArray(r.club_sponsors) ? r.club_sponsors[0] : r.club_sponsors;
  let logoUrl = s?.logo_url ?? null;
  if (r.logo_path) {
    const signed = await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).createSignedUrl(r.logo_path, 3600);
    logoUrl = signed.data?.signedUrl ?? logoUrl;
  }
  return {
    name: r.business_name ?? s?.name ?? '', contactName: r.contact_name ?? s?.contact_name ?? null, email: r.contact_email ?? s?.contact_email ?? null,
    phone: r.phone ?? s?.phone ?? null, website: r.website ?? s?.link ?? null,
    address: r.invoice_street && r.invoice_city && r.invoice_province && r.invoice_postal
      ? { street: r.invoice_street, city: r.invoice_city, province: r.invoice_province, postal: r.invoice_postal } : null,
    logoUrl, logoWaiting: !!r.logo_path,
  };
}

/** The offer emails a deal sent (its history and the reason it was offered for). */
export type DealOfferRead = { email: string; reason: OfferReason; reasonOn: string; kind: 'offer' | 'again'; sentAt: string; sentByName: string };

export async function readDealOffers(orgId: string, dealId: string): Promise<DealOfferRead[]> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_offers').select('email, reason, reason_on, kind, sent_at, sent_by_name')
    .eq('org_id', orgId).eq('deal_id', dealId).order('sent_at');
  if (error) throw error;
  return ((data ?? []) as { email: string; reason: OfferReason; reason_on: string; kind: 'offer' | 'again'; sent_at: string; sent_by_name: string }[])
    .map(r => ({ email: r.email, reason: r.reason, reasonOn: r.reason_on, kind: r.kind, sentAt: r.sent_at, sentByName: r.sent_by_name }));
}

// ── Who may be emailed an offer ────────────────────────────────────────────────────────────────────

/** The club's stops (address → source and day) and its family opt-outs (every address of an opted-out person). */
export async function readOfferBars(
  orgId: string, typed?: { sponsorId: string; email: string },
): Promise<{ stops: Map<string, { source: 'unsubscribe' | 'club'; on: string }>; family: Set<string>; everywhere: Set<string> }> {
  // ⚠ EVERY row, in a fixed order (/legal 2026-11-23): a select stops at 1,000 rows without an error, and a stop that is missed
  // here is an address emailed after it said no. `email` is unique within the club, so the paged order is stable.
  // Ruling 59 (Board Ready 5 P5): the product-wide "no more email from FieldLogicHQ" stops too, for every address this club has
  // on record (and the one typed now) — never the whole product's list. A read that fails throws: no window offers to email an
  // address it couldn't check; the send itself checks again, fail-closed.
  const [rows, family, book] = await Promise.all([
    fetchAll<{ email: string; source: 'unsubscribe' | 'club'; stopped_at: string }>((from, to) =>
      supabaseAdmin.from('club_sponsor_offer_stops').select('email, source, stopped_at').eq('org_id', orgId).order('email').range(from, to)),
    getFamilySuppressionList(orgId),
    readBusinessAddresses(orgId),
  ]);
  if (typed) book.get(typed.sponsorId)?.push(typed.email); // an address typed for them now is theirs too
  const known = [...book.values()].flat().concat(typed ? [typed.email] : [])
    .map(e => (e ?? '').trim().toLowerCase()).filter(Boolean);
  const everywhereRows = await fetchAllIn<{ email: string }>(known, (chunk, from, to) =>
    supabaseAdmin.from('email_address_stops').select('email').in('email', chunk).order('email').range(from, to));
  const everywhere = new Set(everywhereRows.map(r => r.email.trim().toLowerCase()));
  const stops = new Map<string, { source: 'unsubscribe' | 'club'; on: string }>();
  for (const r of rows) stops.set(r.email, { source: r.source, on: r.stopped_at });
  if (rows.length === 0) return { stops, family, everywhere };
  return { stops: stopsFollowingBusiness(stops, book.values()), family, everywhere };
}

/** Every address each business has on record: its contact email, each deal's offered and form addresses, each offer sent.
 *  Paged, like the stops: a missed address is one emailed after it said no. */
async function readBusinessAddresses(orgId: string): Promise<Map<string, (string | null)[]>> {
  const [sponsors, deals, offers] = await Promise.all([
    fetchAll<{ id: string; contact_email: string | null }>((from, to) =>
      supabaseAdmin.from('club_sponsors').select('id, contact_email').eq('org_id', orgId).order('id').range(from, to)),
    fetchAll<{ id: string; sponsor_id: string; offered_to: string | null; contact_email: string | null }>((from, to) =>
      supabaseAdmin.from('club_sponsor_deals').select('id, sponsor_id, offered_to, contact_email').eq('org_id', orgId).order('id').range(from, to)),
    fetchAll<{ deal_id: string | null; email: string }>((from, to) =>
      supabaseAdmin.from('club_sponsor_offers').select('deal_id, email').eq('org_id', orgId).order('id').range(from, to)),
  ]);
  const bySponsor = new Map<string, (string | null)[]>(sponsors.map(s => [s.id, [s.contact_email]]));
  const sponsorOf = new Map(deals.map(d => [d.id, d.sponsor_id]));
  for (const d of deals) bySponsor.get(d.sponsor_id)?.push(d.offered_to, d.contact_email);
  for (const o of offers) bySponsor.get(sponsorOf.get(o.deal_id ?? '') ?? '')?.push(o.email);
  return bySponsor;
}

/** "Do not offer again" (ask 13): for good, per club and address; a second press finds it written. */
export async function addOfferStop(orgId: string, email: string, by: { userId: string; name: string }): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsor_offer_stops')
    .upsert({ org_id: orgId, email: email.trim().toLowerCase(), source: 'club', stopped_by: by.userId, stopped_by_name: by.name }, { onConflict: 'org_id,email', ignoreDuplicates: true });
  if (error) throw error;
}

// ── Offering ───────────────────────────────────────────────────────────────────────────────────────

export interface NewDeal {
  sponsorId: string;
  pkg: { id: string; name: string; items: PackageItem[]; logoOnSite: boolean };
  /** Where it shows, in order, each checked as the club's own (`findPlaces`): the package's, or changed for this business (P2 A). */
  places: DealPlace[];
  endsOn: string | null;
  amount: number;
  chargeTax: boolean;
  offeredOn: string;
  offeredTo: string | null;
}

/** The places argument mig 600's two functions take. */
const placesArg = (places: readonly DealPlace[]) => places.map(p => ({ kind: p.kind, targetId: p.targetId, targetName: p.targetName }));

/** A new deal and its places, in ONE transaction (mig 600 `club_sponsor_deal_offer`): a deal never lands with half its places. */
export async function createDeal(orgId: string, by: { userId: string; name: string }, d: NewDeal): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc('club_sponsor_deal_offer', {
    p_org: orgId, p_sponsor: d.sponsorId, p_package: d.pkg.id, p_package_name: d.pkg.name, p_package_items: d.pkg.items,
    p_logo_on_site: d.pkg.logoOnSite, p_places: placesArg(d.places), p_ends_on: d.endsOn, p_amount: d.amount, p_charge_tax: d.chargeTax,
    p_offered_on: d.offeredOn, p_offered_by: by.userId, p_offered_by_name: by.name, p_offered_to: d.offeredTo,
  });
  if (error) throw error;
  return data as string;
}

/** A new business from the Offer window: a name and an email (ask: "They fill in the rest"). */
export async function createBareSponsor(orgId: string, userId: string, name: string, email: string | null): Promise<string> {
  const { data: last } = await supabaseAdmin.from('club_sponsors').select('position').eq('org_id', orgId).order('position', { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabaseAdmin.from('club_sponsors').insert({
    org_id: orgId, name, contact_email: email, position: ((last as { position: number } | null)?.position ?? 0) + 1, created_by: userId,
  }).select('id').single();
  if (error) throw error;
  return (data as { id: string }).id;
}

/** A business picked from the list that had no email on file keeps the one typed (the offer's address). */
export async function rememberSponsorEmail(orgId: string, sponsorId: string, email: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsors').update({ contact_email: email, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', sponsorId).is('contact_email', null);
  if (error) throw error;
}

/** The CASL record of an offer email that went out (insert-only). */
export async function recordOfferEmail(orgId: string, dealId: string, o: {
  email: string; businessName: string; reason: OfferReason; reasonOn: string; kind: 'offer' | 'again'; by: { userId: string; name: string };
}): Promise<void> {
  const [{ error }, upd] = await Promise.all([
    supabaseAdmin.from('club_sponsor_offers').insert({
      org_id: orgId, deal_id: dealId, business_name: o.businessName, email: o.email.trim().toLowerCase(), reason: o.reason, reason_on: o.reasonOn,
      kind: o.kind, sent_by: o.by.userId, sent_by_name: o.by.name,
    }),
    supabaseAdmin.from('club_sponsor_deals').update({ emailed_at: new Date().toISOString(), offered_to: o.email.trim().toLowerCase(), updated_at: new Date().toISOString() })
      .eq('org_id', orgId).eq('id', dealId),
  ]);
  if (error) throw error;
  if (upd.error) throw upd.error;
}

/** A deal whose email never went out is removed whole (nothing was offered). */
export async function deleteUnsentDeal(orgId: string, dealId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsor_deals').delete().eq('org_id', orgId).eq('id', dealId).is('emailed_at', null).eq('state', 'offered');
  if (error) throw error;
}

/** How many deals this business has been offered on this package today. The batch asks just before it makes a row's deal: more
 *  than it knows of means a second press is running elsewhere (another tab, another admin, another server). */
export async function offeredPackageToday(orgId: string, sponsorId: string, packageId: string, today: string): Promise<number> {
  const { count, error } = await supabaseAdmin.from('club_sponsor_deals').select('id', { count: 'exact', head: true }).eq('org_id', orgId)
    .eq('sponsor_id', sponsorId).eq('package_id', packageId).eq('offered_on', today).neq('state', 'withdrawn');
  if (error) throw error;
  return count ?? 0;
}

/** "Send the link again" / "Make a new link": the old link stops working (its version is no longer the deal's). */
export async function replaceDealLink(orgId: string, dealId: string): Promise<number | null> {
  const deal = await readDeal(orgId, dealId);
  if (!deal) throw new Error('replaceDealLink: no deal');
  const next = deal.linkVersion + 1;
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').update({ link_version: next, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', dealId).eq('link_version', deal.linkVersion).select('id');
  if (error) throw error;
  // null: someone else replaced it first — the caller says so rather than send a link that is already dead.
  return data?.length ? next : null;
}

/**
 * Was the deal's current link emailed? Read for a replaced link's page, which sends its reader to "the club's newer email"
 * only when one went (B-2). A new link made with nothing emailed stamps `link_unsent_at` (mig 527); a later offer row means
 * an email has gone since.
 */
export async function newerLinkEmailed(orgId: string, dealId: string, linkUnsentAt: string | null): Promise<boolean> {
  const last = (await readDealOffers(orgId, dealId)).at(-1);
  return !!last && (!linkUnsentAt || Date.parse(last.sentAt) > Date.parse(linkUnsentAt));
}

/** A new link went out with nothing emailed (Make a new link, a reason that has run out): the history says so. */
export async function markLinkUnsent(orgId: string, dealId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_sponsor_deals').update({ link_unsent_at: new Date().toISOString() }).eq('org_id', orgId).eq('id', dealId);
  if (error) throw error;
}

/** The business opened its link: the first time is kept ("opened Feb 27"). */
export async function markDealOpened(dealId: string): Promise<void> {
  await supabaseAdmin.from('club_sponsor_deals').update({ opened_at: new Date().toISOString() }).eq('id', dealId).is('opened_at', null);
}

// ── Changing a deal ────────────────────────────────────────────────────────────────────────────────

/**
 * Where it shows and its last day — on the deal, at any state but withdrawn (ask 1: "A deal's place changes on the deal";
 * P2 A: places added or taken off for this business). One transaction (mig 600 `club_sponsor_deal_places_set`); the
 * money is never touched, so the money guard has nothing to say. Then the public site follows (`syncDealPlace`). False when the
 * deal was withdrawn (or is gone) by the time of the write: nothing changed, and the route must not say it did (/review 2026-12-04).
 */
export async function changeDealPlace(orgId: string, dealId: string, p: { places: readonly DealPlace[]; endsOn: string | null }): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc('club_sponsor_deal_places_set', {
    p_org: orgId, p_deal: dealId, p_places: placesArg(p.places), p_ends_on: p.endsOn,
  });
  if (error) throw error;
  if (data !== true) return false;
  await syncDealPlace(orgId, dealId);
  return true;
}

/** The amount and the tax switch — only while the offer is open (an issued invoice's figures wait for Part 3's revision). */
export async function changeDealTerms(orgId: string, dealId: string, t: { amount: number; chargeTax: boolean }): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals')
    .update({ amount: t.amount, charge_tax: t.chargeTax, updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', dealId).in('state', ['offered', 'form_received']).select('id');
  if (error) throw error;
  return (data ?? []).length === 1;
}

// ── Money on an issued invoice (Part 3a, mig 528: one transaction each, the database's own guard behind them) ──

/** Why the database refused a payment step: not owing (SP002), a payment it can't take (SP003), money stands (SP004), a closed year. */
export type MoneyRefusal = 'not_owing' | 'refused' | 'has_payment' | 'year_closed';
/** A refusal the database meant is answered; anything else it said is a failure and throws. */
function refusalOrThrow(e: { code?: string; message?: string }): { ok: false; why: MoneyRefusal } {
  if (e.code === 'SP002') return { ok: false, why: 'not_owing' };
  if (e.code === 'SP003') return { ok: false, why: 'refused' };
  if (e.code === 'SP004') return { ok: false, why: 'has_payment' };
  if (e.message?.startsWith('year_closed')) return { ok: false, why: 'year_closed' };
  throw e;
}

/**
 * The place (and its logo) follows a money step that has ALREADY COMMITTED in the database — so a failure here is logged,
 * never thrown: the payment stands, the coach is told it was recorded, and the receipt still goes.
 */
async function syncPlaceAfterMoney(orgId: string, dealId: string): Promise<void> {
  try { await syncDealPlace(orgId, dealId); }
  catch (e) { console.error('[sponsorships] the money step committed, but the place did not sync:', dealId, (e as { code?: string })?.code ?? (e as Error)?.message ?? 'no code'); }
}

/** Record a cheque, e-transfer, cash or other payment: its two General-ledger lines, and Paid when nothing is left owing. */
export async function recordDealPayment(orgId: string, dealId: string, by: { userId: string; name: string }, p: {
  amount: number; receivedOn: string; method: DuesPaymentMethod; reference: string | null; note: string | null;
}): Promise<{ ok: true; state: DealState } | { ok: false; why: MoneyRefusal }> {
  const { data, error } = await supabaseAdmin.rpc('club_sponsor_deal_pay', {
    p_org: orgId, p_deal: dealId, p_amount: p.amount, p_on: p.receivedOn, p_method: p.method, p_reference: p.reference,
    p_note: p.note, p_actor: by.userId, p_actor_name: by.name,
  });
  if (error) return refusalOrThrow(error);
  const state = (data as { state: DealState }).state;
  if (state === 'paid') await syncPlaceAfterMoney(orgId, dealId);
  return { ok: true, state };
}

/** Void one payment, with the reason: its lines are marked void, and a paid deal is owing again. */
export async function voidDealPayment(orgId: string, paymentId: string, by: { userId: string; name: string }, reason: string): Promise<{ ok: true; dealId: string } | { ok: false; why: MoneyRefusal }> {
  const { data, error } = await supabaseAdmin.rpc('club_sponsor_deal_payment_void', {
    p_org: orgId, p_payment: paymentId, p_reason: reason, p_actor: by.userId, p_actor_name: by.name,
  });
  if (error) return refusalOrThrow(error);
  const dealId = (data as { deal_id: string }).deal_id;
  await syncPlaceAfterMoney(orgId, dealId);
  return { ok: true, dealId };
}

/** The revised invoice: the amount and tax change, the number kept, the day stamped — only while no payment stands. */
export async function reviseDealInvoice(orgId: string, dealId: string, r: {
  amount: number; chargeTax: boolean; taxKind: 'GST' | 'HST' | null; taxRate: number | null; tax: number | null; total: number; on: string;
}): Promise<{ ok: true } | { ok: false; why: MoneyRefusal }> {
  const { error } = await supabaseAdmin.rpc('club_sponsor_deal_revise', {
    p_org: orgId, p_deal: dealId, p_amount: r.amount, p_charge_tax: r.chargeTax, p_tax_kind: r.taxKind, p_tax_rate: r.taxRate,
    p_tax_amount: r.tax, p_total: r.total, p_on: r.on,
  });
  if (error) return refusalOrThrow(error);
  // A revised invoice is a new paper (owner 2026-12-05): it lists the deal's places as they are now, so the kept ones go.
  const cleared = await supabaseAdmin.from('club_sponsor_deals').update({ invoice_places: null }).eq('org_id', orgId).eq('id', dealId).not('invoice_places', 'is', null);
  if (cleared.error) throw cleared.error;
  return { ok: true };
}

/** The invoice province a deal's link sent (the revised invoice's rate follows it, as the first one did). */
export async function readDealProvince(orgId: string, dealId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').select('invoice_province').eq('org_id', orgId).eq('id', dealId).maybeSingle();
  if (error) throw error;
  return (data as { invoice_province: string | null } | null)?.invoice_province ?? null;
}

/** Withdraw (until paid, ask 4), with the reason and who; the place comes down and is freed. */
export async function withdrawDeal(orgId: string, dealId: string, by: { userId: string; name: string }, reason: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').update({
    state: 'withdrawn', withdrawn_at: new Date().toISOString(), withdrawn_by: by.userId, withdrawn_by_name: by.name, withdrawn_reason: reason,
    updated_at: new Date().toISOString(),
  }).eq('org_id', orgId).eq('id', dealId).in('state', ['offered', 'form_received', 'invoiced']).select('id');
  if (error) throw error;
  if ((data ?? []).length !== 1) return false;
  await syncDealPlace(orgId, dealId);
  return true;
}

/** Tick or untick one checklist line (the logo line puts the logo up early, ask 5). */
export async function setDealItem(orgId: string, dealId: string, itemId: string, on: boolean, by: { userId: string; name: string }): Promise<void> {
  if (on) {
    const { error } = await supabaseAdmin.from('club_sponsor_deal_items')
      .upsert({ deal_id: dealId, item_id: itemId, org_id: orgId, done_by: by.userId, done_by_name: by.name }, { onConflict: 'deal_id,item_id', ignoreDuplicates: true });
    if (error) throw error;
  } else {
    const { error } = await supabaseAdmin.from('club_sponsor_deal_items').delete().eq('org_id', orgId).eq('deal_id', dealId).eq('item_id', itemId);
    if (error) throw error;
  }
  if (itemId === LOGO_ITEM) await syncDealPlace(orgId, dealId);
}

// ── The deal's place on the public site ───────────────────────────────────────────────────────────

/**
 * Make the deal's places on the public site match the deal (mig 599: a deal may hold several). When `dealPlaceUp`, each of
 * its places whose target still exists (and is this club's) is up with the deal's last day; otherwise none is. A set
 * difference by (kind, target): the missing are put up, the kept get the last day, the rest come down. A place whose
 * division, team, tournament or event was deleted is never put back (its delete trigger took the row down; before mig 599 a
 * later sync re-inserted it). When anything is up and the business sent a logo, that logo is copied to the public bucket
 * once and becomes the sponsor's.
 */
export async function syncDealPlace(orgId: string, dealId: string): Promise<void> {
  const deal = await readDeal(orgId, dealId);
  if (!deal) return;
  const up = dealPlaceUp(deal);
  const [{ data: existing, error }, found] = await Promise.all([
    supabaseAdmin.from('club_sponsor_places').select('id, kind, target_id').eq('org_id', orgId).eq('deal_id', dealId),
    up ? dealPlacesFound(orgId, deal.places) : Promise.resolve(new Set<string>()),
  ]);
  if (error) throw error;
  const rows = (existing ?? []) as { id: string; kind: SponsorPlaceKind; target_id: string | null }[];
  const { remove, keep, add } = dealPlacesToSync(deal.places, up, found, rows);
  if (remove.length) {
    const del = await supabaseAdmin.from('club_sponsor_places').delete().eq('org_id', orgId).eq('deal_id', dealId).in('id', remove);
    if (del.error) throw del.error;
  }
  if (!keep.length && !add.length) return;
  const now = new Date().toISOString();
  if (keep.length) {
    const kept = await supabaseAdmin.from('club_sponsor_places').update({ ends_on: deal.endsOn, updated_at: now })
      .eq('org_id', orgId).eq('deal_id', dealId).in('id', keep);
    if (kept.error) throw kept.error;
  }
  if (add.length) {
    const ins = await supabaseAdmin.from('club_sponsor_places').insert(add.map(p => ({
      org_id: orgId, sponsor_id: deal.sponsorId, kind: p.kind, target_id: p.targetId, ends_on: deal.endsOn, source: 'deal', deal_id: dealId, updated_at: now,
    })));
    // Two syncs of one deal at once: the other put the same place up first (club_sponsor_places_deal_once). Nothing to do.
    if (ins.error && ins.error.code !== '23505') throw ins.error;
  }
  await publishDealLogo(orgId, dealId, deal.sponsorId);
}

/** The logo the business sent goes public only now (its place shows): copied to org-logos, the sponsor's logo replaced. */
async function publishDealLogo(orgId: string, dealId: string, sponsorId: string): Promise<void> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').select('logo_path').eq('org_id', orgId).eq('id', dealId).maybeSingle();
  if (error) throw error;
  const path = (data as { logo_path: string | null } | null)?.logo_path;
  if (!path) return;
  const file = await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).download(path);
  if (file.error || !file.data) throw file.error ?? new Error('publishDealLogo: no file');
  const objectPath = sponsorLogoObjectPath(orgId, newSponsorLogoFileName());
  const up = await supabaseAdmin.storage.from(ORG_LOGO_BUCKET).upload(objectPath, Buffer.from(await file.data.arrayBuffer()), { contentType: 'image/png', upsert: false });
  if (up.error) throw up.error;
  const url = supabaseAdmin.storage.from(ORG_LOGO_BUCKET).getPublicUrl(objectPath).data.publicUrl;
  const { data: before } = await supabaseAdmin.from('club_sponsors').select('logo_url').eq('org_id', orgId).eq('id', sponsorId).maybeSingle();
  const set = await supabaseAdmin.from('club_sponsors').update({ logo_url: url, updated_at: new Date().toISOString() }).eq('org_id', orgId).eq('id', sponsorId);
  if (set.error) throw set.error;
  const clear = await supabaseAdmin.from('club_sponsor_deals').update({ logo_path: null }).eq('org_id', orgId).eq('id', dealId).eq('logo_path', path);
  if (clear.error) throw clear.error;
  await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).remove([path]).catch(() => undefined);
  await removeLogoFile(orgId, (before as { logo_url: string | null } | null)?.logo_url ?? null);
}

// ── The logo sent on the link (private until the place shows) ──────────────────────────────────────

export const dealLogoPath = (orgId: string, dealId: string): string => `${orgId}/sponsorships/deals/${dealId}/logo/${randomUUID()}.png`;

/** Keep a freshly re-encoded logo on the deal; the one it replaces is deleted. A deal already showing (paid, or its logo line
 *  ticked) publishes it at once. Any state but withdrawn; a PAID deal only while it has never had one (owner call 7 at walk
 *  §562; `linkTakesLogo`) — held here in the write, so two uploads racing can't both publish. */
export async function storeDealLogo(orgId: string, dealId: string, png: Buffer): Promise<void> {
  const path = dealLogoPath(orgId, dealId);
  const up = await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).upload(path, png, { contentType: 'image/png', upsert: false });
  if (up.error) throw up.error;
  const { data: before } = await supabaseAdmin.from('club_sponsor_deals').select('logo_path').eq('org_id', orgId).eq('id', dealId).maybeSingle();
  const { data: wrote, error } = await supabaseAdmin.from('club_sponsor_deals').update({ logo_path: path, logo_sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq('org_id', orgId).eq('id', dealId).neq('state', 'withdrawn').or('state.neq.paid,logo_sent_at.is.null').select('id');
  // Nothing written (withdrawn, or a paid deal that already has its logo, between the door and here): the new file goes,
  // and the logo it would have replaced stays.
  if (error || !wrote?.length) {
    await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).remove([path]).catch(() => undefined);
    throw error ?? new Error('club_sponsor_deal_logo_not_written');
  }
  const old = (before as { logo_path: string | null } | null)?.logo_path;
  if (old && old !== path) await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).remove([old]).catch(() => undefined);
  await syncDealPlace(orgId, dealId);
}

/** Each business's contact facts the Offer window reads (its picker's grey line, its address, its province for the tax). */
export async function readSponsorContacts(orgId: string): Promise<{ id: string; name: string; contactName: string | null; email: string | null; province: string | null }[]> {
  const { data, error } = await supabaseAdmin.from('club_sponsors').select('id, name, contact_name, contact_email, invoice_province')
    .eq('org_id', orgId).order('name');
  if (error) throw error;
  return ((data ?? []) as { id: string; name: string; contact_name: string | null; contact_email: string | null; invoice_province: string | null }[])
    .map(r => ({ id: r.id, name: r.name, contactName: r.contact_name, email: r.contact_email, province: r.invoice_province }));
}

/** Does any deal hold this business? (Its offers and invoices stay on record, so it can't be removed.) */
export async function sponsorHasAnyDeal(orgId: string, sponsorId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('club_sponsor_deals').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('sponsor_id', sponsorId);
  if (error) throw error;
  return (count ?? 0) > 0;
}
