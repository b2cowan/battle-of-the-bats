/**
 * A CLUB EVENT'S PRICE — the pure rules (Board Ready Stage 5 Part 4, Session 2; round 2 rulings 20–29; Session 1 rulings 5, 6
 * and 7, all A 2026-11-30; mig 578). No server imports, so the window, the public box, the check step, Your sign-up, the routes
 * and the unit tests read one statement of: what a price is, what a sign-up owes, the tax inside it, and how long spots hold.
 * The database works the same sums inside its lock (mig 578 `club_event_signup_place`, `club_event_tax_inside`); these only say
 * them first.
 *
 *   · ruling 5 — Free, One price, or Adult and Child (no other kinds in Part 4); $0.00 allowed. A sign-up totalling $0.00 is
 *     free (ruling 6): no hold, no record.
 *   · ruling 29 — typed prices include tax; /accounting: the tax is worked ONCE on the total, never per ticket, half up.
 *   · ruling 7 — spots are held to the end of the sign-up day plus the club's days, or the end of Sign up by if sooner.
 */
import { addCalendarDays, orgDayKey, zonedWallClockToUtc } from './timezone';

export type EventPriceKind = 'free' | 'one' | 'adult_child';
export const EVENT_PRICE_KINDS = ['free', 'one', 'adult_child'] as const satisfies readonly EventPriceKind[];
export type EventTaxClass = 'taxable' | 'exempt';

/** An event's paid settings, as stored (mig 578's club_events columns). */
export type EventPaidSettings = {
  kind: EventPriceKind;
  /** One price, in cents; kept while another kind is chosen. */
  cents: number | null;
  adultCents: number | null;
  childCents: number | null;
  taxClass: EventTaxClass;
  /** "Hold spots for", in days. */
  holdDays: number;
  /** "Release spots by hand" (mig 644): a family's by-hand hold never runs out; the club marks it received or takes it off. holdDays is kept, not used. */
  holdManual: boolean;
  /** "How families pay": what a family reads after it signs up. */
  howToPay: string | null;
  /** "Teams pay by" (mig 628/629, ask 72): the day a team's bill is due, never after Sign up by; null = the Sign up by day, else
   *  the event's first day. A bill already sent keeps the day it was sent with (ask 73). */
  teamsPayBy: string | null;
};

export const FREE_EVENT: EventPaidSettings = { kind: 'free', cents: null, adultCents: null, childCents: null, taxClass: 'taxable', holdDays: 7, holdManual: false, howToPay: null, teamsPayBy: null };

/** The limits mig 578 checks. */
export const PRICE_MAX_CENTS = 1_000_000;
export const HOLD_DAYS_MIN = 1;
export const HOLD_DAYS_MAX = 60;
export const HOW_TO_PAY_MAX = 300;
/** The club's refund policy (mig 358 / 578): the Settings card, the event window and the server read this one limit. */
export const REFUND_POLICY_MAX = 300;

/** Is the event priced? (A priced event never takes a free sign-up; a sign-up on it that totals $0.00 is still free.) */
export const isPriced = (p: Pick<EventPaidSettings, 'kind'>): boolean => p.kind !== 'free';

/** The adult and child prices a sign-up meets, or null for Free. One price is both. */
export function unitPrices(p: Pick<EventPaidSettings, 'kind' | 'cents' | 'adultCents' | 'childCents'>): { adult: number; child: number } | null {
  if (p.kind === 'one') return p.cents == null ? null : { adult: p.cents, child: p.cents };
  if (p.kind === 'adult_child') return p.adultCents == null || p.childCents == null ? null : { adult: p.adultCents, child: p.childCents };
  return null;
}

/** What a sign-up of these people owes, in cents (0 on a free event). */
export function signupTotal(p: Pick<EventPaidSettings, 'kind' | 'cents' | 'adultCents' | 'childCents'>, adults: number, children: number): number {
  const u = unitPrices(p);
  return u ? adults * u.adult + children * u.child : 0;
}

/** The tax inside a tax-included total (ruling 29): total × rate ÷ (1 + rate), once, half up. `bp` = the rate in hundredths of a
 *  percent (HST 13% = 1300). Integer arithmetic, so it lands on the cent the database does. */
export function taxInside(totalCents: number, bp: number | null): number {
  if (!bp || bp <= 0 || totalCents <= 0) return 0;
  const d = 10000 + bp;
  return Math.floor((2 * totalCents * bp + d) / (2 * d));
}

/** The tax inside the part of a bill between two totals (part 3: a credit note's tax is the old bill's tax less the new one's,
 *  never the tax on the difference, so the two documents add up to the cent, /accounting M1). */
export function taxBetween(highCents: number, lowCents: number, bp: number | null): number {
  return taxInside(highCents, bp) - taxInside(lowCents, bp);
}

/** What a list of adults and children comes to at these prices, and the tax inside it (a team's bill, mig 629's sum). */
export function listTotal(price: { adultCents: number; childCents: number }, adults: number, children: number, bp: number | null): { total: number; tax: number } {
  const total = adults * price.adultCents + children * price.childCents;
  return { total, tax: taxInside(total, bp) };
}

/** "13" or "13.50": a tax rate in hundredths of a percent, as every receipt, bill and question prints it. */
export const ratePct = (bp: number): string => (bp / 100).toFixed(bp % 100 ? 2 : 0);

/** "$40.00" — always with its cents (the drawing's prices). */
export const money = (cents: number): string =>
  new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);

/** "40", "40.5", "$1,040.00" → cents; anything else (or over the limit) → null. */
export function parseMoney(text: string): number | null {
  const t = text.trim().replace(/^\$/, '').replace(/,/g, '').trim();
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(t)) return null;
  const [whole, part = ''] = t.split('.');
  const cents = Number(whole) * 100 + Number(part.padEnd(2, '0'));
  return cents <= PRICE_MAX_CENTS ? cents : null;
}

/** Cents as the window's box shows them: "40.00". */
export const moneyField = (cents: number | null): string => (cents == null ? '' : (cents / 100).toFixed(2));

/** When the spots a family holds today go back (ruling 7): the end of today plus the club's days, or the sign-up's close if
 *  sooner. `today` is the club's day; `closesAt` the moment sign-ups close (`signupClosesAt`). */
export function holdEndsAt(today: string, holdDays: number, closesAt: string): string {
  const end = zonedWallClockToUtc(addCalendarDays(today, holdDays + 1), '00:00') ?? closesAt;
  return Date.parse(end) < Date.parse(closesAt) ? end : closesAt;
}

/** The far end of time a hand-released hold is held until (mig 644, as a team's bill is: mig 628). Never shown as a date. */
export const MANUAL_HOLD_END = '2999-12-31T00:00:00.000Z';
export const isManualHold = (heldUntil: string | null | undefined): boolean => !!heldUntil && Date.parse(heldUntil) >= Date.parse(MANUAL_HOLD_END);

/** The last day a hold covers, as the family reads it ("held until Mon, Apr 19"): the club's day of the moment just before it
 *  ends — the day itself for a hold that ends at midnight, the event's own day for one that ends at its start. */
export const heldUntilDay = (heldUntil: string): string => orgDayKey(new Date(Date.parse(heldUntil) - 1).toISOString());

/** The same day, or null for a hand-released hold (mig 644): the words print "held until the club confirms" for null, never a date. */
export const holdDay = (heldUntil: string): string | null => (isManualHold(heldUntil) ? null : heldUntilDay(heldUntil));
