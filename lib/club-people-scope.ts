import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import type { AuthContextWithRole } from './api-auth';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "THEIR LEVEL'S COACHES" — THE ONE ANSWER EVERY PEOPLE DOOR ASKS FOR A LIMITED MEMBER (Club seats Stage 3, ruling 2, owner
 * 2026-12-21; /legal CLUB_SEATS_STAGE3_SEATS_REVIEW.md MUST 1).
 *
 *   A person is in a level head's People when they hold a LIVE role (not ended) on a rep team whose level is one of the
 *   member's levels (`club_helper_roles.rep_team_id` → `rep_teams.group_id` vs `ctx.repGroupIds`).
 *
 *   · A board member, Staff or a house league coach with no rep team role is never "their coach".
 *   · A coach in two levels appears to both level heads, with ALL their documents: documents belong to the person
 *     (accepted at the drawing, ruling 2's card).
 *   · A person joined into another (`club_helpers.joined_into`) counts by the person they were joined into, so a root
 *     person's every helper row (and every document on it) is in or out together.
 *   · A limited member with no levels left reads NO ONE, never everyone.
 *
 * `null` = not limited (every person). Lifting the bar for the list while the export, reminders or the Documents tab read the
 * whole register is the leak /legal named: every People route narrows by THIS, or refuses.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export interface PeopleScope {
  /** Every helper row (a root person and the rows joined into them) in the member's levels. */
  helperIds: ReadonlySet<string>;
  /** The member's levels' rep teams (archived included: a role on one is read by `ended_at`, not the team's state). */
  teamIds: ReadonlySet<string>;
}

export async function peopleScopeOf(ctx: Pick<AuthContextWithRole, 'repGroupIds' | 'org'>): Promise<PeopleScope | null> {
  if (!ctx.repGroupIds) return null;
  if (ctx.repGroupIds.length === 0) return { helperIds: new Set(), teamIds: new Set() };
  const orgId = ctx.org.id;
  const { data: teams, error } = await supabaseAdmin.from('rep_teams').select('id')
    .eq('org_id', orgId).in('group_id', ctx.repGroupIds);
  if (error) throw error;
  const teamIds = new Set((teams ?? []).map(t => String((t as { id: string }).id)));
  if (teamIds.size === 0) return { helperIds: new Set(), teamIds };
  // Paged both: a select stops at 1,000 rows without an error (lib/supabase-paging.ts), and a person past it would read as
  // out of scope (less access, never more, but still wrong).
  const [roles, helpers] = await Promise.all([
    fetchAll<{ helper_id: string }>((a, b) => supabaseAdmin.from('club_helper_roles').select('helper_id')
      .eq('org_id', orgId).in('rep_team_id', [...teamIds]).is('ended_at', null).order('id').range(a, b)),
    fetchAll<{ id: string; joined_into: string | null }>((a, b) => supabaseAdmin.from('club_helpers').select('id, joined_into')
      .eq('org_id', orgId).order('id').range(a, b)),
  ]);
  const into = new Map(helpers.map(h => [String(h.id), h.joined_into ? String(h.joined_into) : null]));
  const rootOf = (id: string): string => {
    let at = id;
    // A join chain is one step today; the bound keeps a bad row from looping.
    for (let i = 0; i < 8; i++) { const next = into.get(at); if (!next) return at; at = next; }
    return at;
  };
  const roots = new Set(roles.map(r => rootOf(String(r.helper_id))));
  const helperIds = new Set([...into.keys()].filter(id => roots.has(rootOf(id))));
  return { helperIds, teamIds };
}

/** Is this helper row (a person, or the person a document hangs on) inside the scope? `null` scope = everyone. */
export function inPeopleScope(scope: PeopleScope | null, helperId: string | null | undefined): boolean {
  if (!scope) return true;
  return !!helperId && scope.helperIds.has(helperId);
}

/** The "where" picks a scoped answer may carry: their levels' rep teams only. The club's other teams, levels and house league
 *  seasons are not theirs to read (the Stage 2a levels-read rule; /review 2026-12-21). A level head never adds a role, so the
 *  picks only label and filter what they already see. */
export function whereInScope<T extends { value: string; kind: string }>(scope: PeopleScope, where: readonly T[]): T[] {
  return where.filter(w => w.kind === 'rteam' && scope.teamIds.has(w.value.slice('rteam:'.length)));
}
