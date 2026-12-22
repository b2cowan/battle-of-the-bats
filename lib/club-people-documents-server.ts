import 'server-only';
/**
 * A PERSON'S DOCUMENTS — THE SERVER (Board Ready Stage 3, Session 2; rulings 5, 6, 17, 18; /legal B1, B3, B4). Reads a
 * person's Documents card, records a document (with an optional saved file), changes its dates, deletes its file or the
 * document, and OPENS a file. Every route asks `requirePeople` first; everything is scoped by the org id it is handed and runs
 * service-role (mig 639: RLS on, no policies). The rules (status from dates, Needed for) are lib/club-people-documents.ts.
 *
 * ⚖ THE FILE OPENS ONLY AFTER ITS LINE IS WRITTEN: "no line, no link". The line holds ids only (the person, the document),
 * never a name or the file. The link is a one-hour download link; the bucket has no storage policy (mig 639).
 * ⚖ A saved file is optional, one a document, PDF / JPEG / PNG / Word, 10 MB. No automatic reading of a file, ever.
 * ⚖ Renewing is adding the next document: the earlier one's file goes 30 days later and its dated record stays.
 */
import { randomUUID } from 'node:crypto';
import { supabaseAdmin } from './supabase-admin';
import { writeOrgAudit, writeOrgAuditFirst } from './org-audit';
import { checkDocumentUpload } from './document-upload';
import { formatStoredDate, tournamentToday } from './timezone';
import { PEOPLE_WORDS as W } from './club-people-words';
import { isUuid } from './utils';
import { no, readPeople, readPerson, readStoredPeople, syncPeople, type Actor, type Outcome, type PeopleRead } from './club-people-server';
import { readTypeRules } from './club-document-types-server';
import { NEEDED_BY_GROUPS, expiryFrom, nameKey, roleMatchesKey } from './club-document-types';
import {
  buildDocLines, dueSoonStarts, DUE_SOON_CHOICES, FILE_CLOCKS, MAX_FILE_BYTES, readDay, RENEWAL_FILE_DAYS, STATUS_ORDER, STATUS_WORDS,
  type DocLine, type DocStatus, type DueSoonDays, type FileClock, type HeldDoc,
} from './club-people-documents';
import { PEOPLE_FILE_OPENED_ACTION } from './member-audit';
import type { AgeOrg } from './team-age-group-server';
import { buildPeople, type PersonView } from './club-people-model';
import { fetchAllIn } from './supabase-paging';
import { inPeopleScope, type PeopleScope } from './club-people-scope';

/** The private bucket mig 639 makes (no storage policy; listed in ORG_FILE_BUCKETS). */
export const PEOPLE_FILE_BUCKET = 'club-people-files';

// ── Settings ──────────────────────────────────────────────────────────────────────────────────────

export interface PeopleSettings { dueSoonDays: DueSoonDays; remindersOn: boolean; fileClock: FileClock }

const isDueSoon = (v: unknown): v is DueSoonDays => (DUE_SOON_CHOICES as readonly unknown[]).includes(Number(v));
const isFileClock = (v: unknown): v is FileClock => (FILE_CLOCKS as readonly unknown[]).includes(String(v));
export const DEFAULT_PEOPLE_SETTINGS: PeopleSettings = { dueSoonDays: 60, remindersOn: true, fileClock: '12_months' };

/** The club's People settings; no row reads the defaults (mig 626). */
export async function readPeopleSettings(orgId: string): Promise<PeopleSettings> {
  const { data, error } = await supabaseAdmin.from('club_people_settings').select('due_soon_days, reminders_on, file_clock').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_PEOPLE_SETTINGS;
  return {
    dueSoonDays: isDueSoon(data.due_soon_days) ? (Number(data.due_soon_days) as DueSoonDays) : DEFAULT_PEOPLE_SETTINGS.dueSoonDays,
    remindersOn: data.reminders_on !== false,
    fileClock: isFileClock(data.file_clock) ? (data.file_clock as FileClock) : DEFAULT_PEOPLE_SETTINGS.fileClock,
  };
}

/** Save the club's People settings (a change to one field keeps the others). Returns the settings as now saved. */
export async function savePeopleSettings(actor: Actor, input: { dueSoonDays?: unknown; remindersOn?: unknown; fileClock?: unknown }): Promise<Outcome<PeopleSettings>> {
  const cur = await readPeopleSettings(actor.orgId);
  const next: PeopleSettings = { ...cur };
  if (input.dueSoonDays !== undefined) {
    if (!isDueSoon(input.dueSoonDays)) return no(400, 'bad_setting');
    next.dueSoonDays = Number(input.dueSoonDays) as DueSoonDays;
  }
  if (input.remindersOn !== undefined) {
    if (typeof input.remindersOn !== 'boolean') return no(400, 'bad_setting');
    next.remindersOn = input.remindersOn;
  }
  if (input.fileClock !== undefined) {
    if (!isFileClock(input.fileClock)) return no(400, 'bad_setting');
    next.fileClock = input.fileClock;
  }
  const { error } = await supabaseAdmin.from('club_people_settings').upsert({
    org_id: actor.orgId, due_soon_days: next.dueSoonDays, reminders_on: next.remindersOn, file_clock: next.fileClock,
    updated_by: actor.userId, updated_at: new Date().toISOString(),
  }, { onConflict: 'org_id' });
  if (error) throw error;
  return { ok: true, value: next };
}

// ── The card ──────────────────────────────────────────────────────────────────────────────────────

interface DocRow {
  id: string; helper_id: string; type_id: string; received_on: string; expires_on: string | null;
  recorded_by: string | null; recorded_by_name: string | null; file_path: string | null; superseded_by: string | null;
  file_remove_after: string | null; created_at: string;
}
const DOC_COLUMNS = 'id, helper_id, type_id, received_on, expires_on, recorded_by, recorded_by_name, file_path, superseded_by, file_remove_after, created_at';

/** One document as the page reads it. No file name, size or path: the page needs only whether a file is saved. */
export interface DocumentView {
  id: string;
  typeId: string;
  typeName: string;
  receivedOn: string;
  expiresOn: string | null;
  status: Exclude<DocStatus, 'missing'>;
  hasFile: boolean;
  recordedBy: string | null;
  /** The day it was recorded. */
  recordedOn: string;
  /** The person recorded it themselves (ruling 17: "Themselves"). */
  themselves: boolean;
  /** When a renewed document's file goes (30 days after the renewal), or null. */
  fileRemoveAfter: string | null;
}

export interface DocumentLine {
  typeId: string;
  typeName: string;
  neededFor: string[];
  status: DocStatus;
  doc: DocumentView | null;
}

export interface PersonDocumentsRead {
  settings: PeopleSettings;
  today: string;
  lines: DocumentLine[];
  /** Earlier copies of a renewed document: dated lines, newest first. */
  earlier: DocumentView[];
  /** The types a document can be added for (not retired), with the length each gives. */
  addable: { id: string; name: string; lastsMonths: number | null }[];
  /** This member may open saved files. */
  canOpenFiles: boolean;
}

export async function readPersonDocuments(org: AgeOrg, personId: string, canOpenFiles: boolean): Promise<PersonDocumentsRead | null> {
  const read = await readPerson(org, personId);
  if (!read) return null;
  const person = read.person;
  const ids = [person.id, ...person.joined.map(j => j.id)];
  const [types, settings, docsRes] = await Promise.all([
    readTypeRules(org.id),
    readPeopleSettings(org.id),
    supabaseAdmin.from('club_helper_documents').select(DOC_COLUMNS).eq('org_id', org.id).in('helper_id', ids),
  ]);
  if (docsRes.error) throw docsRes.error;
  const rows = (docsRes.data ?? []) as DocRow[];
  const typeName = new Map(types.map(t => [t.id, t.name]));
  const today = tournamentToday(new Date());
  const held: (HeldDoc & { row: DocRow })[] = rows.map(r => ({
    id: r.id, typeId: r.type_id, receivedOn: r.received_on, expiresOn: r.expires_on, supersededBy: r.superseded_by, createdAt: r.created_at, row: r,
  }));
  const { lines, earlier } = buildDocLines({
    roles: person.roles.map(r => ({ source: r.source, seat: r.seat, roleNameId: r.roleNameId, live: r.live, label: r.label })),
    live: person.live, types, docs: held, today, dueSoonDays: settings.dueSoonDays,
  });
  const view = (d: HeldDoc & { row: DocRow }, status: Exclude<DocStatus, 'missing'>): DocumentView => ({
    id: d.id, typeId: d.typeId, typeName: typeName.get(d.typeId) ?? '', receivedOn: d.receivedOn, expiresOn: d.expiresOn, status,
    hasFile: !!d.row.file_path, recordedBy: d.row.recorded_by_name, recordedOn: d.row.created_at.slice(0, 10),
    themselves: !!d.row.recorded_by && d.row.recorded_by === person.userId, fileRemoveAfter: d.row.file_remove_after,
  });
  const statusOf = new Map<string, Exclude<DocStatus, 'missing'>>();
  for (const l of lines) if (l.doc) statusOf.set(l.doc.id, l.status as Exclude<DocStatus, 'missing'>);
  return {
    settings, today, canOpenFiles,
    lines: lines.map(l => ({
      typeId: l.type.id, typeName: l.type.name, neededFor: l.neededFor, status: l.status,
      doc: l.doc ? view(l.doc, statusOf.get(l.doc.id) ?? 'ok') : null,
    })),
    earlier: earlier.map(d => view(d, 'ok')),
    addable: types.filter(t => !t.retired).map(t => ({ id: t.id, name: t.name, lastsMonths: t.lastsMonths })),
  };
}

// ── Writes ────────────────────────────────────────────────────────────────────────────────────────

export interface NewDocument {
  typeId: string;
  receivedOn: string;
  /** undefined = from the type's length; null = never; a day = that day. */
  expiresOn?: string | null;
  file?: { bytes: Uint8Array; name: string } | null;
}

/** The person at the root of a join, and the ids of every row joined into them (their documents sit under any of those). */
async function rootOf(orgId: string, personId: string, org: AgeOrg): Promise<{ id: string; userId: string | null; ids: string[] } | null> {
  const read = await readPerson(org, personId);
  return read && orgId ? { id: read.person.id, userId: read.person.userId, ids: [read.person.id, ...read.person.joined.map(j => j.id)] } : null;
}

/** Record a document, with its file if one came. A person who already holds a current one of this type is RENEWING it. */
export async function addDocument(org: AgeOrg, actor: Actor, personId: string, input: NewDocument): Promise<Outcome<{ documentId: string; renewed: boolean }>> {
  if (!isUuid(personId)) return no(404, 'gone');
  if (!isUuid(input.typeId)) return no(404, 'type_gone');
  const person = await rootOf(actor.orgId, personId, org);
  if (!person) return no(404, 'gone');
  const types = await readTypeRules(actor.orgId);
  const type = types.find(t => t.id === input.typeId);
  if (!type) return no(404, 'type_gone');
  if (type.retired) return no(409, 'retired');
  const received = readDay(input.receivedOn);
  if (!received) return no(400, 'bad_received');
  let expires: string | null;
  if (input.expiresOn === undefined) expires = expiryFrom(received, type.lastsMonths);
  else if (input.expiresOn === null) expires = null;
  else {
    expires = readDay(input.expiresOn);
    if (!expires) return no(400, 'bad_expires');
  }
  if (expires && expires < received) return no(400, 'expires_before');

  const id = randomUUID();
  let file: { path: string; name: string; size: number; type: string } | null = null;
  if (input.file) {
    if (input.file.bytes.byteLength > MAX_FILE_BYTES) return no(413, 'file_big');
    const checked = checkDocumentUpload(input.file.bytes, input.file.name);
    if (!checked) return no(400, 'file_type');
    file = { path: `${actor.orgId}/${person.id}/${id}/${randomUUID()}-${checked.storedName}`, name: checked.displayName, size: input.file.bytes.byteLength, type: checked.contentType };
    const { error: upErr } = await supabaseAdmin.storage.from(PEOPLE_FILE_BUCKET).upload(file.path, input.file.bytes, { contentType: checked.contentType, upsert: false });
    if (upErr) throw upErr;
  }
  // The person's current copies of this type, under their own row or any row joined into them (the card reads all of them).
  const { data: current, error: earlyErr } = await supabaseAdmin.from('club_helper_documents').select('id, file_path, received_on, created_at')
    .eq('org_id', actor.orgId).in('helper_id', person.ids).eq('type_id', type.id).is('superseded_by', null);
  if (earlyErr) { await dropObject(file?.path); throw earlyErr; }
  // A copy RECEIVED LATER than this one stays current: this is an older paper being filed late, so it becomes an earlier copy
  // itself (a backfill must never push aside, or put on the 30-day file clock, a newer document that is still good).
  const newer = (current ?? []).filter(c => String(c.received_on) > received)
    .sort((a, b) => String(b.received_on).localeCompare(String(a.received_on)) || String(b.created_at).localeCompare(String(a.created_at)))[0] ?? null;
  const earlier = newer ? [] : current ?? [];
  const removeAfter = new Date(Date.now() + RENEWAL_FILE_DAYS * 86_400_000).toISOString();

  const { error } = await supabaseAdmin.from('club_helper_documents').insert({
    id, org_id: actor.orgId, helper_id: person.id, type_id: type.id, received_on: received, expires_on: expires,
    recorded_by: actor.userId, recorded_by_name: actor.name.slice(0, 120),
    file_path: file?.path ?? null, file_name: file?.name ?? null, file_size: file?.size ?? null, file_type: file?.type ?? null,
    ...(newer ? { superseded_by: newer.id, file_remove_after: file ? removeAfter : null } : {}),
  });
  if (error) { await dropObject(file?.path); throw error; }

  // Renewing: the earlier copy points at this one and its file goes 30 days on; its dates stay (ruling 6).
  for (const e of earlier) {
    const { error: supErr } = await supabaseAdmin.from('club_helper_documents')
      .update({ superseded_by: id, file_remove_after: e.file_path ? removeAfter : null, updated_at: new Date().toISOString() })
      .eq('org_id', actor.orgId).eq('id', e.id);
    if (supErr) {
      // Taking the new one back makes the earlier ones current again (the foreign key clears); their file clocks come off too.
      await supabaseAdmin.from('club_helper_documents').delete().eq('org_id', actor.orgId).eq('id', id);
      await supabaseAdmin.from('club_helper_documents').update({ file_remove_after: null }).eq('org_id', actor.orgId).in('id', earlier.map(x => x.id));
      throw supErr;
    }
  }
  if (file) await writeOrgAudit(actor.orgId, actor.userId, person.id, 'people_file_added', { documentId: id });
  return { ok: true, value: { documentId: id, renewed: earlier.length > 0 } };
}

async function dropObject(path: string | undefined) {
  if (!path) return;
  await supabaseAdmin.storage.from(PEOPLE_FILE_BUCKET).remove([path]).catch(() => undefined);
}

/** Exported for the routes' scope check: a document belongs to the person (`helper_id`), and a level head reaches only theirs. */
export async function readDoc(orgId: string, documentId: string): Promise<{ id: string; helper_id: string; received_on: string; expires_on: string | null; file_path: string | null; file_name: string | null } | null> {
  if (!isUuid(documentId)) return null;
  const { data, error } = await supabaseAdmin.from('club_helper_documents').select('id, helper_id, received_on, expires_on, file_path, file_name')
    .eq('org_id', orgId).eq('id', documentId).maybeSingle();
  if (error) throw error;
  return data as { id: string; helper_id: string; received_on: string; expires_on: string | null; file_path: string | null; file_name: string | null } | null;
}

/** Change a document's dates (saves as it goes). Expires is a day, or null for never. */
export async function updateDocumentDates(actor: Actor, documentId: string, input: { receivedOn?: unknown; expiresOn?: unknown }): Promise<Outcome<null>> {
  const cur = await readDoc(actor.orgId, documentId);
  if (!cur) return no(404, 'doc_gone');
  const patch: Record<string, unknown> = {};
  let received = cur.received_on;
  let expires = cur.expires_on;
  if ('receivedOn' in input) {
    const d = readDay(input.receivedOn);
    if (!d) return no(400, 'bad_received');
    received = d; patch.received_on = d;
  }
  if ('expiresOn' in input) {
    if (input.expiresOn === null) expires = null;
    else {
      const d = readDay(input.expiresOn);
      if (!d) return no(400, 'bad_expires');
      expires = d;
    }
    patch.expires_on = expires;
  }
  if (Object.keys(patch).length === 0) return { ok: true, value: null };
  if (expires && expires < received) return no(400, 'expires_before');
  const { error } = await supabaseAdmin.from('club_helper_documents').update({ ...patch, updated_at: new Date().toISOString() })
    .eq('org_id', actor.orgId).eq('id', documentId);
  if (error) throw error;
  if ('expiresOn' in input && expires !== cur.expires_on) await resetReminders(actor.orgId, documentId, expires);
  return { ok: true, value: null };
}

/** A corrected expiry is a new date to remind about: the reminders already claimed go, and a milestone the new date has
 *  already reached is claimed unsent, as when a document is recorded (nothing for a milestone already passed). */
async function resetReminders(orgId: string, documentId: string, expires: string | null): Promise<void> {
  const { error } = await supabaseAdmin.from('club_helper_reminders').delete().eq('org_id', orgId).eq('document_id', documentId);
  if (error) throw error;
  if (!expires) return;
  const today = tournamentToday(new Date());
  const { dueSoonDays } = await readPeopleSettings(orgId);
  const passed = [
    ...(today >= dueSoonStarts(expires, dueSoonDays) ? ['soon'] : []),
    ...(today >= expires ? ['expiry'] : []),
  ];
  if (passed.length === 0) return;
  const { error: claimErr } = await supabaseAdmin.from('club_helper_reminders')
    .upsert(passed.map(milestone => ({ org_id: orgId, document_id: documentId, milestone })), { onConflict: 'document_id,milestone', ignoreDuplicates: true });
  if (claimErr) throw claimErr;
}

/** Delete a document's saved file and keep its record ("You can delete it yourself at any time"). */
export async function deleteDocumentFile(actor: Actor, documentId: string, canOpenFiles: boolean): Promise<Outcome<{ failed: number }>> {
  const cur = await readDoc(actor.orgId, documentId);
  if (!cur) return no(404, 'doc_gone');
  if (!cur.file_path) return { ok: true, value: { failed: 0 } };
  // A saved file is destroyed only by someone who may open saved files (walk §675 call 5, widened 2026-12-15).
  if (!canOpenFiles) return no(403, 'no_files');
  const { error } = await supabaseAdmin.from('club_helper_documents')
    .update({ file_path: null, file_name: null, file_size: null, file_type: null, file_remove_after: null, updated_at: new Date().toISOString() })
    .eq('org_id', actor.orgId).eq('id', documentId);
  if (error) throw error;
  await writeOrgAudit(actor.orgId, actor.userId, cur.helper_id, 'people_file_deleted', { documentId });
  return { ok: true, value: await drainFileRemovals(actor.orgId) };
}

/** Delete a document (and its file). An earlier copy it renewed becomes the current one again (the foreign key clears). */
export async function deleteDocument(actor: Actor, documentId: string, canOpenFiles: boolean): Promise<Outcome<{ failed: number }>> {
  const cur = await readDoc(actor.orgId, documentId);
  if (!cur) return no(404, 'doc_gone');
  // A document that holds a file takes the file with it, so it needs the same switch; one with no file is People's alone.
  if (cur.file_path && !canOpenFiles) return no(403, 'no_files');
  // The copies this one renewed: they are current again once it goes, so the file clock the renewal put on them comes off too.
  const { data: renewed, error: renewedErr } = await supabaseAdmin.from('club_helper_documents').select('id')
    .eq('org_id', actor.orgId).eq('superseded_by', documentId);
  if (renewedErr) throw renewedErr;
  const { error } = await supabaseAdmin.from('club_helper_documents').delete().eq('org_id', actor.orgId).eq('id', documentId);
  if (error) throw error;
  if (renewed?.length) {
    const { error: clockErr } = await supabaseAdmin.from('club_helper_documents').update({ file_remove_after: null, updated_at: new Date().toISOString() })
      .eq('org_id', actor.orgId).in('id', renewed.map(r => r.id));
    if (clockErr) throw clockErr;
  }
  if (cur.file_path) await writeOrgAudit(actor.orgId, actor.userId, cur.helper_id, 'people_file_deleted', { documentId });
  return { ok: true, value: await drainFileRemovals(actor.orgId) };
}

/**
 * The one door to a saved file: a one-hour DOWNLOAD link, made only after the open is written on the owner's Audit log
 * ('unrecorded' when it can't be, and no link). Null when the document is not this club's or holds no file.
 */
export async function openDocumentFile(actor: Actor, documentId: string): Promise<string | 'unrecorded' | null> {
  const cur = await readDoc(actor.orgId, documentId);
  if (!cur || !cur.file_path) return null;
  if (!(await writeOrgAuditFirst(actor.orgId, actor.userId, cur.helper_id, PEOPLE_FILE_OPENED_ACTION, { documentId }))) return 'unrecorded';
  const { data, error } = await supabaseAdmin.storage.from(PEOPLE_FILE_BUCKET).createSignedUrl(cur.file_path, 3600, { download: cur.file_name ?? true });
  if (error || !data?.signedUrl) throw error ?? new Error('people-files: no signed link');
  return data.signedUrl;
}

// ── The removal queue ─────────────────────────────────────────────────────────────────────────────

/**
 * Delete every queued file of a club from storage, then its queue line. A removal that fails keeps its line (the next round,
 * or the sweep, tries again) and is COUNTED, never swallowed: the caller says it ("1 file couldn't be removed").
 */
export async function drainFileRemovals(orgId: string, limit = 200): Promise<{ failed: number }> {
  const { data, error } = await supabaseAdmin.from('club_helper_file_removals').select('path').eq('org_id', orgId).order('created_at').limit(limit);
  if (error) return { failed: 1 };
  const paths = (data ?? []).map(r => String(r.path));
  if (paths.length === 0) return { failed: 0 };
  const { error: rmErr } = await supabaseAdmin.storage.from(PEOPLE_FILE_BUCKET).remove(paths);
  if (rmErr) return { failed: paths.length };
  const { error: delErr } = await supabaseAdmin.from('club_helper_file_removals').delete().eq('org_id', orgId).in('path', paths);
  return { failed: delErr ? paths.length : 0 };
}


// ── The Documents tab: who is Missing, Expired, Due soon, Up to date (ruling 8) ───────────────────

export interface DocumentsTabRow {
  /** personId + typeId, the row's own key. */
  key: string;
  personId: string;
  person: string;
  /** A person under 18: nothing is sent to them, so nobody chases this document (mig 670). */
  nobodyToRemind: boolean;
  typeId: string;
  typeName: string;
  status: DocStatus;
  expiresOn: string | null;
  receivedOn: string | null;
  /** The roles that need it ("Head coach, Volunteer"); the person's first live role when they hold it without needing it. */
  role: string;
  /** The Needed by groups the person's live roles fall in (the Document types keys), for the Group pill. */
  groups: string[];
  /** A live role needs it (false: held, but nothing they do now asks for it). */
  needed: boolean;
}
export interface DocumentsTabRead {
  today: string; dueSoonDays: number; hasTypes: boolean; rows: DocumentsTabRow[];
  /** The club's own role names, so the Group pill can name a "name:" key. */
  roleNames: { id: string; name: string }[];
  /** Session 3: the club's reminders switch, whether it has a contact to reply to (no contact = no reminder goes, and the tab
   *  says so), and the latest "Email everyone who needs a document" (when, by whom, how many: never its subject). */
  remindersOn: boolean;
  hasContact?: boolean;
  /** Walk §675 call 1: whether THIS viewer's Communications switch is on; off, the "Email everyone" door gives way to a line. */
  communicationsOn?: boolean;
  lastSent?: { at: string; by: string | null; reached: number } | null;
}

/**
 * One row per (person who is helping now) × (type they hold a current document of or need), worst status first. A person
 * not helping now has no row: nothing is Missing for them, and the tab is the club's to-do list (never a file or an address).
 */
/**
 * Everyone helping now, each with their Documents lines (the same lines their card draws): the one read behind the Documents
 * tab and People's "Email everyone who needs a document" (Session 3), so the list and the email never disagree on who needs
 * what.
 */
export async function readLiveDocLines(org: AgeOrg, read: 'tab' | 'stored' | 'synced' = 'tab', scope: PeopleScope | null = null) {
  // ⚖ A member limited to some levels reads THEIR LEVELS' coaches only, decided HERE for the Documents tab AND the reminder
  // email (both read through this one function): Club seats Stage 3, ruling 2 (owner 2026-12-21; /legal MUST 1).
  // 'tab': the whole People read (the Documents tab names role groups); 'stored': the rows as stored, writing nothing (the email
  // window's counts and preview, opened from a tab that has just synced); 'synced': brought up to date, without the tab's extras
  // (the email's send, whose recount then sees any role that changed).
  const peopleRead = read === 'tab' ? readPeople(org)
    : read === 'stored' ? readStoredPeople(org.id).then(people => ({ people, roleNames: [] as PeopleRead['roleNames'] }))
    : syncPeople(org.id).then(({ helpers, roles }) => ({ people: buildPeople(helpers, roles), roleNames: [] as PeopleRead['roleNames'] }));
  const [{ people, roleNames }, types, settings] = await Promise.all([peopleRead, readTypeRules(org.id), readPeopleSettings(org.id)]);
  const today = tournamentToday(new Date());
  const live = people.filter(p => p.live && inPeopleScope(scope, p.id));
  const base = { today, settings, types, roleNames };
  if (live.length === 0 || types.length === 0) return { ...base, people: [] as { person: PersonView; lines: DocLine[] }[] };
  const rootOfId = new Map<string, string>();
  for (const p of live) { rootOfId.set(p.id, p.id); for (const j of p.joined) rootOfId.set(j.id, p.id); }
  const data = await fetchAllIn<DocRow>([...rootOfId.keys()], (ids, a, b) => supabaseAdmin.from('club_helper_documents')
    .select(DOC_COLUMNS).eq('org_id', org.id).in('helper_id', ids).order('id').range(a, b));
  const byPerson = new Map<string, (HeldDoc & { row: DocRow })[]>();
  for (const r of data) {
    const root = rootOfId.get(r.helper_id);
    if (!root) continue;
    const list = byPerson.get(root) ?? [];
    list.push({ id: r.id, typeId: r.type_id, receivedOn: r.received_on, expiresOn: r.expires_on, supersededBy: r.superseded_by, createdAt: r.created_at, row: r });
    byPerson.set(root, list);
  }
  return {
    ...base,
    people: live.map(person => ({
      person,
      lines: buildDocLines({
        roles: person.roles, live: true, types, docs: byPerson.get(person.id) ?? [], today, dueSoonDays: settings.dueSoonDays,
      }).lines as DocLine[],
    })),
  };
}

export async function readDocumentsTab(org: AgeOrg, scope: PeopleScope | null = null): Promise<DocumentsTabRead> {
  const { today, settings, types, roleNames, people } = await readLiveDocLines(org, 'tab', scope);
  const out: DocumentsTabRead = {
    today, dueSoonDays: settings.dueSoonDays, hasTypes: types.some(t => !t.retired), rows: [], roleNames: roleNames.map(r => ({ id: r.id, name: r.name })),
    remindersOn: settings.remindersOn,
  };
  const groupKeys = [...NEEDED_BY_GROUPS as readonly string[], ...roleNames.map(r => nameKey(r.id))];
  for (const { person: p, lines } of people) {
    const firstRole = p.roles.find(r => r.live)?.label ?? '';
    const liveRoles = p.roles.filter(r => r.live);
    const groups = groupKeys.filter(k => liveRoles.some(r => roleMatchesKey(r, k)));
    for (const l of lines) {
      out.rows.push({
        key: `${p.id}:${l.type.id}`, personId: p.id, person: p.name, nobodyToRemind: p.under18, typeId: l.type.id, typeName: l.type.name, status: l.status,
        expiresOn: l.doc?.expiresOn ?? null, receivedOn: l.doc?.receivedOn ?? null, role: l.neededFor.length ? l.neededFor.join(', ') : firstRole,
        groups, needed: l.neededFor.length > 0,
      });
    }
  }
  out.rows.sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
    || (a.expiresOn ?? '').localeCompare(b.expiresOn ?? '') || a.person.localeCompare(b.person) || a.typeName.localeCompare(b.typeName));
  return out;
}

/** Record that the missing-documents list was exported, BEFORE the file is made (no line, no file). Ids and a count only. */
export async function recordDocumentsExport(actor: Actor, rows: number, scope: PeopleScope | null = null): Promise<boolean> {
  // A level head's file is built from their levels' coaches only (the tab it reads is narrowed on the server); the line says so.
  return writeOrgAuditFirst(actor.orgId, actor.userId, null, 'people_exported', scope ? { rows, scope: 'levels', people: scope.helperIds.size } : { rows });
}

// ── Delete a person; what the club holds about them ───────────────────────────────────────────────

/** Where each of a person's live roles ends, for the refusal: "Head coach (ends in Rep teams)". Empty when none is live. */
export async function liveRoleEnds(org: AgeOrg, personId: string): Promise<{ name: string; ends: string[] } | null> {
  const read = await readPerson(org, personId);
  if (!read) return null;
  const where = (r: { where: string }) => (r.where === 'member' ? W.where.member : r.where === 'rep' ? W.where.rep : r.where === 'league' ? W.where.league : '');
  const ends = read.person.roles.filter(r => r.live).map(r => {
    const w = where(r);
    const label = r.title && r.title.trim().toLowerCase() !== r.label.trim().toLowerCase() ? `${r.title}, ${r.label}` : r.label;
    return w ? W.person.endsIn(label, w) : W.person.endsHere(label);
  });
  return { name: read.person.name, ends };
}

/**
 * Delete a person and every file the club holds for them (ruling 9). Refused while a role is live. The Audit log line is
 * written FIRST (no line, no delete); the record goes (documents with it, the trigger queueing each file); the queue is then
 * drained, and any file that would not go is COUNTED and said, never swallowed.
 */
export async function deletePerson(org: AgeOrg, actor: Actor, personId: string): Promise<Outcome<{ failed: number }>> {
  if (!isUuid(personId)) return no(404, 'gone');
  const read = await readPerson(org, personId);
  if (!read) return no(404, 'gone');
  if (read.person.roles.some(r => r.live)) return no(409, 'live_role');
  const ids = [read.person.id, ...read.person.joined.map(j => j.id)];
  const { count, error: cErr } = await supabaseAdmin.from('club_helper_documents').select('id', { count: 'exact', head: true }).eq('org_id', actor.orgId).in('helper_id', ids);
  if (cErr) throw cErr;
  if (!(await writeOrgAuditFirst(actor.orgId, actor.userId, read.person.id, 'people_deleted', { documents: count ?? 0 }))) return no(503, 'unrecorded');
  // Their name comes off the club's record of its emails about documents too (the policy's "deletes their record", /legal
  // re-check 2026-12-14): the record keeps a nameless line, so its counts stay true.
  const { error: sErr } = await supabaseAdmin.from('club_group_email_recipients').update({ name: null, line: null })
    .eq('org_id', actor.orgId).in('helper_id', ids);
  if (sErr) throw sErr;
  const { error } = await supabaseAdmin.from('club_helpers').delete().eq('org_id', actor.orgId).in('id', ids);
  if (error) throw error;
  return { ok: true, value: await drainFileRemovals(actor.orgId) };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * "What the club holds about {name}": one printable page (HTML), the record, its roles and every document with its dates and
 * who recorded it. Never a file or a file name. The Audit log line is written first; null = no such person, 'unrecorded' = the
 * line couldn't be written, so no page.
 */
export async function personHeldPage(org: AgeOrg, orgName: string, actor: Actor, personId: string): Promise<string | 'unrecorded' | null> {
  const read = await readPerson(org, personId);
  if (!read) return null;
  const person = read.person;
  const docs = await readPersonDocuments(org, personId, false);
  if (!docs) return null;
  if (!(await writeOrgAuditFirst(actor.orgId, actor.userId, person.id, 'people_exported', { person: true }))) return 'unrecorded';
  const D = W.docs;
  const day = (d: string | null) => (d ? formatStoredDate(d) : D.never);
  const roleRows = person.roles.map(r => `<tr><td>${esc(r.title ? `${r.title}, ${r.label}` : r.label)}</td><td>${esc(r.team ?? '')}</td><td>${esc(r.season ?? '')}</td><td>${esc(formatStoredDate(r.startedAt))}</td><td>${esc(r.endedAt ? formatStoredDate(r.endedAt) : W.current)}</td></tr>`).join('');
  const docRow = (d: { typeName: string; receivedOn: string; expiresOn: string | null; recordedBy: string | null; recordedOn: string; hasFile: boolean }, status: string) =>
    `<tr><td>${esc(d.typeName)}</td><td>${esc(status)}</td><td>${esc(formatStoredDate(d.receivedOn))}</td><td>${esc(day(d.expiresOn))}</td><td>${esc(d.recordedBy ?? '')}${d.recordedBy ? ', ' : ''}${esc(formatStoredDate(d.recordedOn))}</td><td>${d.hasFile ? D.fileSaved : D.fileNone}</td></tr>`;
  const docRows = [
    ...docs.lines.filter(l => l.doc).map(l => docRow(l.doc!, STATUS_WORDS[l.status])),
    ...docs.earlier.map(d => docRow(d, W.board.earlierWord)),
  ].join('');
  const gone = person.live ? '' : person.notHelpingSince ? W.person.notHelpingSince(person.notHelpingSince) : W.list.notHelping;
  // dot-join-ok: the printed sheet’s quiet caption under the name: the address and, for someone no longer helping, since when (two items)
  const address = person.email || (person.parentEmail ? `Parent: ${person.parentEmail}` : '');
  const caption = gone ? `${address} · ${gone}` : address;
  const missing = docs.lines.filter(l => !l.doc).map(l => `<li>${esc(l.typeName)}</li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(W.person.held(person.name))}</title>
<style>body{font:15px/1.45 system-ui,sans-serif;color:#111;max-width:860px;margin:32px auto;padding:0 20px}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 8px}p{margin:4px 0}.q{color:#555}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #ddd;vertical-align:top}th{font-weight:600;border-bottom:2px solid #999}@media print{body{margin:0}}</style></head><body>
<h1>${esc(W.person.held(person.name))}</h1>
<p class="q">${esc(orgName)}, ${esc(formatStoredDate(docs.today))}</p>
<p>${esc(caption)}</p>
<h2>${esc(W.person.roles)}</h2>
<table><thead><tr><th>${esc(W.person.colRole)}</th><th>${esc(W.person.colTeam)}</th><th>${esc(W.person.colSeason)}</th><th>Started</th><th>${esc(W.person.colEnded)}</th></tr></thead><tbody>${roleRows}</tbody></table>
<h2>${esc(D.title)}</h2>
${docRows ? `<table><thead><tr><th>${esc(D.colDocument)}</th><th>${esc(D.colStatus)}</th><th>${esc(D.colReceived)}</th><th>${esc(D.colExpires)}</th><th>${esc(D.colRecordedBy)}</th><th>${esc(D.colFile)}</th></tr></thead><tbody>${docRows}</tbody></table>` : `<p>${esc(W.board.heldNoDocs)}</p>`}
${missing ? `<h2>${esc(STATUS_WORDS.missing)}</h2><ul>${missing}</ul>` : ''}
<p class="q" style="margin-top:28px">${esc(W.board.heldFoot)}</p>
</body></html>`;
}
