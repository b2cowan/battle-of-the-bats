/**
 * A PAID CLUB EVENT PAID AT THE PRESS — the rules both sides read (Board Ready Stage 5 Part 4 Session 3; Session 1 rulings 3,
 * 11 and 13; owner rulings 2026-12-01; /accounting and /legal reviews BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md). Import-free
 * beyond the fee rule, the tax rule and the switch's seam, so the check step and the server work the same figures.
 *
 *   · ruling 3 — a club whose payouts are connected offers ONLY paying at sign-up; each way to pay has its own total.
 *   · /accounting Q1 — prices include tax; a family-paid fee on a taxable sign-up carries tax INSIDE it: the tax on the whole
 *     charge worked once, less the tickets' tax (never added on top). The database works the same inside its lock (mig 581).
 *   · ruling 11 — a card-priced event takes sign-ups only once the connected club has agreed to the Payments Terms version that
 *     names event tickets: 2026-12-10, written with the paid-events switch. A club on an earlier version is refused until an
 *     owner agrees on the Payouts card — except on the local dev server on the dev database (owner ruling 2026-12-01, Session 3
 *     ask 1: the switch's own seam).
 */
import { onlineFee, type OnlineFeePayer } from './online-payment-fee';
import { taxInside } from './club-event-price';
import { eventsOpenOnThisServer } from './events-open.ts';

/** The Payments Terms version that names event tickets (Part 4 ruling 11): 2026-12-10, the paid-events switch; since Online payments
 *  Stage 1 (ruling L1, 2026-12-11) the version dated its promote day, 2026-12-16, whose §6 keeps our fee on the late event refund, which an
 *  event club must agree to. A club that agreed only to an earlier version is refused a card-priced sign-up until an owner agrees again
 *  on the Payouts card. Since camps opened, 2027-01-01: one agreement covers events and camps (owner 2027-01-01). */
export const EVENT_TICKETS_TERMS_VERSION: string | null = '2027-01-01';

/** Has a connected club agreed to terms that cover event tickets? `agreed` is the payouts row's `terms_version` (a date). */
export function eventTermsAgreed(agreed: string | null | undefined, onThisServer: boolean = eventsOpenOnThisServer()): boolean {
  if (onThisServer) return true;
  // Only a DATED agreement counts (/review 2026-12-09): the old placeholder version ('placeholder-counsel-pending') sorts after
  // every date as text, so a bare `>=` would read it as agreed.
  if (!EVENT_TICKETS_TERMS_VERSION || !agreed || !/^\d{4}-\d{2}-\d{2}$/.test(agreed)) return false;
  return agreed >= EVENT_TICKETS_TERMS_VERSION;
}

export type PayRail = 'card' | 'bank_debit';

/** How a club is paid for its events (ruling 3), as the family's side reads it: by the club directly, or at the press. */
export type EventPayWay =
  | { kind: 'records' }
  | { kind: 'card'; ready: boolean; why?: 'paused' | 'terms'; feePayer: OnlineFeePayer; bank: boolean };

/** What one button charges: the fee (whoever pays it), its tax inside it, what the family pays, and our part. */
export type EventCharge = {
  rail: PayRail;
  feePayer: OnlineFeePayer;
  feeCents: number;
  /** The GST/HST inside a family-paid fee on a taxable sign-up (0 otherwise). */
  feeTaxCents: number;
  /** What the button says: the tickets, plus the fee when the family pays it. */
  chargeCents: number;
  /** All the GST/HST in the charge (the tickets' and the fee's), the family's copy's one figure. */
  taxInChargeCents: number;
  applicationFeeCents: number;
  pctBps: number;
  flatCents: number;
};

/**
 * One button's figures. `ticketsCents` and `ticketsTaxCents` are the check step's (the tickets' tax worked once inside their
 * total); `taxBp` the club's rate when the sign-up is taxable, else null.
 */
export function eventCharge(ticketsCents: number, ticketsTaxCents: number, taxBp: number | null, feePayer: OnlineFeePayer, rail: PayRail): EventCharge {
  const f = onlineFee(ticketsCents, feePayer, rail === 'bank_debit' ? 'bankDebit' : 'card');
  const chargeCents = f.totalCents;
  const feeTaxCents = feePayer === 'family' && taxBp ? taxInside(chargeCents, taxBp) - ticketsTaxCents : 0;
  return {
    rail, feePayer, feeCents: f.feeCents, feeTaxCents, chargeCents,
    taxInChargeCents: ticketsTaxCents + feeTaxCents,
    applicationFeeCents: f.applicationFeeCents, pctBps: f.pctBps, flatCents: f.flatCents,
  };
}

/** What a sign-up bought, in the units its price used, naming no one: "3 people", or "2 adults, 1 child" (/legal must-have 5;
 *  Stripe's line and, since online payments Stage 3 Session B3, a dispute's copied facts). */
export function eventPeople(adults: number, children: number, one: boolean): string {
  const n = (k: number, a: string, b: string) => `${k} ${k === 1 ? a : b}`;
  return one ? n(adults + children, 'person', 'people')
    : [adults ? n(adults, 'adult', 'adults') : '', children ? n(children, 'child', 'children') : ''].filter(Boolean).join(', ');
}

/** The line Stripe and the payment's own record carry: the event and the counts, never a person (/legal must-have 5). */
export function stripeLine(eventName: string, adults: number, children: number, one: boolean): string {
  return `${eventName}: ${eventPeople(adults, children, one)}`.slice(0, 200);
}

/** A late payment's reason, as the landing (`club_event_online_land`, mig 581) stamps it on the online payment: the event had been
 *  cancelled while the family paid. Its words differ (Session 4A /legal review i); the refund itself is the same. */
export const lateBecauseCancelled = (landError: string | null | undefined): boolean => landError === 'late_payment: cancelled';
