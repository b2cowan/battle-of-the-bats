import { cache } from 'react';
import { getCoachingAssignmentsForUser, type CoachingAssignment } from './db';
import { supabaseAdmin } from './supabase-admin';
import { effectiveOrgFacts } from './entitlement-grants';
import { getBasicCoachTournamentSummary, countClaimableRegistrationsForUser } from './basic-coach-teams';
import { getFanFollowSummary } from './fan-follows';
import { COACHES_CLAIMABLE_CONTEXT_ID, COACHES_HOME_PATH, COACHES_TOURNAMENTS_PATH, coachTeamPath } from './coaches-portal-routes';
import { isTeamWorkspaceOrg } from './team-workspace-entitlements';
import { isClubPlan, isTournamentOnlyWorkspace, type EntitlementOrg } from './module-entitlements';
import { WORKSPACE_KIND_LABEL } from './workspace-labels';
import { getBillingHref } from './billing-urls';
import { orgPlanCarriesCoachesPortal } from './coach-portal-plan';
import { readHiddenOrgIds, dropStaleHiddenWorkspaces } from './user-hidden-workspaces';
import { hasBillingAccess } from './roles';
import { invitationLapseCutoff } from './invitation-lapse';
import { getStandaloneAdminHref, getCoachPortalAssignments } from './coach-portal-request';
import { programHomePath } from './member-home';
import { canOpenModule, GROUP_UNSCOPED_ROLES } from './member-access';
import { officialHome, volunteerHome, volunteerJobOf } from './volunteer-jobs';
import { volunteerDuties } from './volunteer-words';
import { getCoachTeamCards } from './house-league-coach';
import { coachTeamPath as leagueCoachTeamPath } from './house-league-coach-invites';
import { instructorPath, readInstructorPlaces } from './club-camp-instructor-places';
import { joinWithAnd } from './utils';
import type { OrgAccountKind, OrgPlan, OrgRole } from './types';

export type OrgRelation = {
  id?: string;
  slug?: string;
  name?: string | null;
  plan_id?: OrgPlan;
  enabled_addons?: string[] | null;
  account_kind?: OrgAccountKind | null;
  team_workspace_status?: string | null;
  subscription_status?: string | null;
  onboarding_completed_at?: string | null;
} | null;

export type MemberRow = {
  id?: string;
  organization_id: string;
  role: string;
  /** The per-member override — a volunteer's job lives here (Stage 6, A26), and their landing reads it. */
  capabilities?: Record<string, boolean> | null;
  organizations: OrgRelation | OrgRelation[] | null;
};

export type UserAccessContextKind =
  | 'organization'
  | 'tournament_official'
  | 'coaches_basic'
  | 'coaches_premium'
  /** A house-league team's coach (Club Tier 9c): one card per team, opening that team's page — never the Coaches Portal. */
  | 'house_league_coach'
  /** A camp instructor (Board Ready Stage 7 Session 5; owner 2026-12-22): one card per club, opening My sessions. Carries no
   *  orgId/orgSlug on purpose: an instructor is not a member, so no club bell, club work or Scores reaches them by it. A door
   *  on Home, never a place of their own: sign-in, the suspended check, the start pages and the nav's operator state leave it
   *  out (`isOwnWorkspace` in lib/workspace-labels.ts). */
  | 'camp_instructor'
  | 'fan';

export type UserAccessContext = {
  id: string;
  kind: UserAccessContextKind;
  title: string;
  subtitle: string;
  detail: string;
  badgeLabel: string;
  destination: string;
  sortOrder: number;
  orgId?: string;
  orgSlug?: string;
  role?: string;
  planId?: OrgPlan | string;
  /** A coaches_premium hat: true for a coach's OWN standalone portal (a Team workspace), false for a
   *  club's team. The club's season notices reach only the second (Club Tier Stage 2). */
  isTeamWorkspace?: boolean;
  /** A coaches_premium card whose club's PLAN no longer carries the Coaches Portal: the card still shows (a coach must be
   *  able to learn why), says so, and can be hidden by the person it belongs to. Never set on a working card. */
  paused?: 'plan';
  /** Filled in by Home's route only (one small read per paused card, never on sign-in or the menu): who to ask, and
   *  whether the viewer IS the club's owner (the one person the portal's wall gives an action — "See plans"). */
  pausedFor?: { ownerName: string | null; viewerIsOwner: boolean };
};

export type TournamentRegistrationSummary = {
  teamCount: number;
  registrationCount?: number;
  tournamentCount: number;
  /** Per-team info so a bare (no-tournament) team resolves to its org-less home. */
  teams?: { id: string; name: string; registrationCount: number }[];
};

type ActiveMemberRow = MemberRow & {
  id: string;
  organizations: (OrgRelation & { name?: string | null }) | (OrgRelation & { name?: string | null })[] | null;
};

const PLAN_LABELS: Record<string, string> = {
  tournament: 'Tournament',
  tournament_plus: 'Tournament+',
  league: 'League Plus',
  club: 'Club',
  club_large: 'Club · Association',
  team: 'Premium',
};

const ROLE_LABELS: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  staff: 'Staff',
  official: 'Volunteer',
  league_admin: 'League admin',
  league_registrar: 'League registrar',
  treasurer: 'Treasurer',
  coach: 'Coach',
};

function normalizeOrg(member: MemberRow) {
  const relation = member.organizations;
  return Array.isArray(relation) ? relation[0] : relation;
}

/**
 * Every membership's club as the door reads it right now (free time included, lib/entitlement-grants.ts): the
 * relation's plan, status and sections are REPLACED with the door's answer at fetch, one grants read for all of them,
 * so every card, landing and lapsed-workspace decision below reads the plan the club is on today. A club on free Club
 * time lands on its club hub, not the tournament dashboard. Call it on every membership read this file decides from.
 */
export async function withEffectiveOrgs<T extends MemberRow>(rows: T[]): Promise<T[]> {
  const doorRows = rows
    .map(normalizeOrg)
    .filter((o): o is NonNullable<OrgRelation> => !!o?.id)
    .map(o => ({ id: o.id!, plan_id: o.plan_id ?? null, subscription_status: o.subscription_status ?? null, enabled_addons: o.enabled_addons ?? null }));
  if (doorRows.length === 0) return rows;
  const facts = await effectiveOrgFacts(doorRows);
  const fold = (o: OrgRelation): OrgRelation => {
    const f = o?.id ? facts.get(o.id) : undefined;
    return f && o ? { ...o, plan_id: f.planId, subscription_status: f.subscriptionStatus, enabled_addons: f.enabledAddons } : o;
  };
  return rows.map(r => ({
    ...r,
    organizations: Array.isArray(r.organizations) ? r.organizations.map(fold) : fold(r.organizations),
  }));
}

function formatRole(role: string) {
  return ROLE_LABELS[role] ?? role;
}

function formatPlan(planId: string | undefined) {
  return PLAN_LABELS[planId ?? ''] ?? (planId ? planId.toUpperCase() : 'Workspace');
}

/** The line a paused card carries in place of the coach's role. */
const PAUSED_PLAN_DETAIL = 'Paused · not on the club’s plan';

/** True when this club's plan no longer carries the Coaches Portal — the SAME question the portal's own gate asks
 *  (`orgPlanCarriesCoachesPortal`), so the list can never offer a door the gate then shuts. */
function planPausesPortal(org: NonNullable<OrgRelation>): boolean {
  return !orgPlanCarriesCoachesPortal({
    planId: org.plan_id ?? 'tournament',
    subscriptionStatus: org.subscription_status as EntitlementOrg['subscriptionStatus'],
    enabledAddons: org.enabled_addons ?? [],
    accountKind: org.account_kind ?? 'organization',
  });
}

function isMissingStartupTasksColumn(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = error.message ?? '';
  return error.code === '42703' || error.code === 'PGRST204' || message.includes('startup_tasks');
}

function isActiveSubscriptionStatus(status: string | null | undefined) {
  return status === undefined || status === null || ['active', 'trialing', 'past_due'].includes(status);
}

function hasSkippedTournamentSetup(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const task = (value as Record<string, { status?: unknown }>).tournament;
  return task?.status === 'skipped';
}

async function hasNonArchivedTournament(orgId: string) {
  const { data } = await supabaseAdmin
    .from('tournaments')
    .select('id')
    .eq('org_id', orgId)
    .neq('status', 'archived')
    .limit(1)
    .maybeSingle();

  return !!data;
}

async function hasSkippedFirstTournamentWizard(orgId: string) {
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('startup_tasks')
    .eq('id', orgId)
    .single();

  if (isMissingStartupTasksColumn(error)) return false;
  if (error) return false;
  return hasSkippedTournamentSetup(data?.startup_tasks);
}

async function hasExplicitPlanChoice(orgId: string, planId: OrgPlan): Promise<boolean> {
  if (planId !== 'tournament') return true;

  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('startup_tasks')
    .eq('id', orgId)
    .single();

  if (isMissingStartupTasksColumn(error)) return false;
  if (error) return false;
  const tasks = data?.startup_tasks;
  if (!tasks || typeof tasks !== 'object' || Array.isArray(tasks)) return false;
  return (tasks as Record<string, { status?: unknown }>).plan?.status === 'complete';
}

// Request-memoized (cache()) so a single Home load — which resolves access contexts AND lapsed
// workspaces, both keyed on the same userId — runs this membership query once, not twice.
// NB this dedup is LOAD-BEARING, not just perf: getUserAccessContexts (drops lapsed) and
// getLapsedWorkspacesForUser (surfaces lapsed) must observe the SAME subscription_status snapshot,
// or a billing write landing mid-request could show a workspace as both active AND lapsed (or
// neither). Both must stay within one React request scope (server components / route handlers) so
// cache() actually memoizes — don't move either call outside it.
const getActiveMembershipRows = cache(async (userId: string): Promise<ActiveMemberRow[]> => {
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('id, organization_id, role, capabilities, organizations(id, slug, name, plan_id, subscription_status, enabled_addons, account_kind, team_workspace_status, onboarding_completed_at)')
    .eq('user_id', userId)
    .eq('status', 'active');

  return withEffectiveOrgs((data ?? []) as ActiveMemberRow[]);
});

function buildMembershipContext(member: ActiveMemberRow): UserAccessContext | null {
  const org = normalizeOrg(member);
  const slug = org?.slug;
  const orgId = org?.id ?? member.organization_id;
  if (!slug || !orgId) return null;

  const planId = org?.plan_id ?? 'tournament';
  const roleLabel = formatRole(member.role);
  const subscriptionIsActive = isActiveSubscriptionStatus(org?.subscription_status);

  if (member.role === 'official') {
    // A volunteer's card names the role once (the badge) and the jobs they hold ("Scorekeeper · Gate"),
    // and opens the job they hold — the same rule as a bare sign-in (Stage 6, A26; it used to open the
    // scorekeeper for a gate volunteer too, J8-020 / F62).
    const duties = volunteerDuties(volunteerJobOf(member.capabilities));
    return {
      id: `official:${member.id}`,
      kind: 'tournament_official',
      title: org?.name ?? slug,
      subtitle: duties.length > 0 ? duties.join(' · ') : 'Tournament operations',
      detail: '',
      badgeLabel: roleLabel,
      destination: officialHome(slug, member.capabilities),
      sortOrder: 30,
      orgId,
      orgSlug: slug,
      role: member.role,
      planId,
    };
  }

  const accountKind = org?.account_kind ?? 'organization';
  if (isTeamWorkspaceOrg({ accountKind, planId })) {
    if (!subscriptionIsActive) return null;
    return {
      id: `coach-premium:${orgId}`,
      kind: 'coaches_premium',
      isTeamWorkspace: true,
      title: org?.name ?? 'Coaches Portal',
      subtitle: 'Coaches Portal',
      detail: 'Team management',
      badgeLabel: roleLabel,
      destination: `/${slug}/coaches`,
      sortOrder: 20,
      orgId,
      orgSlug: slug,
      role: member.role,
      planId,
    };
  }

  if (member.role === 'coach') {
    if (!subscriptionIsActive) return null;
    const paused = !!org && planPausesPortal(org);
    return {
      id: `coach:${orgId}`,
      kind: 'coaches_premium',
      title: org?.name ?? 'Coaches Portal',
      subtitle: 'Coaches Portal',
      detail: paused ? PAUSED_PLAN_DETAIL : roleLabel,
      ...(paused ? { paused: 'plan' as const } : {}),
      badgeLabel: 'Coach',
      destination: `/${slug}/coaches`,
      sortOrder: 20,
      orgId,
      orgSlug: slug,
      role: member.role,
      planId,
    };
  }

  return {
    id: `org:${member.id}`,
    kind: 'organization',
    title: org?.name ?? slug,
    subtitle: 'Organization access',
    detail: `${formatPlan(planId)} subscription`,
    badgeLabel: roleLabel,
    destination: '',
    sortOrder: 10,
    orgId,
    orgSlug: slug,
    role: member.role,
    planId,
  };
}

function buildCoachAssignmentContext(params: {
  member: ActiveMemberRow;
  assignmentCount: number;
  firstTeamName?: string;
}): UserAccessContext | null {
  const org = normalizeOrg(params.member);
  const slug = org?.slug;
  const orgId = org?.id ?? params.member.organization_id;
  if (!slug || !orgId || params.assignmentCount === 0) return null;
  if (!isActiveSubscriptionStatus(org?.subscription_status)) return null;

  const paused = !!org && planPausesPortal(org);
  const detail = paused
    ? PAUSED_PLAN_DETAIL
    : params.assignmentCount === 1 && params.firstTeamName
      ? params.firstTeamName
      : `${params.assignmentCount} team assignments`;

  return {
    id: `coach:${orgId}`,
    kind: 'coaches_premium',
    title: org?.name ?? 'Coaches Portal',
    subtitle: 'Coaches Portal',
    detail,
    ...(paused ? { paused: 'plan' as const } : {}),
    badgeLabel: 'Coach',
    destination: `/${slug}/coaches`,
    sortOrder: 20,
    orgId,
    orgSlug: slug,
    role: 'coach',
    planId: org?.plan_id ?? 'tournament',
  };
}

function buildTournamentRegistrationContext(summary: TournamentRegistrationSummary): UserAccessContext | null {
  if (summary.teamCount === 0) return null;

  const hasAnyRegistration = (summary.registrationCount ?? 0) > 0;
  const teams = summary.teams ?? [];

  // A coach with exactly ONE team always lands on that team's home — never the flat
  // tournament-records archive nor the hub. The team's own Tournaments tab carries its
  // registration history, so the archive adds nothing for a single-team coach. (Holds
  // whether or not the team has registered for anything yet.)
  if (teams.length === 1) {
    return {
      id: 'coaches-basic:teams',
      kind: 'coaches_basic',
      title: teams[0].name,
      subtitle: 'Coaches Portal',
      detail: 'Team home',
      badgeLabel: 'Coach',
      destination: coachTeamPath(teams[0].id),
      sortOrder: 40,
    };
  }

  // Multiple bare teams (no registration anywhere) → the portal hub, which lists them.
  if (!hasAnyRegistration) {
    return {
      id: 'coaches-basic:teams',
      kind: 'coaches_basic',
      title: 'Your teams',
      subtitle: 'Coaches Portal',
      detail: `${summary.teamCount} teams`,
      badgeLabel: 'Coach',
      destination: COACHES_HOME_PATH,
      sortOrder: 40,
    };
  }

  // Multiple teams with registrations → the cross-team tournament-records archive.
  const tournamentLabel = summary.tournamentCount === 1 ? '1 tournament' : `${summary.tournamentCount} tournaments`;
  const teamLabel = `${summary.teamCount} teams`;

  return {
    id: 'coaches-basic:tournament-records',
    kind: 'coaches_basic',
    title: 'Coaches Portal',
    subtitle: 'Tournament records',
    detail: `${teamLabel} across ${tournamentLabel}`,
    badgeLabel: 'Coach',
    destination: COACHES_TOURNAMENTS_PATH,
    sortOrder: 40,
  };
}

/**
 * Unified-app Phase 2: a signed-in account that follows any team/tournament/org gets a
 * "Following" context routing to the Follows feed. Follows cross orgs freely and are NOT
 * org memberships (no single-org constraint). Null when the account follows nothing.
 */
function buildFanContext(summary: { followCount: number }): UserAccessContext | null {
  if (summary.followCount === 0) return null;
  return {
    id: 'fan:following',
    kind: 'fan',
    title: 'Following',
    subtitle: 'Teams you follow',
    detail: summary.followCount === 1 ? '1 team' : `${summary.followCount} teams`,
    badgeLabel: 'Fan',
    destination: '/following',
    sortOrder: 50,
  };
}

/**
 * A coach with no linked teams/registrations but with admin-added / imported registrations
 * waiting to be claimed by email. Routes them to the portal hub (where the claim prompt
 * lives) instead of the zero-context /start front door — closing the empty-portal gap.
 */
function buildClaimableContext(claimableCount: number): UserAccessContext | null {
  if (claimableCount <= 0) return null;
  return {
    id: COACHES_CLAIMABLE_CONTEXT_ID,
    kind: 'coaches_basic',
    title: 'Coaches Portal',
    subtitle: claimableCount === 1 ? '1 team to claim' : `${claimableCount} teams to claim`,
    detail: 'A team registered with your email is ready to claim.',
    badgeLabel: 'Coach',
    destination: COACHES_HOME_PATH,
    sortOrder: 40,
  };
}

/**
 * A member limited to some levels who runs them (Team Structure Stage 2a: `org_member_rep_group_scopes` rows and
 * `organization_members.runs_rep_groups`), on a plan with Rep teams they can open. Never an owner, admin or treasurer
 * (never limited). A failed read is "no": they land on the hub, never somewhere they can't open.
 */
async function runsALevel(member: MemberRow, org: EntitlementOrg): Promise<boolean> {
  if (!member.id || GROUP_UNSCOPED_ROLES.includes(member.role as OrgRole)) return false;
  if (!canOpenModule({ role: member.role as OrgRole, capabilities: member.capabilities ?? null }, org, 'module_rep_teams')) return false;
  const [scopes, runs] = await Promise.all([
    supabaseAdmin.from('org_member_rep_group_scopes').select('group_id', { count: 'exact', head: true }).eq('member_id', member.id),
    supabaseAdmin.from('organization_members').select('runs_rep_groups').eq('id', member.id).maybeSingle<{ runs_rep_groups: boolean }>(),
  ]);
  return !scopes.error && (scopes.count ?? 0) > 0 && !runs.error && runs.data?.runs_rep_groups === true;
}

/** Compute the post-login destination for a single active org membership. */
export async function getDestinationForMembership(member: MemberRow, userId: string): Promise<string> {
  const org = normalizeOrg(member);
  const slug = org?.slug;

  if (!slug) return '/start/tournament';

  const orgId = org?.id ?? member.organization_id;
  const planId = org?.plan_id;
  const accountKind = org?.account_kind ?? 'organization';
  const role = member.role;

  // A volunteer lands on the job they hold (Stage 6, A26) — one rule, `volunteerHome`.
  const volunteer = volunteerHome(slug, role, member.capabilities);
  if (volunteer) return volunteer;

  const isTeamWorkspace = isTeamWorkspaceOrg({ accountKind, planId: planId ?? 'tournament' });
  // A coach-only member of a club lands in the Coaches Portal — what sign-in's own card for that row opens
  // (`buildMembershipContext`, the `coach` branch). Sign-in never asks this function about such a row, but the accept
  // paths do (`destinationAfterAccept`: a coach who re-opens an old invitation), and sent them to the club's empty
  // Overview (Stage 13b B3, owner 2026-11-07). A team workspace keeps its own branch below.
  if (role === 'coach' && !isTeamWorkspace) return `/${slug}/coaches`;

  if (isTeamWorkspace) {
    return getStandaloneAdminHref({
      id: orgId, slug, accountKind, planId: planId ?? 'tournament',
      subscriptionStatus: org?.subscription_status as EntitlementOrg['subscriptionStatus'],
      enabledAddons: org?.enabled_addons ?? [],
    }, userId, role as OrgRole, member.capabilities ?? null);
  }

  const onboardingCompletedAt = org?.onboarding_completed_at ?? null;
  // "Tournament-only" is decided from the PLAN (ruling D8) — the same helper the admin hub calls.
  const entitlementOrg = {
    planId: (planId ?? 'tournament') as OrgPlan,
    subscriptionStatus: 'active' as const,
    enabledAddons: org?.enabled_addons ?? [],
  };
  // Onboarding is the OWNER's (its page sends everyone else straight back to /admin). Routing a
  // non-owner there was one half of the J10-014 loop: /admin → onboarding → /admin → …
  const isOwner = role === 'owner';

  if (orgId && isTournamentOnlyWorkspace(entitlementOrg)) {
    if (await hasNonArchivedTournament(orgId)) {
      return `/${slug}/admin/tournaments/dashboard`;
    }

    if (!isOwner || await hasSkippedFirstTournamentWizard(orgId)) {
      return `/${slug}/admin/tournaments`;
    }

    if (onboardingCompletedAt) {
      return `/${slug}/admin/tournaments`;
    }

    const planChosen = await hasExplicitPlanChoice(orgId, planId ?? 'tournament');
    return planChosen
      ? `/${slug}/admin/onboarding?continueSetup=1`
      : `/${slug}/admin/onboarding?choosePlan=1`;
  }

  // A role that runs ONE program starts in it (Stage 1 specimen 6: "accepting lands Jordan where a
  // Treasurer starts, Accounting" — J10-011). Everyone else starts on the hub. ONE rule, shared with the
  // "not yours" screen's door home (lib/member-home.ts, Club Tier Stage 13a).
  const programHome = programHomePath(slug, role, entitlementOrg);
  if (programHome) return programHome;

  // Someone who RUNS some of the club's levels lands on Rep teams, their work (Team Structure Stage 2a, drawing tab 3 note
  // 1). Someone who only looks keeps the hub.
  if (await runsALevel(member, entitlementOrg)) return `/${slug}/admin/rep-teams`;

  // A Club owner who has not finished setting up lands on the club's setup checklist (A11,
  // specimen 10) rather than an empty hub. Everyone else — and the owner once setup is done or
  // dismissed — lands on the hub.
  if (isOwner && !onboardingCompletedAt && isClubPlan(planId)) {
    return `/${slug}/admin/onboarding?plan=club`;
  }

  return `/${slug}/admin`;
}

/**
 * A user with no *active* access context may still have a pending invite
 * (`organization_members.status = 'invited'`) — e.g. an admin who was added but
 * signed in via the normal login instead of the emailed accept-invite link, so
 * their row was never flipped to 'active'. Returns the org slug to route them to
 * `/auth/accept-invite`, or null if they have no pending invite.
 *
 * NOTE: `getActiveMembershipRows` filters `.eq('status', 'active')`, so invited
 * rows are invisible to the context/destination resolver. Callers that would
 * otherwise fall through to the zero-context `/start` front door should check
 * this first so a pending invitee finishes acceptance instead of being told to
 * create a brand-new organization.
 */
export async function findInvitedMembershipSlug(userId: string): Promise<string | null> {
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('organizations(slug)')
    .eq('user_id', userId)
    .eq('status', 'invited')
    // Only a LIVE invitation can be finished (P2c): a run-out one is refused at accept-invite.
    .gte('invited_at', invitationLapseCutoff())
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  const relation = (data as { organizations: OrgRelation | OrgRelation[] | null }).organizations;
  const org = Array.isArray(relation) ? relation[0] : relation;
  return org?.slug ?? null;
}

/**
 * A suspended membership for this user, if any (J10-019). `getActiveMembershipRows` filters
 * `.eq('status','active')`, so a suspended member resolves to ZERO contexts and the destination
 * resolver would otherwise route them to `/start` (org-creation) — and any layout `next` re-loops
 * them through login forever. Callers detect suspension here to route to `/auth/suspended` instead.
 * Returns the org name/slug for the suspended page's "contact your admin" message, or null.
 */
export async function findSuspendedMembershipOrg(userId: string): Promise<{ name: string | null; slug: string | null } | null> {
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('organizations(name, slug)')
    .eq('user_id', userId)
    .eq('status', 'suspended')
    .limit(1)
    .maybeSingle();

  if (!data) return null;
  const relation = (data as { organizations: OrgRelation | OrgRelation[] | null }).organizations;
  const org = Array.isArray(relation) ? relation[0] : relation;
  if (!org) return null;
  return { name: org.name ?? null, slug: org.slug ?? null };
}

/**
 * WHY A WORKSPACE IS PAUSED FOR THIS PERSON — the one place that says so (hide-a-paused-workspace, mig 456).
 *   'lapsed' — the club's / portal's subscription lapsed (Home's "Reactivate" card);
 *   'plan'   — the subscription is fine but the club's PLAN no longer carries the Coaches Portal (a paused coach card);
 *   null     — working, or not a coaching place for this person (an admin who coaches nothing has no card to hide).
 * Only a COACH'S places pause: a volunteer or an admin with no team is never "paused" by a plan that lacks the portal.
 */
async function pauseOfMember(member: ActiveMemberRow, userId: string): Promise<'lapsed' | 'plan' | null> {
  const org = normalizeOrg(member);
  if (!org || member.role === 'official') return null;
  const teamWorkspace = isTeamWorkspaceOrg({ accountKind: org.account_kind, planId: org.plan_id ?? 'tournament' });
  if (!isActiveSubscriptionStatus(org.subscription_status)) {
    // The same two cases the "Reactivate" card exists for (see getLapsedWorkspacesForUser).
    return teamWorkspace || member.role === 'coach' ? 'lapsed' : null;
  }
  if (!planPausesPortal(org)) return null;
  const orgId = org.id ?? member.organization_id;
  const coaches = member.role === 'coach' || (orgId ? (await getCoachingAssignmentsForUser(orgId, userId)).length > 0 : false);
  return coaches ? 'plan' : null;
}

export interface HiddenWorkspace { orgId: string; orgName: string }

/**
 * The hides that APPLY right now, and the ones to show on Home's "Hidden" line. A hide applies only while the workspace is
 * paused for the person; one that no longer does (the club came back, or they are no longer a coach there) is deleted, so a
 * later pause is not hidden before they have seen it. Request-memoized, like the membership rows it reads.
 */
const getHiddenWorkspaceState = cache(async (userId: string): Promise<{ applying: Set<string>; list: HiddenWorkspace[] }> => {
  const hiddenIds = await readHiddenOrgIds(userId);
  const applying = new Set<string>();
  const list: HiddenWorkspace[] = [];
  if (hiddenIds.size === 0) return { applying, list };
  const members = await getActiveMembershipRows(userId);
  const stale: string[] = [];
  for (const orgId of hiddenIds) {
    const member = members.find(m => (normalizeOrg(m)?.id ?? m.organization_id) === orgId);
    const org = member ? normalizeOrg(member) : null;
    if (member && org && await pauseOfMember(member, userId)) {
      applying.add(orgId);
      list.push({ orgId, orgName: org.name ?? org.slug ?? 'Workspace' });
    } else {
      stale.push(orgId);
    }
  }
  await dropStaleHiddenWorkspaces(userId, stale);
  return { applying, list: list.sort((a, b) => a.orgName.localeCompare(b.orgName)) };
});

/** The workspaces this person has hidden that are still paused — Home's "Hidden" line, each with a Show. */
export async function getHiddenWorkspaces(userId: string): Promise<HiddenWorkspace[]> {
  return (await getHiddenWorkspaceState(userId)).list;
}

/** Whether this person may hide this workspace: only a PAUSED one (never a working workspace — a hide there would
 *  silently remove a door they use). The hide route asks this before writing. */
export async function canHideWorkspace(userId: string, orgId: string): Promise<boolean> {
  const members = await getActiveMembershipRows(userId);
  const member = members.find(m => (normalizeOrg(m)?.id ?? m.organization_id) === orgId);
  return !!member && (await pauseOfMember(member, userId)) !== null;
}

/** A workspace whose subscription has lapsed and which therefore VANISHES from the active
 *  context list (team-workspace + coach-role memberships return null in buildMembershipContext
 *  when the subscription isn't active). Unified Home surfaces these as an explicit degraded
 *  "reactivate" card so a paused workspace is never silently omitted from the front door (§3c). */
export interface LapsedWorkspace {
  orgId: string;
  orgSlug: string;
  orgName: string;
  planLabel: string;
  /** Where the reactivate card points — the coaches portal, which carries the reactivation prompt. */
  destination: string;
}

export async function getLapsedWorkspacesForUser(userId: string): Promise<LapsedWorkspace[]> {
  // Reuses the cache()-memoized membership rows (no extra query when getUserAccessContexts also
  // runs this request). The eligibility test below is the INVERSE of buildMembershipContext's
  // drop conditions (team-workspace or coach role + inactive subscription → returns null there) —
  // keep the two in step if a workspace-eligibility rule changes.
  const members = await getActiveMembershipRows(userId);
  const out: LapsedWorkspace[] = [];
  // A Coaches Portal staff gave free time is stored cancelled for its whole life, and when the free days run out it reads
  // lapsed here. It is not a subscription that lapsed: the coach's portal screen says "Your free time has ended" with one
  // Keep Premium door, and a "Subscription lapsed · Reactivate" card on Home would contradict it (Stage 4b review).
  const candidateOrgIds = members
    .map(m => normalizeOrg(m)?.id ?? m.organization_id)
    .filter((id): id is string => !!id);
  const { data: givenRows, error: givenError } = candidateOrgIds.length
    ? await supabaseAdmin
      .from('team_workspaces')
      .select('workspace_org_id')
      .in('workspace_org_id', candidateOrgIds)
      .not('free_time_given_at', 'is', null)
      .eq('billing_mode', 'platform_override')
    : { data: [], error: null };
  // The front door never fails on this read: without it the card simply shows as it did before.
  if (givenError) console.error('[user-contexts] could not tell which portals staff gave free time:', givenError.message);
  const staffGivenOrgIds = new Set((givenRows ?? []).map(r => r.workspace_org_id as string));
  // A card this person hid stays out of the list; Home's "Hidden" line carries it, with a Show.
  const { applying: hiddenOrgIds } = await getHiddenWorkspaceState(userId);
  for (const member of members) {
    const org = normalizeOrg(member);
    const slug = org?.slug;
    const orgId = org?.id ?? member.organization_id;
    if (!slug || !orgId) continue;
    // Still active → not lapsed (org-admin/official contexts also never vanish on lapse).
    if (isActiveSubscriptionStatus(org?.subscription_status)) continue;
    if (staffGivenOrgIds.has(orgId)) continue;
    if (hiddenOrgIds.has(orgId)) continue;
    const planId = org?.plan_id ?? 'tournament';
    const accountKind = org?.account_kind ?? 'organization';
    // Only the contexts that actually disappear on lapse need the reactivate card.
    if (!isTeamWorkspaceOrg({ accountKind, planId }) && member.role !== 'coach') continue;
    out.push({
      orgId,
      orgSlug: slug,
      orgName: org?.name ?? slug,
      planLabel: formatPlan(planId),
      destination: `/${slug}/coaches`,
    });
  }
  return out;
}

export async function getUserAccessContexts(user: {
  id: string;
  email?: string | null;
}): Promise<UserAccessContext[]> {
  const [members, registrationSummary, fanSummary, leagueTeams, hidden, instructorPlaces] = await Promise.all([
    getActiveMembershipRows(user.id),
    getBasicCoachTournamentSummary({ userId: user.id, email: user.email }),
    getFanFollowSummary(user.id),
    // Club Tier 9c: built from the coach's own rows (league_team_coaches), not a role, so a registrar who coaches a
    // team keeps their desk card and gains this one. A read that fails costs the card, never the sign-in.
    getCoachTeamCards(user.id).catch(() => []),
    // The paused workspaces this person chose to hide (hide-a-paused-workspace, mig 456) — never fails the sign-in.
    getHiddenWorkspaceState(user.id).catch(() => ({ applying: new Set<string>(), list: [] as HiddenWorkspace[] })),
    // A camp instructor's clubs (owner 2026-12-22): from their own accepted lines, never a membership. A failed read costs the card.
    readInstructorPlaces(user.id).catch(err => { console.error('[user-contexts] instructor places read failed:', err); return []; }),
  ]);

  const assignmentEntries = await Promise.all(
    members.map(async (member) => {
      const org = normalizeOrg(member);
      const orgId = org?.id ?? member.organization_id;
      if (!orgId) return [member.id, [] as CoachingAssignment[]] as const;
      const assignments = isTeamWorkspaceOrg({ accountKind: org?.account_kind, planId: org?.plan_id })
        ? await getCoachPortalAssignments(orgId, user.id, true)
        : await getCoachingAssignmentsForUser(orgId, user.id);
      return [member.id, assignments] as const;
    })
  );
  const assignmentsByMemberId = new Map(assignmentEntries);

  const contexts: UserAccessContext[] = [];

  for (const member of members) {
    const membershipContext = buildMembershipContext(member);
    if (!membershipContext) continue;

    if (membershipContext.kind === 'organization' || membershipContext.isTeamWorkspace) {
      membershipContext.destination = await getDestinationForMembership(member, user.id);
    }
    contexts.push(membershipContext);

    if (membershipContext.kind !== 'organization') continue;

    const assignments = assignmentsByMemberId.get(member.id) ?? [];
    const coachContext = buildCoachAssignmentContext({
      member,
      assignmentCount: assignments.length,
      firstTeamName: assignments[0]?.teamName,
    });
    if (coachContext) contexts.push(coachContext);
  }

  // A paused card this person hid is not drawn (it comes back by itself when the club does). Only a PAUSED card is ever
  // dropped here — a working workspace can never be hidden.
  for (let i = contexts.length - 1; i >= 0; i--) {
    const c = contexts[i];
    if (c.paused && c.orgId && hidden.applying.has(c.orgId)) contexts.splice(i, 1);
  }

  for (const team of leagueTeams) {
    contexts.push({
      id: `league-coach:${team.teamId}`,
      kind: 'house_league_coach',
      title: team.teamName,
      subtitle: `${team.orgName} · ${team.divisionName}`,
      detail: team.seasonName,
      badgeLabel: 'Coach',
      destination: leagueCoachTeamPath(team.orgSlug, team.seasonSlug, team.teamId),
      sortOrder: 25,
      orgId: team.orgId,
      orgSlug: team.orgSlug,
    });
  }

  const tournamentContext = buildTournamentRegistrationContext(registrationSummary);
  if (tournamentContext) contexts.push(tournamentContext);

  // Admin-added / CSV-imported teams have no link row, so a coach with NO context at all would
  // otherwise hit the zero-context /start front door. ONLY when the user has no context
  // whatsoever (no org membership, no coach team, no official role) do we run the email-match
  // scan to surface a claimable registration and route them to the portal hub. Org owners /
  // admins / officials (>=1 context) never pay for this scan; the /coaches hub fetches the
  // claim prompt independently, so multi-context coaches still discover claimables there.
  if (contexts.length === 0) {
    const claimableCount = await countClaimableRegistrationsForUser(user.id, user.email);
    const claimableContext = buildClaimableContext(claimableCount);
    if (claimableContext) contexts.push(claimableContext);
  }

  // A camp instructor's card per club (owner 2026-12-22, after walk §717 E): opens My sessions. Pushed AFTER the zero-context scan
  // so an instructor's card never changes who pays for it; sign-in leaves it out (`isOwnWorkspace`), so they land on Home, where it is.
  for (const place of instructorPlaces) {
    contexts.push({
      id: `camp-instructor:${place.orgSlug}`,
      kind: 'camp_instructor',
      title: place.orgName,
      subtitle: joinWithAnd(place.camps),
      detail: '',
      badgeLabel: 'Instructor',
      destination: instructorPath(place.orgSlug),
      sortOrder: 35,
      // No orgId / orgSlug: see the kind's note.
    });
  }

  // Fan-follows are a peer relationship (cross-org, not a membership) — surfaced after the
  // operator contexts + the zero-context claimable scan, so it coexists with any coach/admin
  // hats. It never decides where sign-in lands (lib/auth-destination.ts): a fan-only account
  // lands on Home, and a follow beside one workspace leaves that person in their workspace.
  const fanContext = buildFanContext(fanSummary);
  if (fanContext) contexts.push(fanContext);

  return contexts.sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.title.localeCompare(b.title);
  });
}

/** Per-request memoized variant — server components that each need the contexts in the
 *  same render tree (e.g. the consumer shell layout AND the /account page) share one
 *  resolution instead of running the multi-query aggregate twice. Keyed on primitives
 *  (React cache() compares arguments by identity). */
export const getUserAccessContextsCached = cache(
  (userId: string, email: string) => getUserAccessContexts({ id: userId, email }),
);

/** The one definition of "this account coaches something" (Basic or Premium —
 *  claimable email-matched teams count via the coaches_basic context). */
export function hasCoachAccess(contexts: UserAccessContext[]): boolean {
  return contexts.some(c => c.kind === 'coaches_basic' || c.kind === 'coaches_premium');
}

/** The one definition of "this account's primary org workspace" (Desktop Public UX
 *  Phase 1, WI-3): contexts arrive pre-sorted (sortOrder, then title), so the first
 *  organization context with a resolved destination IS the primary workspace. Drives
 *  the persistent Admin Area door in the chrome. */
export function getPrimaryOrgDestination(contexts: UserAccessContext[]): string | null {
  // Derived through the doors list (not a parallel find) so the primary door and the
  // Workspaces popover's first Admin Area row are the same value by construction.
  return workspaceDoorsFromContexts(contexts).find(d => d.kind === 'organization')?.href ?? null;
}

/**
 * The SAME primary organization the door above points at, described by plan and billing screen
 * (top-nav repair R4, 2026-08-01). The pricing page uses it to stop sending a signed-in operator
 * into the sign-up funnel for a plan their org already has: their current tier is marked, and
 * every plan CTA deep-links to the billing screen where a plan change actually happens.
 *
 * Ordered off the same doors list as `getPrimaryOrgDestination`, so "your plan" and "your Admin
 * Area door" can never describe two different orgs for a multi-org account. Costs no query — the
 * plan and slug already ride the access contexts.
 */
export function getPrimaryOrgPlanContext(
  contexts: UserAccessContext[],
  /** The primary org door, when the caller has already resolved it (the role-summary route has).
   *  Passing it shares the one answer instead of re-deriving the doors list a second time — which
   *  is also what makes "same org" true by construction rather than by two lookups agreeing. */
  primaryOrgHref: string | null = getPrimaryOrgDestination(contexts),
): { planId: string | null; billingHref: string | null } {
  // Preserve the primary organization's precedence for a multi-workspace account. A standalone
  // owner has no organization context/Admin door; pricing still knows their own paid workspace.
  const org = primaryOrgHref
    ? contexts.find(c => c.kind === 'organization' && c.destination === primaryOrgHref)
    : contexts.find(c => c.kind === 'coaches_premium' && c.isTeamWorkspace && hasBillingAccess(c.role as OrgRole, null));
  if (!org?.orgSlug) return { planId: null, billingHref: null };
  const planId = typeof org.planId === 'string' ? org.planId : null;
  return {
    planId,
    billingHref: getBillingHref({ slug: org.orgSlug, planId, accountKind: org.isTeamWorkspace ? 'team_workspace' : undefined, name: org.title }),
  };
}

/** The one definition of "a workspace" (Nav Unification Stage A): every context kind
 *  except the fan/Following card — exactly the set Home's Workspaces section renders.
 *  Every door, gate, or count that asks "how many places does this account hold" must
 *  derive from this filter, never from its own query, so no chrome can ever disagree
 *  with Home's canonical list. */
export function filterWorkspaceContexts(contexts: UserAccessContext[]): UserAccessContext[] {
  return contexts.filter(c => c.kind !== 'fan');
}

/** One chrome door per workspace (Nav Unification Stage D.2) — the rows the Workspaces
 *  popover renders. Serializable (crosses the RSC boundary as a plain prop) and derived
 *  from the same filter as Home's cards, so the popover can never disagree with Home. */
export interface WorkspaceDoor {
  kind: UserAccessContextKind;
  /** Family eyebrow, matching Home's card caps (Admin Area / Coaches Portal / Tournament). */
  label: string;
  /** The place's own name (org / team / portal). */
  title: string;
  href: string;
}

export function workspaceDoorsFromContexts(contexts: UserAccessContext[]): WorkspaceDoor[] {
  // The menu is the places you can GO. A paused workspace opens a wall, so it stays on Home (labelled, hideable) and is
  // not a door here — the "All workspaces" row leads to it.
  return filterWorkspaceContexts(contexts)
    .filter(c => c.destination && !c.paused)
    .map(c => ({ kind: c.kind, label: WORKSPACE_KIND_LABEL[c.kind], title: c.title, href: c.destination }));
}

/**
 * The Workspaces pill's list for this person — exactly `/api/me/role-summary`'s `workspaces` (the same request-cached contexts,
 * the same builder; a failed read is an empty list there too). The two portal layouts read it on the server and hand it to their
 * strips (Lighter page loads 4a), so a portal open no longer asks the route; the route stays for the surfaces that resolve
 * identity in the browser (the public and tournament pages).
 */
export async function readWorkspaceDoors(userId: string, email: string | null | undefined): Promise<WorkspaceDoor[]> {
  const contexts = email ? await getUserAccessContextsCached(userId, email).catch(() => []) : [];
  const doors = workspaceDoorsFromContexts(contexts);
  // The multi-hat count (`/api/me/role-summary`'s Stage A line, NAV_UNIFICATION_PLAN §6): the portals' strips asked that route
  // on every full load and now take this list from their layout (Lighter page loads 4a), so the line is written here too, or
  // the share would be undercounted. Same line, same doors list.
  console.log(`[metric] multi_hat user=${userId} places=${doors.length} kinds=${doors.map(w => w.kind).join(',') || 'none'}`);
  return doors;
}
