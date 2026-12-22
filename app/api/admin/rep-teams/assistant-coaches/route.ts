import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import {
  getOrgAssistantCoaches, getRepTeamCoachById,
} from '@/lib/db';
import { removeStaffMember, getActiveTeamMembership, getTeamStaffMembershipById, listActiveStaffKindsForOrg, listCoachPortalOwnerIds } from '@/lib/coach-membership';
import { OWNER_SHOULD_BE_HEAD_COACH } from '@/lib/team-handover-words';
import {
  listOpenAssistantInvitesForOrg, getAssistantInviteById, approveAssistantInvite, revokeAssistantInvite,
  orgRequiresAssistantApproval, sendAssistantInviteEmail,
} from '@/lib/assistant-invites';
import { resolveCoachCapabilities, sanitizeStaffKind } from '@/lib/coach-capabilities';
import { revokeStaleChatMembershipsForCoach } from '@/lib/chat-service';
import { withObservability } from '@/lib/observability';
import { clubTeamFor, refuseUnlessMayChangeTeam } from '@/lib/club-team-route';
import { writesSomeTeam } from '@/lib/club-team-access';
import { auditClubTeam } from '@/lib/club-team-audit';
import { memberDisplayName } from '@/lib/member-names';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

/** Keep only teams the (possibly rep-group-scoped) admin may see. Unrestricted (null) sees all;
 *  a scoped admin sees only teams whose group is in scope — ungrouped teams stay invisible. */
function inScope(repGroupIds: string[] | null, teamGroupId: string | null): boolean {
  if (repGroupIds === null) return true;
  return teamGroupId !== null && repGroupIds.includes(teamGroupId);
}

// GET — org-wide assistant oversight: all assistants + outstanding invites + the approval setting.
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  // The oversight list is read from the team MEMBERSHIPS (Club Tier Stage 2, B10 — it used to name
  // people by their live-season row, so between seasons the club's assistants vanished from it).
  // The KIND (mig 288) comes from the same memberships, one org-wide read.
  const [assistantsRaw, invitesRaw, requireApproval, kinds] = await Promise.all([
    getOrgAssistantCoaches(ctx!.org.id),
    listOpenAssistantInvitesForOrg(ctx!.org.id),
    orgRequiresAssistantApproval(ctx!.org.id),
    listActiveStaffKindsForOrg(ctx!.org.id),
  ]);

  const assistants = assistantsRaw
    .filter(a => inScope(ctx!.repGroupIds, a.teamGroupId))
    .map(a => ({
      coachId: a.coachId,
      teamId: a.teamId,
      teamName: a.teamName,
      programYearName: a.programYearName,
      displayName: a.displayName,
      email: a.email,
      capabilities: resolveCoachCapabilities('assistant_coach', a.capabilities),
      staffKind: kinds.get(`${a.teamId}:${a.userId}`) ?? null,
    }));

  const pendingInvites = invitesRaw
    .filter(i => inScope(ctx!.repGroupIds, i.teamGroupId))
    .map(i => ({ id: i.id, teamId: i.teamId, teamName: i.teamName, invitedEmail: i.invitedEmail, status: i.status, staffKind: i.staffKind, expiresAt: i.expiresAt }));

  return NextResponse.json({
    assistants,
    pendingInvites,
    requireApproval,
    // Team Structure Stage 2a: the rows are the member's own levels' teams, so someone who runs their levels acts on every
    // row shown (approve, decline, revoke, remove: ruling y). The club-wide approval switch stays the owner's and an
    // admin's (`canChangeSetting`, ruling y; its own route, org/coach-settings, refuses anyone else).
    // Club Seats Stage 3A: someone who runs every level acts on every row too (the POST's `refuseUnlessMayChangeTeam` agrees).
    canWrite: writesSomeTeam(ctx!),
    canChangeSetting: ctx!.role === 'owner' || ctx!.role === 'admin',
  });
}, { route: '/api/admin/rep-teams/assistant-coaches' });

// POST — admin override actions: approve / decline a pending invite, or remove an assistant.
export const POST = withObservability(async (req: Request): Promise<Response> => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const body = await req.json().catch(() => ({}));
  const action = body.action;

  // The team the action is on (found from the invite or the membership): in this org, in the member's levels, and one they
  // may change — the one rule (Team Structure Stage 2a: the owner, an admin, or someone who runs the team's level).
  async function teamFor(teamId: string): Promise<{ error: Response } | { team: { id: string; name: string } }> {
    const t = await clubTeamFor(ctx!, teamId);
    if ('error' in t) return t;
    const refused = refuseUnlessMayChangeTeam(ctx!, t.team);
    return refused ? { error: refused } : { team: t.team };
  }

  if (action === 'approve' || action === 'decline') {
    const inviteId = typeof body.inviteId === 'string' ? body.inviteId : '';
    if (!inviteId) return NextResponse.json({ error: 'Missing inviteId.' }, { status: 400 });
    const invite = await getAssistantInviteById(inviteId);
    if (!invite || invite.orgId !== ctx!.org.id) return NextResponse.json({ error: 'Invite not found' }, { status: 404 });
    const t = await teamFor(invite.teamId);
    if ('error' in t) return t.error;

    if (action === 'approve' && invite.status !== 'pending_approval') {
      return NextResponse.json({ error: 'This invite is not awaiting approval.' }, { status: 409 });
    }
    if (action === 'decline' && invite.status !== 'pending' && invite.status !== 'pending_approval') {
      return NextResponse.json({ error: 'This invite is no longer open.' }, { status: 409 });
    }

    if (action === 'decline') {
      await revokeAssistantInvite(inviteId, invite.teamId);
      await auditClubTeam(ctx!, t.team, 'club_team_assistant_declined');
      return NextResponse.json({ ok: true });
    }
    // approve → mint a fresh token, flip to pending, email the assistant.
    const approved = await approveAssistantInvite(inviteId);
    if (!approved) return NextResponse.json({ error: 'This invite is no longer awaiting approval.' }, { status: 409 });
    // The same email the head coach's own send uses — subject and promise from the invite's kind.
    await sendAssistantInviteEmail({
      orgId: ctx!.org.id,
      email: invite.invitedEmail,
      teamName: approved.invite.team_name ?? 'the team',
      invitedByName: approved.invite.invited_by_name,
      rawToken: approved.rawToken,
      staffKind: sanitizeStaffKind(approved.invite.staff_kind),
      // Approval is a club-only path (a workspace has no admin to approve) — never a workspace.
      isTeamWorkspace: false,
    });
    await auditClubTeam(ctx!, t.team, 'club_team_assistant_approved');
    return NextResponse.json({ ok: true });
  }

  if (action === 'remove') {
    const coachId = typeof body.coachId === 'string' ? body.coachId : '';
    if (!coachId) return NextResponse.json({ error: 'Missing coachId.' }, { status: 400 });
    // The id is only how the oversight list NAMES the person — it translates to (team, user) and
    // nothing more. Since Club Tier Stage 2 (B10) the list carries MEMBERSHIP ids; a season row's
    // id (a list loaded before that) still resolves. Role and tenancy are re-asserted against the
    // MEMBERSHIP, the access truth, never trusted from a season row (adversarial review 2026-08-16).
    const byMembership = await getTeamStaffMembershipById(coachId);
    const target = byMembership
      ? { orgId: byMembership.orgId, teamId: byMembership.teamId, userId: byMembership.userId }
      : await getRepTeamCoachById(coachId);
    if (!target || target.orgId !== ctx!.org.id) return NextResponse.json({ error: 'Assistant not found' }, { status: 404 });
    const t = await teamFor(target.teamId);
    if ('error' in t) return t.error;
    const membership = await getActiveTeamMembership(ctx!.org.id, target.teamId, target.userId);
    if (!membership) return NextResponse.json({ error: 'Assistant not found' }, { status: 404 });
    if (membership.coachRole !== 'assistant_coach') {
      return NextResponse.json({ error: 'Only assistant coaches can be removed here.' }, { status: 400 });
    }
    // ⚖ A coaches portal's owner is never removed (owner 2026-12-16). Only an owner from before the rule is still an
    // assistant, and only on a portal holding the rep teams module; the list is empty for a club.
    if ((await listCoachPortalOwnerIds(ctx!.org)).has(target.userId)) {
      return NextResponse.json({ error: OWNER_SHOULD_BE_HEAD_COACH }, { status: 409 });
    }

    // M1 (2026-08-16): oversight removal revokes the TEAM membership — every screen, every
    // season, in one action. The live season's record row is dropped and the guest org
    // membership cleaned up inside.
    const removed = (await removeStaffMember(ctx!.org.id, target.teamId, target.userId, ctx!.user.id)) === 'removed';
    if (!removed) {
      console.warn('[assistant-coaches remove] no active membership to revoke', { coachId });
    }
    // Phase 4: revoke the removed assistant's stale tournament chat access.
    await revokeStaleChatMembershipsForCoach(target.userId).catch(() => {});
    if (removed) {
      await auditClubTeam(ctx!, t.team, 'club_team_coach_removed', { coach: await memberDisplayName(ctx!.org.id, target.userId) });
    }
    return NextResponse.json({ ok: true, removed });
  }

  return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 });
}, { route: '/api/admin/rep-teams/assistant-coaches' });
