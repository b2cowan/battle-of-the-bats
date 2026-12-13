/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A HOUSE-LEAGUE REGISTRATION'S MONEY, READ ONE WAY (Club Tier Stage 9b-2; plan §2 "Paid is its own fact, read through one
 * function", §0e).
 *
 * The book is the truth: every payment is a line in, every refund its own line out (mig 368, `club_league_money`). This
 * module turns a registration, its season and its lines into the two things every screen shows — the Fee cell's state and
 * the season's band — so Registrations, the Money page, the Overview tiles and the family's record can never disagree.
 *
 *   - What a child owes is the price FIXED on the registration (`registrationOwes`), and only once accepted (Q1).
 *   - Received is posted money in, less posted money out. A voided line (Undo) counts nowhere.
 *   - "Owing N days" counts from the accepted-at fact in the club's day; a registration accepted before that fact existed
 *     has no day count and never turns amber (§0e — no date is invented).
 *
 * Pure: no I/O, safe on the client. Tested in tests/unit/league-money.test.ts.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { registrationOwes } from './league-price';
import { daysBetweenDateStrings, orgDayKey } from './timezone';

/** One book line of one registration (accounting_entries with source 'league_registration'). */
export interface LeagueMoneyLine {
  id: string;
  regId: string;
  /** 'in' = a payment received; 'out' = a refund. */
  dir: 'in' | 'out';
  amount: number;
  /** The club's day the money moved (YYYY-MM-DD). */
  day: string;
  method: string | null;
  status: 'posted' | 'pending' | 'void';
  /** A refund's reason, a void's reason. */
  note: string | null;
  createdAt: string;
  /** A card payment's receipt number (Stage 12b: `method` 'online_card', the line an online payment's child became). */
  receiptNo?: number | null;
  /** 12c Part 6: an 'out' line the BANK wrote — a bank debit reversed after it cleared ("Returned by the bank"), never a
   *  refund (the club's own act): it lowers received, and no refund figure or line counts it. */
  returned?: boolean;
}

export interface LeagueMoneyReg {
  id: string;
  status: 'pending_review' | 'active' | 'waitlisted' | 'declined' | 'withdrawn';
  feeAmount: number | null;
  acceptedAt: string | null;
  endedAt: string | null;
  spotReleased: boolean;
  endMoney: 'refunded' | 'kept' | null;
  endMoneyReason: string | null;
}

export interface LeagueMoneySeason { registrationFee: number | null; owingAmberDays: number }

export type FeeState =
  | { kind: 'free' }
  | { kind: 'review'; price: number }
  | { kind: 'waitlist' }
  | { kind: 'owing'; owing: number; price: number; acceptedDay: string | null; days: number | null; late: boolean }
  | { kind: 'part'; received: number; owing: number; last: LeagueMoneyLine }
  | { kind: 'received'; received: number; last: LeagueMoneyLine | null }
  | { kind: 'refunded'; refunded: number; last: LeagueMoneyLine }
  /** `refunded` / `lastRefund`: part was given back and the rest kept (12c: the refund is never hidden behind "kept"). */
  | { kind: 'kept'; kept: number; reason: string; refunded?: number; lastRefund?: LeagueMoneyLine }
  | { kind: 'endedNone' };

const cents = (n: number) => Math.round(n * 100);
const dollars = (c: number) => c / 100;

/**
 * "$150", "$150.50", "$1,200"; a negative reads "−$150" (a real minus, before the sign). Copy §0.
 * `record`: an amount on ONE payment or refund — its row, its window, its confirm, its toast — always shows cents ("$150.00"),
 * by W4 (online payments Stage 2, 2026-12-12: a record of money is exact). List cells, summaries, prices and totals leave it off.
 */
export function formatLeagueMoney(n: number, opts: { record?: boolean } = {}): string {
  const c = cents(n);
  const whole = c % 100 === 0 && !opts.record;
  const s = (Math.abs(c) / 100).toLocaleString('en-CA', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 });
  return `${c < 0 ? '−' : ''}$${s}`;
}

/** Posted money in, less posted money out, in dollars (cent-exact). */
export function receivedOf(lines: readonly LeagueMoneyLine[]): number {
  let c = 0;
  for (const l of lines) if (l.status === 'posted') c += l.dir === 'in' ? cents(l.amount) : -cents(l.amount);
  return dollars(c);
}

/** Posted money given back, in dollars (cent-exact). */
export function refundedOf(lines: readonly LeagueMoneyLine[]): number {
  let c = 0;
  for (const l of lines) if (l.status === 'posted' && l.dir === 'out' && !l.returned) c += cents(l.amount);
  return dollars(c);
}

/**
 * Where a lowered price's refund will go (Online payments Stage 3 Session B; /accounting L2 SHOULD, words only). The server
 * spreads it across the child's online payments, newest first, each capped at what is left on it (`leagueCardShares`); this
 * reads the same order from the ledger lines the window holds, with the money already given back taken newest first. It
 * decides the WORDS only — which targets to name and whether there will be more than one refund — never the amount.
 */
export function priceRefundReach(lines: readonly LeagueMoneyLine[], refund: number): { card: boolean; bank: boolean; payments: number } {
  const shares = lines.filter(l => l.status === 'posted' && l.dir === 'in' && (l.method === 'online_card' || l.method === 'online_bank'))
    .sort((a, b) => (a.day === b.day ? b.createdAt.localeCompare(a.createdAt) : b.day.localeCompare(a.day)))
    .map(l => ({ bank: l.method === 'online_bank', left: cents(l.amount) }));
  // A debit the bank took back ("Returned by the bank") is not a refund, and the server drops that payment from its spread:
  // leave its line out of the money given back, and the bank payment it undid out of the shares.
  for (const r of lines) {
    if (r.status !== 'posted' || r.dir !== 'out' || !r.returned) continue;
    const at = shares.findIndex(s => s.bank && s.left === cents(r.amount));
    if (at >= 0) shares.splice(at, 1);
  }
  let back = lines.filter(l => l.status === 'posted' && l.dir === 'out' && !l.returned).reduce((n, l) => n + cents(l.amount), 0);
  for (const sh of shares) { const used = Math.min(sh.left, back); sh.left -= used; back -= used; }
  let want = cents(refund);
  const out = { card: false, bank: false, payments: 0 };
  for (const sh of shares) {
    if (want <= 0) break;
    if (sh.left <= 0) continue;
    want -= Math.min(sh.left, want);
    out.payments += 1;
    if (sh.bank) out.bank = true; else out.card = true;
  }
  return out;
}

const latest = (lines: readonly LeagueMoneyLine[], dir: 'in' | 'out') =>
  lines.filter(l => l.status === 'posted' && l.dir === dir && !l.returned)
    .sort((a, b) => (a.day === b.day ? a.createdAt.localeCompare(b.createdAt) : a.day.localeCompare(b.day)))
    .at(-1) ?? null;

/** The latest payment received (posted), for the "Oct 24 · E-transfer" sub-line and the ending window's sentence. */
export const lastPayment = (lines: readonly LeagueMoneyLine[]) => latest(lines, 'in');
/** The latest refund (posted). */
export const lastRefund = (lines: readonly LeagueMoneyLine[]) => latest(lines, 'out');

/** What this registration's fee cell says. `today` is the club's day (`tournamentToday()`). */
export function feeState(
  reg: LeagueMoneyReg,
  season: LeagueMoneySeason,
  lines: readonly LeagueMoneyLine[],
  today: string,
): FeeState {
  const price = registrationOwes(reg, season) ?? 0;
  const got = receivedOf(lines);
  if (reg.status === 'declined' || reg.status === 'withdrawn') {
    const refund = lastRefund(lines);
    if (reg.endMoney === 'kept' && got > 0) {
      return refund
        ? { kind: 'kept', kept: got, reason: reg.endMoneyReason ?? '', refunded: refundedOf(lines), lastRefund: refund }
        : { kind: 'kept', kept: got, reason: reg.endMoneyReason ?? '' };
    }
    if (refund) {
      return { kind: 'refunded', refunded: refundedOf(lines), last: refund };
    }
    if (got > 0) return { kind: 'kept', kept: got, reason: reg.endMoneyReason ?? '' };
    return { kind: 'endedNone' };
  }
  if (price <= 0 && got <= 0) return { kind: 'free' };
  if (reg.status === 'waitlisted') return { kind: 'waitlist' };
  if (reg.status === 'pending_review') return { kind: 'review', price };
  const owing = dollars(Math.max(0, cents(price) - cents(got)));
  if (owing <= 0) return { kind: 'received', received: got, last: lastPayment(lines) };
  if (got > 0) return { kind: 'part', received: got, owing, last: lastPayment(lines)! };
  const acceptedDay = reg.acceptedAt ? orgDayKey(reg.acceptedAt) : null;
  const days = acceptedDay ? Math.max(0, daysBetweenDateStrings(acceptedDay, today)) : null;
  return { kind: 'owing', owing, price, acceptedDay, days, late: days != null && days >= season.owingAmberDays };
}

/** Is this registration owing (before what is clearing: `stillOwingCents` is the lists' test)? */
export const isOwing = (s: FeeState): s is Extract<FeeState, { kind: 'owing' | 'part' }> => s.kind === 'owing' || s.kind === 'part';

/** What a fee leaves owing once a bank debit on its way is set against it, in cents: never below zero. */
const leftAfterClearing = (owingCents: number, clearingCents: number) => Math.max(0, owingCents - Math.max(0, clearingCents));

/**
 * ⚖ THE ONE "STILL OWING" (Club Tier Stage 13e-3, owner 2026-11-16): what this child still owes, in cents, after whatever of
 * the fee is clearing (`clearingShareCents`, lib/league-debits.ts). Money's Still owing rows and Registrations' Fee: Owing
 * filter both ask this, and `seasonMoney` (the band) sets clearing against the fee the same way — so a child with part of
 * the fee clearing stays on both lists with the rest, and the two counts cannot drift. Never re-derive it.
 */
export function stillOwingCents(fee: FeeState, clearingCents = 0): number {
  return isOwing(fee) ? leftAfterClearing(cents(fee.owing), clearingCents) : 0;
}

export interface SeasonMoney {
  /** The price fixed on each accepted registration. */
  owed: number;
  owedPlayers: number;
  /** Posted in, less posted out, across every registration (a fee the club kept on an ended one included). */
  received: number;
  receivedPlayers: number;
  /** Of `receivedPlayers`, the accepted ones who have paid part of the fee and still owe the rest (13e-8: "1 part-paid"). */
  partPlayers: number;
  /** Money given back. */
  refunded: number;
  /** What accepted registrations still owe, player by player — less what is clearing. */
  owing: number;
  owingPlayers: number;
  /** 12c Part 6: registration fees on a bank debit on its way (fees only, before processing fees; words §3.4). */
  clearing: number;
  clearingPlayers: number;
}

/**
 * The season's band: Owed · Received (net of refunds) · Clearing (12c, only while a bank debit is on its way) · Still
 * owing. It still adds up: owed = received + clearing + still owing. `clearingCents` is each child's fee on a clearing debit.
 */
export function seasonMoney(
  regs: readonly LeagueMoneyReg[],
  season: LeagueMoneySeason,
  linesByReg: ReadonlyMap<string, readonly LeagueMoneyLine[]>,
  clearingCents: ReadonlyMap<string, number> = new Map(),
): SeasonMoney {
  let owed = 0, owedPlayers = 0, received = 0, receivedPlayers = 0, refunded = 0, owing = 0, owingPlayers = 0;
  let clearing = 0, clearingPlayers = 0, partPlayers = 0;
  for (const reg of regs) {
    const lines = linesByReg.get(reg.id) ?? [];
    const got = cents(receivedOf(lines));
    received += got;
    if (got > 0) receivedPlayers += 1;
    refunded += cents(refundedOf(lines));
    if (reg.status !== 'active') continue;
    const price = cents(registrationOwes(reg, season) ?? 0);
    if (price <= 0) continue;
    owed += price; owedPlayers += 1;
    if (price - got <= 0) continue;
    const left = leftAfterClearing(price - got, clearingCents.get(reg.id) ?? 0);
    const onTheWay = price - got - left;
    if (onTheWay > 0) { clearing += onTheWay; clearingPlayers += 1; }
    if (left > 0) { owing += left; owingPlayers += 1; }
    // Received's "1 part-paid" (13e-8): an accepted child who has paid some of the fee and owes the rest (inside Received's
    // players, never taken out of them: Registrations' Received filter counts paid in full, and this says why they differ).
    if (got > 0) partPlayers += 1;
  }
  return {
    owed: dollars(owed), owedPlayers, received: dollars(received), receivedPlayers, partPlayers,
    refunded: dollars(refunded), owing: dollars(owing), owingPlayers, clearing: dollars(clearing), clearingPlayers,
  };
}
