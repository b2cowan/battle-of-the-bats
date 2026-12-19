import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { hasOpenClosure, planDeps } from './account-close-server';
import { reachableEmail } from './account-reachable';
import { getActiveOwnedTeamWorkspace } from './team-workspace-owned';
import { requireFreshCode } from './two-step-fresh';
import { writeOrgAudit } from './org-audit';
import { WAITING_ROLE_CLEARED } from './waiting-board-role';
import { LEVEL_LIMIT_CLEARED, TOURNAMENT_LIMIT_CLEARED } from './member-access';
import { getTeamStaffMembershipById, setStaffMemberRole, updateStaffMemberAccess } from './coach-membership';
import type { HandoverDeps, HandoverWorkspace } from './team-handover';

/**
 * THE HANDOVER'S REAL STEPS (Close my account, Stage 3 B). The rule and its order live in lib/team-handover.ts; this file is
 * only how each step reaches the database. The two-step code is asked (freshCode) after every check and before the first
 * write: the logic calls it there, and tests/unit/two-step-part2.test.ts holds this file to it.
 */

function fail(what: string, error: { message: string } | null | undefined): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

type WorkspaceRow = {
  workspace_org_id: string; rep_team_id: string | null; primary_owner_user_id: string | null; billing_owner_user_id: string | null;
  billing_mode: string | null; workspace_state: string | null; free_time_given_at: string | null;
  stripe_customer_id: string | null; stripe_subscription_id: string | null;
};

export const handoverDeps: HandoverDeps = {
  async readWorkspace(orgId): Promise<HandoverWorkspace | null> {
    const { data, error } = await supabaseAdmin.from('team_workspaces')
      .select('workspace_org_id, rep_team_id, primary_owner_user_id, billing_owner_user_id, billing_mode, workspace_state, free_time_given_at, stripe_customer_id, stripe_subscription_id')
      .eq('workspace_org_id', orgId)
      .maybeSingle<WorkspaceRow>();
    fail('Couldn’t read the team', error);
    if (!data) return null;
    return {
      orgId: data.workspace_org_id, teamId: data.rep_team_id, primaryOwnerUserId: data.primary_owner_user_id,
      billingOwnerUserId: data.billing_owner_user_id, billingMode: data.billing_mode, workspaceState: data.workspace_state,
      freeTimeGivenAt: data.free_time_given_at, stripeCustomerId: data.stripe_customer_id, stripeSubscriptionId: data.stripe_subscription_id,
    };
  },

  async readTarget(orgId, teamId, staffMemberId) {
    // The seat through the staff module's own reader, kept only when it is THIS team's in THIS organization, so a row from
    // another team reads as "not on the team".
    const found = await getTeamStaffMembershipById(staffMemberId);
    const seat = found && found.teamId === teamId && found.orgId === orgId ? found : null;
    if (!seat) return { seat: null, membership: null };
    const { data: member, error: memberError } = await supabaseAdmin.from('organization_members').select('id, role, status')
      .eq('organization_id', orgId).eq('user_id', seat.userId)
      .maybeSingle<{ id: string; role: string; status: string }>();
    fail('Couldn’t read their place in the team', memberError);
    return {
      seat: { userId: seat.userId, status: seat.status, coachRole: seat.coachRole, staffKind: seat.staffKind },
      membership: member ?? null,
    };
  },

  hasOpenClosure,

  async reachableEmail(userId) {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
    fail('Couldn’t read the account', error);
    return reachableEmail(data.user);
  },

  async ownsAnotherLivePortal(userId, exceptOrgId) {
    const owned = await getActiveOwnedTeamWorkspace(userId);
    return !!owned && owned.workspaceOrgId !== exceptOrgId;
  },

  async ownsAnotherFreeTimePortal(userId, exceptOrgId) {
    const { count, error } = await supabaseAdmin.from('team_workspaces').select('id', { count: 'exact', head: true })
      .eq('primary_owner_user_id', userId).not('free_time_given_at', 'is', null).neq('workspace_org_id', exceptOrgId);
    fail('Couldn’t read their free-time portals', error);
    if (count == null) throw new Error('free-time portal count unavailable');
    return count > 0;
  },

  // Handing someone a team asks for a code (Board Ready two-step, Part 2): every check above, every write below.
  freshCode: () => requireFreshCode(),

  async makeHeadCoach(teamId, staffMemberId) {
    // The staff module's own door, so the live season's staff row and the tournament right follow the role.
    return (await setStaffMemberRole(staffMemberId, teamId, 'head_coach')).ok;
  },

  async promote(orgId, membershipId) {
    // An owner is never limited to some levels (mig 605's CHECK) and a waiting board role is moot once they own the team.
    const { data, error } = await supabaseAdmin.from('organization_members')
      .update({ role: 'owner', ...WAITING_ROLE_CLEARED, ...LEVEL_LIMIT_CLEARED, ...TOURNAMENT_LIMIT_CLEARED })
      .eq('id', membershipId).eq('organization_id', orgId).eq('role', 'coach').eq('status', 'active')
      .select('id');
    fail('Couldn’t make them the owner', error);
    return (data ?? []).length === 1;
  },

  async movePrimaryOwner(orgId, from, to) {
    const { data, error } = await supabaseAdmin.from('team_workspaces').update({ primary_owner_user_id: to })
      .eq('workspace_org_id', orgId).eq('primary_owner_user_id', from).select('id');
    fail('Couldn’t move the team’s owner', error);
    return (data ?? []).length === 1;
  },

  async demote(orgId, userId) {
    // Their own staff seat is untouched (S3-4): only the organization role changes, so Plan & billing closes to them.
    const { data, error } = await supabaseAdmin.from('organization_members').update({ role: 'coach' })
      .eq('organization_id', orgId).eq('user_id', userId).eq('role', 'owner').eq('status', 'active')
      .select('id');
    fail('Couldn’t step you down as owner', error);
    return (data ?? []).length === 1;
  },

  plans: planDeps,

  async undoHeadCoach(orgId, teamId, staffMemberId, staffKind) {
    const seat = await getTeamStaffMembershipById(staffMemberId);
    if (!seat) return;
    // Another handover may have made them the owner meanwhile: an owner stays a head coach.
    const { data, error } = await supabaseAdmin.from('organization_members').select('id')
      .eq('organization_id', orgId).eq('user_id', seat.userId).eq('role', 'owner').maybeSingle<{ id: string }>();
    fail('Couldn’t read their place in the team', error);
    if (data) return;
    // `restoring`: this puts the team back as it was, even when that leaves it with no head coach. Not ok = they have
    // left the staff, so there is nothing to put back.
    const result = await setStaffMemberRole(staffMemberId, teamId, 'assistant_coach', { restoring: true });
    if (result.ok && staffKind) await updateStaffMemberAccess(staffMemberId, teamId, { staffKind });
  },

  async unpromote(orgId, membershipId) {
    const { error } = await supabaseAdmin.from('organization_members').update({ role: 'coach' })
      .eq('id', membershipId).eq('organization_id', orgId).eq('role', 'owner');
    fail('Couldn’t put their role back', error);
  },

  async restorePrimaryOwner(orgId, from, to) {
    const { error } = await supabaseAdmin.from('team_workspaces').update({ primary_owner_user_id: to })
      .eq('workspace_org_id', orgId).eq('primary_owner_user_id', from);
    fail('Couldn’t put the team’s owner back', error);
  },

  async repromote(orgId, userId) {
    const { error } = await supabaseAdmin.from('organization_members').update({ role: 'owner', ...TOURNAMENT_LIMIT_CLEARED })
      .eq('organization_id', orgId).eq('user_id', userId).eq('role', 'coach').eq('status', 'active');
    fail('Couldn’t put your owner role back', error);
  },

  async writeAudit(orgId, actorId, targetId, payload) {
    await writeOrgAudit(orgId, actorId, targetId, 'team_handed_over', payload);
  },
};
