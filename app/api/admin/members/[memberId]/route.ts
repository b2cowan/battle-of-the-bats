import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, GROUP_UNSCOPED_ROLES, readLevelLimit } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { ALL_CAPABILITY_KEYS, hasCapability, countsAsSeat, seatRowsFilter } from '@/lib/roles';
import { checkCrossOrgJoin, crossOrgJoinRefusalForAdmin } from '@/lib/org-membership-policy';
import { describeAccessChange, isOwnerOnlyCapability, LEVEL_LIMIT_CLEARED, LIMIT_BARRED_CAPS, TOURNAMENT_LIMIT_CLEARED } from '@/lib/member-access';
import { LEVEL_LEAD_WORDS } from '@/lib/level-lead-words';
import { clubPhotosOn } from '@/lib/club-photos-switch';
import { coachingStaffRowRefusal, isAssignableRole } from '@/lib/board-roles';
import { WAITING_ROLE_CLEARED, waitingBoardRole } from '@/lib/waiting-board-role';
import { volunteerHome, volunteerJobOf, withoutVolunteerJob } from '@/lib/volunteer-jobs';
import { VOLUNTEER_REFUSAL } from '@/lib/volunteer-words';
import { PLAN_CONFIG } from '@/lib/plan-config';
import type { OrgRole } from '@/lib/types';
import { sendEmail, memberSuspendedHtml, memberRemovedHtml, memberAccessChangedHtml } from '@/lib/email';
import { cleanupBasicCoachTeamsForUserDeletion } from '@/lib/basic-coach-teams';
import { readAccountKeepFacts } from '@/lib/member-account-keep-server';
import { hasOpenClosure } from '@/lib/account-close-server';
import { removeMembershipKeepAccount } from '@/lib/member-removal-server';
import { reachableEmail } from '@/lib/account-reachable';
import { withObservability } from '@/lib/observability';
import { writeOrgAudit } from '@/lib/org-audit';
import { discardClubWorkUnlessAllowed } from '@/lib/bank-check-work-server';
import { FAMILIES_GRANT_REFUSAL } from '@/lib/families-words';
import { FIELDS_SWITCH_BARRED_ROLES } from '@/lib/club-switches';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { requireEmailedCode } from '@/lib/step-code-server';
import { roleChangeStartsGrace, startTwoStepGrace } from '@/lib/two-step-grace';
import { answerAsksFor, deleteAsksOf } from '@/lib/access-asks-server';
import { deleteTeamTimeAsksOf } from '@/lib/team-time-asks-server';

const VALID_CAPABILITIES = new Set<string>(ALL_CAPABILITY_KEYS);

type Params = { params: Promise<{ memberId: string }> };

/**
 * ⚖ Club seats Stage 3C follow-up, ruling 2 (owner 2026-12-23): one owner never demotes or removes ANOTHER owner. An owner
 * leaves only by stepping down on their own row (which checks another owner remains, asks for the code and tells the others).
 * Refusing it on the server also closes the race where two owners act on each other at once: both are refused, neither lands.
 * The Manage dialog already hides those doors on an owner's row; this is the server saying the same to a stale page.
 */
function anotherOwnerRowRefusal() {
  return NextResponse.json(
    { error: 'An owner can’t demote or remove another owner. An owner leaves by stepping down on their own row of The board.', code: 'owner_row_peer' },
    { status: 403 },
  );
}

function ownerRowRefusal() {
  return NextResponse.json(
    { error: 'Only an owner can change or remove another owner.', code: 'owner_row' },
    { status: 403 },
  );
}

/** ACTIVE owners only (Close my account Stage 3 review, 2026-12-14): an owner whose account is closing keeps role owner with
 *  status suspended for 14 days and cannot act. Counted as an owner, they let the last ACTIVE owner demote or remove
 *  themselves and leave the club with nobody who can sign in and run it (co-owners made this common). */
async function ownerCount(orgId: string): Promise<number> {
  const { count } = await supabaseAdmin
    .from('organization_members')
    .select('id', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .eq('role', 'owner')
    .eq('status', 'active');
  return count ?? 0;
}

/** Whether a member is limited to some levels — the fact the club set or any level row (Team Structure Stage 3a,
 *  `readLevelLimit`), so limited to NO levels still counts. A failed read of the rows THROWS and of the fact reads as
 *  limited (fails closed, owner ruling 2026-11-27): a grant a limited member may never hold is refused, never let through. */
async function limitedToSomeGroups(memberId: string): Promise<boolean> {
  return (await readLevelLimit(memberId)).limited;
}

/** The levels a member is limited to now (Team Structure Stage 2a: a Run choice saved on its own). Throws on a failed read. */
async function groupIdsOf(memberId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('org_member_rep_group_scopes').select('group_id').eq('member_id', memberId);
  if (error) throw error;
  return (data ?? []).map(r => r.group_id as string);
}

const SWITCH_LIMITED_REFUSAL = 'Can’t be given to a member limited to some levels.';
const FIELDS_LEAGUE_REFUSAL = 'Fields and permits can’t be given to a league admin or registrar: a permit limits where they place house league’s games.';
const RUNS_EVERY_LEVEL_REFUSAL = 'Running the teams at every level can’t be set on a member limited to some levels, or on an owner, admin, treasurer or coach.';

/** A copy of the stored overrides without some keys (null when none are left). */
function withoutKeys(caps: Record<string, boolean> | null, keys: string[]): Record<string, boolean> | null {
  const kept = Object.fromEntries(Object.entries(caps ?? {}).filter(([k]) => !keys.includes(k)));
  return Object.keys(kept).length > 0 ? kept : null;
}

/** Each capability a limited member is never given, with its refusal (`LIMIT_BARRED_CAPS`). The codes are pinned. */
const LIMIT_REFUSAL = {
  module_accounting: { error: LEVEL_LEAD_WORDS.accountingRefusal, code: 'accounting_team_limited' },
  module_sponsorships: { error: SPONSORSHIPS_WORDS.limitedRefusal, code: 'sponsorships_team_limited' },
  module_families: { error: FAMILIES_GRANT_REFUSAL, code: 'families_team_limited' },
  module_members: { error: LEVEL_LEAD_WORDS.membersRefusal, code: 'members_team_limited' },
  // ⚖ Club seats Stage 3, ruling 3 (owner 2026-12-21): the two switches reach every venue, booking and family in the club.
  // (People and its saved files LEFT this list at the same ruling 2: a limited member may hold them, scoped on the server.)
  fields_permits: { error: SWITCH_LIMITED_REFUSAL, code: 'fields_team_limited' },
  website_announcements: { error: SWITCH_LIMITED_REFUSAL, code: 'website_team_limited' },
  // The Members screen's own power (inviting, roles, access): the same refusal as Members.
  manage_members: { error: LEVEL_LEAD_WORDS.membersRefusal, code: 'members_team_limited' },
} as const;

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

  // Below the owner, nobody removes an owner ("manage members" is the board's power over the board, not over the people who
  // own the club); an owner removes no OTHER owner either (ruling 2, 2026-12-23): an owner leaves by stepping down.
  if (target.role === 'owner' && ctx.role !== 'owner') return ownerRowRefusal();
  if (target.role === 'owner' && target.user_id !== ctx.user.id) return anotherOwnerRowRefusal();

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
  // The courtesy notice goes only to an account that can be sent anything: never a closed (banned) one (test 11).
  const noticeTo = reachableEmail(targetAuthUser);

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
  // A person who closed their account (Close my account §8) is the nightly wipe's: deleting the account here would race it
  // and lose the undo they were promised. Only this club's row goes.
  let closing: boolean;
  try {
    [keep, closing] = await Promise.all([readAccountKeepFacts(target.user_id, org.id), hasOpenClosure(target.user_id)]);
  } catch (e) {
    console.error('[members] account-keep check failed:', e);
    return NextResponse.json({ error: 'We couldn’t check what removing this member changes. Try again.' }, { status: 500 });
  }

  if (keep.reason || closing) {
    // Membership-only removal: this org's member row and its scope/assignment rows, the kept name, the bank work — one
    // helper, shared with Step down as owner's Leave the club (lib/member-removal-server.ts). The account, other orgs, and
    // the free Coaches Portal are all preserved — this path runs neither cleanupBasicCoachTeamsForUserDeletion nor
    // deleteUser. (The account-delete path below needs no bank-work step: those rows CASCADE from auth.users.)
    const memberError = await removeMembershipKeepAccount(org, memberId, target.user_id, { pendingInvite });
    if (memberError) {
      return NextResponse.json({ error: memberError }, { status: 500 });
    }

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
    // (Board Ready trust close-out 13): its reader never had access, and "removed" would say they did. AWAITED (Amplify
    // has no waitUntil: a detached send is frozen when the reply returns); one try/catch, so it never blocks the removal.
    if (noticeTo && !pendingInvite) {
      await (async () => {
        try {
          await sendEmail(
            noticeTo,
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
  // Their asks (for access, for field time) cascade with the account; the notices naming them don't, so they go first (Club seats Stage 4).
  await deleteAsksOf(org.id, target.user_id);
  await deleteTeamTimeAsksOf(org.id, target.user_id);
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
  // Team Structure Stage 2a (ruling m): Run the teams or Look only, set beside the levels (`runs_rep_groups`, mig 598).
  const hasRunsUpdate = typeof body.runsRepGroups === 'boolean';

  // Status changes (suspend, reinstate) are the owner's.
  // ⚖ ACCESS IS WHOEVER MANAGES MEMBERS' TO GIVE (owner ruling 2026-12-19, "everything in Manage"): the program switches, the
  // levels and the Run choice, and the tournaments, even ones the manager doesn't open themselves — a president may hand member
  // work to someone who opens no money, rep teams or house league. Below the owner, never on your OWN row and never an owner's
  // (checked once the target is read). Plan & billing and organization settings still can't be handed out (J10-022, below).
  if (hasStatusUpdate && ctx.role !== 'owner') return forbidden();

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

  // Below the owner, a person's access is never changed on their own row, nor on an owner's (the role rules below say the same).
  if ((hasCapabilitiesUpdate || hasRepGroupIdsUpdate || hasRunsUpdate) && ctx.role !== 'owner') {
    if (target.role === 'owner') return ownerRowRefusal();
    if (target.user_id === ctx.user.id) {
      return NextResponse.json({ error: 'You can’t change your own access. Ask the club’s owner.', code: 'own_access' }, { status: 403 });
    }
  }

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

  // Whether this save names at least one level: the member is limited after it. (Not yet checked to be a list: that refusal is below.)
  const bodyLimits = hasRepGroupIdsUpdate && Array.isArray(body.repGroupIds) && body.repGroupIds.some((id: unknown) => typeof id === 'string');

  if (roleChanging) {
    // Only an owner changes an owner's role, and no one below owner changes their OWN: "manage
    // members" delegated to a board member must not let them promote themselves (a staff member
    // holding it could make themselves Admin), and must not reach the club's owners.
    if (target.role === 'owner' && ctx.role !== 'owner') return ownerRowRefusal();
    if (target.role === 'owner' && target.user_id !== ctx.user.id) return anotherOwnerRowRefusal();
    // ⚖ An owner's OWN role changes only through Step down as owner (Club seats Stage 3, H1, owner 2026-12-21): it checks
    // another active owner remains at the moment of the change, asks for the code, tells the other owners and moves the
    // billing email. This save used to let an owner demote themselves while another owner existed, with none of that.
    if (target.user_id === ctx.user.id && ctx.role === 'owner') {
      return NextResponse.json(
        { error: 'To stop being an owner, use Step down as owner on your own row of The board.', code: 'own_role_owner' },
        { status: 403 },
      );
    }
    if (target.user_id === ctx.user.id) {
      return NextResponse.json(
        { error: 'You can’t change your own role. Ask the club’s owner.', code: 'own_role' },
        { status: 403 },
      );
    }
    // A13 / A02: the board roles are assignable (treasurer; the league roles whenever the plan carries
    // house league, before the first season too — Club seats Stage 3), and anything else is REFUSED. This used to coerce every unrecognised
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
    // Making someone an admin asks for a code (Board Ready two-step, Part 2): after every check, before the write. With no
    // two-step, the code we email (Club seats Stage 3, ruling 5), bound to this membership.
    if (body.role === 'admin') {
      const stale = await requireFreshCode() ?? await requireEmailedCode('make_admin', org, memberId);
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
  let resultingCaps = 'capabilities' in update
    ? (update.capabilities as Record<string, boolean> | null)
    : (target.capabilities as Record<string, boolean> | null);
  if (resultingRole === 'official' && (roleChanging || 'capabilities' in update) && !volunteerJobOf(resultingCaps)) {
    return NextResponse.json({ error: VOLUNTEER_REFUSAL.noJob, code: 'volunteer_no_job' }, { status: 400 });
  }

  // A limit is a list of levels (empty = All levels: the person is no longer limited, Stage 3a); anything else is refused before any write (/review 2026-12-04: a
  // null used to clear every row and then fail).
  if (hasRepGroupIdsUpdate && !Array.isArray(body.repGroupIds)) {
    return NextResponse.json({ error: 'Choose the levels as a list, or none.', code: 'bad_levels' }, { status: 400 });
  }
  // ⚖ A LIMIT ONLY FOR A ROLE IT CAN NARROW (Team Structure Stage 2a, the gate's finding): an owner, admin or treasurer
  // opens every level, and sign-in ignores their scope rows, so a limit saved on one was a promise the product never kept.
  // Refused, not stored. A role change INTO one of them clears the limit and the Run choice below.
  if (bodyLimits && GROUP_UNSCOPED_ROLES.includes(resultingRole)) {
    return NextResponse.json({ error: LEVEL_LEAD_WORDS.limitForUnscopedRole, code: 'limit_for_unscoped_role' }, { status: 400 });
  }

  // ⚖ Club seats Stage 3 (owner 2026-12-21, 3A): two access keys that only some members can hold. A NEW grant that can't stand
  // is refused; a stale one carried along (the editor sends the stored map back whole, or a role change moves the member out
  // of reach) is dropped from the same write, so no inert grant lingers (as a volunteer's job keys leave with the role).
  //   · Fields and permits is never a league admin's or a league registrar's (a permit limits where they place house league's
  //     games, so the person it limits never changes it).
  //   · Run the teams at every level (`runs_every_level`) means "no level limit" and a role a limit can narrow: it goes the
  //     moment the member becomes limited or becomes an owner, admin, treasurer or coach (the limited member's Run is the row's).
  const storedNow = (target.capabilities as Record<string, boolean> | null) ?? {};
  const dropKeys: string[] = [];
  if ((FIELDS_SWITCH_BARRED_ROLES as readonly string[]).includes(resultingRole) && resultingCaps?.fields_permits === true) {
    if (storedNow.fields_permits !== true) {
      return NextResponse.json({ error: FIELDS_LEAGUE_REFUSAL, code: 'fields_league_role' }, { status: 400 });
    }
    dropKeys.push('fields_permits');
  }
  if (resultingCaps?.runs_every_level === true) {
    const cannotRunEveryLevel = GROUP_UNSCOPED_ROLES.includes(resultingRole) || resultingRole === 'coach' || resultingRole === 'official'
      || (hasRepGroupIdsUpdate ? bodyLimits : await limitedToSomeGroups(memberId));
    if (cannotRunEveryLevel) {
      if (storedNow.runs_every_level !== true) {
        return NextResponse.json({ error: RUNS_EVERY_LEVEL_REFUSAL, code: 'runs_every_level_barred' }, { status: 400 });
      }
      dropKeys.push('runs_every_level');
    }
  }
  if (dropKeys.length > 0 && (roleChanging || hasCapabilitiesUpdate || hasRepGroupIdsUpdate)) {
    resultingCaps = withoutKeys(resultingCaps, dropKeys);
    update.capabilities = resultingCaps;
  }

  // ⚖ The programs NEVER given to a member limited to some teams, refused in either direction: granting one to a limited
  // member, or limiting a member who holds one (`LIMIT_BARRED_CAPS`, lib/member-access.ts). Families (Club Tier Stage 5a,
  // Ask 12: a household spans teams; the Families routes refuse a limited member too, lib/families-auth.ts, for a grant made
  // before this check); Sponsorships (Board Ready Stage 6: every sponsor and deal is the whole club's); Accounting and
  // Members (Team Structure Stage 2a, ruling aa: the club's books and bank, and every member's address, are the whole
  // club's). The roles a group never limits (owner, admin, treasurer) are not asked.
  if ((hasCapabilitiesUpdate || hasRepGroupIdsUpdate || roleChanging) && !GROUP_UNSCOPED_ROLES.includes(resultingRole)) {
    const held = LIMIT_BARRED_CAPS.filter(m => hasCapability(resultingRole, resultingCaps, m));
    if (held.length) {
      const limited = hasRepGroupIdsUpdate ? bodyLimits : await limitedToSomeGroups(memberId);
      if (limited) {
        const refusal = LIMIT_REFUSAL[held[0] as keyof typeof LIMIT_REFUSAL];
        return NextResponse.json({ error: refusal.error, code: refusal.code }, { status: 400 });
      }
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

  // A role change into OR out of one a limit never narrows takes the limit and the Run choice with it (Stage 2a): stale rows
  // used to survive a promotion to admin and come back into force on a later demotion. (A limit for the new role is set in
  // the same save, or after it.)
  // For the access-change email (walk §628 A1): was the person limited BEFORE this save writes anything. A role a limit never
  // narrows is never limited, whatever stale rows say. Only read when an email can go.
  const limitedBeforeSave = (roleChanging || hasCapabilitiesUpdate)
    && !GROUP_UNSCOPED_ROLES.includes(target.role as OrgRole)
    && await limitedToSomeGroups(memberId);
  const clearsLimit = roleChanging && !hasRepGroupIdsUpdate
    && (GROUP_UNSCOPED_ROLES.includes(resultingRole) || GROUP_UNSCOPED_ROLES.includes(target.role as OrgRole))
    && await limitedToSomeGroups(memberId);
  const scopeWrite = hasRepGroupIdsUpdate || clearsLimit;
  const newGroupIds: string[] = clearsLimit || !hasRepGroupIdsUpdate
    ? []
    : (body.repGroupIds as unknown[]).filter((id): id is string => typeof id === 'string');
  // ⚖ Owner, admin and treasurer are never limited (mig 605's CHECKs refuse the fact and the Run choice on them): a role change
  // into one clears both in the SAME write as the role (Team Structure Stage 3a).
  const intoUnscoped = roleChanging && GROUP_UNSCOPED_ROLES.includes(resultingRole);
  if (intoUnscoped) Object.assign(update, LEVEL_LIMIT_CLEARED);
  // ⚖ An owner is never limited to some tournaments either (mig 665's CHECK): a role change into owner clears that fact in
  // the same write. (Admin and treasurer CAN be limited to some tournaments, so only owner clears it.)
  if (roleChanging && resultingRole === 'owner') Object.assign(update, TOURNAMENT_LIMIT_CLEARED);

  // ⚖ Run the teams or Look only (Team Structure Stage 2a, ruling m; `runs_rep_groups`, mig 598). One choice per person,
  // covering every level they are limited to; it means something only while they are limited, and never for a role a limit
  // can't narrow.
  // ⚖ Limited to some levels is its own fact (Team Structure Stage 3a, `limited_to_levels`, mig 605): levels chosen → true;
  // All levels, or a role a limit never narrows → false. Read with the Run choice; a failed read stops the save (nothing
  // written), since the order below depends on it.
  let runsBefore = false;
  let runsAfter = false;
  let factBefore = false;
  let levelIds = newGroupIds;
  if (scopeWrite || hasRunsUpdate) {
    if (!scopeWrite) levelIds = await groupIdsOf(memberId);
    const { data: limitRow, error: limitErr } = await supabaseAdmin.from('organization_members')
      .select('runs_rep_groups, limited_to_levels')
      .eq('id', memberId).eq('organization_id', org.id).maybeSingle<{ runs_rep_groups: boolean; limited_to_levels: boolean }>();
    if (limitErr) return NextResponse.json({ error: limitErr.message }, { status: 500 });
    runsBefore = limitRow?.runs_rep_groups === true;
    factBefore = limitRow?.limited_to_levels === true;
    runsAfter = levelIds.length > 0 && !GROUP_UNSCOPED_ROLES.includes(resultingRole)
      && (hasRunsUpdate ? body.runsRepGroups === true : runsBefore);
  }
  const runsWrite = (scopeWrite || hasRunsUpdate) && runsAfter !== runsBefore ? runsAfter : undefined;
  // Without a levels save the fact stays — or is SET when level rows exist without it (a script, code from before mig 605):
  // the rows already limit the person, and a Run of true needs the fact (the runs CHECK), so the save heals it (/review).
  const factAfter = !GROUP_UNSCOPED_ROLES.includes(resultingRole)
    && (scopeWrite ? newGroupIds.length > 0 : factBefore || levelIds.length > 0);
  // Out of owner/admin/treasurer AND limited in one save (/review 2026-12-06): the fact can't land before the role (the CHECK
  // refuses it on an admin), so it goes in the SAME write as the role — never an unlimited Staff member in between.
  const factWithRole = factAfter && !factBefore && roleChanging && GROUP_UNSCOPED_ROLES.includes(target.role as OrgRole);
  if (factWithRole) update.limited_to_levels = true;

  if (scopeWrite) {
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
        return NextResponse.json({ error: 'One or more levels aren’t this club’s.' }, { status: 400 });
      }
    }
  }

  // ⚖ THE WRITE ORDER FAILS CLOSED (/review 2026-12-04; Stage 3a): a failure part-way leaves LESS access, never more.
  //   0. "limited" turned ON — first (from here the person sees only the levels written so far, possibly none); for someone
  //      leaving owner/admin/treasurer, in step 2's write with the role instead;
  //   1. the Run choice when it is turned OFF (a look-only member never runs new levels in between);
  //   2. the member row (role, access, title, name) — before the levels (a limited member's barred programs read Off from
  //      step 0 anyway, `capabilitiesForLimited`), and a role into owner/admin/treasurer is saved before its levels are
  //      cleared, with the fact and the Run choice cleared in that same write;
  //   3. the levels;
  //   4. "limited" turned OFF (All levels) — after the levels are gone, so a failure in between leaves NO levels, not all;
  //   5. the Run choice when it is turned ON — last.
  // Every write is conditional on the role read above (Close my account Stage 3 review): an owner may have made this admin a
  // co-owner since, and a save from a window opened before must never suspend or re-role the new owner.
  const writeMember = async (cols: Record<string, boolean>) => (await supabaseAdmin.from('organization_members')
    .update(cols).eq('id', memberId).eq('organization_id', org.id).eq('role', target.role)).error;
  const writeRuns = (on: boolean) => writeMember({ runs_rep_groups: on });
  if (factAfter && !factBefore && !factWithRole) {
    const factErr = await writeMember({ limited_to_levels: true });
    if (factErr) return NextResponse.json({ error: factErr.message }, { status: 500 });
  }
  if (runsWrite === false) {
    const runsErr = await writeRuns(false);
    if (runsErr) return NextResponse.json({ error: runsErr.message }, { status: 500 });
  }

  if (Object.keys(update).length > 0) {
    const { data: written, error } = await supabaseAdmin
      .from('organization_members')
      .update(update)
      .eq('id', memberId)
      .eq('organization_id', org.id)
      .eq('role', target.role)
      .select('id');
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!written || written.length === 0) {
      return NextResponse.json({ error: 'Their role changed while this was open, so nothing was saved. Close this and open them again.', code: 'role_changed' }, { status: 409 });
    }
  }

  if (scopeWrite) {
    // The order that can never leave the person unlimited (owner ruling 2026-11-27, fail closed, as the tournament ticks):
    // the new groups go in first, then the others come off, then the new ones again (two saves at once could each take the
    // other's away). A failure part-way leaves the old groups, or old plus new, and is an error, never a success. (Since
    // Stage 3a none is "no levels", not "every group": the fact says limited until step 4.)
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
  }

  if (!factAfter && factBefore && !intoUnscoped) {
    const factErr = await writeMember({ limited_to_levels: false });
    if (factErr) return NextResponse.json({ error: factErr.message }, { status: 500 });
  }

  if (runsWrite === true) {
    const runsErr = await writeRuns(true);
    if (runsErr) return NextResponse.json({ error: runsErr.message }, { status: 500 });
  }

  // One audit row for the limit and the Run choice together, naming the levels (rows before 2a hold only `groupIds`) —
  // written once both are saved, and only when one of them changed.
  if (scopeWrite || runsWrite !== undefined) {
    const { data: named } = levelIds.length
      ? await supabaseAdmin.from('rep_team_groups').select('id, name, display_order').eq('org_id', org.id).in('id', levelIds).order('display_order')
      : { data: [] as { name: string }[] };
    await writeOrgAudit(org.id, ctx.user.id, target.user_id, 'rep_group_scope_changed', {
      groupIds: levelIds, levels: (named ?? []).map(g => g.name as string), runs: runsWrite ?? runsBefore,
    });
  }

  if (Object.keys(update).length === 0) {
    // A save that only lifted or changed the level limit can open a page: answer the member's asks (Club seats Stage 4A).
    if (scopeWrite || runsWrite !== undefined) await answerAsksFor(org, target.user_id);
    return NextResponse.json({ ok: true });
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
    // /auth/suspended wall they'll hit on next sign-in isn't their first signal. Best-effort,
    // and AWAITED (Amplify has no waitUntil): never throws.
    if (update.status === 'suspended') {
      await (async () => {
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
    // Limited before and after, so a level lead's Communications switch is named (walk §628 A1). A failed read after the save
    // keeps the "before" answer: the email is best-effort and must never turn a saved change into an error.
    const limitedAfterSave = !GROUP_UNSCOPED_ROLES.includes(after.role)
      && await limitedToSomeGroups(memberId).catch(() => limitedBeforeSave);
    const changes = describeAccessChange(before, after, org, {
      photosOn: clubPhotosOn(), limited: { before: limitedBeforeSave, after: limitedAfterSave },
    });
    if (changes.length > 0) {
      await (async () => {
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

  // ⚖ Club seats Stage 4, ruling 4: an ask for access is ANSWERED here, in the same request as the change — by the switch or
  // by a role (or limit) that opens the page. Every copy of its notice goes and the member gets one "you can open it now"; an
  // ask the change made impossible (now limited, suspended) ends quietly. No Audit log line for the ask (the change has one).
  if (roleChanging || hasCapabilitiesUpdate || hasStatusUpdate || scopeWrite || runsWrite !== undefined) await answerAsksFor(org, target.user_id);

  return NextResponse.json({ ok: true, ...(hasRoleUpdate ? { role: update.role ?? target.role } : {}) });
}, { route: '/api/admin/members/[memberId]' });
