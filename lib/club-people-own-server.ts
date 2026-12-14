import 'server-only';
/**
 * "YOUR DOCUMENTS" — A SIGNED-IN PERSON'S OWN VIEW (Board Ready Stage 3, Session 3; ruling 12; drawing tab 8A; /legal "Your
 * documents": signed-in only, a person sees only their own, read-only). For every club whose plan carries People and that lists
 * this account (on the person's row or a row joined into it): what the club keeps or needs, its status and dates, and Open for
 * their own saved file — written on the club's Audit log FIRST, exactly like any open ("no line, no link"). Renewing is replying
 * to the club; there is no upload here (the upload alternative was drawn and not chosen).
 *
 * Reads the stored rows only (no sync): a person's own page never writes the club's People.
 */
import { supabaseAdmin } from './supabase-admin';
import { effectiveOrgFacts } from './entitlement-grants';
import { DOOR_COLUMNS, type DoorRow } from './free-time';
import { hasModuleEntitlement, isTournamentOnlyWorkspace } from './module-entitlements';
import { clubPublicContact } from './club-email-context';
import { readStoredPeople } from './club-people-server';
import { readTypeRules } from './club-document-types-server';
import { openDocumentFile, readPeopleSettings } from './club-people-documents-server';
import { buildDocLines, heldFromRow, type DocStatus } from './club-people-documents';
import type { PersonView } from './club-people-model';
import { tournamentToday } from './timezone';
import { isUuid } from './utils';

/** The clubs among these whose plan carries People today (free time counted), not tournament-only, not a preview. */
export async function peopleClubs(orgIds: readonly string[]): Promise<Map<string, { name: string }>> {
  const out = new Map<string, { name: string }>();
  if (orgIds.length === 0) return out;
  const { data, error } = await supabaseAdmin.from('organizations').select(`${DOOR_COLUMNS}, name`).in('id', [...new Set(orgIds)]);
  if (error) throw error;
  const rows = (data ?? []) as (DoorRow & { name: string })[];
  const facts = await effectiveOrgFacts(rows);
  for (const r of rows) {
    const f = facts.get(r.id);
    if (!f || r.is_preview) continue;
    const ent = { planId: f.planId, subscriptionStatus: f.subscriptionStatus, enabledAddons: f.enabledAddons };
    if (!isTournamentOnlyWorkspace(ent) && hasModuleEntitlement(ent, 'module_people')) out.set(r.id, { name: r.name });
  }
  return out;
}

/** This account's own People rows, by club. */
async function myRows(userId: string): Promise<Map<string, Set<string>>> {
  const { data, error } = await supabaseAdmin.from('club_helpers').select('id, org_id').eq('user_id', userId);
  if (error) throw error;
  const out = new Map<string, Set<string>>();
  for (const r of data ?? []) out.set(String(r.org_id), (out.get(String(r.org_id)) ?? new Set()).add(String(r.id)));
  return out;
}

/** The person a club lists this account as: the row holding the account, or the row it was joined into. A person whose
 *  rows hold ANOTHER account too (a Join of two people who each sign in, made by mistake) is nobody's here: one account
 *  never reads, or opens, a document recorded under someone else's. */
async function personOf(orgId: string, userId: string, mine: ReadonlySet<string>): Promise<PersonView | null> {
  const person = (await readStoredPeople(orgId)).find(p => mine.has(p.id) || p.joined.some(j => mine.has(j.id))) ?? null;
  if (!person || person.joined.length === 0) return person;
  const { data, error } = await supabaseAdmin.from('club_helpers').select('user_id').eq('org_id', orgId)
    .in('id', [person.id, ...person.joined.map(j => j.id)]).not('user_id', 'is', null);
  if (error) throw error;
  return (data ?? []).every(r => String(r.user_id) === userId) ? person : null;
}

/** Does this account get the "Your documents" row? Some club with People lists it. */
export async function hasOwnDocuments(userId: string): Promise<boolean> {
  const rows = await myRows(userId);
  return rows.size > 0 && (await peopleClubs([...rows.keys()])).size > 0;
}

export interface OwnLine { documentId: string | null; typeName: string; status: DocStatus; expiresOn: string | null; hasFile: boolean }
export interface OwnClub { orgId: string; club: string; contact: string | null; lines: OwnLine[] }

export async function readOwnDocuments(userId: string): Promise<OwnClub[]> {
  const rows = await myRows(userId);
  const clubs = await peopleClubs([...rows.keys()]);
  const today = tournamentToday(new Date());
  // Each club on its own read, together (a person helps at one or two).
  const read = await Promise.all([...clubs].map(async ([orgId, { name }]): Promise<OwnClub | null> => {
    const person = await personOf(orgId, userId, rows.get(orgId) ?? new Set());
    if (!person) return null;
    const ids = [person.id, ...person.joined.map(j => j.id)];
    const [types, settings, contact, docsRes] = await Promise.all([
      readTypeRules(orgId), readPeopleSettings(orgId), clubPublicContact(orgId),
      supabaseAdmin.from('club_helper_documents').select('id, type_id, received_on, expires_on, superseded_by, created_at, file_path').eq('org_id', orgId).in('helper_id', ids),
    ]);
    if (docsRes.error) throw docsRes.error;
    const hasFile = new Set((docsRes.data ?? []).filter(d => !!d.file_path).map(d => String(d.id)));
    const { lines } = buildDocLines({
      roles: person.roles, live: person.live, types, docs: (docsRes.data ?? []).map(heldFromRow), today, dueSoonDays: settings.dueSoonDays,
    });
    return {
      orgId, club: name, contact,
      lines: lines.map(l => ({ documentId: l.doc?.id ?? null, typeName: l.type.name, status: l.status, expiresOn: l.doc?.expiresOn ?? null, hasFile: !!l.doc && hasFile.has(l.doc.id) })),
    };
  }));
  return read.filter((c): c is OwnClub => !!c).sort((a, b) => a.club.localeCompare(b.club));
}

/**
 * Open this account's OWN saved file: only a document under the person this account is (their row or one joined into it), at
 * a club with People. The open goes through the one door every open uses (`openDocumentFile`: written first, one-hour link).
 * null = not theirs, or no file; 'unrecorded' = the Audit log couldn't write it, so no link.
 */
export async function openOwnDocumentFile(userId: string, documentId: string): Promise<string | 'unrecorded' | null> {
  if (!isUuid(documentId)) return null;
  const { data: doc, error } = await supabaseAdmin.from('club_helper_documents').select('org_id, helper_id').eq('id', documentId).maybeSingle();
  if (error) throw error;
  if (!doc) return null;
  const orgId = String(doc.org_id);
  const mine = (await myRows(userId)).get(orgId);
  if (!mine || !(await peopleClubs([orgId])).has(orgId)) return null;
  const person = await personOf(orgId, userId, mine);
  if (!person) return null;
  const theirs = person.id === doc.helper_id || person.joined.some(j => j.id === doc.helper_id);
  if (!theirs) return null;
  return openDocumentFile({ orgId, userId, name: person.name }, documentId);
}
