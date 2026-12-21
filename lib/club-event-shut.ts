/**
 * A PRICED EVENT THAT LOOKS OPEN AND ISN'T — why families can't sign up, as the club reads it (owner rulings 2026-12-16,
 * drawing claude.ai/artifact/8tYwVhbxBdcNhbdv9omzut). Pure and client-safe. The reason is decided on the server by the
 * rule the family's page runs (`paidShutReason`, lib/club-event-money-server.ts), so the two can't disagree. Before this the
 * event page said it was taking sign-ups while its public page said they were closed.
 */
import { getBillingHref, type BillingUrlOrg } from './billing-urls';
import type { EventPayWay } from './club-event-card';
import type { ClubEvent } from './club-events';
import { payoutsPath } from './online-payment-account';
import { moneySetupHref } from './money-setup';

/** `how_to_pay` is one event's own gap; every other reason shuts all the club's priced events at once. */
export type PaidShutReason = 'terms' | 'paused' | 'policy' | 'address' | 'tax' | 'how_to_pay';
export type ClubShutReason = Exclude<PaidShutReason, 'how_to_pay'>;

/** Why a priced event refuses a family now, or null when it can take one. THE one rule: the family's terms
 *  (`readPublicPaidTerms`) and the club's own screens both ask it. A connected club with no refund policy reads `paused`
 *  from the card door; the policy is what it has to do, so that is the reason named. */
export function paidShutReason(
  event: Pick<ClubEvent, 'paid'>,
  way: EventPayWay,
  club: { policy: string | null; address: string | null; registered: boolean; rate: unknown },
): PaidShutReason | null {
  if (way.kind === 'card' && !way.ready) return way.why === 'terms' ? 'terms' : club.policy ? 'paused' : 'policy';
  if (!club.policy) return 'policy';
  if (!club.address) return 'address';
  if (club.registered && event.paid.taxClass === 'taxable' && !club.rate) return 'tax';
  // Last: one event's own gap must never hide a club-wide one from the Events list and the Overview.
  if (way.kind === 'records' && !event.paid.howToPay) return 'how_to_pay';
  return null;
}

export const PAID_SHUT_WORDS = {
  eventTitle: 'Families can’t sign up for this event',
  campTitle: 'Families can’t sign up for this camp', // Board Ready Stage 7 Session 4 (not drawn)
  clinicTitle: 'Families can’t sign up for this clinic', // (not drawn)
  listTitle: 'Families can’t sign up for your paid events',
  /** The Overview's Needs someone line (desk, then the phone's short form). */
  line: (reason: ClubShutReason, isOwner: boolean) => `Paid event sign-ups are closed: ${({
    terms: isOwner ? 'agree to the new terms' : 'the owner has new terms to agree to',
    paused: 'Stripe can’t take payments yet',
    policy: 'there’s no refund policy',
    address: 'there’s no mailing address',
    tax: 'there’s no GST/HST rate',
  } satisfies Record<ClubShutReason, string>)[reason]}`,
  lineShort: 'Event sign-ups closed',
  /** The sentence under the title: what has to happen, and by whom. */
  until: (reason: PaidShutReason, isOwner: boolean) => `Paid sign-ups are closed until ${({
    terms: isOwner ? 'you agree to the new payments terms' : 'the club owner agrees to the new payments terms',
    paused: 'Stripe can take payments for your club', // also setup unfinished or in review, so never "paused"
    policy: isOwner ? 'your club has a refund policy' : 'the club owner writes a refund policy',
    address: 'your public site has a mailing address',
    tax: 'your club’s billing address has a province (it sets the GST/HST rate)',
    how_to_pay: 'this event says how families pay',
  } satisfies Record<PaidShutReason, string>)[reason]}.`,
  button: {
    terms: 'Read and agree', paused: 'Open Online payments', policy: 'Write the policy',
    address: 'Open Public site', tax: 'Open Plan & billing', how_to_pay: 'Edit the event',
  } satisfies Record<PaidShutReason, string>,
} as const;

/** Where the owner fixes it. `how_to_pay` has no page: it is the event's own window. */
export function paidShutHref(reason: PaidShutReason, org: BillingUrlOrg & { planId: string; enabledAddons?: readonly string[] | null }): string | null {
  switch (reason) {
    case 'terms': case 'paused': return payoutsPath(org);
    // Club seats Stage 2 (ruling 8): the refund policy's window, open, where the club's money settings live (lib/money-setup.ts).
    case 'policy': return moneySetupHref(org, 'refund');
    case 'address': return `/${org.slug}/admin/public-site`;
    case 'tax': return getBillingHref(org, { host: 'admin' });
    case 'how_to_pay': return null;
  }
}
