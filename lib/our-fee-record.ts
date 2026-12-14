/**
 * OUR FEE RECORD — the figures the owner reads (Club Stage 12 ruling 12 / 13; plan docs/projects/archive/OUR_FEE_RECORD_PLAN.md;
 * /accounting docs/agents/accounting/OUR_FEE_RECORD_PLAN_REVIEW.md). Pure and client-safe: the rows come from
 * `online_payment_fee_records` and `online_payment_fee_credit_records` (mig 604), written by the database in the transaction that
 * stamps a payment paid; nothing here writes or recomputes a stored fee or its tax.
 *
 * What the return takes (regular method, annual filer, R1): the fee LESS its tax is revenue (line 101), the tax inside it is line
 * 103, by the Toronto day of the charge; a fee we gave back is a credit on its OWN day (line 107 for the tax, and only once the
 * club has been told its fee came back: M2). A row that needs review (no address, Québec, not CAD) is shown on its own line and
 * BLOCKS the export for the return until it is resolved (M4): 0 tax recorded where tax is owed under-reports line 103.
 */

export type FeeSource = 'tournament_team' | 'league_signup' | 'sponsorship' | 'event' | 'camp';

export interface FeeRecordRow {
  id: string;
  online_payment_id: string;
  org_id: string;
  source: FeeSource;
  livemode: boolean;
  /** The Toronto day of the charge (the tax point), 'YYYY-MM-DD'. */
  charge_day: string;
  /** A bank debit's start (a copy of clearing_at), M1. */
  debit_started_at: string | null;
  paid_at: string;
  currency: string;
  fee_cents: number;
  country: string | null;
  region_code: string | null;
  tax_position: 'taxable_ca' | 'zero_rated_us' | 'needs_review';
  tax_kind: 'GST' | 'HST' | 'none';
  rate_bps: number;
  tax_cents: number;
  net_cents: number;
  needs_review: boolean;
  review_reason: string | null;
  resolved_at: string | null;
  resolved_country: string | null;
  resolved_region: string | null;
  resolved_tax_kind: 'GST' | 'HST' | 'none' | null;
  resolved_rate_bps: number | null;
  resolved_tax_cents: number | null;
  resolved_net_cents: number | null;
  stripe_charge_id: string | null;
  org_name?: string | null;
  stripe_account_id?: string | null;
}

export interface FeeCreditRow {
  id: string;
  fee_record_id: string;
  online_payment_id: string;
  org_id: string;
  livemode: boolean;
  credited_day: string;
  fee_cents: number;
  tax_cents: number;
  net_cents: number;
  told_at: string | null;
  stripe_charge_id: string | null;
  stripe_fee_refund_id: string | null;
}

/** What a record counts as: its resolution, when it was given one, else what it recorded at the charge. */
export function feeAsRecorded(r: FeeRecordRow): {
  country: string | null; region: string | null; kind: 'GST' | 'HST' | 'none'; rateBps: number; taxCents: number; netCents: number; unresolved: boolean;
} {
  const resolved = r.resolved_at != null && r.resolved_tax_cents != null;
  return {
    country: resolved ? r.resolved_country : r.country,
    region: resolved ? r.resolved_region : r.region_code,
    kind: resolved ? (r.resolved_tax_kind ?? 'none') : r.tax_kind,
    rateBps: resolved ? (r.resolved_rate_bps ?? 0) : r.rate_bps,
    taxCents: resolved ? (r.resolved_tax_cents ?? 0) : r.tax_cents,
    netCents: resolved ? (r.resolved_net_cents ?? r.fee_cents) : r.net_cents,
    unresolved: r.needs_review && !resolved,
  };
}

/** The place a fee is reported under: a province code, 'US', or 'Needs review' while it has no usable address. */
export function placeOf(r: FeeRecordRow): string {
  const e = feeAsRecorded(r);
  if (e.unresolved) return 'Needs review';
  if (e.country === 'US') return 'US';
  return e.region ?? 'Needs review';
}

export interface FeeMonthLine {
  month: string;      // 'YYYY-MM'
  place: string;
  count: number;
  feeCents: number;   // what we kept
  netCents: number;   // fee less the tax inside it: return line 101
  taxCents: number;   // the tax inside the fee: return line 103
}
export interface CreditMonthLine {
  month: string;
  place: string;
  count: number;
  feeCents: number;
  netCents: number;
  /** The tax reversed: return line 107, claimed only for credits the club has been told about. */
  taxCents: number;
  toldCount: number;
  toldTaxCents: number;
}
export interface FeeSummary {
  year: number;
  livemode: boolean;
  fees: FeeMonthLine[];
  credits: CreditMonthLine[];
  totals: { count: number; feeCents: number; netCents: number; taxCents: number;
            creditFeeCents: number; creditTaxCents: number; creditToldTaxCents: number; creditUntoldCount: number };
  unresolved: FeeRecordRow[];
  /** Credits whose FEE is still unresolved: they were worked at tax 0 and must be corrected by hand before a return (review finding 2). */
  creditsOfUnresolved: FeeCreditRow[];
  /** M1: a bank debit started in one calendar year and cleared in the next. */
  straddles: FeeRecordRow[];
}

const yearOfDay = (d: string) => Number(d.slice(0, 4));

/** Toronto calendar year of an instant (the return's year). */
export function torontoYearOf(iso: string): number {
  return Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric' }).format(new Date(iso)));
}

export function summariseFeeRecords(
  records: readonly FeeRecordRow[], credits: readonly FeeCreditRow[], year: number, livemode: boolean,
): FeeSummary {
  const byFee = new Map<string, FeeMonthLine>();
  const placeOfRecord = new Map<string, string>();
  const unresolved: FeeRecordRow[] = [];
  const straddles: FeeRecordRow[] = [];
  for (const r of records) {
    placeOfRecord.set(r.id, placeOf(r));
    if (r.livemode !== livemode || yearOfDay(r.charge_day) !== year) continue;
    const e = feeAsRecorded(r);
    if (e.unresolved) unresolved.push(r);
    if (r.debit_started_at && torontoYearOf(r.debit_started_at) !== year) straddles.push(r);
    const month = r.charge_day.slice(0, 7);
    const place = placeOf(r);
    const key = `${month}|${place}`;
    const line = byFee.get(key) ?? { month, place, count: 0, feeCents: 0, netCents: 0, taxCents: 0 };
    line.count += 1; line.feeCents += r.fee_cents; line.netCents += e.netCents; line.taxCents += e.taxCents;
    byFee.set(key, line);
  }
  const byCredit = new Map<string, CreditMonthLine>();
  const unresolvedIds = new Set(records.filter(r => feeAsRecorded(r).unresolved).map(r => r.id));
  const creditsOfUnresolved: FeeCreditRow[] = [];
  for (const c of credits) {
    if (c.livemode !== livemode || yearOfDay(c.credited_day) !== year) continue;
    if (unresolvedIds.has(c.fee_record_id)) creditsOfUnresolved.push(c);
    const month = c.credited_day.slice(0, 7);
    const place = placeOfRecord.get(c.fee_record_id) ?? 'Needs review';
    const key = `${month}|${place}`;
    const line = byCredit.get(key) ?? { month, place, count: 0, feeCents: 0, netCents: 0, taxCents: 0, toldCount: 0, toldTaxCents: 0 };
    line.count += 1; line.feeCents += c.fee_cents; line.netCents += c.net_cents; line.taxCents += c.tax_cents;
    if (c.told_at) { line.toldCount += 1; line.toldTaxCents += c.tax_cents; }
    byCredit.set(key, line);
  }
  const order = (a: { month: string; place: string }, b: { month: string; place: string }) =>
    a.month === b.month ? a.place.localeCompare(b.place) : a.month.localeCompare(b.month);
  const fees = [...byFee.values()].sort(order);
  const reversalLines = [...byCredit.values()].sort(order);
  return {
    year, livemode, fees, credits: reversalLines,
    totals: {
      count: fees.reduce((s, l) => s + l.count, 0),
      feeCents: fees.reduce((s, l) => s + l.feeCents, 0),
      netCents: fees.reduce((s, l) => s + l.netCents, 0),
      taxCents: fees.reduce((s, l) => s + l.taxCents, 0),
      creditFeeCents: reversalLines.reduce((s, l) => s + l.feeCents, 0),
      creditTaxCents: reversalLines.reduce((s, l) => s + l.taxCents, 0),
      creditToldTaxCents: reversalLines.reduce((s, l) => s + l.toldTaxCents, 0),
      creditUntoldCount: reversalLines.reduce((s, l) => s + (l.count - l.toldCount), 0),
    },
    unresolved, creditsOfUnresolved, straddles,
  };
}

/** "$1,234.56" from cents (the page's one money format). */
export function centsText(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  return `${sign}$${Math.floor(abs / 100).toLocaleString('en-CA')}.${String(abs % 100).padStart(2, '0')}`;
}

/** A rate in basis points as the percent a person reads: 1300 → "13%". */
export function rateText(bps: number): string {
  return `${bps / 100}%`;
}

/** M4: the figures for the return cannot be handed out while a row stands unresolved. */
export function exportBlockedBy(summary: FeeSummary): number {
  return summary.unresolved.length + summary.creditsOfUnresolved.length;
}

const csvCell = (v: string | number | null | undefined): string => {
  const s = v == null ? '' : String(v);
  // A cell never begins with a formula character (a spreadsheet would run it) and never breaks its row.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const CRLF = String.fromCharCode(13, 10);
const dollars = (cents: number) => (cents / 100).toFixed(2);

/**
 * The yearly export (the accountant's, and the six-year file): one row per fee and one per credit, in the return's own terms.
 * Records only, never recomputed; livemode rows of the year asked for. Refuse upstream when `exportBlockedBy(summary) > 0`.
 */
export function feeRecordsCsv(records: readonly FeeRecordRow[], credits: readonly FeeCreditRow[], year: number, livemode: boolean): string {
  // A credit never sits in the line 101 or line 103 columns: line 103 is gross (a reversal goes on line 107) and whether a credit
  // reduces line 101 is the accountant's call. Its tax is claimable on line 107 only once the club was told (the last column).
  const header = ['Row', 'Day', 'Source', 'Place', 'Fee kept', 'Fee less tax (line 101)', 'Tax inside (line 103)', 'Tax kind', 'Rate',
    'Fee given back', 'Given back before tax', 'Tax reversed (line 107, only if the club was told)', 'Club told', 'Stripe charge', 'Payment id'];
  const lines: string[] = [header.map(csvCell).join(',')];
  const place = new Map(records.map(r => [r.id, placeOf(r)] as const));
  for (const r of records) {
    if (r.livemode !== livemode || yearOfDay(r.charge_day) !== year) continue;
    const e = feeAsRecorded(r);
    lines.push([
      'Fee', r.charge_day, r.source, placeOf(r), dollars(r.fee_cents), dollars(e.netCents), dollars(e.taxCents), e.kind,
      rateText(e.rateBps), '', '', '', '', r.stripe_charge_id ?? '', r.online_payment_id,
    ].map(csvCell).join(','));
  }
  for (const c of credits) {
    if (c.livemode !== livemode || yearOfDay(c.credited_day) !== year) continue;
    lines.push([
      'Credit', c.credited_day, '', place.get(c.fee_record_id) ?? '', '', '', '', '', '',
      dollars(c.fee_cents), dollars(c.net_cents), dollars(c.tax_cents), c.told_at ? 'yes' : 'no', c.stripe_charge_id ?? '', c.online_payment_id,
    ].map(csvCell).join(','));
  }
  return lines.join(CRLF) + CRLF;
}

export const FEE_WORDS = {
  title: 'Our fee record',
  intro: 'Every fee FieldLogicHQ kept on an online payment, with the GST/HST inside it, for the return. Nothing here changes a figure; the one door records a fee Stripe returned.',
  year: 'Year',
  live: 'Live payments',
  test: 'Test payments',
  fees: 'Fees kept',
  credits: 'Fees given back',
  month: 'Month',
  place: 'Province',
  count: 'Fees',
  kept: 'Fee kept',
  less: 'Fee less tax (line 101)',
  taxInside: 'Tax inside (line 103)',
  givenBack: 'Fee given back',
  creditTax: 'Tax reversed',
  creditClaimable: 'Claimable on line 107 (club told)',
  creditNotClaimable: 'Not claimable yet',
  totals: 'Year total',
  needsReview: 'Needs review',
  needsReviewWhy: 'These fees were recorded with no tax because the club\'s address could not be used. The export for the return stays closed until each has a resolution.',
  missing: 'Paid with no record',
  missingWhy: 'A live payment took a fee and has no record. This list must be empty.',
  missingNone: 'None. Every live paid fee has its record.',
  creditUntold: (n: number) => (n === 1 ? '1 credit has not been told to the club yet: claim nothing on line 107 for it.' : `${n} credits have not been told to the club yet: claim nothing on line 107 for them.`),
  creditsNoRecord: 'A late event refund has no fee-return figure',
  creditsNoRecordWhy: 'We keep our fee on a late event refund now, so this is a refund made before that change, or one where Stripe could not be read when it settled. If our fee came back at Stripe, press Record from Stripe to write its credit.',
  exportClosedMissing: 'The export is closed while a paid fee has no record or a returned fee has no credit.',
  exportClosedUnread: 'The export is closed because the checks could not be read. Try again.',
  straddle: 'A bank debit started in one year and cleared in the next',
  straddleWhy: 'Counted on the day it cleared. The accountant may count it on the day it started. It shows under the year it cleared, never under the year it started.',
  compareNote: 'A debit still pending, a debit that started in one year and cleared in the next, and a fee returned in a later year each show here as a difference that is expected. Read them against the list above.',
  export: 'Download the year (spreadsheet)',
  exportClosed: 'The export is closed while any fee needs review.',
  compare: 'Compare with Stripe',
  empty: 'No fees recorded for this year.',
  readFailed: 'The record could not be read. Try again.',
} as const;

// ─── Record a fee returned by hand (Board Ready Stage 5 Part 4 Session 6; owner 2026-12-06) ─────────────────────────
// Before S0-6 (2026-12-11) a late refund asked for our fee back; when Stripe showed none at the time, this door records what STRIPE
// then shows (/accounting M7: never a figure Stripe did not show): a return, or none — our fee kept (Stage 4 A4). Super admin only.

export type FeeReturnKind =
  | 'recorded' | 'recorded_no_fee' | 'recorded_kept' | 'recorded_no_credit' | 'recorded_unchecked' | 'already' | 'partial_return' | 'fee_unclear' | 'changed' | 'unread' | 'not_eligible';

export const FEE_HAND_REASON_MAX = 1000;

export const FEE_HAND = {
  door: 'Record from Stripe',
  doorLabel: (paymentId: string) => `Record the fee Stripe returned on payment ${paymentId}`,
  needsDeveloper: 'A return is recorded but its credit was not written. This needs a developer; do not press anything.',
  title: 'Record the fee Stripe returned',
  opening: 'Reading Stripe…',
  // `day` is the day Stripe says it came back, already worded by the caller; the credit record carries that day (mig 608).
  // Three cases: some returned (a credit record), none returned of a fee we took (kept, S0-6: Stage 4 A4), no fee taken at all.
  sentence: (cents: number, feeCents: number, day?: string | null) => cents > 0
    ? `Stripe shows ${centsText(cents)} of our ${centsText(feeCents)} fee returned${day ? ` on ${day}` : ''}. Recording it writes the credit record, dated ${day ? 'that day' : 'today, because Stripe gave no day'}, and it cannot be changed afterwards.`
    : feeCents > 0
      ? `Stripe shows none of our ${centsText(feeCents)} fee returned, so we kept it. Recording it marks the fee as kept, writes no credit record and takes the refund off this list. It cannot be changed afterwards.`
      : 'This payment took no fee of ours, so there is nothing to return. Recording it takes the refund off this list.',
  facts: { payment: 'Payment', refunded: 'Refunded', note: 'Note on the refund' },
  whyPlaceholder: 'Why are you recording this? For example: returned from Stripe\'s dashboard on the date.',
  confirm: 'Record from Stripe',
  foot: 'One line is added to the change log.',
  done: 'Done',
  close: 'Close',
  noAnswer: 'No answer came back. Read the list before pressing again: if this row is gone, it was recorded.',
} as const;

/** The answer's title and sentence, said in one place so the page and the tests read the same words. */
export function feeReturnWords(kind: FeeReturnKind, cents?: number | null): { title: string; sentence: string } {
  const amount = cents != null ? centsText(cents) : '';
  switch (kind) {
    case 'recorded':
      return { title: 'Recorded', sentence: `Stripe shows ${amount} of our fee returned. It is recorded, and its credit is on the record.` };
    case 'recorded_no_fee':
      return { title: 'Recorded', sentence: 'This payment took no fee of ours, so there is nothing to return. It is recorded as nothing returned and leaves the list.' };
    case 'recorded_no_credit':
      return { title: 'Recorded, but no credit was written', sentence: `Stripe shows ${amount} returned, and that is recorded on the refund. No credit record was written (usually because this payment has no fee record). This needs a developer; do not press again.` };
    case 'recorded_unchecked':
      return { title: 'Recorded', sentence: `Stripe shows ${amount} of our fee returned, and it is recorded. We could not check just now that its credit was written: read the list. If this row is gone, all is well; if it says a developer is needed, tell one.` };
    case 'already':
      return { title: 'Already recorded', sentence: 'This refund\'s fee return is already recorded. Nothing was changed.' };
    case 'recorded_kept':
      return { title: 'Recorded', sentence: 'Our fee is recorded as kept, with nothing returned. The refund leaves the list.' };
    case 'partial_return':
      return { title: 'Only part of our fee is back', sentence: 'Stripe shows only part of our fee returned on this refund. Nothing was changed: a recorded figure cannot be topped up later. If the rest was meant to go back, return it in Stripe\'s dashboard, then press this again.' };
    case 'fee_unclear':
      return { title: 'The figures do not agree', sentence: 'Stripe\'s figure and our own record of this fee do not agree. Nothing was changed. A developer should look before anything is recorded.' };
    case 'changed':
      return { title: 'Stripe now shows something else', sentence: 'Stripe now shows a different figure from the one you were shown. Nothing was changed. Open it again to see the new figure.' };
    case 'unread':
      return { title: 'Stripe could not be read', sentence: 'Stripe could not be read just now. Nothing was changed. Try again in a moment.' };
    case 'not_eligible':
      return { title: 'Not recorded', sentence: 'This is not a finished late-payment refund. Nothing was changed.' };
  }
}
