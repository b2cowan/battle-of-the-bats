import 'server-only';
import type { AuthContextWithRole } from './api-auth';
import { mayChangeClubTeam, writesSomeTeam } from './club-team-access';
import { cleanName } from './club-group-email-rules';
import { sanitizeStaffKind, type StaffKind } from './coach-capabilities';
import { supabaseAdmin } from './supabase-admin';
import { listMovesWaitingOnClub } from './team-org-links';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHAT WAITS ON THIS PERSON IN REP TEAMS (Club seats Stage 5, Session 5B, ask 3; owner 2026-12-30).
 *
 *   invites — a head coach's staff invite waiting for the club's yes (`pending_approval`), on a team this person may
 *             answer for: `mayChangeClubTeam`, the approve route's OWN rule, so nobody is counted who the route refuses.
 *   moves   — a coach asking to bring their own team in. The owner and admins only (`/api/admin/org/team-links`' rule).
 *
 * The band on Teams lists them; the Teams tab, the sidebar and the Overview's card count them. Archived teams are left out
 * of all of them (`teams` is always the person's non-archived teams). ⚖ No email address leaves here (ask 3).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
type TeamInReach = { id: string; group_id: string | null };

/** May this person answer a coach's invite at all? (Which teams is `answerableTeamIds`.) */
export const answersInvites = (ctx: AuthContextWithRole): boolean => writesSomeTeam(ctx);
/** May this person answer a coach asking to bring a team in? */
export const answersMoves = (ctx: AuthContextWithRole): boolean => ctx.role === 'owner' || ctx.role === 'admin';

const answerableTeamIds = (ctx: AuthContextWithRole, teams: readonly TeamInReach[]) =>
  teams.filter(t => mayChangeClubTeam(ctx, t.group_id)).map(t => t.id);

/** How many invites wait on this person. Throws when the read fails: a failed count is not a zero. */
export async function countInvitesWaiting(ctx: AuthContextWithRole, teams: readonly TeamInReach[]): Promise<number> {
  const ids = answerableTeamIds(ctx, teams);
  if (!ids.length) return 0;
  const { count, error } = await supabaseAdmin
    .from('assistant_invite_tokens')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', ctx.org.id)
    .eq('status', 'pending_approval')
    .in('team_id', ids);
  if (error) throw error;
  return count ?? 0;
}

/** How many coaches wait for the club's answer about bringing a team in. */
export { countMovesWaiting } from './team-org-links';

export type RepTeamsWaiting = {
  invites: { id: string; teamId: string; team: string; staffKind: StaffKind | null }[];
  moves: { id: string; team: string | null; coach: string | null }[];
};

/** The band's rows, oldest first. */
export async function readRepTeamsWaiting(ctx: AuthContextWithRole): Promise<RepTeamsWaiting> {
  const [invites, moves] = await Promise.all([
    answersInvites(ctx) ? readInvites(ctx) : Promise.resolve([]),
    answersMoves(ctx) ? listMovesWaitingOnClub(ctx.org.id) : Promise.resolve([]),
  ]);
  return {
    invites,
    // A name that is an address (a member who never gave one) is no name: "Its coach wants to…".
    moves: moves.map(m => ({ id: m.id, team: m.repTeam?.name ?? null, coach: cleanName(m.coachName) })),
  };
}

async function readInvites(ctx: AuthContextWithRole): Promise<RepTeamsWaiting['invites']> {
  let q = supabaseAdmin.from('rep_teams').select('id, group_id, name').eq('org_id', ctx.org.id).eq('is_archived', false);
  if (ctx.repGroupIds) q = q.in('group_id', ctx.repGroupIds);
  const { data: teams, error: teamErr } = await q;
  if (teamErr) throw teamErr;
  const rows = (teams ?? []) as (TeamInReach & { name: string })[];
  const nameOf = new Map(rows.map(t => [t.id, t.name]));
  const ids = answerableTeamIds(ctx, rows);
  if (!ids.length) return [];
  const { data, error } = await supabaseAdmin
    .from('assistant_invite_tokens')
    .select('id, team_id, staff_kind')
    .eq('org_id', ctx.org.id)
    .eq('status', 'pending_approval')
    .in('team_id', ids)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as { id: string; team_id: string; staff_kind: string | null }[])
    .map(r => ({ id: r.id, teamId: r.team_id, team: nameOf.get(r.team_id) ?? '', staffKind: sanitizeStaffKind(r.staff_kind) }));
}
