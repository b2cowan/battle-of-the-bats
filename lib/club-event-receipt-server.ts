import 'server-only';
/**
 * "RECEIPT FOR EVENT TICKETS" — the server's door (Board Ready Stage 5 Part 4 Session 4B, ruling 4; /accounting 4B MUST 1, 2, 7
 * and SHOULD 4; /legal 4B S5). One document per paid sign-up, drawn from the PAYMENT RECORD (counts, never an attendee's name),
 * so it stays true after the clean-up deletes the people. Version 1 is the record as it was paid (worked here from the frozen
 * columns, the same shape as `club_event_receipt_body(m, false)`, mig 589); version 2 and later are `club_event_receipts` rows,
 * written whole by the database and never edited. Every live credit note a version lists is printed in full under it; a
 * cancelled note is never read here, so it is never printed. Its words and layout: lib/club-event-receipt-words.ts.
 *
 * Two doors read it, and neither reads anything the other cannot: the family's (through Your sign-up's link, so it stops 30 days
 * after the event) and the club's (any version, any time; the retention rule is the payment record's).
 */
import { supabaseAdmin } from './supabase-admin';
import { escapeHtml } from './email';
import { warmEmailHeading, warmEmailParagraph } from './email-envelope-warm';
import { formatGstNumber } from './club-sponsorships';
import { formatShortWeekdayDate, orgDayKey, parseDateOnlyParts } from './timezone';
import { formatTime } from './utils';
import { readClubEvent } from './club-events-server';
import { readClubMailingAddress } from './club-event-money-server';
import { REFUND_WORDS as RW } from './club-event-refund-words';
import { TEAM_BILL_WORDS as TBW } from './club-event-team-bill-words';
import { creditNoteHtml } from './club-event-refund-server';
import { contactOf, sendEventMail, type MailOrg } from './club-event-card-server';
import { resolveOrgPdfSettings } from './export/resolve-pdf-settings';
import { buildEventReceiptDoc } from './export/pdf';
import {
  buildReceipt, buildTeamBill, buildTeamBillVersion, receiptTextBlocks, teamCountsLine, teamNoteLines, RECEIPT_WORDS as W,
  type ReceiptBody, type ReceiptLayout, type ReceiptNote, type TeamDocNote,
} from './club-event-receipt-words';
import type { Organization } from './types';

type NoteRow = Parameters<typeof creditNoteHtml>[0];
export type PdfOrg = Pick<Organization, 'id' | 'name' | 'planId' | 'logoUrl'>;

/** "Mon, Apr 12, 2027": the receipt is a document, so its days carry the year. */
function receiptDay(value: string): string {
  const d = value.length > 10 ? orgDayKey(value) : value;
  const p = parseDateOnlyParts(d);
  return p ? `${formatShortWeekdayDate(d)}, ${p.y}` : d;
}

type PaymentRow = {
  id: string; org_id: string; event_id: string | null; signup_id: string | null; ref: string; event_name: string; event_starts_on: string;
  contact_name: string | null; contact_email: string | null; price_kind: 'one' | 'adult_child'; adult_count: number; child_count: number;
  adult_cents: number; child_cents: number; total_cents: number; tax_class: 'taxable' | 'exempt' | 'none'; tax_name: 'GST' | 'HST' | null;
  tax_rate_bp: number | null; tax_cents: number; tax_number: string | null; seller_name: string; paid_on: string | null;
  paid_method: 'etransfer' | 'cash' | 'cheque' | 'other' | null; rail: 'card' | 'bank_debit' | null; fee_payer: 'family' | 'club' | null;
  fee_cents: number; fee_tax_cents: number; reversed_at: string | null; received_again_at: string | null;
  created_at: string;
  paid_at: string | null;
  /** A team's bill (migs 628, 629, 638): the team, who sent the list, when it is due and how, and its version. */
  team_name: string | null; team_billed_by_name: string | null; due_on: string | null; how_to_pay: string | null;
  team_version: number | null; state: string;
  /** Part 4 (mig 641): 'club' when the club's cancel ended it. */
  ended_by: string | null;
};
const PAYMENT_COLUMNS = 'id, org_id, event_id, signup_id, ref, event_name, event_starts_on, contact_name, contact_email, price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, paid_on, paid_method, rail, fee_payer, fee_cents, fee_tax_cents, reversed_at, received_again_at, created_at, paid_at, '
  + 'team_name, team_billed_by_name, due_on, how_to_pay, team_version, state, ended_by';

/** Who a record is for, on its documents: a family's contact; a team, with the person the club deals with under it (whoever said
 *  the last confirmed amount was sent, else whoever sent the list: the Dec 9 drawing, /accounting S4). Part 3: who said it was
 *  sent lives on the bill's pay lines (mig 638), so a team's contact is passed in. */
const payerOf = (m: PaymentRow, teamContact?: string | null): { payerName: string | null; payerContact: string | null } => (m.team_name
  ? { payerName: m.team_name, payerContact: teamContact ?? m.team_billed_by_name }
  : { payerName: m.contact_name, payerContact: null });

async function paymentOf(orgId: string, paymentId: string): Promise<PaymentRow | null> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select(PAYMENT_COLUMNS).eq('id', paymentId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return (data as PaymentRow | null) ?? null;
}

/** The payment record of one sign-up (the record keeps the sign-up's id until the clean-up), or null. */
export async function paymentIdForSignup(orgId: string, signupId: string, eventId?: string): Promise<string | null> {
  let q = supabaseAdmin.from('club_event_payments').select('id').eq('org_id', orgId).eq('signup_id', signupId);
  if (eventId) q = q.eq('event_id', eventId);
  const { data, error } = await q.maybeSingle();
  if (error) throw error;
  return (data as { id: string } | null)?.id ?? null;
}

/** Version 1: the record as it was paid. The same figures `club_event_receipt_body(m, false)` gives (mig 589), counts only. */
function firstBody(m: PaymentRow): ReceiptBody {
  const family = m.fee_payer === 'family' && !!m.rail && !m.received_again_at;
  const fee = family ? m.fee_cents : 0;
  const charge = m.total_cents + fee;
  return {
    adults: m.adult_count, children: m.child_count, priceKind: m.price_kind, adultCents: m.adult_cents, childCents: m.child_cents,
    feeCents: fee, feeTaxCents: family ? m.fee_tax_cents : 0, ticketsTaxCents: m.tax_cents,
    chargeCents: charge, totalCents: charge, refunds: [], rows: [], notes: [],
  };
}

type VersionRow = { version: number; issued_on: string; body: ReceiptBody };

/** The versions of a receipt, oldest first (version 1 is the payment itself). A record that was never paid has none. */
export async function listEventReceiptVersions(orgId: string, paymentId: string): Promise<{ version: number; issuedOn: string }[]> {
  const m = await paymentOf(orgId, paymentId);
  if (!m?.paid_on) return [];
  const { data, error } = await supabaseAdmin.from('club_event_receipts').select('version, issued_on')
    .eq('org_id', orgId).eq('payment_id', paymentId).order('version');
  if (error) throw error;
  return [{ version: 1, issuedOn: m.paid_on }, ...((data ?? []) as { version: number; issued_on: string }[]).map(r => ({ version: r.version, issuedOn: r.issued_on }))];
}

/** The live credit notes of a record, oldest first. A cancelled note is never read, so never printed. */
export async function listLiveCreditNotes(orgId: string, paymentId: string): Promise<NoteRow[]> {
  const { data, error } = await supabaseAdmin.from('club_event_credit_notes').select('*')
    .eq('org_id', orgId).eq('payment_id', paymentId).is('cancelled_at', null).order('seq');
  if (error) throw error;
  return (data ?? []) as NoteRow[];
}

export type EventReceipt = {
  paymentId: string; ref: string; version: number; issuedOn: string; eventName: string; contactEmail: string | null;
  layout: ReceiptLayout;
  /** The live notes this version lists, as stored (the email carries each whole through `creditNoteHtml`). */
  noteRows: NoteRow[];
};

const printNote = (n: NoteRow): ReceiptNote => ({
  number: n.number, issuedOn: n.issued_on, sellerName: n.seller_name, taxNumber: formatGstNumber(n.tax_number), payerName: n.payer_name,
  ref: n.ref, eventName: n.event_name, eventDay: n.event_starts_on, paidOn: n.paid_on, amountCents: n.amount_cents, taxCents: n.tax_cents,
  feeCents: n.fee_cents, feeTaxCents: n.fee_tax_cents, taxName: n.tax_name, taxRateBp: n.tax_rate_bp, standsPaidCents: n.stands_paid_cents,
  eventMovedFrom: n.event_moved_from ?? null,
});

type EventFacts = { day: string; allDay: boolean; startTime: string | null; venue: string | null; movedFrom: string | null };

/**
 * The event a version prints (the Session 1 re-check's decision 1; mig 592). Version 1 is the record as paid: the day it froze, and
 * the time and venue the event had then (the first move after the payment STOOD paid or clearing says what they were; with none, they never changed).
 * A stored version prints what it stored at its issue. A version written before 592 stored none and prints the live event.
 */
async function versionEvent(m: PaymentRow, version: number, body: ReceiptBody): Promise<EventFacts | null> {
  if (version > 1 && body.event) {
    return body.event;
  }
  if (version === 1 && m.event_id) {
    const { data, error } = await supabaseAdmin.from('club_event_moves').select('from_all_day, from_start_time, from_location')
      .eq('event_id', m.event_id).gt('moved_at', m.paid_at ?? m.created_at).order('moved_at').limit(1);
    if (error) throw error;
    const first = (data?.[0] as { from_all_day: boolean; from_start_time: string | null; from_location: string } | undefined) ?? null;
    if (first) return { day: m.event_starts_on, allDay: first.from_all_day, startTime: first.from_start_time, venue: first.from_location, movedFrom: null };
    const live = await readClubEvent(m.org_id, m.event_id).catch(() => null);
    return { day: m.event_starts_on, allDay: live?.allDay ?? true, startTime: live?.startTime ?? null, venue: live?.location ?? null, movedFrom: null };
  }
  const event = m.event_id ? await readClubEvent(m.org_id, m.event_id).catch(() => null) : null;
  return event ? { day: event.startsOn, allDay: event.allDay, startTime: event.startTime, venue: event.location, movedFrom: null } : null;
}

/**
 * Everything a version of a record's receipt prints, or null (no such record, never paid, or no such version). `version` left
 * out is the current one. Never an attendee's name: the record holds counts, and the payer is the contact who paid.
 */
export async function readEventReceipt(orgId: string, paymentId: string, version?: number): Promise<EventReceipt | null> {
  const m = await paymentOf(orgId, paymentId);
  if (!m?.paid_on) return null;
  const { data, error } = await supabaseAdmin.from('club_event_receipts').select('version, issued_on, body')
    .eq('org_id', orgId).eq('payment_id', paymentId).order('version');
  if (error) throw error;
  const stored = (data ?? []) as VersionRow[];
  const current = stored.length ? stored[stored.length - 1].version : 1;
  const want = version ?? current;
  if (!Number.isInteger(want) || want < 1) return null;

  let issuedOn: string; let body: ReceiptBody; let replacesIssuedOn: string | null = null;
  if (want === 1) {
    issuedOn = m.paid_on; body = firstBody(m);
  } else {
    const row = stored.find(r => r.version === want);
    if (!row) return null;
    issuedOn = row.issued_on; body = row.body;
    replacesIssuedOn = want === 2 ? m.paid_on : stored.find(r => r.version === want - 1)?.issued_on ?? null;
  }

  // The notes this version lists (never a cancelled one); a taxable sign-up only.
  const listed = new Set(body.notes ?? []);
  const noteRows = m.tax_class === 'taxable' && listed.size ? (await listLiveCreditNotes(orgId, paymentId)).filter(n => listed.has(n.id)) : [];

  const [event, address, contact] = await Promise.all([
    versionEvent(m, want, body),
    readClubMailingAddress(orgId).catch(() => null),
    contactOf(orgId),
  ]);
  const layout = buildReceipt({
    ref: m.ref, version: want, issuedOn, replacesIssuedOn, ...payerOf(m),
    eventName: m.event_name, eventDay: event?.day ?? m.event_starts_on, eventMovedFrom: event?.movedFrom ?? null,
    eventTime: event && !event.allDay && event.startTime ? formatTime(event.startTime) : null,
    venue: event?.venue?.trim() || null,
    taxClass: m.tax_class, taxName: m.tax_name, taxRateBp: m.tax_rate_bp,
    rail: m.rail, paidMethod: m.paid_method, paidOn: m.paid_on,
    reversedOn: m.reversed_at && !m.received_again_at ? orgDayKey(m.reversed_at) : null,
    seller: { name: m.seller_name, address, taxNumber: m.tax_number ? formatGstNumber(m.tax_number) : null },
    contact, body: { ...body, notes: body.notes ?? [], refunds: body.refunds ?? [], rows: body.rows ?? [] },
    notes: noteRows.map(printNote),
  }, receiptDay);
  return { paymentId: m.id, ref: m.ref, version: want, issuedOn, eventName: m.event_name, contactEmail: m.contact_email, layout, noteRows };
}

/** A receipt-shaped layout (the receipt, or a team's bill) as a PDF in the club's own look: its colour, crest and footer. */
export async function layoutPdf(org: PdfOrg, layout: ReceiptLayout, filename: string): Promise<{ bytes: ArrayBuffer; filename: string }> {
  const { data, error } = await supabaseAdmin.from('organizations').select('pdf_settings').eq('id', org.id).maybeSingle();
  if (error) throw error;
  const settings = await resolveOrgPdfSettings({
    id: org.id, name: org.name, planId: org.planId, logoUrl: org.logoUrl ?? null,
    pdfSettings: (data as { pdf_settings: Record<string, unknown> | null } | null)?.pdf_settings ?? null,
  });
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = buildEventReceiptDoc(jsPDF, autoTable, { clubName: org.name, layout, settings });
  return { bytes: doc.output('arraybuffer') as ArrayBuffer, filename };
}

/** The receipt as a PDF in the club's own look, or null when there is none. */
export async function eventReceiptPdf(org: PdfOrg, paymentId: string, version?: number): Promise<{ bytes: ArrayBuffer; filename: string } | null> {
  const receipt = await readEventReceipt(org.id, paymentId, version);
  return receipt ? layoutPdf(org, receipt.layout, W.filename(receipt.ref, receipt.version)) : null;
}

/**
 * A TEAM'S BILL AS A DOCUMENT (parts 2a, 3): any version of it. The version in force reads "Bill for event tickets" until nothing
 * is left to send and nothing waits, then the receipt (S4). A bill that never changed (version 1, no credit note, paid in one amount,
 * nothing given back) reads exactly as part 2a's did. Null for a family's record, another club's, no such id, or no such version.
 */
export async function teamBillPdf(org: PdfOrg, paymentId: string, versionParam?: string | null): Promise<{ bytes: ArrayBuffer; filename: string } | null> {
  const m = await paymentOf(org.id, paymentId);
  if (!m?.team_name) return null;
  // `?version=n` opens an earlier version (part 3: a reissued bill keeps every version on file, /accounting M2); anything else, the live one.
  const v = Number(versionParam);
  const doc = await readTeamBillDoc(org.id, m, versionParam && Number.isInteger(v) && v >= 1 ? v : undefined);
  return doc ? layoutPdf(org, doc.layout, W.bill.filename(m.ref, doc.version)) : null;
}

type TeamVersionRow = {
  version: number; issued_on: string; change: 'first' | 'add' | 'lower' | 'cancel' | 'again'; adult_count: number; child_count: number; adult_cents: number; child_cents: number;
  total_cents: number; tax_cents: number; added_adults: number; added_children: number; off_adults: number; off_children: number;
};

/** A team bill's document layout, any version (the PDF, and the credit note lines the answer email carries). */
export async function readTeamBillDoc(orgId: string, m: PaymentRow, version?: number): Promise<{ layout: ReceiptLayout; version: number; notes: TeamDocNote[] } | null> {
  const [versionsRes, notesRes, paysRes, refundsRes, event, address, contact] = await Promise.all([
    supabaseAdmin.from('club_event_team_bill_versions').select('version, issued_on, change, adult_count, child_count, adult_cents, child_cents, total_cents, tax_cents, added_adults, added_children, off_adults, off_children')
      .eq('org_id', orgId).eq('payment_id', m.id).order('version'),
    supabaseAdmin.from('club_event_credit_notes').select('*').eq('org_id', orgId).eq('payment_id', m.id).is('refund_id', null).is('cancelled_at', null).order('seq'),
    supabaseAdmin.from('club_event_team_bill_pays').select('amount_cents, back_cents, sent_by_name, received_on, received_method, created_at')
      .eq('org_id', orgId).eq('payment_id', m.id).not('received_on', 'is', null).order('created_at'),
    supabaseAdmin.from('club_event_refunds').select('amount_cents, status, created_at').eq('org_id', orgId).eq('payment_id', m.id).eq('reason', 'team_take_off').in('status', ['by_hand', 'succeeded']),
    m.event_id ? readClubEvent(m.org_id, m.event_id).catch(() => null) : Promise.resolve(null),
    readClubMailingAddress(orgId).catch(() => null),
    contactOf(orgId),
  ]);
  for (const r of [versionsRes, notesRes, paysRes, refundsRes]) if (r.error) throw r.error;
  const versions = (versionsRes.data ?? []) as TeamVersionRow[];
  const current = m.team_version ?? 1;
  const want = version ?? current;
  const v = versions.find(x => x.version === want);
  if (!v) return null;
  const pays = (paysRes.data ?? []) as { amount_cents: number; back_cents: number; sent_by_name: string | null; received_on: string; received_method: 'etransfer' | 'cash' | 'cheque' | 'other'; created_at: string }[];
  const refunds = (refundsRes.data ?? []) as { amount_cents: number; status: string; created_at: string }[];
  const backGiven = refunds.filter(r => r.status === 'succeeded').reduce((n, r) => n + r.amount_cents, 0);
  const backOwed = refunds.filter(r => r.status === 'by_hand').reduce((n, r) => n + r.amount_cents, 0);
  const lastPay = pays[pays.length - 1] ?? null;
  const payer = payerOf(m, lastPay?.sent_by_name ?? null);
  const seller = { name: m.seller_name, address, taxNumber: m.tax_number ? formatGstNumber(m.tax_number) : null };
  const eventFacts = {
    eventName: m.event_name, eventDay: event?.startsOn ?? m.event_starts_on,
    eventTime: event && !event.allDay && event.startTime ? formatTime(event.startTime) : null,
    venue: event?.location?.trim() || null,
  };
  const taxable = m.tax_class === 'taxable';
  const issuedOf = (n: number) => versions.find(x => x.version === n)?.issued_on ?? orgDayKey(m.created_at);
  const notes: TeamDocNote[] = taxable ? ((notesRes.data ?? []) as (NoteRow & { team_version: number | null; team_off_adults: number; team_off_children: number; team_left_cents: number | null; team_cancel?: boolean; created_at: string })[])
    .filter(n => (n.team_version ?? 1) === want).map(n => ({
      number: n.number, issuedOn: n.issued_on, sellerName: n.seller_name, taxNumber: formatGstNumber(n.tax_number), teamName: m.team_name ?? '',
      ref: m.ref, version: n.team_version ?? 1, versionIssuedOn: issuedOf(n.team_version ?? 1),
      offLine: teamCountsLine(m.price_kind, n.team_off_adults, n.team_off_children, v.adult_cents, v.child_cents),
      amountCents: n.amount_cents, taxCents: n.tax_cents, taxName: n.tax_name, taxRateBp: n.tax_rate_bp,
      leftCents: n.team_left_cents ?? 0, paidCents: n.stands_paid_cents,
      why: n.team_cancel ? TBW.cancelled.noteWhy(n.seller_name) : null,
      // What the club held when the cancel's note was issued: the give-back the cancel wrote in the same transaction (the same
      // created_at, as the refunds list matches a lowering). Read from that row, so the issued note reads the same after the money
      // goes back (review 12-13: reading the pays' back_cents changed it on a later print).
      heldCents: n.team_cancel ? refunds.filter(r => Date.parse(r.created_at) === Date.parse(n.created_at))
        .reduce((sum, r) => sum + r.amount_cents, 0) : 0,
    })) : [];
  const cancelled = m.state === 'ended' && m.ended_by === 'club';
  // The cancel's credit note on a version (the send-again's lead names it).
  const cancelNoteOf = (ver: number): string | null => ((notesRes.data ?? []) as { number: string; team_version: number | null; team_cancel?: boolean }[])
    .find(n => n.team_cancel && (n.team_version ?? 1) === ver)?.number ?? null;
  const inForce = want === current;
  const paidOff = inForce && m.state === 'paid';
  const plain = !cancelled && want === 1 && inForce && !notes.length && pays.length <= 1 && backGiven + backOwed === 0;
  const body = firstBody(m);
  let layout: ReceiptLayout;
  if (plain && paidOff && lastPay) {
    layout = buildReceipt({
      ref: m.ref, version: 1, issuedOn: lastPay.received_on, replacesIssuedOn: null, ...payer, ...eventFacts,
      taxClass: m.tax_class, taxName: m.tax_name, taxRateBp: m.tax_rate_bp, rail: null, paidMethod: lastPay.received_method, paidOn: lastPay.received_on,
      reversedOn: null, seller, contact, body, notes: [],
    }, receiptDay);
  } else if (plain && !pays.length) {
    layout = buildTeamBill({
      ref: m.ref, issuedOn: orgDayKey(m.created_at), ...payer, ...eventFacts,
      taxClass: m.tax_class, taxName: m.tax_name, taxRateBp: m.tax_rate_bp, seller, contact, body,
      dueOn: m.due_on ?? m.event_starts_on, howToPay: m.how_to_pay,
    }, receiptDay);
  } else {
    const prev = versions.find(x => x.version === want - 1) ?? null;
    const next = versions.find(x => x.version === want + 1) ?? null;
    layout = buildTeamBillVersion({
      ref: m.ref, ...payer, ...eventFacts, taxClass: m.tax_class, taxName: m.tax_name, taxRateBp: m.tax_rate_bp, seller, contact,
      dueOn: m.due_on ?? m.event_starts_on, howToPay: m.how_to_pay,
      priceKind: m.price_kind, adultCents: v.adult_cents, childCents: v.child_cents,
      version: { n: v.version, issuedOn: v.issued_on, adults: v.adult_count, children: v.child_count, totalCents: v.total_cents, taxCents: v.tax_cents },
      previous: prev && v.change !== 'first' ? {
        n: prev.version, issuedOn: prev.issued_on, totalCents: prev.total_cents,
        change: v.change === 'add' || v.change === 'cancel' || v.change === 'again' ? v.change : 'lower',
        whyLine: v.change === 'cancel' ? TBW.cancelled.versionWhy(receiptDay(v.issued_on), m.seller_name)
          : v.change === 'again' ? TBW.cancelled.againWhy(cancelNoteOf(prev.version), prev.version) : undefined,
        changeLine: v.change === 'add'
          ? teamCountsLine(m.price_kind, v.added_adults, v.added_children, v.adult_cents, v.child_cents)
          : teamCountsLine(m.price_kind, v.off_adults, v.off_children, v.adult_cents, v.child_cents),
      } : null,
      next: next ? { n: next.version, issuedOn: next.issued_on } : null,
      keepNotes: next?.change === 'again',
      pays: pays.map(p => ({ on: p.received_on, method: p.received_method, amountCents: p.amount_cents })),
      notes, backGivenCents: backGiven, backOwedCents: backOwed, paidOff,
      cancelledLine: cancelled ? (backOwed > 0 ? TBW.cancelled.footOwed(m.seller_name) : TBW.cancelled.footNothing(m.seller_name)) : null,
    }, receiptDay);
  }
  return { layout, version: want, notes };
}

/** A team bill's credit note, whole, as lines (the answer email carries it under the answer; /accounting M1). Null when it isn't
 *  this club's, or the bill isn't taxable (no note was issued). */
export async function teamNoteForEmail(orgId: string, paymentId: string, number: string): Promise<string[] | null> {
  const m = await paymentOf(orgId, paymentId);
  if (!m?.team_name) return null;
  const { data, error } = await supabaseAdmin.from('club_event_credit_notes').select('team_version')
    .eq('org_id', orgId).eq('payment_id', paymentId).eq('number', number).is('refund_id', null).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const doc = await readTeamBillDoc(orgId, m, (data as { team_version: number | null }).team_version ?? 1);
  const note = doc?.notes.find(n => n.number === number);
  return note ? teamNoteLines(note, receiptDay) : null;
}

export type ResendResult = { ok: true } | { ok: false; status: number; error: string };

/**
 * The club resends a version to the family: the receipt's own words as the email (no link to a bearer page: /legal CASL), then
 * every credit note that version lists, each whole. Subject "Receipt for event tickets: {event}". The contact only.
 */
export async function resendEventReceipt(org: MailOrg, paymentId: string, version?: number): Promise<ResendResult> {
  const receipt = await readEventReceipt(org.id, paymentId, version);
  if (!receipt) return { ok: false, status: 404, error: W.say.noReceipt };
  if (!receipt.contactEmail) return { ok: false, status: 409, error: W.say.noEmail };
  const blocks = receiptTextBlocks(receipt.layout, receipt.version);
  const lines = (ls: string[]) => ls.map(escapeHtml).join('<br>');
  const body = [
    warmEmailHeading(escapeHtml(blocks[0][0])),
    warmEmailParagraph(lines(blocks[0].slice(1))),
    ...blocks.slice(1).map(b => warmEmailParagraph(lines(b))),
    ...receipt.noteRows.map(creditNoteHtml),
  ];
  const sent = await sendEventMail('club_event_receipt', org, receipt.contactEmail, W.email.subject(receipt.eventName), body, RW.email.because, receipt.eventName)
    .catch(e => {
      console.error('[club-event-receipt] the receipt email did not send:', e instanceof Error ? e.message : String(e));
      return false;
    });
  return sent ? { ok: true } : { ok: false, status: 502, error: W.say.notSent };
}
