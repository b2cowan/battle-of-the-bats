import 'server-only';
/**
 * DOCUMENT TYPES — THE SERVER (Board Ready Stage 3, Session 2; rulings 4 and 5). Reads and writes the club's own document
 * types (mig 639). Every route asks `requirePeople` first; everything is scoped by the org id it is handed and runs
 * service-role (RLS on, no policies). The rules (who needs a type, what a change did, the expiry) are lib/club-document-types.ts.
 *
 * A type is never deleted: Retire stops it being needed and keeps every document held (`type_id` is RESTRICT). A retired type
 * can be used again (the flexible default: a club that retired one by mistake is not stuck).
 */
import { supabaseAdmin } from './supabase-admin';
import { no, readPeople, type Actor, type Outcome, type PeopleRead } from './club-people-server';
import type { AgeOrg } from './team-age-group-server';
import { inPeopleScope, type PeopleScope } from './club-people-scope';
import {
  cleanNeededBy, neededByChange, orderKeys, peopleNeeding, readLasts, type NeedPerson,
} from './club-document-types';
import { isUuid } from './utils';
import { clubHasCamps } from './club-events-server';

export interface DocumentTypeView {
  id: string;
  name: string;
  /** Months after received; null = never expires. */
  lastsMonths: number | null;
  /** Keys in the order the column lists them (the groups, then the club's roles by name). */
  neededBy: string[];
  retired: boolean;
  /** Current documents of this type (a renewed one is not counted twice). */
  onFile: number;
  /** People who need it now (live roles only); 0 for a retired type. */
  needed: number;
}

export interface DocumentTypesRead {
  types: DocumentTypeView[];
  /** The club's own role names, one Needed by tick each. */
  roleNames: PeopleRead['roleNames'];
  /** Just enough of each person for the window to say "31 people will need it" before anything is saved. */
  who: NeedPerson[];
  /** The club has a camp or clinic, so Needed by offers Camp instructors and Camp helpers (Board Ready Stage 7 C12d). */
  campGroups: boolean;
}

interface TypeRow { id: string; name: string; lasts_months: number | null; needed_by: string[] | null; retired_at: string | null }

async function readTypeRows(orgId: string): Promise<TypeRow[]> {
  const { data, error } = await supabaseAdmin.from('club_document_types')
    .select('id, name, lasts_months, needed_by, retired_at').eq('org_id', orgId).order('name');
  if (error) throw error;
  return (data ?? []) as TypeRow[];
}

/** Every current document's (person, type), a renewed one left out: who holds what, and how many of each. */
async function readHeld(orgId: string): Promise<{ helperId: string; typeId: string }[]> {
  const out: { helperId: string; typeId: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabaseAdmin.from('club_helper_documents')
      .select('helper_id, type_id').eq('org_id', orgId).is('superseded_by', null).order('id').range(from, from + 999);
    if (error) throw error;
    for (const r of data ?? []) out.push({ helperId: String(r.helper_id), typeId: String(r.type_id) });
    if ((data?.length ?? 0) < 1000) break;
  }
  return out;
}

/** A joined row's documents belong to the person it was joined into. */
function rootMap(people: PeopleRead['people']): Map<string, string> {
  const m = new Map<string, string>();
  for (const p of people) {
    m.set(p.id, p.id);
    for (const j of p.joined) m.set(j.id, p.id);
  }
  return m;
}

const needPerson = (p: PeopleRead['people'][number]): NeedPerson => ({
  id: p.id, live: p.live,
  roles: p.roles.map(r => ({ source: r.source, seat: r.seat, roleNameId: r.roleNameId, live: r.live })),
});

export async function readDocumentTypes(org: AgeOrg, scope: PeopleScope | null = null): Promise<DocumentTypesRead> {
  const [people, rows, heldAll, campGroups] = await Promise.all([readPeople(org), readTypeRows(org.id), readHeld(org.id), clubHasCamps(org.id)]);
  // ⚖ A level head's counts are THEIR LEVELS' coaches only (Club seats Stage 3, ruling 2, owner 2026-12-21): never the club's.
  const held = scope ? heldAll.filter(h => inPeopleScope(scope, h.helperId)) : heldAll;
  const who = people.people.filter(p => inPeopleScope(scope, p.id)).map(needPerson);
  const nameOf = (id: string) => people.roleNames.find(r => r.id === id)?.name ?? null;
  const onFile = new Map<string, number>();
  for (const h of held) onFile.set(h.typeId, (onFile.get(h.typeId) ?? 0) + 1);
  const types = rows.map(r => {
    const keys = orderKeys(r.needed_by ?? [], nameOf);
    return {
      id: r.id, name: r.name, lastsMonths: r.lasts_months, neededBy: keys, retired: !!r.retired_at,
      onFile: onFile.get(r.id) ?? 0, needed: r.retired_at ? 0 : peopleNeeding(who, keys).length,
    };
  });
  return { types, roleNames: people.roleNames, who, campGroups };
}

/** A typed name as stored: one space between words, at most 80 letters. */
const nameOfType = (typed: unknown) => (typeof typed === 'string' ? typed.trim().replace(/\s+/g, ' ').slice(0, 80).trim() : '');

export interface TypeInput {
  name?: unknown;
  /** A number of months, or null for never expires. */
  lastsMonths?: unknown;
  neededBy?: unknown;
}

async function roleNameIds(orgId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin.from('club_helper_role_names').select('id').eq('org_id', orgId);
  if (error) throw error;
  return new Set((data ?? []).map(r => String(r.id)));
}

function lastsOf(raw: unknown): Outcome<number | null> {
  if (raw === null) return { ok: true, value: null };
  const l = readLasts(raw);
  return l.ok ? { ok: true, value: l.months } : no(400, 'bad_lasts');
}

export async function createDocumentType(actor: Actor, input: TypeInput): Promise<Outcome<{ id: string }>> {
  const name = nameOfType(input.name);
  if (!name) return no(400, 'type_no_name');
  const lasts = lastsOf(input.lastsMonths === undefined ? null : input.lastsMonths);
  if (!lasts.ok) return lasts;
  const neededBy = cleanNeededBy(input.neededBy, await roleNameIds(actor.orgId));
  const { data, error } = await supabaseAdmin.from('club_document_types')
    .insert({ org_id: actor.orgId, name, lasts_months: lasts.value, needed_by: neededBy, created_by: actor.userId })
    .select('id').single();
  if (error?.code === '23505') return no(409, 'type_taken');
  if (error || !data) throw error;
  return { ok: true, value: { id: String(data.id) } };
}

export interface TypeChange {
  /** The Needed by the type had before this save, so the window can offer Undo. Only when Needed by changed. */
  before?: string[];
  newlyNeed?: number;
  newlyMissing?: number;
}

/** Edit a type as it is typed (saves as it goes). A retired type is not edited: it is used again first. */
export async function updateDocumentType(org: AgeOrg, actor: Actor, typeId: string, input: TypeInput): Promise<Outcome<TypeChange>> {
  if (!isUuid(typeId)) return no(404, 'type_gone');
  const { data: cur, error: readError } = await supabaseAdmin.from('club_document_types')
    .select('id, name, lasts_months, needed_by, retired_at').eq('org_id', actor.orgId).eq('id', typeId).maybeSingle();
  if (readError) throw readError;
  if (!cur) return no(404, 'type_gone');
  if (cur.retired_at) return no(409, 'retired');

  const patch: Record<string, unknown> = {};
  if ('name' in input) {
    const name = nameOfType(input.name);
    if (!name) return no(400, 'type_no_name');
    patch.name = name;
  }
  if ('lastsMonths' in input) {
    const lasts = lastsOf(input.lastsMonths);
    if (!lasts.ok) return lasts;
    patch.lasts_months = lasts.value;
  }
  let before: string[] | null = null;
  let after: string[] | null = null;
  if ('neededBy' in input) {
    after = cleanNeededBy(input.neededBy, await roleNameIds(actor.orgId));
    before = ((cur.needed_by as string[] | null) ?? []).slice();
    patch.needed_by = after;
  }
  if (Object.keys(patch).length === 0) return { ok: true, value: {} };

  const { error } = await supabaseAdmin.from('club_document_types')
    .update({ ...patch, updated_at: new Date().toISOString() }).eq('org_id', actor.orgId).eq('id', typeId).is('retired_at', null);
  if (error?.code === '23505') return no(409, 'type_taken');
  if (error) throw error;

  if (!before || !after || sameSet(before, after)) return { ok: true, value: {} };
  // What the change did, at once (ruling 5): who now needs it, and who of them is Missing it.
  const [people, held] = await Promise.all([readPeople(org), readHeld(actor.orgId)]);
  const roots = rootMap(people.people);
  const holders = new Set(held.filter(h => h.typeId === typeId).map(h => roots.get(h.helperId) ?? h.helperId));
  const c = neededByChange(people.people.map(needPerson), before, after, holders);
  return { ok: true, value: { before, newlyNeed: c.newlyNeed, newlyMissing: c.newlyMissing } };
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every(x => b.includes(x));

/** Retire (stops being needed; every document held stays) or use it again. */
export async function setDocumentTypeRetired(actor: Actor, typeId: string, retired: boolean): Promise<Outcome<null>> {
  if (!isUuid(typeId)) return no(404, 'type_gone');
  const { data, error } = await supabaseAdmin.from('club_document_types')
    .update({ retired_at: retired ? new Date().toISOString() : null, updated_at: new Date().toISOString() })
    .eq('org_id', actor.orgId).eq('id', typeId).select('id');
  if (error) throw error;
  return data?.length ? { ok: true, value: null } : no(404, 'type_gone');
}

/** The club's types as the document rules read them (retired ones included: a document of one already held still shows). */
export async function readTypeRules(orgId: string): Promise<import('./club-people-documents').TypeRule[]> {
  return (await readTypeRows(orgId)).map(r => ({
    id: r.id, name: r.name, neededBy: r.needed_by ?? [], retired: !!r.retired_at, lastsMonths: r.lasts_months,
  }));
}
