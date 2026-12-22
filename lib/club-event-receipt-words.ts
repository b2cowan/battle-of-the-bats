/**
 * "RECEIPT FOR EVENT TICKETS" — every word, and the layout both its PDF and its email are drawn from (Board Ready Stage 5 Part 4
 * Session 4B, ruling 4; drawing tab 4; /accounting 4B MUST 1, 2, 7 and SHOULD 1 to 4; /legal 4B S5).
 *
 * One document per paid sign-up, drawn from the PAYMENT RECORD: the counts and prices by kind, the fee and the tax as they stand,
 * never an attendee's name (the builder takes counts only, so a name cannot reach it). Version 1 is the record as it was paid;
 * a later version is written whole when money goes back (`club_event_receipts.body`). Every live credit note of the record is
 * printed in full under it. A cancelled note is never printed.
 *
 * Pure: no server imports. Days arrive already formatted ("Mon, Apr 12, 2027") through `day`, so the words and the layout are
 * testable without a clock or a database.
 */
import { money, ratePct } from './club-event-price';
import { REFUND_WORDS as RW, questionsOnPage, type Rail } from './club-event-refund-words';

/** What `club_event_receipt_body` (mig 589) gives, and what a stored version holds. Counts only. */
export type ReceiptBody = {
  adults: number; children: number; priceKind: 'one' | 'adult_child'; adultCents: number; childCents: number;
  /** The processing fee the family paid and that still stands (0 when the club pays it, or a recorded payment). */
  feeCents: number; feeTaxCents: number; ticketsTaxCents: number;
  chargeCents: number; totalCents: number;
  refunds: { on: string; amountCents: number }[];
  /** A refund that took nobody off (made in the club's own Stripe account): its own dated row. */
  rows: { on: string; amountCents: number; taxCents: number; noteSeq: number | null }[];
  notes: string[];
  /** Mig 592: the event as at this version's issue (a later move never shifts it), and the day paid for when a move changed it.
   *  Absent on versions written before 592 (they print the live event). */
  event?: { day: string; allDay: boolean; startTime: string | null; venue: string; movedFrom: string | null } | null;
};

/** A live credit note, ready to print (the tax number already formatted). */
export type ReceiptNote = {
  number: string; issuedOn: string; sellerName: string; taxNumber: string; payerName: string | null; ref: string;
  eventName: string; eventDay: string; paidOn: string | null; amountCents: number; taxCents: number; feeCents: number;
  feeTaxCents: number; taxName: string; taxRateBp: number; standsPaidCents: number;
  /** Issued after a move changed the day (mig 592): the day paid for. */
  eventMovedFrom?: string | null;
};

export type ReceiptInput = {
  ref: string;
  /** 1 is the record as paid; 2 and later are the reissues. */
  version: number;
  /** YYYY-MM-DD this version was issued. */
  issuedOn: string;
  /** The issue day of the version this one replaces (version 2 and later). */
  replacesIssuedOn: string | null;
  payerName: string | null;
  /** A team's bill (mig 629): the person on the team the club deals with, under the team's name ("Contact"). */
  payerContact?: string | null;
  eventName: string; eventDay: string; eventTime: string | null; venue: string | null;
  /** The day paid for, when a move changed the day before this version (mig 592). */
  eventMovedFrom?: string | null;
  taxClass: 'taxable' | 'exempt' | 'none'; taxName: 'GST' | 'HST' | null; taxRateBp: number | null;
  rail: Rail | null; paidMethod: 'etransfer' | 'cash' | 'cheque' | 'other' | null; paidOn: string;
  /** The day a payment was taken back, when it stands taken back (not paid again). */
  reversedOn: string | null;
  seller: { name: string; address: string | null; taxNumber: string | null };
  contact: string | null;
  body: ReceiptBody;
  /** The live notes of this record that this version lists, oldest first. */
  notes: ReceiptNote[];
};

export type ReceiptRow = { kind: 'line' | 'refund'; label: string; price: string; amount: string; sub?: string };

export type ReceiptLayout = {
  seller: { name: string; address: string | null; taxLine: string | null };
  title: string;
  /** "Paid in full", "Reference RB-4821", "Issued Mon, Apr 12, 2027". */
  subtitle: string[];
  /** "Version 2" on a reissue. */
  stamp: string | null;
  keys: { label: string; value: string }[];
  head: [string, string, string];
  rows: ReceiptRow[];
  total: { label: string; amount: string };
  /** The tax rows under the total; none on an exempt or unregistered sign-up. */
  taxRows: { label: string; amount: string; /** Drawn like the total: bold on its tint (a camp receipt's "Total paid"). */ strong?: boolean }[];
  reversed: string | null;
  /** A team bill's version 2 or later: what it replaces and what changed (part 3). Absent elsewhere. */
  lead?: string | null;
  notesHeading: string | null;
  notes: string[][];
  foot: string[];
};

const methodPhrase = (m: ReceiptInput['paidMethod']) =>
  (m === 'etransfer' ? 'by e-transfer' : m === 'cash' ? 'by cash' : m === 'cheque' ? 'by cheque' : 'another way');
const MINUS = '−';

export const RECEIPT_WORDS = {
  title: 'Receipt for event tickets',
  paidInFull: 'Paid in full',
  reference: (ref: string) => `Reference ${ref}`,
  issued: (day: string) => `Issued ${day}`,
  reissued: (day: string) => `Reissued ${day}`,
  version: (n: number) => `Version ${n}`,
  keys: { paidBy: 'Paid by', event: 'Event', paid: 'Paid', contact: 'Contact', billedTo: 'Billed to', payBy: 'Pay by', howToPay: 'How to pay' },
  /** A team's bill before the club confirms it (Board Ready Stage 5 Part 5, part 2a; Dec 9 drawing tab 5). Paid, it is the receipt. */
  bill: {
    title: 'Bill for event tickets',
    total: 'Total due',
    notReceipt: 'This is a bill for event tickets. It becomes the receipt once the club confirms it is paid.',
    filename: (ref: string, version = 1) => `bill-${ref}${version > 1 ? `-v${version}` : ''}.pdf`,
    /** Part 3 (drawing tab 6; /accounting M2: a version 2 is a whole tax invoice that replaces the one before). */
    replaces: (previous: number, day: string, amount: string) => `Replaces version ${previous} of this bill, issued ${day} (${amount}).`,
    added: (day: string, what: string) => ` Added on ${day}: ${what}.`,
    takenOff: (day: string, what: string) => ` Taken off on ${day}: ${what}.`,
    /** An earlier version, opened from the version list. (not drawn) */
    replacedBy: (next: number, day: string) => `Replaced by version ${next} of this bill, issued ${day}. It no longer counts.`,
    versionTotal: (n: number) => `Version ${n} total`,
    includes: (tax: number, name: string, pct: string) => `Includes ${money(tax)} ${name} (${pct}%)`,
    creditRow: (number: string, day: string) => `Credit note ${number}, ${day}`,
    paidRow: (method: ReceiptInput['paidMethod'], day: string) => `Paid ${methodPhrase(method)} on ${day}`,
    refundedRow: (team: string) => `Refunded to ${team}`,
    refundOwedRow: (team: string) => `Refund owed to ${team}`,
    leftToPay: (day: string) => `Left to pay, by ${day}`,
    /** The receipt's Paid line when the bill was paid in more than one amount (not drawn). */
    paidParts: (parts: { method: ReceiptInput['paidMethod']; day: string; amount: number }[], refunded: number) =>
      parts.map(p => `${methodPhrase(p.method).replace(/^b/, 'B').replace(/^a/, 'A')}, ${p.day}: ${money(p.amount)}.`).join(' ')
      + (refunded > 0 ? ` Refunded: ${money(refunded)}.` : ''),
    notesHeading: 'Credit notes on this bill',
    /** One credit note on a team's bill, whole (drawing tab 6; /accounting M1: only on a taxable bill). */
    note: {
      heading: (number: string, day: string) => `Credit note ${number}, issued ${day}`,
      from: (club: string, taxNumber: string) => `From ${club}, GST/HST number ${taxNumber}.`,
      to: (team: string) => `To ${team}.`,
      off: (what: string) => `Taken off: ${what}.`,
      credited: (amount: number, tax: number, name: string, pct: string) =>
        `Amount credited ${money(amount)}, which includes ${money(tax)} ${name} (${pct}%).`,
      appliesTo: (ref: string, version: number, day: string) => `Applies to: reference ${ref}, version ${version} of ${day}.`,
      after: (left: number, paid: number) => `After it: ${money(left)} to pay, ${money(paid)} paid.`,
      /** A cancel's note (/accounting S3_4 S1): nothing is left to pay, and what was paid is the club's to give back. */
      afterCancel: (held: number) => (held > 0
        ? `After it: nothing to pay. The ${money(held)} paid is on the club’s list to give back by hand.`
        : 'After it: nothing to pay.'),
    },
  },
  head: ['Tickets', 'Price', 'Amount'] as [string, string, string],
  /** The Paid line. Version 1: "By card, Mon, Apr 12, 2027. Paid in full." A reissue that took money back: "Paid by card, Mon, Apr 12, 2027: $130.88. Refunded Wed, Apr 21, 2027: $15.00." */
  paid: {
    first: (rail: Rail | null, method: ReceiptInput['paidMethod'], day: string) =>
      (rail === 'card' ? `By card, ${day}. Paid in full.`
        : rail === 'bank_debit' ? `By bank debit, ${day}. Paid in full.`
        : method === 'other' || !method ? `Paid another way, ${day}. Paid in full.` : `Paid ${methodPhrase(method)}, ${day}. Paid in full.`),
    later: (rail: Rail | null, method: ReceiptInput['paidMethod'], day: string, charge: number, refunds: { day: string; amount: number }[]) =>
      `${rail === 'card' ? 'Paid by card' : rail === 'bank_debit' ? 'Paid by bank debit' : method === 'other' || !method ? 'Paid another way' : `Paid ${methodPhrase(method)}`}, ${day}: ${money(charge)}.${
        refunds.map(r => ` Refunded ${r.day}: ${money(r.amount)}.`).join('')}`,
  },
  counts: {
    adults: (n: number) => `${n} ${n === 1 ? 'adult' : 'adults'}`,
    children: (n: number) => `${n} ${n === 1 ? 'child' : 'children'}`,
    people: (n: number) => (n === 1 ? '1 person' : `${n} people`),
  },
  fee: 'Processing fee',
  total: { paid: 'Total paid', afterRefunds: 'Total paid, after refunds' },
  tax: {
    tickets: (name: string, ratePct: string) => `Tickets include ${name} (${ratePct}%)`,
    fee: (name: string, ratePct: string) => `Processing fee includes ${name} (${ratePct}%)`,
    total: (name: string) => `Total ${name} included`,
    number: (n: string) => `GST/HST ${n}`,
  },
  /** A refund that took nobody off: "Refunded Wed, Apr 21, 2027 (credit note C1)" with "Includes $5.75 HST (13%)" beneath. */
  dated: {
    label: (day: string, noteSeq: number | null) => `Refunded ${day}${noteSeq ? ` (credit note C${noteSeq})` : ''}`,
    includes: (tax: number, name: string, ratePct: string) => `Includes ${money(tax)} ${name} (${ratePct}%)`,
  },
  notesHeading: 'Credit notes on this sign-up',
  reversed: (day: string) => `Reversed ${day}. This receipt no longer counts.`,
  foot: {
    currency: 'All amounts are in Canadian dollars.',
    notReceipt: 'This is a receipt for tickets you bought. It is not a donation receipt and it is not an income tax receipt.',
    replaces: (previous: number, day: string) => `This replaces version ${previous} of this receipt, issued ${day}.`,
    issuedBy: (club: string) => `Issued by ${club}.`,
  },
  email: {
    subject: (event: string) => `Receipt for event tickets: ${event}`,
    /** One line above the receipt's text in the email (a version after the first says which). */
    heading: (version: number) => (version > 1 ? `Receipt for event tickets, version ${version}` : 'Receipt for event tickets'),
    row: (label: string, price: string, amount: string) => (price ? `${label}, ${price} each: ${amount}` : `${label}: ${amount}`),
    line: (label: string, value: string) => `${label}: ${value}`,
  },
  say: {
    noEmail: 'This sign-up has no email address to send the receipt to.',
    noReceipt: 'This sign-up has no receipt yet.',
    notSent: 'The email didn’t send. Try again.',
  },
  filename: (ref: string, version: number) => `receipt-${ref}${version > 1 ? `-v${version}` : ''}.pdf`,
} as const;

/** A credit note's lines, whole, as the receipt prints them (the same lines as the refund email's note). */
export function receiptNoteLines(n: ReceiptNote, day: (iso: string) => string): string[] {
  const C = RW.email.creditNote;
  return [
    C.heading(n.number),
    C.seller(n.sellerName, n.taxNumber),
    ...(n.payerName ? [C.to(n.payerName)] : []),
    C.issued(day(n.issuedOn)),
    C.credited(n.amountCents, n.taxCents, n.taxName, ratePct(n.taxRateBp)),
    ...(n.feeCents > 0 ? [C.fee(n.feeCents, n.feeTaxCents, n.taxName)] : []),
    C.appliesTo(n.ref, n.eventName, C.eventDay(day(n.eventDay), n.eventMovedFrom ? day(n.eventMovedFrom) : null), n.paidOn ? day(n.paidOn) : null),
    C.stands(n.standsPaidCents),
  ];
}

/** The receipt, as rows: what both the PDF and the email are drawn from. Counts only: no attendee can reach it. */
export function buildReceipt(i: ReceiptInput, day: (iso: string) => string): ReceiptLayout {
  const W = RECEIPT_WORDS;
  const b = i.body;
  const taxable = i.taxClass === 'taxable' && !!i.taxName && i.taxRateBp != null;
  const pct = taxable ? ratePct(i.taxRateBp as number) : '';
  const took = b.refunds.length > 0;
  const reversed = i.reversedOn ? W.reversed(day(i.reversedOn)) : null;

  const rows: ReceiptRow[] = [];
  const line = (label: string, price: string, amount: string) => rows.push({ kind: 'line', label, price, amount });
  if (b.priceKind === 'one') {
    const n = b.adults + b.children;
    if (n > 0) line(W.counts.people(n), money(b.adultCents), money(n * b.adultCents));
  } else {
    if (b.adults > 0) line(W.counts.adults(b.adults), money(b.adultCents), money(b.adults * b.adultCents));
    if (b.children > 0) line(W.counts.children(b.children), money(b.childCents), money(b.children * b.childCents));
  }
  if (b.feeCents > 0) line(W.fee, '', money(b.feeCents));
  for (const r of b.rows) {
    rows.push({
      kind: 'refund', label: W.dated.label(day(r.on), taxable ? r.noteSeq : null), price: '', amount: `${MINUS}${money(r.amountCents)}`,
      ...(taxable && r.taxCents > 0 ? { sub: W.dated.includes(r.taxCents, i.taxName as string, pct) } : {}),
    });
  }

  const taxRows: ReceiptLayout['taxRows'] = [];
  if (taxable) {
    const name = i.taxName as string;
    if (b.adults + b.children > 0 || b.ticketsTaxCents > 0) taxRows.push({ label: W.tax.tickets(name, pct), amount: money(b.ticketsTaxCents) });
    if (b.feeCents > 0 && b.feeTaxCents > 0) taxRows.push({ label: W.tax.fee(name, pct), amount: money(b.feeTaxCents) });
    taxRows.push({ label: W.tax.total(name), amount: money(b.ticketsTaxCents + b.feeTaxCents) });
  }

  const issued = i.version > 1 ? W.reissued(day(i.issuedOn)) : W.issued(day(i.issuedOn));
  const subtitle = [...(!took && !reversed ? [W.paidInFull] : []), W.reference(i.ref), issued];
  const eventDay = RW.email.creditNote.eventDay(day(i.eventDay), i.eventMovedFrom ? day(i.eventMovedFrom) : null);
  const when = [i.eventName, eventDay, ...(i.eventTime ? [i.eventTime] : []), ...(i.venue ? [i.venue] : [])].join(', ');
  const paidDay = day(i.paidOn);
  const paidLine = took || reversed
    ? W.paid.later(i.rail, i.paidMethod, paidDay, b.chargeCents, b.refunds.map(r => ({ day: day(r.on), amount: r.amountCents })))
    : W.paid.first(i.rail, i.paidMethod, paidDay);

  const notes = taxable ? i.notes.map(n => receiptNoteLines(n, day)) : [];
  const foot = [
    W.foot.currency, W.foot.notReceipt,
    ...(i.version > 1 && i.replacesIssuedOn ? [W.foot.replaces(i.version - 1, day(i.replacesIssuedOn))] : []),
    W.foot.issuedBy(i.seller.name),
    ...(i.contact ? [questionsOnPage(i.contact)] : []),
  ];

  return {
    seller: {
      name: i.seller.name, address: i.seller.address,
      taxLine: taxable && i.seller.taxNumber ? W.tax.number(i.seller.taxNumber) : null,
    },
    title: W.title, subtitle, stamp: i.version > 1 ? W.version(i.version) : null,
    keys: [
      ...(i.payerName ? [{ label: W.keys.paidBy, value: i.payerName }] : []),
      ...(i.payerContact ? [{ label: W.keys.contact, value: i.payerContact }] : []),
      { label: W.keys.event, value: when },
      { label: W.keys.paid, value: paidLine },
    ],
    head: W.head, rows,
    total: { label: took ? W.total.afterRefunds : W.total.paid, amount: money(b.totalCents) },
    taxRows, reversed,
    notesHeading: notes.length ? W.notesHeading : null, notes, foot,
  };
}

/**
 * A TEAM'S BILL, before the club confirms it (Board Ready Stage 5 Part 5, part 2a; Dec 9 drawing's bill document): the receipt's
 * own rows and tax lines, headed "Bill for event tickets", billed to the team with its contact, the day it is due and how to pay.
 * Counts only, never a name on the list. Once the club confirms it, the record is paid and `buildReceipt` draws the receipt.
 */
export function buildTeamBill(i: Omit<ReceiptInput, 'version' | 'replacesIssuedOn' | 'rail' | 'paidMethod' | 'paidOn' | 'reversedOn' | 'notes'> & {
  dueOn: string; howToPay: string | null;
}, day: (iso: string) => string): ReceiptLayout {
  const W = RECEIPT_WORDS;
  const shell = buildReceipt({ ...i, version: 1, replacesIssuedOn: null, rail: null, paidMethod: null, paidOn: i.dueOn, reversedOn: null, notes: [] }, day);
  const event = shell.keys.find(k => k.label === W.keys.event);
  return {
    ...shell,
    title: W.bill.title,
    subtitle: [W.reference(i.ref), W.issued(day(i.issuedOn))],
    keys: [
      ...(i.payerName ? [{ label: W.keys.billedTo, value: i.payerName }] : []),
      ...(i.payerContact ? [{ label: W.keys.contact, value: i.payerContact }] : []),
      ...(event ? [event] : []),
      { label: W.keys.payBy, value: day(i.dueOn) },
      ...(i.howToPay?.trim() ? [{ label: W.keys.howToPay, value: i.howToPay.trim() }] : []),
    ],
    total: { label: W.bill.total, amount: money(i.body.totalCents) },
    reversed: null, notesHeading: null, notes: [],
    foot: [W.foot.currency, W.bill.notReceipt, W.foot.issuedBy(i.seller.name), ...(i.contact ? [questionsOnPage(i.contact)] : [])],
  };
}

/** The receipt as an email's paragraphs (each a block of lines): the same words, in text, for the club's resend. */
export function receiptTextBlocks(l: ReceiptLayout, version: number): string[][] {
  const E = RECEIPT_WORDS.email;
  const head = [E.heading(version), l.subtitle.join('. ') + '.'];
  const seller = [l.seller.name, ...(l.seller.address ? [l.seller.address] : []), ...(l.seller.taxLine ? [l.seller.taxLine] : [])];
  const keys = l.keys.map(k => E.line(k.label, k.value));
  const figures = [
    ...l.rows.flatMap(r => [E.row(r.label, r.price, r.amount), ...(r.sub ? [r.sub] : [])]),
    E.line(l.total.label, l.total.amount),
    ...l.taxRows.map(t => E.line(t.label, t.amount)),
  ];
  return [head, ...(l.lead ? [[l.lead]] : []), seller, keys, figures, ...(l.reversed ? [[l.reversed]] : []), l.foot];
}

// ══ A TEAM'S BILL THAT CHANGED (part 3, mig 638; drawing BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html tab 6) ══════════════════

/** What a team's taken-off or added people read on its documents: "2 adults × $40.00, 1 child × $15.00" (counts, never names). */
export function teamCountsLine(priceKind: 'one' | 'adult_child', adults: number, children: number, adultCents: number, childCents: number): string {
  const C = RECEIPT_WORDS.counts;
  if (priceKind === 'one') return `${C.people(adults + children)} × ${money(adultCents)}`;
  return [
    ...(adults > 0 ? [`${C.adults(adults)} × ${money(adultCents)}`] : []),
    ...(children > 0 ? [`${C.children(children)} × ${money(childCents)}`] : []),
  ].join(', ');
}

/** A credit note on a team's bill, as it prints (under the bill, and whole in the answer email). */
export type TeamDocNote = {
  number: string; issuedOn: string; sellerName: string; taxNumber: string; teamName: string; ref: string;
  version: number; versionIssuedOn: string; offLine: string;
  amountCents: number; taxCents: number; taxName: string; taxRateBp: number; leftCents: number; paidCents: number;
  /** Part 4 (mig 641): why it was issued, when it isn't a take-off ("Riverdale Minor Ball cancelled the event."). */
  why?: string | null;
  /** A cancel's note: what the club held when it was issued (its after line says it goes back). */
  heldCents?: number;
};

export function teamNoteLines(n: TeamDocNote, day: (iso: string) => string): string[] {
  const N = RECEIPT_WORDS.bill.note;
  return [
    N.heading(n.number, day(n.issuedOn)),
    N.from(n.sellerName, n.taxNumber),
    N.to(n.teamName),
    ...(n.why ? [n.why] : []),
    N.off(n.offLine),
    N.credited(n.amountCents, n.taxCents, n.taxName, ratePct(n.taxRateBp)),
    N.appliesTo(n.ref, n.version, day(n.versionIssuedOn)),
    n.why ? N.afterCancel(n.heldCents ?? 0) : N.after(n.leftCents, n.paidCents),
  ];
}

export type TeamDocInput = Omit<ReceiptInput, 'version' | 'issuedOn' | 'replacesIssuedOn' | 'rail' | 'paidMethod' | 'paidOn' | 'reversedOn' | 'notes' | 'body'> & {
  dueOn: string; howToPay: string | null;
  priceKind: 'one' | 'adult_child'; adultCents: number; childCents: number;
  /** The version this document is. */
  version: { n: number; issuedOn: string; adults: number; children: number; totalCents: number; taxCents: number };
  /** The version it replaced, and what changed (version 2 and later). */
  /** Part 4 (mig 641): a version the club's cancel made ('cancel', the $0.00 reissue of an exempt bill) or a bill sent again after the
   *  event was put back ('again'); `whyLine` says which. */
  previous: { n: number; issuedOn: string; totalCents: number; change: 'add' | 'lower' | 'cancel' | 'again'; changeLine: string; whyLine?: string } | null;
  /** Part 4: the club cancelled the event — the foot's first line says what is still owed back, if anything. */
  cancelledLine?: string | null;
  /** An earlier version: the one that replaced it. Null on the version in force. */
  next: { n: number; issuedOn: string } | null;
  /** The version after this one is a send-again: this version's notes (the cancel's) still print here, or they print nowhere. */
  keepNotes?: boolean;
  /** The version in force only: confirmed amounts (gross), the credit notes on it, what was given back. */
  pays: { on: string; method: ReceiptInput['paidMethod']; amountCents: number }[];
  notes: TeamDocNote[];
  backGivenCents: number; backOwedCents: number;
  /** Nothing left to send and nothing waits: the receipt (S4). */
  paidOff: boolean;
};

/**
 * A team's bill, any version, as a document: the bill (left to pay), or once paid off the receipt. Version 1 with no credit note,
 * no second amount and nothing given back reads exactly as part 2a's bill and receipt did (the caller keeps those builders for it).
 * Counts only: no name on the list can reach it.
 */
export function buildTeamBillVersion(i: TeamDocInput, day: (iso: string) => string): ReceiptLayout {
  const W = RECEIPT_WORDS; const B = W.bill;
  const taxable = i.taxClass === 'taxable' && !!i.taxName && i.taxRateBp != null;
  const pct = taxable ? ratePct(i.taxRateBp as number) : '';
  const v = i.version;
  const body: ReceiptBody = {
    adults: v.adults, children: v.children, priceKind: i.priceKind, adultCents: i.adultCents, childCents: i.childCents,
    feeCents: 0, feeTaxCents: 0, ticketsTaxCents: v.taxCents, chargeCents: v.totalCents, totalCents: v.totalCents, refunds: [], rows: [], notes: [],
  };
  const inForce = !i.next;
  const receipt = inForce && i.paidOff;
  const notes = (inForce || i.keepNotes) && taxable ? i.notes : [];
  const pays = inForce ? i.pays : [];
  const shell = buildReceipt({ ...i, version: v.n, issuedOn: v.issuedOn, replacesIssuedOn: null, rail: null, paidMethod: null, paidOn: i.dueOn, reversedOn: null, notes: [], body }, day);
  const event = shell.keys.find(k => k.label === W.keys.event);
  const lines = shell.rows.filter(r => r.kind === 'line');

  const rows: ReceiptRow[] = [...lines];
  const credited = notes.reduce((s, n) => s + n.amountCents, 0);
  const notesTax = notes.reduce((s, n) => s + n.taxCents, 0);
  if (notes.length || (!receipt && (pays.length || i.backGivenCents || i.backOwedCents))) {
    rows.push({ kind: 'line', label: B.versionTotal(v.n), price: '', amount: money(v.totalCents), ...(taxable && v.taxCents > 0 ? { sub: B.includes(v.taxCents, i.taxName as string, pct) } : {}) });
  }
  for (const n of notes) {
    rows.push({ kind: 'refund', label: B.creditRow(n.number, day(n.issuedOn)), price: '', amount: `${MINUS}${money(n.amountCents)}`,
      ...(n.taxCents > 0 ? { sub: B.includes(n.taxCents, n.taxName, pct) } : {}) });
  }
  const gross = pays.reduce((s, p) => s + p.amountCents, 0);
  if (!receipt) {
    for (const p of pays) rows.push({ kind: 'refund', label: B.paidRow(p.method, day(p.on)), price: '', amount: `${MINUS}${money(p.amountCents)}` });
    if (i.backGivenCents > 0) rows.push({ kind: 'line', label: B.refundedRow(i.payerName ?? ''), price: '', amount: money(i.backGivenCents) });
    if (i.backOwedCents > 0) rows.push({ kind: 'line', label: B.refundOwedRow(i.payerName ?? ''), price: '', amount: money(i.backOwedCents) });
  }
  const owed = Math.max(v.totalCents - credited, 0);
  const left = Math.max(owed - gross + i.backGivenCents + i.backOwedCents, 0);
  const kept = gross - i.backGivenCents - i.backOwedCents;

  const issued = v.n > 1 ? W.reissued(day(v.issuedOn)) : W.issued(day(v.issuedOn));
  const lead = i.next ? B.replacedBy(i.next.n, day(i.next.issuedOn))
    : i.previous ? B.replaces(i.previous.n, day(i.previous.issuedOn), money(i.previous.totalCents))
      + (i.previous.whyLine ? ` ${i.previous.whyLine}`
        : i.previous.change === 'add' ? B.added(day(v.issuedOn), i.previous.changeLine) : B.takenOff(day(v.issuedOn), i.previous.changeLine))
    : null;
  const keys = receipt
    ? [
      ...(i.payerName ? [{ label: W.keys.paidBy, value: i.payerName }] : []),
      ...(i.payerContact ? [{ label: W.keys.contact, value: i.payerContact }] : []),
      ...(event ? [event] : []),
      { label: W.keys.paid, value: B.paidParts(pays.map(p => ({ method: p.method, day: day(p.on), amount: p.amountCents })), i.backGivenCents + i.backOwedCents) },
    ]
    : [
      ...(i.payerName ? [{ label: W.keys.billedTo, value: i.payerName }] : []),
      ...(i.payerContact ? [{ label: W.keys.contact, value: i.payerContact }] : []),
      ...(event ? [event] : []),
      { label: W.keys.payBy, value: day(i.dueOn) },
      ...(i.howToPay?.trim() ? [{ label: W.keys.howToPay, value: i.howToPay.trim() }] : []),
    ];
  return {
    ...shell,
    title: receipt ? W.title : B.title,
    subtitle: [...(receipt ? [W.paidInFull] : []), W.reference(i.ref), issued],
    stamp: v.n > 1 ? W.version(v.n) : null,
    lead,
    keys,
    rows,
    total: receipt ? { label: W.total.paid, amount: money(kept) }
      : i.next ? { label: B.total, amount: money(v.totalCents) }
      : { label: B.leftToPay(day(i.dueOn)), amount: money(left) },
    taxRows: receipt && taxable ? [{ label: W.tax.total(i.taxName as string), amount: money(Math.max(v.taxCents - notesTax, 0)) }]
      : !notes.length && !rows.some(r => r.kind === 'refund') ? shell.taxRows : [],
    reversed: null,
    notesHeading: notes.length ? B.notesHeading : null,
    notes: notes.map(n => teamNoteLines(n, day)),
    // A cancelled bill never becomes the receipt (/ux 390, 12-13): its cancel line stands in for that sentence.
    foot: [...(inForce && i.cancelledLine ? [i.cancelledLine] : []), W.foot.currency, ...(inForce && i.cancelledLine ? [] : [receipt ? W.foot.notReceipt : B.notReceipt]), W.foot.issuedBy(i.seller.name), ...(i.contact ? [questionsOnPage(i.contact)] : [])],
  };
}
