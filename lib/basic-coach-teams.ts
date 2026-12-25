import { cache } from 'react';
import { supabaseAdmin } from './supabase-admin';
import { isPlatformAdminEmail } from './platform-auth';
import { deriveCoachLifecycleChip } from './coach-tournament-lifecycle';
import { buildCoachTournamentStatus } from './coach-status-model';
import { tournamentTracksPayments } from './tournament-payments-tracked';
import { ourTeamIdsAmong } from './club-own-tournament-team';
import { excludeActivePremiumUpgrades } from './coach-team-page';
import { workspacesInForce } from './portal-in-force-server';
import { tournamentNow, tournamentToday, zonedWallClockToUtc } from './timezone';
import { formatGameDateLabel, formatGameTimeLabel } from './game-clock-labels';
import { isGameLive, isGameOverUnscored, DEFAULT_GAME_DURATION_MINUTES } from './game-status';
import { getTeamWorkspaceForRepTeam } from './team-workspace-entitlements';
import { getLinkedRegistrationIdsForRepTeam } from './rep-team-tournament-links';
import { findAuthUserByEmail } from './auth-account-lookup';
// ⚠ A deliberate import cycle (that module reads this one's team lists): only functions cross it, and
// only at call time, the same shape as the `coach-team-page` import above.
import { getRegistrableTeamsForUser } from './registrable-teams-server';
import { findRegistrableTeam, type RegistrableTeam } from './registrable-teams';
// ⚠ Another deliberate cycle (start-door-server → user-contexts reads this module's summaries): only functions cross
// it, at call time. A claim that gives the account its own team clears Home's waiting workspace.
import { clearStartDoor } from './start-door-server';

export type BasicCoachTeam = {
  id: string;
  name: string;
  primaryCoachName: string | null;
  primaryCoachEmail: string;
  sport: string | null;
  ageGroup: string | null;
  teamWorkspaceId: string | null;
  createdAt: string;
  /** Tier-2 team-ops capabilities the coach has turned on (mig 131) — drives Coaches
   *  Portal progressive-disclosure nav visibility. Empty = tournament-only coach. */
  activatedFeatures: string[];
};

/** One registration's tournament identity for the shell header (A2 consumer chrome):
 *  the persistent header shows tournament + org identity, dates, a lifecycle chip, and
 *  the Flip target when the coach is on that registration's record page. */
export type CoachTeamContextRegistration = {
  id: string;
  tournamentId: string | null;
  tournamentName: string | null;
  tournamentSlug: string | null;
  /** active|completed → the tournament has a public page the shell Flip can target. */
  tournamentIsPublic: boolean;
  orgName: string | null;
  orgSlug: string | null;
  startDate: string | null;
  endDate: string | null;
  /** This registration's own lifecycle chip (the shell hides it in state 'complete'). */
  chip: { state: string; label: string; rank: number } | null;
};

/** Rich per-team context for the team-scoped Coaches Portal shell (nav rebuild). */
export type CoachTeamContext = {
  id: string;
  name: string;
  /** Tier-2 capability keys turned on for this team (drives which sections show in the rail). */
  activatedFeatures: string[];
  /** The team's most-relevant lifecycle chip across its registrations (live > game-day >
   *  upcoming > future > complete). null when the team has no dated registrations. */
  lifecycle: { state: string; label: string; rank: number } | null;
  /** tournament-registration (`teams`) ids under this team — lets the shell resolve the
   *  current team from a `/coaches/tournaments/{registrationId}` path. */
  registrationIds: string[];
  /** Per-registration tournament identity for the shell's event-context header (A2). */
  registrations: CoachTeamContextRegistration[];
  /** The registration behind the team's `lifecycle` chip — the team-only header's
   *  "next event" meta line ("Purple Classic · Aug 14–16"). null when nothing current. */
  nextEvent: { registrationId: string; name: string | null; startDate: string | null; endDate: string | null } | null;
};

export type BasicCoachTeamRegistration = {
  id: string;
  name: string;
  coach: string | null;
  email: string | null;
  status: string;
  registeredAt: string;
  tournamentId: string | null;
  divisionId: string | null;
  basicCoachTeamId: string | null;
  accessSource: 'explicit';
};

export type BasicCoachTournamentTeam = BasicCoachTeam & {
  registrations: BasicCoachTeamRegistration[];
};

export type BasicCoachTournamentHistoryEntry = {
  registration: BasicCoachTeamRegistration;
  tournament: {
    id: string;
    name: string;
    slug: string | null;
    year: number | null;
    startDate: string | null;
    endDate: string | null;
    status: string;
  } | null;
  org: {
    id: string;
    slug: string;
    name: string;
  } | null;
  /** Remaining entry fee owed to the organizer for an ACCEPTED registration (null when not
   *  accepted, or when there's no fee schedule / nothing outstanding). Reuses the canonical
   *  buildCoachTournamentStatus so it matches the amount shown on the tournament record. */
  amountDue: number | null;
  /** False when the tournament doesn't track payments ("Not tracked here"): it has no entry fee to state — not
   *  even "clear" — so a fee tile leaves it out. */
  entryFeeTracked: boolean;
  /** The club's own team in its own club's tournament (Stage 7a) — the Tournaments row's "Your club's
   *  tournament" (Stage 7d); the one answer, `ourTeamIdsAmong`. */
  ourTeam: boolean;
};

export type PendingTournamentRegistration = {
  id: string;
  name: string;
  coach: string | null;
  email: string | null;
  tournamentId: string | null;
};

export type ClaimableRegistration = {
  id: string;
  name: string;
  coach: string | null;
  tournamentId: string | null;
  tournament: {
    id: string;
    name: string;
    slug: string | null;
    startDate: string | null;
    endDate: string | null;
    status: string;
  } | null;
  orgName: string | null;
};

type BasicCoachTeamRow = {
  id: string;
  name: string;
  primary_coach_name: string | null;
  primary_coach_email: string;
  sport: string | null;
  age_group: string | null;
  team_workspace_id: string | null;
  created_at: string;
  activated_features: unknown;
};

/** Coerce the JSONB `activated_features` column into a clean string[] (defensive: the
 *  column defaults to [] but legacy/hand-edited rows could hold anything). */
function parseActivatedFeatures(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string');
}

type TournamentTeamRow = {
  id: string;
  /** 12c (mig 382): the entry lowered by part refunds. */
  entry_lowered?: number | null;
  name: string;
  coach: string | null;
  email: string | null;
  status: string;
  registered_at: string;
  tournament_id: string | null;
  division_id: string | null;
  // Payment fields — only selected by the history query (optional so other callers are unaffected).
  payment_status?: string | null;
  deposit_paid?: number | null;
  total_paid?: number | null;
};

type RegistrationLinkRow = {
  basic_coach_team_id: string;
  tournament_team_id: string;
};

type TournamentRow = {
  id: string;
  name: string;
  slug: string | null;
  year: number | null;
  start_date: string | null;
  end_date: string | null;
  org_id: string | null;
  status: string;
  // Fee schedule — only selected by the history query (optional so other callers are unaffected).
  fee_schedule_mode?: string | null;
  deposit_amount?: number | null;
  deposit_due_date?: string | null;
  total_fee_amount?: number | null;
  total_fee_due_date?: string | null;
  settings?: unknown;
};

type DivisionFeeRow = {
  id: string;
  name: string;
  deposit_amount: number | null;
  deposit_due_date: string | null;
  total_fee_amount: number | null;
  total_fee_due_date: string | null;
};

type OrgRow = {
  id: string;
  slug: string;
  name: string;
};

/** Exact, case-insensitive email normalization (trim + lowercase). The single trust key
 *  for coach↔registration matching since Migration 092 removed ILIKE/fuzzy fallbacks —
 *  reused by the tournament-viewer rep-coach recognition (WI-2C) so there is no 3rd copy. */
export function normalizeEmail(email: string | null | undefined) {
  return (email ?? '').trim().toLowerCase();
}

function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

function cleanText(value: string | null | undefined, maxLength: number): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed ? trimmed.slice(0, maxLength) : null;
}

function mapBasicCoachTeam(row: BasicCoachTeamRow): BasicCoachTeam {
  return {
    id: row.id,
    name: row.name,
    primaryCoachName: row.primary_coach_name,
    primaryCoachEmail: row.primary_coach_email,
    sport: row.sport,
    ageGroup: row.age_group,
    teamWorkspaceId: row.team_workspace_id,
    createdAt: row.created_at,
    activatedFeatures: parseActivatedFeatures(row.activated_features),
  };
}

function mapRegistration(
  row: TournamentTeamRow,
  basicCoachTeamId: string | null,
  accessSource: BasicCoachTeamRegistration['accessSource'],
): BasicCoachTeamRegistration {
  return {
    id: row.id,
    name: row.name,
    coach: row.coach,
    email: row.email,
    status: row.status,
    registeredAt: row.registered_at,
    tournamentId: row.tournament_id,
    divisionId: row.division_id,
    basicCoachTeamId,
    accessSource,
  };
}

async function getAuthUserEmail(userId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error) throw error;
  return data.user?.email ?? null;
}

/**
 * Signed-out-safe resolver for the /coaches/join landing: given a tournament registration id and
 * the email the email-link asserts, return whether that registration's coach ALREADY has an
 * account (so the page can offer "sign in" instead of a redundant "create account" form after the
 * merged register+account flow). Security: the existence check is keyed on the registration's OWN
 * stored email, and we only answer when the supplied email matches it — so this cannot probe
 * arbitrary addresses (the caller must hold a real registrationId whose email they already know).
 * Returns `null` when the registration/email don't line up (treated as "show the normal form").
 */
export async function getRegistrationAccountStatus(params: {
  registrationId: string;
  email: string;
}): Promise<{ accountExists: boolean; accountWaiting: boolean; teamName: string; email: string } | null> {
  const registrationId = (params.registrationId ?? '').trim();
  const suppliedEmail = normalizeEmail(params.email);
  if (!registrationId || !suppliedEmail) return null;

  const { data, error } = await supabaseAdmin
    .from('teams')
    .select('id, name, email')
    .eq('id', registrationId)
    .maybeSingle();
  if (error) throw error;
  // Only answer when the link's email matches the registration's own email — no enumeration.
  if (!data || normalizeEmail(data.email) !== suppliedEmail) return null;

  // `accountWaiting`: the account exists but its email was never confirmed, so it cannot sign in yet. Safe to say here:
  // the address is the registration's own (checked above), so this answers nothing about any other address.
  const account = await findAuthUserByEmail(suppliedEmail);
  return { accountExists: !!account, accountWaiting: !!account && !account.email_confirmed_at, teamName: data.name, email: suppliedEmail };
}

export async function getBasicCoachTeamsForUser(userId: string): Promise<BasicCoachTeam[]> {
  const { data: memberships, error: membershipError } = await supabaseAdmin
    .from('basic_coach_team_users')
    .select('basic_coach_team_id')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (membershipError) throw membershipError;

  const teamIds = [...new Set((memberships ?? []).map(row => row.basic_coach_team_id).filter(Boolean))];
  if (teamIds.length === 0) return [];

  const { data: teams, error: teamsError } = await supabaseAdmin
    .from('basic_coach_teams')
    .select('id, name, primary_coach_name, primary_coach_email, sport, age_group, team_workspace_id, created_at, activated_features')
    .in('id', teamIds)
    .order('created_at', { ascending: true });

  if (teamsError) throw teamsError;
  return ((teams ?? []) as BasicCoachTeamRow[]).map(mapBasicCoachTeam);
}

export async function userOwnsBasicCoachTeam(userId: string, basicCoachTeamId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('basic_coach_team_users')
    .select('id')
    .eq('user_id', userId)
    .eq('basic_coach_team_id', basicCoachTeamId)
    .eq('status', 'active')
    .maybeSingle();

  if (error) throw error;
  return !!data;
}

/**
 * Count ACTIVE members of a Basic coach team (J5-012). Ownership is membership-row-only (no email
 * fallback since mig 092), so a team with zero active members is ORPHANED — its registrations are
 * otherwise invisible to claim discovery and unclaimable ("already claimed by another account").
 * Used to let a legitimate coach adopt such an orphan instead of dead-ending.
 */
export async function countActiveTeamMembers(basicCoachTeamId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('basic_coach_team_users')
    .select('id', { count: 'exact', head: true })
    .eq('basic_coach_team_id', basicCoachTeamId)
    .eq('status', 'active');
  if (error) throw error;
  return count ?? 0;
}

/**
 * Cheap existence/count of a user's ACTIVE Basic coach-team memberships (one membership row per
 * team per user, so this equals the number of free Coaches Portal teams they're on). Drives the
 * org-removal "off-org presence" safeguard (account preserved when > 0) and the removal-impact
 * warning. Head count only — does not hydrate team rows (keep the hot removal path light).
 */
export async function countActiveBasicCoachTeamMembershipsForUser(userId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('basic_coach_team_users')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'active');
  if (error) throw error;
  return count ?? 0;
}

/**
 * The ids of Basic coach teams a user is an active member of AND is the SOLE active member of —
 * i.e. exactly the teams that a hard account-delete would orphan (so they get deleted outright).
 * Single source of truth for "what a user-delete destroys": both `cleanupBasicCoachTeamsForUserDeletion`
 * (which deletes them) and the platform-admin pre-delete warning (which counts them) call this, so
 * the "will be deleted" set can never drift from the "is deleted" set.
 */
export async function getSoleOwnedActiveBasicCoachTeamIds(userId: string): Promise<string[]> {
  const { data: memberships, error: mErr } = await supabaseAdmin
    .from('basic_coach_team_users')
    .select('basic_coach_team_id')
    .eq('user_id', userId)
    .eq('status', 'active');
  if (mErr) throw mErr;

  const teamIds = [...new Set((memberships ?? []).map(r => r.basic_coach_team_id as string))];
  const soleOwned: string[] = [];
  for (const teamId of teamIds) {
    if ((await countActiveTeamMembers(teamId)) <= 1) soleOwned.push(teamId);
  }
  return soleOwned;
}

/**
 * Free-coach impact of deleting a user account — for the platform-admin delete confirmation
 * (informed-consent warning). `totalTeams` = active Coaches Portal teams the user is on;
 * `soleOwnedTeams` = how many of those would be PERMANENTLY DELETED (zero remaining members),
 * carrying their roster/players/fees/history with them.
 */
export async function getBasicCoachTeamDeletionImpactForUser(
  userId: string,
): Promise<{ totalTeams: number; soleOwnedTeams: number }> {
  const [totalTeams, soleOwned] = await Promise.all([
    countActiveBasicCoachTeamMembershipsForUser(userId),
    getSoleOwnedActiveBasicCoachTeamIds(userId),
  ]);
  return { totalTeams, soleOwnedTeams: soleOwned.length };
}

/**
 * Resolve a single org-less Basic coach team for the signed-in coach, ownership-checked
 * via `basic_coach_team_users`. Returns null when the team does not exist or the user is
 * not an active member — the org-less team-profile route (`/coaches/team/[basicTeamId]`)
 * uses this as its access gate (the standalone-floor analogue of
 * `canUserAccessTournamentRegistration`, which is keyed on a tournament registration).
 */
export async function getBasicCoachTeamForUser(params: {
  userId: string;
  basicCoachTeamId: string;
}): Promise<BasicCoachTeam | null> {
  if (!(await userOwnsBasicCoachTeam(params.userId, params.basicCoachTeamId))) return null;

  const { data, error } = await supabaseAdmin
    .from('basic_coach_teams')
    .select('id, name, primary_coach_name, primary_coach_email, sport, age_group, team_workspace_id, created_at, activated_features')
    .eq('id', params.basicCoachTeamId)
    .maybeSingle();

  if (error) throw error;
  return data ? mapBasicCoachTeam(data as BasicCoachTeamRow) : null;
}

export async function getPendingTournamentRegistrationForUser(
  userId: string,
  userEmail: string | null | undefined,
  registrationId: string,
): Promise<PendingTournamentRegistration | null> {
  const email = normalizeEmail(userEmail) || normalizeEmail(await getAuthUserEmail(userId));
  if (!email) return null;

  const { data, error } = await supabaseAdmin
    .from('teams')
    .select('id, name, coach, email, tournament_id')
    .eq('id', registrationId)
    .maybeSingle();

  if (error) throw error;
  if (!data || normalizeEmail(data.email) !== email) return null;

  return {
    id: data.id,
    name: data.name,
    coach: data.coach,
    email: data.email,
    tournamentId: data.tournament_id,
  };
}

/**
 * The basic_coach_team id the user OWNS that is explicitly linked to this tournament registration,
 * or null. The owner-checked resolver behind `canUserAccessTournamentRegistration` — exported so
 * coach-side WRITE routes (5j roster submit, 5l head-coach) can both gate access AND obtain the
 * team id (to read the master roster) in one call. Explicit-link only (no email-match fallback).
 */
export async function findLinkedBasicTeamForRegistration(
  userId: string,
  registrationId: string,
): Promise<string | null> {
  const { data: link, error } = await supabaseAdmin
    .from('basic_coach_team_registrations')
    .select('basic_coach_team_id')
    .eq('tournament_team_id', registrationId)
    .maybeSingle<{ basic_coach_team_id: string }>();

  if (error) throw error;
  if (!link?.basic_coach_team_id) return null;
  return await userOwnsBasicCoachTeam(userId, link.basic_coach_team_id)
    ? link.basic_coach_team_id
    : null;
}

async function createBasicCoachTeamForRegistration(
  userId: string,
  userEmail: string,
  registration: PendingTournamentRegistration,
): Promise<string> {
  const now = new Date().toISOString();
  const { data: team, error: teamError } = await supabaseAdmin
    .from('basic_coach_teams')
    .insert({
      name: registration.name,
      normalized_name: normalizeName(registration.name),
      primary_coach_name: registration.coach,
      primary_coach_email: userEmail,
      source: 'tournament_registration',
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single<{ id: string }>();

  if (teamError) throw teamError;

  const { error: membershipError } = await supabaseAdmin
    .from('basic_coach_team_users')
    .insert({
      basic_coach_team_id: team.id,
      user_id: userId,
      role: 'owner',
      status: 'active',
    });

  if (membershipError) throw membershipError;
  return team.id;
}

/**
 * Create a standalone, org-less Basic coach team with NO tournament registration
 * attached — the Phase-2 `/start/team` on-ramp. This is the deliberate new entry
 * path (source `coach_created`), distinct from `createBasicCoachTeamForRegistration`
 * (source `tournament_registration`) which only fires inside the registration-link
 * flow. The free Basic floor — NOT the Premium `team_workspaces` flip — so
 * `team_workspace_id` stays null. The caller resolves the signed-in user/email and
 * must have already gated out platform-admin sessions (see `requireCoachUser`).
 */
export async function createBasicCoachTeam(params: {
  userId: string;
  email: string;
  name: string;
  primaryCoachName?: string | null;
  sport?: string | null;
  ageGroup?: string | null;
}): Promise<string> {
  const name = cleanText(params.name, 120);
  if (!name) throw new Error('A team name is required.');

  const email = normalizeEmail(params.email);
  if (!email) throw new Error('A signed-in coach email is required.');

  const now = new Date().toISOString();
  const { data: team, error: teamError } = await supabaseAdmin
    .from('basic_coach_teams')
    .insert({
      name,
      normalized_name: normalizeName(name),
      primary_coach_name: cleanText(params.primaryCoachName, 120),
      primary_coach_email: email,
      sport: cleanText(params.sport, 80),
      age_group: cleanText(params.ageGroup, 80),
      source: 'coach_created',
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single<{ id: string }>();

  if (teamError) throw teamError;

  const { error: membershipError } = await supabaseAdmin
    .from('basic_coach_team_users')
    .insert({
      basic_coach_team_id: team.id,
      user_id: params.userId,
      role: 'owner',
      status: 'active',
    });

  if (membershipError) throw membershipError;
  return team.id;
}

/** Is this free team the twin of a LIVE Premium portal (its back-link points at a workspace in force, the one question)? */
async function isLivePortalTwin(basicCoachTeamId: string): Promise<boolean> {
  const { data: team, error } = await supabaseAdmin
    .from('basic_coach_teams')
    .select('team_workspace_id')
    .eq('id', basicCoachTeamId)
    .maybeSingle<{ team_workspace_id: string | null }>();
  if (error) throw error;
  if (!team?.team_workspace_id) return false;
  return (await workspacesInForce([team.team_workspace_id])).has(team.team_workspace_id);
}

export async function linkTournamentRegistrationToBasicCoachTeam(params: {
  userId: string;
  userEmail?: string | null;
  registrationId: string;
  basicCoachTeamId?: string | null;
  linkSource?: 'explicit' | 'registration_flow' | 'backfill';
  /** This person's registrable teams when the caller already holds them (`/api/register` asked before
   *  creating the entry) — the D1 question below is then answered without a second load. */
  registrableTeams?: readonly RegistrableTeam[];
}): Promise<{ basicCoachTeamId: string; createdTeam: boolean }> {
  const email = normalizeEmail(params.userEmail) || normalizeEmail(await getAuthUserEmail(params.userId));
  // D1 (owner, 2026-10-13): may this person file under this team? The form's own question, never twin
  // membership — at most one of the two branches below asks it.
  const mayRegister = async (teamId: string) => findRegistrableTeam(
    params.registrableTeams ?? await getRegistrableTeamsForUser(params.userId, { forCheck: true }),
    teamId,
  );
  if (!email) throw new Error('A signed-in coach email is required.');

  const registration = await getPendingTournamentRegistrationForUser(
    params.userId,
    email,
    params.registrationId,
  );
  if (!registration) {
    // Keep the literal "not linked" phrase: the basic-teams POST route maps this error to a 403
    // by matching that substring — dropping it would fall through to a 500 and (wrongly) trip the
    // observability error-alert pipeline for a benign wrong-account condition.
    throw new Error(
      `This registration is not linked to the email you're signed in as (${email}). Sign in with the invited email to continue.`,
    );
  }

  const existingBasicTeamId = await findLinkedBasicTeamForRegistration(params.userId, params.registrationId);
  if (existingBasicTeamId) {
    return { basicCoachTeamId: existingBasicTeamId, createdTeam: false };
  }

  // A link may already exist owned by ANOTHER account (findLinkedBasicTeamForRegistration only
  // returns OUR link). Detect that BEFORE creating anything so we return a clean "already
  // claimed" instead of a UNIQUE(tournament_team_id) violation that leaves an orphan team.
  const foreignLink = await findBasicCoachTeamIdForTournamentRegistration(params.registrationId);
  // Linked to a Premium team this person may register (D1, 2026-10-13) — a staff member who entered
  // their team, following the confirmation email's portal link. That is THEIR team, reached through
  // the portal; "claimed by another account" would be false, and adopting it would make them an owner.
  if (foreignLink && (await mayRegister(foreignLink))) {
    return { basicCoachTeamId: foreignLink, createdTeam: false };
  }
  if (foreignLink) {
    // ⚠ Never adopt a LIVE Premium portal's twin (/review 2026-10-14). Since D1 its entries are filed by
    // staff who are deliberately NOT members of it, so a twin whose owner left reads as "orphaned" —
    // and adopting it would make a former staff member its owner, seating them in every tournament
    // chat its entries reach. The portal's staff reach the entry through the portal (the branch above).
    if (await isLivePortalTwin(foreignLink)) {
      throw new Error('This registration has already been claimed by another account.');
    }
    // J5-012: if the linked team is ORPHANED (zero active members — e.g. a backfill team with no
    // member row, or whose only owner's account was deleted), it isn't really "claimed by another
    // account" — nobody can reach it. Let this legitimate coach ADOPT it (add themselves as active
    // owner) and reuse the existing link, instead of dead-ending. A team with a live member stays
    // protected.
    const activeMembers = await countActiveTeamMembers(foreignLink);
    if (activeMembers > 0) {
      throw new Error('This registration has already been claimed by another account.');
    }
    const { error: adoptError } = await supabaseAdmin
      .from('basic_coach_team_users')
      .insert({ basic_coach_team_id: foreignLink, user_id: params.userId, role: 'owner', status: 'active' });
    if (adoptError) {
      // A concurrent adopter won the race — re-check; if someone is now active, it's genuinely taken.
      if ((await countActiveTeamMembers(foreignLink)) > 0) {
        throw new Error('This registration has already been claimed by another account.');
      }
      throw adoptError;
    }
    // Account-first: the account now owns a team, so a waiting team has done its job (a waiting league has not).
    await clearStartDoor(params.userId, ['team']);
    return { basicCoachTeamId: foreignLink, createdTeam: false };
  }

  let basicCoachTeamId = params.basicCoachTeamId ?? null;
  let createdTeam = false;

  if (basicCoachTeamId) {
    // D1 (owner, 2026-10-13): the team must be one the form offers this person UNLOCKED — their own
    // free team, or a Premium team's twin they may register (head coach, or the Register for
    // tournaments grant). Twin MEMBERSHIP is no longer the question: only the portal's owner holds
    // it, and the staff who may register must not be made members to pass (they reach the entry
    // through the portal). Keep the "not linked" phrase — the join route maps it to a 403.
    if (!(await mayRegister(basicCoachTeamId))) {
      throw new Error('That team is not linked to your coach account.');
    }
  } else {
    basicCoachTeamId = await createBasicCoachTeamForRegistration(params.userId, email, registration);
    createdTeam = true;
  }

  const { error: linkError } = await supabaseAdmin
    .from('basic_coach_team_registrations')
    .insert({
      basic_coach_team_id: basicCoachTeamId,
      tournament_team_id: params.registrationId,
      linked_by_user_id: params.userId,
      link_source: params.linkSource ?? 'registration_flow',
    });

  if (linkError) {
    // A concurrent claim won the race (UNIQUE(tournament_team_id)). If we just created a team
    // for this claim, roll it back so a failed claim never leaves an orphan basic team (which
    // would otherwise render as a ghost empty team under "Your teams").
    if (createdTeam && basicCoachTeamId) {
      await supabaseAdmin.from('basic_coach_team_users').delete().eq('basic_coach_team_id', basicCoachTeamId);
      await supabaseAdmin.from('basic_coach_teams').delete().eq('id', basicCoachTeamId);
    }
    if ((linkError as { code?: string }).code === '23505') {
      throw new Error('This registration has already been claimed by another account.');
    }
    throw linkError;
  }

  // Account-first: a team made for this claim is the account's own, so a waiting team has done its job.
  if (createdTeam) await clearStartDoor(params.userId, ['team']);
  return { basicCoachTeamId, createdTeam };
}

export async function getBasicCoachTournamentTeamsForUser(params: {
  userId: string;
  email?: string | null;
}): Promise<BasicCoachTournamentTeam[]> {
  const basicTeams = await getBasicCoachTeamsForUser(params.userId);
  const basicTeamIds = basicTeams.map(team => team.id);

  const linkRows = basicTeamIds.length > 0
    ? await supabaseAdmin
        .from('basic_coach_team_registrations')
        .select('basic_coach_team_id, tournament_team_id')
        .in('basic_coach_team_id', basicTeamIds)
    : { data: [], error: null };

  if (linkRows.error) throw linkRows.error;

  const links = (linkRows.data ?? []) as RegistrationLinkRow[];
  const explicitRegistrationIds = [...new Set(links.map(link => link.tournament_team_id))];
  const linkByRegistrationId = new Map(links.map(link => [link.tournament_team_id, link.basic_coach_team_id]));

  const explicitRegistrations = explicitRegistrationIds.length > 0
    ? await supabaseAdmin
        .from('teams')
        .select('id, name, coach, email, status, registered_at, tournament_id, division_id')
        .in('id', explicitRegistrationIds)
    : { data: [], error: null };

  if (explicitRegistrations.error) throw explicitRegistrations.error;

  const registrationsByBasicTeamId = new Map<string, BasicCoachTeamRegistration[]>();
  for (const row of (explicitRegistrations.data ?? []) as TournamentTeamRow[]) {
    const basicCoachTeamId = linkByRegistrationId.get(row.id) ?? null;
    if (!basicCoachTeamId) continue;
    const registrations = registrationsByBasicTeamId.get(basicCoachTeamId) ?? [];
    registrations.push(mapRegistration(row, basicCoachTeamId, 'explicit'));
    registrationsByBasicTeamId.set(basicCoachTeamId, registrations);
  }

  const teams = basicTeams.map(team => ({
    ...team,
    registrations: registrationsByBasicTeamId.get(team.id) ?? [],
  }));

  return teams.map(team => ({
    ...team,
    registrations: team.registrations.sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)),
  }));
}

/** Request-memoized (cache(), primitive-keyed) variant of the basic-coach scan. A single Home
 *  load resolves access contexts (→ getBasicCoachTournamentSummary) AND the coached-team dedupe
 *  set (→ getCoachedRegistrationTeamIds) for the same user; routing both through this shared
 *  wrapper runs the 4-query scan once instead of twice. Both callers pass the same (userId, email)
 *  primitives so cache() dedupes. */
export const getBasicCoachTournamentTeamsForUserCached = cache(
  (userId: string, email: string | null) => getBasicCoachTournamentTeamsForUser({ userId, email }),
);

/**
 * Rich per-team context for the team-scoped Coaches Portal shell (nav rebuild). Per team:
 * its activated Tier-2 features (nav visibility), its most-relevant lifecycle chip (the rail
 * status indicator — best across the team's registrations), and its registration ids (so the
 * shell can resolve the "current team" from a `/coaches/tournaments/{registrationId}` path).
 * Reuses getBasicCoachTournamentTeamsForUser (teams + registrations + activatedFeatures) and
 * adds one tournament-dates lookup to compute the chips.
 */
export async function getCoachTeamContextsForUser(params: {
  userId: string;
  email?: string | null;
  today?: string;
}): Promise<CoachTeamContext[]> {
  const teams = await getBasicCoachTournamentTeamsForUser({ userId: params.userId, email: params.email });
  const today = params.today ?? tournamentToday();

  // One tournament lookup for every tournament referenced by any registration — dates for the
  // lifecycle chips PLUS identity (name/slug/status/org) for the shell's event-context header (A2).
  const tournamentIds = [
    ...new Set(
      teams.flatMap(t => t.registrations.map(r => r.tournamentId).filter((id): id is string => Boolean(id))),
    ),
  ];
  type TournamentContextRow = {
    id: string;
    name: string | null;
    slug: string | null;
    status: string | null;
    org_id: string | null;
    start_date: string | null;
    end_date: string | null;
  };
  const tournamentsById = new Map<string, TournamentContextRow>();
  if (tournamentIds.length > 0) {
    const { data, error } = await supabaseAdmin
      .from('tournaments')
      .select('id, name, slug, status, org_id, start_date, end_date')
      .in('id', tournamentIds);
    if (error) throw error;
    for (const row of (data ?? []) as TournamentContextRow[]) {
      tournamentsById.set(row.id, row);
    }
  }
  const orgIds = [
    ...new Set([...tournamentsById.values()].map(t => t.org_id).filter((id): id is string => Boolean(id))),
  ];
  const orgsById = new Map<string, { name: string | null; slug: string | null }>();
  if (orgIds.length > 0) {
    const { data, error } = await supabaseAdmin
      .from('organizations')
      .select('id, name, slug')
      .in('id', orgIds);
    if (error) throw error;
    for (const row of (data ?? []) as Array<{ id: string; name: string | null; slug: string | null }>) {
      orgsById.set(row.id, { name: row.name, slug: row.slug });
    }
  }

  return teams.map(team => {
    const registrations: CoachTeamContextRegistration[] = team.registrations.map(reg => {
      const tournament = reg.tournamentId ? tournamentsById.get(reg.tournamentId) : null;
      const org = tournament?.org_id ? orgsById.get(tournament.org_id) : null;
      const chipRaw = tournament ? deriveCoachLifecycleChip(tournament.start_date, tournament.end_date, today, tournament.status) : null;
      return {
        id: reg.id,
        tournamentId: reg.tournamentId,
        tournamentName: tournament?.name ?? null,
        tournamentSlug: tournament?.slug ?? null,
        // Same publicness rule as the record page: only active|completed tournaments
        // have a public site the Flip can land on (draft/hidden/archived → no pill).
        tournamentIsPublic: tournament?.status === 'active' || tournament?.status === 'completed',
        orgName: org?.name ?? null,
        orgSlug: org?.slug ?? null,
        startDate: tournament?.start_date ?? null,
        endDate: tournament?.end_date ?? null,
        chip: chipRaw && chipRaw.state !== 'unknown' ? chipRaw : null,
      };
    });
    // Best (lowest-rank) lifecycle chip across the team's registrations → the header status.
    let best: { state: string; label: string; rank: number } | null = null;
    let bestReg: CoachTeamContextRegistration | null = null;
    for (const reg of registrations) {
      if (reg.chip && (!best || reg.chip.rank < best.rank)) {
        best = reg.chip;
        bestReg = reg;
      }
    }
    // The team-only header's "next event" line follows the chip that drives `lifecycle`;
    // a finished event (chip hidden per the A1 'complete' rule) gets no meta line either — and neither
    // does one whose dates are over but which the organizer hasn't closed ('wrapping_up'): it keeps
    // its "Game Day" chip, but it is not a NEXT event.
    const nextEvent = best && best.state !== 'complete' && best.state !== 'wrapping_up' && bestReg
      ? {
          registrationId: bestReg.id,
          name: bestReg.tournamentName,
          startDate: bestReg.startDate,
          endDate: bestReg.endDate,
        }
      : null;
    return {
      id: team.id,
      name: team.name,
      activatedFeatures: team.activatedFeatures,
      lifecycle: best,
      registrationIds: team.registrations.map(r => r.id),
      registrations,
      nextEvent,
    };
  });
}

/** The Tier-2 capability keys a coach can activate (mig 131 `activated_features`). */
export const ACTIVATABLE_FEATURES = ['roster', 'schedule', 'fees', 'announcements'] as const;
export type ActivatableFeature = (typeof ACTIVATABLE_FEATURES)[number];

export function isActivatableFeature(value: string): value is ActivatableFeature {
  return (ACTIVATABLE_FEATURES as readonly string[]).includes(value);
}

/**
 * Turn a Tier-2 feature on (or off) for a basic team — drives Coaches Portal nav visibility
 * (progressive disclosure). Idempotent: activating an already-active feature is a no-op.
 * Caller MUST have already verified ownership (the API guards with requireBasicCoachTeamOwner).
 * Returns the resulting activated_features set.
 *
 * The merge happens INSIDE one UPDATE, in the mig-211 function — deliberately NOT a
 * select-then-update in app code. That earlier shape lost writes: two activations for the same
 * team inside each other's read window (one coach, phone + laptop, or two tabs) both started from
 * the pre-write set, so the second overwrote the first and a tool the coach had just switched on
 * silently vanished from their nav. `UPDATE ... SET x = f(x)` re-reads under the row lock, so
 * concurrent callers serialise. Do not "simplify" this back into a read-modify-write.
 */
export async function setBasicCoachTeamFeature(
  basicCoachTeamId: string,
  feature: ActivatableFeature,
  active: boolean,
): Promise<string[]> {
  const { data, error } = await supabaseAdmin.rpc('set_basic_coach_team_feature', {
    p_team_id: basicCoachTeamId,
    p_feature: feature,
    p_active: active,
  });
  if (error) throw error;

  return parseActivatedFeatures(data);
}

export async function getBasicCoachTournamentHistoryForTeam(
  basicCoachTeamId: string,
): Promise<BasicCoachTournamentHistoryEntry[]> {
  const { data: links, error: linkError } = await supabaseAdmin
    .from('basic_coach_team_registrations')
    .select('tournament_team_id')
    .eq('basic_coach_team_id', basicCoachTeamId);

  if (linkError) throw linkError;

  const registrationIds = [...new Set((links ?? []).map(link => link.tournament_team_id).filter(Boolean))];
  return getBasicCoachTournamentHistoryForRegistrationIds(registrationIds, basicCoachTeamId);
}

/**
 * Same entry shape as `getBasicCoachTournamentHistoryForTeam`, but driven directly by a set of
 * `teams` (tournament registration) ids rather than resolved through the `basic_coach_team_registrations`
 * bridge. Lets the paid-portal side (Phase 2, `rep_team_tournament_registrations` — mig 196) build
 * history entries for admin-linked registrations that have no basic-coach-team backing at all
 * (`basicCoachTeamId` is then null on every entry). Extracted so both bridges produce byte-identical
 * shapes — never duplicate the tournament/org/division/fee-status assembly below.
 */
export async function getBasicCoachTournamentHistoryForRegistrationIds(
  registrationIds: string[],
  basicCoachTeamId: string | null,
): Promise<BasicCoachTournamentHistoryEntry[]> {
  if (registrationIds.length === 0) return [];

  const { data: registrations, error: registrationError } = await supabaseAdmin
    .from('teams')
    .select('id, name, coach, email, status, registered_at, tournament_id, division_id, payment_status, deposit_paid, total_paid, entry_lowered')
    .in('id', registrationIds);

  if (registrationError) throw registrationError;

  const tournamentIds = [...new Set(((registrations ?? []) as TournamentTeamRow[])
    .map(row => row.tournament_id)
    .filter(Boolean))] as string[];

  // Division-level fee schedules (a division fee overrides the tournament fee — resolved inside
  // buildCoachTournamentStatus). Only fetched for the divisions actually referenced. Both id sets
  // come from `registrations`, so neither query waits on the other.
  const divisionIds = [...new Set(((registrations ?? []) as TournamentTeamRow[])
    .map(row => row.division_id)
    .filter(Boolean))] as string[];

  const [
    { data: tournaments, error: tournamentError },
    { data: divisions, error: divisionError },
    ourTeams,
  ] = await Promise.all([
    tournamentIds.length > 0
      ? supabaseAdmin
          .from('tournaments')
          .select('id, name, slug, year, start_date, end_date, org_id, status, fee_schedule_mode, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date, settings')
          .in('id', tournamentIds)
      : Promise.resolve({ data: [], error: null }),
    divisionIds.length > 0
      ? supabaseAdmin
          .from('divisions')
          .select('id, name, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date')
          .in('id', divisionIds)
      : Promise.resolve({ data: [], error: null }),
    ourTeamIdsAmong(registrationIds),
  ]);

  if (tournamentError) throw tournamentError;
  if (divisionError) throw divisionError;

  const tournamentRows = (tournaments ?? []) as TournamentRow[];
  const tournamentMap = new Map(tournamentRows.map(tournament => [tournament.id, tournament]));

  const divisionMap = new Map(((divisions ?? []) as DivisionFeeRow[]).map(d => [d.id, d]));

  const orgIds = [...new Set(tournamentRows.map(tournament => tournament.org_id).filter(Boolean))] as string[];
  const { data: orgs, error: orgError } = orgIds.length > 0
    ? await supabaseAdmin
        .from('organizations')
        .select('id, slug, name')
        .in('id', orgIds)
    : { data: [], error: null };

  if (orgError) throw orgError;

  const orgMap = new Map(((orgs ?? []) as OrgRow[]).map(org => [org.id, org]));

  return ((registrations ?? []) as TournamentTeamRow[])
    .map(row => {
      const registration = mapRegistration(row, basicCoachTeamId, 'explicit');
      const tournament = row.tournament_id ? tournamentMap.get(row.tournament_id) ?? null : null;
      const org = tournament?.org_id ? orgMap.get(tournament.org_id) ?? null : null;
      const division = row.division_id ? divisionMap.get(row.division_id) ?? null : null;

      // Outstanding entry fee — only for accepted registrations (a pending one owes nothing yet), and never for a
      // tournament that doesn't track payments.
      const entryFeeTracked = tournamentTracksPayments(tournament?.settings);
      let amountDue: number | null = null;
      if (registration.status === 'accepted') {
        const status = buildCoachTournamentStatus({
          team: {
            divisionId: row.division_id,
            paymentStatus: row.payment_status ?? null,
            depositPaid: row.deposit_paid ?? null,
            totalPaid: row.total_paid ?? null,
            entryLowered: row.entry_lowered ?? null,
            checkInStatus: null,
            checkedInAt: null,
            rosterSubmittedAt: null,
            rosterConfirmedAt: null,
            paymentCollectedAt: null,
          },
          tournament: tournament
            ? {
                feeMode: tournament.fee_schedule_mode ?? null,
                tracksPayments: entryFeeTracked,
                depositAmount: tournament.deposit_amount ?? null,
                depositDueDate: tournament.deposit_due_date ?? null,
                totalFeeAmount: tournament.total_fee_amount ?? null,
                totalFeeDueDate: tournament.total_fee_due_date ?? null,
              }
            : null,
          division: division
            ? {
                id: division.id,
                name: division.name,
                depositAmount: division.deposit_amount,
                depositDueDate: division.deposit_due_date,
                totalFeeAmount: division.total_fee_amount,
                totalFeeDueDate: division.total_fee_due_date,
              }
            : null,
        });
        // The club's own team owes no entry fee (owner 2026-10-21), whatever the event charges.
        amountDue = ourTeams.has(row.id) ? 0 : status.fee.amountDue;
      }

      return {
        registration,
        tournament: tournament
          ? {
              id: tournament.id,
              name: tournament.name,
              slug: tournament.slug,
              year: tournament.year,
              startDate: tournament.start_date,
              endDate: tournament.end_date,
              status: tournament.status,
            }
          : null,
        org: org
          ? {
              id: org.id,
              slug: org.slug,
              name: org.name,
            }
          : null,
        amountDue,
        entryFeeTracked,
        ourTeam: ourTeams.has(row.id),
      };
    })
    .sort((a, b) => b.registration.registeredAt.localeCompare(a.registration.registeredAt));
}

/** The Overview schedule tile's registration-fed game (conversion sweep C5): what the
 *  tile shows when the coach's self-entered schedule is empty but the team is in a
 *  tournament — their live game right now, else the next scheduled one. */
export type BasicCoachRegistrationGame = {
  opponentName: string;
  /** Home reads "vs", away reads "at" (Stage 7d T9). */
  isHome: boolean;
  myScore: number | null;
  oppScore: number | null;
  isLive: boolean;
  /** "Today" or a short calendar label like "Sat, Jul 18". */
  dateLabel: string;
  /** Local start time — upcoming games only (a live game is on right now). */
  timeLabel: string | null;
  location: string | null;
  tournamentName: string;
};

// Empty-slot sentinel some games use instead of NULL for an unassigned team
// (matches the tournament record / public game page resolution).
const NIL_GAME_TEAM_UUID = '00000000-0000-0000-0000-000000000000';

/**
 * Live-now (else next-scheduled) game across a team's ACCEPTED tournament registrations,
 * for the standalone Overview's schedule tile (C5). Takes the already-loaded history
 * (the page fetches it anyway); its three narrow queries (division visibility, games,
 * accepted-opponent names) run concurrently — games/names fetch for ALL accepted
 * registrations and the published-division reveal rule filters in memory. Honors the
 * same reveal rules as the tournament record: only divisions with a PUBLISHED schedule
 * surface games, and opponent names resolve only from accepted teams (else placeholder).
 * "Live" mirrors CoachLiveSchedule: `isGameLive` (lib/game-status.ts) — the game's own time
 * window, in the tournament timezone (never raw UTC — the J6-056 rollover trap).
 */
/** One row of the accepted-registration games query, shared by the two functions below. */
type AcceptedGameRow = {
  id: string;
  game_date: string | null;
  game_time: string | null;
  location: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  home_score: number | null;
  away_score: number | null;
  status: string;
  tournament_id: string;
  home_placeholder: string | null;
  away_placeholder: string | null;
  duration_minutes: number | null;
};

/**
 * Shared loader for a team's ACCEPTED + PUBLISHED tournament game rows — the "honest reveal" query
 * (published divisions only; opponent names from accepted teams only) that both
 * `getNextRegistrationGameForTeam` and `getRegistrationGamesForTeam` build on. Returns `null` when
 * there is nothing to reveal (no accepted registration / no division / no published division), so
 * callers can early-return their own empty shape. Keeping this in ONE place means the reveal rule
 * (a real security-adjacent rule) can never drift between the two callers.
 */
async function loadAcceptedTournamentGameRows(
  history: BasicCoachTournamentHistoryEntry[],
): Promise<{
  rows: AcceptedGameRow[];
  registrationIdSet: Set<string>;
  teamNameById: Map<string, string>;
  entries: BasicCoachTournamentHistoryEntry[];
  today: string;
  nowTime: string;
} | null> {
  const accepted = history.filter(
    entry => entry.registration.status === 'accepted' && entry.tournament && entry.registration.tournamentId,
  );
  if (accepted.length === 0) return null;

  const divisionIds = [...new Set(accepted.map(e => e.registration.divisionId).filter(Boolean))] as string[];
  if (divisionIds.length === 0) return null;

  const tournamentIds = [...new Set(accepted.map(e => e.registration.tournamentId))] as string[];
  const registrationIdList = accepted.map(e => e.registration.id).join(',');

  const [
    { data: divisions, error: divisionError },
    { data: games, error: gamesError },
    { data: acceptedTeams, error: teamsError },
  ] = await Promise.all([
    // Every division of these tournaments: a game is shown by its OWN division's publish state, not only the team's
    // (a moved team's old games and a crossover game keep their division — Stage 0 · D1).
    supabaseAdmin.from('divisions').select('id, schedule_visibility').in('tournament_id', tournamentIds),
    supabaseAdmin
      .from('games')
      .select('id, game_date, game_time, location, home_team_id, away_team_id, home_score, away_score, status, tournament_id, division_id, home_placeholder, away_placeholder, duration_minutes')
      .in('tournament_id', tournamentIds)
      .or(`home_team_id.in.(${registrationIdList}),away_team_id.in.(${registrationIdList})`)
      .order('game_date', { ascending: true })
      .order('game_time', { ascending: true }),
    // Opponent names resolve from the accepted set only (never a pending/waitlisted team).
    supabaseAdmin.from('teams').select('id, name').in('tournament_id', tournamentIds).eq('status', 'accepted'),
  ]);
  if (divisionError) throw divisionError;
  if (gamesError) throw gamesError;
  if (teamsError) throw teamsError;

  const publishedDivisions = new Set(
    ((divisions ?? []) as Array<{ id: string; schedule_visibility: string | null }>)
      .filter(d => d.schedule_visibility === 'published')
      .map(d => d.id),
  );
  const entries = accepted.filter(
    e => e.registration.divisionId && publishedDivisions.has(e.registration.divisionId),
  );
  if (entries.length === 0) return null;
  const registrationIdSet = new Set(entries.map(e => e.registration.id));

  const rows = ((games ?? []) as Array<AcceptedGameRow & { division_id: string | null }>).filter(g =>
    g.division_id !== null && publishedDivisions.has(g.division_id) && (
      (g.home_team_id !== null && registrationIdSet.has(g.home_team_id)) ||
      (g.away_team_id !== null && registrationIdSet.has(g.away_team_id))
    ),
  );
  const teamNameById = new Map(
    ((acceptedTeams ?? []) as Array<{ id: string; name: string }>).map(t => [t.id, t.name] as const),
  );
  const { date: today, time: nowTime } = tournamentNow();
  return { rows, registrationIdSet, teamNameById, entries, today, nowTime };
}

export async function getNextRegistrationGameForTeam(
  history: BasicCoachTournamentHistoryEntry[],
): Promise<BasicCoachRegistrationGame | null> {
  const loaded = await loadAcceptedTournamentGameRows(history);
  if (!loaded) return null;
  const { rows, registrationIdSet, teamNameById, entries, today, nowTime } = loaded;

  // "Playing now" by the ONE shared rule (lib/game-status.ts, Stage 7d T8) — the game's own time
  // window — not the old "a score was entered today", which missed a game in progress with no score.
  const liveGame = rows.find(g => isGameLive(
    { status: g.status, date: g.game_date, time: g.game_time },
    g.duration_minutes ?? DEFAULT_GAME_DURATION_MINUTES,
  )) ?? null;
  const upcomingGame = rows.find(g =>
    g.status === 'scheduled' &&
    g.game_date !== null &&
    (g.game_date > today || (g.game_date === today && (!g.game_time || g.game_time >= nowTime))),
  ) ?? null;
  const game = liveGame ?? upcomingGame;
  if (!game) return null;

  const isHome = game.home_team_id !== null && registrationIdSet.has(game.home_team_id);
  const opponentId = isHome ? game.away_team_id : game.home_team_id;
  const opponentName =
    (opponentId && opponentId !== NIL_GAME_TEAM_UUID ? teamNameById.get(opponentId) : undefined)
      ?? (isHome ? game.away_placeholder : game.home_placeholder)
      ?? 'TBD';

  // The games query guarantees one side is ours, so this lookup always succeeds.
  const myRegistrationId = isHome ? game.home_team_id : game.away_team_id;
  const entry = entries.find(e => e.registration.id === myRegistrationId);

  const isLive = game === liveGame;
  return {
    opponentName,
    isHome,
    myScore: isHome ? game.home_score : game.away_score,
    oppScore: isHome ? game.away_score : game.home_score,
    isLive,
    dateLabel: game.game_date === today ? 'Today' : formatGameDateLabel(game.game_date),
    timeLabel: isLive ? null : formatGameTimeLabel(game.game_time),
    location: game.location,
    tournamentName: entry?.tournament?.name ?? '',
  };
}

/**
 * A team's real tournament game, shaped for the Schedule tab merge (WI-2B) — read-only.
 * ⚠ SECURITY INVARIANT: this shape carries NO fee/money field, which is why the `/tournament-games`
 * route (unlike its tournament-history sibling) skips the WI-5 money-redaction gate. Do NOT add an
 * `amountDue`/fee field here without also wiring `isMoneyRedactedForTeam` into that route, or a
 * money-off assistant coach would receive fee data unredacted.
 */
export type CoachScheduleTournamentGame = {
  id: string;
  /** ISO local start ("YYYY-MM-DDThh:mm") for interleaving with self-entered events; null when unscheduled. */
  startsAt: string | null;
  gameDate: string | null;
  dateLabel: string;
  timeLabel: string | null;
  opponentName: string;
  /** Team-relative side (Batch 4): the mirror carries it onto the coach's calendar as game context. */
  homeAway: 'home' | 'away';
  location: string | null;
  myScore: number | null;
  oppScore: number | null;
  status: string;
  /** The one score-state classification, computed once here so consumers don't re-derive it:
   *  'live' = inside the game's own time window (the shared rule, `isGameLive` — Stage 7d T8);
   *  'final' = both scores in; else 'scheduled'. */
  phase: 'live' | 'final' | 'scheduled';
  /** Over, and nobody has entered a score (`isGameOverUnscored`, the app's one rule for "No score yet"). */
  overUnscored: boolean;
  result: 'win' | 'loss' | 'tie' | null;
  tournamentName: string;
  /** The team's own tournament ENTRY this game belongs to (`teams.id`) — the road back from the
   *  Schedule's game sheet to the coach's tournament page (Stage 7d, drawing 8). */
  registrationId: string;
  /** Public game page — present only when the tournament is publicly visible (active|completed). */
  href: string | null;
};

/**
 * WI-2B: ALL of a team's real tournament games across its accepted registrations, for the Schedule
 * tab (folded in read-only alongside self-entered events). Same honest-reveal rules as the tournament
 * record + `getNextRegistrationGameForTeam`: only PUBLISHED divisions surface games, opponent names
 * resolve only from accepted teams, "live" = a submitted score on a game dated today (tournament tz,
 * never raw UTC). Public game links appear only for active|completed tournaments (a draft has no
 * public page). Takes the already-loaded history so it adds no extra history fetch.
 */
export async function getRegistrationGamesForTeam(
  history: BasicCoachTournamentHistoryEntry[],
): Promise<CoachScheduleTournamentGame[]> {
  const loaded = await loadAcceptedTournamentGameRows(history);
  if (!loaded) return [];
  const { rows, registrationIdSet, teamNameById, entries, today } = loaded;

  // Per-tournament public-link context (slug/status) keyed off the accepted history entries.
  const tournamentCtx = new Map<string, { orgSlug: string | null; tournamentSlug: string | null; isPublic: boolean; name: string }>();
  for (const e of entries) {
    const tid = e.registration.tournamentId;
    if (tid && !tournamentCtx.has(tid)) {
      tournamentCtx.set(tid, {
        orgSlug: e.org?.slug ?? null,
        tournamentSlug: e.tournament?.slug ?? null,
        isPublic: e.tournament?.status === 'active' || e.tournament?.status === 'completed',
        name: e.tournament?.name ?? '',
      });
    }
  }

  return rows.map(game => {
    const isHome = game.home_team_id !== null && registrationIdSet.has(game.home_team_id);
    const opponentId = isHome ? game.away_team_id : game.home_team_id;
    const opponentName =
      (opponentId && opponentId !== NIL_GAME_TEAM_UUID ? teamNameById.get(opponentId) : undefined)
        ?? (isHome ? game.away_placeholder : game.home_placeholder)
        ?? 'TBD';
    const myScore = isHome ? game.home_score : game.away_score;
    const oppScore = isHome ? game.away_score : game.home_score;
    const hasScore = myScore != null && oppScore != null;
    // 'live' = inside the game's own time window — the ONE shared rule (Stage 7d T8; it was "a score
    // submitted today", which missed a game in progress with no score yet). Otherwise ANY game that
    // already has both scores shows them ('final') — this must cover a still-pending SUBMITTED score
    // whose day has passed, so a played+scored game never reads as unplayed.
    const phase: 'live' | 'final' | 'scheduled' =
      isGameLive({ status: game.status, date: game.game_date, time: game.game_time }, game.duration_minutes ?? DEFAULT_GAME_DURATION_MINUTES) ? 'live'
        : hasScore ? 'final'
          : 'scheduled';
    // The W/L/T badge asserts an outcome, so it shows ONLY for a truly finalized result
    // (completed/forfeit). A pending submitted score shows the numbers without claiming the result.
    const isFinalized = game.status === 'completed' || game.status === 'forfeit';
    const result: 'win' | 'loss' | 'tie' | null =
      isFinalized && hasScore
        ? (myScore! > oppScore! ? 'win' : myScore! < oppScore! ? 'loss' : 'tie')
        : null;
    const ctx = tournamentCtx.get(game.tournament_id);
    const href = ctx?.isPublic && ctx.orgSlug && ctx.tournamentSlug
      ? `/${ctx.orgSlug}/${ctx.tournamentSlug}/schedule/${game.id}`
      : null;
    return {
      id: game.id,
      // A tournament game's date + time are the ORG'S WALL CLOCK (`game_date` + `game_time`), and
      // this value is written straight into `rep_team_events.starts_at` (a timestamptz) by the
      // Batch 4 mirror. Resolve it to a real instant here — a naive literal would be read by
      // Postgres in the UTC session zone, so a 2 PM game would mirror onto the coach's calendar
      // as 10 AM and their schedule would disagree with the tournament they are playing in.
      startsAt: zonedWallClockToUtc(game.game_date, game.game_time ?? '00:00'),
      gameDate: game.game_date,
      dateLabel: game.game_date === today ? 'Today' : formatGameDateLabel(game.game_date),
      timeLabel: formatGameTimeLabel(game.game_time),
      opponentName,
      homeAway: isHome ? 'home' : 'away',
      location: game.location,
      myScore,
      oppScore,
      status: game.status,
      phase,
      overUnscored: isGameOverUnscored({
        status: game.status, date: game.game_date, time: game.game_time, durationMinutes: game.duration_minutes,
        homeScore: game.home_score, awayScore: game.away_score,
      }),
      result,
      tournamentName: ctx?.name ?? '',
      // The loader guarantees one side is ours.
      registrationId: (isHome ? game.home_team_id : game.away_team_id) as string,
      href,
    };
  });
}

/**
 * Resolve the Basic-coach team id linked to a rep team's workspace — the free-team SHADOW every paid
 * portal needs, because the coach-side tournament record, roster submission and the public register
 * form's team picker all key on it — self-healing the link (persisting it both ways) on first resolve.
 *
 * Three sources, in order:
 *  1. the stored back-link (an upgrade or a claim wrote it at provisioning);
 *  2. the workspace's source registration (a claimed tournament entry — adopt its free team);
 *  3. **create one** (2026-09-13, "your team in your own tournament" Part C). A workspace started
 *     from scratch — direct signup, no free team, no claimed entry — used to resolve `null` forever,
 *     so its coach registering on ANY public page minted a separate free team the paid portal could
 *     never see, and the hosted-tournament "Add my team" door had nothing to bridge to. The shadow is
 *     named after the rep team, owned by the workspace's primary owner, `source: 'premium_upgrade'`
 *     (the CHECK value that already means "exists because of a paid workspace"). Provisioning calls
 *     this too, so a new portal has its shadow from minute one; this branch is the repair for the
 *     ones that don't (a data-only backfill covers the stock; this covers any that slip past it).
 *
 * Returns `null` only when a shadow cannot exist (no primary owner to own it).
 */
export async function resolveBasicCoachTeamIdForWorkspace(teamWorkspace: {
  id: string;
  repTeamId: string;
  primaryOwnerUserId: string | null;
  sourceTournamentTeamId: string | null;
  basicCoachTeamId: string | null;
}): Promise<string | null> {
  if (teamWorkspace.basicCoachTeamId) return teamWorkspace.basicCoachTeamId;

  const adopted = teamWorkspace.sourceTournamentTeamId
    ? await findBasicCoachTeamIdForTournamentRegistration(teamWorkspace.sourceTournamentTeamId)
    : null;
  if (adopted) {
    await Promise.all([
      supabaseAdmin.from('team_workspaces').update({ basic_coach_team_id: adopted }).eq('id', teamWorkspace.id),
      supabaseAdmin.from('basic_coach_teams').update({ team_workspace_id: teamWorkspace.id }).eq('id', adopted),
    ]).then(results => {
      for (const { error } of results) if (error) throw error;
    });
    return adopted;
  }

  // Contained: this runs on READ paths (tournament history feeds the Overview tile, the Schedule
  // chips and the Tournaments page). A hiccup minting the shadow must degrade to "no shadow yet"
  // (the pre-2026-09-13 answer), never 500 a page load; the next read tries again.
  try {
    return await createWorkspaceShadowBasicCoachTeam(teamWorkspace);
  } catch (err) {
    console.error('[resolveBasicCoachTeamIdForWorkspace] free-team shadow not created (non-fatal, retried on next read):', err);
    return null;
  }
}

async function createWorkspaceShadowBasicCoachTeam(teamWorkspace: {
  id: string;
  repTeamId: string;
  primaryOwnerUserId: string | null;
}): Promise<string | null> {
  const ownerUserId = teamWorkspace.primaryOwnerUserId;
  if (!ownerUserId) return null;

  // A shadow minted earlier whose back-link never landed (a crash between the insert and the
  // claim below) is adopted, not duplicated — nothing in the schema makes team_workspace_id unique.
  const { data: orphan, error: orphanError } = await supabaseAdmin
    .from('basic_coach_teams')
    .select('id')
    .eq('team_workspace_id', teamWorkspace.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (orphanError) throw orphanError;
  if (orphan) {
    const { error: relinkError } = await supabaseAdmin
      .from('team_workspaces')
      .update({ basic_coach_team_id: orphan.id })
      .eq('id', teamWorkspace.id)
      .is('basic_coach_team_id', null);
    if (relinkError) throw relinkError;
    await ensureOwnerMembership(orphan.id, ownerUserId);
    return orphan.id;
  }

  const [{ data: repTeam, error: repTeamError }, ownerEmail] = await Promise.all([
    supabaseAdmin
      .from('rep_teams')
      .select('name, sport, division')
      .eq('id', teamWorkspace.repTeamId)
      .maybeSingle<{ name: string; sport: string | null; division: string | null }>(),
    getAuthUserEmail(ownerUserId),
  ]);
  if (repTeamError) throw repTeamError;
  if (!repTeam) return null;
  // primary_coach_email is NOT NULL: an owner with no email cannot own a shadow (never seen in
  // practice — every account here is an email account — but the column would refuse, loudly).
  const email = normalizeEmail(ownerEmail);
  if (!email) return null;

  const now = new Date().toISOString();
  const { data: team, error: teamError } = await supabaseAdmin
    .from('basic_coach_teams')
    .insert({
      name: repTeam.name,
      normalized_name: normalizeName(repTeam.name),
      primary_coach_name: null,
      primary_coach_email: email,
      sport: cleanText(repTeam.sport, 80),
      age_group: cleanText(repTeam.division, 80),
      source: 'premium_upgrade',
      team_workspace_id: teamWorkspace.id,
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single<{ id: string }>();
  if (teamError) throw teamError;

  // Atomic claim on the workspace side (`WHERE basic_coach_team_id IS NULL`): two concurrent
  // resolvers each mint a team, exactly one wins; the loser deletes its orphan and reads the winner.
  const { data: claimed, error: claimError } = await supabaseAdmin
    .from('team_workspaces')
    .update({ basic_coach_team_id: team.id })
    .eq('id', teamWorkspace.id)
    .is('basic_coach_team_id', null)
    .select('id');
  if (claimError) throw claimError;
  if ((claimed?.length ?? 0) === 0) {
    // Read the winner BEFORE deleting anything: the other resolver may have ADOPTED this very team
    // through the orphan branch above (it carries the workspace back-link the moment it is inserted).
    // Deleting it then would leave the workspace pointing at nothing (the FK sets null) — a race the
    // registration form's load makes reachable, since two staff or two tabs resolve at once (/review
    // 2026-10-14). Only a team that genuinely lost is removed.
    const { data: current, error: readError } = await supabaseAdmin
      .from('team_workspaces')
      .select('basic_coach_team_id')
      .eq('id', teamWorkspace.id)
      .maybeSingle<{ basic_coach_team_id: string | null }>();
    if (readError) throw readError;
    if (current?.basic_coach_team_id === team.id) {
      await ensureOwnerMembership(team.id, ownerUserId);
      return team.id;
    }
    await supabaseAdmin.from('basic_coach_teams').delete().eq('id', team.id);
    return current?.basic_coach_team_id ?? null;
  }

  await ensureOwnerMembership(team.id, ownerUserId);
  return team.id;
}

async function ensureOwnerMembership(basicCoachTeamId: string, userId: string): Promise<void> {
  if (await userOwnsBasicCoachTeam(userId, basicCoachTeamId)) return;
  const { error } = await supabaseAdmin
    .from('basic_coach_team_users')
    .insert({ basic_coach_team_id: basicCoachTeamId, user_id: userId, role: 'owner', status: 'active' });
  if (error) throw error;
}

/**
 * Merged tournament history for a rep team (paid-portal side) across BOTH bridges to a tournament
 * registration: the workspace bridge (`team_workspaces.basic_coach_team_id`, the free-portal-upgrade
 * path) and the admin-link bridge (`rep_team_tournament_registrations`, mig 196 — org-created rep
 * teams with no workspace). Dedupes by registration id with the workspace entry winning (it already
 * carries a real `basicCoachTeamId`; an admin-link entry for the same registration would only ever be
 * a redundant shadow of it). The two bridge lookups are independent, so they run concurrently; the
 * workspace-dependent resolve + history fetch continues after.
 *
 * ⚠ This is now the ONLY reader of the two bridges together. `lib/db.ts` used to derive bridge
 * EXISTENCE separately for a sidebar signal, which meant a new bridge had to be added in two
 * places; that signal was deleted 2026-08-16 with the "Explore" shelf it fed, so a new bridge
 * belongs here alone.
 */
export async function getMergedTournamentHistoryForRepTeam(repTeamId: string): Promise<{
  history: BasicCoachTournamentHistoryEntry[];
  basicCoachTeamId: string | null;
  linkage: 'workspace' | 'admin-link' | 'none';
}> {
  const [workspace, linkedRegistrationIds] = await Promise.all([
    getTeamWorkspaceForRepTeam(repTeamId),
    getLinkedRegistrationIdsForRepTeam(repTeamId),
  ]);

  const basicCoachTeamId = workspace ? await resolveBasicCoachTeamIdForWorkspace(workspace) : null;
  const workspaceHistory = basicCoachTeamId
    ? await getBasicCoachTournamentHistoryForTeam(basicCoachTeamId)
    : [];

  const workspaceRegIds = new Set(workspaceHistory.map(entry => entry.registration.id));
  const adminOnlyRegistrationIds = linkedRegistrationIds.filter(id => !workspaceRegIds.has(id));
  const adminLinkHistory = adminOnlyRegistrationIds.length > 0
    ? await getBasicCoachTournamentHistoryForRegistrationIds(adminOnlyRegistrationIds, basicCoachTeamId)
    : [];

  const history = [...workspaceHistory, ...adminLinkHistory];
  const linkage: 'workspace' | 'admin-link' | 'none' = basicCoachTeamId
    ? 'workspace'
    : linkedRegistrationIds.length > 0
      ? 'admin-link'
      : 'none';

  return { history, basicCoachTeamId, linkage };
}

export async function getBasicCoachTournamentSummary(params: {
  userId: string;
  email?: string | null;
}) {
  // Drop free teams already upgraded to a LIVE Premium portal — to the coach those are now
  // their Premium team (reached via the Premium workspace), so the launchpad must not show a
  // second, free "Coaches Portal" card for them. Mirrors the free /coaches "Your teams" list.
  // Canceled upgrades are kept (the free team is usable again).
  const teams = await excludeActivePremiumUpgrades(
    await getBasicCoachTournamentTeamsForUserCached(params.userId, params.email ?? null),
  );
  const registrationIds = new Set<string>();
  const tournamentIds = new Set<string>();

  for (const team of teams) {
    for (const registration of team.registrations) {
      registrationIds.add(registration.id);
      if (registration.tournamentId) tournamentIds.add(registration.tournamentId);
    }
  }

  return {
    teamCount: teams.length,
    registrationCount: registrationIds.size,
    tournamentCount: tournamentIds.size,
    // Per-team shape lets the access-context resolver route a bare (no-tournament)
    // team to its org-less home instead of the empty tournament-records archive.
    teams: teams.map(team => ({
      id: team.id,
      name: team.name,
      registrationCount: team.registrations.length,
    })),
  };
}

/**
 * The set of tournament-registration team ids (`teams.id`) this user COACHES — used by
 * Unified Home to dedupe the Following section: a team you coach must not also render as
 * a fan "Following" card (role chip wins, §3c). Fan follows reference `teams.id`, and a
 * basic-coach registration's `id` is the same `teams.id` (via basic_coach_team_registrations),
 * so this is the "normalize basic-coach synthetic context ids to real team ids" step the
 * plan requires. Premium (rep_teams) coaching lives in a different id namespace and never
 * collides with a team follow, so it correctly does not participate here.
 */
export async function getCoachedRegistrationTeamIds(params: {
  userId: string;
  email?: string | null;
}): Promise<Set<string>> {
  const teams = await getBasicCoachTournamentTeamsForUserCached(params.userId, params.email ?? null);
  const ids = new Set<string>();
  for (const team of teams) {
    for (const registration of team.registrations) ids.add(registration.id);
  }
  return ids;
}

/**
 * The access gate for a tournament registration record: a user may see it iff they own the
 * Basic coach team the registration is linked to.
 *
 * Returns the LINKED BASIC TEAM ID (truthy) rather than a bare marker, because access and
 * team-identity are the same fact resolved by the same query — the record page previously ran
 * this lookup twice (once to gate, once to resolve the afterglow's team). Callers that only
 * need a yes/no should read it as truthy; never re-query for the id after calling this.
 */
export async function canUserAccessTournamentRegistration(params: {
  userId: string;
  email?: string | null;
  registrationId: string;
}): Promise<string | null> {
  return await findLinkedBasicTeamForRegistration(params.userId, params.registrationId);
}

export async function findBasicCoachTeamIdForTournamentRegistration(registrationId: string | null | undefined) {
  if (!registrationId) return null;
  const { data, error } = await supabaseAdmin
    .from('basic_coach_team_registrations')
    .select('basic_coach_team_id')
    .eq('tournament_team_id', registrationId)
    .maybeSingle<{ basic_coach_team_id: string }>();

  if (error) throw error;
  return data?.basic_coach_team_id ?? null;
}

/** Escape SQL LIKE/ILIKE wildcards so an email containing `_` or `%` matches literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, ch => `\\${ch}`);
}

/**
 * Tournament registrations whose contact email (`teams.email`) equals the account email but
 * are NOT yet linked to any Basic coach team — the "claim-by-email" candidates. This is the
 * discovery half of the admin-created / imported-team claim gap: Add-Teams and the bulk
 * importer create `teams` rows with no link row, so they never surface via the explicit-link
 * path (`getBasicCoachTournamentTeamsForUser`). Exact, case-insensitive email equality —
 * NOT a wildcard match — so a look-alike address can't pull in another coach's team.
 */
async function findUnlinkedEmailMatchedRegistrations(
  userId: string,
  userEmail: string | null | undefined,
): Promise<TournamentTeamRow[]> {
  const email = normalizeEmail(userEmail) || normalizeEmail(await getAuthUserEmail(userId));
  if (!email) return [];
  // FieldLogicHQ staff are NOT coaches — never surface claimable registrations for a staff email
  // (keeps discovery consistent with the requireCoachUser gate on the claim POST).
  if (await isPlatformAdminEmail(email)) return [];

  const { data, error } = await supabaseAdmin
    .from('teams')
    .select('id, name, coach, email, status, registered_at, tournament_id, division_id')
    .ilike('email', escapeLike(email))
    .neq('status', 'rejected'); // a rejected registration is dead — not something to claim
  if (error) throw error;

  // Belt-and-suspenders exact equality (ilike without wildcards is case-insensitive equality,
  // but never trust collation) — also drops blank-email rows.
  const matched = ((data ?? []) as TournamentTeamRow[]).filter(
    row => normalizeEmail(row.email) === email,
  );
  if (matched.length === 0) return [];

  const ids = matched.map(row => row.id);
  const { data: links, error: linkError } = await supabaseAdmin
    .from('basic_coach_team_registrations')
    .select('tournament_team_id')
    .in('tournament_team_id', ids);
  if (linkError) throw linkError;

  const linkedIds = new Set((links ?? []).map(l => l.tournament_team_id));
  return matched.filter(row => !linkedIds.has(row.id));
}

/** Count of claimable (email-matched, unlinked) registrations — for landing/routing only. */
export async function countClaimableRegistrationsForUser(
  userId: string,
  userEmail: string | null | undefined,
): Promise<number> {
  const rows = await findUnlinkedEmailMatchedRegistrations(userId, userEmail);
  return rows.length;
}

/** Full claimable registrations (hydrated with tournament + org) for the claim prompt. */
export async function getClaimableRegistrationsForUser(
  userId: string,
  userEmail: string | null | undefined,
): Promise<ClaimableRegistration[]> {
  const rows = await findUnlinkedEmailMatchedRegistrations(userId, userEmail);
  if (rows.length === 0) return [];

  const tournamentIds = [...new Set(rows.map(r => r.tournament_id).filter(Boolean))] as string[];
  const { data: tournaments, error: tErr } = tournamentIds.length > 0
    ? await supabaseAdmin
        .from('tournaments')
        .select('id, name, slug, year, start_date, end_date, org_id, status')
        .in('id', tournamentIds)
    : { data: [], error: null };
  if (tErr) throw tErr;

  const tournamentRows = (tournaments ?? []) as TournamentRow[];
  const tournamentMap = new Map(tournamentRows.map(t => [t.id, t]));

  const orgIds = [...new Set(tournamentRows.map(t => t.org_id).filter(Boolean))] as string[];
  const { data: orgs, error: oErr } = orgIds.length > 0
    ? await supabaseAdmin.from('organizations').select('id, name').in('id', orgIds)
    : { data: [], error: null };
  if (oErr) throw oErr;
  const orgMap = new Map(((orgs ?? []) as { id: string; name: string }[]).map(o => [o.id, o]));

  return rows
    .map(row => {
      const tournament = row.tournament_id ? tournamentMap.get(row.tournament_id) ?? null : null;
      const org = tournament?.org_id ? orgMap.get(tournament.org_id) ?? null : null;
      return {
        id: row.id,
        name: row.name,
        coach: row.coach,
        tournamentId: row.tournament_id,
        tournament: tournament
          ? {
              id: tournament.id,
              name: tournament.name,
              slug: tournament.slug,
              startDate: tournament.start_date,
              endDate: tournament.end_date,
              status: tournament.status,
            }
          : null,
        orgName: org?.name ?? null,
      };
    })
    .sort((a, b) => (a.tournament?.name ?? a.name).localeCompare(b.tournament?.name ?? b.name));
}

/**
 * Pre-delete cleanup for a user account (J5-012). `basic_coach_team_users.user_id` is ON DELETE
 * CASCADE, so deleting an auth user silently strips their team-membership rows — leaving any team
 * they were the SOLE active member of orphaned (zero members → unreachable, unclaimable). Call this
 * BEFORE `auth.admin.deleteUser` to delete those soon-to-be-orphaned teams outright (child rows —
 * registrations/players/events/fees/announcements — all cascade on team delete). Teams with other
 * active members are left intact; the departing user's row drops via the user-delete cascade.
 *
 * Returns the ids of teams deleted (for audit/logging). Safe to call for any user (no-op when they
 * own no sole-member teams).
 */
export async function cleanupBasicCoachTeamsForUserDeletion(userId: string): Promise<string[]> {
  // Sole-member teams = exactly the ones a user-delete would orphan. Shared resolver so this
  // "what gets deleted" set stays identical to the platform-admin pre-delete warning's count.
  const soleMemberTeamIds = await getSoleOwnedActiveBasicCoachTeamIds(userId);

  if (soleMemberTeamIds.length > 0) {
    const { error: delErr } = await supabaseAdmin
      .from('basic_coach_teams')
      .delete()
      .in('id', soleMemberTeamIds);
    if (delErr) throw delErr;
  }
  return soleMemberTeamIds;
}
