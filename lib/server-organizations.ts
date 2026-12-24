import { supabaseAdmin } from './supabase-admin';
import { getEffectiveTournamentLimit, getEffectiveTeamLimit } from './plan-config';
import { applyEntitlementGrants } from './entitlement-grants';
import type { Organization } from './types';
import { storedCutoffs } from './born-years';
import { sanitizeCoachNamesPolicy } from './coach-names-policy';
import { sanitizeTournamentLookPolicy } from './tournament-look';
import { orgTimeZone } from './timezone';

type OrganizationRow = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  /** The logo's width / height (mig 458); the select is `*`. */
  logo_aspect?: number | null;
  plan_id: Organization['planId'];
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: Organization['subscriptionStatus'] | null;
  tournament_limit: number | null;
  team_limit: number | null;
  is_public: boolean | null;
  created_at: string;
  theme_preset: string | null;
  theme_primary: string | null;
  theme_accent: string | null;
  hero_banner_url: string | null;
  theme_font: string | null;
  theme_card_style: string | null;
  require_score_finalization: boolean | null;
  onboarding_completed_at: string | null;
  enabled_addons: string[] | null;
  contact_email: string | null;
  account_kind: Organization['accountKind'] | null;
  team_workspace_status: Organization['teamWorkspaceStatus'] | null;
  is_discoverable: boolean | null;
  /** The preview marker (mig 535; Track P). Optional so an unapplied migration reads false. */
  is_preview?: boolean | null;
  /** Club Shared Book (mig 227). Optional so an unapplied migration reads false, not throws. */
  club_book_sharing_enabled?: boolean | null;
  /** When birthdays count from (mig 349); the select is `*`. */
  birthday_cutoffs?: unknown;
  /** When an owner or admin checked the club's age list (mig 596, Team Structure Stage 1); the select is `*`. */
  age_groups_checked_at?: string | null;
  /** Who the club lists as a coach (mig 352); the select is `*`. */
  coach_names_policy?: unknown;
  tournament_look_policy?: unknown;
  /** The club's clock (mig 674, Club time zone Stage 1); the select is `*`. */
  time_zone?: string | null;
};

function mapOrganization(row: OrganizationRow): Organization {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logo_url ?? undefined,
    logoAspect: row.logo_aspect ?? undefined,
    planId: row.plan_id,
    stripeCustomerId: row.stripe_customer_id ?? undefined,
    stripeSubscriptionId: row.stripe_subscription_id ?? undefined,
    subscriptionStatus: row.subscription_status ?? 'active',
    tournamentLimit: getEffectiveTournamentLimit(row.plan_id, row.tournament_limit),
    teamLimit: getEffectiveTeamLimit(row.plan_id, row.team_limit),
    isPublic: row.is_public ?? true,
    createdAt: row.created_at,
    themePreset: row.theme_preset ?? undefined,
    themePrimary: row.theme_primary ?? undefined,
    themeAccent: row.theme_accent ?? undefined,
    heroBannerUrl: row.hero_banner_url ?? undefined,
    themeFont: row.theme_font ?? 'system',
    themeCardStyle: row.theme_card_style ?? 'default',
    requireScoreFinalization: row.require_score_finalization ?? false,
    onboardingCompletedAt: row.onboarding_completed_at ?? null,
    enabledAddons: row.enabled_addons ?? [],
    contactEmail: row.contact_email ?? null,
    accountKind: row.account_kind ?? 'organization',
    teamWorkspaceStatus: row.team_workspace_status ?? null,
    // A preview club (Track P) is never listed, whatever is stored.
    isDiscoverable: (row.is_discoverable ?? true) && row.is_preview !== true,
    isPreview: row.is_preview === true,
    clubBookSharingEnabled: row.club_book_sharing_enabled === true,
    // When birthdays count from (mig 349) — read through cutoffFor(); absent = January 1.
    birthdayCutoffs: storedCutoffs(row.birthday_cutoffs),
    // The club checked its age list (mig 596). Copied here by hand like every field: without it every admin and coach
    // route reads the club as unchecked (Team Structure Stage 1 review, 2026-12-04).
    ageGroupsCheckedAt: row.age_groups_checked_at ?? null,
    // Who the club lists as a coach (mig 352) — fails closed to 'coaches_choose' (each coach decides).
    coachNamesPolicy: sanitizeCoachNamesPolicy(row.coach_names_policy),
    tournamentLookPolicy: sanitizeTournamentLookPolicy(row.tournament_look_policy),
    // The club's clock (mig 674). Copied here by hand like every field: without it the club layout's zone provider, and
    // every other club read through getClubBySlug, reads every club as Eastern (Club time zone 2B review, 2026-12-24).
    timeZone: orgTimeZone(row.time_zone ? { timeZone: row.time_zone } : null),
  };
}

export async function getOrganizationBySlugForServer(slug: string): Promise<Organization | null> {
  return readOrganizationForServer('slug', slug);
}

/** One read of an organization, by its slug or its id, with its entitlement grants applied. Null when there is none. */
async function readOrganizationForServer(column: 'slug' | 'id', value: string): Promise<Organization | null> {
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('*')
    .eq(column, value)
    .maybeSingle<OrganizationRow>();

  if (error || !data) return null;
  return applyEntitlementGrants(mapOrganization(data), {
    tournamentLimit: data.tournament_limit,
    teamLimit: data.team_limit,
  });
}

/** The same organization read by its id (a sender that holds only a tournament's `org_id`). */
export async function getOrganizationByIdForServer(id: string): Promise<Organization | null> {
  return readOrganizationForServer('id', id);
}
