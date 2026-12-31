import { createServerClient } from '@supabase/ssr';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { supabaseAdmin } from './supabase-admin';
import type { Organization, OrgPlan, OrgRole } from './types';
import type { User } from '@supabase/supabase-js';
import { hasCapability } from './roles';
import type { Capability } from './roles';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { assertSafeSupabaseServerEnvironment } from './supabase-safety';
import { getEffectiveTournamentLimit, getEffectiveTeamLimit } from './plan-config';
import { applyEntitlementGrants } from './entitlement-grants';
import { isOrgBillingSuspended, OrgBillingSuspendedError } from './org-billing-access';
import { LOCKED_RESULTS } from './tournament-status-words';
import { GROUP_UNSCOPED_ROLES, LIMIT_BARRED_CAPS, capabilitiesForLimited, levelLimitFrom, runsEveryLevelGrant, tournamentLimitFrom, type LevelLimit } from './member-access';
import { storedCutoffs } from './born-years';
import { sanitizeCoachNamesPolicy } from './coach-names-policy';
import { sanitizeTournamentLookPolicy } from './tournament-look';
import { readSessionTwoStep, type SessionTwoStep } from './two-step-session';
import { requiredSeatNeed, seatTwoStepRequirement, type OrgTwoStepFacts, type SeatRequirement } from './two-step-rule';
import { TwoStepRequiredError } from './two-step-gate';
import { sharedRead } from './batch-shared-reads';
import { orgTimeZone } from './timezone';

export interface AuthContext {
  user: User;
  org: Organization;
}

type AuthContextOptions = {
  orgSlug?: string;
  /**
   * Fail-closed switch (J3-012). When true, a missing `orgSlug` resolves to NO org
   * (returns null) instead of falling back to the caller's first membership row.
   * Every admin route under app/api/admin/** and every coach route under
   * app/api/coaches/[orgSlug]/** MUST set this so a multi-org user can never have a
   * read/write silently land in whichever org sorts first. Orgless callers that
   * genuinely mean "the user's own org" (billing, /api/auth/me) deliberately leave it
   * off and keep the first-membership fallback. A lint guard
   * (scripts/check-admin-org-context.mjs) enforces the admin-route half.
   */
  requireOrgSlug?: boolean;
  /**
   * Billing rail opt-out (owner ruling 2026-08-06). By DEFAULT a cancelled organization cannot
   * reach any authenticated org route — `getAuthContext` throws `OrgBillingSuspendedError` and
   * `withObservability` answers 402. Routes that must keep working while cancelled set this true.
   *
   * That is a SHORT list and it is pinned by `tests/unit/org-billing-access-guard.test.ts`:
   * the comeback path (everything under /api/billing), the identity/nav resolution the app shell
   * cannot render without (/api/auth/me, /api/org-context), the two reads the billing PAGE itself
   * makes, and the feedback door (a cancelled customer must still be able to reach us).
   *
   * ⚠ Adding a call site fails that test until the list is edited — which is the decision point.
   * Ask: would this still be honest if the cancel dialog listed it under "will shut down"?
   */
  allowSuspendedOrg?: boolean;
};

export interface AuthContextWithScope extends AuthContext {
  role: OrgRole;
  capabilities: Record<string, boolean> | null;
  /** null = unrestricted (owner, or user with zero assignment rows) */
  assignedTournamentIds: string[] | null;
}

type AuthOrgRow = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  /** The logo's width / height (mig 458); the select is `*`. */
  logo_aspect?: number | null;
  plan_id: OrgPlan;
  tournament_limit: number | null;
  team_limit: number | null;
  subscription_status: Organization['subscriptionStatus'] | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  /** The trial's last day, or the next renewal; the select is `*`. */
  current_period_end?: string | null;
  /** Plans & pricing Stage 0, Part 6: the cycle and what the subscription charges, for Plan & billing's price line. */
  subscription_period?: 'monthly' | 'annual' | null;
  subscription_amount_cents?: number | null;
  subscription_currency?: string | null;
  is_public: boolean | null;
  created_at: string;
  require_score_finalization: boolean | null;
  onboarding_completed_at: string | null;
  enabled_addons: string[] | null;
  contact_email: string | null;
  account_kind: Organization['accountKind'] | null;
  team_workspace_status: Organization['teamWorkspaceStatus'] | null;
  is_discoverable: boolean | null;
  /** The preview marker (mig 535; Track P). Optional so an unapplied migration reads false. */
  is_preview?: boolean | null;
  /** Club Shared Book (mig 227). Optional on the row type so an unapplied migration reads as
   *  undefined → false rather than throwing; the gate must fail CLOSED, never open. */
  club_book_sharing_enabled?: boolean | null;
  /** When birthdays count from (mig 349); the select is `*`, so it is here once the column exists. */
  birthday_cutoffs?: unknown;
  /** When an owner or admin checked the club's age list (mig 596, Team Structure Stage 1); the select is `*`. */
  age_groups_checked_at?: string | null;
  /** Who the club lists as a coach (mig 352); the select is `*`. */
  coach_names_policy?: unknown;
  tournament_look_policy?: unknown;
  /** The club's clock (mig 674, Club time zone Stage 1); the select is `*`. */
  time_zone?: string | null;
  /** The club's public look. The row is read with `*`, so these are always present. */
  theme_preset?: string | null;
  theme_primary?: string | null;
  theme_accent?: string | null;
  theme_font?: string | null;
  theme_card_style?: string | null;
  hero_banner_url?: string | null;
} & OrgTwoStepFacts;

type AuthMemberOrgRow = {
  /** 'invited' | 'active' — suspended rows never reach here (filtered in the query). */
  status?: string | null;
  /** The seat, for the two-step rule (an accepted row's role is the seat it holds). */
  role?: string | null;
  organizations: AuthOrgRow | null;
};

/**
 * The session's user (getAuthenticatedUser, below), or null.
 *
 * ⚠ REQUEST-CACHED. `getAuthContext` calls this as its first step, so any caller that ALSO needs
 * the raw user in the same request (the coaches layout, which must tell "no session" apart from
 * "session with no membership here") would otherwise pay a second round-trip to the auth service —
 * on the signed-out path, which is the common one. A user cannot change mid-request, so deduping
 * is behaviour-preserving. Takes no arguments, so `cache()` keys trivially.
 *
 * Note: route handlers that call this outside a React render scope simply get no dedup — never
 * different data. The invite routes that call an identically-named helper twice per handler define
 * their OWN local copy and are unaffected either way.
 *
 * getSessionTwoStep: the session's two-step facts (lib/two-step-session.ts), REQUEST-CACHED like the user below. Null = nobody signed in.
 * The seat checks in getAuthContext read it; so do the account and sign-in routes that must see a session which has
 * not typed its code yet (the code step itself, a backup code).
 */
export const getSessionTwoStep = cache(async (): Promise<SessionTwoStep | null> => {
  assertSafeSupabaseServerEnvironment('API user auth Supabase client');

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return cookieStore.getAll(); },
        setAll() {},
      },
    }
  );

  return readSessionTwoStep(supabase);
});

/**
 * The session's user, or null — null too when the person has two-step on and this session has not typed the code
 * (Board Ready · two-step sign-in: a password alone opens nothing).
 */
export const getAuthenticatedUser = cache(async (): Promise<User | null> => {
  const state = await getSessionTwoStep();
  return state?.passed ? state.user : null;
});

/** The path the request is for (the proxy's own x-pathname / x-search), so a page sent to the code step comes back. */
async function requestPathForReturn(): Promise<string | null> {
  try {
    const h = await headers();
    const path = h.get('x-pathname');
    if (!path || path.startsWith('/api/')) return null;
    return path + (h.get('x-search') ?? '');
  } catch {
    return null;
  }
}

/**
 * ⚖ A REQUIRED SEAT (Board Ready · two-step sign-in, Part 1). When this org's switch covers the person's accepted seat
 * and its 14 days have passed, the session must have two-step on, and a code typed in the last 30 days. Otherwise this
 * throws TwoStepRequiredError: a 401 in a route, a redirect to the code or set-up step in a page. Only THIS org's screens
 * wait; the person's other places stay open (drawings tab 8). Test organizations and a coach's own team workspace never
 * require it (lib/two-step-rule.ts).
 */
async function assertTwoStepForSeat(orgRow: OrgTwoStepFacts & { id: string }, membership: AuthMemberOrgRow, state: SessionTwoStep) {
  const userId = state.user.id;
  if (membership.status !== 'active') return;
  const covered = seatTwoStepRequirement(orgRow, membership.role, null);
  if (covered.kind === 'none') return;
  // The person's own start in this club (a seat accepted after the switch, Part 3) can only move the deadline later.
  let req: SeatRequirement = covered;
  if (covered.kind === 'required') {
    const { data: grace } = await supabaseAdmin
      .from('two_step_grace')
      .select('starts_at')
      .eq('user_id', userId)
      .eq('organization_id', orgRow.id)
      .maybeSingle();
    if (grace?.starts_at) req = seatTwoStepRequirement(orgRow, membership.role, grace.starts_at as string);
  }
  if (req.kind !== 'required') return;
  // The SAME session read the caller resolved the user from (cache() does not dedupe in a route handler, and a second
  // read that failed must never skip the requirement).
  const need = requiredSeatNeed(state);
  if (need) throw new TwoStepRequiredError(need, await requestPathForReturn());
}

/**
 * Deterministic "home" org for the orgless fallback (decision 2026-06-19). Prefers a real
 * organization over the user's own Coaches Portal stub (team_workspace), then the earliest-created
 * org — so a multi-membership user always resolves to the same workspace instead of whichever row
 * the DB happens to return first. Returns undefined when the user has no non-null org membership.
 */
function pickHomeMembership(rows: AuthMemberOrgRow[]): AuthMemberOrgRow | undefined {
  const withOrg = rows.filter((row): row is AuthMemberOrgRow & { organizations: AuthOrgRow } => row.organizations !== null);
  if (withOrg.length <= 1) return withOrg[0];
  const isTeamWorkspace = (o: AuthOrgRow) => isTeamWorkspaceOrg({ accountKind: o.account_kind, planId: o.plan_id });
  return [...withOrg].sort((a, b) => {
    // A membership the person has ACCEPTED before one still waiting on them (J10-006): a pending
    // invite is not a workspace yet, and the role-aware gates below refuse it.
    const ap = a.status === 'invited' ? 1 : 0;
    const bp = b.status === 'invited' ? 1 : 0;
    if (ap !== bp) return ap - bp;
    const at = isTeamWorkspace(a.organizations) ? 1 : 0;
    const bt = isTeamWorkspace(b.organizations) ? 1 : 0;
    if (at !== bt) return at - bt;                                                  // real org before Coaches Portal stub
    return a.organizations.created_at.localeCompare(b.organizations.created_at);    // earliest-created first
  })[0];
}

/**
 * The person's memberships, each with its club, ONCE PER SERVER PASS (Lighter page loads Stage 2). A page's layouts and the
 * page itself each ask `getAuthContext`; before this every one of them re-read the same rows. React `cache()` is per
 * request: a new request reads fresh, and a route handler (no render scope) reads every time, as before. Never a module or
 * cross-request cache — the rows are one person's access. Callers only read the rows (`find`, a sorted COPY).
 * Uses the admin client (the anon client can't read organization_members under RLS). Suspended members are treated as
 * unauthenticated — all routes return 401.
 */
const readMemberOrgRows = cache(async (userId: string): Promise<AuthMemberOrgRow[] | null> => {
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('status, role, organizations(*)')
    .eq('user_id', userId)
    .neq('status', 'suspended')
    .returns<AuthMemberOrgRow[]>();
  return data;
});

/**
 * Extracts the authenticated user and their organization from the request session cookie.
 * Returns null if the request is unauthenticated or the user has no org.
 * Use in all /api/admin/* route handlers before touching the database.
 *
 * Inside the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`) the parts share one answer per set of
 * options — the same answer, refusal or throw; everywhere else every call reads, as before.
 */
export async function getAuthContext(options: AuthContextOptions = {}): Promise<AuthContext | null> {
  return sharedRead('getAuthContext', [options], async () => {
    const state = await getSessionTwoStep();
    const user = state?.passed ? state.user : null;
    if (!state || !user) return null;

    const memberData = await readMemberOrgRows(user.id);

    // Fail closed (J3-012): when the caller requires an explicit org and didn't pass one,
    // resolve to NO org rather than the arbitrary first membership. Otherwise (orgless
    // callers like billing / auth/me) fall back to the user's deterministic HOME org — a real
    // organization is preferred over their own Coaches Portal stub, then earliest-created — so a
    // multi-membership user always resolves to the same workspace ("home org", decision 2026-06-19).
    const membership = options.orgSlug
      ? memberData?.find(row => row.organizations?.slug === options.orgSlug)
      : options.requireOrgSlug
        ? undefined
        : pickHomeMembership(memberData ?? []);

    const orgRow = membership?.organizations;
    if (!orgRow) return null;

    await assertTwoStepForSeat(orgRow, membership, state);

    const org: Organization = {
      id: orgRow.id,
      name: orgRow.name,
      slug: orgRow.slug,
      logoUrl: orgRow.logo_url ?? undefined,
      logoAspect: orgRow.logo_aspect ?? undefined,
      planId: orgRow.plan_id as OrgPlan,
      tournamentLimit: getEffectiveTournamentLimit(orgRow.plan_id as OrgPlan, orgRow.tournament_limit),
      teamLimit: getEffectiveTeamLimit(orgRow.plan_id as OrgPlan, orgRow.team_limit),
      subscriptionStatus: orgRow.subscription_status ?? 'active',
      stripeCustomerId: orgRow.stripe_customer_id ?? undefined,
      stripeSubscriptionId: orgRow.stripe_subscription_id ?? undefined,
      // Plan & billing prints "Trial ends …" / "Renews …" from this; it was never copied here, so the line never showed.
      currentPeriodEnd: orgRow.current_period_end ?? null,
      // Stage 0 Part 6: never copied before, so Plan & billing read every yearly plan as monthly; now its price line reads
      // the cycle and what the subscription actually charges.
      subscriptionPeriod: orgRow.subscription_period ?? undefined,
      subscriptionAmountCents: orgRow.subscription_amount_cents ?? null,
      subscriptionCurrency: orgRow.subscription_currency ?? null,
      isPublic: orgRow.is_public ?? true,
      createdAt: orgRow.created_at,
      requireScoreFinalization: orgRow.require_score_finalization ?? false,
      onboardingCompletedAt: orgRow.onboarding_completed_at ?? null,
      enabledAddons: orgRow.enabled_addons ?? [],
      contactEmail: orgRow.contact_email ?? null,
      accountKind: orgRow.account_kind ?? 'organization',
      teamWorkspaceStatus: orgRow.team_workspace_status ?? null,
      // A preview club (Track P) is never listed, whatever is stored.
      isDiscoverable: (orgRow.is_discoverable ?? true) && orgRow.is_preview !== true,
      isPreview: orgRow.is_preview === true,
      clubBookSharingEnabled: orgRow.club_book_sharing_enabled === true,
      // When birthdays count from (mig 349) — read through cutoffFor(); absent = January 1.
      birthdayCutoffs: storedCutoffs(orgRow.birthday_cutoffs),
      // The club checked its age list (mig 596). Copied here by hand like every field: without it every admin and coach
      // route reads the club as unchecked (Team Structure Stage 1 review, 2026-12-04).
      ageGroupsCheckedAt: orgRow.age_groups_checked_at ?? null,
      // Who the club lists as a coach (mig 352) — fails closed to 'coaches_choose' if the column is unreadable.
      coachNamesPolicy: sanitizeCoachNamesPolicy(orgRow.coach_names_policy),
      tournamentLookPolicy: sanitizeTournamentLookPolicy(orgRow.tournament_look_policy),
      // The public site editor reads the saved look from here (and re-reads it after every pick); without these
      // it saw "no colour chosen" and always showed the default, whatever had been saved.
      themePreset: orgRow.theme_preset ?? undefined,
      themePrimary: orgRow.theme_primary ?? undefined,
      themeAccent: orgRow.theme_accent ?? undefined,
      themeFont: orgRow.theme_font ?? undefined,
      themeCardStyle: orgRow.theme_card_style ?? undefined,
      heroBannerUrl: orgRow.hero_banner_url ?? undefined,
      // The club's clock (mig 674). Copied by hand like every field here: without it every admin route reads the club
      // as Eastern (Club time zone 2B review, 2026-12-24).
      timeZone: orgTimeZone(orgRow.time_zone ? { timeZone: orgRow.time_zone } : null),
    };

    // Grants are applied FIRST so a platform-admin `subscription_status: 'active'` override can still
    // rescue an account — that is the intended way to reinstate someone without touching Stripe.
    const effectiveOrg = await applyEntitlementGrants(org, {
      tournamentLimit: orgRow.tournament_limit,
      teamLimit: orgRow.team_limit,
    });

    // ── Billing rail (owner ruling 2026-08-06) ───────────────────────────────────────────────────
    // A cancelled subscription stops working immediately. Fails CLOSED: every route is gated unless
    // it explicitly opted out, so a route added tomorrow is covered by doing nothing. `past_due` is
    // deliberately untouched — dunning gets its grace window there. See lib/org-billing-access.ts.
    if (!options.allowSuspendedOrg && isOrgBillingSuspended(effectiveOrg)) {
      throw new OrgBillingSuspendedError(effectiveOrg.slug);
    }

    return { user, org: effectiveOrg };
  });
}

export interface AuthContextWithRole extends AuthContext {
  role: OrgRole;
  capabilities: Record<string, boolean> | null;
  /** null = every level (not limited); an array = limited to those levels — ⚠ possibly EMPTY, which means NO teams (Team
   *  Structure Stage 3a, `readLevelLimit`). Ask "limited?" as `!!repGroupIds` (`[]` is truthy), never by its length. */
  repGroupIds: string[] | null;
  /**
   * The limited member RUNS their levels' teams ("Run the teams" in Manage member, Team Structure Stage 2a, rulings j and
   * m; `organization_members.runs_rep_groups`, mig 598). For an UNLIMITED member it is true only when they run every level
   * (Club seats Stage 3: the `runs_every_level` access key, `runsEveryLevelGrant`); always false for owner, admin and
   * treasurer (they need it for nothing / never write a team). Never read on its own — `mayChangeClubTeam`
   * (lib/club-team-access.ts) is the one rule that asks it.
   */
  runsRepGroups: boolean;
}

/**
 * The person's ACCEPTED membership of this org — the one read behind every role-aware gate
 * (getAuthContextWithRole, getAuthContextWithScope, requireCapability).
 *
 * J10-006: a role is something a person has ACCEPTED. A pending invitee ('invited') used to pass
 * every role-aware gate — the admin shell included — before they had said yes. They resolve here
 * as no member; Home carries their invitation card instead. (Plain `getAuthContext` still
 * resolves their org, so a coach whose only org row is a pending board invite keeps the portal
 * their coaching assignment gives them.) A new role-aware gate reads through this, so it cannot
 * forget the filter.
 */
export const getAcceptedMember = cache(async function getAcceptedMember(orgId: string, userId: string) {
  // Once per server pass (Lighter page loads Stage 2): per request only, as `readMemberOrgRows` above.
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, capabilities')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  return data;
});

/** The roles a team-group limit never narrows. ONE list — the club-money recipients and the Members screen read it too;
 *  it lives in the client-safe lib/member-access.ts (Club Tier Stage 5b) and is re-exported here for the server. */
export { GROUP_UNSCOPED_ROLES } from './member-access';

export async function getAuthContextWithRole(options: AuthContextOptions = {}): Promise<AuthContextWithRole | null> {
  const ctx = await getAuthContext(options);
  if (!ctx) return null;

  const member = await getAcceptedMember(ctx.org.id, ctx.user.id);
  if (!member) return null;

  const role = member.role as OrgRole;
  const capabilities = (member.capabilities as Record<string, boolean> | null) ?? null;

  // Owners, admins, and treasurers are always unrestricted
  if (GROUP_UNSCOPED_ROLES.includes(role)) {
    return { ...ctx, role, capabilities, repGroupIds: null, runsRepGroups: false };
  }

  // A failed read of the level rows THROWS (fails closed, owner ruling 2026-11-27): a caller that catches it answers with an
  // error or with LESS access — never a 401 or a login. A failed read of the fact is "limited, no levels" (`readLevelLimit`).
  const limit = await readLevelLimit(member.id as string);
  // ⚠ `[]` is a real answer since Stage 3a: limited, NO teams. Never turn it into null.
  const repGroupIds = limit.limited ? limit.groupIds : null;
  // A limited member's Run is the row's (`runs_rep_groups`); an unlimited one RUNS EVERY LEVEL only by the access key (Club
  // seats Stage 3, owner 3A ruling 2026-12-21: `runsEveryLevelGrant`), never a coach, and only with Rep teams.
  const runsRepGroups = limit.limited ? limit.runs : runsEveryLevelGrant(role, capabilities);

  // ⚖ Ruling aa, where a program OPENS: a limited member never holds Accounting, Members, Families, Sponsorships or the
  // Members power, whatever their stored row says (`capabilitiesForLimited`).
  return {
    ...ctx, role, capabilities: repGroupIds ? capabilitiesForLimited(capabilities) : capabilities, repGroupIds, runsRepGroups,
  };
}

export type { LevelLimit };

/**
 * ⚖ The ONE read of a member's level limit (Team Structure Stage 3a; `organization_members.limited_to_levels`, mig 605, and
 * the `org_member_rep_group_scopes` rows). Limited = `isLimitedToLevels` (the fact, or any row). For a role a limit can
 * narrow: ask `GROUP_UNSCOPED_ROLES` first. Fails CLOSED both ways: a failed read of the ROWS throws (never "no levels,
 * so every level"); a failed read of the FACT is limited with NO levels and Look only — less access, never an error, and
 * not in `getAcceptedMember` (every gate's read), so code that reached a database without mig 605 never fails a sign-in.
 */
export async function readLevelLimit(memberId: string): Promise<LevelLimit> {
  const [fact, scopes] = await Promise.all([
    supabaseAdmin.from('organization_members').select('limited_to_levels, runs_rep_groups').eq('id', memberId)
      .maybeSingle<{ limited_to_levels: boolean; runs_rep_groups: boolean }>(),
    supabaseAdmin.from('org_member_rep_group_scopes').select('group_id').eq('member_id', memberId),
  ]);
  if (scopes.error) throw scopes.error;
  return levelLimitFrom({ failed: !!fact.error, ...fact.data }, (scopes.data ?? []).map(s => s.group_id as string));
}

/**
 * Returns a 403 if the caller has a rep group scope that excludes this team.
 * Pass the team's groupId (may be null for ungrouped teams).
 * Scoped members cannot access ungrouped teams.
 */
export function repGroupScopeGuard(ctx: AuthContextWithRole, teamGroupId: string | null): Response | null {
  if (!ctx.repGroupIds) return null;
  if (!teamGroupId || !ctx.repGroupIds.includes(teamGroupId)) return forbidden();
  return null;
}

/**
 * Full scope context: role + capabilities + tournament assignment list.
 * assignedTournamentIds === null means the user is unrestricted; `[]` means limited to NO tournament (mig 665).
 * Routes that filter by tournament must use this instead of getAuthContext().
 * ⚠ THROWS when a non-owner's tournament ticks cannot be read (fails closed): a route lets it reach Next's error answer,
 * or catches it into a 500 or into less access — never into "unrestricted", and never into a 401 (that signs a person out).
 */
export async function getAuthContextWithScope(options: AuthContextOptions = {}): Promise<AuthContextWithScope | null> {
  const ctx = await getAuthContext(options);
  if (!ctx) return null;

  const member = await getAcceptedMember(ctx.org.id, ctx.user.id);
  if (!member) return null;

  const role = member.role as OrgRole;
  const capabilities = (member.capabilities as Record<string, boolean> | null) ?? null;

  // A failed ticks read THROWS here (fails closed, owner ruling 2026-11-27): never read as "every tournament". A caller that
  // catches it must answer with an error or with LESS access (the public chip drops its staff hat) — never a 401 or a login.
  const assignedTournamentIds = await readAssignedTournamentIds({ id: member.id as string, role });
  return { ...ctx, role, capabilities, assignedTournamentIds };
}

/**
 * The tournaments a member is limited to (their tournament ticks), or null = every tournament. ⚠ `[]` is a real answer
 * (mig 665): limited, NO tournament — never turn it into null. THE ONE RULE is `tournamentLimitFrom` (lib/member-access.ts):
 * an owner is never limited (no query); otherwise limited = the club's `limited_to_tournaments` fact OR any assignment row.
 * A failed read of the ROWS throws — never "no rows" — so a gate that asks it fails closed; a failed read of the FACT is
 * limited to the rows read. Asked by `getAuthContextWithScope` and by a gate that already holds the member (a tournament-only
 * organization's Sponsors page).
 */
export async function readAssignedTournamentIds(member: { id: string; role: OrgRole }): Promise<string[] | null> {
  if (member.role === 'owner') return null;
  const [fact, assignments] = await Promise.all([
    supabaseAdmin.from('organization_members').select('limited_to_tournaments').eq('id', member.id)
      .maybeSingle<{ limited_to_tournaments: boolean }>(),
    supabaseAdmin.from('org_member_tournament_assignments').select('tournament_id').eq('org_member_id', member.id),
  ]);
  if (assignments.error) throw assignments.error;
  return tournamentLimitFrom(
    member.role,
    { failed: !!fact.error, ...fact.data },
    (assignments.data ?? []).map(a => a.tournament_id as string),
  );
}

export function unauthorized() {
  return new Response(JSON.stringify({ error: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function forbidden() {
  return new Response(JSON.stringify({ error: 'Forbidden' }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Returns a 403 if the calling user does not have the required capability.
 * Now reads capabilities column (Phase 1+).
 */
export async function requireCapability(ctx: AuthContext, cap: Capability): Promise<Response | null> {
  const data = await getAcceptedMember(ctx.org.id, ctx.user.id);

  if (!data || !hasCapability(data.role as OrgRole, (data.capabilities as Record<string, boolean> | null) ?? null, cap)) {
    return forbidden();
  }
  // ⚖ Ruling aa (Team Structure Stage 2a): a capability a limited member never holds is refused to one, whatever the row
  // says — the same rule `getAuthContextWithRole` applies. Asked only for those capabilities, only of a role a limit can
  // narrow; a failed read refuses (fail closed).
  if (LIMIT_BARRED_CAPS.includes(cap) && !GROUP_UNSCOPED_ROLES.includes(data.role as OrgRole)) {
    // Limited = the fact OR any level row (Stage 3a): a limited member with no levels left is still refused.
    const limited = await readLevelLimit(data.id as string).then(l => l.limited, () => true);
    if (limited) return forbidden();
  }
  return null;
}

/**
 * Returns a 403 if the user has a non-null assignment list that does not include tournamentId.
 * null assignedTournamentIds = unrestricted; always passes.
 */
export function scopeGuard(ctx: AuthContextWithScope, tournamentId: string): Response | null {
  if (ctx.assignedTournamentIds !== null && !ctx.assignedTournamentIds.includes(tournamentId)) {
    return forbidden();
  }
  return null;
}

/**
 * Object-level authorization guard: confirms the tournament belongs to the caller's org.
 *
 * `scopeGuard` only restricts a *non-owner* to their assigned tournaments — for an owner
 * (and any member with no assignment rows) it is a no-op. It does NOT confirm the tournament
 * belongs to the caller's org. Because admin routes mutate tournament-scoped rows via the
 * RLS-bypassing `supabaseAdmin` client, every such route must ALSO call this guard so a member
 * of Org A cannot act on Org B's tournament by passing its id.
 *
 * Returns a 403 Response if the tournament is missing or belongs to another org, else null.
 */
export async function requireTournamentInOrg(ctx: AuthContext, tournamentId: string): Promise<Response | null> {
  const { data } = await supabaseAdmin
    .from('tournaments')
    .select('org_id')
    .eq('id', tournamentId)
    .single();

  if (!data || data.org_id !== ctx.org.id) return forbidden();
  return null;
}

/**
 * The full entry guard for any handler that WRITES to a tournament: in scope, in this org, and not
 * locked. Returns a ready-to-send refusal, or null to proceed.
 *
 * The completed-tournament lock and its wording were hand-copied into five route files before this
 * existed; a sixth copy was about to be added by the Phase 3 location-resolve route, which is what
 * prompted extracting it. One org_id + status read replaces the two those copies issued
 * separately. Prefer this over restating the check — a change to the lock condition (a grace
 * window, say) must not have to be remembered in six places.
 *
 * `finished`: what a finished tournament answers, for a caller whose reader cannot reopen it (a volunteer, One app C7-A).
 */
export async function requireWritableTournament(
  ctx: AuthContextWithScope,
  tournamentId: string,
  finished: { error: string; code?: string } = { error: LOCKED_RESULTS },
): Promise<Response | null> {
  const denied = scopeGuard(ctx, tournamentId);
  if (denied) return denied;

  const { data } = await supabaseAdmin
    .from('tournaments')
    .select('org_id, status')
    .eq('id', tournamentId)
    .single();

  if (!data || data.org_id !== ctx.org.id) return forbidden();
  if (data.status === 'completed') {
    return Response.json(finished, { status: 409 });
  }
  return null;
}
