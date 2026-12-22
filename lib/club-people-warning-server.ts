import 'server-only';
/**
 * THE WARNING — THE READ (Board Ready Stage 3, Session 3; ruling 11). Given the people a team window is about to add (an email,
 * an account, or both) and the role each gets, says who is short of a needed document. Reads the stored People rows only: it
 * changes nothing (no sync), so a check as the coach's email is typed costs a handful of reads. The route asks `requirePeople`
 * first; the answer names a person, a document and a date, never a file or an address.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { fullName, normEmail, rootOf } from './club-people-model';
import { readTypeRules } from './club-document-types-server';
import { readPeopleSettings } from './club-people-documents-server';
import { hasShortfall, shortfallFor, type Shortfall, type TeamRole } from './club-people-warning';
import { heldFromRow, type HeldDoc, type HeldDocRow } from './club-people-documents';
import { tournamentToday } from './timezone';

/** Who is about to get the role: an address, an account, or (a camp's window, which picks from People) the person's own id. */
export interface WarnEntry { key: string; email: string | null; userId: string | null; name: string | null; role: TeamRole; personId?: string | null }
export interface WarnResult extends Shortfall { key: string; name: string; first: string; personId: string | null }

export const WARN_MAX_ENTRIES = 40;

type HelperLite = { id: string; user_id: string | null; email: string | null; under_18: boolean; first_name: string; last_name: string; joined_into: string | null };

export async function checkTeamPeople(orgId: string, entries: readonly WarnEntry[]): Promise<WarnResult[]> {
  if (entries.length === 0) return [];
  const [types, settings] = await Promise.all([readTypeRules(orgId), readPeopleSettings(orgId)]);
  if (!types.some(t => !t.retired && t.neededBy.length > 0)) return [];
  const helpers = await fetchAll<HelperLite>((a, b) => supabaseAdmin.from('club_helpers')
    .select('id, user_id, email, under_18, first_name, last_name, joined_into').eq('org_id', orgId).order('id').range(a, b));
  const byId = new Map(helpers.map(h => [h.id, { id: h.id, joinedInto: h.joined_into }]));
  const byUser = new Map<string, string>();
  const byEmail = new Map<string, string>();
  for (const h of helpers) {
    const root = rootOf(h.id, byId);
    if (h.user_id) byUser.set(h.user_id, root);
    if (h.email && !h.under_18) byEmail.set(h.email, root); // a person under 18 is never found by an address (mig 670)
  }
  const rootFor = (e: WarnEntry) => (e.personId && byId.has(e.personId) ? rootOf(e.personId, byId) : undefined)
    ?? (e.userId ? byUser.get(e.userId) : undefined) ?? (normEmail(e.email) ? byEmail.get(normEmail(e.email)!) : undefined) ?? null;
  const roots = new Set(entries.map(rootFor).filter((r): r is string => !!r));
  // Every row of the people found (a person's documents sit under any row joined into them).
  const ids = helpers.filter(h => roots.has(rootOf(h.id, byId))).map(h => h.id);
  const docRows = ids.length === 0 ? [] : await fetchAllIn<HeldDocRow & { helper_id: string }>(
    ids, (chunk, a, b) => supabaseAdmin.from('club_helper_documents').select('id, helper_id, type_id, received_on, expires_on, superseded_by, created_at')
      .eq('org_id', orgId).in('helper_id', chunk).order('id').range(a, b));
  const heldOf = new Map<string, HeldDoc[]>();
  for (const r of docRows) {
    const root = rootOf(r.helper_id, byId);
    const list = heldOf.get(root) ?? [];
    list.push(heldFromRow(r));
    heldOf.set(root, list);
  }
  const helperOf = new Map(helpers.map(h => [h.id, h]));
  const today = tournamentToday(new Date());
  const out: WarnResult[] = [];
  for (const e of entries) {
    const root = rootFor(e);
    const s = shortfallFor({ role: e.role, types, held: root ? heldOf.get(root) ?? [] : [], today, dueSoonDays: settings.dueSoonDays });
    if (!hasShortfall(s)) continue;
    const h = root ? helperOf.get(root) : undefined;
    const known = h ? fullName({ first: h.first_name, last: h.last_name }) : '';
    const name = known || e.name?.trim() || e.email?.trim() || '';
    const first = ((h?.first_name ?? '').trim() || e.name?.trim().split(/\s+/)[0] || name).split(/\s+/)[0] || name;
    out.push({ key: e.key, name, first, personId: root, ...s });
  }
  return out;
}
