import {
  createOrganization,
  createOrganizationMember,
  createRepTeam,
  getOrCreateOrgLedger,
  getOrCreateRepTeamLedger,
  getRepTeamCoachForUserYear,
} from './db';
import { addStaffMember } from './coach-membership';
import { writePlatformAuditLog } from './platform-audit';
import { writePlatformEvent, type PlatformEventInput } from './platform-events';
import { supabaseAdmin } from './supabase-admin';
import { isReservedOrgSlug } from './reserved-slugs';
import { findBasicCoachTeamIdForTournamentRegistration, resolveBasicCoachTeamIdForWorkspace } from './basic-coach-teams';
import { migrateBasicTeamIntoWorkspace, pendingMigrationSummary } from './coach-upgrade-migration';
import { clearStartDoor } from './start-door-server';
import { DEFAULT_SPORT } from './sports';
import type { BillingCycle } from './plan-config';
import { normalizeCreditApplicationMode } from './dues-credits';
import type {
  AccountingLedger,
  Organization,
  RepProgramYear,
  RepTeam,
  RepTeamCoach,
  SubscriptionStatus,
} from './types';
import type {
  TeamEntitlementSource,
  TeamEntitlementStatus,
  TeamWorkspaceBillingMode,
  TeamWorkspaceSource,
} from './team-workspace-entitlements';

type ProvisionSource = TeamWorkspaceSource;

export type ProvisionStandaloneTeamWorkspaceInput = {
  ownerUserId: string;
  ownerEmail?: string | null;
  teamName: string;
  teamSlug?: string | null;
  workspaceName?: string | null;
  workspaceSlug?: string | null;
  sport?: string | null;
  division?: string | null;
  teamDescription?: string | null;
  teamColor?: string | null;
  seasonName?: string | null;
  seasonYear?: number | null;
  source?: ProvisionSource;
  sourceTournamentId?: string | null;
  sourceTournamentTeamId?: string | null;
  basicCoachTeamId?: string | null;
  billingMode?: TeamWorkspaceBillingMode;
  billingOwnerOrgId?: string | null;
  billingOwnerUserId?: string | null;
  subscriptionStatus?: SubscriptionStatus;
  stripeCustomerId?: string | null;
  stripeSubscriptionId?: string | null;
  stripeSubscriptionItemId?: string | null;
  currentPeriodEnd?: string | null;
  /** Monthly or annual, for a portal someone pays for (the account row's `subscription_period`). */
  billingCycle?: BillingCycle | null;
  entitlementSource?: TeamEntitlementSource;
  entitlementStatus?: TeamEntitlementStatus;
  eventSource?: PlatformEventInput['source'];
  sourceEventId?: string | null;
  actorUserId?: string | null;
  actorEmail?: string | null;
  /**
   * Free time on a Coaches Portal (Support console Stage 4b, `lib/portal-free-time-give.ts`): the give provisions through
   * this same function so Premium is really on, and passes these. Never set by a paid path.
   */
  freeTime?: {
    /** Runs right after the organization is made, before anything else: the grant that holds the portal open (T31). */
    onOrgCreated: (orgId: string) => Promise<void>;
    /** The entitlement's end, written in its own insert (the grant's end, the first moment after the last free day). Null =
     *  free time given with no end date (owner ruling 2026-11-19): the entitlement has no end either. */
    entitlementEndsAt: string | null;
    /** The portal's mark and the day the limits are measured from (`team_workspaces.free_time_given_at`, mig 406). */
    givenAt: string;
  };
};

export type ProvisionStandaloneTeamWorkspaceResult = {
  org: Organization;
  team: RepTeam;
  programYear: RepProgramYear;
  coachAssignment: RepTeamCoach;
  orgLedger: AccountingLedger;
  teamLedger: AccountingLedger;
  teamWorkspaceId: string;
  entitlementId: string;
};

export class TeamWorkspaceProvisioningError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'TeamWorkspaceProvisioningError';
    this.code = code;
  }
}

type RepProgramYearRow = {
  id: string;
  team_id: string;
  org_id: string;
  name: string;
  year: number;
  status: RepProgramYear['status'];
  tryout_open: boolean;
  tryout_description: string | null;
  budget_amount: number | string | null;
  auto_reminders_enabled: boolean | null;
  credit_application?: string | null;
  default_player_credit_percent?: number | string | null;
  opening_balance?: number | string | null;
  opening_balance_from_year_id?: string | null;
  lineup_settings: RepProgramYear['lineupSettings'] | null;
  created_at: string;
  updated_at: string;
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function cleanRequiredText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new TeamWorkspaceProvisioningError('missing_required_field', `${field} is required.`);
  }
  return trimmed;
}

function normalizeSeasonYear(value: number | null | undefined): number {
  const year = value ?? new Date().getFullYear();
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new TeamWorkspaceProvisioningError('invalid_season_year', 'Season year must be a valid four-digit year.');
  }
  return year;
}

function mapProgramYear(row: RepProgramYearRow): RepProgramYear {
  return {
    id: row.id,
    teamId: row.team_id,
    orgId: row.org_id,
    name: row.name,
    year: row.year,
    status: row.status,
    teamName: null,
    tryoutOpen: row.tryout_open,
    tryoutDescription: row.tryout_description,
    // A standalone team's first season: no birth years yet (mig 349).
    bornFromYear: null,
    bornToYear: null,
    bornYearsCarried: false,
    budgetAmount: row.budget_amount != null ? Number(row.budget_amount) : null,
    autoRemindersEnabled: row.auto_reminders_enabled ?? true,
    // Same normalization as mapRepProgramYear (lib/db.ts) — the two mappers must agree.
    creditApplication: normalizeCreditApplicationMode(row.credit_application),
    defaultPlayerCreditPercent: Number(row.default_player_credit_percent ?? 0),
    /* ⚠ A BRAND-NEW WORKSPACE CARRIES NOTHING, and null says so rather than claiming zero (mig 262).
       The season this provisions is a team's FIRST — there is nothing behind it to have carried. */
    openingBalance: row.opening_balance != null ? Number(row.opening_balance) : null,
    openingBalanceFromYearId: row.opening_balance_from_year_id ?? null,
    lineupSettings: row.lineup_settings ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function resolveUniqueOrgSlug(baseValue: string): Promise<string> {
  const base = slugify(baseValue) || 'team-workspace';
  for (let index = 0; index < 50; index += 1) {
    const candidate = index === 0 ? base : `${base}-${index + 1}`;
    // A route's name or a retired demo club's (lib/reserved-slugs.ts) is never a workspace's address: a team named
    // "Pricing" would be shadowed by /pricing, and "Riverdale Ridge" would inherit the old demo's links. Next suffix.
    if (isReservedOrgSlug(candidate)) continue;
    const { data, error } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .eq('slug', candidate)
      .maybeSingle();
    if (error) throw error;
    if (!data) return candidate;
  }
  throw new TeamWorkspaceProvisioningError('workspace_slug_unavailable', 'Could not find an available workspace URL.');
}

/** A unique-violation on organizations.slug. createOrganization rethrows as a plain Error (the PG
 *  `code` is lost), so match the constraint NAME in the message — narrow on purpose: a bare 23505
 *  code-match would over-match any other unique index on organizations. */
function isOrgSlugUniqueViolation(err: unknown): boolean {
  return (err as { message?: string } | null)?.message?.includes('organizations_slug_key') ?? false;
}

/**
 * resolveUniqueOrgSlug → createOrganization is a check-then-insert: a concurrent provisioner (the two
 * Stripe events for one checkout fire together) can claim the same slug between our SELECT and INSERT,
 * tripping organizations_slug_key with a 500. Retry on exactly that conflict with a freshly resolved
 * slug so the loser simply lands on `base-2`; the genuine duplicate is then caught downstream by the
 * team_workspaces.stripe_subscription_id guard (mig 156), which the webhook resolves to already_exists.
 * Bounded so a truly exhausted namespace still surfaces an error.
 */
async function createWorkspaceOrgWithUniqueSlug(workspaceName: string, slugBase: string): Promise<Organization> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = await resolveUniqueOrgSlug(slugBase);
    try {
      return await createOrganization(workspaceName, slug, 'team', {
        accountKind: 'team_workspace',
        teamWorkspaceStatus: 'active',
        isDiscoverable: false,
      });
    } catch (err) {
      if (!isOrgSlugUniqueViolation(err)) throw err;
      lastErr = err;
    }
  }
  throw lastErr ?? new TeamWorkspaceProvisioningError('workspace_slug_unavailable', 'Could not find an available workspace URL.');
}

async function resolveUniqueTeamSlug(orgId: string, baseValue: string): Promise<string> {
  const base = slugify(baseValue) || 'team';
  for (let index = 0; index < 50; index += 1) {
    const candidate = index === 0 ? base : `${base}-${index + 1}`;
    const { data, error } = await supabaseAdmin
      .from('rep_teams')
      .select('id')
      .eq('org_id', orgId)
      .eq('slug', candidate)
      .maybeSingle();
    if (error) throw error;
    if (!data) return candidate;
  }
  throw new TeamWorkspaceProvisioningError('team_slug_unavailable', 'Could not find an available team URL.');
}

async function createActiveProgramYear(fields: {
  orgId: string;
  teamId: string;
  name: string;
  year: number;
  autoRemindersEnabled?: boolean;
}): Promise<RepProgramYear> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .insert({
      org_id: fields.orgId,
      team_id: fields.teamId,
      name: fields.name,
      year: fields.year,
      status: 'active',
      tryout_open: false,
      ...(fields.autoRemindersEnabled === false ? { auto_reminders_enabled: false } : {}),
    })
    .select('*')
    .single();

  if (error) throw error;
  return mapProgramYear(data as RepProgramYearRow);
}

async function rollbackWorkspaceOrg(orgId: string): Promise<void> {
  // Tried three times (review, 4b): a rollback that fails once leaves an organization, a grant and a workspace behind
  // with nothing to tell anyone, and for a staff give that portal then blocks the coach's next give.
  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const { error } = await supabaseAdmin
      .from('organizations')
      .delete()
      .eq('id', orgId);
    if (!error) return;
    lastError = error;
    await new Promise(resolve => setTimeout(resolve, 200 * attempt));
  }
  console.error('[team-workspace-provisioning] ROLLBACK FAILED after 3 tries; organization', orgId, 'is left behind and needs removing by hand:', lastError);
}

export async function provisionStandaloneTeamWorkspace(
  input: ProvisionStandaloneTeamWorkspaceInput,
): Promise<ProvisionStandaloneTeamWorkspaceResult> {
  const ownerUserId = cleanRequiredText(input.ownerUserId, 'Owner user');
  const teamName = cleanRequiredText(input.teamName, 'Team name');
  const workspaceName = cleanRequiredText(input.workspaceName ?? `${teamName} Coaches Portal`, 'Workspace name');
  const seasonYear = normalizeSeasonYear(input.seasonYear);
  const seasonName = cleanRequiredText(input.seasonName ?? `${teamName} ${seasonYear}`, 'Season name');
  const sport = cleanRequiredText(input.sport ?? DEFAULT_SPORT, 'Sport');
  const subscriptionStatus = input.subscriptionStatus ?? 'active';
  const source = input.source ?? 'direct_signup';
  const billingMode = input.billingMode ?? 'team_direct';
  const entitlementSource = input.entitlementSource ?? 'team_plan';
  const entitlementStatus = input.entitlementStatus ?? subscriptionStatus;
  const basicCoachTeamId = input.basicCoachTeamId !== undefined
    ? input.basicCoachTeamId
    : await findBasicCoachTeamIdForTournamentRegistration(input.sourceTournamentTeamId);

  let createdOrgId: string | null = null;

  try {
    const org = await createWorkspaceOrgWithUniqueSlug(workspaceName, input.workspaceSlug ?? workspaceName);
    createdOrgId = org.id;
    // Free time: the grant before anything else, so no stop below can leave a portal open past its last free day (T31).
    if (input.freeTime) await input.freeTime.onOrgCreated(org.id);

    const orgPatch: Record<string, string | null> = {
      subscription_status: subscriptionStatus,
    };
    if (input.stripeCustomerId !== undefined) orgPatch.stripe_customer_id = input.stripeCustomerId;
    if (input.stripeSubscriptionId !== undefined) orgPatch.stripe_subscription_id = input.stripeSubscriptionId;
    if (input.currentPeriodEnd !== undefined) orgPatch.current_period_end = input.currentPeriodEnd;
    if (input.billingCycle !== undefined) orgPatch.subscription_period = input.billingCycle;

    const { error: orgPatchError } = await supabaseAdmin
      .from('organizations')
      .update(orgPatch)
      .eq('id', org.id);
    if (orgPatchError) throw orgPatchError;
    const provisionedOrg: Organization = {
      ...org,
      subscriptionStatus,
      stripeCustomerId: input.stripeCustomerId ?? org.stripeCustomerId,
      stripeSubscriptionId: input.stripeSubscriptionId ?? org.stripeSubscriptionId,
      currentPeriodEnd: input.currentPeriodEnd ?? org.currentPeriodEnd,
    };

    await createOrganizationMember(provisionedOrg.id, ownerUserId, 'owner');

    const teamSlug = await resolveUniqueTeamSlug(provisionedOrg.id, input.teamSlug ?? teamName);
    const team = await createRepTeam(provisionedOrg.id, {
      name: teamName,
      slug: teamSlug,
      sport,
      division: input.division ?? null,
      description: input.teamDescription ?? null,
      color: input.teamColor ?? null,
    });

    const programYear = await createActiveProgramYear({
      orgId: provisionedOrg.id,
      teamId: team.id,
      name: seasonName,
      year: seasonYear,
      // Free time: the copy turns fees into dues schedules, so automatic reminders to families start off (Q10, T30).
      autoRemindersEnabled: input.freeTime ? false : undefined,
    });

    /**
     * M1 (2026-08-16): the owner's access is a TEAM MEMBERSHIP — `addStaffMember` mints it and
     * projects the season row in one call. Minting only the row (as this line did) shipped a
     * paying owner who could open their portal but was 403'd from Settings, staff management,
     * starting a season and roster documents from their very first minute — the membership-gated
     * routes never saw them (adversarial review 2026-08-16, the Critical). The projected row is
     * read back because callers still receive the season-record assignment shape.
     */
    await addStaffMember({
      orgId: provisionedOrg.id, teamId: team.id, userId: ownerUserId, coachRole: 'head_coach',
    });
    const coachAssignment = await getRepTeamCoachForUserYear(programYear.id, ownerUserId);
    if (!coachAssignment) {
      throw new Error('Team provisioning could not confirm the head-coach assignment row.');
    }
    const orgLedger = await getOrCreateOrgLedger(provisionedOrg.id);
    const teamLedger = await getOrCreateRepTeamLedger(provisionedOrg.id, team.id);

    const { data: workspace, error: workspaceError } = await supabaseAdmin
      .from('team_workspaces')
      .insert({
        workspace_org_id: provisionedOrg.id,
        rep_team_id: team.id,
        active_program_year_id: programYear.id,
        primary_owner_user_id: ownerUserId,
        source,
        source_tournament_id: input.sourceTournamentId ?? null,
        source_tournament_team_id: input.sourceTournamentTeamId ?? null,
        basic_coach_team_id: basicCoachTeamId ?? null,
        workspace_state: 'independent',
        billing_mode: billingMode,
        billing_owner_org_id: input.billingOwnerOrgId ?? null,
        billing_owner_user_id: input.billingOwnerUserId ?? ownerUserId,
        stripe_customer_id: input.stripeCustomerId ?? null,
        stripe_subscription_id: input.stripeSubscriptionId ?? null,
        subscription_status: subscriptionStatus,
        current_period_end: input.currentPeriodEnd ?? null,
        ...(input.freeTime ? { free_time_given_at: input.freeTime.givenAt } : {}),
      })
      .select('id')
      .single();
    if (workspaceError) throw workspaceError;

    // Back-link the free team to its new paid workspace — as an ATOMIC, race-safe claim. The
    // `WHERE team_workspace_id IS NULL` makes exactly one provisioner win even if both Stripe events
    // (or a re-upgrade) race; the winner gets a returned row and owns the one-time data migration.
    let migrationClaimed = false;
    if (basicCoachTeamId) {
      const { data: claimed, error: claimError } = await supabaseAdmin
        .from('basic_coach_teams')
        .update({ team_workspace_id: workspace.id, updated_at: new Date().toISOString() })
        .eq('id', basicCoachTeamId)
        .is('team_workspace_id', null)
        .select('id');
      if (claimError) throw claimError;
      migrationClaimed = (claimed?.length ?? 0) > 0;
      // Free time never makes an empty portal beside one that already holds the team (T20): losing the claim undoes it.
      if (!migrationClaimed && input.freeTime) {
        throw new TeamWorkspaceProvisioningError('free_team_claimed', 'That team already has a Premium Coaches Portal.');
      }
      // The winner records "not finished" before it copies anything (Stage 4b, Q11-3): a copy that stops halfway is then
      // always found by the portal's Try again. The copy's own summary replaces it below.
      if (migrationClaimed) {
        const { error: pendingError } = await supabaseAdmin
          .from('team_workspaces')
          .update({ migration_summary: pendingMigrationSummary(programYear.id) })
          .eq('id', workspace.id);
        if (pendingError) throw pendingError;
      }
    }

    // Every paid portal carries a free-team SHADOW (2026-09-13, Part C of "your team in your own
    // tournament"): the coach-side tournament record, roster submission and the public register
    // form's picker all key on it. An upgrade/claim supplied one above; a from-scratch signup did
    // not, and used to be stranded for good. Best-effort here (the resolver also self-heals on first
    // read) — a shadow hiccup must never fail the payment/provision.
    if (!basicCoachTeamId) {
      try {
        await resolveBasicCoachTeamIdForWorkspace({
          id: workspace.id as string,
          repTeamId: team.id,
          primaryOwnerUserId: ownerUserId,
          sourceTournamentTeamId: input.sourceTournamentTeamId ?? null,
          basicCoachTeamId: null,
        });
      } catch (err) {
        console.error('[provisionStandaloneTeamWorkspace] free-team shadow not created (non-fatal, resolver self-heals on first read):', err);
      }
    }

    const { data: entitlement, error: entitlementError } = await supabaseAdmin
      .from('team_entitlements')
      .insert({
        team_workspace_id: workspace.id,
        org_id: provisionedOrg.id,
        rep_team_id: team.id,
        source: entitlementSource,
        status: entitlementStatus,
        stripe_subscription_item_id: input.stripeSubscriptionItemId ?? null,
        ...(input.freeTime ? { ends_at: input.freeTime.entitlementEndsAt } : {}),
      })
      .select('id')
      .single();
    if (entitlementError) throw entitlementError;

    await writePlatformEvent({
      eventType: 'team_workspace_created',
      source: input.eventSource ?? 'app',
      sourceEventId: input.sourceEventId ?? null,
      orgId: provisionedOrg.id,
      actorUserId: input.actorUserId ?? ownerUserId,
      actorEmail: input.actorEmail ?? input.ownerEmail ?? null,
      planId: 'team',
      subscriptionStatus,
      metadata: {
        teamWorkspaceId: workspace.id,
        repTeamId: team.id,
        programYearId: programYear.id,
        billingMode,
        source,
        entitlementSource,
      },
    });

    const auditEmail = input.actorEmail ?? input.ownerEmail;
    if (auditEmail) {
      await writePlatformAuditLog(
        auditEmail,
        provisionedOrg.id,
        'team_workspace_created',
        'team_workspace',
        null,
        {
          teamWorkspaceId: workspace.id,
          repTeamId: team.id,
          programYearId: programYear.id,
          billingMode,
          source,
        },
      );
    }

    createdOrgId = null;

    // Account-first: the owner now has a team of their own, so a waiting team (free or Premium) has done its job; a
    // waiting league has not. Here, not in a caller, because every Premium path makes its team through this one
    // function (the checkout's comp and mock paths, both Stripe webhook events). Never throws. Not for free time (T35):
    // the coach did not buy anything, and a saved wish to buy Premium is still theirs when the free time ends.
    if (!input.freeTime) await clearStartDoor(ownerUserId, ['team', 'premium']);

    // Free→Premium data migration (Phase 4) — runs ONLY for the provisioner that won the atomic
    // claim above (so exactly once per upgraded team), and only AFTER provisioning is committed +
    // rollback is disarmed. Best-effort + per-entity resilient + never throws out of this path: a
    // migration hiccup must never fail the payment/provision. The honest "check these" summary is
    // stored on the workspace for the Premium portal to surface on first load.
    if (migrationClaimed && basicCoachTeamId) {
      try {
        const migrationSummary = await migrateBasicTeamIntoWorkspace({
          basicCoachTeamId,
          orgId: provisionedOrg.id,
          teamId: team.id,
          programYearId: programYear.id,
        });
        await supabaseAdmin
          .from('team_workspaces')
          .update({ migration_summary: migrationSummary })
          .eq('id', workspace.id);
      } catch (err) {
        console.error('[provisionStandaloneTeamWorkspace] free→premium data migration failed (non-fatal, workspace still provisioned):', err);
      }
    }

    return {
      org: provisionedOrg,
      team,
      programYear,
      coachAssignment,
      orgLedger,
      teamLedger,
      teamWorkspaceId: workspace.id as string,
      entitlementId: entitlement.id as string,
    };
  } catch (error) {
    if (createdOrgId) await rollbackWorkspaceOrg(createdOrgId);
    throw error;
  }
}
