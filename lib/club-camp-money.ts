/**
 * A CAMP'S MONEY — THE PURE RULES (Board Ready Stage 7 Session 4; plan BOARD_READY_PLAN.md §5 Stage 7; drawing
 * BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tabs 5 to 7 and 9; asks C10, C11, C13 to C16; owner 2026-12-21; migs 667 to 669).
 * No server imports: Your sign-up, the club's Sign-ups, the windows and the unit tests read one statement of what a sign-up owes
 * now, what each way to pay costs, and how a child's money is said. The figures come from the database (`club_camp_money`,
 * `club_camp_due`); nothing here works out what is owed again.
 *
 *   · C10 — nothing is owed until a child is accepted; then the deposit or all of it, the rest by the camp's day. One press pays
 *     every child and session on the sign-up.
 *   · owner 2026-12-21 — a deposit is each session's own; a camp's price includes its tax; the rate is the venue's province's, or
 *     the club's own billing province where the venue names none.
 */
import { eventCharge, type EventCharge, type PayRail } from './club-event-card';
import { taxInside } from './club-event-price';
import { eventDayPassed } from './club-event-refund';
import { gstHstRateOn } from './gst-hst-rates';
import { addCalendarDays, orgDayKey } from './timezone';
import type { OnlineFeePayer } from './online-payment-fee';
import type { CampChildState } from './club-camp-signup';
import type { CampMethod } from './club-camp-money-words';

/** The rate a camp's price includes: its venue's province today, or the club's own rate where the venue names no province. */
export type CampTaxRate = { name: 'GST' | 'HST'; bp: number };
export function campTaxRate(province: string | null | undefined, clubRate: CampTaxRate | null, day: string): CampTaxRate | null {
  const r = province ? gstHstRateOn(province, day) : null;
  return r ? { name: r.kind, bp: Math.round(r.rate * 100) } : clubRate;
}

/** Why a priced camp can't take a family now (its terms can't be kept with the sign-up): the paid event's reasons, less the ones about
 *  taking money, which a camp does only after a child is accepted. */
export type CampShutReason = 'policy' | 'address' | 'tax';
export function campShutReason(c: { policy: string | null; address: string | null; registered: boolean; taxable: boolean; rate: CampTaxRate | null }): CampShutReason | null {
  if (!c.policy) return 'policy';
  if (!c.address) return 'address';
  return c.registered && c.taxable && !c.rate ? 'tax' : null;
}

/** One child in one session, its money in cents (mig 683 `club_camp_money`). */
export type CampRowMoney = {
  row: string;
  /** Its line on the paid record, once money was ever asked of it. */
  line: string | null;
  priceCents: number;
  depositCents: number | null;
  paidCents: number;
  clearingCents: number;
  /** On a pay page open now. */
  openingCents: number;
  /** Given back, and on its way back. */
  backCents: number;
  goingCents: number;
  /** What the club holds of it: received and clearing, less what went or is going back. */
  heldCents: number;
  owedCents: number;
};

/** What a row owes now and in all (mig 668 `club_camp_due`), in the drawing's order. */
export type CampDueRow = { row: string; dueCents: number; owedCents: number };

export const sumCents = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0);

/** Due now in full: a session that asks no deposit. */
const dueWhole = (d: { dueCents: number; owedCents: number }) => d.dueCents >= d.owedCents;

export type CampPayWhat = 'deposits' | 'all';
/** One choice under "To pay now". `rows`: what it pays for; `restCents`: what is left after it. `whole`: a session with no deposit is
 *  in it, due whole, so it reads "What's due now" and not "Deposits". */
export type CampPayChoice = { what: CampPayWhat; cents: number; rows: string[]; restCents: number; whole?: boolean };

/**
 * The choices under "To pay now" (C10): the deposits (what is due now) and everything, or one of them. Due and owed the same: one
 * choice, all of it. Nothing due yet (the deposits are paid): all of it, early. Nothing owed: none.
 */
export function campPayChoices(due: readonly CampDueRow[]): CampPayChoice[] {
  const owing = due.filter(d => d.owedCents > 0);
  const now = sumCents(owing.map(d => d.dueCents));
  const all = sumCents(owing.map(d => d.owedCents));
  if (all <= 0) return [];
  const everything: CampPayChoice = { what: 'all', cents: all, rows: owing.map(d => d.row), restCents: 0 };
  if (now <= 0 || now >= all) return [everything];
  const dueNow = owing.filter(d => d.dueCents > 0);
  return [{ what: 'deposits', cents: now, rows: dueNow.map(d => d.row), restCents: all - now, ...(dueNow.some(dueWhole) ? { whole: true } : {}) }, everything];
}

/** One button's figures: the camp fees, the card or bank fee, the tax inside, what the family is charged. */
export const campCharge = (cents: number, taxBp: number | null, feePayer: OnlineFeePayer, rail: PayRail): EventCharge =>
  eventCharge(cents, taxInside(cents, taxBp), taxBp, feePayer, rail);

/** How far one accepted row's money is: what its pill and the club's list say. */
export type CampPaidState = 'free' | 'unpaid' | 'part' | 'clearing' | 'paid';
export function campPaidState(m: Pick<CampRowMoney, 'priceCents' | 'owedCents' | 'heldCents' | 'clearingCents'>): CampPaidState {
  if (m.priceCents <= 0) return 'free';
  if (m.owedCents > 0) return m.heldCents > 0 ? 'part' : 'unpaid';
  return m.clearingCents > 0 ? 'clearing' : 'paid';
}

/** Still in the session: what goes back is only what they paid over its price. */
export const campStillIn = (state: CampChildState): boolean => state === 'accepted' || state === 'offered';
/** Money the club still holds for a child no longer in that session (or more than its price): the list says so. A child taken
 *  off with an answer (`closed`: the club kept what the policy lets it keep) is settled. The clean-up and the Finished camps card
 *  ask the database's copy of this rule (mig 678 `club_camp_give_back`): change both. */
export function campToGiveBack(state: CampChildState, m: Pick<CampRowMoney, 'priceCents' | 'heldCents' | 'openingCents'>, closed: boolean): number {
  if (closed) return 0;
  if (campStillIn(state)) return Math.max(0, m.heldCents - m.priceCents);
  return m.heldCents;
}

/** The camp page's band: what came in and is kept, and what accepted children still owe. */
export function campCollected(rows: readonly { state: CampChildState; money: Pick<CampRowMoney, 'heldCents' | 'clearingCents' | 'owedCents'> | null }[]):
  { collectedCents: number; owedCents: number } {
  const own = rows.flatMap(r => (r.money ? [{ state: r.state, m: r.money }] : []));
  return {
    collectedCents: sumCents(own.map(({ m }) => Math.max(0, m.heldCents - m.clearingCents))),
    owedCents: sumCents(own.filter(r => r.state === 'accepted').map(({ m }) => m.owedCents)),
  };
}

/** Is the rest late (C21: a line on the club's list, never a charge)? */
/** The day a child's money fell due: the camp's rest-due day, or the day they were accepted (or moved) when that came later. A child
 *  approved once the camp is under way (owner 2026-12-25) is never shown owing from before they were in. */
export const campLateFrom = (restDueOn: string | null, decidedAt: string | null): string | null => {
  const decided = decidedAt ? orgDayKey(decidedAt) : null; // tz-default: enforced by club_camp_due (mig 668) until Stage 3b
  return restDueOn && decided && decided > restDueOn ? decided : restDueOn;
};
export const campRestLate = (state: CampChildState, owedCents: number, restDueOn: string | null, today: string): boolean =>
  state === 'accepted' && owedCents > 0 && !!restDueOn && today > restDueOn;

/** C21 (Session 5 second half): a reminder is offered from this many days before the rest-due day. */
export const CAMP_REMIND_DAYS = 7;

/**
 * C21: whether a camp offers Send a reminder today. From 7 days before its rest-due day until its first session starts (after the
 * day too: a family late with the rest can be reminded again), never for a cancelled camp or one with no rest-due day.
 */
export function campRemindOpen(c: { restDueOn: string | null; firstDay: string | null; cancelled: boolean }, today: string): boolean {
  if (c.cancelled || !c.restDueOn) return false;
  if (c.firstDay && today >= c.firstDay) return false;
  return today >= addCalendarDays(c.restDueOn, -CAMP_REMIND_DAYS);
}

/** C21: the sign-ups (families) with an accepted child still owing. */
export function campOwingFamilies(rows: readonly { state: CampChildState; signupId: string; owedCents: number }[]): Set<string> {
  return new Set(rows.filter(r => r.state === 'accepted' && r.owedCents > 0).map(r => r.signupId));
}

/** What finished camps still wait on the club for: refunds to send itself, requests to withdraw to answer, and the camp when it is one. */
/** `giveBacks`: sign-ups with money to give back and no refund started (owner 2026-12-24). */
export type FinishedCampsToSettle = { refunds: number; asks: number; giveBacks: number; eventId: string | null };
export const NOTHING_TO_SETTLE: FinishedCampsToSettle = { refunds: 0, asks: 0, giveBacks: 0, eventId: null };
/** Several sessions ticked, and less to give back than they hold: one amount can't say whose money it is (the database splits it by
 *  what each session holds), so Refund takes these one session at a time, or everything. */
export const campRefundMixed = (lines: readonly { giveBackCents: number; heldCents: number }[]): boolean => {
  const back = sumCents(lines.map(l => l.giveBackCents));
  return lines.length > 1 && back > 0 && back < sumCents(lines.map(l => l.heldCents));
};
/** The card's number, and whether it shows. */
export const finishedCampsCount = (s: FinishedCampsToSettle): number => s.refunds + s.asks + s.giveBacks;

/** The camp a waiting refund or request is on, as stored. */
export type FinishedCampRow = { id: string; ends_on: string; cancelled_at: string | null };

/** /legal O-1: counted on camps that are over only (the last day has passed, or cancelled). Before that, Sign-ups says it. */
export function finishedCampsToSettle(refundCamps: readonly (FinishedCampRow | null | undefined)[], askCamps: readonly (FinishedCampRow | null | undefined)[],
  giveBackCamps: readonly (FinishedCampRow & { signups: number })[], today: string): FinishedCampsToSettle {
  const over = (camps: typeof refundCamps) => camps.flatMap(c => (c && (c.cancelled_at || eventDayPassed(c.ends_on, today)) ? [c.id] : []));
  const refunds = over(refundCamps), asks = over(askCamps), back = over(giveBackCamps), waiting = new Set([...refunds, ...asks, ...back]);
  const giveBacks = giveBackCamps.filter(c => back.includes(c.id)).reduce((n, c) => n + c.signups, 0);
  return { refunds: refunds.length, asks: asks.length, giveBacks, eventId: waiting.size === 1 ? [...waiting][0] : null };
}

/** A refund amount as the window reads it: null = not one. */
export function refundCents(typed: number | null, heldCents: number, mayBeZero: boolean): number | null {
  if (typed == null || typed > heldCents || (typed === 0 && !mayBeZero) || typed < 0) return null;
  return typed;
}

// ─── What Your sign-up shows a family (lib/club-camp-money-view-server.ts reads it; drawing tabs 5, 6) ─────────────────

/** One way to pay one choice: what is charged, and its fee and tax, worked out before the press (/accounting S1 MUST 1). */
export type CampPayPrice = { chargeCents: number; feeCents: number; taxCents: number };
export type CampFamilyChoice = CampPayChoice & {
  /** The sessions it pays for, accepted ones and offered ones (paying keeps an offer). */
  accepted: string[]; offered: string[];
  card: CampPayPrice; bank: CampPayPrice | null;
};
/** A line of one child's money: a payment in, a refund out. */
export type CampFamilyLine = { kind: 'paid' | 'clearing' | 'refunded' | 'going' | 'club_sends'; day: string | null; method: CampMethod; cents: number };
export type CampFamilyMoney = {
  /** Each row's money, and whether the family can ask to withdraw it (something paid, not started). */
  rows: Record<string, { state: CampPaidState; paidCents: number; heldCents: number; canAsk: boolean; /** Everything goes back if they withdraw (mig 683). */ fullBack: boolean }>;
  children: Record<string, { lines: CampFamilyLine[]; stillCents: number; feesCents: number; receipt: string | null }>;
  choices: CampFamilyChoice[];
  /** Something is due now; false: only the rest, by its day. */
  dueNow: boolean;
  restDueOn: string | null;
  clearingCents: number;
  taxName: string | null;
  feePaidBy: OnlineFeePayer;
  /** How the club takes it: online (cards, and bank debit when it takes it), paused, or to the club directly. */
  how: { kind: 'online' } | { kind: 'paused' } | { kind: 'direct'; text: string | null; payableTo: string };
  policy: { text: string; fixed: string | null } | null;
  sellerAddress: string | null;
  asked: string[] | null;
  declined: { note: string | null } | null;
};

// ─── What the club sees of a camp's money (lib/club-camp-money-club-server.ts reads it; drawing tabs 2, 5, 6) ──────────

/** What counts toward a session's price: paid and clearing, less what was given back to be owed again: a cancel's refund, and the
 *  difference after a move to a cheaper session (owner 2026-12-30; mig 683's `owed_cents` reads the same: change both). Money given back
 *  for good still counts. */
export const campCounted = (m: { paidCents: number; clearingCents: number; backOwedCents: number }): number => m.paidCents + m.clearingCents - m.backOwedCents;

/** One row's money on Events › Sign-ups (null: a session with no price, and no money ever counted for the child). */
export type CampAdminMoney = {
  priceCents: number; heldCents: number; owedCents: number; clearingCents: number;
  /** `campCounted`. */
  countedCents: number;
  /** The family is on the payment page now. */
  paying: boolean;
  /** Held for a child no longer in the session, and not settled: the club still has to answer for it. */
  giveBackCents: number;
  /** The rest was due by this day, and it has passed. */
  lateSince: string | null;
  /** The family asks to withdraw this child from this session. */
  asks: boolean;
  /** Refunds on this sign-up the club sends itself. */
  toSend: number;
  /** The club moved this child, unasked, to a session the family owed more for, and the family may still leave with everything back (mig 683). */
  fullBack: boolean;
};
export type CampClubLine = {
  id: string; row: string; child: string; childKey: string; session: string; state: CampChildState;
  priceCents: number; heldCents: number; owedCents: number; dueCents: number; giveBackCents: number;
  /** The club moved this child, unasked, to a session the family owes more for: taken off, they get everything back (mig 683). */
  fullBack: boolean;
};
export type CampClubPayment = {
  id: string; state: 'open' | 'clearing' | 'paid' | 'returned' | 'undone' | 'reversed'; method: CampMethod; cents: number;
  feeCents: number; feePayer: OnlineFeePayer | null; on: string | null; by: string | null; undoneBy: string | null; reference: string | null;
  canUndo: boolean;
  /** What each line still holds of it (nothing once it was undone or taken back). */
  left: { line: string; cents: number }[];
};
export type CampClubRefundPart = {
  id: string; status: 'pending' | 'waiting' | 'by_hand' | 'succeeded' | 'void'; cents: number; on: string | null; method: CampMethod;
  online: boolean; disputed: boolean; failure: string | null;
};
export type CampClubRefund = { id: string; startedOn: string; by: string | null; note: string | null; parts: CampClubRefundPart[] };
export type CampClubMoney = {
  signupId: string; ref: string; camp: string; name: string; taxable: boolean; cancelled: boolean;
  feesCents: number; receivedCents: number; clearingCents: number; owedCents: number;
  paying: boolean;
  lines: CampClubLine[]; payments: CampClubPayment[]; refunds: CampClubRefund[];
  receipts: { childKey: string; child: string; version: number }[];
  request: { id: string; lines: string[]; askedOn: string } | null;
  policy: { text: string; fixed: string | null } | null;
  today: string;
};

/** What Mark received offers: the deposits when only they are due now, everything owed, or an amount up to it. */
export function campReceiveChoices(lines: readonly Pick<CampClubLine, 'owedCents' | 'dueCents'>[]): { depositsCents: number | null; depositCount: number; allCents: number; whole: boolean } {
  const all = sumCents(lines.map(l => l.owedCents)), due = lines.filter(l => l.dueCents > 0), now = sumCents(due.map(l => l.dueCents));
  return { depositsCents: now > 0 && now < all ? now : null, depositCount: due.length, allCents: all, whole: due.some(dueWhole) };
}

/** Where a refund of `cents` off these lines goes: newest payment first (`payments` newest first), the lines promised everything back
 *  before the rest (mig 683 `club_camp_refund_open`: change both). Back the way it was paid online, and what the club received itself
 *  and sends itself. */
export function campRefundSplit(payments: readonly Pick<CampClubPayment, 'method' | 'left'>[], lineIds: readonly string[], promisedIds: readonly string[], cents: number): { onlineCents: number; handCents: number } {
  let left = cents, onlineCents = 0, handCents = 0;
  for (const ids of [promisedIds, lineIds.filter(id => !promisedIds.includes(id))]) {
    for (const p of payments) {
      const take = Math.min(left, sumCents(p.left.filter(l => ids.includes(l.line)).map(l => l.cents)));
      if (p.method === 'card' || p.method === 'bank_debit') onlineCents += take; else handCents += take;
      left -= take;
    }
  }
  return { onlineCents, handCents };
}
