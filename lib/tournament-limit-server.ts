import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { tournamentLimitFrom } from './member-access';
import type { OrgRole } from './types';

/** A club member as the tournament limit reads them. ⚠ Select `limited_to_tournaments` with the row: a member read without
 *  it counts as limited to their ticks (the rule's "not false"), which fails closed but leaves an unlimited admin out. */
export type TournamentLimitedMember = { id: string; role: OrgRole; limited_to_tournaments?: boolean | null };

/**
 * The members (of ONE club) who may reach this tournament, by the one rule (`tournamentLimitFrom`, mig 665): an owner
 * always; anyone else unless the club limited them (the fact, or any tick) and this tournament is not ticked. Every role is
 * read the same way (owner ruling 2026-12-18: a limited admin, treasurer or official hears only about their own
 * tournaments, not only staff). One batch read of the ticks; THROWS on a failed read (a caller leaves people out, never
 * reads it as "every tournament").
 */
export async function membersReachingTournament<M extends TournamentLimitedMember>(
  members: M[],
  tournamentId: string,
): Promise<M[]> {
  const limitable = members.filter(m => m.role !== 'owner');
  const ticks = new Map<string, string[]>();
  if (limitable.length > 0) {
    const { data, error } = await supabaseAdmin
      .from('org_member_tournament_assignments')
      .select('org_member_id, tournament_id')
      .in('org_member_id', limitable.map(m => m.id));
    if (error) throw error;
    for (const r of (data ?? []) as { org_member_id: string; tournament_id: string }[]) {
      (ticks.get(r.org_member_id) ?? ticks.set(r.org_member_id, []).get(r.org_member_id)!).push(r.tournament_id);
    }
  }
  return members.filter(m => {
    const reach = tournamentLimitFrom(m.role, { failed: false, limited_to_tournaments: m.limited_to_tournaments }, ticks.get(m.id) ?? []);
    return reach === null || reach.includes(tournamentId);
  });
}

/** An active member's row as the limit reads it, by their account; null when they have no active membership. */
async function activeMember(orgId: string, userId: string) {
  return supabaseAdmin
    .from('organization_members')
    .select('id, role, limited_to_tournaments')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle<{ id: string; role: OrgRole; limited_to_tournaments: boolean | null }>();
}

/** A member's reach by the one rule (null = every tournament; `[]` = none). Returns the read error instead of a reach. */
async function reachOf(member: { id: string; role: OrgRole; limited_to_tournaments: boolean | null }): Promise<{ reach: string[] | null; error: Error | null }> {
  if (member.role === 'owner') return { reach: null, error: null };
  const { data: ticks, error } = await supabaseAdmin
    .from('org_member_tournament_assignments').select('tournament_id').eq('org_member_id', member.id);
  if (error) return { reach: [], error };
  return {
    reach: tournamentLimitFrom(member.role, { failed: false, limited_to_tournaments: member.limited_to_tournaments },
      (ticks ?? []).map(t => t.tournament_id as string)),
    error: null,
  };
}

/**
 * The tournaments a club member may reach, read by their account (null = every tournament; `[]` = none), for a route whose
 * auth context does not carry the limit — the same rule as sign-in's `readAssignedTournamentIds`. A person with no active
 * membership reaches none. THROWS on a failed read.
 */
export async function tournamentReachOfUser(orgId: string, userId: string): Promise<string[] | null> {
  const { data: member, error } = await activeMember(orgId, userId);
  if (error) throw error;
  if (!member) return [];
  const read = await reachOf(member);
  if (read.error) throw read.error;
  return read.reach;
}

/** Ticks these tournaments for a member (a limited manager's invitation, Option A). Returns the error; never throws. */
export async function giveTournamentTicks(memberId: string, tournamentIds: string[]): Promise<Error | null> {
  if (tournamentIds.length === 0) return null;
  const { error } = await supabaseAdmin
    .from('org_member_tournament_assignments')
    .upsert(tournamentIds.map(tournament_id => ({ org_member_id: memberId, tournament_id })), { onConflict: 'org_member_id,tournament_id', ignoreDuplicates: true });
  return error;
}

/**
 * A limited member who creates a tournament (New tournament or Reuse setup) gets it ticked, so they can open what they just
 * made (owner ruling 2026-12-18). An owner or an unlimited member is left as they are (no tick: a tick would limit them).
 * Returns the error instead of throwing: the tournament is already made, and a missed tick only hides it from its creator
 * until someone ticks it (less access, never more).
 */
export async function tickCreatedTournamentForCreator(orgId: string, userId: string, tournamentId: string): Promise<Error | null> {
  const { data: member, error } = await activeMember(orgId, userId);
  if (error) return error;
  if (!member || member.role === 'owner') return null;
  const { reach, error: ticksError } = await reachOf(member);
  if (ticksError) return ticksError;
  if (reach === null) return null;
  const { error: tickError } = await supabaseAdmin
    .from('org_member_tournament_assignments')
    .upsert({ org_member_id: member.id, tournament_id: tournamentId }, { onConflict: 'org_member_id,tournament_id', ignoreDuplicates: true });
  return tickError;
}
