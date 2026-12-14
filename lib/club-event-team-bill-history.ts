/**
 * WHAT HAPPENED ON A TEAM'S BILL FOR EVENT TICKETS, as dated rows, newest first (owner, 2026-12-13, drawing "Club bill window
 * drawings", ask 1 and ask 5 as recommended). The bill window used to say this in three places in sentences: a version line,
 * the club's yes or no card, and the credit notes. This is one list, built from rows the bill already holds — nothing new is
 * stored — and the screen reads it: a date, a sentence, and what it did to what the team owes.
 *
 * The change column reads like the arithmetic: "+$180.00" the bill as issued, "+$15.00" an add, "−$40.00" a credit or a
 * confirmed payment. An amount still with the club says "waiting"; an answer that changed nothing says "no change".
 *
 * ⚠ AN ADD'S AMOUNT IS WHAT THE ADD COST, NOT THE GAP BETWEEN TWO TOTALS (/review 2026-12-13). The database builds version n+1
 * from the version in force LESS what its credit notes took off, plus the adds (mig 638, club_event_team_list_change), so when a
 * credit came first the new total already holds it: v1 $180, a $40 credit, then one child added = v2 $155. The gap is −$25; the
 * add cost +$15, and the credit has its own row. Credits on the version before are added back.
 *
 * ⚠ ORDER ON ONE DAY comes from the bill's own sequence, not a guess: a version is n, a credit note on version n came after it
 * and before n+1, and the club's money and requests (which carry a bare date and no version) follow the bill's own changes.
 * Pure, so a test holds the order and the words; the caller hands it the day and money formats the screen already uses.
 */
import type { TeamBill } from './club-event-team-bill';
import { TEAM_BILL_WORDS } from './club-event-team-bill-words';
import { joinWithAnd } from './utils';

const H = TEAM_BILL_WORDS.room.history;
const counts = TEAM_BILL_WORDS.send.counts;

export type BillHistoryRow = {
  key: string;
  /** The day as the screen prints it ("Dec 13"). */
  day: string;
  text: string;
  /** "+$15.00", "−$40.00", "waiting" or "no change". */
  change: string;
  kind: 'money' | 'waiting' | 'none';
};

export type BillHistoryFormat = {
  club: string;
  /** Cents to "$15.00". */
  money: (cents: number) => string;
  /** A stored day or timestamp to "Dec 13". */
  day: (stored: string) => string;
  /** A stored day or timestamp to YYYY-MM-DD in the club's day, for ordering. */
  dayKey: (stored: string) => string;
};

/** Where the club's money and requests sit on a day, after every change to the bill itself (a version is n × 10). */
const AFTER_BILL = 1_000_000;

export function teamBillHistory(b: TeamBill, f: BillHistoryFormat): BillHistoryRow[] {
  const club = f.club;
  const signed = (cents: number) => `${cents < 0 ? '−' : '+'}${f.money(Math.abs(cents))}`;
  type Raw = BillHistoryRow & { sortDay: string; order: number };
  const rows: Raw[] = [];
  const push = (key: string, at: string, order: number, text: string, change: string, kind: BillHistoryRow['kind']) =>
    rows.push({ key, day: f.day(at), sortDay: f.dayKey(at), order, text, change, kind });

  // The bill as issued, and each version after it (an add reissues it; an exempt take-off reissues it lower).
  const versions = [...b.versions].sort((x, y) => x.version - y.version);
  if (!versions.length) push('issued', b.billedOn, 10, H.issued(club, 1), signed(b.totalCents), 'money');
  for (const v of versions) {
    const prev = versions.find(x => x.version === v.version - 1);
    const at = v.version * 10;
    if (v.change === 'first' || !prev) {
      push(`v${v.version}`, v.issuedOn, at, H.issued(club, v.version), signed(v.totalCents), 'money');
    } else if (v.change === 'add') {
      // The new version already holds the credit notes on the one before it: add them back, or the credit counts twice.
      const creditedBefore = b.notes.filter(n => n.version === prev.version).reduce((sum, n) => sum + n.amountCents, 0);
      push(`v${v.version}`, v.issuedOn, at, H.added(v.byName, counts(v.addedAdults, v.addedChildren), v.version), signed(v.totalCents - prev.totalCents + creditedBefore), 'money');
    } else if (v.change === 'cancel') {
      push(`v${v.version}`, v.issuedOn, at, H.cancelled(club, v.version), signed(v.totalCents - prev.totalCents), 'money');
    } else if (v.change === 'again') {
      // Like an add: the cancel's credit note sits on the version before, so the change is against what that version left owing.
      const creditedBefore = b.notes.filter(n => n.version === prev.version).reduce((sum, n) => sum + n.amountCents, 0);
      push(`v${v.version}`, v.issuedOn, at, H.again(club, v.version), signed(v.totalCents - prev.totalCents + creditedBefore), 'money');
    } else {
      push(`v${v.version}`, v.issuedOn, at, H.lowered(club, counts(v.offAdults, v.offChildren), v.version), signed(v.totalCents - prev.totalCents), 'money');
    }
  }

  // The take-off request: still with the club, or a no (a yes is the credit note or the lowered version above).
  const q = b.request;
  const who = q ? (q.names.length ? joinWithAnd(q.names) : counts(q.adults, q.children)) : '';
  if (q?.state === 'open') push('request', q.askedAt, AFTER_BILL + 2, H.asked(club, who), H.waiting, 'waiting');
  if (q?.state === 'no') push('request', q.answeredAt ?? q.askedAt, AFTER_BILL + 3, H.no(club, who, b.policy), H.noChange, 'none');

  // Credit notes: a taxable take-off the club said yes to. A note on version n came after n and before n+1; two on one version go by number.
  for (const n of b.notes) {
    const asked = !!q && q.creditNumber === n.number && q.names.length > 0;
    const whoOff = asked ? joinWithAnd(q!.names) : counts(n.offAdults, n.offChildren);
    const seq = Number(/(\d+)$/.exec(n.number)?.[1] ?? 0) / 1000;
    push(`note${n.id}`, n.issuedOn, n.version * 10 + 5 + seq, n.cancel ? H.creditCancel(club, n.number) : H.credit(club, whoOff, n.number, asked), signed(-n.amountCents), 'money');
  }

  // Money: confirmed by the club (a confirmed amount shows once, on the day the club had it), or sent and waiting.
  for (const p of b.pays) {
    if (p.received) {
      const net = p.amountCents - p.backCents;
      const text = p.backCents > 0
        ? H.gaveBack(club, p.received.how, f.money(p.backCents))
        : p.sent ? H.confirmed(club, p.received.how) : H.recorded(club, p.received.how);
      push(`pay${p.id}`, p.received.on, AFTER_BILL + 5, text, signed(-net), 'money');
    } else if (p.sent) {
      push(`pay${p.id}`, p.sent.on, AFTER_BILL + 4, H.sent(club, f.money(p.amountCents), p.sent.how), H.waiting, 'waiting');
    }
  }

  // A credit that came after a payment leaves the team overpaid: the club owes the difference back, by hand, until it gives it.
  if (b.backOwedCents > 0) {
    const days = [...b.notes.map(n => n.issuedOn), ...versions.map(v => v.issuedOn), b.billedOn].map(s => ({ s, k: f.dayKey(s) }));
    const latest = days.reduce((a, c) => (c.k > a.k ? c : a));
    push('owesBack', latest.s, AFTER_BILL + 6, H.owesBack(club, f.money(b.backOwedCents)), H.waiting, 'waiting');
  }

  rows.sort((x, y) => (x.sortDay < y.sortDay ? 1 : x.sortDay > y.sortDay ? -1 : y.order - x.order || (x.key < y.key ? 1 : x.key > y.key ? -1 : 0)));
  return rows.map((r): BillHistoryRow => ({ key: r.key, day: r.day, text: r.text, change: r.change, kind: r.kind }));
}
