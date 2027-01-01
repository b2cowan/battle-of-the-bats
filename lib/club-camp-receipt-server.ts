import 'server-only';
/**
 * A CHILD'S RECEIPT FOR CAMP FEES, AND THE LINK THAT OUTLIVES THE SIGN-UP (Board Ready Stage 7 Session 4; C13, C15, C16; drawing tabs 7
 * and 9; mig 668). The database writes each version when money comes in or goes back; this file reads one, draws it as the shipped
 * receipt's PDF, and answers "Email me my link": the Your sign-up links while they work, the receipts' own link after that.
 *
 *   · A receipt is reached only through a link that proved its record, and is named in an address by the child's key, never a name.
 *   · The email names no child (/legal MUST 1); the receipts page and the PDF do, behind the link.
 */
import { supabaseAdmin } from './supabase-admin';
import { campsOpen } from './camps-open';
import { layoutPdf, type PdfOrg } from './club-event-receipt-server';
import { buildCampReceipt, campReceiptFilename, CAMP_MONEY_WORDS as MW, type CampNote, type CampReceiptBody, type CampReceiptVersion } from './club-camp-money-words';
import { campNoteOf } from './club-camp-refund-server';
import { CAMP_RECORD_COLUMNS, type CampRecord } from './club-camp-money-server';
import { sendCampRecordMail } from './club-camp-mail';
import { readCampReceiptsToken } from './club-camp-link';
import { idOfSignupToken } from './club-event-signup-link';
import { signupLinkWorks } from './club-event-signup';
import { sendCampLinkAgain } from './club-camp-signup-server';
import type { ClubEvent } from './club-events';
import { isUuid, likeEscape } from './utils';
import { tournamentToday } from './timezone';

type Org = { id: string; name: string; slug: string };

async function versionsOf(recordId: string, childKey: string): Promise<CampReceiptVersion[]> {
  const { data, error } = await supabaseAdmin.from('club_camp_receipts').select('version, issued_on, total_cents, body').eq('record_id', recordId).eq('child_key', childKey).order('version');
  if (error) throw error;
  return ((data ?? []) as { version: number; issued_on: string; total_cents: number; body: CampReceiptBody }[])
    .map(v => ({ version: v.version, issuedOn: v.issued_on, totalCents: v.total_cents, body: v.body }));
}

/** The credit notes of refunds this child's money was in, oldest first. */
async function notesOf(recordId: string, childKey: string): Promise<CampNote[]> {
  const { data, error } = await supabaseAdmin.from('club_camp_refunds').select('note_body, note_issued_on, parts:club_camp_refund_parts(shares:club_camp_refund_shares(line:club_camp_record_lines(child_key)))')
    .eq('record_id', recordId).not('note_number', 'is', null).order('created_at');
  if (error) throw error;
  const rows = (data ?? []) as unknown as (Parameters<typeof campNoteOf>[0] & { parts: { shares: { line: { child_key: string } | null }[] }[] })[];
  return rows.filter(f => f.parts.some(p => p.shares.some(s => s.line?.child_key === childKey))).flatMap(f => { const n = campNoteOf(f); return n ? [n] : []; });
}

/** One child's receipt as a PDF in the club's look: the newest version, or an earlier one. Null when there is none. */
export async function campReceiptPdf(org: PdfOrg, recordId: string, childKey: string, version?: number): Promise<{ bytes: ArrayBuffer; filename: string } | null> {
  if (!isUuid(childKey)) return null;
  // The credit notes are read beside the versions (one round trip, not two) and used only on the newest version.
  const [versions, notes] = await Promise.all([versionsOf(recordId, childKey), notesOf(recordId, childKey)]);
  const at = version ? versions.findIndex(v => v.version === version) : versions.length - 1;
  const v = versions[at];
  if (!v) return null;
  const latest = at === versions.length - 1;
  return layoutPdf(org, buildCampReceipt(v, versions[at - 1] ?? null, latest ? notes : []), campReceiptFilename(v.body.ref, v.version));
}

export type CampReceiptRow = { childKey: string; child: string; version: number; issuedOn: string; totalCents: number };
/** Every child's newest receipt on a record, in the sign-up's order. */
export async function readCampReceiptRows(recordId: string): Promise<CampReceiptRow[]> {
  const [{ data, error }, lines] = await Promise.all([
    supabaseAdmin.from('club_camp_receipts').select('child_key, version, issued_on, total_cents, child:body->>child').eq('record_id', recordId).order('version', { ascending: false }),
    supabaseAdmin.from('club_camp_record_lines').select('child_key, child_position').eq('record_id', recordId),
  ]);
  if (error) throw error;
  if (lines.error) throw lines.error;
  const place = new Map((lines.data ?? []).map(l => [l.child_key as string, l.child_position as number]));
  const out = new Map<string, CampReceiptRow>();
  for (const r of (data ?? []) as unknown as { child_key: string; version: number; issued_on: string; total_cents: number; child: string | null }[]) {
    if (!out.has(r.child_key)) out.set(r.child_key, { childKey: r.child_key, child: r.child ?? MW.receipts.child, version: r.version, issuedOn: r.issued_on, totalCents: r.total_cents });
  }
  return [...out.values()].sort((a, b) => (place.get(a.childKey) ?? 0) - (place.get(b.childKey) ?? 0));
}

export type CampReceiptsPage = {
  recordId: string; camp: string; ref: string; firstDay: string; lastDay: string; until: string;
  /** The day the clean-up took the rest of the sign-up; null while it is still there. */
  goneOn: string | null; receipts: CampReceiptRow[];
};
/** What a receipts link opens, for this club's this camp. Null: forged, run out, another camp's, or nothing to show. */
export async function readCampReceiptsPage(orgId: string, eventId: string, token: string): Promise<CampReceiptsPage | null> {
  if (!campsOpen()) return null;
  // The record first: its link_version says whether this link is still the newest (a cancelled one is any other's).
  const recordId = idOfSignupToken(token);
  if (!recordId) return null;
  const { data, error } = await supabaseAdmin.from('club_camp_records').select('id, camp_name, ref, camp_starts_on, camp_ends_on, signup_gone_on, link_version')
    .eq('id', recordId).eq('org_id', orgId).eq('event_id', eventId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const link = readCampReceiptsToken(token, Number(data.link_version) || 0);
  if (!link) return null;
  const receipts = await readCampReceiptRows(data.id as string);
  return receipts.length ? {
    recordId: data.id as string, camp: data.camp_name as string, ref: data.ref as string, firstDay: data.camp_starts_on as string, lastDay: data.camp_ends_on as string,
    until: link.until, goneOn: (data.signup_gone_on as string | null) ?? null, receipts,
  } : null;
}

/** Did anyone pay for this camp? Its ended page offers the receipts door only then. */
export async function campHasReceipts(orgId: string, eventId: string): Promise<boolean> {
  if (!campsOpen()) return false;
  const { data } = await supabaseAdmin.from('club_camp_records').select('id, club_camp_receipts!inner(id)').eq('org_id', orgId).eq('event_id', eventId).limit(1);
  return (data?.length ?? 0) > 0;
}

/**
 * "Email me my link" for a camp: to the address typed only, and only if it is on a sign-up or a paid record. While the links work
 * (30 days after the camp) each sign-up's own email goes again; after that each paid record's receipts link, good for 30 days. A camp
 * cancelled early loses its sign-ups 30 days after the cancel, before its links would have stopped: a paid record whose sign-up is
 * already gone gets its receipts link then too.
 */
export async function sendCampLinks(org: Org, event: ClubEvent, email: string, today = tournamentToday()): Promise<void> {
  if (!campsOpen()) return;
  const pattern = likeEscape(email);
  const same = (e: unknown) => typeof e === 'string' && e.trim().toLowerCase() === email;
  const linksWork = signupLinkWorks(event, today);
  if (linksWork) {
    const { data, error } = await supabaseAdmin.from('club_camp_signups').select('id, contact_email').eq('org_id', org.id).eq('event_id', event.id).ilike('contact_email', pattern).order('created_at');
    if (error) throw error;
    for (const s of (data ?? []).filter(x => same(x.contact_email))) await sendCampLinkAgain(org, event, s.id as string);
  }
  let paid = supabaseAdmin.from('club_camp_records').select(`${CAMP_RECORD_COLUMNS}, club_camp_receipts!inner(id)`).eq('org_id', org.id).eq('event_id', event.id)
    .ilike('contact_email', pattern);
  if (linksWork) paid = paid.is('signup_id', null); // one still there was just sent its own link, receipts and all
  const { data, error } = await paid.order('created_at');
  if (error) throw error;
  for (const r of ((data ?? []) as unknown as CampRecord[]).filter(x => same(x.contact_email))) {
    // A new link, and the one sent before stops working (owner ruling 2026-12-21, call 3). Moved on only if nobody moved it first.
    const current = Number(r.link_version) || 0;
    const linkVersion = await nextReceiptsLink(r.id, current);
    if (linkVersion == null) continue;
    const E = MW.email.receiptsLink;
    const went = await sendCampRecordMail(org, { ...r, link_version: linkVersion }, 'club_camp_receipts_link', { subject: E.subject(r.camp_name), heading: E.heading, body: E.body(r.camp_name) });
    // Nothing went: the link the family already has works again, rather than leaving them none (/review 2026-12-23). Only if no
    // later press moved it on.
    if (!went) await backReceiptsLink(r.id, linkVersion, current);
  }
}

/** Undoes `nextReceiptsLink` when its email didn't go, unless another press moved the number on since. */
async function backReceiptsLink(recordId: string, from: number, to: number): Promise<void> {
  const { error } = await supabaseAdmin.from('club_camp_records').update({ link_version: to, updated_at: new Date().toISOString() })
    .eq('id', recordId).eq('link_version', from);
  if (error) console.error('[camp-receipts] the receipts link was not put back after its email failed:', error.message);
}

/** Moves a paid record's receipts link on by one from the number just read (the old link stops working); the new number, or null
 *  when another send moved it first. */
async function nextReceiptsLink(recordId: string, current: number): Promise<number | null> {
  const { data: moved, error: mErr } = await supabaseAdmin.from('club_camp_records').update({ link_version: current + 1, updated_at: new Date().toISOString() })
    .eq('id', recordId).eq('link_version', current).select('link_version');
  if (mErr) throw mErr;
  return moved && moved.length ? current + 1 : null;
}
