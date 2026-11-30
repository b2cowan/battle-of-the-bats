import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, GROUP_UNSCOPED_ROLES } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { ALL_CAPABILITY_KEYS, hasCapability, countsAsSeat, seatRowsFilter } from '@/lib/roles';
import { checkCrossOrgJoin, crossOrgJoinRefusalForAdmin } from '@/lib/org-membership-policy';
import { describeAccessChange, isOwnerOnlyCapability } from '@/lib/member-access';
import { clubPhotosOn } from '@/lib/club-photos-switch';
import { coachingStaffRowRefusal, isAssignableRole } from '@/lib/board-roles';
import { WAITING_ROLE_CLEARED, waitingBoardRole } from '@/lib/waiting-board-role';
import { isVolunteerJobChangeOnly, volunteerHome, volunteerJobOf, withoutVolunteerJob } from '@/lib/volunteer-jobs';
import { VOLUNTEER_REFUSAL } from '@/lib/volunteer-words';
import { PLAN_CONFIG } from '@/lib/plan-config';
import type { OrgRole } from '@/lib/types';
import { sendEmail, memberSuspendedHtml, memberRemovedHtml, memberAccessChangedHtml } from '@/lib/email';
import { cleanupBasicCoachTeamsForUserDeletion } from '@/lib/basic-coach-teams';
import { readAccountKeepFacts } from '@/lib/member-account-keep-server';
import { withObservability } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';
import { discardClubWorkUnlessAllowed } from '@/lib/bank-check-work-server';
import { FAMILIES_GRANT_REFUSAL } from '@/lib/families-words';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';

const VALID_CAPABILITIES = new Set<string>(ALL_CAPABILITY_KEYS);

type Params = { params: Promise<{ memberId: string }> };

function ownerRowRefusal() {
  return NextResponse.json(
    { error: 'Only an owner can change or remove another owner.', code: 'owner_row' },
    { status: 403 },
  );
}

async function ownerCount(orgId: string): Promise<number> {
  const { count } = await supabaseAdmin
    .from('organization_members')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .eq('role', 'owner');
  return count ?? 0;
}

/** Whether a member is limited to some team groups. A failed read THROWS (fails closed, owner ruling 2026-11-27): a grant a
 *  limited member may never hold (Families, Sponsorships) is refused by an error, never let through as "not limited". */
async function limitedToSomeGroups(memberId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('org_member_rep_group_scopes')
    .select('group_id', { count: 'exact', head: true }).eq('member_id', memberId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/**
 * GET /api/admin/members/[memberId]
 * Returns the contact-assignment impact for a member — how many tournaments and
 * divisions list them as the primary contact. Used to warn before removal.
 */
export const GET = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'manage_members')) return forbidden();

  const { org } = ctx;
  const { memberId } = await params;

  // Confirm member belongs to this org (need user_id for the cross-org + coaching impact, J4-036)
  const { data: target } = await supabaseAdmin
    .from('organization_members')
    .select('id, user_id')
    .eq('id', memberId)
    .eq('organization_id', org.id)
    .single();

  if (!target) return NextResponse.json({ error: 'Member not found' }, { status: 404 });

  const [
    { count: tournamentCount },
    { count: divisionCount },
    { count: coachingAssignmentCount },
    keep,
  ] = await Promise.all([
    supabaseAdmin
      .from('tournaments')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', org.id)
      .eq('default_contact_member_id', memberId),
    supabaseAdmin
      .from('divisions')
      .select('id', { count: 'exact', head: true })
      .eq('contact_member_id', memberId),
    // Rep-team coaching assignments this person holds (also lost on removal).
    supabaseAdmin
      .from('rep_team_coaches')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', target.user_id),
    // J4-036 / F-A5-10: is the account kept (another org, a free Coaches Portal, a family connection)? The SAME helper
    // DELETE decides with, so the window's "Their account is kept" is exactly what Remove does.
    readAccountKeepFacts(target.user_id, org.id),
  ]);

  return NextResponse.json({
    tournamentCount: tournamentCount ?? 0,
    divisionCount: divisionCount ?? 0,
    otherOrgCount: keep.otherOrgCount,
    coachingAssignmentCount: coachingAssignmentCount ?? 0,
    basicCoachTeamCount: keep.basicCoachTeamCount,
    familyLinkCount: keep.familyLinkCount,
    accountKept: keep.reason !== null,
  });
}, { route: '/api/admin/members/[memberId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  if (!hasCapability(ctx.role, ctx.capabilities, 'manage_members')) return forbidden();

  const { org } = ctx;
  const { memberId } = await params;

  const { data: target } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, user_id, status, pending_role')
    .eq('id', memberId)
    .eq('organization_id', org.id)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }
  // A pending row is an invitation being withdrawn: they never had access, so there is nothing to tell them was removed.
  const pendingInvite = target.status === 'invited';

  // ⚖ A club's coach invited to the board (trust close-out 13 P2b, owner 2026-11-18): Cancel withdraws the WAITING role
  // only. The row is their coaching, so it is never deleted, no account question arises, and no email goes.
  const waiting = waitingBoardRole(target);
  if (waiting) {
    const { data: cleared, error: clearError } = await supabaseAdmin
      .from('organization_members')
      .update(WAITING_ROLE_CLEARED)
      .eq('id', memberId)
      .eq('organization_id', org.id)
      .eq('role', 'coach')
      // The offer read (/review): a Cancel never withdraws a different role another admin offered since.
      .eq('pending_role', waiting)
      .select('id');
    if (clearError) return NextResponse.json({ error: clearError.message }, { status: 500 });
    if (!cleared?.length) return NextResponse.json({ error: 'That invitation was already answered. Reload the page.' }, { status: 409 });
    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'member_removed', {
      role: waiting, pendingInvite: true, keptCoaching: true, membershipOnly: true,
    });
    return NextResponse.json({ ok: true, membershipOnly: true, keptCoaching: true });
  }

  if (target.role === 'coach') return coachingStaffRowRefusal();

  // Only an owner removes an owner — "manage members" is the board's power over the board, not
  // over the people who own the club.
  if (target.role === 'owner' && ctx.role !== 'owner') return ownerRowRefusal();

  // Prevent removing the last owner
  if (target.role === 'owner' && (await ownerCount(org.id)) <= 1) {
    return NextResponse.json(
      { error: 'Cannot remove the last owner of the organization' },
      { status: 400 }
    );
  }

  // Prevent self-removal via this endpoint
  if (target.user_id === ctx.user.id) {
    return NextResponse.json(
      { error: 'You cannot remove yourself from the organization.' },
      { status: 400 }
    );
  }

  // Capture email before any deletion (the auth record is gone after deleteUser)
  const { data: { user: targetAuthUser } } = await supabaseAdmin.auth.admin.getUserById(target.user_id);
  const targetEmail = targetAuthUser?.email ?? null;

  // J4-036: does this user have any presence BEYOND this org? "Remove member" used to call
  // auth.admin.deleteUser unconditionally — destroying a person's entire account (their other clubs,
  // and — silently — their free Coaches Portal teams/roster/fees/history) and orphaning that data.
  // Preserve the account and remove ONLY this org's membership row + scope rows whenever off-org
  // presence exists; hard-delete ONLY a true sole-presence account (owner-approved: gated, not removed).
  //
  // Off-org presence = (a) membership in another organization, (b) an active free (Basic) Coaches
  // Portal (org-less, so invisible to (a) — a free-only coach once fell through to hard-delete), or
  // (c) a family connection: a parent signs in to see their child, and deleting the account orphaned
  // the link (F-A5-10). Records naming them as who did it keep the account too: the database refuses that
  // delete. One helper decides, shared with GET's wording (lib/member-account-keep.ts).
  // A count that fails to come back refuses the removal — it never reads as zero and deletes.
  let keep: Awaited<ReturnType<typeof readAccountKeepFacts>>;
  try {
    keep = await readAccountKeepFacts(target.user_id, org.id);
  } catch (e) {
    console.error('[members] account-keep check failed:', e);
    return NextResponse.json({ error: 'We couldn’t check what removing this member changes. Try again.' }, { status: 500 });
  }

  if (keep.reason) {
    // Membership-only removal: drop this org's member row + its scope/assignment rows.
    // (These FK to organization_members.id; delete them explicitly since we're not cascading
    // via the auth user.) The account, other orgs, and the free Coaches Portal are all preserved —
    // this path runs neither cleanupBasicCoachTeamsForUserDeletion nor deleteUser.
    await supabaseAdmin.from('org_member_tournament_assignments').delete().eq('org_member_id', memberId);
    await supabaseAdmin.from('org_member_rep_group_scopes').delete().eq('member_id', memberId);
    // Note: tournaments.default_contact_member_id and divisions(age_groups).contact_member_id both
    // FK organization_members(id) ON DELETE SET NULL (mig 088), so deleting the member row below
    // auto-nulls any contact references — no explicit clearing needed on this path.
    const { error: memberError } = await supabaseAdmin
      .from('organization_members')
      .delete()
      .eq('id', memberId)
      .eq('organization_id', org.id);
    if (memberError) {
      return NextResponse.json({ error: memberError.message }, { status: 500 });
    }
    // Bank check S7 (ruling 2): their saved bank work on the club's accounts goes with the membership. (The account-delete
    // path below needs nothing: the rows CASCADE from auth.users.)
    await discardClubWorkUnlessAllowed(org, target.user_id);

    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'member_removed', {
      email: targetEmail,
      role: target.role,
      membershipOnly: true,
      otherOrgs: keep.otherOrgCount,
      basicCoachTeams: keep.basicCoachTeamCount,
      familyLinks: keep.familyLinkCount,
      preservedReason: keep.reason,
      ...(pendingInvite ? { pendingInvite: true } : {}),
    });

    // The account survives, so a courtesy "your access was removed" notice is meaningful (mirrors
    // the suspension notice). Best-effort — never block the removal on email delivery. Not for a withdrawn invitation
    // (Board Ready trust close-out 13): its reader never had access, and "removed" would say they did.
    if (targetEmail && !pendingInvite) {
      void (async () => {
        try {
          await sendEmail(
            targetEmail,
            `Your access to ${org.name} was removed`,
            memberRemovedHtml({ orgName: org.name }),
            { kind: 'org_member_removed', orgId: org.id, askedBy: ctx.user.id },
          );
        } catch (e) {
          console.error('[members] removal email failed:', e);
        }
      })();
    }

    return NextResponse.json({ ok: true, membershipOnly: true });
  }

  // J5-012: before deleting the auth user (cascade strips their basic_coach_team_users rows),
  // delete any Basic coach team they were the SOLE active member of — otherwise it orphans (zero
  // members → unreachable + unclaimable). Mirrors the platform-admin delete path. Best-effort: log
  // but don't block the removal.
  try {
    await cleanupBasicCoachTeamsForUserDeletion(target.user_id);
  } catch (e) {
    console.error('[members] basic-coach-team cleanup failed (continuing with user delete):', e);
  }

  // Sole membership → hard-delete the account (ON DELETE CASCADE removes the member row and
  // org_member_tournament_assignments). Reached only after the other-membership check above.
  const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(target.user_id);
  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 500 });
  }

  await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'member_removed', {
    email: targetEmail, role: target.role, membershipOnly: false, ...(pendingInvite ? { pendingInvite: true } : {}),
  });

  return NextResponse.json({ ok: true, membershipOnly: false });
}, { route: '/api/admin/members/[memberId]' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  if (!hasCapability(ctx.role, ctx.capabilities, 'manage_members')) return forbidden();

  const { org } = ctx;
  const { memberId } = await params;

  const body = await req.json();

  const hasRoleUpdate = 'role' in body;
  const hasCapabilitiesUpdate = 'capabilities' in body;
  const hasStatusUpdate = 'status' in body;
  const hasRepGroupIdsUpdate = 'repGroupIds' in body;

  // Capabilities, status, and rep group scope changes are owner-only — capabilities with ONE exception,
  // checked once the target is read below (a volunteer's two jobs, P1).
  if (hasStatusUpdate && ctx.role !== 'owner') return forbidden();
  if (hasRepGroupIdsUpdate && ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();

  const hasDisplayNameUpdate = 'displayName' in body;
  const hasTitleUpdate = 'title' in body;

  const { data: target } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, user_id, capabilities, status')
    .eq('id', memberId)
    .eq('organization_id', org.id)
    .single();

  if (!target) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }

  if (target.role === 'coach') return coachingStaffRowRefusal();

  // An owner's name and title are the owner's to edit (Board Ready W2 fix E, sweep 3): a member who may manage members, an
  // admin included, never rewrites how an owner is named on the board, in the Members list and in the audit trail.
  if ((hasDisplayNameUpdate || hasTitleUpdate) && target.role === 'owner' && ctx.role !== 'owner') return ownerRowRefusal();

  // Prevent demoting the last owner
  if (hasRoleUpdate && target.role === 'owner' && (await ownerCount(org.id)) <= 1) {
    return NextResponse.json(
      { error: 'Cannot demote the last owner of the organization' },
      { status: 400 }
    );
  }

  // Owners cannot be suspended
  if (hasStatusUpdate && target.role === 'owner') {
    return NextResponse.json(
      { error: 'Cannot suspend an organization owner' },
      { status: 400 }
    );
  }

  // A role is changed only when it CHANGES — today's Manage dialog sends `role` only when edited,
  // and re-sending a member's own role must never trip the checks below.
  const roleChanging = hasRoleUpdate && body.role !== target.role;

  // ⚖ P1 (owner, 2026-10-07 — Tournament admin redesign Stage 6): whoever may invite may also switch a
  // VOLUNTEER's two jobs (submit scores, check teams in at the gate) and nothing else — the body may
  // differ from the row only in those two keys, and both are within the volunteer role's own defaults,
  // so nothing can be granted this way. Every other access change stays the owner's.
  if (hasCapabilitiesUpdate && ctx.role !== 'owner') {
    const resultingRole = roleChanging ? body.role : target.role;
    const bodyCaps = body.capabilities === null || (typeof body.capabilities === 'object' && !Array.isArray(body.capabilities))
      ? (body.capabilities as Record<string, boolean> | null)
      : undefined;
    const jobOnly = resultingRole === 'official' && bodyCaps !== undefined
      && isVolunteerJobChangeOnly(target.capabilities as Record<string, boolean> | null, bodyCaps);
    if (!jobOnly) {
      return NextResponse.json({ error: VOLUNTEER_REFUSAL.ownerOnly, code: 'owner_only_access' }, { status: 403 });
    }
  }

  if (roleChanging) {
    // Only an owner changes an owner's role, and no one below owner changes their OWN: "manage
    // members" delegated to a board member must not let them promote themselves (a staff member
    // holding it could make themselves Admin), and must not reach the club's owners.
    if (target.role === 'owner' && ctx.role !== 'owner') return ownerRowRefusal();
    if (target.user_id === ctx.user.id && ctx.role !== 'owner') {
      return NextResponse.json(
        { error: 'You can’t change your own role. Ask the club’s owner.', code: 'own_role' },
        { status: 403 },
      );
    }
    // A13 / A02: the board roles are assignable (treasurer; the league roles when the club runs a
    // house league — Ask 2), and anything else is REFUSED. This used to coerce every unrecognised
    // role to 'staff', so choosing Treasurer silently demoted the person (J4-039).
    if (!(await isAssignableRole({ ...org, id: org.id }, body.role))) {
      return NextResponse.json(
        { error: 'That role can’t be given in this organization.', code: 'role_not_assignable' },
        { status: 400 },
      );
    }
    // A role change respects the seat limit, exactly as an invite does: a free scorekeeper who
    // becomes staff takes a seat (the invite checked this; the role change never did).
    const planCfg = PLAN_CONFIG[org.planId];
    if (!countsAsSeat(target.role, planCfg) && countsAsSeat(body.role, planCfg)) {
      const { count: seatCount } = await supabaseAdmin
        .from('organization_members')
        .select('id', { count: 'exact', head: true })
        .eq('organization_id', org.id)
        .or(seatRowsFilter(planCfg));
      if ((seatCount ?? 0) >= planCfg.seatLimit) {
        return NextResponse.json(
          {
            error: `Seat limit reached (${planCfg.seatLimit} seat${planCfg.seatLimit === 1 ? '' : 's'} on the ${planCfg.label} plan). Upgrade to add more members.`,
            code: 'seat_limit_reached',
          },
          { status: 403 },
        );
      }
    }
    // Becoming a scorekeeper here is the one role Verified Network keeps to one home org.
    const join = await checkCrossOrgJoin(target.user_id, org.id, body.role);
    if (join.blocked) {
      return NextResponse.json({ error: crossOrgJoinRefusalForAdmin(join), code: 'one_home_org' }, { status: 409 });
    }
    // Making someone an admin asks for a code (Board Ready two-step, Part 2): after every check, before the write.
    if (body.role === 'admin') {
      const stale = await requireFreshCode();
      if (stale) return stale;
    }
  }

  // ⚖ Only the invited person turns an invitation into a membership (Board Ready trust close-out 13, owner 2026-11-18): they
  // accept it from Home or the accept page. A status write on a pending row — "active" or "suspended" — is refused here, so
  // no hand-built request can join someone on their behalf. (No screen offers it: Reinstate shows only for a suspended row.)
  if (hasStatusUpdate && target.status === 'invited') {
    return NextResponse.json(
      { error: 'They haven’t accepted their invitation yet. Only they can accept it.', code: 'invitation_pending' },
      { status: 409 },
    );
  }

  // Reinstate re-asks the membership rule for the role they hold (Verified Network, A03): being
  // active in another organization no longer blocks it; only a scorekeeper keeps one home org.
  if (hasStatusUpdate && body.status === 'active' && target.status === 'suspended') {
    const join = await checkCrossOrgJoin(target.user_id, org.id, target.role);
    if (join.blocked) {
      return NextResponse.json({ error: crossOrgJoinRefusalForAdmin(join), code: 'one_home_org' }, { status: 409 });
    }
  }

  // J10-022: plan & billing and organization settings stay with the owner. A body that tries to
  // GRANT one is refused outright rather than half-applied. A key the member already holds from the
  // 2026-10-28 delegation window is not a grant: the editor sends the stored map back whole, and the
  // sanitizer below drops the stray key instead of storing it.
  if (hasCapabilitiesUpdate && body.capabilities && typeof body.capabilities === 'object') {
    const stored = (target.capabilities as Record<string, boolean> | null) ?? {};
    const granted = Object.entries(body.capabilities as Record<string, unknown>)
      .filter(([key, val]) => isOwnerOnlyCapability(key) && val === true && stored[key] !== true);
    if (granted.length > 0) {
      return NextResponse.json(
        { error: 'Plan & billing and organization settings stay with the owner; they can’t be handed out.', code: 'owner_only_power' },
        { status: 400 },
      );
    }
  }

  const update: Record<string, unknown> = {};

  if (roleChanging) {
    update.role = body.role as OrgRole;
  }

  if (hasStatusUpdate) {
    // Only 'active' and 'suspended' are settable via this endpoint; 'invited' is set by the invite route.
    if (body.status === 'suspended' || body.status === 'active') {
      update.status = body.status;
    }
  }

  if (hasCapabilitiesUpdate) {
    if (body.capabilities === null) {
      update.capabilities = null;
    } else if (typeof body.capabilities === 'object') {
      const sanitized: Record<string, boolean> = {};
      for (const [key, val] of Object.entries(body.capabilities as Record<string, unknown>)) {
        // Owner-only powers are never stored as an override (a `true` was refused above; a stray
        // `false` is meaningless for a non-owner and would show as a phantom change).
        if (VALID_CAPABILITIES.has(key) && typeof val === 'boolean' && !isOwnerOnlyCapability(key)) {
          sanitized[key] = val;
        }
      }
      // A body of nothing but owner-only revokes ({ billing: false }) stores nothing and changes nothing;
      // it must not read as "clear every override".
      const entries = Object.entries(body.capabilities as Record<string, unknown>);
      const onlyOwnerOnlyRevokes = entries.length > 0
        && entries.every(([key, val]) => isOwnerOnlyCapability(key) && val === false);
      // Empty object → null (no overrides stored)
      if (!onlyOwnerOnlyRevokes) update.capabilities = Object.keys(sanitized).length > 0 ? sanitized : null;
    }
  } else if (roleChanging && target.role === 'official') {
    // A volunteer's two job keys were their JOB, not a decision about the role they move to (a gate
    // volunteer made Staff must not keep "no scores" without anyone choosing it): they go with the role.
    const kept = withoutVolunteerJob(target.capabilities as Record<string, boolean> | null);
    if (JSON.stringify(kept) !== JSON.stringify(target.capabilities ?? null)) update.capabilities = kept;
  }

  // ⚖ P2 (owner, 2026-10-07): a volunteer always keeps one job. Switching off the last one is refused
  // in words — to end their access, remove them. (Checked before ANY write, the scope rows included.)
  const resultingRole = (update.role as OrgRole | undefined) ?? (target.role as OrgRole);
  const resultingCaps = 'capabilities' in update
    ? (update.capabilities as Record<string, boolean> | null)
    : (target.capabilities as Record<string, boolean> | null);
  if (resultingRole === 'official' && (roleChanging || 'capabilities' in update) && !volunteerJobOf(resultingCaps)) {
    return NextResponse.json({ error: VOLUNTEER_REFUSAL.noJob, code: 'volunteer_no_job' }, { status: 400 });
  }

  // ⚖ Club Tier Stage 5a, Ask 12: Families is NEVER given to a member limited to a group of teams — a household spans
  // teams, so a family's record would show them other teams' children (Accounting narrows a limited member's view;
  // Families cannot). Refused in either direction: granting Families to a limited member, or limiting a member who
  // holds it. The roles a group never limits (owner, admin, treasurer) are not asked. The Families routes refuse a
  // limited member too (lib/families-auth.ts), for a grant made before this check.
  if ((hasCapabilitiesUpdate || hasRepGroupIdsUpdate || roleChanging)
    && !GROUP_UNSCOPED_ROLES.includes(resultingRole)
    && hasCapability(resultingRole, resultingCaps, 'module_families')) {
    const limited = hasRepGroupIdsUpdate
      ? Array.isArray(body.repGroupIds) && body.repGroupIds.some((id: unknown) => typeof id === 'string')
      : await limitedToSomeGroups(memberId);
    if (limited) {
      return NextResponse.json({ error: FAMILIES_GRANT_REFUSAL, code: 'families_team_limited' }, { status: 400 });
    }
  }
  // Board Ready Stage 6 (review 2026-11-22): Sponsorships the same way — every sponsor's contact details and every deal are
  // the whole club's, and `opensSponsorships` refuses a limited member, so a grant to one would promise what never opens.
  if ((hasCapabilitiesUpdate || hasRepGroupIdsUpdate || roleChanging)
    && !GROUP_UNSCOPED_ROLES.includes(resultingRole)
    && hasCapability(resultingRole, resultingCaps, 'module_sponsorships')) {
    const limited = hasRepGroupIdsUpdate
      ? Array.isArray(body.repGroupIds) && body.repGroupIds.some((id: unknown) => typeof id === 'string')
      : await limitedToSomeGroups(memberId);
    if (limited) {
      return NextResponse.json({ error: SPONSORSHIPS_WORDS.limitedRefusal, code: 'sponsorships_team_limited' }, { status: 400 });
    }
  }

  if (hasDisplayNameUpdate) {
    const raw = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
    update.display_name = raw || null;
  }

  if (hasTitleUpdate) {
    const raw = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
    update.title = raw || null;
  }

  // Rep group scope update — replace all scope rows for this member
  if (hasRepGroupIdsUpdate) {
    const rawIds = body.repGroupIds;
    const newGroupIds: string[] = Array.isArray(rawIds)
      ? rawIds.filter((id): id is string => typeof id === 'string')
      : [];

    // Validate each ID belongs to this org
    if (newGroupIds.length > 0) {
      const { data: validGroups } = await supabaseAdmin
        .from('rep_team_groups')
        .select('id')
        .eq('org_id', org.id)
        .in('id', newGroupIds);
      const validIds = new Set((validGroups ?? []).map((g: any) => g.id as string));
      const allValid = newGroupIds.every(id => validIds.has(id));
      if (!allValid) {
        return NextResponse.json({ error: 'One or more group IDs are invalid for this org' }, { status: 400 });
      }
    }

    // The order that can never leave the person unlimited (owner ruling 2026-11-27, fail closed, as the tournament ticks):
    // the new groups go in first, then the others come off, then the new ones again (two saves at once could each take the
    // other's away). A failure part-way leaves the old groups, or old plus new — never none ("every group") — and is an
    // error, never a success. (It used to delete first, check neither write and answer success.)
    const rows = newGroupIds.map(gid => ({ member_id: memberId, group_id: gid }));
    const putGroups = async () => rows.length === 0 ? null : (await supabaseAdmin
      .from('org_member_rep_group_scopes')
      .upsert(rows, { onConflict: 'member_id,group_id', ignoreDuplicates: true })).error;
    const putErr = await putGroups();
    if (putErr) return NextResponse.json({ error: putErr.message }, { status: 500 });
    let others = supabaseAdmin.from('org_member_rep_group_scopes').delete().eq('member_id', memberId);
    if (newGroupIds.length > 0) others = others.not('group_id', 'in', `(${newGroupIds.join(',')})`);
    const { error: offErr } = await others;
    if (offErr) return NextResponse.json({ error: offErr.message }, { status: 500 });
    const againErr = await putGroups();
    if (againErr) return NextResponse.json({ error: againErr.message }, { status: 500 });

    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'rep_group_scope_changed', { groupIds: newGroupIds });
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabaseAdmin
    .from('organization_members')
    .update(update)
    .eq('id', memberId)
    .eq('organization_id', org.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Bank check S7 (ruling 2): a member who can no longer save a bank check (Accounting taken away, a role without it,
  // suspended) loses their saved bank work on the club's accounts. Best-effort; a no-op when they still can.
  if (roleChanging || hasCapabilitiesUpdate || hasStatusUpdate) await discardClubWorkUnlessAllowed(org, target.user_id);

  // Two-step (Board Ready, Part 3): an ACTIVE member who begins holding a seat the club already requires — moved under a
  // different switch (a coach made treasurer), or reinstated — gets their own 14 days from today. An invited member's
  // start is written when they accept.
  const resultingStatus = (update.status as string | undefined) ?? (target.status as string);
  if (resultingStatus === 'active' && (
    (roleChanging && roleChangeStartsGrace(target.role as string, update.role as string))
    || (hasStatusUpdate && update.status === 'active' && target.status === 'suspended')
  )) {
    await startTwoStepGrace(target.user_id, org.id, resultingRole);
  }

  // Audit log — one row per logical change type. AWAITED (lib/org-audit.ts): these were `void` inserts,
  // which never sent, so Members › Audit log stayed empty until 2026-10-08.
  if (roleChanging) {
    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'role_changed', { before: target.role, after: update.role });
  }
  // Only a change someone CHOSE. A volunteer's two job keys leaving with their role (above) is the role
  // change's own consequence, and the role row already says it — a second "access changed" row would
  // record a decision nobody made. Nor is a save that sent the overrides already stored (it reads as an
  // empty "Access changed"). `role` lets the log say a volunteer's job in Helping with's words.
  const storedCaps = (target.capabilities as Record<string, boolean> | null) ?? {};
  const savedCaps = (update.capabilities as Record<string, boolean> | null | undefined) ?? {};
  const capsMoved = [...new Set([...Object.keys(storedCaps), ...Object.keys(savedCaps)])]
    .some(k => storedCaps[k] !== savedCaps[k]);
  if ('capabilities' in update && hasCapabilitiesUpdate && capsMoved) {
    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'capabilities_changed', {
      before: target.capabilities ?? null, after: update.capabilities ?? null, role: resultingRole,
    });
  }
  if (hasStatusUpdate && update.status !== target.status) {
    await writeOrgAudit(
      org.id, ctx.user.id, target.user_id,
      update.status === 'suspended' ? 'member_suspended' : 'member_reinstated', {},
    );

    // J10-019: notify a newly-suspended member by email (transactional account-state notice) so the
    // /auth/suspended wall they'll hit on next sign-in isn't their first signal. Best-effort.
    if (update.status === 'suspended') {
      void (async () => {
        try {
          const { data: { user: suspendedUser } } = await supabaseAdmin.auth.admin.getUserById(target.user_id);
          if (suspendedUser?.email) {
            await sendEmail(
              suspendedUser.email,
              `Your access to ${org.name} was suspended`,
              memberSuspendedHtml({ orgName: org.name }),
              { kind: 'org_member_suspended', orgId: org.id, askedBy: ctx.user.id },
            );
          }
        } catch (e) {
          console.error('[members] suspension email failed:', e);
        }
      })();
    }
  }

  // J10-020: a member whose access changed is told what changed — their role, and the programs
  // they gained or lost — computed by the same `whatTheyCanOpen` the gates use, so the email can
  // never announce a door the server would refuse. A change that alters nothing they can open
  // (an override that restates the default) sends nothing. Best-effort, like the other notices.
  // Only for someone who has joined: a pending invitee hears about the role in their invitation.
  if ((roleChanging || hasCapabilitiesUpdate) && (update.status ?? target.status) === 'active') {
    const before = { role: target.role as OrgRole, capabilities: (target.capabilities as Record<string, boolean> | null) ?? null };
    const after = {
      role: (update.role as OrgRole | undefined) ?? before.role,
      capabilities: 'capabilities' in update ? ((update.capabilities as Record<string, boolean> | null) ?? null) : before.capabilities,
    };
    // `photosOn`: the email says Photos stays under Public site only while the club's photos are on (the server's switch).
    const changes = describeAccessChange(before, after, org, { photosOn: clubPhotosOn() });
    if (changes.length > 0) {
      void (async () => {
        try {
          const { data: { user: changedUser } } = await supabaseAdmin.auth.admin.getUserById(target.user_id);
          if (changedUser?.email) {
            const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.fieldlogichq.ca';
            // The sign-in opens THIS club — a bare sign-in sends a member of several clubs to their default one.
            const landing = volunteerHome(org.slug, after.role, after.capabilities)
              ?? (after.role === 'coach' ? `/${org.slug}/coaches` : `/${org.slug}/admin`);
            await sendEmail(
              changedUser.email,
              `Your access to ${org.name} changed`,
              memberAccessChangedHtml({ orgName: org.name, changes, signInUrl: `${appUrl}/auth/login?next=${encodeURIComponent(landing)}` }),
              { kind: 'org_member_access_changed', orgId: org.id, askedBy: ctx.user.id },
            );
          }
        } catch (e) {
          console.error('[members] access-change email failed:', e);
        }
      })();
    }
  }

  return NextResponse.json({ ok: true, ...(hasRoleUpdate ? { role: update.role ?? target.role } : {}) });
}, { route: '/api/admin/members/[memberId]' });
