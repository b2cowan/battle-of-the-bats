import 'server-only';
import { getAcceptedMember, readLevelLimit } from './api-auth';
import { supabaseAdmin } from './supabase-admin';
import { isLimitedToLevels } from './member-access';
import { looksAfterFields, switchOfferedTo, type SwitchMember } from './club-switches';

/**
 * ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): THE SERVER'S ASK "does this person look after the club's fields and
 * permits?" for a route that reads its member through `getAuthContextWithScope`. That context carries the STORED
 * capabilities, not the level-limited ones (`getAuthContextWithRole` bars a limited member's Fields and permits key; the scope
 * context does not), so a limited member's stored grant would read as live. This answers the member with `limited` filled in,
 * and `looksAfterFields` then reads the grant as inert, exactly as everywhere else.
 *
 * It reads the limit ONLY for a member whose answer turns on it: owner and admin pass by role, a role the switch is never
 * offered to (coach, league admin, league registrar) and a member without the stored key are decided without a query.
 * A context that already carries `repGroupIds` (the membership read) is trusted: `!!repGroupIds` is "limited".
 */
export async function fieldsMemberOf(orgId: string, userId: string, m: {
  role: string; capabilities: Record<string, boolean> | null; repGroupIds?: string[] | null;
}): Promise<SwitchMember> {
  const base: SwitchMember = { role: m.role, capabilities: m.capabilities };
  if (!switchOfferedTo(m.role, 'fields_permits') || m.capabilities?.fields_permits !== true) return base;
  if ('repGroupIds' in m) return { ...base, limited: !!m.repGroupIds };
  const member = await getAcceptedMember(orgId, userId);
  // No accepted row = no access (fails closed): treated as limited.
  const limited = member ? (await readLevelLimit(member.id as string)).limited : true;
  return { ...base, limited };
}

/** The same, for a route's auth context. */
export const fieldsMember = (ctx: {
  role: string; capabilities: Record<string, boolean> | null; user: { id: string }; org: { id: string }; repGroupIds?: string[] | null;
}): Promise<SwitchMember> => fieldsMemberOf(ctx.org.id, ctx.user.id, ctx);

/** `looksAfterFields` for a scope-context route: one await, the limit read only where the answer turns on it. */
export async function looksAfterFieldsHere(ctx: Parameters<typeof fieldsMember>[0]): Promise<boolean> {
  return looksAfterFields(await fieldsMember(ctx));
}

/**
 * ⚖ Club seats Stage 3, ruling 13: of these ACTIVE members of one club (rows as the notice code already reads them), the user
 * ids that look after the club's fields and permits — owner and admin by role, anyone else only by the stored grant AND only
 * when not limited to some levels (a limited member's stored grant is inert). One batched read of the limit, only for the
 * members whose answer turns on it; a failed read leaves them out (fail closed — a notice not sent, never one sent to someone
 * the rule bars).
 */
export async function fieldsHolderUserIds(
  orgId: string, rows: readonly { user_id: string; role: string; capabilities: Record<string, boolean> | null }[],
): Promise<Set<string>> {
  const out = new Set<string>();
  const byGrant: typeof rows[number][] = [];
  for (const r of rows) {
    if (looksAfterFields({ role: r.role, capabilities: r.capabilities })) {
      if (r.role === 'owner' || r.role === 'admin') out.add(r.user_id);
      else byGrant.push(r);
    }
  }
  if (!byGrant.length) return out;
  const userIds = byGrant.map(r => r.user_id);
  const { data: facts, error } = await supabaseAdmin.from('organization_members').select('id, user_id, limited_to_levels')
    .eq('organization_id', orgId).eq('status', 'active').in('user_id', userIds);
  if (error || !facts) return out;
  const { data: scopes, error: sErr } = await supabaseAdmin.from('org_member_rep_group_scopes').select('member_id')
    .in('member_id', facts.map(f => f.id as string));
  if (sErr) return out;
  const scoped = new Map<string, number>();
  for (const s of scopes ?? []) scoped.set(s.member_id as string, (scoped.get(s.member_id as string) ?? 0) + 1);
  for (const f of facts) {
    if (isLimitedToLevels(f.limited_to_levels as boolean | null, scoped.get(f.id as string) ?? 0)) continue;
    out.add(f.user_id as string);
  }
  return out;
}

/**
 * ⚖ Club seats Stage 3, ruling 13: the members who hold Fields and permits BY GRANT (never owner or admin — those are named by their
 * own readers), not limited to some levels. The "asked for time" bell adds them to the owners. Throws on a failed read, as
 * `orgOwnerUserIds` does (the caller's try/catch says the bell failed and the ask went).
 */
export async function fieldsGrantHolderUserIds(orgId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('organization_members').select('user_id, role, capabilities')
    .eq('organization_id', orgId).eq('status', 'active').not('role', 'in', '(owner,admin)').eq('capabilities->>fields_permits', 'true');
  if (error) throw error;
  const rows = (data ?? []) as { user_id: string; role: string; capabilities: Record<string, boolean> | null }[];
  return [...await fieldsHolderUserIds(orgId, rows)];
}
